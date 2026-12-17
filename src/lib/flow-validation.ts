import { firstStepId, nextStepId } from "./flow-graph";
import type { Flow } from "./types";

/** Active flows can be simulated; only execution="live" authorizes the scheduled sender. */
export function validateFlowActivation(flow: Flow): void {
  if (!flow.name.trim()) throw new Error("Informe o nome do fluxo.");
  if (!flow.active) return;
  if (!flow.steps.length || !firstStepId(flow)) throw new Error("Conecte o gatilho a pelo menos um bloco antes de ativar.");
  if (flow.trigger.type === "tag_aplicada" && !flow.trigger.value?.trim()) throw new Error("Informe a tag do gatilho.");
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const walk = (id: string | undefined): void => {
    if (!id) return;
    if (visiting.has(id)) throw new Error("Remova as conexões circulares antes de ativar.");
    if (visited.has(id)) return;
    const step = flow.steps.find(s => s.id === id);
    if (!step) throw new Error("Uma conexão aponta para um bloco inexistente.");
    if (["aplicar_tag", "remover_tag", "condicao"].includes(step.type) && !step.config.tag?.trim()) throw new Error("Informe a tag de cada bloco de tags ou condição.");
    if (step.type === "mensagem" && !step.config.text?.trim()) throw new Error("Escreva o texto de cada mensagem antes de ativar.");
    if (step.type === "aguardar" && (!step.config.minutes || step.config.minutes < 1)) throw new Error("Informe um tempo de espera de pelo menos um minuto.");
    visiting.add(id);
    walk(nextStepId(flow, id, true));
    if (step.type === "condicao") walk(nextStepId(flow, id, false));
    visiting.delete(id); visited.add(id);
  };
  walk(firstStepId(flow));
  if (visited.size !== flow.steps.length) throw new Error("Conecte todos os blocos ao gatilho antes de ativar.");
}
