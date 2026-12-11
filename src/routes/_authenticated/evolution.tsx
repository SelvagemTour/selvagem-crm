import { crmQueryOptions } from '@/lib/crm.functions';
import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { QrCode, CheckCircle2, Copy, RefreshCw, Save, Link2, Unplug } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/app/AppShell';
import { useStore } from '@/lib/store';
import { evolutionOperation } from '@/lib/evolution.functions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
export const Route=createFileRoute('/_authenticated/evolution')({
 loader:({context})=>context.queryClient.ensureQueryData(crmQueryOptions),
 head:()=>({meta:[{title:'Evolution API — Selvagem CRM'},{name:'description',content:'Conecte o WhatsApp com QR Code real e receba conversas no Selvagem CRM.'},{property:'og:title',content:'Evolution API — Selvagem CRM'},{property:'og:description',content:'Conexão real do WhatsApp, status e webhook protegido.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:Evo,
});
function Evo(){
 const {evolution:e}=useStore();const operation=useServerFn(evolutionOperation);const queryClient=useQueryClient();
 const [url,setUrl]=useState(e.url);const [instance,setInstance]=useState(e.instance);const [key,setKey]=useState('');
 const [busy,setBusy]=useState(false);const [qr,setQr]=useState<string|null>(null);const [webhook,setWebhook]=useState('');const [error,setError]=useState('');
 const run=async(action:'save'|'connect'|'status'|'webhook'|'disconnect'|'info')=>{
  setBusy(true);setError('');
  try{
   const result=await operation({data:{action,...(action==='save'?{url,instance,...(key?{apiKey:key}:{})}:{})}});
   setKey('');setWebhook(result.webhookUrl);if(action==='connect')setQr(result.qr);if(result.status==='conectado'||action==='disconnect')setQr(null);
   await queryClient.invalidateQueries({queryKey:crmQueryOptions.queryKey});
   if(action==='save')toast.success('Configuração salva com segurança.');
   if(action==='webhook')toast.success('Webhook cadastrado na Evolution.');
   if(action==='connect'&&!result.qr&&result.status!=='conectado')toast('QR indisponível. Atualize o status e confira se a instância existe.');
  }catch(caught){const message=caught instanceof Error?caught.message:'Não foi possível conectar.';setError(message);toast.error(message);}
  finally{setBusy(false);}
 };
 return <div><PageHeader title="Evolution API" subtitle="WhatsApp da equipe" actions={<Button variant="outline" disabled={busy||!e.url} onClick={()=>run('status')}><RefreshCw className="mr-2 h-4 w-4"/>Atualizar status</Button>}/>
 <div className="grid gap-6 p-4 lg:grid-cols-2 lg:p-8">
 <Card className="space-y-4 p-6"><h2 className="font-display text-lg font-semibold">Servidor e instância</h2>
 <form className="space-y-4" onSubmit={event=>{event.preventDefault();void run('save');}}>
 <div className="space-y-2"><Label htmlFor="evo-url">URL do servidor</Label><Input id="evo-url" type="url" required value={url} placeholder="https://evolution.suaagencia.com.br" onChange={event=>setUrl(event.target.value)}/></div>
 <div className="space-y-2"><Label htmlFor="evo-key">Global / Instance API Key</Label><Input id="evo-key" type="password" autoComplete="new-password" value={key} placeholder={e.url?'Deixe vazio para manter a chave salva':'Chave da Evolution'} onChange={event=>setKey(event.target.value)}/></div>
 <div className="space-y-2"><Label htmlFor="evo-instance">Nome da instância</Label><Input id="evo-instance" required value={instance} onChange={event=>setInstance(event.target.value)}/></div>
 <Button disabled={busy} type="submit"><Save className="mr-2 h-4 w-4"/>{busy?'Aguarde…':'Salvar configuração'}</Button>
 </form></Card>
 <Card className="flex min-h-80 flex-col items-center justify-center gap-4 p-6 text-center">
 {e.status==='conectado'?<CheckCircle2 className="h-14 w-14 text-success"/>:<QrCode className="h-14 w-14 text-muted-foreground"/>}
 <h2 className="font-semibold">{e.status==='conectado'?'Conectado':e.status==='aguardando_qr'?'Aguardando leitura do QR':'Desconectado'}{e.instance&&` · ${e.instance}`}</h2>
 {qr&&<img src={qr} alt="QR Code de conexão do WhatsApp" className="h-56 w-56 object-contain"/>}
 {qr&&<p className="text-sm text-muted-foreground">WhatsApp → Aparelhos conectados → Conectar um aparelho</p>}
 <div className="flex flex-wrap justify-center gap-2"><Button disabled={busy||!e.url} onClick={()=>run('connect')}><QrCode className="mr-2 h-4 w-4"/>Gerar QR Code</Button>{e.status==='conectado'&&<Button variant="outline" disabled={busy} onClick={()=>run('disconnect')}><Unplug className="mr-2 h-4 w-4"/>Desconectar</Button>}</div>
 </Card>
 <Card className="space-y-4 p-6 lg:col-span-2"><h2 className="font-display text-lg font-semibold">Recebimento de mensagens</h2>
 <div className="flex flex-wrap gap-2"><Button disabled={busy||!e.url} onClick={()=>run('webhook')}><Link2 className="mr-2 h-4 w-4"/>Cadastrar webhook na Evolution</Button><Button variant="outline" disabled={busy||!e.url} onClick={()=>run('info')}>Mostrar endereço protegido</Button></div>
 {webhook&&<div className="flex min-w-0 gap-2"><Input type="password" aria-label="Endereço protegido do webhook" readOnly value={webhook}/><Button variant="outline" size="icon" aria-label="Copiar webhook" onClick={()=>{void navigator.clipboard.writeText(webhook).then(()=>toast.success('Endereço copiado.'));}}><Copy className="h-4 w-4"/></Button></div>}
 </Card>{error&&<div role="alert" className="rounded-md bg-destructive/10 p-4 text-sm text-destructive lg:col-span-2">{error}</div>}
 </div></div>;
}
