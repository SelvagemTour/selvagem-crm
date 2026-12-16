import { DeleteCustomer } from "@/components/app/DeleteCustomer";
import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, TagBadge } from "@/components/app/AppShell";
import { ago, brl, useStore } from "@/lib/store";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/clientes/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({ meta: [{ title: "Clientes — Selvagem CRM" }, { name: "description", content: "CRM de turismo com todos os leads que falaram pelo WhatsApp." }, { property: "og:title", content: "Clientes — Selvagem CRM" }, { property: "og:description", content: "CRM de turismo com leads do WhatsApp." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Clientes,
});
function Clientes() {
  const { customers } = useStore(); const [q, setQ] = useState("");
  const list = customers.filter((c) => (c.name + c.phone + c.tags.join()).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title="Clientes & Leads" subtitle="Todo contato do WhatsApp vira um cliente aqui" actions={<Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nome, telefone ou tag" className="w-72" />} />
      <div className="p-8"><div className="overflow-hidden rounded-xl border bg-card">
        <table className="w-full text-sm"><thead className="bg-muted text-left text-xs uppercase text-muted-foreground"><tr><th className="p-3">Cliente</th><th>Tags</th><th>Passeios</th><th>Total gasto</th><th>Última interação</th><th>Ações</th></tr></thead>
          <tbody>{list.map((c) => (
            <tr key={c.id} className="border-t hover:bg-muted/50">
              <td className="p-3"><Link to="/clientes/$id" params={{ id: c.id }} className="font-medium hover:text-primary">{c.name}</Link><div className="text-xs text-muted-foreground">+{c.phone}</div></td>
              <td><div className="flex flex-wrap gap-1">{c.tags.map((t) => <TagBadge key={t} tag={t} />)}</div></td>
              <td>{c.purchases.length}</td><td>{brl(c.purchases.reduce((a, p) => a + p.value, 0))}</td><td className="text-muted-foreground">{ago(c.lastInteraction)}</td><td className="p-3"><DeleteCustomer id={c.id} name={c.name} /></td>
            </tr>))}</tbody></table>
      </div></div>
    </div>
  );
}
