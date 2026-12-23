import { createServerFn } from '@tanstack/react-start';
import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { customerSchema, flowSchema, tourSchema } from './crm-schemas';
import type { EvolutionChannel, Flow, Tour, DispatchLog } from './types';
import type { Json } from '@/integrations/supabase/types';
import { validateFlowActivation } from './flow-validation';
import { withReservationSales } from './reservation-sales';

const json = (value: unknown): NonNullable<Json> => JSON.parse(JSON.stringify(value));

export const getCrm = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error: accessError } = await context.supabase.rpc('crm_is_member');
    if (accessError || !allowed) throw new Error('Sua conta não tem acesso ao CRM. Solicite um convite ao administrador.');

    const { data: isComercial } = await context.supabase.rpc('crm_is_comercial');

    let customerQuery = context.supabase
      .from('crm_customers')
      .select('id,data')
      .order('updated_at', { ascending: false })
      .limit(500);

    if (isComercial) {
      const { data: comChannel } = await context.supabase
        .from('crm_evolution_settings')
        .select('instance')
        .eq('id', 'comercial')
        .maybeSingle();
      customerQuery = customerQuery.eq('data->>instance', comChannel?.instance ?? 'comercial');
    }

    const { loadCrmCatalog } = await import('./crm-catalog.server');
    const results = await Promise.all([
      customerQuery,
      context.supabase.from('crm_flows').select('data').order('updated_at', { ascending: false }).limit(500),
      context.supabase.from('crm_dispatch_logs').select('data').order('created_at', { ascending: false }).limit(200),
      context.supabase.from('crm_evolution_settings').select('id,server_url,instance,channel_name,status').order('id'),
    ]);

    if (results.some((r) => r.error)) throw new Error('Não foi possível carregar seus dados. Tente novamente.');
    const [cs, fs, ls, es] = results;
    const customers = cs?.data?.map((r) => customerSchema.parse({ ...(r.data as object), id: r.id })) ?? [];

    const channelRows = es?.data ?? [];
    const channels: EvolutionChannel[] = channelRows.map((row) => ({
      id: row.id,
      instance: row.instance,
      channelName: row.channel_name ?? row.instance,
      status: (row.status ?? 'desconectado') as EvolutionChannel['status'],
    }));
    const primary = channelRows.find((row) => row.id === 'primary') ?? channelRows[0];
    const nameByInstance = new Map(channels.map((ch) => [ch.instance, ch.channelName]));

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const [tours, sales] = await Promise.all([
      loadCrmCatalog(supabaseAdmin),
      supabaseAdmin.rpc('crm_reservation_sales', { _customer_ids: customers.map((c) => c.id) }),
    ]);

    if (sales.error) throw new Error('Não foi possível consultar as vendas dos clientes. Tente novamente.');
    const salesById = new Map(
      (sales.data ?? []).map((row) => [
        row.customer_id,
        {
          ...row,
          purchases: customerSchema.shape.purchases.parse(row.purchases),
          total_sales: Number(row.total_sales),
          reservation_count: Number(row.reservation_count),
        },
      ])
    );

    return {
      customers: customers.map((c) => ({
        ...withReservationSales(c, salesById.get(c.id)),
        ...(c.instance ? { channelName: nameByInstance.get(c.instance) ?? c.channelName ?? c.instance } : {}),
      })),
      tours,
      flows: fs?.data?.map((r) => flowSchema.parse(r.data)) ?? [],
      logs: (ls?.data?.map((r) => r.data) ?? []) as unknown as DispatchLog[],
      channels,
      evolution: {
        url: primary?.server_url ?? '',
        instance: primary?.instance ?? '',
        apiKey: '',
        status: (primary?.status ?? 'desconectado') as 'conectado' | 'desconectado' | 'aguardando_qr',
        webhookUrl: '/api/public/evolution/webhook',
      },
    };
  });

export const deleteCrmCustomer = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z.object({ id: z.string().min(1).max(100), mode: z.enum(['conversation', 'customer']).default('customer') }).parse(v)
  )
  .handler(async ({ context, data }) => {
    const { data: allowed, error: accessError } = await context.supabase.rpc('crm_is_member');
    if (accessError || !allowed) throw new Error('Sua conta não tem acesso ao CRM.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: deleted, error } = await supabaseAdmin.rpc('crm_delete_customer', { _id: data.id, _mode: data.mode });
    if (error) throw new Error('Não foi possível excluir. Tente novamente.');
    if (!deleted) throw new Error('Este cliente já foi excluído. Atualize a página.');
    return { ok: true };
  });

export const deleteAllCrmCustomers = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.object({ confirmation: z.literal('EXCLUIR') }).parse(v))
  .handler(async ({ context }) => {
    const { data: allowed, error: accessError } = await context.supabase.rpc('crm_is_member');
    if (accessError || !allowed) throw new Error('Sua conta não tem acesso ao CRM.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: deleted, error } = await supabaseAdmin.rpc('crm_delete_all_customers');
    if (error) throw new Error('Não foi possível excluir os cards. Tente novamente.');
    return { deleted: deleted ?? 0 };
  });

export const crmQueryOptions = queryOptions({
  queryKey: ['crm'],
  queryFn: () => getCrm(),
  staleTime: 3000,
  refetchInterval: 5000,
});

export const patchCustomer = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (v) =>
      z
        .object({
          id: z.string().max(100),
          name: z.string().trim().min(1).max(200).optional(),
          email: z.string().trim().max(255).optional(),
          city: z.string().trim().max(200).optional(),
          interestTourId: z.string().max(100).optional(),
          source: z.string().max(100).optional(),
          ownerName: z.string().max(120).optional(),
          travelDate: z.string().max(40).optional(),
          peopleCount: z.number().int().min(1).max(500).optional(),
          estimatedValue: z.number().nonnegative().max(10000000).optional(),
          nextFollowUp: z.string().max(40).optional(),
          notes: z.string().max(10000).optional(),
          tags: z.array(z.string().max(100)).max(100).optional(),
          unread: z.literal(0).optional(),
        })
        .parse(v)
  )
  .handler(async ({ context, data }) => {
    const { id, ...patch } = data;
    const { data: customer, error } = await context.supabase.rpc('crm_patch_customer', {
      _id: id,
      _patch: json(patch),
    });
    if (error || !customer) throw new Error('Não foi possível atualizar o cliente.');
    return customerSchema.parse(customer);
  });

export const saveCrmFlow = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => flowSchema.parse(v))
  .handler(async ({ context, data }) => {
    const { data: allowed, error: accessError } = await context.supabase.rpc('crm_is_admin');
    if (accessError || !allowed) throw new Error('Apenas administradores podem gerenciar automações.');

    if (data.execution === 'live' && data.active) {
      const validation = validateFlowActivation(data);
      if (!validation.ok) throw new Error(validation.error);
    }

    const { error } = await context.supabase.from('crm_flows').upsert({ id: data.id, data: json(data), updated_at: new Date().toISOString() });
    if (error) throw new Error('Não foi possível salvar o fluxo.');
    return data as Flow;
  });

export const deleteCrmFlow = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.string().max(100).parse(v))
  .handler(async ({ context, data }) => {
    const { data: allowed, error: accessError } = await context.supabase.rpc('crm_is_admin');
    if (accessError || !allowed) throw new Error('Apenas administradores podem gerenciar automações.');

    const { error } = await context.supabase.from('crm_flows').delete().eq('id', data);
    if (error) throw new Error('Não foi possível excluir o fluxo.');
    return { ok: true };
  });

export const saveCrmTour = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => tourSchema.parse(v))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from('crm_tours').upsert({ id: data.id, data: json(data) });
    if (error) throw new Error('Não foi possível salvar o passeio.');
    return data as Tour;
  });

export const sendCrmMessage = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.object({ id: z.string().max(100), text: z.string().trim().min(1).max(10000) }).parse(v))
  .handler(async () => {
    throw new Error('O CRM é somente leitura. Envie mensagens diretamente pelo WhatsApp.');
  });

export const createConversation = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.object({ phone: z.string().regex(/^\d{8,15}$/), name: z.string().trim().min(1).max(200) }).parse(v))
  .handler(async () => {
    throw new Error('As conversas são criadas automaticamente pelo espelhamento do WhatsApp.');
  });
