import { aiResultSchema, applyAiResult, buildMessages } from "./ai-summary";
import { customerSchema, tourSchema } from "./crm-schemas";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import type { Customer, Tour } from "./types";

export async function callOpenAi(key: string, model: string, customer: Customer, tours: Tour[]) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, temperature: 0.2, response_format: { type: "json_object" }, messages: buildMessages(customer, tours) }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const reason = response.status === 401 ? "Chave da OpenAI inválida." : response.status === 429 ? "Limite ou saldo da OpenAI esgotado." : `OpenAI recusou o pedido (${response.status}).`;
    throw new Error(reason);
  }
  const body: any = await response.json();
  return aiResultSchema.parse(JSON.parse(body?.choices?.[0]?.message?.content ?? "{}"));
}

/** Atualiza resumo e tags do cliente com a chave da OpenAI salva. Nunca lança erro: registra a falha. */
export async function refreshCustomerSummary(supabaseAdmin: SupabaseClient<Database>, customerData: unknown) {
  const secret = process.env["CRM_ENCRYPTION_KEY"];
  if (!secret) return;
  const [{ data: keyRow }, { data: settings }] = await Promise.all([
    supabaseAdmin.from("crm_ai_secrets").select("encrypted_openai_key").eq("id", "primary").maybeSingle(),
    supabaseAdmin.from("crm_ai_settings").select("model,enabled").eq("id", "primary").maybeSingle(),
  ]);
  if (!keyRow || !settings?.enabled) return;
  try {
    const { decrypt } = await import("./evolution.server");
    const customer = customerSchema.parse(customerData) as Customer;
    const { data: tourRows } = await supabaseAdmin.from("crm_tours").select("data").limit(200);
    const tours = ((tourRows ?? []) as { data: unknown }[]).flatMap((r) => { const p = tourSchema.safeParse(r.data); return p.success ? [p.data as Tour] : []; });
    const result = await callOpenAi(await decrypt(keyRow.encrypted_openai_key, secret), settings.model, customer, tours);
    const patch = applyAiResult(customer, tours, result);
    const { data: applied, error } = await supabaseAdmin.rpc("crm_apply_ai_result", { _id: customer.id, _expected_message_id: customer.buffer.at(-1)?.id ?? "", _patch: JSON.parse(JSON.stringify(patch)) as Json });
    if (error) throw new Error("Não foi possível salvar o resumo da IA.");
    if (applied) {
      const { error: statusError } = await supabaseAdmin.from("crm_ai_settings").update({ last_error: null, last_success_at: new Date().toISOString() }).eq("id", "primary");
      if (statusError) throw new Error("Resumo salvo, mas não foi possível atualizar o status da IA.");
    }
  } catch (error) {
    console.error("Resumo IA falhou", error instanceof Error ? error.message : error);
    await supabaseAdmin.from("crm_ai_settings").update({ last_error: error instanceof Error ? error.message.slice(0, 300) : "Falha ao gerar resumo.", updated_at: new Date().toISOString() }).eq("id", "primary");
  }
}
