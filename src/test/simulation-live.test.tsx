import { act, renderHook, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import { StoreProvider, useStore } from "@/lib/simulation-store";
import type { Customer, Flow } from "@/lib/types";
import { validateFlowActivation } from "@/lib/flow-validation";

const contact: Customer = { id: "saved", name: "Contato salvo", phone: "5584991122334", createdAt: 0, lastInteraction: 0, tags: [], buffer: [], summary: "Resumo real", purchases: [], unread: 0 };
const flow: Flow = { id: "saved-flow", name: "Fluxo salvo", active: true, trigger: { type: "mensagem_recebida" }, steps: [{ id: "tag", type: "aplicar_tag", config: { tag: "teste" } }] };
afterEach(cleanup);
describe("simulação com dados salvos", () => {
  it("carrega contatos e fluxos e executa sem alterar os originais", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <StoreProvider initialCustomers={[contact]} initialFlows={[flow]}>{children}</StoreProvider>;
    const { result } = renderHook(useStore, { wrapper });
    expect(result.current.customers[0]?.name).toBe("Contato salvo");
    expect(result.current.flows[0]?.name).toBe("Fluxo salvo");
    act(() => { expect(result.current.triggerEvent("saved", "mensagem_recebida", undefined, "saved-flow")).toBe(1); });
    expect(result.current.customers[0]?.tags).toContain("teste");
    expect(result.current.logs[0]?.status).toBe("simulado");
    expect(contact.tags).toEqual([]);
    expect(contact.summary).toBe("Resumo real");
  });
  it("não executa fluxos pausados", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <StoreProvider initialCustomers={[contact]} initialFlows={[{ ...flow, active: false }]}>{children}</StoreProvider>;
    const { result } = renderHook(useStore, { wrapper });
    act(() => { expect(result.current.triggerEvent("saved", "mensagem_recebida")).toBe(0); });
    expect(result.current.logs).toEqual([]);
  });
});
describe("ativação segura", () => {
  it("permite salvar rascunho, mas exige blocos conectados para ativar", () => {
    expect(() => validateFlowActivation({ ...flow, active: false, steps: [] })).not.toThrow();
    expect(() => validateFlowActivation({ ...flow, steps: [] })).toThrow("Conecte");
    expect(() => validateFlowActivation(flow)).not.toThrow();
  });
  it("rejeita ciclos antes de salvar como ativo", () => {
    expect(() => validateFlowActivation({ ...flow, graph: { nodes: [], edges: [{ id: "a", source: "trigger", target: "tag" }, { id: "b", source: "tag", target: "tag" }] } })).toThrow("circulares");
  });
});
