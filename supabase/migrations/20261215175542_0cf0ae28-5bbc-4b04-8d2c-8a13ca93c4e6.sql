CREATE OR REPLACE FUNCTION public.crm_delete_customer(_id text, _mode text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Acesso CRM negado'; END IF;
 IF _mode NOT IN ('conversation','customer') OR _mode IS NULL OR length(_id)>100 THEN RAISE EXCEPTION 'Exclusão inválida'; END IF;
 IF _mode='customer' THEN DELETE FROM public.crm_customers WHERE id=_id;
 ELSE UPDATE public.crm_customers SET data=data||jsonb_build_object('buffer','[]'::jsonb,'summary','','unread',0),updated_at=now() WHERE id=_id; END IF;
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.crm_delete_customer(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.crm_delete_customer(text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.crm_reservation_sales(_customer_ids text[]) RETURNS TABLE(customer_id text,purchases jsonb,total_sales numeric,reservation_count bigint) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'Acesso CRM negado'; END IF;
 IF coalesce(array_length(_customer_ids,1),0)>500 THEN RAISE EXCEPTION 'Limite de clientes excedido'; END IF;
 RETURN QUERY
 WITH matched AS (
 SELECT c.id AS cid,r.id AS rid,r.tour_id,r.date,r.amount,row_number() OVER (PARTITION BY c.id ORDER BY r.date DESC,r.id) AS rn
 FROM public.crm_customers c
 JOIN public.profiles p ON public.crm_phone_key(p.phone)=public.crm_phone_key(c.phone) AND length(public.crm_phone_key(p.phone))>=8
 JOIN public.reservations r ON r.customer_id=p.id AND r.status='confirmed'
 WHERE c.id=ANY(_customer_ids)
 )
 SELECT m.cid,coalesce(jsonb_agg(jsonb_build_object('id',m.rid::text,'tourId',coalesce(m.tour_id::text,''),'date',m.date::text,'value',greatest(coalesce(m.amount,0),0),'status',CASE WHEN m.date<CURRENT_DATE THEN 'realizado' ELSE 'agendado' END) ORDER BY m.date,m.rid) FILTER (WHERE m.rn<=1000),'[]'::jsonb),sum(greatest(coalesce(m.amount,0),0)),count(*) FROM matched m GROUP BY m.cid;
END $$;
REVOKE ALL ON FUNCTION public.crm_reservation_sales(text[]) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.crm_reservation_sales(text[]) TO service_role;
COMMENT ON FUNCTION public.crm_delete_customer(text,text) IS 'Server-only deletion; authenticated server handler must verify CRM membership first. Reservation data and receipts stay untouched.';
COMMENT ON FUNCTION public.crm_reservation_sales(text[]) IS 'Server-only exact phone join for confirmed sales. Authenticated server handler verifies CRM membership before calling; returns no unrelated profile fields.';