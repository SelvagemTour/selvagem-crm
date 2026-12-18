import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Play, Send } from "lucide-react";
import { toast } from "sonner";
import { TagBadge } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { crmQueryOptions } from "@/lib/crm.functions";
import { parseIncoming, samplePayload } from "@/lib/evolution";
import { StoreProvider, useStore } from "@/lib/simulation-store";
import type { TriggerType } from "@/lib/types";

const presets = ["Oi! Quanto custa o passeio de buggy para 2 pessoas?", "Quero fechar o mergulho em Maracajaú, me manda o pix", "Paguei! Segue o comprovante", "Tem catamarã no pôr do sol amanhã?"];

export function SimulatorPanel({ requestedFlow }: { requestedFlow?: string | undefined }) {
  const { data } = useSuspenseQuery(crmQueryOptions);
  return <StoreProvider initialCustomers={data.customers} initialFlows={data.flows} tours={data.tours}><Simulator requestedFlow={requestedFlow} /></StoreProvider>;
}

function Simulator({ requestedFlow }: { requestedFlow?: string | undefined }) {
  const { receiveMessage, triggerEvent, customers, logs, flows } = useStore();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [payload, setPayload] = useState("");
  const [lastId, setLastId] = useState<string>();
  const [target, setTarget] = useState(customers[0]?.id ?? "");
  const [flowId, setFlowId] = useState(requestedFlow ?? flows[0]?.id ?? "");
  const selectedFlow = flows.find((flow) => flow.id === flowId);
  const last = customers.find((customer) => customer.id === lastId);

  const send = (raw?: string): void => {
    try {
      const nextPayload = raw ? JSON.parse(raw) : samplePayload(phone, name, text);
      setPayload(JSON.stringify(nextPayload, null, 2));
      const message = parseIncoming(nextPayload);
      if (!message) { toast.error("Evento ignorado (não é mensagem recebida)"); return; }
      const customer = receiveMessage(message.phone, message.text, message.name);
      setLastId(customer.id);
      setTarget(customer.id);
      toast.success("Webhook simulado; dados reais preservados");
    } catch {
      toast.error("JSON inválido ou dados da mensagem incompletos");
    }
  };

  const fire = (type: TriggerType): void => {
    if (!target || !selectedFlow) return;
    const count = triggerEvent(target, type, selectedFlow.trigger.value, selectedFlow.id);
    if (count) toast.success(`${count} fluxo(s) executado(s)`);
    else toast("Nenhum fluxo ativo para esse gatilho");
  };

  return (
    <section aria-label="Simulador de automações" className="space-y-6">
      <div><h2 className="font-display text-lg font-bold">Simulador</h2><p className="mt-1 text-sm text-muted-foreground">Cópias dos contatos e fluxos salvos. Nenhum teste altera o CRM ou envia mensagens no WhatsApp.</p></div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="space-y-3 p-6">
          <h3 className="font-display text-lg">1. Simular mensagem recebida</h3>
          <div className="grid gap-2 sm:grid-cols-2"><Input aria-label="Telefone para simulação" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Telefone" /><Input aria-label="Nome para simulação" value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome" /></div>
          <div className="flex flex-wrap gap-1">{presets.map((preset) => <button type="button" key={preset} onClick={() => setText(preset)} className="rounded-full bg-secondary px-2 py-1 text-xs">{preset.slice(0, 32)}…</button>)}</div>
          <Textarea aria-label="Mensagem para simulação" value={text} onChange={(event) => setText(event.target.value)} rows={2} />
          <Button onClick={() => send()}><Send className="mr-2 h-4 w-4" />Simular webhook</Button>
          {payload && <><div className="text-xs text-muted-foreground">Payload Evolution (editável — reenvie para testar):</div><Textarea aria-label="Payload Evolution" className="font-mono text-xs" rows={10} value={payload} onChange={(event) => setPayload(event.target.value)} /><Button variant="outline" size="sm" onClick={() => send(payload)}>Reenviar payload editado</Button></>}
          {last && <div className="rounded-lg border bg-muted/40 p-3 text-sm"><div className="font-medium">{last.name} · Resultado somente da simulação</div><div className="my-1 text-muted-foreground">{last.summary}</div><div className="flex flex-wrap gap-1">{last.tags.map((tag) => <TagBadge key={tag} tag={tag} />)}</div></div>}
        </Card>
        <Card className="space-y-3 p-6">
          <h3 className="font-display text-lg">2. Disparar gatilho manualmente</h3>
          <select aria-label="Contato para teste" className="w-full rounded-md border bg-background p-2 text-sm" value={target} onChange={(event) => { setTarget(event.target.value); const contact = customers.find(item => item.id === event.target.value); if (contact) { setPhone(contact.phone); setName(contact.name); } }}>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select>
          {!customers.length && <p className="text-sm text-muted-foreground">Nenhum contato salvo. Simule primeiro uma mensagem recebida.</p>}
          <select aria-label="Automação para teste" className="w-full rounded-md border bg-background p-2 text-sm" value={flowId} onChange={(event) => setFlowId(event.target.value)}>{flows.map((flow) => <option key={flow.id} value={flow.id}>{flow.name} · {flow.active ? "Ativo na simulação" : "Pausado"}</option>)}</select>
          {!flows.length && <p className="text-sm text-muted-foreground">Salve e ative um fluxo em Automações para testar aqui.</p>}
          <Button disabled={!target || !selectedFlow?.active} onClick={() => selectedFlow && fire(selectedFlow.trigger.type)}><Play className="mr-2 h-4 w-4" />Testar automação selecionada</Button>
          <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={!selectedFlow?.active} onClick={() => fire("pagamento_pendente")}><Play className="mr-2 h-4 w-4" />Pagamento pendente</Button><Button variant="outline" disabled={!selectedFlow?.active} onClick={() => fire("sem_resposta")}><Play className="mr-2 h-4 w-4" />Tempo sem resposta</Button></div>
          <h3 className="pt-4 font-display text-lg">Logs de disparos simulados</h3>
          <div className="max-h-[480px] space-y-2 overflow-y-auto">{logs.length === 0 && <p className="text-sm text-muted-foreground">Nada disparado ainda.</p>}{logs.map((log) => <div key={log.id} className="rounded-lg border p-2 text-xs"><div className="font-medium">{customers.find((customer) => customer.id === log.customerId)?.name} · {log.action} <span className="text-muted-foreground">({log.flowName}) {new Date(log.at).toLocaleTimeString("pt-BR")}</span></div><div className="whitespace-pre-line text-muted-foreground">{log.text}</div></div>)}</div>
        </Card>
      </div>
    </section>
  );
}
