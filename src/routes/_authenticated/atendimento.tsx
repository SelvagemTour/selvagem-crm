import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Sparkles, Send, CreditCard, Plus, User, Bot } from "lucide-react";
import { toast } from "sonner";
import { TagBadge } from "@/components/app/AppShell";
import { ago, brl, useStore } from "@/lib/store";
import { BUFFER_SIZE } from "@/lib/ai-mock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/atendimento")({
  validateSearch: z.object({ c: z.string().optional() }),
  head: () => ({ meta: [{ title: "Atendimento — Selvagem CRM" }, { name: "description", content: "Chat com resumo de IA e tags de intenção de cada cliente." }, { property: "og:title", content: "Atendimento — Selvagem CRM" }, { property: "og:description", content: "Chat com resumo de IA e tags de intenção." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Atendimento,
});

function Atendimento() {
  const { customers, sendMessage, setTags, createPayment, markRead, tours } = useStore();
  const { c: sel } = Route.useSearch();
  const list = [...customers].sort((a, b) => b.lastInteraction - a.lastInteraction);
  const active = customers.find((c) => c.id === sel) ?? list[0];
  const [text, setText] = useState(""); const [newTag, setNewTag] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (active?.unread) markRead(active.id); end.current?.scrollIntoView(); }, [active?.id, active?.buffer.length]);
  if (!active) return <div className="p-8">Nenhuma conversa.</div>;
  const tour = tours.find((t) => t.id === active.interestTourId);

  return (
    <div className="grid h-screen grid-cols-[240px_1fr] xl:grid-cols-[280px_1fr_320px]">
      <div className="overflow-y-auto border-r">
        <div className="border-b px-4 py-5 font-display text-lg font-bold">Conversas</div>
        {list.map((c) => (
          <Link key={c.id} to="/atendimento" search={{ c: c.id }} className={`block border-b px-4 py-3 hover:bg-muted ${c.id === active.id ? "bg-muted" : ""}`}>
            <div className="flex justify-between text-sm"><span className="font-medium">{c.name}</span><span className="text-xs text-muted-foreground">{ago(c.lastInteraction)}</span></div>
            <div className="truncate text-xs text-muted-foreground">{c.buffer.at(-1)?.text}</div>
            {c.unread > 0 && <span className="mt-1 inline-block rounded-full bg-accent px-2 text-xs text-accent-foreground">{c.unread} nova</span>}
          </Link>
        ))}
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="border-b bg-card px-6 py-4">
          <div className="flex items-center justify-between"><div><div className="font-semibold">{active.name}</div><div className="text-xs text-muted-foreground">+{active.phone}</div></div>
            <Link to="/clientes/$id" params={{ id: active.id }} className="text-sm text-primary hover:underline">Ver perfil</Link></div>
          <div className="mt-3 flex gap-3 rounded-lg bg-primary/8 p-3 ring-1 ring-primary/20">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="text-sm"><span className="font-medium text-primary">Resumo da IA · </span>{active.summary || "Aguardando mensagens."}</div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">{active.tags.map((t) => <TagBadge key={t} tag={t} />)}</div>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto bg-muted/40 px-6 py-4">
          <div className="text-center text-xs text-muted-foreground">Buffer enxuto: últimas {BUFFER_SIZE} mensagens</div>
          {active.buffer.map((m) => (
            <div key={m.id} className={`flex ${m.from === "cliente" ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[70%] whitespace-pre-line rounded-lg px-4 py-2 text-sm shadow-sm ${m.from === "cliente" ? "bg-card" : m.from === "bot" ? "bg-secondary" : "bg-primary text-primary-foreground"}`}>
                {m.image && <img src={m.image} alt="" className="mb-2 rounded-lg" />}
                {m.text}
                <div className="mt-1 flex items-center gap-1 text-[10px] opacity-60">{m.from === "bot" ? <Bot className="h-3 w-3" /> : m.from === "agente" ? <User className="h-3 w-3" /> : null}{m.from} · {ago(m.at)}</div>
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
        <form className="flex gap-2 border-t bg-card p-4" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; sendMessage(active.id, text); setText(""); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Escreva uma resposta…" />
          <Button type="submit"><Send className="h-4 w-4" /></Button>
        </form>
      </div>

      <aside className="hidden space-y-6 xl:block overflow-y-auto border-l p-5">
        {tour && <div><div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Passeio de interesse</div>
          <img src={tour.image} alt={tour.name} className="h-32 w-full rounded-lg object-cover" />
          <div className="mt-2 font-medium">{tour.name}</div><div className="text-sm text-muted-foreground">{tour.location} · {brl(tour.price)}</div></div>}
        <div><div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Tags</div>
          <div className="flex flex-wrap gap-1">{active.tags.map((t) => <TagBadge key={t} tag={t} onRemove={() => setTags(active.id, active.tags.filter((x) => x !== t))} />)}</div>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newTag) { setTags(active.id, [...new Set([...active.tags, newTag])]); setNewTag(""); } }}>
            <Input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder="ex: fechado" className="h-8" /><Button size="sm" variant="outline"><Plus className="h-3 w-3" /></Button>
          </form></div>
        <div><div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">Cobrança</div>
          {active.pendingPayment ? <div className="rounded-lg border p-3 text-sm">{active.pendingPayment.method} de {brl(active.pendingPayment.value)}<div className={`text-xs ${active.pendingPayment.expiresAt < Date.now() ? "text-destructive" : "text-muted-foreground"}`}>{active.pendingPayment.expiresAt < Date.now() ? "Expirado" : "Expira"} {new Date(active.pendingPayment.expiresAt).toLocaleString("pt-BR")}</div></div>
            : <div className="flex gap-2"><Button size="sm" onClick={() => { createPayment(active.id, "PIX", 120); toast.success("PIX gerado (2h)"); }}><CreditCard className="mr-1 h-3 w-3" />PIX 2h</Button><Button size="sm" variant="outline" onClick={() => { createPayment(active.id, "Link", 1440); toast.success("Link gerado (24h)"); }}>Link 24h</Button></div>}
        </div>
      </aside>
    </div>
  );
}
