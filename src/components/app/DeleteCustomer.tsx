import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { crmQueryOptions, deleteCrmCustomer } from "@/lib/crm.functions";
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
      client.setQueryData(crmQueryOptions.queryKey, (old: Awaited<ReturnType<typeof crmQueryOptions.queryFn>> | undefined) => old ? { ...old, customers: old.customers.filter(c => c.id !== id), logs: old.logs.filter(l => l.customerId !== id) } : old);
      setOpen(false);
      onDeleted?.();
      toast.success("Cliente e conversa excluídos do CRM.");
      await client.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
    },
  });
  return <AlertDialog open={open} onOpenChange={value => { if (!mutation.isPending) { setOpen(value); mutation.reset(); } }}>
    <AlertDialogTrigger asChild><Button variant="outline" size="sm" aria-label={`${conversation ? "Excluir conversa" : "Excluir cliente"} de ${name}`}><Trash2 className="mr-2 h-4 w-4" />{conversation ? "Excluir conversa" : "Excluir cliente"}</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>Excluir cliente e conversa?</AlertDialogTitle><AlertDialogDescription>Isso removerá {name}, as mensagens, o resumo e os registros associados do CRM. As reservas e o perfil no sistema de reservas não serão apagados, nem as mensagens no WhatsApp. Esta ação não pode ser desfeita. Uma nova mensagem poderá criar o contato novamente.</AlertDialogDescription></AlertDialogHeader>
      {mutation.error && <p role="alert" className="text-sm text-destructive">{mutation.error instanceof Error ? mutation.error.message : "Não foi possível excluir. Tente novamente."}</p>}
      <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel><Button variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { id } })}>{mutation.isPending ? "Excluindo…" : "Excluir cliente e conversa"}</Button></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}