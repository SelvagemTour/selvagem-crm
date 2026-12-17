import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { crmQueryOptions, deleteAllCrmCustomers, deleteCrmCustomer, getCrm } from "@/lib/crm.functions";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

type CrmData = Awaited<ReturnType<typeof getCrm>>;

export function DeleteCustomer({ id, name, conversation = false, compact = false, onDeleted }: { id: string; name: string; conversation?: boolean; compact?: boolean; onDeleted?: () => void }) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const remove = useServerFn(deleteCrmCustomer);
  const mutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await client.cancelQueries({ queryKey: crmQueryOptions.queryKey });
      client.setQueryData(crmQueryOptions.queryKey, (old: CrmData | undefined) => old ? { ...old, customers: conversation ? old.customers.map(c => c.id === id ? { ...c, buffer: [], summary: "", unread: 0 } : c) : old.customers.filter(c => c.id !== id), logs: conversation ? old.logs : old.logs.filter(l => l.customerId !== id) } : old);
      setOpen(false);
      onDeleted?.();
      toast.success(conversation ? "Conversa excluída. Cliente preservado." : "Cliente e conversa excluídos do CRM.");
      await client.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
    },
  });
  return <AlertDialog open={open} onOpenChange={value => { if (!mutation.isPending) { setOpen(value); mutation.reset(); } }}>
    <AlertDialogTrigger asChild><Button variant={compact ? "ghost" : "outline"} size={compact ? "icon" : "sm"} className={compact ? "h-7 w-7 text-muted-foreground hover:text-destructive" : undefined} aria-label={`${conversation ? "Excluir conversa" : "Excluir cliente"} de ${name}`} title={conversation ? "Excluir conversa" : "Excluir cliente"}><Trash2 className={compact ? "h-3.5 w-3.5" : "mr-2 h-4 w-4"} />{compact ? null : conversation ? "Excluir conversa" : "Excluir cliente"}</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{conversation ? "Excluir conversa?" : "Excluir cliente e conversa?"}</AlertDialogTitle><AlertDialogDescription>{conversation ? `Isso removerá as últimas mensagens e o resumo de ${name}, mantendo o cliente, suas tags e vendas.` : `Isso removerá ${name}, as mensagens, o resumo e os registros associados do CRM.`} As reservas e o perfil no sistema de reservas não serão apagados, nem as mensagens no WhatsApp. Esta ação não pode ser desfeita. Novas mensagens poderão aparecer novamente no CRM.</AlertDialogDescription></AlertDialogHeader>
      {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error instanceof Error ? mutation.error.message : "Não foi possível excluir. Tente novamente."}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel><Button variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { id, mode: conversation ? "conversation" : "customer" } })}>{mutation.isPending ? "Excluindo…" : conversation ? "Excluir conversa" : "Excluir cliente e conversa"}</Button></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}

export function DeleteAllCustomers({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const remove = useServerFn(deleteAllCrmCustomers);
  const mutation = useMutation({
    mutationFn: remove,
    onSuccess: async ({ deleted }) => {
      await client.cancelQueries({ queryKey: crmQueryOptions.queryKey });
      client.setQueryData(crmQueryOptions.queryKey, (old: CrmData | undefined) => old ? { ...old, customers: [], logs: [] } : old);
      setOpen(false);
      toast.success(`${deleted} card${deleted === 1 ? "" : "s"} excluído${deleted === 1 ? "" : "s"} do CRM.`);
      await client.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
    },
  });
  return <AlertDialog open={open} onOpenChange={value => { if (!mutation.isPending) { setOpen(value); mutation.reset(); } }}>
    <AlertDialogTrigger asChild><Button variant="outline" disabled={!count}><Trash2 className="mr-2 h-4 w-4" />Excluir todos os cards</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>Excluir todos os {count} cards?</AlertDialogTitle><AlertDialogDescription>Todos os clientes, conversas, resumos e registros de automação serão removidos do CRM. As reservas e os perfis do sistema de reservas serão preservados, e nenhuma mensagem será apagada no WhatsApp. Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
      {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error instanceof Error ? mutation.error.message : "Não foi possível excluir. Tente novamente."}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel><Button variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { confirmation: "EXCLUIR" } })}>{mutation.isPending ? "Excluindo…" : "Excluir todos"}</Button></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}
