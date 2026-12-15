import { createServerFn } from '@tanstack/react-start';
import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { customerSchema, flowSchema, tourSchema } from './crm-schemas';
import type { Customer, Flow, Tour, DispatchLog } from './types';
import type { Json } from '@/integrations/supabase/types';
const json=(value:unknown):NonNullable<Json>=>JSON.parse(JSON.stringify(value));
export const getCrm = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const {data:allowed,error:accessError}=await context.supabase.rpc('crm_is_member');
  if(accessError||!allowed)throw new Error('Sua conta não tem acesso ao CRM. Solicite um convite ao administrador.');
  const results=await Promise.all([
    context.supabase.from('crm_customers').select('id,data').order('updated_at',{ascending:false}).limit(500),
    context.supabase.from('crm_tours').select('data').order('id').limit(500),
    context.supabase.from('crm_flows').select('data').order('updated_at',{ascending:false}).limit(500),
    context.supabase.from('crm_dispatch_logs').select('data').order('created_at',{ascending:false}).limit(200),
    context.supabase.from('crm_evolution_settings').select('server_url,instance,status').eq('id','primary').maybeSingle(),
  ]);
  if(results.some(r=>r.error)) throw new Error('Não foi possível carregar seus dados. Tente novamente.');
  const [cs,ts,fs,ls,es]=results;
  const e=es?.data;
  return { customers:cs?.data?.map(r=>customerSchema.parse({...r.data as object,id:r.id}))??[], tours:ts?.data?.map(r=>tourSchema.parse(r.data))??[],flows:fs?.data?.map(r=>flowSchema.parse(r.data))??[],logs:(ls?.data?.map(r=>r.data)??[]) as unknown as DispatchLog[], evolution:{url:e?.server_url??'',instance:e?.instance??'',apiKey:'',status:(e?.status??'desconectado') as 'conectado'|'desconectado'|'aguardando_qr',webhookUrl:'/api/public/evolution/webhook'} };
});
export const crmQueryOptions=queryOptions({queryKey:['crm'],queryFn:()=>getCrm(),staleTime:3000,refetchInterval:5000});
export const patchCustomer=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((v)=>z.object({id:z.string().max(100),tags:z.array(z.string().max(100)).max(100).optional(),unread:z.literal(0).optional()}).parse(v)).handler(async({context,data})=>{
 const {id,...patch}=data;
 const {data:customer,error}=await context.supabase.rpc('crm_patch_customer',{_id:id,_patch:json(patch)});
 if(error||!customer) throw new Error('Não foi possível atualizar o cliente.');
 return customerSchema.parse(customer);
});
export const saveCrmFlow=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(v=>flowSchema.parse(v)).handler(async({context,data})=>{
 const {error}=await context.supabase.from('crm_flows').upsert({id:data.id,data:json(data),updated_at:new Date().toISOString()});
 if(error) throw new Error('Não foi possível salvar o fluxo.');return data as Flow;
});
export const deleteCrmFlow=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(v=>z.string().max(100).parse(v)).handler(async({context,data})=>{
 const {error}=await context.supabase.from('crm_flows').delete().eq('id',data);if(error) throw new Error('Não foi possível excluir o fluxo.');return {ok:true};
});
export const saveCrmTour=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(v=>tourSchema.parse(v)).handler(async({context,data})=>{
 const {error}=await context.supabase.from('crm_tours').upsert({id:data.id,data:json(data)});if(error)throw new Error('Não foi possível salvar o passeio.');return data as Tour;
});
export const sendCrmMessage=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(v=>z.object({id:z.string().max(100),text:z.string().trim().min(1).max(10000)}).parse(v)).handler(async({context,data})=>{
 throw new Error('O CRM é somente leitura. Envie mensagens diretamente pelo WhatsApp.');
});
export const createConversation=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(v=>z.object({phone:z.string().regex(/^\d{8,15}$/),name:z.string().trim().min(1).max(200)}).parse(v)).handler(async({context,data})=>{
 throw new Error('As conversas são criadas automaticamente pelo espelhamento do WhatsApp.');
});
