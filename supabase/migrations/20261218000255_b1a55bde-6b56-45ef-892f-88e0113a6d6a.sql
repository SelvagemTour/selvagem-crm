CREATE OR REPLACE FUNCTION public.crm_enqueue_automations() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE f record; previous jsonb; mid text; changed boolean; tag text; kind text; event text; first_step text; wait_minutes numeric;
BEGIN
 previous:=CASE WHEN TG_OP='UPDATE' THEN OLD.data ELSE '{}'::jsonb END;
 mid:=NEW.data->'buffer'->-1->>'id'; changed:=mid IS DISTINCT FROM previous->'buffer'->-1->>'id';
 IF mid IS NULL THEN
 UPDATE public.crm_automation_jobs SET status='cancelled',last_error='Conversa excluída' WHERE customer_id=NEW.id AND status IN ('queued','processing');
 RETURN NEW;
 END IF;
 -- An executor's own mirrored message must neither cancel its continuation nor schedule itself again.
 IF changed AND NEW.data->'buffer'->-1->>'from'='bot' THEN RETURN NEW; END IF;
 IF changed THEN UPDATE public.crm_automation_jobs SET status='cancelled',last_error='Conversa atualizada' WHERE customer_id=NEW.id AND status IN ('queued','processing') AND flow_snapshot->'trigger'->>'type'='sem_resposta'; END IF;
 FOR f IN SELECT id,data FROM public.crm_flows WHERE data->>'active'='true' AND data->>'execution'='live' LOOP
 kind:=f.data->'trigger'->>'type'; event:=NULL; wait_minutes:=0;
 IF kind='mensagem_recebida' AND changed AND NEW.data->'buffer'->-1->>'from'='cliente' THEN event:='message:'||mid;
 ELSIF kind='sem_resposta' AND changed THEN event:='idle:'||mid; wait_minutes:=greatest(1,least(525600,coalesce((f.data->'trigger'->>'minutes')::numeric,30)));
 ELSIF kind='pagamento_pendente' AND NEW.data->'tags' ? 'aguardando pagamento' AND NOT coalesce(previous->'tags','[]'::jsonb) ? 'aguardando pagamento' THEN event:='payment:'||mid;
 ELSIF kind='tag_aplicada' THEN tag:=f.data->'trigger'->>'value'; IF tag IS NOT NULL AND NEW.data->'tags' ? tag AND NOT coalesce(previous->'tags','[]'::jsonb) ? tag THEN event:='tag:'||tag||':'||NEW.updated_at::text; END IF;
 END IF;
 IF event IS NOT NULL THEN
 IF f.data ? 'graph' THEN SELECT e->>'target' INTO first_step FROM jsonb_array_elements(f.data->'graph'->'edges') e WHERE e->>'source'='trigger' LIMIT 1; ELSE first_step:=f.data->'steps'->0->>'id'; END IF;
 IF first_step IS NOT NULL THEN INSERT INTO public.crm_automation_jobs(customer_id,flow_id,flow_snapshot,step_id,event_key,expected_message_id,due_at) VALUES(NEW.id,f.id,f.data,first_step,event,CASE WHEN kind='sem_resposta' THEN mid ELSE NULL END,now()+wait_minutes*interval '1 minute') ON CONFLICT DO NOTHING; END IF;
 END IF;
 END LOOP; RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.crm_enqueue_automations() FROM PUBLIC,anon,authenticated;
DO $$ DECLARE fid text:=gen_random_uuid()::text; simid text:=gen_random_uuid()::text; phone text:='999'||lpad(floor(random()*1000000000000)::bigint::text,12,'0'); c jsonb; cid text; BEGIN
 BEGIN
 INSERT INTO public.crm_flows(id,data) VALUES(fid,jsonb_build_object('id',fid,'name','Verificação temporária','active',true,'execution','live','trigger',jsonb_build_object('type','sem_resposta','minutes',30),'steps',jsonb_build_array(jsonb_build_object('id','s','type','mensagem','config',jsonb_build_object('text','Teste')))));
 INSERT INTO public.crm_flows(id,data) VALUES(simid,jsonb_build_object('id',simid,'name','Simulação temporária','active',true,'execution','simulation','trigger',jsonb_build_object('type','sem_resposta','minutes',30),'steps',jsonb_build_array(jsonb_build_object('id','s','type','mensagem','config',jsonb_build_object('text','Teste')))));
 c:=public.crm_append_message(phone,'Verificação',jsonb_build_object('id','incoming','from','cliente','text','Olá','at',1),gen_random_uuid()::text); cid:=c->>'id';
 ASSERT (SELECT count(*) FROM public.crm_automation_jobs WHERE customer_id=cid AND flow_id=fid AND status='queued')=1,'Fluxo real deve criar uma pendência';
 ASSERT NOT EXISTS(SELECT 1 FROM public.crm_automation_jobs WHERE customer_id=cid AND flow_id=simid),'Simulação não pode criar pendências reais';
 UPDATE public.crm_customers SET data=data||jsonb_build_object('buffer',data->'buffer'||jsonb_build_array(jsonb_build_object('id','own-send','from','bot','text','Teste','at',2))) WHERE id=cid;
 ASSERT (SELECT count(*) FROM public.crm_automation_jobs WHERE customer_id=cid AND flow_id=fid)=1,'Mensagem automática não deve reagendar o próprio fluxo';
 ASSERT EXISTS(SELECT 1 FROM public.crm_automation_jobs WHERE customer_id=cid AND flow_id=fid AND status='queued'),'Mensagem automática não deve cancelar a continuação';
 UPDATE public.crm_customers SET data=data||jsonb_build_object('buffer','[]'::jsonb,'summary','') WHERE id=cid;
 ASSERT EXISTS(SELECT 1 FROM public.crm_customers WHERE id=cid),'Excluir conversa deve preservar cliente';
 ASSERT NOT EXISTS(SELECT 1 FROM public.crm_automation_jobs WHERE customer_id=cid AND status IN ('queued','processing')),'Excluir conversa deve cancelar pendências';
 RAISE SQLSTATE 'P0002' USING MESSAGE='rollback test fixtures';
 EXCEPTION WHEN no_data_found THEN NULL;
 END;
END $$;