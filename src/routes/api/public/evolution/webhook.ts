import { createFileRoute } from '@tanstack/react-router';
import { evolutionUpsertSchema, parseMirrored } from '@/lib/evolution';
import { tokensMatch } from '@/lib/crm-schemas';

export const Route = createFileRoute('/api/public/evolution/webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env['CRM_ENCRYPTION_KEY'];
        if (!secret) return Response.json({ ok: false }, { status: 503 });

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
        const { data: config } = await supabaseAdmin
          .from('crm_evolution_secrets')
          .select('encrypted_webhook_token')
          .eq('id', 'primary')
          .maybeSingle();
        if (!config) return Response.json({ ok: false }, { status: 503 });

        const { decrypt } = await import('@/lib/evolution.server');
        const token = new URL(request.url).searchParams.get('token') ?? request.headers.get('x-webhook-token') ?? '';
        if (!tokensMatch(await decrypt(config.encrypted_webhook_token, secret), token)) {
          return Response.json({ ok: false }, { status: 401 });
        }

        if (Number(request.headers.get('content-length') ?? 0) > 100000) return Response.json({ ok: false }, { status: 413 });
        const raw = await request.text();
        if (raw.length > 100000) return Response.json({ ok: false }, { status: 413 });

        let body: any;
        try {
          body = JSON.parse(raw);
        } catch {
          return Response.json({ ok: false }, { status: 400 });
        }

        const currentInstance = body?.instance ?? 'primary';
        const { data: settings } = await supabaseAdmin
          .from('crm_evolution_settings')
          .select('instance')
          .eq('instance', currentInstance)
          .maybeSingle();

        if (!settings) return Response.json({ ok: false }, { status: 400 });

        if (/^connection[._]update$/i.test(body?.event ?? '')) {
          const state = body?.data?.state;
          if (!['open', 'close', 'connecting'].includes(state)) return Response.json({ ok: false }, { status: 400 });
          const { error } = await supabaseAdmin
            .from('crm_evolution_settings')
            .update({
              status: state === 'open' ? 'conectado' : state === 'connecting' ? 'aguardando_qr' : 'desconectado',
              updated_at: new Date().toISOString(),
            })
            .eq('instance', currentInstance);
          return Response.json({ ok: !error }, { status: error ? 500 : 200 });
        }

        const parsed = evolutionUpsertSchema.safeParse(body);
        if (!parsed.success) return Response.json({ ok: false }, { status: 400 });

        const message = parseMirrored(parsed.data);
        if (!message) return Response.json({ ok: true, ignored: true });

        const messageId = parsed.data.data.key.id;
        if (!messageId) return Response.json({ ok: false }, { status: 400 });

        const receiptId = currentInstance + ':' + messageId;
        const { data, error } = await supabaseAdmin.rpc('crm_append_message', {
          _phone: message.phone,
          _name: message.name ?? message.phone,
          _message: { id: messageId, from: message.from, text: message.text, at: Date.now() },
          _receipt_id: receiptId,
          _instance: currentInstance,
        });

        if (error) return Response.json({ ok: false }, { status: 500 });
        if (data !== null) {
          const { refreshCustomerSummary } = await import('@/lib/ai.server');
          await refreshCustomerSummary(supabaseAdmin, data);
        }

        return Response.json({ ok: true, duplicate: data === null });
      },
    },
  },
});
