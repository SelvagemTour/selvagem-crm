import { useMutation } from "@tanstack/react-query";
import { CrmRouteError, CrmNotFound } from "@/components/app/CrmRouteError";
import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { Play, Plus, Trash2, Workflow, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { FlowCanvas } from "@/components/flows/FlowCanvas";
import { TRIGGER_NODE_ID } from "@/lib/flow-graph";
import { useStore } from "@/lib/store";
import type { Flow, TriggerType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/fluxos")({
  beforeLoad: async () => {
    const { data: isComercial } = await supabase.rpc("crm_is_comercial");
    if (isComercial) {
      throw redirect({ to: "/painel" });
    }
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({ meta: [{ title: "Automações — Selvagem CRM" }, { name: "description", content: "Construtor visual de automações de WhatsApp com blocos arrastáveis e condições." }, { property: "og:title", content: "Automações — Selvagem CRM" }, { property: "og:description", content: "Construtor visual de réguas de WhatsApp." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Fluxos,
  errorComponent: CrmRouteError,
  notFoundComponent: CrmNotFound,
});

const triggers: Record<TriggerType, string> = { tag_aplicada: "Tag aplicada", sem_resposta: "Tempo sem resposta", pagamento_pendente: "Reserva pendente de pagamento", mensagem_recebida: "Mensagem recebida" };

function Fluxos() {
  const { flows, saveFlow, deleteFlow, logs, customers } = useStore();
  const [selId, setSelId] = useState(flows[0]?.id);
  const [draft, setDraft] = useState<Flow>();
  const [confirmLive, setConfirmLive] = useState(false);
  const flow = draft ?? flows.find((item) => item.id === selId);
  const persisted = flows.find(item => item.id === flow?.id);
  const dirty = !!flow && JSON.stringify(flow) !== JSON.stringify(persisted);
  const save = useMutation({ mutationFn: saveFlow, onSuccess: saved => {
    setDraft(undefined); setSelId(saved.id); setConfirmLive(false); toast.success(saved.active ? saved.execution === "live" ? "Fluxo salvo e ativo para envio real." : "Fluxo salvo e ativo para simulação." : "Fluxo salvo e pausado.");
  } });
  const remove = useMutation({ mutationFn: deleteFlow, onSuccess: () => {
    setDraft(undefined); setSelId(undefined); toast.success("Fluxo excluído.");
  } });
  const update = (patch: Partial<Flow>) => { if (flow) setDraft({ ...flow, ...patch }); };
  const select = (item: Flow) => {
    if (dirty && !window.confirm("Descartar alterações não salvas?")) return;
    setDraft(undefined); setSelId(item.id); save.reset();
  };

  const createFlow = () => {
    const next: Flow = {
      id: crypto.randomUUID(), name: "Novo fluxo", active: false, trigger: { type: "tag_aplicada", value: "" }, steps: [],
      graph: { nodes: [{ id: TRIGGER_NODE_ID, position: { x: 280, y: 40 } }], edges: [] },
    };
    if (dirty && !window.confirm("Descartar alterações não salvas?")) return;
    setDraft(next); setSelId(next.id); save.reset();
  };

  return (
    <div>
      <PageHeader title="Automações" subtitle="Salve seus fluxos e escolha simulação ou envio real. Agendamentos são verificados duas vezes ao dia."
        actions={<Button disabled={save.isPending || remove.isPending} onClick={createFlow}><Plus className="mr-2 h-4 w-4" />Novo fluxo</Button>} />
      <div className="grid xl:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="border-b p-4 xl:border-b-0 xl:border-r">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Workflow className="h-4 w-4" />Seus fluxos</div>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">{flows.map((item) => (
            <button key={item.id} disabled={save.isPending || remove.isPending} onClick={() => select(item)} className={`w-full rounded-xl border p-3 text-left transition ${item.id === selId ? "border-primary bg-primary/5 ring-1 ring-primary/10" : "bg-card hover:bg-muted/50"}`}>
              <div className="flex items-center gap-2"><span className={`h-2 w-2 shrink-0 rounded-full ${item.active ? "bg-success" : "bg-muted-foreground/40"}`} /><span className="truncate text-sm font-semibold">{item.name}</span></div>
              <div className="mt-1.5 text-xs text-muted-foreground">{triggers[item.trigger.type]} · {item.steps.length} blocos</div>
              <div className="mt-1 text-xs text-muted-foreground">{logs.filter((log) => log.flowId === item.id).length} disparos</div>
            </button>
          ))}</div>
        </aside>
        {flow ? <section className="min-w-0 p-3 lg:p-4">
          {(save.error || remove.error) && <p role="alert" className="mb-3 text-sm text-destructive">{(save.error ?? remove.error)?.message}</p>}
          <p className="mb-3 text-xs text-muted-foreground">{dirty ? "Alterações não salvas" : "Salvo no Supabase"} · {persisted?.active ? persisted.execution === "live" ? "Ativo para envio real" : "Ativo somente para simulação" : "Pausado"}</p>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Input aria-label="Nome do fluxo" disabled={save.isPending || remove.isPending} value={flow.name} onChange={(event) => update({ name: event.target.value })} className="max-w-xs font-semibold" />
            <Button disabled={save.isPending || remove.isPending} variant="outline" onClick={() => save.mutate({ ...flow, active: false })}><Save className="mr-2 h-4 w-4" />{save.isPending ? "Salvando…" : "Salvar"}</Button>
            <select aria-label="Modo de execução" value={flow.execution ?? "simulation"} disabled={save.isPending || remove.isPending} onChange={event => update({ execution: event.target.value === "live" ? "live" : "simulation" })} className="rounded-md border bg-background p-2 text-sm"><option value="simulation">Somente simulação</option><option value="live">Envio real pelo WhatsApp</option></select>
            <Button disabled={save.isPending || remove.isPending} onClick={() => flow.execution === "live" ? setConfirmLive(true) : save.mutate({ ...flow, active: true, execution: "simulation" })}>Salvar e ativar</Button>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {!dirty && persisted?.active && !save.isPending && !remove.isPending ? <Button variant="outline" asChild><Link to="/configuracoes" search={{ tab: "simulador", flow: flow.id }}><Play className="mr-2 h-4 w-4" />Simular</Link></Button> : <Button variant="outline" disabled><Play className="mr-2 h-4 w-4" />Simular</Button>}
              <Button disabled={save.isPending || remove.isPending} variant="ghost" size="icon" aria-label="Excluir fluxo" onClick={() => {
                if (!window.confirm("Excluir este fluxo? Esta ação não pode ser desfeita.")) return;
                if (!persisted) { setDraft(undefined); setSelId(undefined); } else remove.mutate(flow.id);
              }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
          <fieldset disabled={save.isPending || remove.isPending} className={save.isPending || remove.isPending ? "pointer-events-none opacity-60" : ""}><FlowCanvas flow={flow} onChange={update} /></fieldset>
          <div className="mt-3 rounded-xl border bg-card p-3">
            <div className="mb-2 text-xs font-semibold">Últimos disparos deste fluxo</div>
            <div className="grid gap-2 lg:grid-cols-3">{logs.filter((log) => log.flowId === flow.id).slice(0, 3).map((log) => <div key={log.id} className="rounded-lg bg-muted/60 p-2.5 text-xs"><div className="font-medium">{customers.find((customer) => customer.id === log.customerId)?.name} · {log.action}</div><div className="mt-1 line-clamp-2 whitespace-pre-line text-muted-foreground">{log.text}</div></div>)}{!logs.some((log) => log.flowId === flow.id) && <p className="text-xs text-muted-foreground">Envios reais aparecem aqui. Os resultados dos testes ficam somente no Simulador.</p>}</div>
          </div>
        </section> : <div className="grid min-h-[500px] place-items-center p-8 text-center"><div><Workflow className="mx-auto mb-3 h-8 w-8 text-muted-foreground" /><p className="text-sm text-muted-foreground">Crie um fluxo para começar.</p></div></div>}
      </div>
      <AlertDialog open={confirmLive} onOpenChange={value => { if (!save.isPending) setConfirmLive(value); }}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Ativar envio real pelo WhatsApp?</AlertDialogTitle><AlertDialogDescription>Este fluxo poderá enviar mensagens reais aos clientes quando o gatilho ocorrer. A verificação acontece duas vezes ao dia (09h e 21h de Brasília), podendo haver atraso de até aproximadamente 12 horas após o horário programado. O agendador precisa estar configurado na hospedagem. Salvar sem ativar pausa o fluxo.</AlertDialogDescription></AlertDialogHeader>
          {save.error && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
          <AlertDialogFooter><AlertDialogCancel disabled={save.isPending}>Cancelar</AlertDialogCancel><Button disabled={save.isPending} onClick={() => flow && save.mutate({ ...flow, active: true, execution: "live" })}>{save.isPending ? "Salvando…" : "Confirmar ativação real"}</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
