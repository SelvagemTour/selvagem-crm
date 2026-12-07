import { useCallback, useEffect, useMemo, useState, type DragEvent } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { Clock, CreditCard, GitBranch, Image, MessageSquare, MousePointer2, Plus, Tag, Trash2, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createStep, ensureFlowGraph, TRIGGER_NODE_ID } from "@/lib/flow-graph";
import type { Flow, FlowGraphEdge, Step, StepType, TriggerType } from "@/lib/types";
import "@xyflow/react/dist/style.css";

const triggers: Record<TriggerType, string> = {
  tag_aplicada: "Tag aplicada",
  sem_resposta: "Tempo sem resposta",
  pagamento_pendente: "Pagamento pendente",
  mensagem_recebida: "Mensagem recebida",
};

const blockInfo: Record<StepType, { label: string; icon: typeof Zap; tone: string }> = {
  mensagem: { label: "Mensagem WhatsApp", icon: MessageSquare, tone: "bg-success/15 text-success" },
  lembrar_pagamento: { label: "Lembrar pagamento", icon: CreditCard, tone: "bg-warning/20 text-warning" },
  followup_passeio: { label: "Follow-up do passeio", icon: Image, tone: "bg-chart-2/15 text-chart-2" },
  aguardar: { label: "Aguardar", icon: Clock, tone: "bg-secondary text-secondary-foreground" },
  condicao: { label: "Condição Sim / Não", icon: GitBranch, tone: "bg-accent text-accent-foreground" },
  aplicar_tag: { label: "Aplicar tag", icon: Tag, tone: "bg-primary/10 text-primary" },
  remover_tag: { label: "Remover tag", icon: Tag, tone: "bg-destructive/10 text-destructive" },
};

const palette: StepType[] = ["mensagem", "lembrar_pagamento", "followup_passeio", "aguardar", "condicao", "aplicar_tag", "remover_tag"];
const field = "w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";

type NodeData = { label: string; subtitle: string; kind: StepType | "trigger" };
type AutomationNode = Node<NodeData, "automation">;
type AutomationEdge = Edge;

function summary(step: Step): string {
  if (step.type === "aguardar") return `${step.config.minutes ?? 0} minutos`;
  if (step.type === "condicao") return `Tem a tag “${step.config.tag || "escolha uma tag"}”?`;
  if (step.type === "aplicar_tag") return `Adicionar: ${step.config.tag || "sem tag"}`;
  if (step.type === "remover_tag") return `Remover: ${step.config.tag || "sem tag"}`;
  if (step.type === "followup_passeio") return `${step.config.discount ?? 0}% de desconto${step.config.withPhotos ? " · com foto" : ""}`;
  return step.config.text || "Clique para escrever a mensagem";
}

function AutomationNodeCard({ data, selected }: NodeProps<AutomationNode>) {
  const trigger = data.kind === "trigger";
  const info = data.kind === "trigger" ? { label: "Gatilho", icon: Zap, tone: "bg-primary text-primary-foreground" } : blockInfo[data.kind];
  const condition = data.kind === "condicao";
  return (
    <div className={`w-[240px] rounded-xl border bg-card shadow-sm transition ${selected ? "border-primary ring-2 ring-primary/15" : "border-border"}`}>
      {!trigger && <Handle id="default" type="target" position={Position.Top} className="!h-2.5 !w-2.5 !border-2 !border-card !bg-muted-foreground" />}
      <div className="flex items-center gap-3 p-3">
        <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${info.tone}`}><info.icon className="h-4 w-4" /></div>
        <div className="min-w-0"><div className="truncate text-sm font-semibold">{data.label}</div><div className="mt-0.5 line-clamp-2 whitespace-pre-line text-xs text-muted-foreground">{data.subtitle}</div></div>
      </div>
      {condition ? <>
        <Handle id="sim" type="source" position={Position.Bottom} style={{ left: "28%" }} className="!h-2.5 !w-2.5 !border-2 !border-card !bg-success" />
        <Handle id="nao" type="source" position={Position.Bottom} style={{ left: "72%" }} className="!h-2.5 !w-2.5 !border-2 !border-card !bg-destructive" />
        <div className="flex justify-between border-t px-6 py-1.5 text-[10px] font-bold"><span className="text-success">SIM</span><span className="text-destructive">NÃO</span></div>
      </> : <Handle id="default" type="source" position={Position.Bottom} className="!h-2.5 !w-2.5 !border-2 !border-card !bg-muted-foreground" />}
    </div>
  );
}

const nodeTypes = { automation: AutomationNodeCard };

function toNodes(flow: Flow): AutomationNode[] {
  const graph = ensureFlowGraph(flow);
  return [
    {
      id: TRIGGER_NODE_ID,
      type: "automation",
      position: graph.nodes.find((node) => node.id === TRIGGER_NODE_ID)?.position ?? { x: 280, y: 40 },
      deletable: false,
      data: { kind: "trigger", label: "Gatilho", subtitle: triggers[flow.trigger.type] },
    },
    ...flow.steps.map((step) => ({
      id: step.id,
      type: "automation" as const,
      position: graph.nodes.find((node) => node.id === step.id)?.position ?? { x: 280, y: 230 },
      data: { kind: step.type, label: blockInfo[step.type].label, subtitle: summary(step) },
    })),
  ];
}

function toEdges(flow: Flow): AutomationEdge[] {
  return ensureFlowGraph(flow).edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    ...(edge.sourceHandle ? { sourceHandle: edge.sourceHandle } : {}),
    type: "default",
    ...(edge.sourceHandle === "sim" || edge.sourceHandle === "nao" ? { label: edge.sourceHandle === "sim" ? "Sim" : "Não" } : {}),
    labelStyle: { fill: "var(--foreground)", fontSize: 11, fontWeight: 700 },
    labelBgStyle: { fill: "var(--card)" },
    labelBgPadding: [5, 3] as [number, number],
    style: { stroke: "var(--muted-foreground)", strokeWidth: 1.5 },
    markerEnd: { type: MarkerType.ArrowClosed, color: "var(--muted-foreground)" },
  }));
}

function Canvas({ flow, onChange }: { flow: Flow; onChange: (patch: Partial<Flow>) => void }) {
  const [nodes, setNodes] = useState<AutomationNode[]>(() => toNodes(flow));
  const [edges, setEdges] = useState<AutomationEdge[]>(() => toEdges(flow));
  const [selectedId, setSelectedId] = useState<string>(TRIGGER_NODE_ID);
  const { screenToFlowPosition } = useReactFlow();

  useEffect(() => { setNodes(toNodes(flow)); setEdges(toEdges(flow)); }, [flow]);
  useEffect(() => { if (selectedId !== TRIGGER_NODE_ID && !flow.steps.some((step) => step.id === selectedId)) setSelectedId(TRIGGER_NODE_ID); }, [flow.steps, selectedId]);

  const selectedStep = flow.steps.find((step) => step.id === selectedId);
  const updateStep = (id: string, config: Step["config"]) => onChange({ steps: flow.steps.map((step) => step.id === id ? { ...step, config: { ...step.config, ...config } } : step) });

  const saveGraph = (nextNodes: AutomationNode[], nextEdges: AutomationEdge[]) => {
    onChange({ graph: {
      nodes: nextNodes.map((node) => ({ id: node.id, position: node.position })),
      edges: nextEdges.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target, sourceHandle: edge.sourceHandle ?? undefined })),
    } });
  };

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target || connection.target === TRIGGER_NODE_ID || connection.source === connection.target) return;
    const handle = connection.sourceHandle ?? "default";
    const current = ensureFlowGraph(flow).edges.filter((edge) => !(edge.source === connection.source && (edge.sourceHandle ?? "default") === handle));
    const graphEdge: FlowGraphEdge = { id: crypto.randomUUID(), source: connection.source, target: connection.target, ...(connection.sourceHandle ? { sourceHandle: connection.sourceHandle } : {}) };
    onChange({ graph: { nodes: ensureFlowGraph(flow).nodes, edges: [...current, graphEdge] } });
  }, [flow, onChange]);

  const addBlock = (type: StepType, position?: { x: number; y: number }) => {
    const step = createStep(type);
    const graph = ensureFlowGraph(flow);
    const targetPosition = position ?? { x: 280, y: Math.max(180, ...graph.nodes.map((node) => node.position.y + 170)) };
    let nextEdges = graph.edges;
    const selected = flow.steps.find((item) => item.id === selectedId);
    const terminal = [...flow.steps.map((item) => item.id), TRIGGER_NODE_ID].reverse().find((id) => !graph.edges.some((edge) => edge.source === id));
    const source = selectedId && selectedId !== TRIGGER_NODE_ID && selected?.type === "condicao" ? undefined : (selectedId || terminal);
    if (source && !position) nextEdges = [...nextEdges.filter((edge) => edge.source !== source), { id: crypto.randomUUID(), source, target: step.id }];
    onChange({ steps: [...flow.steps, step], graph: { nodes: [...graph.nodes, { id: step.id, position: targetPosition }], edges: nextEdges } });
    setSelectedId(step.id);
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    const type = event.dataTransfer.getData("application/selvagem-crm") as StepType;
    if (!palette.includes(type)) return;
    addBlock(type, screenToFlowPosition({ x: event.clientX, y: event.clientY }));
  };

  const removeSelected = () => {
    if (!selectedStep) return;
    const graph = ensureFlowGraph(flow);
    onChange({
      steps: flow.steps.filter((step) => step.id !== selectedStep.id),
      graph: { nodes: graph.nodes.filter((node) => node.id !== selectedStep.id), edges: graph.edges.filter((edge) => edge.source !== selectedStep.id && edge.target !== selectedStep.id) },
    });
    setSelectedId(TRIGGER_NODE_ID);
  };

  return (
    <div className="relative h-[620px] min-h-[620px] flex-1 overflow-hidden rounded-xl border bg-muted/25" onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }} onDrop={onDrop}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={(changes) => setNodes((current) => changes.applyTo(current))}
        onEdgesChange={(changes) => setEdges((current) => changes.applyTo(current))}
        onNodesDelete={(deleted) => {
          const ids = new Set(deleted.map((node) => node.id));
          const graph = ensureFlowGraph(flow);
          onChange({ steps: flow.steps.filter((step) => !ids.has(step.id)), graph: { nodes: graph.nodes.filter((node) => !ids.has(node.id)), edges: graph.edges.filter((edge) => !ids.has(edge.source) && !ids.has(edge.target)) } });
        }}
        onEdgesDelete={(deleted) => {
          const ids = new Set(deleted.map((edge) => edge.id));
          const graph = ensureFlowGraph(flow);
          onChange({ graph: { ...graph, edges: graph.edges.filter((edge) => !ids.has(edge.id)) } });
        }}
        onConnect={onConnect}
        onNodeClick={(_, node) => setSelectedId(node.id)}
        onNodeDragStop={(_, node) => {
          const graph = ensureFlowGraph(flow);
          onChange({ graph: { ...graph, nodes: graph.nodes.map((item) => item.id === node.id ? { ...item, position: node.position } : item) } });
        }}
        onPaneClick={() => setSelectedId("")}
        fitView
        fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
        minZoom={0.25}
        maxZoom={1.6}
        deleteKeyCode={["Backspace", "Delete"]}
        connectionLineStyle={{ stroke: "var(--primary)", strokeWidth: 2 }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="var(--border)" />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap position="bottom-right" pannable zoomable nodeColor="var(--muted)" maskColor="var(--background)" className="!bg-card" />
        <Panel position="top-left" className="!m-3 w-[174px] rounded-xl border bg-card p-2 shadow-lg">
          <div className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold"><Plus className="h-3.5 w-3.5" />Blocos</div>
          <div className="space-y-1">
            {palette.map((type) => { const info = blockInfo[type]; return (
              <button key={type} draggable onDragStart={(event) => { event.dataTransfer.setData("application/selvagem-crm", type); event.dataTransfer.effectAllowed = "copy"; }} onClick={() => addBlock(type)} className="flex w-full cursor-grab items-center gap-2 rounded-lg border border-transparent px-2 py-2 text-left text-xs font-medium hover:border-border hover:bg-muted active:cursor-grabbing" title="Arraste para a área ou clique para adicionar">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md ${info.tone}`}><info.icon className="h-3.5 w-3.5" /></span><span className="leading-tight">{info.label}</span>
              </button>
            ); })}
          </div>
          <div className="mt-2 flex items-start gap-1.5 border-t px-1 pt-2 text-[10px] leading-relaxed text-muted-foreground"><MousePointer2 className="mt-0.5 h-3 w-3 shrink-0" />Arraste blocos e puxe os pontos para conectar.</div>
        </Panel>
        {selectedId && <Panel position="top-right" className="!m-3 max-h-[calc(100%-24px)] w-[292px] overflow-y-auto rounded-xl border bg-card shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-3"><div className="text-sm font-semibold">{selectedStep ? blockInfo[selectedStep.type].label : "Configurar gatilho"}</div><button onClick={() => setSelectedId("")} aria-label="Fechar configurações" className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button></div>
          <div className="space-y-4 p-4">
            {!selectedStep ? <>
              <label className="block space-y-1.5 text-xs font-medium">Quando acontecer
                <select className={field} value={flow.trigger.type} onChange={(event) => onChange({ trigger: { type: event.target.value as TriggerType } })}>{Object.entries(triggers).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              </label>
              {flow.trigger.type === "tag_aplicada" && <label className="block space-y-1.5 text-xs font-medium">Nome da tag<Input placeholder="Ex.: fechado" value={flow.trigger.value ?? ""} onChange={(event) => onChange({ trigger: { ...flow.trigger, value: event.target.value } })} /></label>}
              {flow.trigger.type === "sem_resposta" && <label className="block space-y-1.5 text-xs font-medium">Minutos sem resposta<Input type="number" min={1} value={flow.trigger.minutes ?? 60} onChange={(event) => onChange({ trigger: { ...flow.trigger, minutes: Number(event.target.value) } })} /></label>}
              <p className="rounded-lg bg-muted p-3 text-xs leading-relaxed text-muted-foreground">O gatilho inicia somente o caminho conectado ao ponto inferior dele.</p>
            </> : <>
              {["mensagem", "lembrar_pagamento", "followup_passeio"].includes(selectedStep.type) && <label className="block space-y-1.5 text-xs font-medium">Mensagem<Textarea rows={5} value={selectedStep.config.text ?? ""} onChange={(event) => updateStep(selectedStep.id, { text: event.target.value })} /><span className="block font-normal text-muted-foreground">Use {"{nome}"}, {"{passeio}"} e {"{valor}"}.</span></label>}
              {selectedStep.type === "aguardar" && <label className="block space-y-1.5 text-xs font-medium">Tempo de espera em minutos<Input type="number" min={1} value={selectedStep.config.minutes ?? 30} onChange={(event) => updateStep(selectedStep.id, { minutes: Number(event.target.value) })} /></label>}
              {["aplicar_tag", "remover_tag", "condicao"].includes(selectedStep.type) && <label className="block space-y-1.5 text-xs font-medium">Nome da tag<Input placeholder="Ex.: fechado" value={selectedStep.config.tag ?? ""} onChange={(event) => updateStep(selectedStep.id, { tag: event.target.value })} /></label>}
              {selectedStep.type === "condicao" && <p className="rounded-lg bg-accent/40 p-3 text-xs leading-relaxed text-accent-foreground">Conecte a saída verde ao caminho de quem tem a tag e a vermelha ao caminho de quem não tem.</p>}
              {selectedStep.type === "lembrar_pagamento" && <p className="rounded-lg bg-muted p-3 text-xs leading-relaxed text-muted-foreground">O PIX ou link, o valor e o horário limite são anexados automaticamente.</p>}
              {selectedStep.type === "followup_passeio" && <><div className="flex items-center justify-between text-sm"><span>Enviar foto do passeio</span><Switch checked={!!selectedStep.config.withPhotos} onCheckedChange={(checked) => updateStep(selectedStep.id, { withPhotos: checked })} /></div><label className="block space-y-1.5 text-xs font-medium">Desconto (%)<Input type="number" min={0} max={100} value={selectedStep.config.discount ?? 0} onChange={(event) => updateStep(selectedStep.id, { discount: Number(event.target.value) })} /></label></>}
              <Button variant="outline" size="sm" className="w-full text-destructive" onClick={removeSelected}><Trash2 className="mr-2 h-4 w-4" />Excluir bloco</Button>
            </>}
          </div>
        </Panel>}
      </ReactFlow>
    </div>
  );
}

export function FlowCanvas(props: { flow: Flow; onChange: (patch: Partial<Flow>) => void }) {
  return <ReactFlowProvider><Canvas {...props} /></ReactFlowProvider>;
}
