import { createFileRoute } from "@tanstack/react-router";
import { evolutionUpsertSchema, parseIncoming } from "@/lib/evolution";

// Receptor do webhook da Evolution API. Por enquanto só valida e interpreta o evento;
// ao conectar o banco, salvar a mensagem e acionar os fluxos aqui.
export const Route = createFileRoute("/api/public/evolution/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.json().catch(() => null);
        const parsed = evolutionUpsertSchema.safeParse(body);
        if (!parsed.success) return Response.json({ ok: false, error: "payload inválido" }, { status: 400 });
        const msg = parseIncoming(parsed.data);
        return Response.json({ ok: true, received: msg ? { phone: msg.phone.replace(/\d(?=\d{4})/g, "*") } : null });
      },
    },
  },
});
