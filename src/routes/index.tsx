import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, TagBadge } from "@/components/app/AppShell";
import { ago, brl, useStore } from "@/lib/store";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Painel — Rota Atende" }, { name: "description", content: "Visão geral de leads, pagamentos pendentes e automações da sua agência." }, { property: "og:title", content: "Painel — Rota Atende" }, { property: "og:description", content: "Visão geral de leads, pagamentos pendentes e automações." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { customers, flows, logs } = useStore();
  const pending = customers.filter((c) => c.tags.includes("aguardando pagamento"));
  const closed = customers.filter((c) => c.tags.includes("fechado"));
  const stats = [
    { l: "Leads", v: customers.length }, { l: "Aguardando pagamento", v: pending.length, s: brl(pending.reduce((a, c) => a + (c.pendingPayment?.value ?? 0), 0)) },
    { l: "Fechados", v: closed.length }, { l: "Automações ativas", v: flows.filter((f) => f.active).length, s: `${logs.length} disparos` },
  ];
  return (
    <div>
      <PageHeader title="Visão geral" subtitle="O que precisa de atenção hoje" />
      <div className="grid gap-4 p-6 sm:grid-cols-2 lg:p-8 xl:grid-cols-4">
        {stats.map((s) => <Card key={s.l} className="p-5"><div className="text-sm text-muted-foreground">{s.l}</div><div className="mt-1 font-display text-3xl font-bold tracking-tight">{s.v}</div>{s.s && <div className="text-xs text-muted-foreground">{s.s}</div>}</Card>)}
      </div>
      <div className="px-8 pb-8">
        <h2 className="mb-3 font-display text-lg font-bold">Conversas recentes</h2>
        <div className="space-y-2">
          {[...customers].sort((a, b) => b.lastInteraction - a.lastInteraction).map((c) => (
            <Link key={c.id} to="/atendimento" search={{ c: c.id }} className="flex items-center gap-4 rounded-xl border bg-card p-4 transition hover:border-primary">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-secondary font-semibold">{c.name[0]}</div>
              <div className="min-w-0 flex-1"><div className="font-medium">{c.name}</div><div className="truncate text-sm text-muted-foreground">{c.summary}</div></div>
              <div className="hidden gap-1 lg:flex">{c.tags.slice(0, 2).map((t) => <TagBadge key={t} tag={t} />)}</div>
              <div className="text-xs text-muted-foreground">{ago(c.lastInteraction)}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
