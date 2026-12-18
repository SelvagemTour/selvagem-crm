import { afterEach, describe, expect, it, vi } from "vitest";
import { authorizeAutomationRun } from "@/lib/automation-cron.server";
import { buildAutomationMessage } from "@/lib/automation";
import { validateFlowActivation } from "@/lib/flow-validation";
import type { Customer, Flow, Tour } from "@/lib/types";
const customer: Customer = { id: "c", name: "Maria Silva", phone: "5584991122334", createdAt: 0, lastInteraction: 0, tags: [], summary: "", buffer: [], purchases: [], unread: 0, interestTourId: "t" };
const tour: Tour = { id: "t", name: "Buggy", price: 100, location: "Natal", image: "https://example.com/buggy.jpg", description: "", keywords: [] };
afterEach(() => vi.unstubAllEnvs());
describe("execução segura de automações", () => {
  it("não executa sem configuração do segredo", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(authorizeAutomationRun(new Request("https://example.com/run"))?.status).toBe(503);
  });
  it("recusa chamada sem autorização e aceita segredo correto para GET e POST", () => {
    vi.stubEnv("CRON_SECRET", "x".repeat(40));
    expect(authorizeAutomationRun(new Request("https://example.com/run"))?.status).toBe(401);
    for (const method of ["GET", "POST"]) expect(authorizeAutomationRun(new Request("https://example.com/run", { method, headers: { authorization: `Bearer ${"x".repeat(40)}` } }))).toBeNull();
  });
  it("simulação e envio real usam nome, passeio, valor e desconto iguais", () => {
    expect(buildAutomationMessage({ id: "s", type: "followup_passeio", config: { text: "Oi {nome}, {passeio} custa {valor}", discount: 10, withPhotos: true } }, customer, [tour])).toEqual({ text: "Oi Maria, Buggy custa 100\n📍 Natal\n💰 De R$ 100 por R$ 90", image: tour.image });
  });
  it("permite rascunho vazio mas não ativa mensagem vazia nem espera inválida", () => {
    const flow: Flow = { id: "f", name: "Teste", active: true, execution: "live", trigger: { type: "mensagem_recebida" }, steps: [{ id: "s", type: "mensagem", config: { text: " " } }] };
    expect(() => validateFlowActivation({ ...flow, active: false })).not.toThrow();
    expect(() => validateFlowActivation(flow)).toThrow("texto");
    expect(() => validateFlowActivation({ ...flow, steps: [{ id: "s", type: "aguardar", config: { minutes: 0 } }] })).toThrow("minuto");
  });
});
