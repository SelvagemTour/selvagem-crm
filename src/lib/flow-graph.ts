import type { Flow, FlowGraph, Step, StepType } from './types';

export const triggerLabels = { tag_aplicada: 'Tag aplicada', sem_resposta: 'Tempo sem resposta', pagamento_pendente: 'Pagamento pendente', mensagem_recebida: 'Mensagem recebida' };
export const blockLabels: Record<StepType, string> = { mensagem: 'Mensagem WhatsApp', lembrar_pagamento: 'Lembrete de pagamento', followup_passeio: 'Follow-up do passeio', aguardar: 'Espera', condicao: 'Condição', aplicar_tag: 'Adicionar tag', remover_tag: 'Remover tag', gerar_pix: 'Gerar PIX', mover_funil: 'Mover no funil' };
export const stages = ['novo lead', 'interessado', 'aguardando pagamento', 'fechado'];

export function toGraph(flow: Flow): FlowGraph {
  if (flow.graph) return flow.graph;
  const nodes = [{ id: 'trigger', position: { x: 60, y: 150 }, step: null }, ...flow.steps.map((step, i) => ({ id: step.id, position: { x: 400 + i * 340, y: 150 }, step }))];
  return { nodes, edges: nodes.slice(1).map((node, i) => ({ id: `edge-${i}`, source: nodes[i]?.id ?? 'trigger', target: node.id })) };
}

export function newStep(type: StepType, id: string): Step {
  return { id, type, config: type === 'aguardar' ? { minutes: 30 } : type === 'gerar_pix' ? { minutes: 120 } : type === 'mover_funil' ? { stage: 'interessado' } : ['condicao', 'aplicar_tag', 'remover_tag'].includes(type) ? { tag: type === 'condicao' ? 'fechado' : '' } : { text: 'Olá {nome}! Vamos garantir seu {passeio}?', ...(type === 'followup_passeio' ? { withPhotos: true, discount: 0 } : {}) } };
}

export function validateFlow(flow: Flow): string[] {
  const graph = toGraph(flow);
  const errors: string[] = [];
  const trigger = graph.nodes.filter(n => !n.step);
  if (trigger.length !== 1) errors.push('O fluxo precisa de um único gatilho.');
  if (!flow.name.trim()) errors.push('Dê um nome ao fluxo.');
  if (flow.trigger.type === 'tag_aplicada' && !flow.trigger.value?.trim()) errors.push('Informe a tag do gatilho.');
  if (flow.trigger.type === 'sem_resposta' && !(Number(flow.trigger.minutes) > 0)) errors.push('Informe um tempo sem resposta maior que zero.');
  if (!graph.nodes.some(n => n.step)) errors.push('Adicione pelo menos um bloco.');
  const seen = new Set<string>();
  const visiting = new Set<string>();
  const walk = (id: string) => {
    if (visiting.has(id)) { errors.push('Remova a conexão que cria um ciclo.'); return; }
    if (seen.has(id)) return;
    visiting.add(id); seen.add(id);
    const node = graph.nodes.find(n => n.id === id);
    const outgoing = graph.edges.filter(e => e.source === id);
    if (node?.step?.type === 'condicao') {
      if (!outgoing.some(e => e.sourceHandle === 'sim') || !outgoing.some(e => e.sourceHandle === 'nao')) errors.push('Conecte os dois caminhos da condição: Sim e Não.');
    } else if (outgoing.length > 1) errors.push('Cada saída aceita uma conexão.');
    if (!node?.step && !outgoing.length) errors.push('Conecte o gatilho ao primeiro bloco.');
    for (const edge of outgoing) {
      if (!graph.nodes.some(n => n.id === edge.target)) errors.push('Há uma conexão sem destino.');
      else walk(edge.target);
    }
    visiting.delete(id);
  };
  if (trigger[0]) walk(trigger[0].id);
  if (graph.nodes.some(n => !seen.has(n.id))) errors.push('Conecte todos os blocos ao gatilho ou remova os isolados.');
  for (const { step } of graph.nodes) {
    if (!step) continue;
    if (['condicao', 'aplicar_tag', 'remover_tag'].includes(step.type) && !step.config.tag?.trim()) errors.push('Informe a tag dos blocos de condição e ação.');
    if (['aguardar', 'gerar_pix'].includes(step.type) && !(Number(step.config.minutes) > 0)) errors.push('Informe um tempo maior que zero.');
    if (['mensagem', 'followup_passeio', 'lembrar_pagamento'].includes(step.type) && !step.config.text?.trim()) errors.push('Preencha o texto das mensagens.');
    if ((step.config.discount ?? 0) < 0 || (step.config.discount ?? 0) > 100) errors.push('O desconto deve ficar entre 0 e 100%.');
    if (step.config.image && !/^https:\/\//.test(step.config.image)) errors.push('A foto deve usar um endereço HTTPS.');
    if (step.type === 'mover_funil' && !stages.includes(step.config.stage ?? '')) errors.push('Escolha uma etapa do funil válida.');
  }
  return [...new Set(errors)];
}