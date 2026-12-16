import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Tour } from "./types";

import { analyze, pushBuffer } from "@/lib/ai-mock";
import { firstStepId, nextStepId } from "@/lib/flow-graph";
import type { Customer, DispatchLog, EvolutionConfig, Flow, Msg, MsgFrom, TriggerType } from "@/lib/types";

const fill = (t: string, c: Customer, tours: Tour[]) => {
  const tour = tours.find((x) => x.id === (c.pendingPayment?.tourId ?? c.interestTourId));
  return t.replaceAll("{nome}", c.name.split(" ")[0] ?? "").replaceAll("{passeio}", tour?.name ?? "passeio")
    .replaceAll("{valor}", String(c.pendingPayment?.value ?? tour?.price ?? ""));
};

interface Store {
  tours: Tour[]; customers: Customer[]; flows: Flow[]; logs: DispatchLog[]; evolution: EvolutionConfig;
  receiveMessage: (phone: string, text: string, name?: string) => Customer;
  sendMessage: (customerId: string, text: string, from?: MsgFrom) => void;
  setTags: (customerId: string, tags: string[]) => void;
  createPayment: (customerId: string, method: "PIX" | "Link", minutes: number) => void;
  triggerEvent: (customerId: string, type: TriggerType, value?: string, flowId?: string) => number;
  saveFlow: (f: Flow) => void; deleteFlow: (id: string) => void;
  setEvolution: (e: Partial<EvolutionConfig>) => void; markRead: (id: string) => void;
}
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children, initialCustomers = [], initialFlows = [], tours = [] }: { children: ReactNode; initialCustomers?: Customer[]; initialFlows?: Flow[]; tours?: Tour[] }) {
  const [customers, setCustomers] = useState<Customer[]>(() => structuredClone(initialCustomers));
  const [flows, setFlows] = useState<Flow[]>(() => structuredClone(initialFlows));
  const [logs, setLogs] = useState<DispatchLog[]>([]);
  const [evolution, setEvo] = useState<EvolutionConfig>({ url: "", apiKey: "", instance: "", status: "desconectado", webhookUrl: "/api/public/evolution/webhook" });

  const update = (id: string, fn: (c: Customer) => Customer) => setCustomers((cs) => cs.map((c) => (c.id === id ? fn(c) : c)));
  const msg = (from: MsgFrom, text: string, image?: string): Msg => ({ id: crypto.randomUUID(), from, text, at: Date.now(), image });

  // Motor de fluxos (simulado: "aguardar" é registrado no log em vez de esperar de verdade)
  const runFlows = useCallback((c: Customer, type: TriggerType, value: string | undefined, flowList: Flow[]) => {
    const matched = flowList.filter((f) => f.active && f.trigger.type === type && (!f.trigger.value || f.trigger.value === value));
    let cur = c; const newLogs: DispatchLog[] = [];
    for (const f of matched) {
      let stepId = firstStepId(f); const visited = new Set<string>();
      while (stepId && !visited.has(stepId)) {
        visited.add(stepId);
        const s = f.steps.find((step) => step.id === stepId); if (!s) break;
        const log = (action: string, text: string) => newLogs.push({ id: crypto.randomUUID(), customerId: c.id, flowId: f.id, flowName: f.name, action, text, at: Date.now() + newLogs.length, status: "simulado" });
        let conditionPassed: boolean | undefined;
        if (s.type === "condicao") {
          conditionPassed = !!s.config.tag && cur.tags.includes(s.config.tag);
          log("Condição", `${cur.name}: tag "${s.config.tag ?? ""}" → ${conditionPassed ? "Sim" : "Não"}`);
        }
        else if (s.type === "aguardar") log("Aguardar", `${s.config.minutes} min (pulado na simulação)`);
        else if (s.type === "aplicar_tag" && s.config.tag) { cur = { ...cur, tags: [...new Set([...cur.tags, s.config.tag])] }; log("Aplicar tag", s.config.tag); }
        else if (s.type === "remover_tag" && s.config.tag) { cur = { ...cur, tags: cur.tags.filter((t) => t !== s.config.tag) }; log("Remover tag", s.config.tag); }
        else if (s.type !== "aplicar_tag" && s.type !== "remover_tag") {
          let text = fill(s.config.text ?? "", cur, tours); let image: string | undefined;
          if (s.type === "lembrar_pagamento" && cur.pendingPayment) text += `\n💳 ${cur.pendingPayment.method}: R$ ${cur.pendingPayment.value} · expira ${new Date(cur.pendingPayment.expiresAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
          if (s.type === "followup_passeio") { const t = tours.find((x) => x.id === cur.interestTourId); if (t) { text += `\n📍 ${t.location}\n${t.description}\n💰 De R$ ${t.price} por R$ ${Math.round(t.price * (1 - (s.config.discount ?? 0) / 100))}`; if (s.config.withPhotos) image = t.image; } }
          cur = { ...cur, buffer: pushBuffer(cur.buffer, msg("bot", text, image)), lastInteraction: Date.now() };
          log(({ lembrar_pagamento: "Lembrete de pagamento", followup_passeio: "Follow-up de passeio", mensagem: "Mensagem" } as Record<string, string>)[s.type] ?? s.type, text);
        }
        stepId = nextStepId(f, s.id, conditionPassed);
      }
    }
    if (newLogs.length) setLogs((l) => [...newLogs.reverse(), ...l]);
    return { customer: cur, count: matched.length };
  }, [tours]);

  const store: Store = useMemo(() => ({
    tours, customers, flows, logs, evolution,
    receiveMessage: (phone, text, name) => {
      const digits = phone.replace(/\D/g, "");
      const existing = customers.find((c) => c.phone === digits);
      let c: Customer = existing ?? { id: crypto.randomUUID(), name: name || `Lead ${digits.slice(-4)}`, phone: digits, createdAt: Date.now(), tags: ["novo lead"], summary: "", lastInteraction: Date.now(), buffer: [], purchases: [], unread: 0 };
      c = { ...c, buffer: pushBuffer(c.buffer, msg("cliente", text)), lastInteraction: Date.now(), unread: c.unread + 1 };
      const before = new Set(c.tags); const a = analyze(c, tours);
      c = { ...c, ...a, interestTourId: a.interestTourId ?? c.interestTourId };
      let r = runFlows(c, "mensagem_recebida", undefined, flows);
      for (const t of a.tags.filter((t) => !before.has(t))) r = runFlows(r.customer, "tag_aplicada", t, flows);
      c = r.customer;
      setCustomers((cs) => (existing ? cs.map((x) => (x.id === c.id ? c : x)) : [c, ...cs]));
      return c;
    },
    sendMessage: (id, text, from = "agente") => update(id, (c) => ({ ...c, buffer: pushBuffer(c.buffer, msg(from, text)), lastInteraction: Date.now() })),
    setTags: (id, tags) => {
      const c = customers.find((x) => x.id === id); if (!c) return;
      let r = { customer: { ...c, tags } };
      for (const t of tags.filter((t) => !c.tags.includes(t))) r = runFlows(r.customer, "tag_aplicada", t, flows);
      update(id, () => r.customer);
    },
    createPayment: (id, method, minutes) => {
      const c = customers.find((x) => x.id === id); if (!c) return;
      const tour = tours.find((t) => t.id === c.interestTourId) ?? tours[0]; if (!tour) return;
      let n: Customer = { ...c, pendingPayment: { value: tour.price, method, expiresAt: Date.now() + minutes * 60_000, tourId: tour.id }, tags: [...new Set([...c.tags, "aguardando pagamento"])] };
      n = { ...n, buffer: pushBuffer(n.buffer, msg("agente", `${method === "PIX" ? "PIX copia-e-cola" : "Link de pagamento"} gerado: R$ ${tour.price} — válido por ${minutes} min.`)) };
      update(id, () => n);
    },
    triggerEvent: (id, type, value, flowId) => {
      const c = customers.find((x) => x.id === id); if (!c) return 0;
      const r = runFlows(c, type, value, flowId ? flows.filter(f => f.id === flowId) : flows); update(id, () => r.customer); return r.count;
    },
    saveFlow: (f) => setFlows((fs) => (fs.some((x) => x.id === f.id) ? fs.map((x) => (x.id === f.id ? f : x)) : [...fs, f])),
    deleteFlow: (id) => setFlows((fs) => fs.filter((f) => f.id !== id)),
    setEvolution: (e) => setEvo((s) => ({ ...s, ...e })),
    markRead: (id) => update(id, (c) => ({ ...c, unread: 0 })),
  }), [customers, flows, logs, evolution, runFlows, tours]);

  // Dados mockados dependem do horário atual: renderiza só no navegador para evitar divergência com o servidor.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return <Ctx.Provider value={store}>{ready ? children : null}</Ctx.Provider>;
}
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error("StoreProvider ausente"); return s; };
export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "agora" : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };
