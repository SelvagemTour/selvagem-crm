import { describe, expect, it } from "vitest";
import { firstStepId, nextStepId } from "@/lib/flow-graph";
import type { Flow } from "@/lib/types";

const conditionalFlow: Flow = {
  id: "condicional",
  name: "Condição de fechamento",
  active: true,
  trigger: { type: "tag_aplicada", value: "teste" },
  steps: [
    { id: "pergunta", type: "condicao", config: { tag: "fechado" } },
    { id: "sim", type: "aplicar_tag", config: { tag: "cliente fechado" } },
    { id: "nao", type: "aplicar_tag", config: { tag: "ainda negociando" } },
  ],
  graph: {
    nodes: [
      { id: "trigger", position: { x: 0, y: 0 } },
      { id: "pergunta", position: { x: 0, y: 100 } },
      { id: "sim", position: { x: -150, y: 250 } },
      { id: "nao", position: { x: 150, y: 250 } },
    ],
    edges: [
      { id: "e1", source: "trigger", target: "pergunta" },
      { id: "e2", source: "pergunta", target: "sim", sourceHandle: "sim" },
      { id: "e3", source: "pergunta", target: "nao", sourceHandle: "nao" },
    ],
  },
};

describe("caminhos do construtor visual", () => {
  it("começa pelo bloco conectado ao gatilho", () => {
    expect(firstStepId(conditionalFlow)).toBe("pergunta");
  });

  it("segue a saída Sim quando a condição é verdadeira", () => {
    expect(nextStepId(conditionalFlow, "pergunta", true)).toBe("sim");
  });

  it("segue a saída Não quando a condição é falsa", () => {
    expect(nextStepId(conditionalFlow, "pergunta", false)).toBe("nao");
  });

  it("preserva a ordem dos fluxos antigos sem gráfico salvo", () => {
    const legacy: Flow = { id: "antigo", name: "Antigo", active: true, trigger: { type: "mensagem_recebida" }, steps: [{ id: "a", type: "mensagem", config: { text: "A" } }, { id: "b", type: "mensagem", config: { text: "B" } }] };
    expect(firstStepId(legacy)).toBe("a");
    expect(nextStepId(legacy, "a")).toBe("b");
  });
});
