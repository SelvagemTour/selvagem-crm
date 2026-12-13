import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { AI_MODELS } from "./ai-summary";

export const aiSettingsOperation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.object({ action: z.enum(["info", "save", "remove"]), apiKey: z.string().trim().regex(/^sk-[\w-]{20,300}$/, "Chave da OpenAI inválida.").optional(), model: z.enum(AI_MODELS).optional(), enabled: z.boolean().optional() }).parse(v))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (data.action !== "info") {
      if (!admin) throw new Error("Somente administradores podem configurar a IA.");
      const secret = process.env["CRM_ENCRYPTION_KEY"];
      if (!secret) throw new Error("Proteção da integração indisponível.");
      if (data.action === "remove") {
        await supabaseAdmin.from("crm_ai_secrets").delete().eq("id", "primary");
      } else {
        if (data.apiKey) {
          const { callOpenAi } = await import("./ai.server");
          const { encrypt } = await import("./evolution.server");
          await callOpenAi(data.apiKey, data.model ?? "gpt-4o-mini", { id: "teste", name: "Teste", phone: "0", createdAt: 0, lastInteraction: 0, tags: [], summary: "", purchases: [], unread: 0, buffer: [{ id: "1", from: "cliente", text: "Oi, quero saber do passeio de barco para 2 pessoas", at: 0 }] }, []);
          const { error } = await supabaseAdmin.from("crm_ai_secrets").upsert({ id: "primary", encrypted_openai_key: await encrypt(data.apiKey, secret), updated_at: new Date().toISOString() });
          if (error) throw new Error("Não foi possível proteger a chave.");
        }
        const { error } = await supabaseAdmin.from("crm_ai_settings").upsert({ id: "primary", model: data.model ?? "gpt-4o-mini", enabled: data.enabled ?? true, last_error: null, updated_at: new Date().toISOString() });
        if (error) throw new Error("Não foi possível salvar a configuração da IA.");
      }
    }
    const [{ data: key }, { data: settings }] = await Promise.all([
      supabaseAdmin.from("crm_ai_secrets").select("updated_at").eq("id", "primary").maybeSingle(),
      supabaseAdmin.from("crm_ai_settings").select("model,enabled,last_error").eq("id", "primary").maybeSingle(),
    ]);
    return { isAdmin: Boolean(admin), hasKey: Boolean(key), model: settings?.model ?? "gpt-4o-mini", enabled: settings?.enabled ?? true, lastError: settings?.last_error ?? null };
  });

export const aiSettingsQueryOptions = queryOptions({ queryKey: ["ai-settings"], queryFn: () => aiSettingsOperation({ data: { action: "info" } }) });
