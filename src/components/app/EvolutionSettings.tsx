import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CheckCircle2, Copy, Link2, QrCode, RefreshCw, Save, Unplug, Shield } from "lucide-react";
import { toast } from "sonner";
import { crmQueryOptions } from "@/lib/crm.functions";
import { evolutionOperation } from "@/lib/evolution.functions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EvolutionSettings() {
  const operation = useServerFn(evolutionOperation);
  const queryClient = useQueryClient();

  const [channelId, setChannelId] = useState<"primary" | "comercial">("primary");
  const [channelName, setChannelName] = useState("");
  const [url, setUrl] = useState("");
  const [instance, setInstance] = useState("");
  const [key, setKey] = useState("");
  const [status, setStatus] = useState<"conectado" | "desconectado" | "aguardando_qr">("desconectado");
  const [isAdmin, setIsAdmin] = useState(true);
  const [busy, setBusy] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [webhook, setWebhook] = useState("");
  const [error, setError] = useState("");

  const loadInfo = async (channel: "primary" | "comercial") => {
    setBusy(true);
    setError("");
    try {
      const res = await operation({ data: { action: "info", channelId: channel } });
      setUrl(res.url);
      setInstance(res.instance);
      setChannelName(res.channelName);
      setStatus(res.status);
      setWebhook(res.webhookUrl);
      setIsAdmin(res.isAdmin);
      setQr(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erro ao carregar dados.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void loadInfo(channelId);
  }, [channelId]);

  const run = async (action: "save" | "connect" | "status" | "webhook" | "disconnect") => {
    setBusy(true);
    setError("");
    try {
      const result = await operation({
        data: {
          action,
          channelId,
          channelName,
          ...(action === "save" ? { url, instance, ...(key ? { apiKey: key } : {}) } : {}),
        },
      });
      setKey("");
      setStatus(result.status);
      setWebhook(result.webhookUrl);
      if (action === "connect") setQr(result.qr);
      if (result.status === "conectado" || action === "disconnect") setQr(null);
      await queryClient.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
      if (action === "save") toast.success("Configuração do canal salva com segurança.");
      if (action === "webhook") toast.success("Webhook cadastrado na Evolution.");
      if (action === "connect" && !result.qr && result.status !== "conectado") {
        toast("QR indisponível. Atualize o status e confira se a instância existe na Evolution.");
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Não foi possível conectar.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Conexão do WhatsApp" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">Conexão do WhatsApp</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin ? "Gerencie os números e instâncias da agência." : "Conecte seu WhatsApp comercial através do QR Code."}
          </p>
        </div>
        <Button variant="outline" disabled={busy || !url} onClick={() => void run("status")}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Atualizar status
        </Button>
      </div>

      {isAdmin && (
        <div className="flex gap-2 rounded-xl border bg-muted/30 p-1.5 w-fit">
          <Button
            type="button"
            size="sm"
            variant={channelId === "primary" ? "default" : "ghost"}
            onClick={() => setChannelId("primary")}
          >
            WhatsApp Principal
          </Button>
          <Button
            type="button"
            size="sm"
            variant={channelId === "comercial" ? "default" : "ghost"}
            onClick={() => setChannelId("comercial")}
          >
            WhatsApp Comercial
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {isAdmin && (
          <Card className="space-y-4 p-6">
            <h3 className="font-display text-base font-semibold">
              Configurações ({channelId === "primary" ? "Canal Principal" : "Canal Comercial"})
            </h3>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void run("save");
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="evo-channel-name">Nome interno do canal</Label>
                <Input
                  id="evo-channel-name"
                  required
                  value={channelName}
                  placeholder={channelId === "primary" ? "WhatsApp Principal" : "Comercial - Sofia"}
                  onChange={(e) => setChannelName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="evo-url">URL do servidor Evolution</Label>
                <Input
                  id="evo-url"
                  type="url"
                  required
                  value={url}
                  placeholder="https://evolution.suaagencia.com.br"
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="evo-key">API Key (Global ou da Instância)</Label>
                <Input
                  id="evo-key"
                  type="password"
                  autoComplete="new-password"
                  value={key}
                  placeholder={url ? "Deixe vazio para manter a chave salva" : "Chave da Evolution"}
                  onChange={(e) => setKey(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="evo-instance">Nome da instância na Evolution</Label>
                <Input
                  id="evo-instance"
                  required
                  value={instance}
                  placeholder={channelId === "primary" ? "crm" : "comercial"}
                  onChange={(e) => setInstance(e.target.value)}
                />
              </div>
              <Button disabled={busy} type="submit">
                <Save className="mr-2 h-4 w-4" />
                {busy ? "Aguarde…" : "Salvar configuração"}
              </Button>
            </form>
          </Card>
        )}

        <Card className={`flex min-h-80 flex-col items-center justify-center gap-4 p-6 text-center ${!isAdmin ? "lg:col-span-2" : ""}`}>
          {!isAdmin && (
            <div className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Shield className="h-3.5 w-3.5" />
              Número Comercial Atribuído: {channelName || "WhatsApp Comercial"}
            </div>
          )}
          {status === "conectado" ? <CheckCircle2 className="h-14 w-14 text-success" /> : <QrCode className="h-14 w-14 text-muted-foreground" />}
          <h3 className="font-semibold">
            {status === "conectado" ? "Conectado" : status === "aguardando_qr" ? "Aguardando leitura do QR" : "Desconectado"}
            {channelName && ` · ${channelName}`}
          </h3>
          {qr && <img src={qr} alt="QR Code WhatsApp" className="h-56 w-56 object-contain" />}
          {qr && <p className="text-sm text-muted-foreground">Abra o WhatsApp no celular → Aparelhos conectados → Conectar aparelho</p>}
          <div className="flex flex-wrap justify-center gap-2">
            <Button disabled={busy || !url} onClick={() => void run("connect")}>
              <QrCode className="mr-2 h-4 w-4" />
              Gerar QR Code
            </Button>
            {status === "conectado" && (
              <Button variant="outline" disabled={busy} onClick={() => void run("disconnect")}>
                <Unplug className="mr-2 h-4 w-4" />
                Desconectar
              </Button>
            )}
          </div>
        </Card>

        {isAdmin && (
          <Card className="space-y-4 p-6 lg:col-span-2">
            <h3 className="font-display text-base font-semibold">Recebimento de mensagens (Webhook)</h3>
            <p className="text-sm text-muted-foreground">
              Cadastre o webhook para que as mensagens desta instância cheguem automaticamente ao CRM.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy || !url} onClick={() => void run("webhook")}>
                <Link2 className="mr-2 h-4 w-4" />
                Cadastrar webhook na Evolution
              </Button>
            </div>
            {webhook && (
              <div className="flex min-w-0 gap-2">
                <Input type="password" aria-label="Endereço protegido do webhook" readOnly value={webhook} />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Copiar webhook"
                  onClick={() => {
                    void navigator.clipboard.writeText(webhook).then(() => toast.success("Endereço copiado."));
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            )}
          </Card>
        )}

        {error && <div role="alert" className="rounded-md bg-destructive/10 p-4 text-sm text-destructive lg:col-span-2">{error}</div>}
      </div>
    </section>
  );
}
