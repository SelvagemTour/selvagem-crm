import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Zap, Clock, CreditCard, Image, MessageSquare, Tag, Trash2, Plus, ArrowDown } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { useStore } from "@/lib/store";
import type { Flow, Step, StepType, TriggerType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/fluxos")({
  head: () => ({ meta: [{ title: "Automações — Rota Atende" }, { name: "description", content: "Construtor visual de réguas de WhatsApp: pagamento pendente, follow-up e mais." }, { property: "og:title", content: "Automações — Rota Atende" }, { property: "og:description", content: "Construtor visual de réguas de WhatsApp." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Fluxos,
});
const triggers: Record<TriggerType, string> = { tag_aplicada: "Tag aplicada", sem_resposta: "Tempo sem resposta", pagamento_pendente: "Reserva pendente de pagamento", mensagem_recebida: "Mensagem recebida" };
const steps: Record<StepType, { label: string; icon: typeof Zap }> = {
  lembrar_pagamento: { label: "Lembrar pagamento (PIX/link)", icon: CreditCard }, followup_passeio: { label: "Follow-up do passeio", icon: Image },
  mensagem: { label: "Enviar mensagem", icon: MessageSquare }, aguardar: { label: "Aguardar", icon: Clock },
  aplicar_tag: { label: "Aplicar tag", icon: Tag }, remover_tag: { label: "Remover tag", icon: Tag },
};

function Fluxos() {
  const { flows, saveFlow, deleteFlow, logs } = useStore();
  const [selId, setSelId] = useState(flows[0]?.id);
  const f = flows.find((x) => x.id === selId);
  const up = (p: Partial<Flow>) => f && saveFlow({ ...f, ...p });
  const upStep = (id: string, cfg: Step["config"]) => f && up({ steps: f.steps.map((s) => (s.id === id ? { ...s, config: { ...s.config, ...cfg } } : s)) });
  const addStep = (type: StepType) => f && up({ steps: [...f.steps, { id: crypto.randomUUID(), type, config: type === "aguardar" ? { minutes: 30 } : type.includes("tag") ? { tag: "" } : { text: "Oi {nome}! " } }] });
  return (
    <div>
      <PageHeader title="Automações" subtitle="Réguas que enviam WhatsApp sozinhas. Variáveis: {nome} {passeio} {valor}"
        actions={<Button onClick={() => { const n: Flow = { id: crypto.randomUUID(), name: "Novo fluxo", active: false, trigger: { type: "tag_aplicada", value: "" }, steps: [] }; saveFlow(n); setSelId(n.id); }}><Plus className="mr-1 h-4 w-4" />Novo fluxo</Button>} />
      <div className="grid gap-6 p-8 lg:grid-cols-[260px_1fr]">
        <div className="space-y-2">{flows.map((x) => (
          <button key={x.id} onClick={() => setSelId(x.id)} className={`w-full rounded-xl border p-3 text-left text-sm ${x.id === selId ? "border-primary bg-card" : "bg-card/60"}`}>
            <div className="font-medium">{x.name}</div><div className="text-xs text-muted-foreground">{triggers[x.trigger.type]} · {x.steps.length} passos · {x.active ? "ativo" : "pausado"}</div>
            <div className="text-xs text-muted-foreground">{logs.filter((l) => l.flowId === x.id).length} disparos</div>
          </button>))}</div>
        {f && <div className="mx-auto w-full max-w-xl">
          <div className="mb-4 flex items-center gap-3"><Input value={f.name} onChange={(e) => up({ name: e.target.value })} className="font-medium" />
            <Switch checked={f.active} onCheckedChange={(v) => up({ active: v })} /><Button variant="ghost" size="icon" onClick={() => { deleteFlow(f.id); setSelId(flows[0]?.id); toast("Fluxo removido"); }}><Trash2 className="h-4 w-4" /></Button></div>
          <Card className="border-accent bg-accent/10 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><Zap className="h-4 w-4 text-accent" />Gatilho</div>
            <select className="w-full rounded-md border bg-background p-2 text-sm" value={f.trigger.type} onChange={(e) => up({ trigger: { type: e.target.value as TriggerType } })}>
              {Object.entries(triggers).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            {f.trigger.type === "tag_aplicada" && <Input className="mt-2" placeholder="Nome da tag (ex: fechado)" value={f.trigger.value ?? ""} onChange={(e) => up({ trigger: { ...f.trigger, value: e.target.value } })} />}
            {f.trigger.type === "sem_resposta" && <div className="mt-2 flex items-center gap-2 text-sm"><Input type="number" className="w-28" value={f.trigger.minutes ?? 60} onChange={(e) => up({ trigger: { ...f.trigger, minutes: +e.target.value } })} />minutos sem resposta do cliente</div>}
          </Card>
          {f.steps.map((s, i) => { const S = steps[s.type]; return (
            <div key={s.id}><ArrowDown className="mx-auto my-2 h-4 w-4 text-muted-foreground" />
              <Card className="p-4"><div className="mb-2 flex items-center gap-2 text-sm font-semibold"><S.icon className="h-4 w-4 text-primary" />{i + 1}. {S.label}
                <button className="ml-auto text-muted-foreground hover:text-destructive" onClick={() => up({ steps: f.steps.filter((x) => x.id !== s.id) })}><Trash2 className="h-4 w-4" /></button></div>
                {s.type === "aguardar" && <div className="flex items-center gap-2 text-sm"><Input type="number" className="w-28" value={s.config.minutes} onChange={(e) => upStep(s.id, { minutes: +e.target.value })} />minutos</div>}
                {s.type.includes("tag") && <Input value={s.config.tag} placeholder="tag" onChange={(e) => upStep(s.id, { tag: e.target.value })} />}
                {["mensagem", "lembrar_pagamento", "followup_passeio"].includes(s.type) && <Textarea value={s.config.text} onChange={(e) => upStep(s.id, { text: e.target.value })} rows={3} />}
                {s.type === "lembrar_pagamento" && <p className="mt-1 text-xs text-muted-foreground">Anexa automaticamente o PIX/link e o horário limite.</p>}
                {s.type === "followup_passeio" && <div className="mt-2 flex items-center gap-4 text-sm"><label className="flex items-center gap-2"><Switch checked={!!s.config.withPhotos} onCheckedChange={(v) => upStep(s.id, { withPhotos: v })} />Enviar foto</label>
                  <label className="flex items-center gap-2">Desconto %<Input type="number" className="w-20" value={s.config.discount ?? 0} onChange={(e) => upStep(s.id, { discount: +e.target.value })} /></label></div>}
              </Card></div>); })}
          <ArrowDown className="mx-auto my-2 h-4 w-4 text-muted-foreground" />
          <div className="flex flex-wrap justify-center gap-2 rounded-xl border border-dashed p-3">{Object.entries(steps).map(([k, v]) => <Button key={k} size="sm" variant="outline" onClick={() => addStep(k as StepType)}><v.icon className="mr-1 h-3 w-3" />{v.label}</Button>)}</div>
        </div>}
      </div>
    </div>
  );
}
