import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Play, Plus, Trash2, Workflow } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { FlowCanvas } from "@/components/flows/FlowCanvas";
import { TRIGGER_NODE_ID } from "@/lib/flow-graph";
import { useStore } from "@/lib/store";
import type { Flow, TriggerType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_authenticated/fluxos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({ meta: [{ title: "Automações — Selvagem CRM" }, { name: "description", content: "Construtor visual de automações de WhatsApp com blocos arrastáveis e condições." }, { property: "og:title", content: "Automações — Selvagem CRM" }, { property: "og:description", content: "Construtor visual de réguas de WhatsApp." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Fluxos,
});

const triggers: Record<TriggerType, string> = { tag_aplicada: "Tag aplicada", sem_resposta: "Tempo sem resposta", pagamento_pendente: "Reserva pendente de pagamento", mensagem_recebida: "Mensagem recebida" };

function Fluxos() {
  const { flows, saveFlow, deleteFlow, logs, customers, triggerEvent } = useStore();
  const [selId, setSelId] = useState(flows[0]?.id);
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const flow = flows.find((item) => item.id === selId);
  const update = (patch: Partial<Flow>) => { if (flow) saveFlow({ ...flow, ...patch }); };

  const createFlow = () => {
    const next: Flow = {
      id: crypto.randomUUID(), name: "Novo fluxo", active: false, trigger: { type: "tag_aplicada", value: "" }, steps: [],
      graph: { nodes: [{ id: TRIGGER_NODE_ID, position: { x: 280, y: 40 } }], edges: [] },
    };
    saveFlow(next); setSelId(next.id);
  };

  const simulate = () => {
    if (!flow || !customerId) return;
    const count = triggerEvent(customerId, flow.trigger.type, flow.trigger.value);
    if (count) toast.success("Simulação concluída. Confira os logs abaixo.");
    else toast("Ative o fluxo antes de simular.");
  };

  return (
    <div>
      <PageHeader title="Automações" subtitle="Arraste blocos, conecte caminhos e teste cada automação antes de ativar."
        actions={<Button onClick={createFlow}><Plus className="mr-2 h-4 w-4" />Novo fluxo</Button>} />
      <div className="grid xl:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="border-b p-4 xl:border-b-0 xl:border-r">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Workflow className="h-4 w-4" />Seus fluxos</div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">{flows.map((item) => (
            <button key={item.id} onClick={() => setSelId(item.id)} className={`w-full rounded-xl border p-3 text-left transition ${item.id === selId ? "border-primary bg-primary/5 ring-1 ring-primary/10" : "bg-card hover:bg-muted/50"}`}>
              <div className="flex items-center gap-2"><span className={`h-2 w-2 shrink-0 rounded-full ${item.active ? "bg-success" : "bg-muted-foreground/40"}`} /><span className="truncate text-sm font-semibold">{item.name}</span></div>
              <div className="mt-1.5 text-xs text-muted-foreground">{triggers[item.trigger.type]} · {item.steps.length} blocos</div>
              <div className="mt-1 text-xs text-muted-foreground">{logs.filter((log) => log.flowId === item.id).length} disparos</div>
            </button>
          ))}</div>
        </aside>
        {flow ? <section className="min-w-0 p-3 lg:p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Input aria-label="Nome do fluxo" value={flow.name} onChange={(event) => update({ name: event.target.value })} className="max-w-xs font-semibold" />
            <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium"><Switch checked={flow.active} onCheckedChange={(active) => update({ active })} />{flow.active ? "Ativo" : "Pausado"}</label>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <select aria-label="Cliente para simulação" className="h-9 max-w-[170px] rounded-md border bg-background px-2 text-sm" value={customerId} onChange={(event) => setCustomerId(event.target.value)}>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select>
              <Button variant="outline" onClick={simulate}><Play className="mr-2 h-4 w-4" />Simular</Button>
              <Button variant="ghost" size="icon" aria-label="Excluir fluxo" onClick={() => { deleteFlow(flow.id); setSelId(flows.find((item) => item.id !== flow.id)?.id); toast("Fluxo removido"); }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
          <FlowCanvas flow={flow} onChange={update} />
          <div className="mt-3 rounded-xl border bg-card p-3">
            <div className="mb-2 text-xs font-semibold">Últimos disparos deste fluxo</div>
            <div className="grid gap-2 lg:grid-cols-3">{logs.filter((log) => log.flowId === flow.id).slice(0, 3).map((log) => <div key={log.id} className="rounded-lg bg-muted/60 p-2.5 text-xs"><div className="font-medium">{customers.find((customer) => customer.id === log.customerId)?.name} · {log.action}</div><div className="mt-1 line-clamp-2 whitespace-pre-line text-muted-foreground">{log.text}</div></div>)}{!logs.some((log) => log.flowId === flow.id) && <p className="text-xs text-muted-foreground">Escolha um cliente e clique em Simular para ver os caminhos executados.</p>}</div>
          </div>
        </section> : <div className="grid min-h-[500px] place-items-center p-8 text-center"><div><Workflow className="mx-auto mb-3 h-8 w-8 text-muted-foreground" /><p className="text-sm text-muted-foreground">Crie um fluxo para começar.</p></div></div>}
      </div>
    </div>
  );
}
