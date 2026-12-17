CREATE OR REPLACE FUNCTION public.crm_claim_automation() RETURNS SETOF public.crm_automation_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 UPDATE public.crm_automation_jobs SET status='uncertain',last_error='Envio interrompido; confira WhatsApp antes de repetir' WHERE status='sending' AND lease_until<now();
 RETURN QUERY UPDATE public.crm_automation_jobs j SET status='processing',claim_token=gen_random_uuid(),lease_until=now()+interval '2 minutes'
 WHERE j.id=(
  SELECT q.id FROM public.crm_automation_jobs q
  WHERE ((q.status='queued' AND q.due_at<=now()) OR (q.status='processing' AND q.lease_until<now()))
   AND EXISTS(SELECT 1 FROM public.crm_flows f WHERE f.id=q.flow_id AND f.data->>'active'='true' AND f.data->>'execution'='live')
  ORDER BY q.due_at FOR UPDATE SKIP LOCKED LIMIT 1
 ) RETURNING j.*;
END $$;
REVOKE ALL ON FUNCTION public.crm_claim_automation() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.crm_claim_automation() TO service_role;

CREATE OR REPLACE FUNCTION public.crm_begin_automation_send(_id uuid,_token uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j public.crm_automation_jobs; current_message text;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 SELECT * INTO j FROM public.crm_automation_jobs WHERE id=_id AND claim_token=_token AND status='processing' FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF j.expected_message_id IS NOT NULL THEN
  SELECT data->'buffer'->-1->>'id' INTO current_message FROM public.crm_customers WHERE id=j.customer_id;
  IF current_message IS DISTINCT FROM j.expected_message_id THEN
   UPDATE public.crm_automation_jobs SET status='cancelled',last_error='Conversa atualizada antes do envio',claim_token=NULL,lease_until=NULL WHERE id=j.id;
   RETURN false;
  END IF;
 END IF;
 UPDATE public.crm_automation_jobs SET status='sending',lease_until=now()+interval '2 minutes',last_error=NULL WHERE id=j.id;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.crm_begin_automation_send(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.crm_begin_automation_send(uuid,uuid) TO service_role;

DROP FUNCTION public.crm_finish_automation(uuid,uuid,text,text,timestamptz,jsonb,jsonb,text,text);
CREATE FUNCTION public.crm_finish_automation(_id uuid,_token uuid,_status text,_next_step text,_due_at timestamptz,_log jsonb DEFAULT NULL,_tags jsonb DEFAULT NULL,_error text DEFAULT NULL,_provider_id text DEFAULT NULL,_message jsonb DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE j public.crm_automation_jobs; c public.crm_customers; manual jsonb; messages jsonb; stamp numeric;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 IF _status NOT IN ('queued','done','failed','uncertain','cancelled') THEN RAISE EXCEPTION 'Estado inválido'; END IF;
 SELECT * INTO j FROM public.crm_automation_jobs WHERE id=_id AND claim_token=_token AND status IN ('processing','sending') FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF _message IS NOT NULL AND (_message->>'from' IS DISTINCT FROM 'bot' OR coalesce(length(_message->>'id'),0)=0 OR coalesce(length(_message->>'text'),0)=0 OR coalesce(length(_message->>'text'),0)>10000) THEN RAISE EXCEPTION 'Mensagem automática inválida'; END IF;
 IF _tags IS NOT NULL OR _message IS NOT NULL THEN
  SELECT * INTO c FROM public.crm_customers WHERE id=j.customer_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
 END IF;
 IF _tags IS NOT NULL THEN
  IF jsonb_typeof(_tags)<>'array' OR jsonb_array_length(_tags)>100 OR EXISTS(SELECT 1 FROM jsonb_array_elements(_tags) v WHERE jsonb_typeof(v)<>'string' OR length(v#>>'{}')>100) THEN RAISE EXCEPTION 'Tags inválidas'; END IF;
  SELECT coalesce(jsonb_agg(v),'[]') INTO manual FROM jsonb_array_elements(_tags) v WHERE NOT coalesce(c.data->'aiTags','[]'::jsonb) ? (v#>>'{}') OR coalesce(c.data->'manualTags','[]'::jsonb) ? (v#>>'{}');
  UPDATE public.crm_customers SET data=data||jsonb_build_object('tags',_tags,'manualTags',manual),updated_at=now() WHERE id=j.customer_id;
 END IF;
 IF _message IS NOT NULL THEN
  stamp:=coalesce((_message->>'at')::numeric,extract(epoch FROM now())*1000);
  SELECT coalesce(jsonb_agg(m ORDER BY n),'[]') INTO messages FROM (SELECT m,n FROM jsonb_array_elements(coalesce(c.data->'buffer','[]'::jsonb)||jsonb_build_array(_message)) WITH ORDINALITY AS e(m,n) ORDER BY n DESC LIMIT 8) q;
  UPDATE public.crm_customers SET data=data||jsonb_build_object('buffer',messages,'lastInteraction',greatest(stamp,coalesce((c.data->>'lastInteraction')::numeric,0))),updated_at=now() WHERE id=j.customer_id;
 END IF;
 IF _log IS NOT NULL THEN INSERT INTO public.crm_dispatch_logs(id,customer_id,data) VALUES(_log->>'id',j.customer_id,_log) ON CONFLICT DO NOTHING; END IF;
 UPDATE public.crm_automation_jobs SET status=_status,step_id=_next_step,due_at=coalesce(_due_at,now()),claim_token=NULL,lease_until=NULL,last_error=_error,provider_message_id=coalesce(_provider_id,provider_message_id) WHERE id=_id;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.crm_finish_automation(uuid,uuid,text,text,timestamptz,jsonb,jsonb,text,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.crm_finish_automation(uuid,uuid,text,text,timestamptz,jsonb,jsonb,text,text,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.crm_cancel_inactive_automations() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.data->>'active' IS DISTINCT FROM 'true' OR NEW.data->>'execution' IS DISTINCT FROM 'live' OR TG_OP='DELETE' THEN
  UPDATE public.crm_automation_jobs SET status='cancelled',last_error='Automação pausada ou excluída',claim_token=NULL,lease_until=NULL WHERE flow_id=OLD.id AND status IN ('queued','processing');
 END IF;
 RETURN coalesce(NEW,OLD);
END $$;
REVOKE ALL ON FUNCTION public.crm_cancel_inactive_automations() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER crm_flow_automation_cancellation AFTER UPDATE OR DELETE ON public.crm_flows FOR EACH ROW EXECUTE FUNCTION public.crm_cancel_inactive_automations();

CREATE FUNCTION public.crm_delete_all_customers() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE deleted_count integer;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Acesso CRM negado'; END IF;
 DELETE FROM public.crm_customers;
 GET DIAGNOSTICS deleted_count=ROW_COUNT;
 RETURN deleted_count;
END $$;
REVOKE ALL ON FUNCTION public.crm_delete_all_customers() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.crm_delete_all_customers() TO service_role;
COMMENT ON FUNCTION public.crm_delete_all_customers() IS 'Server-only bulk CRM deletion after authenticated membership check. Reservations, reservation profiles, WhatsApp messages and webhook receipts remain untouched.';