import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { StoreProvider, useStore } from "./fixtures/mock-store";
import type { Flow } from "@/lib/types";

const flow: Flow = {
  id: "teste-condicao",
  name: "Teste de condição",
  active: true,
  trigger: { type: "tag_aplicada", value: "teste" },
  steps: [
    { id: "condicao", type: "condicao", config: { tag: "fechado" } },
    { id: "sim", type: "aplicar_tag", config: { tag: "cliente fechado" } },
    { id: "nao", type: "aplicar_tag", config: { tag: "ainda negociando" } },
  ],
  graph: {
    nodes: [],
    edges: [
      { id: "e1", source: "trigger", target: "condicao" },
      { id: "e2", source: "condicao", target: "sim", sourceHandle: "sim" },
      { id: "e3", source: "condicao", target: "nao", sourceHandle: "nao" },
    ],
  },
};

function setup() {
  const wrapper = ({ children }: { children: ReactNode }) => <StoreProvider>{children}</StoreProvider>;
  const view = renderHook(() => useStore(), { wrapper });
  act(() => view.result.current.saveFlow(flow));
  return view;
}

describe("motor de automações com condições", () => {
  it("cliente sem a tag segue Não e gera log com seu nome", () => {
    const { result } = setup();
    act(() => { result.current.triggerEvent("c1", "tag_aplicada", "teste"); });
    const customer = result.current.customers.find((item) => item.id === "c1");
    expect(customer?.tags).toContain("ainda negociando");
    expect(customer?.tags).not.toContain("cliente fechado");
    expect(result.current.logs.some((log) => log.action === "Condição" && log.text === "Mariana Costa: tag \"fechado\" → Não")).toBe(true);
  });

  it("cliente com a tag segue Sim e não executa o outro caminho", () => {
    const { result } = setup();
    act(() => { result.current.setTags("c1", [...(result.current.customers.find((item) => item.id === "c1")?.tags ?? []), "fechado"]); });
    act(() => { result.current.triggerEvent("c1", "tag_aplicada", "teste"); });
    const customer = result.current.customers.find((item) => item.id === "c1");
    expect(customer?.tags).toContain("cliente fechado");
    expect(customer?.tags).not.toContain("ainda negociando");
    expect(result.current.logs.some((log) => log.action === "Condição" && log.text === "Mariana Costa: tag \"fechado\" → Sim")).toBe(true);
  });
});
