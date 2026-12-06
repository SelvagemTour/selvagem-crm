import type { Flow, FlowGraph, Step, StepType } from "./types";

export const TRIGGER_NODE_ID = "trigger";

export function defaultStepConfig(type: StepType): Step["config"] {
  if (type === "aguardar") return { minutes: 30 };
  if (type === "aplicar_tag" || type === "remover_tag") return { tag: "" };
  if (type === "condicao") return { tag: "fechado" };
  if (type === "followup_passeio") return { text: "Oi {nome}! O {passeio} está com uma condição especial 🌊", withPhotos: true, discount: 10 };
  return { text: "Oi {nome}! " };
}

export function createStep(type: StepType): Step {
  return { id: crypto.randomUUID(), type, config: defaultStepConfig(type) };
}

/** Fluxos antigos continuam lineares; ao abrir no editor, ganham posições e conexões. */
export function ensureFlowGraph(flow: Flow): FlowGraph {
  const saved = new Map(flow.graph?.nodes.map((node) => [node.id, node.position]));
  const nodes = [
    { id: TRIGGER_NODE_ID, position: saved.get(TRIGGER_NODE_ID) ?? { x: 280, y: 40 } },
    ...flow.steps.map((step, index) => ({
      id: step.id,
      position: saved.get(step.id) ?? { x: 280, y: 230 + index * 190 },
    })),
  ];
  const edges = flow.graph
    ? flow.graph.edges
    : [TRIGGER_NODE_ID, ...flow.steps.map((step) => step.id)].slice(0, -1).map((source, index) => ({
        id: `legacy-${index}`,
        source,
        target: flow.steps[index]?.id ?? "",
      })).filter((edge) => edge.target);
  return { nodes, edges };
}

export function firstStepId(flow: Flow): string | undefined {
  if (flow.graph) {
    return flow.graph.edges.find((edge) => edge.source === TRIGGER_NODE_ID)?.target;
  }
  return flow.steps[0]?.id;
}

/** Resolve o próximo bloco, inclusive as duas saídas de uma condição. */
export function nextStepId(flow: Flow, currentId: string, conditionPassed?: boolean): string | undefined {
  if (flow.graph) {
    const current = flow.steps.find((step) => step.id === currentId);
    const edges = flow.graph.edges.filter((edge) => edge.source === currentId);
    if (current?.type === "condicao") {
      return edges.find((edge) => edge.sourceHandle === (conditionPassed ? "sim" : "nao"))?.target;
    }
    return edges[0]?.target;
  }
  const index = flow.steps.findIndex((step) => step.id === currentId);
  return index >= 0 ? flow.steps[index + 1]?.id : undefined;
}
