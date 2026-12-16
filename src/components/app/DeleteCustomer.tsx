import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { crmQueryOptions, deleteCrmCustomer, getCrm } from "@/lib/crm.functions";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

export function DeleteCustomer({ id, name, conversation = false, onDeleted }: { id: string; name: string; conversation?: boolean; onDeleted?: () => void }) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const remove = useServerFn(deleteCrmCustomer);
  const mutation = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await client.cancelQueries({ queryKey: crmQueryOptions.queryKey });
      client.setQueryData(crmQueryOptions.queryKey, (old: Awaited<ReturnType<typeof getCrm>> | undefined) => old ? { ...old, customers: conversation ? old.customers.map(c => c.id === id ? { ...c, buffer: [], summary: "", unread: 0 } : c) : old.customers.filter(c => c.id !== id), logs: conversation ? old.logs : old.logs.filter(l => l.customerId !== id) } : old);
      setOpen(false);
      onDeleted?.();
      toast.success(conversation ? "Conversa excluída. Cliente preservado." : "Cliente e conversa excluídos do CRM.");
      await client.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
    },
  });
  return <AlertDialog open={open} onOpenChange={value => { if (!mutation.isPending) { setOpen(value); mutation.reset(); } }}>
    <AlertDialogTrigger asChild><Button variant="outline" size="sm" aria-label={`${conversation ? "Excluir conversa" : "Excluir cliente"} de ${name}`}><Trash2 className="mr-2 h-4 w-4" />{conversation ? "Excluir conversa" : "Excluir cliente"}</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{conversation ? "Excluir conversa?" : "Excluir cliente e conversa?"}</AlertDialogTitle><AlertDialogDescription>{conversation ? `Isso removerá as últimas mensagens e o resumo de ${name}, mantendo o cliente, suas tags e vendas.` : `Isso removerá ${name}, as mensagens, o resumo e os registros associados do CRM.`} As reservas e o perfil no sistema de reservas não serão apagados, nem as mensagens no WhatsApp. Esta ação não pode ser desfeita. Novas mensagens poderão aparecer novamente no CRM.</AlertDialogDescription></AlertDialogHeader>
      {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error instanceof Error ? mutation.error.message : "Não foi possível excluir. Tente novamente."}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel><Button variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { id, mode: conversation ? "conversation" : "customer" } })}>{mutation.isPending ? "Excluindo…" : conversation ? "Excluir conversa" : "Excluir cliente e conversa"}</Button></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}