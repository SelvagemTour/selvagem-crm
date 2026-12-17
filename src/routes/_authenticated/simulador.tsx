import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/simulador")({
  validateSearch: (search: Record<string, unknown>): { flow?: string } => typeof search["flow"] === "string" ? { flow: search["flow"] } : {},
  beforeLoad: ({ location }) => {
    throw redirect({ to: "/configuracoes", search: { tab: "simulador", ...(location.search.flow ? { flow: location.search.flow } : {}) }, replace: true });
  },
  head: () => ({ meta: [{ title: "Simulador — Selvagem CRM" }, { name: "description", content: "Abra o simulador isolado nas Configurações do Selvagem CRM." }, { property: "og:title", content: "Simulador — Selvagem CRM" }, { property: "og:description", content: "Simulação de mensagens e automações sem alterar dados reais." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
});
