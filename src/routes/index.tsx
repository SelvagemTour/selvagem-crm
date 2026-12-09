import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/painel" });
  },
  head: () => ({
    meta: [
      { title: "Selvagem CRM — Atendimento para turismo" },
      { name: "description", content: "Acesse o Selvagem CRM para organizar leads, vendas e atendimento da sua agência." },
      { property: "og:title", content: "Selvagem CRM" },
      { property: "og:description", content: "Atendimento e vendas para agências de turismo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
