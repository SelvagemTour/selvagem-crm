CREATE OR REPLACE FUNCTION public.crm_patch_customer(_id text,_patch jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.crm_customers; manual jsonb; automatic jsonb; result jsonb; BEGIN
IF NOT public.crm_is_member() THEN RAISE EXCEPTION 'Acesso CRM negado'; END IF;
IF jsonb_typeof(_patch) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Campos inválidos'; END IF;
IF EXISTS(SELECT 1 FROM jsonb_object_keys(_patch) k WHERE k NOT IN ('tags','unread')) THEN RAISE EXCEPTION 'Campos inválidos'; END IF;
IF _patch ? 'unread' AND _patch->'unread' IS DISTINCT FROM '0'::jsonb THEN RAISE EXCEPTION 'Contador inválido'; END IF;
IF _patch ? 'tags' THEN
 IF jsonb_typeof(_patch->'tags') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Tags inválidas'; END IF;
 IF jsonb_array_length(_patch->'tags')>100 OR EXISTS(SELECT 1 FROM jsonb_array_elements(_patch->'tags') t WHERE jsonb_typeof(t) IS DISTINCT FROM 'string' OR length(t#>>'{}')>100) THEN RAISE EXCEPTION 'Tags inválidas'; END IF;
END IF;
SELECT * INTO c FROM public.crm_customers WHERE id=_id FOR UPDATE; IF NOT FOUND THEN RETURN NULL; END IF;
result:=c.data||_patch;
IF _patch ? 'tags' THEN
 SELECT coalesce(jsonb_agg(value ORDER BY n),'[]') INTO manual FROM jsonb_array_elements(_patch->'tags') WITH ORDINALITY e(value,n) WHERE NOT coalesce(c.data->'aiTags','[]'::jsonb) ? (value#>>'{}') OR coalesce(c.data->'manualTags','[]'::jsonb) ? (value#>>'{}');
 SELECT coalesce(jsonb_agg(value),'[]') INTO automatic FROM jsonb_array_elements(coalesce(c.data->'aiTags','[]'::jsonb)) e(value) WHERE _patch->'tags' ? (value#>>'{}') AND NOT manual ? (value#>>'{}');
 result:=result||jsonb_build_object('manualTags',manual,'aiTags',automatic);
END IF;
UPDATE public.crm_customers SET data=result,updated_at=now() WHERE id=_id; RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.crm_apply_ai_result(_id text,_expected_message_id text,_patch jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.crm_customers; manual jsonb; automatic jsonb; merged jsonb; BEGIN
IF jsonb_typeof(_patch) IS DISTINCT FROM 'object' OR jsonb_typeof(_patch->'summary') IS DISTINCT FROM 'string' OR length(_patch->>'summary')>5000 OR jsonb_typeof(_patch->'aiTags') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Análise inválida'; END IF;
IF jsonb_array_length(_patch->'aiTags')>100 OR EXISTS(SELECT 1 FROM jsonb_array_elements(_patch->'aiTags') t WHERE jsonb_typeof(t) IS DISTINCT FROM 'string' OR length(t#>>'{}')>100) THEN RAISE EXCEPTION 'Tags inválidas'; END IF;
IF _patch ? 'interestTourId' AND (jsonb_typeof(_patch->'interestTourId') IS DISTINCT FROM 'string' OR length(_patch->>'interestTourId')>100) THEN RAISE EXCEPTION 'Passeio inválido'; END IF;
SELECT * INTO c FROM public.crm_customers WHERE id=_id FOR UPDATE;
IF NOT FOUND OR c.data->'buffer'->-1->>'id' IS DISTINCT FROM _expected_message_id THEN RETURN false; END IF;
IF c.data ? 'manualTags' THEN manual:=c.data->'manualTags'; ELSE SELECT coalesce(jsonb_agg(value),'[]') INTO manual FROM jsonb_array_elements(c.data->'tags') e(value) WHERE NOT coalesce(c.data->'aiTags','[]'::jsonb) ? (value#>>'{}'); END IF;
SELECT coalesce(jsonb_agg(value),'[]') INTO automatic FROM (SELECT DISTINCT value FROM jsonb_array_elements(_patch->'aiTags') e(value) WHERE NOT manual ? (value#>>'{}') ORDER BY value LIMIT greatest(0,100-jsonb_array_length(manual))) q;
merged:=manual||automatic;
UPDATE public.crm_customers SET data=data||jsonb_build_object('summary',_patch->'summary','manualTags',manual,'aiTags',automatic,'tags',merged)||CASE WHEN _patch ? 'interestTourId' THEN jsonb_build_object('interestTourId',_patch->'interestTourId') ELSE '{}'::jsonb END,updated_at=now() WHERE id=_id;
RETURN true; END $$;
DO $$ DECLARE phone text:='999'||lpad(floor(random()*1000000000000)::bigint::text,12,'0'); c jsonb; customer_id text; manual jsonb; member_id uuid; BEGIN
 BEGIN
 SELECT user_id INTO member_id FROM public.crm_team_members WHERE role='admin' AND status='ativo' LIMIT 1;
 ASSERT member_id IS NOT NULL,'Administrador existente necessário para verificar permissões';
 PERFORM set_config('request.jwt.claim.sub',member_id::text,true);
 c:=public.crm_append_message(phone,'Verificação de tags',jsonb_build_object('id','tag-check','from','cliente','text','Teste','at',1),gen_random_uuid()::text); customer_id:=c->>'id';
 BEGIN PERFORM public.crm_patch_customer(customer_id,'{"tags":[42]}'::jsonb); RAISE SQLSTATE 'P9002' USING MESSAGE='Tags numéricas deveriam ser rejeitadas'; EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM='Tags inválidas'; END;
 BEGIN PERFORM public.crm_patch_customer(customer_id,'{"unread":null}'::jsonb); RAISE SQLSTATE 'P9002' USING MESSAGE='Contador nulo deveria ser rejeitado'; EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM='Contador inválido'; END;
 c:=public.crm_patch_customer(customer_id,'{"tags":["vip"]}'::jsonb);
 ASSERT c->'manualTags' ? 'vip','Tag manual deve registrar sua origem';
 PERFORM public.crm_apply_ai_result(customer_id,'tag-check','{"summary":"Primeira análise","aiTags":["vip","novo lead"]}'::jsonb);
 SELECT data INTO c FROM public.crm_customers WHERE id=customer_id;
 ASSERT NOT c->'aiTags' ? 'vip','IA não pode se apropriar de uma tag manual';
 PERFORM public.crm_apply_ai_result(customer_id,'tag-check','{"summary":"Segunda análise","aiTags":["novo lead"]}'::jsonb);
 SELECT data INTO c FROM public.crm_customers WHERE id=customer_id;
 ASSERT c->'tags' ? 'vip','Uma segunda análise deve preservar a tag manual';
 SELECT jsonb_agg('manual-'||n) INTO manual FROM generate_series(1,100) n;
 c:=public.crm_patch_customer(customer_id,jsonb_build_object('tags',manual));
 PERFORM public.crm_apply_ai_result(customer_id,'tag-check','{"summary":"Cem tags manuais","aiTags":["novo lead"]}'::jsonb);
 SELECT data INTO c FROM public.crm_customers WHERE id=customer_id;
 ASSERT jsonb_array_length(c->'tags')=100 AND c->'manualTags'=manual,'Não ultrapassar cem tags nem perder tags manuais';
 RAISE SQLSTATE 'P9001' USING MESSAGE='Testes concluídos; revertendo registros temporários';
 EXCEPTION WHEN SQLSTATE 'P9001' THEN NULL; END;
END $$;