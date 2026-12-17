import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CheckCircle2, Copy, Link2, QrCode, RefreshCw, Save, Unplug } from "lucide-react";
import { toast } from "sonner";
import { crmQueryOptions } from "@/lib/crm.functions";
import { evolutionOperation } from "@/lib/evolution.functions";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EvolutionSettings() {
  const { evolution } = useStore();
  const operation = useServerFn(evolutionOperation);
  const queryClient = useQueryClient();
  const [url, setUrl] = useState(evolution.url);
  const [instance, setInstance] = useState(evolution.instance);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [webhook, setWebhook] = useState("");
  const [error, setError] = useState("");

  const run = async (action: "save" | "connect" | "status" | "webhook" | "disconnect" | "info") => {
    setBusy(true);
    setError("");
    try {
      const result = await operation({ data: { action, ...(action === "save" ? { url, instance, ...(key ? { apiKey: key } : {}) } : {}) } });
      setKey("");
      setWebhook(result.webhookUrl);
      if (action === "connect") setQr(result.qr);
      if (result.status === "conectado" || action === "disconnect") setQr(null);
      await queryClient.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
      if (action === "save") toast.success("Configuração salva com segurança.");
      if (action === "webhook") toast.success("Webhook cadastrado na Evolution.");
      if (action === "connect" && !result.qr && result.status !== "conectado") toast("QR indisponível. Atualize o status e confira se a instância existe.");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Não foi possível conectar.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Configuração da Evolution API" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-display text-lg font-bold">Evolution API</h2><p className="mt-1 text-sm text-muted-foreground">Conexão do WhatsApp, espelhamento das conversas e webhook protegido.</p></div>
        <Button variant="outline" disabled={busy || !evolution.url} onClick={() => void run("status")}><RefreshCw className="mr-2 h-4 w-4" />Atualizar status</Button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <h3 className="font-display text-base font-semibold">Servidor e instância</h3>
          <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void run("save"); }}>
            <div className="space-y-2"><Label htmlFor="evo-url">URL do servidor</Label><Input id="evo-url" type="url" required value={url} placeholder="https://evolution.suaagencia.com.br" onChange={(event) => setUrl(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="evo-key">Global / Instance API Key</Label><Input id="evo-key" type="password" autoComplete="new-password" value={key} placeholder={evolution.url ? "Deixe vazio para manter a chave salva" : "Chave da Evolution"} onChange={(event) => setKey(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="evo-instance">Nome da instância</Label><Input id="evo-instance" required value={instance} onChange={(event) => setInstance(event.target.value)} /></div>
            <Button disabled={busy} type="submit"><Save className="mr-2 h-4 w-4" />{busy ? "Aguarde…" : "Salvar configuração"}</Button>
          </form>
        </Card>
        <Card className="flex min-h-80 flex-col items-center justify-center gap-4 p-6 text-center">
          {evolution.status === "conectado" ? <CheckCircle2 className="h-14 w-14 text-success" /> : <QrCode className="h-14 w-14 text-muted-foreground" />}
          <h3 className="font-semibold">{evolution.status === "conectado" ? "Conectado" : evolution.status === "aguardando_qr" ? "Aguardando leitura do QR" : "Desconectado"}{evolution.instance && ` · ${evolution.instance}`}</h3>
          {qr && <img src={qr} alt="QR Code de conexão do WhatsApp" className="h-56 w-56 object-contain" />}
          {qr && <p className="text-sm text-muted-foreground">WhatsApp → Aparelhos conectados → Conectar um aparelho</p>}
          <div className="flex flex-wrap justify-center gap-2">
            <Button disabled={busy || !evolution.url} onClick={() => void run("connect")}><QrCode className="mr-2 h-4 w-4" />Gerar QR Code</Button>
            {evolution.status === "conectado" && <Button variant="outline" disabled={busy} onClick={() => void run("disconnect")}><Unplug className="mr-2 h-4 w-4" />Desconectar</Button>}
          </div>
        </Card>
        <Card className="space-y-4 p-6 lg:col-span-2">
          <h3 className="font-display text-base font-semibold">Recebimento de mensagens</h3>
          <p className="text-sm text-muted-foreground">Cadastre o webhook pelo endereço público usado pela sua equipe. Somente mensagens novas entram no monitor.</p>
          <div className="flex flex-wrap gap-2"><Button disabled={busy || !evolution.url} onClick={() => void run("webhook")}><Link2 className="mr-2 h-4 w-4" />Cadastrar webhook na Evolution</Button><Button variant="outline" disabled={busy || !evolution.url} onClick={() => void run("info")}>Mostrar endereço protegido</Button></div>
          {webhook && <div className="flex min-w-0 gap-2"><Input type="password" aria-label="Endereço protegido do webhook" readOnly value={webhook} /><Button variant="outline" size="icon" aria-label="Copiar webhook" onClick={() => { void navigator.clipboard.writeText(webhook).then(() => toast.success("Endereço copiado.")); }}><Copy className="h-4 w-4" /></Button></div>}
        </Card>
        {error && <div role="alert" className="rounded-md bg-destructive/10 p-4 text-sm text-destructive lg:col-span-2">{error}</div>}
      </div>
    </section>
  );
}
