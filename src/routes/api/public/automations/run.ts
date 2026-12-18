import { createFileRoute } from "@tanstack/react-router";
import { authorizeAutomationRun } from "@/lib/automation-cron.server";

async function execute(request: Request) {
        const denied = authorizeAutomationRun(request);
        if (denied) return denied;
        const encryptionSecret = process.env["CRM_ENCRYPTION_KEY"];
        if (!encryptionSecret) return Response.json({ ok: false }, { status: 503 });
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { runAutomationJobs } = await import("@/lib/automation.server");
          const result = await runAutomationJobs(supabaseAdmin, encryptionSecret);
          return Response.json({ ok: true, ...result });
        } catch {
          return Response.json({ ok: false }, { status: 500 });
        }
}

export const Route = createFileRoute("/api/public/automations/run")({
  server: { handlers: { GET: ({ request }) => execute(request), POST: ({ request }) => execute(request) } },
});
