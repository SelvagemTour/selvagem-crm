import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { automationAction, buildAutomationMessage } from "./automation";
import { customerSchema, flowSchema } from "./crm-schemas";
import { decrypt, EvolutionRequestError, evolutionRequest } from "./evolution.server";
import { nextStepId } from "./flow-graph";
import type { Customer, DispatchLog, Flow, Tour } from "./types";

type ClaimedJob = Database["public"]["Functions"]["crm_claim_automation"]["Returns"][number];
type FinishArgs = Database["public"]["Functions"]["crm_finish_automation"]["Args"];
type AutomationClient = SupabaseClient<Database>;
type EvolutionCreds = { url: string; instance: string; key: string };

const MAX_STEPS_PER_RUN = 40;
const MAX_SENDS_PER_RUN = 10;
const json = (value: unknown): NonNullable<Json> => JSON.parse(JSON.stringify(value));

async function finishJob(client: AutomationClient, job: ClaimedJob, status: "queued" | "done" | "failed" | "uncertain" | "cancelled", options: {
  nextStep?: string | undefined;
  dueAt?: Date | undefined;
  log?: DispatchLog | undefined;
  tags?: string[] | undefined;
  error?: string | undefined;
  providerId?: string | undefined;
  message?: Customer["buffer"][number] | undefined;
} = {}): Promise<boolean> {
  if (!job.claim_token) return false;
  const args: FinishArgs = {
    _id: job.id,
    _token: job.claim_token,
    _status: status,
    _next_step: options.nextStep ?? "",
    _due_at: (options.dueAt ?? new Date()).toISOString(),
  };
  if (options.log) args._log = json(options.log);
  if (options.tags) args._tags = json(options.tags);
  if (options.error) args._error = options.error.slice(0, 1000);
  if (options.providerId) args._provider_id = options.providerId;
  if (options.message) args._message = json(options.message);
  const { data, error } = await client.rpc("crm_finish_automation", args);
  if (error) console.error("Não foi possível concluir uma etapa da automação.");
  return !error && data === true;
}

function makeLog(job: ClaimedJob, flow: Flow, action: string, text: string, status: DispatchLog["status"]): DispatchLog {
  return { id: crypto.randomUUID(), customerId: job.customer_id, flowId: flow.id, flowName: flow.name, action, text, at: Date.now(), status };
}

function providerMessageId(response: unknown): string | undefined {
  if (!response || typeof response !== "object") return undefined;
  const key = (response as { key?: unknown }).key;
  if (key && typeof key === "object" && typeof (key as { id?: unknown }).id === "string") return (key as { id: string }).id;
  const message = (response as { message?: unknown }).message;
  if (message && typeof message === "object") {
    const nestedKey = (message as { key?: unknown }).key;
    if (nestedKey && typeof nestedKey === "object" && typeof (nestedKey as { id?: unknown }).id === "string") return (nestedKey as { id: string }).id;
  }
  return undefined;
}

async function processJob(
  client: AutomationClient,
  job: ClaimedJob,
  tours: Tour[],
  channels: Map<string, EvolutionCreds>,
  fallback: EvolutionCreds,
): Promise<{ sent: boolean; failed: boolean }> {
  let sendStarted = false;
  let flow: Flow | undefined;
  try {
    if (!job.claim_token || !job.step_id) return { sent: false, failed: true };
    flow = flowSchema.parse(job.flow_snapshot);
    const step = flow.steps.find((item) => item.id === job.step_id);
    if (!step) {
      await finishJob(client, job, "failed", { error: "Bloco não encontrado no fluxo salvo." });
      return { sent: false, failed: true };
    }

    const { data: row, error: customerError } = await client.from("crm_customers").select("id,data").eq("id", job.customer_id).maybeSingle();
    if (customerError) throw new Error("Falha ao consultar o cliente da automação.");
    if (!row) {
      await finishJob(client, job, "cancelled", { error: "Cliente excluído." });
      return { sent: false, failed: false };
    }
    const customer = customerSchema.parse({ ...(row.data as object), id: row.id });
    if (job.expected_message_id && customer.buffer.at(-1)?.id !== job.expected_message_id) {
      await finishJob(client, job, "cancelled", { error: "Conversa atualizada antes do envio." });
      return { sent: false, failed: false };
    }

    let conditionPassed: boolean | undefined;
    if (step.type === "condicao") conditionPassed = Boolean(step.config.tag && customer.tags.includes(step.config.tag));
    const nextStep = nextStepId(flow, step.id, conditionPassed);

    if (step.type === "condicao") {
      await finishJob(client, job, nextStep ? "queued" : "done", { nextStep });
      return { sent: false, failed: false };
    }

    if (step.type === "aguardar") {
      const minutes = Math.max(1, Math.min(525600, step.config.minutes ?? 30));
      const dueAt = nextStep ? new Date(Date.now() + minutes * 60_000) : new Date();
      await finishJob(client, job, nextStep ? "queued" : "done", { nextStep, dueAt });
      return { sent: false, failed: false };
    }

    if (step.type === "aplicar_tag" || step.type === "remover_tag") {
      if (!step.config.tag) throw new Error("Bloco de tag sem configuração.");
      const tags = step.type === "aplicar_tag" ? [...new Set([...customer.tags, step.config.tag])] : customer.tags.filter((tag) => tag !== step.config.tag);
      const action = step.type === "aplicar_tag" ? "Aplicar tag" : "Remover tag";
      await finishJob(client, job, nextStep ? "queued" : "done", { nextStep, tags, log: makeLog(job, flow, action, step.config.tag, "enviado") });
      return { sent: false, failed: false };
    }

    const evolution = customer.instance ? channels.get(customer.instance) : fallback;
    if (!evolution) {
      await finishJob(client, job, "failed", { error: `Canal "${customer.instance}" não está configurado na Evolution.` });
      return { sent: false, failed: true };
    }

    const { data: begun, error: beginError } = await client.rpc("crm_begin_automation_send", { _id: job.id, _token: job.claim_token });
    if (beginError) throw new Error("Falha ao reservar o envio automático.");
    if (!begun) return { sent: false, failed: false };
    sendStarted = true;

    const message = buildAutomationMessage(step, customer, tours);
    if (!message.text.trim()) throw new Error("A mensagem automática está vazia.");
    let response: unknown;
    try {
      const instance = encodeURIComponent(evolution.instance);
      response = message.image
        ? await evolutionRequest(evolution.url, evolution.key, `/message/sendMedia/${instance}`, { number: customer.phone, mediatype: "image", media: message.image, caption: message.text })
        : await evolutionRequest(evolution.url, evolution.key, `/message/sendText/${instance}`, { number: customer.phone, text: message.text });
    } catch (caught) {
      const definiteFailure = caught instanceof EvolutionRequestError && caught.status !== undefined && caught.status >= 400 && caught.status < 500;
      const error = definiteFailure ? "A Evolution recusou a mensagem. Confira a conexão e a configuração." : "Não foi possível confirmar o envio. Verifique o WhatsApp antes de repetir.";
      await finishJob(client, job, definiteFailure ? "failed" : "uncertain", { error, log: makeLog(job, flow, automationAction(step), error, "falhou") });
      return { sent: false, failed: true };
    }

    const providerId = providerMessageId(response);
    const storedMessage: Customer["buffer"][number] = {
      id: providerId ?? `automation:${job.id}:${step.id}`,
      from: "bot",
      text: message.text,
      at: Date.now(),
      ...(message.image ? { image: message.image } : {}),
    };
    const finished = await finishJob(client, job, nextStep ? "queued" : "done", {
      nextStep,
      providerId,
      message: storedMessage,
      log: makeLog(job, flow, automationAction(step), message.text, "enviado"),
    });
    return { sent: finished, failed: !finished };
  } catch (caught) {
    if (flow) {
      const error = sendStarted ? "Não foi possível confirmar o envio. Verifique o WhatsApp antes de repetir." : caught instanceof Error ? caught.message : "Falha ao executar a automação.";
      await finishJob(client, job, sendStarted ? "uncertain" : "failed", { error, log: makeLog(job, flow, "Automação", error, "falhou") });
    }
    return { sent: false, failed: true };
  }
}

/** Claims persisted steps one at a time; no concurrent fan-out or in-memory queue. */
export async function runAutomationJobs(client: AutomationClient, encryptionSecret: string): Promise<{ processed: number; sent: number; failed: number }> {
  const [{ data: settingsList, error: settingsError }, { data: secretsList, error: secretsError }, { loadCrmCatalog }] = await Promise.all([
    client.from("crm_evolution_settings").select("id,server_url,instance"),
    client.from("crm_evolution_secrets").select("id,encrypted_key"),
    import("./crm-catalog.server"),
  ]);
  if (settingsError || secretsError || !settingsList?.length || !secretsList?.length) {
    throw new Error("Configuração da Evolution indisponível.");
  }

  const secretById = new Map(secretsList.map((row) => [row.id, row.encrypted_key]));
  const channels = new Map<string, EvolutionCreds>();
  let fallback: EvolutionCreds | undefined;

  for (const row of settingsList) {
    const encrypted = secretById.get(row.id);
    if (!encrypted || !row.instance) continue;
    const creds: EvolutionCreds = {
      url: row.server_url,
      instance: row.instance,
      key: await decrypt(encrypted, encryptionSecret),
    };
    channels.set(row.instance, creds);
    if (row.id === "primary") fallback = creds;
  }
  fallback ??= channels.values().next().value;
  if (!fallback) throw new Error("Configuração da Evolution indisponível.");

  const tours = await loadCrmCatalog(client);
  let processed = 0;
  let sent = 0;
  let failed = 0;

  while (processed < MAX_STEPS_PER_RUN && sent < MAX_SENDS_PER_RUN) {
    const { data: jobs, error } = await client.rpc("crm_claim_automation");
    if (error) throw new Error("Não foi possível consultar a fila de automações.");
    const job = jobs[0];
    if (!job) break;
    processed += 1;
    const result = await processJob(client, job, tours, channels, fallback);
    if (result.sent) sent += 1;
    if (result.failed) failed += 1;
  }

  return { processed, sent, failed };
}
