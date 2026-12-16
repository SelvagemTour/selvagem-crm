import { useSuspenseQuery } from "@tanstack/react-query";
import { CrmRouteError, CrmNotFound } from "@/components/app/CrmRouteError";
import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Play, Send } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, TagBadge } from "@/components/app/AppShell";
import { StoreProvider, useStore } from "@/lib/simulation-store";
import { parseIncoming, samplePayload } from "@/lib/evolution";
import type { TriggerType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/simulador")({
  validateSearch: (search: Record<string, unknown>): { flow?: string } => typeof search["flow"] === "string" ? { flow: search["flow"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({ meta: [{ title: "Simulador — Selvagem CRM" }, { name: "description", content: "Teste o recebimento de mensagens e os disparos automáticos com dados de exemplo." }, { property: "og:title", content: "Simulador — Selvagem CRM" }, { property: "og:description", content: "Playground de mensagens e automações." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Simulator,
  errorComponent: CrmRouteError,
  notFoundComponent: CrmNotFound,
});
function Simulator() {
  const { data } = useSuspenseQuery(crmQueryOptions);
  return <StoreProvider initialCustomers={data.customers} initialFlows={data.flows} tours={data.tours}><Sim /></StoreProvider>;
}
const presets = ["Oi! Quanto custa o passeio de buggy para 2 pessoas?", "Quero fechar o mergulho em Maracajaú, me manda o pix", "Paguei! Segue o comprovante", "Tem catamarã no pôr do sol amanhã?"];

function Sim() {
  const { receiveMessage, triggerEvent, customers, logs, flows } = useStore();
  const [phone, setPhone] = useState(""); const [name, setName] = useState("");
  const [text, setText] = useState<string>("");
  const [payload, setPayload] = useState(""); const [lastId, setLastId] = useState<string>();
  const [target, setTarget] = useState<string>(customers[0]?.id ?? "");
  const { flow: requestedFlow } = Route.useSearch();
  const [flowId, setFlowId] = useState(requestedFlow ?? flows[0]?.id ?? "");
  const selectedFlow = flows.find(f => f.id === flowId);
  const last = customers.find((c) => c.id === lastId);

  const send = (raw?: string): void => {
    try {
      const p = raw ? JSON.parse(raw) : samplePayload(phone, name, text);
      setPayload(JSON.stringify(p, null, 2));
      const m = parseIncoming(p); if (!m) { toast.error("Evento ignorado (não é mensagem recebida)"); return; }
      const c = receiveMessage(m.phone, m.text, m.name); setLastId(c.id); toast.success("Webhook simulado; dados reais preservados");
    } catch { toast.error("JSON inválido"); }
  };
  const fire = (t: TriggerType): void => { if (!target || !selectedFlow) return; const n = triggerEvent(target, t, selectedFlow.trigger.value, selectedFlow.id); n ? toast.success(`${n} fluxo(s) executado(s)`) : toast("Nenhum fluxo ativo para esse gatilho"); };

  return (
    <div>
      <PageHeader title="Simulador" subtitle="Cópias dos contatos e fluxos salvos. Nenhum teste altera o CRM ou envia mensagens no WhatsApp." />
      <div className="grid gap-6 p-8 xl:grid-cols-2">
        <Card className="space-y-3 p-6">
          <h3 className="font-display text-lg">1. Simular mensagem recebida</h3>
          <div className="grid grid-cols-2 gap-2"><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telefone" /><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" /></div>
          <div className="flex flex-wrap gap-1">{presets.map((p) => <button key={p} onClick={() => setText(p)} className="rounded-full bg-secondary px-2 py-1 text-xs">{p.slice(0, 32)}…</button>)}</div>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} />
          <Button onClick={() => send()}><Send className="mr-1 h-4 w-4" />Simular webhook</Button>
          {payload && <><div className="text-xs text-muted-foreground">Payload Evolution (editável — reenvie para testar):</div>
            <Textarea className="font-mono text-xs" rows={10} value={payload} onChange={(e) => setPayload(e.target.value)} />
            <Button variant="outline" size="sm" onClick={() => send(payload)}>Reenviar payload editado</Button></>}
          {last && <div className="rounded-lg border bg-muted/40 p-3 text-sm"><div className="font-medium">{last.name} · Resultado somente da simulação</div>
            <div className="my-1 text-muted-foreground">{last.summary}</div><div className="flex flex-wrap gap-1">{last.tags.map((t) => <TagBadge key={t} tag={t} />)}</div></div>}
        </Card>
        <Card className="space-y-3 p-6">
          <h3 className="font-display text-lg">2. Disparar gatilho manualmente</h3>
          <select aria-label="Contato para teste" className="w-full rounded-md border bg-background p-2 text-sm" value={target} onChange={(e) => setTarget(e.target.value)}>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select aria-label="Automação para teste" className="w-full rounded-md border bg-background p-2 text-sm" value={flowId} onChange={e => setFlowId(e.target.value)}>{flows.map(f => <option key={f.id} value={f.id}>{f.name} · {f.active ? "Ativo na simulação" : "Pausado"}</option>)}</select>
          {!flows.length && <p className="text-sm text-muted-foreground">Salve e ative um fluxo em Automações para testar aqui.</p>}
          <Button disabled={!target || !selectedFlow?.active} onClick={() => selectedFlow && fire(selectedFlow.trigger.type)}><Play className="mr-1 h-3 w-3" />Testar automação selecionada</Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => fire("pagamento_pendente")}><Play className="mr-1 h-3 w-3" />Pagamento pendente</Button>
            <Button variant="outline" onClick={() => fire("sem_resposta")}><Play className="mr-1 h-3 w-3" />Tempo sem resposta</Button>
          </div>
          <h3 className="pt-4 font-display text-lg">Logs de disparos</h3>
          <div className="max-h-[480px] space-y-2 overflow-y-auto">{logs.length === 0 && <p className="text-sm text-muted-foreground">Nada disparado ainda.</p>}
            {logs.map((l) => <div key={l.id} className="rounded-lg border p-2 text-xs"><div className="font-medium">{customers.find((c) => c.id === l.customerId)?.name} · {l.action} <span className="text-muted-foreground">({l.flowName}) {new Date(l.at).toLocaleTimeString("pt-BR")}</span></div><div className="whitespace-pre-line text-muted-foreground">{l.text}</div></div>)}</div>
        </Card>
      </div>
    </div>
  );
}
