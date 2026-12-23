import { DeleteCustomer } from "@/components/app/DeleteCustomer";
import { LeadDetailSheet } from "@/components/app/LeadDetailSheet";
import { crmQueryOptions } from "@/lib/crm.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FilterX, Search } from "lucide-react";
import { PageHeader, TagBadge } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { customerReservationCount, customerTotalSales } from "@/lib/reservation-sales";
import { ago, brl, useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/clientes/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(crmQueryOptions),
  head: () => ({
    meta: [
      { title: "Clientes — Selvagem CRM" },
      { name: "description", content: "CRM de turismo com todos os leads que falaram pelo WhatsApp." },
      { property: "og:title", content: "Clientes — Selvagem CRM" },
      { property: "og:description", content: "CRM de turismo com leads do WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Clientes,
});

function Clientes() {
  const { customers, tours, channels } = useStore();
  const [q, setQ] = useState("");
  const [channelFilter, setChannelFilter] = useState("todos");
  const [tourFilter, setTourFilter] = useState("todos");
  const [tagFilter, setTagFilter] = useState("todas");
  const [statusFilter, setStatusFilter] = useState("todas");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const c of customers) {
      for (const t of c.tags) set.add(t);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [customers]);

  const hasFilters =
    q.trim() !== "" ||
    channelFilter !== "todos" ||
    tourFilter !== "todos" ||
    tagFilter !== "todas" ||
    statusFilter !== "todas";

  const clearFilters = () => {
    setQ("");
    setChannelFilter("todos");
    setTourFilter("todos");
    setTagFilter("todas");
    setStatusFilter("todas");
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return customers.filter((c) => {
      const searchable = [
        c.name,
        c.phone,
        c.email ?? "",
        c.city ?? "",
        c.ownerName ?? "",
        c.notes ?? "",
        c.summary,
        c.tags.join(" "),
      ]
        .join(" ")
        .toLowerCase();

      if (term && !searchable.includes(term)) return false;
      if (channelFilter !== "todos" && c.instance !== channelFilter) return false;
      if (tourFilter === "sem_passeio" && c.interestTourId) return false;
      if (tourFilter !== "todos" && tourFilter !== "sem_passeio" && c.interestTourId !== tourFilter) return false;
      if (tagFilter !== "todas" && !c.tags.includes(tagFilter)) return false;

      const hasReservation = customerReservationCount(c) > 0;
      if (statusFilter === "com_reserva" && !hasReservation) return false;
      if (statusFilter === "sem_reserva" && hasReservation) return false;
      if (statusFilter === "pagamento_pendente" && !c.pendingPayment) return false;

      return true;
    });
  }, [customers, q, channelFilter, tourFilter, tagFilter, statusFilter]);

  const selectedCustomer = selectedId ? customers.find((c) => c.id === selectedId) ?? null : null;

  return (
    <div>
      <PageHeader
        title="Clientes & Leads"
        subtitle="Clique em qualquer cliente para editar informações completas, tags e anotações."
      />
      <div className="space-y-4 p-4 lg:p-8">
        <section className="rounded-xl border bg-card p-4 space-y-3" aria-label="Filtros de clientes">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar nome, WhatsApp, e-mail, cidade, notas, tags..."
                className="pl-9"
              />
            </div>
            {hasFilters && (
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                <FilterX className="mr-1.5 h-4 w-4" />
                Limpar filtros
              </Button>
            )}
            <span className="shrink-0 text-sm text-muted-foreground">
              {list.length} de {customers.length} clientes
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <select
              aria-label="Filtrar por canal / número"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
            >
              <option value="todos">Todos os canais</option>
              {channels.map((ch) => (
                <option key={ch.id} value={ch.instance}>
                  {ch.channelName}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por passeio"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={tourFilter}
              onChange={(e) => setTourFilter(e.target.value)}
            >
              <option value="todos">Todos os passeios</option>
              <option value="sem_passeio">Sem passeio definido</option>
              {tours.map((tour) => (
                <option key={tour.id} value={tour.id}>
                  {tour.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por tag"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
            >
              <option value="todas">Todas as tags</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por situação"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="todas">Todas as situações</option>
              <option value="com_reserva">Com reserva confirmada</option>
              <option value="pagamento_pendente">Pagamento pendente</option>
              <option value="sem_reserva">Sem reserva</option>
            </select>
          </div>
        </section>

        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[780px] text-sm">
            <thead className="bg-muted text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Cliente</th>
                <th className="p-3">Canal</th>
                <th className="p-3">Responsável</th>
                <th className="p-3">Tags</th>
                <th className="p-3">Reservas</th>
                <th className="p-3">Total em vendas</th>
                <th className="p-3">Última interação</th>
                <th className="p-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const channelLabel = c.instance
                  ? channels.find((ch) => ch.instance === c.instance)?.channelName ?? c.channelName ?? c.instance
                  : "—";
                return (
                  <tr
                    key={c.id}
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest("button, a")) return;
                      setSelectedId(c.id);
                    }}
                    className="cursor-pointer border-t hover:bg-muted/50"
                  >
                    <td className="p-3">
                      <Link to="/clientes/$id" params={{ id: c.id }} className="font-medium hover:text-primary">
                        {c.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">+{c.phone}</div>
                    </td>
                    <td className="p-3">
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                        {channelLabel}
                      </span>
                    </td>
                    <td className="p-3 text-muted-foreground">{c.ownerName || "—"}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {c.tags.map((t) => (
                          <TagBadge key={t} tag={t} />
                        ))}
                      </div>
                    </td>
                    <td className="p-3">{customerReservationCount(c)}</td>
                    <td className="p-3">{brl(customerTotalSales(c))}</td>
                    <td className="p-3 text-muted-foreground">{ago(c.lastInteraction)}</td>
                    <td className="p-3">
                      <DeleteCustomer id={c.id} name={c.name} />
                    </td>
                  </tr>
                );
              })}
              {list.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    Nenhum cliente encontrado com os filtros atuais.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <LeadDetailSheet customer={selectedCustomer} onClose={() => setSelectedId(null)} />
    </div>
  );
}
