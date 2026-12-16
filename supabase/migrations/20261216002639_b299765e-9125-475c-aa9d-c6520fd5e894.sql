CREATE TABLE public.crm_automation_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), customer_id text NOT NULL REFERENCES public.crm_customers(id) ON DELETE CASCADE, flow_id text NOT NULL REFERENCES public.crm_flows(id) ON DELETE CASCADE,
 flow_snapshot jsonb NOT NULL, step_id text, event_key text NOT NULL, expected_message_id text,
 due_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL DEFAULT 'queued', claim_token uuid, lease_until timestamptz, last_error text, provider_message_id text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(customer_id,flow_id,event_key)
);
GRANT SELECT ON public.crm_automation_jobs TO authenticated;
GRANT ALL ON public.crm_automation_jobs TO service_role;
ALTER TABLE public.crm_automation_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY crm_jobs_members_read ON public.crm_automation_jobs FOR SELECT TO authenticated USING(public.crm_is_member());
CREATE INDEX crm_jobs_due ON public.crm_automation_jobs(status,due_at);
CREATE INDEX crm_jobs_customer ON public.crm_automation_jobs(customer_id);
CREATE INDEX crm_jobs_flow ON public.crm_automation_jobs(flow_id);
CREATE TRIGGER crm_jobs_updated BEFORE UPDATE ON public.crm_automation_jobs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE OR REPLACE FUNCTION public.crm_enqueue_automations() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE f record; previous jsonb; mid text; changed boolean; tag text; kind text; event text; first_step text; wait_minutes numeric;
BEGIN
 previous:=CASE WHEN TG_OP='UPDATE' THEN OLD.data ELSE '{}'::jsonb END;
 mid:=NEW.data->'buffer'->-1->>'id'; changed:=mid IS DISTINCT FROM previous->'buffer'->-1->>'id';
 IF mid IS NULL THEN
 UPDATE public.crm_automation_jobs SET status='cancelled',last_error='Conversa excluída' WHERE customer_id=NEW.id AND status IN ('queued','processing');
 RETURN NEW;
 END IF;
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
CREATE TRIGGER crm_customer_automations AFTER INSERT OR UPDATE OF data ON public.crm_customers FOR EACH ROW EXECUTE FUNCTION public.crm_enqueue_automations();
CREATE OR REPLACE FUNCTION public.crm_claim_automation() RETURNS SETOF public.crm_automation_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 UPDATE public.crm_automation_jobs SET status='uncertain',last_error='Envio interrompido; confira WhatsApp antes de repetir' WHERE status='sending' AND lease_until<now();
 RETURN QUERY UPDATE public.crm_automation_jobs j SET status='processing',claim_token=gen_random_uuid(),lease_until=now()+interval '2 minutes' WHERE j.id=(SELECT q.id FROM public.crm_automation_jobs q WHERE (q.status='queued' AND q.due_at<=now()) OR (q.status='processing' AND q.lease_until<now()) ORDER BY q.due_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING j.*;
END $$;
REVOKE ALL ON FUNCTION public.crm_claim_automation() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.crm_claim_automation() TO service_role;
CREATE OR REPLACE FUNCTION public.crm_finish_automation(_id uuid,_token uuid,_status text,_next_step text,_due_at timestamptz,_log jsonb DEFAULT NULL,_tags jsonb DEFAULT NULL,_error text DEFAULT NULL,_provider_id text DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j public.crm_automation_jobs; c public.crm_customers; manual jsonb;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 IF _status NOT IN ('queued','done','failed','uncertain','cancelled') THEN RAISE EXCEPTION 'Estado inválido'; END IF;
 SELECT * INTO j FROM public.crm_automation_jobs WHERE id=_id AND claim_token=_token AND status IN ('processing','sending') FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF _tags IS NOT NULL THEN
 IF jsonb_typeof(_tags)<>'array' OR jsonb_array_length(_tags)>100 THEN RAISE EXCEPTION 'Tags inválidas'; END IF;
 SELECT * INTO c FROM public.crm_customers WHERE id=j.customer_id FOR UPDATE;
 SELECT coalesce(jsonb_agg(v),'[]') INTO manual FROM jsonb_array_elements(_tags) v WHERE NOT coalesce(c.data->'aiTags','[]'::jsonb) ? (v#>>'{}') OR coalesce(c.data->'manualTags','[]'::jsonb) ? (v#>>'{}');
 UPDATE public.crm_customers SET data=data||jsonb_build_object('tags',_tags,'manualTags',manual) WHERE id=j.customer_id;
 END IF;
 IF _log IS NOT NULL THEN INSERT INTO public.crm_dispatch_logs(id,customer_id,data) VALUES(_log->>'id',j.customer_id,_log) ON CONFLICT DO NOTHING; END IF;
 UPDATE public.crm_automation_jobs SET status=_status,step_id=_next_step,due_at=_due_at,claim_token=NULL,lease_until=NULL,last_error=_error,provider_message_id=coalesce(_provider_id,provider_message_id) WHERE id=_id;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.crm_finish_automation(uuid,uuid,text,text,timestamptz,jsonb,jsonb,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.crm_finish_automation(uuid,uuid,text,text,timestamptz,jsonb,jsonb,text,text) TO service_role;