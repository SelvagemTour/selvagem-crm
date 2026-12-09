import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { QrCode, CheckCircle2, Copy } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/AppShell";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/evolution")({
  head: () => ({ meta: [{ title: "Evolution API — Selvagem CRM" }, { name: "description", content: "Configure a conexão do WhatsApp via Evolution API, QR Code e webhook." }, { property: "og:title", content: "Evolution API — Selvagem CRM" }, { property: "og:description", content: "Conexão do WhatsApp via Evolution API." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Evo,
});
function FakeQr() {
  const cells = Array.from({ length: 21 * 21 }, (_, i) => ((i * 7919) % 13) < 6 || [0, 20, 420, 440].includes(i));
  return <div className="grid w-48 grid-cols-[repeat(21,1fr)] gap-0 bg-card p-2">{cells.map((on, i) => <div key={i} className={`aspect-square ${on ? "bg-foreground" : ""}`} />)}</div>;
}
function Evo() {
  const { evolution: e, setEvolution } = useStore();
  const [form, setForm] = useState(e);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const hook = origin + e.webhookUrl;
  return (
    <div>
      <PageHeader title="Evolution API" subtitle="Conecte seu número de WhatsApp (modo demonstração — nenhuma chamada real é feita ainda)" />
      <div className="grid gap-6 p-8 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <h3 className="font-display text-lg">Servidor</h3>
          <div><Label>URL do servidor</Label><Input value={form.url} onChange={(x) => setForm({ ...form, url: x.target.value })} /></div>
          <div><Label>Global / Instance API Key</Label><Input type="password" value={form.apiKey} placeholder="••••••••" onChange={(x) => setForm({ ...form, apiKey: x.target.value })} />
            <p className="mt-1 text-xs text-muted-foreground">Na integração real, a chave fica guardada com segurança no servidor, nunca no navegador.</p></div>
          <div><Label>Nome da instância</Label><Input value={form.instance} onChange={(x) => setForm({ ...form, instance: x.target.value })} /></div>
          <Button onClick={() => { setEvolution({ url: form.url, apiKey: form.apiKey, instance: form.instance }); toast.success("Configuração salva"); }}>Salvar</Button>
        </Card>
        <Card className="flex flex-col items-center justify-center gap-4 p-6 text-center">
          {e.status === "conectado" ? <><CheckCircle2 className="h-16 w-16 text-success" /><div className="font-medium">Conectado · {e.instance}</div><Button variant="outline" onClick={() => setEvolution({ status: "desconectado" })}>Desconectar</Button></>
            : e.status === "aguardando_qr" ? <><FakeQr /><p className="text-sm text-muted-foreground">Abra o WhatsApp › Aparelhos conectados › Conectar</p><Button onClick={() => { setEvolution({ status: "conectado" }); toast.success("WhatsApp conectado (simulado)"); }}>Simular leitura do QR</Button></>
            : <><QrCode className="h-16 w-16 text-muted-foreground" /><div className="font-medium">Desconectado</div><Button onClick={() => setEvolution({ status: "aguardando_qr" })}>Gerar QR Code</Button></>}
        </Card>
        <Card className="space-y-3 p-6 lg:col-span-2">
          <h3 className="font-display text-lg">Webhook receptor</h3>
          <p className="text-sm text-muted-foreground">Cadastre esta URL na Evolution com o evento <code>MESSAGES_UPSERT</code>.</p>
          <div className="flex gap-2"><Input readOnly value={hook} /><Button variant="outline" onClick={() => { navigator.clipboard.writeText(hook); toast("Copiado"); }}><Copy className="h-4 w-4" /></Button></div>
          <p className="text-xs text-muted-foreground">Envios automáticos usarão <code>POST {e.url}/message/sendText/{e.instance}</code>.</p>
        </Card>
      </div>
    </div>
  );
}
