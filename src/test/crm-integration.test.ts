import { describe, expect, it } from 'vitest';
import { validateEvolutionUrl, tokensMatch, customerSchema } from '@/lib/crm-schemas';
import { evolutionUpsertSchema, parseIncoming } from '@/lib/evolution';
describe('integração real protegida',()=>{
 it('rejeita endereços locais e sem HTTPS',()=>{
  for(const url of ['http://example.com','https://localhost','https://127.0.0.1','https://10.0.0.1','https://169.254.169.254','https://host.internal','https://[::1]'])expect(()=>validateEvolutionUrl(url)).toThrow();
  expect(validateEvolutionUrl('https://evolution.example.com/')).toBe('https://evolution.example.com');
 });
 it('exige o token correto do webhook',()=>{
  const token='a'.repeat(64);expect(tokensMatch(token,token)).toBe(true);expect(tokensMatch(token,'b'.repeat(64))).toBe(false);expect(tokensMatch(token,'')).toBe(false);
 });
 it('o buffer persistido não aceita mais que oito mensagens',()=>{
  const base={id:'x',phone:'5584991122334',name:'Contato',createdAt:0,lastInteraction:0,tags:[],summary:'',purchases:[],unread:0};
  const buffer=Array.from({length:9},(_,i)=>({id:String(i),from:'cliente',text:'oi',at:i}));
  expect(customerSchema.safeParse({...base,buffer:buffer.slice(0,8)}).success).toBe(true);expect(customerSchema.safeParse({...base,buffer}).success).toBe(false);
 });
 it('ignora grupos e mensagens enviadas pelo próprio WhatsApp',()=>{
  const event={event:'messages.upsert',data:{key:{remoteJid:'5584991122334@s.whatsapp.net',fromMe:false,id:'msg-1'},message:{conversation:'Olá'}}};
  expect(parseIncoming(evolutionUpsertSchema.parse(event))?.text).toBe('Olá');
  expect(parseIncoming(evolutionUpsertSchema.parse({...event,data:{...event.data,key:{...event.data.key,fromMe:true}}}))).toBeNull();
  expect(parseIncoming(evolutionUpsertSchema.parse({...event,data:{...event.data,key:{...event.data.key,remoteJid:'123@g.us'}}}))).toBeNull();
 });
});
