import { DeleteCustomer } from "@/components/app/DeleteCustomer";
import { crmQueryOptions } from "@/lib/crm.functions";
import { aiSettingsQueryOptions } from "@/lib/ai.functions";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CrmRouteError, CrmNotFound } from "@/components/app/CrmRouteError";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Sparkles, Plus, User, Bot } from "lucide-react";
import { TagBadge } from "@/components/app/AppShell";
import { ago, brl, useStore } from "@/lib/store";
import { BUFFER_SIZE } from "@/lib/ai-mock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/atendimento")({
  validateSearch: z.object({ c: z.string().optional() }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(crmQueryOptions), context.queryClient.ensureQueryData(aiSettingsQueryOptions)]),
  head: () => ({ meta: [{ title: "Monitor de conversas — Selvagem CRM" }, { name: "description", content: "Monitor das últimas mensagens do WhatsApp e resumo cumulativo de cada cliente." }, { property: "og:title", content: "Monitor de conversas — Selvagem CRM" }, { property: "og:description", content: "Últimas mensagens e resumo de IA, sem envio pelo sistema." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Atendimento,
  errorComponent: CrmRouteError,
  notFoundComponent: CrmNotFound,
});

function Atendimento() {
  const { customers, setTags, markRead, tours } = useStore();
  const { data: ai } = useSuspenseQuery(aiSettingsQueryOptions);
  const { c: sel } = Route.useSearch();
  const list = customers.filter(c => c.buffer.length > 0 || c.summary).sort((a, b) => b.lastInteraction - a.lastInteraction);
  const active = list.find((c) => c.id === sel) ?? list[0];
  const [newTag, setNewTag] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (active?.unread) markRead(active.id); end.current?.scrollIntoView(); }, [active?.id, active?.buffer.at(-1)?.id, active?.unread]);
  if (!active) return <div className="mx-auto max-w-lg p-8"><h1 className="mb-2 font-display text-2xl font-bold">Monitor de conversas</h1><p className="mb-6 text-sm text-muted-foreground">Nenhuma conversa sincronizada. Conecte a Evolution e cadastre o webhook para receber as próximas mensagens enviadas e recebidas no WhatsApp. Conversas antigas não são importadas automaticamente.</p><p className="mb-4 text-sm text-muted-foreground">O CRM apenas observa: você continua conversando pelo WhatsApp. Aqui ficam as últimas oito mensagens e o resumo acumulado.</p><Link to="/configuracoes" search={{ tab: "evolution" }} className="mt-4 inline-block text-sm underline">Abrir Evolution API nas Configurações</Link></div>;
  const tour = tours.find((t) => t.id === active.interestTourId);

  return (
    <div className="grid h-[calc(100dvh-24px)] grid-cols-[160px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_320px]">
      <div className="overflow-y-auto border-r">
        <div className="border-b px-3 py-5 font-display font-bold">Monitor de conversas</div>
        {list.map((c) => (
          <Link key={c.id} to="/atendimento" search={{ c: c.id }} className={`block border-b px-4 py-3 hover:bg-muted ${c.id === active.id ? "bg-muted" : ""}`}>
            <div className="flex justify-between text-sm"><span className="font-medium">{c.name}</span><span className="text-xs text-muted-foreground">{ago(c.lastInteraction)}</span></div>
            <div className="truncate text-xs text-muted-foreground">{c.buffer.at(-1)?.text}</div>
            {c.unread > 0 && <span className="mt-1 inline-block rounded-full bg-accent px-2 text-xs text-accent-foreground">{c.unread} nova</span>}
          </Link>
        ))}
      </div>

      <div className="flex min-h-0 min-w-0 flex-col">
        <div className="border-b bg-card px-6 py-4">
          <div className="flex items-center justify-between"><div><div className="font-semibold">{active.name}</div><div className="text-xs text-muted-foreground">+{active.phone}</div></div>
            <div className="flex flex-wrap gap-2"><Link to="/clientes/$id" params={{ id: active.id }} className="text-sm text-primary hover:underline">Ver perfil</Link><DeleteCustomer id={active.id} name={active.name} conversation /></div></div>
          <div className="mt-3 flex gap-3 rounded-lg bg-primary/8 p-3 ring-1 ring-primary/20">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="text-sm"><span className="font-medium text-primary">Resumo acumulado · </span>{active.summary || (ai.enabled ? "Aguardando o primeiro resumo da IA." : "Configure a OpenAI para gerar resumos.")}</div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">{active.tags.map((t) => <TagBadge key={t} tag={t} />)}</div>
          {tour && <div className="mt-3 flex max-w-md items-center gap-3 rounded-lg border bg-card p-2.5"><img src={tour.image} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" /><div className="min-w-0"><div className="text-xs text-muted-foreground">Passeio de interesse</div><div className="truncate text-sm font-semibold">{tour.name}</div><div className="text-xs text-muted-foreground">{tour.location} · {brl(tour.price)}</div></div></div>}
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/40 px-6 py-4">
          <div className="text-center text-xs text-muted-foreground">Buffer enxuto: últimas {BUFFER_SIZE} mensagens</div>
          {active.buffer.map((m) => (
            <div key={m.id} className={`flex ${m.from === "cliente" ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[85%] break-words whitespace-pre-line rounded-lg px-4 py-2 text-sm shadow-sm ${m.from === "cliente" ? "bg-card" : m.from === "bot" ? "bg-secondary" : "bg-primary text-primary-foreground"}`}>
                {m.image && <img src={m.image} alt="" className="mb-2 rounded-lg" />}
                {m.text}
                <div className="mt-1 flex items-center gap-1 text-[10px] opacity-60">{m.from === "bot" ? <Bot className="h-3 w-3" /> : m.from === "agente" ? <User className="h-3 w-3" /> : null}{m.from} · {ago(m.at)}</div>
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
        <div className="space-y-1 border-t bg-card p-4 text-sm"><p className="font-medium">Somente leitura · Continue a conversa no WhatsApp</p><p className="text-xs text-muted-foreground">Últimas {BUFFER_SIZE} mensagens · Atualização automática a cada 5 segundos · {ai.enabled ? "IA ativa" : "IA pausada ou não configurada"}</p>{ai.lastError && <p role="alert" className="text-xs text-destructive">Não foi possível atualizar o resumo. As mensagens e o resumo anterior foram preservados.</p>}</div>
      </div>

      <aside className="hidden space-y-6 xl:block overflow-y-auto border-l p-5">
        <div><div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Tags</div>
          <div className="flex flex-wrap gap-1">{active.tags.map((t) => <TagBadge key={t} tag={t} onRemove={() => setTags(active.id, active.tags.filter((x) => x !== t))} />)}</div>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newTag) { setTags(active.id, [...new Set([...active.tags, newTag])]); setNewTag(""); } }}>
            <Input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder="ex: fechado" className="h-8" /><Button size="sm" variant="outline"><Plus className="h-3 w-3" /></Button>
          </form></div>
        <div><div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Cobrança</div>
          {active.pendingPayment ? <div className="rounded-lg border p-3 text-sm">{active.pendingPayment.method} de {brl(active.pendingPayment.value)}<div className={`text-xs ${active.pendingPayment.expiresAt < Date.now() ? "text-destructive" : "text-muted-foreground"}`}>{active.pendingPayment.expiresAt < Date.now() ? "Expirado" : "Expira"} {new Date(active.pendingPayment.expiresAt).toLocaleString("pt-BR")}</div></div>
            : <p className="text-sm text-muted-foreground">Sem cobrança registrada.</p>}
        </div>
      </aside>
    </div>
  );
}
