import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { aiSettingsOperation, aiSettingsQueryOptions } from "@/lib/ai.functions";
import { AI_MODELS } from "@/lib/ai-summary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

export function AiSettings() {
  const { data } = useSuspenseQuery(aiSettingsQueryOptions);
  const queryClient = useQueryClient();
  const operation = useServerFn(aiSettingsOperation);
  const [key, setKey] = useState("");
  const [model, setModel] = useState<(typeof AI_MODELS)[number]>(AI_MODELS.find((value) => value === data.model) ?? "gpt-4o-mini");
  const [enabled, setEnabled] = useState(data.enabled);
  const [confirm, setConfirm] = useState(false);
  const mutation = useMutation({
    mutationFn: operation,
    onSuccess: async (result) => {
      queryClient.setQueryData(aiSettingsQueryOptions.queryKey, result);
      setKey(""); setEnabled(result.enabled); setConfirm(false);
      toast.success(!result.hasKey ? "Chave removida. Os resumos existentes foram preservados." : "Configuração da IA salva com segurança.");
      await queryClient.invalidateQueries({ queryKey: aiSettingsQueryOptions.queryKey });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível salvar a IA."),
  });
  const save = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate({ data: { action: "save", model, enabled, ...(key.trim() ? { apiKey: key.trim() } : {}) } });
  };
  return <section className="space-y-5 rounded-xl border bg-card p-5" aria-label="Configuração da OpenAI">
    <div className="flex items-start justify-between gap-4"><div><h2 className="flex items-center gap-2 font-display text-lg font-bold"><Sparkles className="h-5 w-5" />Inteligência Artificial (OpenAI)</h2><p className="mt-1 text-sm text-muted-foreground">Resumos cumulativos e organização dos leads. A IA não responde aos clientes.</p></div><span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{data.enabled ? "IA ativa" : data.hasKey ? "IA pausada" : "Chave pendente"}</span></div>
    <p className="flex items-start gap-2 text-sm text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0" />A chave fica cifrada no servidor e nunca é exibida à equipe. Ao ativar, o resumo anterior e as últimas oito mensagens serão enviados à OpenAI; o uso será cobrado na sua conta OpenAI.</p>
    {data.lastError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{data.lastError} As mensagens continuam sendo armazenadas e o resumo anterior é preservado.</p>}
    {data.lastSuccessAt && <p className="text-xs text-muted-foreground">Último resumo concluído: {new Date(data.lastSuccessAt).toLocaleString("pt-BR")}</p>}
    {data.isAdmin ? <form onSubmit={save} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="openai-key">Chave da OpenAI</Label><Input id="openai-key" type="password" autoComplete="new-password" value={key} onChange={(event) => setKey(event.target.value)} placeholder={data.hasKey ? "Deixe vazio para manter a chave salva" : "sk-…"} /><p className="text-xs text-muted-foreground">Uma nova chave será testada antes de salvar.</p></div><div className="space-y-2"><Label htmlFor="openai-model">Modelo</Label><Select value={model} onValueChange={(value) => { const selected = AI_MODELS.find((item) => item === value); if (selected) setModel(selected); }}><SelectTrigger id="openai-model"><SelectValue /></SelectTrigger><SelectContent>{AI_MODELS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div></div>
      <div className="flex items-center gap-3"><Switch id="openai-enabled" checked={enabled} onCheckedChange={setEnabled} disabled={mutation.isPending} /><Label htmlFor="openai-enabled">Gerar resumos automaticamente nas próximas mensagens</Label></div>
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Aguarde…" : key.trim() ? "Testar chave e salvar" : "Salvar configuração da IA"}</Button>{data.hasKey && <Button variant="outline" type="button" disabled={mutation.isPending} onClick={() => setConfirm(true)}>Remover chave</Button>}</div>
    </form> : <p className="text-sm text-muted-foreground">Somente administradores podem alterar a chave e ativar a IA.</p>}
    <Dialog open={confirm} onOpenChange={setConfirm}><DialogContent><DialogHeader><DialogTitle>Remover a chave da OpenAI?</DialogTitle><DialogDescription>A IA será pausada. Os clientes, mensagens e resumos existentes não serão apagados.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setConfirm(false)}>Cancelar</Button><Button variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { action: "remove" } })}>Confirmar remoção</Button></DialogFooter></DialogContent></Dialog>
  </section>;
}