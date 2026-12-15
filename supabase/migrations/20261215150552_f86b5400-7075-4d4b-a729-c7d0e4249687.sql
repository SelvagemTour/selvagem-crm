CREATE POLICY crm_secrets_block_browser ON public.crm_ai_secrets AS RESTRICTIVE FOR ALL TO anon,authenticated USING(false) WITH CHECK(false);
CREATE POLICY crm_evolution_secrets_block_browser ON public.crm_evolution_secrets AS RESTRICTIVE FOR ALL TO anon,authenticated USING(false) WITH CHECK(false);
CREATE POLICY crm_receipts_block_browser ON public.crm_webhook_receipts AS RESTRICTIVE FOR ALL TO anon,authenticated USING(false) WITH CHECK(false);
COMMENT ON FUNCTION public.crm_is_admin() IS 'Intentionally callable by authenticated users: returns only whether the caller is a CRM admin; no arbitrary user ID accepted. SECURITY DEFINER avoids RLS recursion.';
COMMENT ON FUNCTION public.crm_is_member() IS 'Intentionally callable by authenticated users: checks the caller only; SECURITY DEFINER avoids RLS recursion.';
COMMENT ON FUNCTION public.crm_patch_customer(text,jsonb) IS 'Intentionally callable by authenticated CRM members; rejects nonmembers and allows only tags and unread=0. Cannot change messages, summary, roles or credentials.';
ALTER POLICY crm_invites_admin ON public.crm_team_invitations USING((SELECT public.crm_is_admin())) WITH CHECK((SELECT public.crm_is_admin()) AND invited_by=(SELECT auth.uid()));
DO $$ DECLARE definition text; BEGIN SELECT pg_get_functiondef('public.crm_append_message(text,text,jsonb,text)'::regprocedure) INTO definition; definition:=replace(definition,'''aiTags'',''[]''::jsonb','''aiTags'',jsonb_build_array(''novo lead'')'); EXECUTE definition; END $$;
DO $$ DECLARE phone text:='999'||lpad(floor(random()*1000000000000)::bigint::text,12,'0'); c jsonb; customer_id text; receipt text:=gen_random_uuid()::text; ok boolean; BEGIN
  BEGIN
    FOR n IN 1..10 LOOP
      c:=public.crm_append_message(phone,'Verificação temporária',jsonb_build_object('id','msg-'||n,'from',CASE WHEN n%2=0 THEN 'agente' ELSE 'cliente' END,'text','Mensagem '||n,'at',n),receipt||':'||n);
    END LOOP;
    ASSERT jsonb_array_length(c->'buffer')=8,'O buffer deve conter oito mensagens';
    ASSERT c->'buffer'->0->>'id'='msg-3','O buffer deve descartar as mensagens mais antigas';
    ASSERT c->'buffer'->7->>'from'='agente','Mensagens da equipe devem ser espelhadas';
    ASSERT (c->>'unread')::integer=5,'Somente mensagens do cliente incrementam novas mensagens';
    customer_id:=c->>'id';
    ASSERT public.crm_append_message(phone,'Teste',jsonb_build_object('id','msg-10','from','agente','text','Duplicada','at',10),receipt||':10') IS NULL,'Duplicatas devem ser ignoradas';
    UPDATE public.crm_customers SET data=data||jsonb_build_object('tags',jsonb_build_array('vip','novo lead')) WHERE crm_customers.id=customer_id;
    ok:=public.crm_apply_ai_result(customer_id,'msg-10',jsonb_build_object('summary','Passeio combinado para duas pessoas.','aiTags',jsonb_build_array('interesse:Barco')));
    ASSERT ok,'Uma análise atual deve ser aplicada';
    SELECT data INTO c FROM public.crm_customers WHERE crm_customers.id=customer_id;
    ASSERT c->'tags' ? 'vip','Tags manuais devem ser preservadas';
    ASSERT NOT c->'tags' ? 'novo lead','Tags antigas da IA devem ser substituídas';
    ASSERT c->'tags' ? 'interesse:Barco','A nova intenção deve ser aplicada';
    c:=public.crm_append_message(phone,'Teste',jsonb_build_object('id','msg-11','from','cliente','text','Confirmado','at',11),receipt||':11');
    ASSERT c->>'summary'='Passeio combinado para duas pessoas.','Uma nova mensagem não pode apagar o resumo';
    ASSERT NOT public.crm_apply_ai_result(customer_id,'msg-10',jsonb_build_object('summary','Resumo atrasado','aiTags','[]'::jsonb)),'Uma análise atrasada deve ser rejeitada';
    RAISE SQLSTATE 'P9001' USING MESSAGE='Verificações concluídas; revertendo registros temporários';
  EXCEPTION WHEN SQLSTATE 'P9001' THEN NULL;
  END;
END $$;