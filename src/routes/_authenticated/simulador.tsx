import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/simulador")({
  validateSearch: (search: Record<string, unknown>): { flow?: string } => typeof search["flow"] === "string" ? { flow: search["flow"] } : {},
  beforeLoad: ({ location }) => {
    const flow = (location.search as Record<string, unknown>)["flow"];
    throw redirect({ to: "/configuracoes", search: { tab: "simulador", ...(typeof flow === "string" ? { flow } : {}) }, replace: true });
  },
  head: () => ({ meta: [{ title: "Simulador — Selvagem CRM" }, { name: "description", content: "Abra o simulador isolado nas Configurações do Selvagem CRM." }, { property: "og:title", content: "Simulador — Selvagem CRM" }, { property: "og:description", content: "Simulação de mensagens e automações sem alterar dados reais." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
});
