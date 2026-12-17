import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/evolution")({
  beforeLoad: () => {
    throw redirect({ to: "/configuracoes", search: { tab: "evolution" }, replace: true });
  },
  head: () => ({ meta: [{ title: "Evolution API — Selvagem CRM" }, { name: "description", content: "Abra a configuração da Evolution API no Selvagem CRM." }, { property: "og:title", content: "Evolution API — Selvagem CRM" }, { property: "og:description", content: "Configuração da conexão do WhatsApp." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
});
