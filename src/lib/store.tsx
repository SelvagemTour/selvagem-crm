import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { crmQueryOptions, patchCustomer, saveCrmFlow, deleteCrmFlow, sendCrmMessage, createConversation } from './crm.functions';
import type { Customer, DispatchLog, EvolutionChannel, EvolutionConfig, Flow, MsgFrom, Tour, TriggerType } from './types';

export type CustomerPatch = Partial<
  Pick<
    Customer,
    | 'name'
    | 'email'
    | 'city'
    | 'interestTourId'
    | 'source'
    | 'ownerName'
    | 'travelDate'
    | 'peopleCount'
    | 'estimatedValue'
    | 'nextFollowUp'
    | 'notes'
    | 'tags'
  >
> & { unread?: 0 };

interface Store {
  tours: Tour[];
  customers: Customer[];
  flows: Flow[];
  logs: DispatchLog[];
  channels: EvolutionChannel[];
  evolution: EvolutionConfig;
  receiveMessage: (phone: string, text: string, name?: string) => Customer;
  createConversation: (phone: string, name: string) => Promise<Customer>;
  sendMessage: (id: string, text: string, from?: MsgFrom) => Promise<void>;
  updateCustomer: (id: string, params: CustomerPatch) => Promise<Customer>;
  setTags: (id: string, tags: string[]) => void;
  markRead: (id: string) => void;
  createPayment: (id: string, method: 'PIX' | 'Link', minutes: number) => void;
  triggerEvent: (id: string, type: TriggerType, value?: string) => number;
  saveFlow: (flow: Flow) => Promise<Flow>;
  deleteFlow: (id: string) => Promise<void>;
  setEvolution: (config: Partial<EvolutionConfig>) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { data } = useSuspenseQuery(crmQueryOptions);
  const queryClient = useQueryClient();
  const patch = useServerFn(patchCustomer);
  const send = useServerFn(sendCrmMessage);
  const create = useServerFn(createConversation);
  const save = useServerFn(saveCrmFlow);
  const remove = useServerFn(deleteCrmFlow);

  const replaceCustomer = useCallback(
    (c: Customer) =>
      queryClient.setQueryData(crmQueryOptions.queryKey, (old: typeof data | undefined) =>
        old
          ? {
              ...old,
              customers: old.customers.some((x) => x.id === c.id)
                ? old.customers.map((x) =>
                    x.id === c.id
                      ? {
                          ...c,
                          purchases: x.purchases,
                          ...(x.totalSales !== undefined ? { totalSales: x.totalSales } : {}),
                          ...(x.reservationCount !== undefined ? { reservationCount: x.reservationCount } : {}),
                          ...(x.channelName ? { channelName: x.channelName } : {}),
                        }
                      : x
                  )
                : [c, ...old.customers],
            }
          : old
      ),
    [queryClient]
  );

  const report = (error: unknown) => toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.');

  const updateCustomer = useCallback(
    async (id: string, params: CustomerPatch) => {
      const c = await patch({ data: { id, ...params } });
      replaceCustomer(c);
      return c;
    },
    [patch, replaceCustomer]
  );

  const update = useCallback(
    (id: string, params: CustomerPatch) => {
      void updateCustomer(id, params).catch(report);
    },
    [updateCustomer]
  );

  const store: Store = useMemo(
    () => ({
      ...data,
      channels: data.channels ?? [],
      receiveMessage: () => {
        throw new Error('Use o Simulador para testes isolados ou o webhook Evolution para mensagens reais.');
      },
      createConversation: async (phone, name) => {
        const c = await create({ data: { phone, name } });
        replaceCustomer(c);
        return c;
      },
      sendMessage: async (id, text) => {
        const c = await send({ data: { id, text } });
        replaceCustomer(c);
      },
      updateCustomer,
      setTags: (id, tags) => update(id, { tags }),
      markRead: (id) => update(id, { unread: 0 }),
      createPayment: () => toast.error('Cobrança real ainda não configurada. Nenhum PIX ou link foi gerado.'),
      triggerEvent: () => {
        toast('Execute testes de mensagens no Simulador. As automações reais ainda estão ativadas.');
        return 0;
      },
      saveFlow: async (flow) => {
        const saved = await save({ data: flow });
        await queryClient.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
        return saved;
      },
      deleteFlow: async (id) => {
        await remove({ data: id });
        await queryClient.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
      },
      setEvolution: () => {
        void queryClient.invalidateQueries({ queryKey: crmQueryOptions.queryKey });
      },
    }),
    [data, create, send, save, remove, update, updateCustomer, replaceCustomer, queryClient]
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider ausente');
  return s;
}

export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'agora' : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`;
};
