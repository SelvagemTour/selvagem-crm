import { describe, expect, it, vi, beforeEach } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
const mocks = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/evolution.server", () => ({ decrypt: async () => "test-only", evolutionRequest: mocks.send, EvolutionRequestError: class extends Error { constructor(message: string, public status?: number) { super(message); } } }));
vi.mock("@/lib/crm-catalog.server", () => ({ loadCrmCatalog: async () => [] }));
import { runAutomationJobs } from "@/lib/automation.server";
import { EvolutionRequestError } from "@/lib/evolution.server";
beforeEach(() => vi.clearAllMocks());
function setup({ stale = false, begun = true, type = "mensagem" } = {}) {
  let claimed = false;
  const rpc = vi.fn(async (name: string) => {
    if (name === "crm_claim_automation") {
      if (claimed) return { data: [], error: null };
      claimed = true;
      return { data: [{ id: "j", claim_token: "token", step_id: "s", customer_id: "c", expected_message_id: stale ? "old" : null, flow_snapshot: { id: "f", name: "Teste", active: true, execution: "live", trigger: { type: "mensagem_recebida" }, steps: [{ id: "s", type, config: type === "aplicar_tag" ? { tag: "teste" } : { text: "Olá {nome}" } }] } }], error: null };
    }
    return { data: name === "crm_begin_automation_send" ? begun : true, error: null };
  });
  const client = { rpc, from: (table: string) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ error: null, data: table === "crm_customers" ? { id: "c", data: { name: "Maria", phone: "5584991122334", createdAt: 0, lastInteraction: 0, summary: "", tags: [], buffer: [{ id: "new", from: "cliente", text: "Olá", at: 1 }], purchases: [], unread: 0 } } : table === "crm_evolution_settings" ? { server_url: "https://example.com", instance: "teste" } : { encrypted_key: "encrypted" } }) }) }) }) };
  return { client: client as unknown as SupabaseClient<Database>, rpc };
}
describe("executor persistente", () => {
  it("envia uma vez e salva mensagem e resultado", async () => {
    const { client, rpc } = setup(); mocks.send.mockResolvedValue({ key: { id: "provider-id" } });
    expect(await runAutomationJobs(client, "test-only")).toEqual({ processed: 1, sent: 1, failed: 0 });
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("crm_finish_automation", expect.objectContaining({ _status: "done", _provider_id: "provider-id", _message: expect.objectContaining({ from: "bot", text: "Olá Maria" }) }));
  });
  it("conversa atualizada cancela antes de enviar", async () => {
    const { client, rpc } = setup({ stale: true });
    await runAutomationJobs(client, "test-only");
    expect(mocks.send).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("crm_finish_automation", expect.objectContaining({ _status: "cancelled" }));
  });
  it("não envia sem obter a reserva atômica de envio", async () => {
    const { client } = setup({ begun: false });
    await runAutomationJobs(client, "test-only"); expect(mocks.send).not.toHaveBeenCalled();
  });
  it.each([[400, "failed"], [500, "uncertain"]])("registra falha %s sem repetir automaticamente", async (status, state) => {
    const { client, rpc } = setup(); mocks.send.mockRejectedValue(new EvolutionRequestError("teste", Number(status)));
    expect(await runAutomationJobs(client, "test-only")).toMatchObject({ sent: 0, failed: 1 });
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("crm_finish_automation", expect.objectContaining({ _status: state }));
  });
  it("aplica tags sem enviar mensagem", async () => {
    const { client, rpc } = setup({ type: "aplicar_tag" });
    await runAutomationJobs(client, "test-only");
    expect(mocks.send).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledWith("crm_finish_automation", expect.objectContaining({ _tags: ["teste"], _status: "done" }));
  });
});
