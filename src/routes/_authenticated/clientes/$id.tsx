import { DeleteCustomer } from "@/components/app/DeleteCustomer";
import { useNavigate } from "@tanstack/react-router";
import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Phone, Mail, MapPin, Sparkles } from "lucide-react";
import { PageHeader, TagBadge } from "@/components/app/AppShell";
import { brl, useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/clientes/$id")({
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({ meta: [{ title: "Perfil do cliente — Selvagem CRM" }, { name: "description", content: "Contato, histórico de passeios e disparos automáticos do cliente." }, { property: "og:title", content: "Perfil do cliente — Selvagem CRM" }, { property: "og:description", content: "Histórico de passeios e disparos do cliente." }, { property: "og:type", content: "profile" }, { name: "twitter:card", content: "summary" }] }),
  component: Perfil,
});
function Perfil() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { customers, tours, logs } = useStore();
  const c = customers.find((x) => x.id === id);
  if (!c) return <div className="p-8">Cliente não encontrado. <Link to="/clientes" className="text-primary">Voltar</Link></div>;
  const myLogs = logs.filter((l) => l.customerId === c.id);
  const st = { realizado: "bg-success/15 text-success", agendado: "bg-primary/10 text-primary", pendente: "bg-warning/25" };
  return (
    <div>
      <PageHeader title={c.name} subtitle={`Cliente desde ${new Date(c.createdAt).toLocaleDateString("pt-BR")}`} actions={<div className="flex gap-2"><DeleteCustomer id={c.id} name={c.name} onDeleted={() => void navigate({ to: "/clientes" })} /><Button asChild><Link to="/atendimento" search={{ c: c.id }}>Abrir conversa</Link></Button></div>} />
      <div className="grid gap-6 p-8 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card className="space-y-2 p-5 text-sm">
            <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />+{c.phone}</div>
            {c.email && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{c.email}</div>}
            {c.city && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" />{c.city}</div>}
            <div className="flex flex-wrap gap-1 pt-2">{c.tags.map((t) => <TagBadge key={t} tag={t} />)}</div>
          </Card>
          <Card className="p-5 text-sm"><div className="mb-1 flex items-center gap-1 font-medium text-primary"><Sparkles className="h-4 w-4" />Resumo da IA</div>{c.summary}</Card>
        </div>
        <div className="space-y-6">
          <Card className="p-5"><h3 className="mb-3 font-display text-lg">Passeios e compras</h3>
            {c.purchases.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma compra ainda.</p> :
              <div className="space-y-2">{c.purchases.map((p) => { const t = tours.find((x) => x.id === p.tourId); return (
                <div key={p.id} className="flex items-center gap-3 rounded-lg border p-3">
                  {t && <img src={t.image} alt="" className="h-12 w-12 rounded object-cover" />}
                  <div className="flex-1"><div className="font-medium">{t?.name}</div><div className="text-xs text-muted-foreground">{new Date(p.date).toLocaleDateString("pt-BR")}</div></div>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${st[p.status]}`}>{p.status}</span><div className="w-24 text-right text-sm">{brl(p.value)}</div>
                </div>); })}</div>}
          </Card>
          <Card className="p-5"><h3 className="mb-3 font-display text-lg">Histórico de disparos automáticos</h3>
            {myLogs.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum disparo ainda. Teste no Simulador.</p> :
              <div className="space-y-2">{myLogs.map((l) => (
                <div key={l.id} className="border-l-2 border-primary pl-3 text-sm"><div className="font-medium">{l.action} <span className="text-xs font-normal text-muted-foreground">· {l.flowName} · {new Date(l.at).toLocaleTimeString("pt-BR")} · {l.status}</span></div><div className="whitespace-pre-line text-muted-foreground">{l.text}</div></div>))}</div>}
          </Card>
        </div>
      </div>
    </div>
  );
}
