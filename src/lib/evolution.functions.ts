import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { validateEvolutionUrl } from './crm-schemas';
export const evolutionOperation=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(v=>z.object({action:z.enum(['info','save','connect','status','webhook','disconnect']),url:z.string().max(1000).optional(),instance:z.string().regex(/^[\w-]{1,100}$/).optional(),apiKey:z.string().min(1).max(2000).optional()}).parse(v)).handler(async({context,data})=>{
 const {data:admin}=await context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'});
 if(!admin)throw new Error('Somente administradores podem configurar a Evolution.');
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {encrypt,decrypt,evolutionRequest}=await import('./evolution.server');
 const secret=process.env['CRM_ENCRYPTION_KEY'];if(!secret)throw new Error('Proteção da integração indisponível.');
 let {data:settings}=await supabaseAdmin.from('crm_evolution_settings').select('server_url,instance,status').eq('id','primary').maybeSingle();
 let {data:secrets}=await supabaseAdmin.from('crm_evolution_secrets').select('encrypted_key,encrypted_webhook_token').eq('id','primary').maybeSingle();
 if(data.action==='save'){
  if(!data.url||!data.instance)throw new Error('Informe servidor e instância.');
  const url=validateEvolutionUrl(data.url);
  const encrypted_key=data.apiKey?await encrypt(data.apiKey,secret):secrets?.encrypted_key;
  if(!encrypted_key)throw new Error('Informe a chave da Evolution.');
  const encrypted_webhook_token=secrets?.encrypted_webhook_token??await encrypt(crypto.randomUUID()+crypto.randomUUID(),secret);
  const {error:keyError}=await supabaseAdmin.from('crm_evolution_secrets').upsert({id:'primary',encrypted_key,encrypted_webhook_token});
  if(keyError)throw new Error('Não foi possível proteger a chave.');
  const changed=settings?.server_url!==url||settings?.instance!==data.instance;
  const status=changed?'desconectado':settings?.status??'desconectado';
  const {error}=await supabaseAdmin.from('crm_evolution_settings').upsert({id:'primary',server_url:url,instance:data.instance,status,updated_at:new Date().toISOString()});
  if(error)throw new Error('Não foi possível salvar a configuração.');
  settings={server_url:url,instance:data.instance,status};secrets={encrypted_key,encrypted_webhook_token};
 }
 const request=getRequest();const origin=new URL(request.url).origin;
 const webhookUrl=settings&&secrets?origin+'/api/public/evolution/webhook?token='+encodeURIComponent(await decrypt(secrets.encrypted_webhook_token,secret)):'';
 let qr:string|null=null;
 if(data.action!=='info'&&data.action!=='save'){
  if(!settings||!secrets)throw new Error('Salve servidor, chave e instância primeiro.');
  const key=await decrypt(secrets.encrypted_key,secret);const instance=encodeURIComponent(settings.instance);
  if(data.action==='webhook'){
   if(new URL(origin).hostname==='localhost')throw new Error('Cadastre o webhook pelo preview público, não pelo endereço local.');
   await evolutionRequest(settings.server_url,key,'/webhook/set/'+instance,{webhook:{enabled:true,url:webhookUrl,webhookByEvents:false,webhookBase64:false,events:['MESSAGES_UPSERT','CONNECTION_UPDATE']}});
  }
  if(data.action==='connect'){
   const response=await evolutionRequest(settings.server_url,key,'/instance/connect/'+instance);
   const image=response?.base64??response?.qrcode?.base64;
   if(typeof image==='string'&&image.startsWith('data:image/'))qr=image;
   settings.status=qr?'aguardando_qr':'desconectado';
  }
  if(data.action==='status'){
   const response=await evolutionRequest(settings.server_url,key,'/instance/connectionState/'+instance);
   const state=response?.instance?.state??response?.state;
   settings.status=state==='open'?'conectado':state==='connecting'?'aguardando_qr':'desconectado';
  }
  if(data.action==='disconnect'){
   await evolutionRequest(settings.server_url,key,'/instance/logout/'+instance,undefined,'DELETE');settings.status='desconectado';
  }
  const {error}=await supabaseAdmin.from('crm_evolution_settings').update({status:settings.status,updated_at:new Date().toISOString()}).eq('id','primary');
  if(error)throw new Error('Não foi possível atualizar a conexão.');
 }
 return {url:settings?.server_url??'',instance:settings?.instance??'',status:settings?.status??'desconectado',hasKey:Boolean(secrets),webhookUrl,qr};
});
