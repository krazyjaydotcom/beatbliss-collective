CREATE INDEX all_access_pending_claims_claimed_by_idx ON public.all_access_pending_claims(claimed_by);

CREATE OR REPLACE FUNCTION public.fulfill_all_access_one_time(
  p_user_id uuid,p_session_id text,p_customer_id text,p_amount_cents integer,p_environment text,p_paid_at timestamptz,p_period_end timestamptz
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_inserted uuid; v_existing public.all_access_memberships; v_end timestamptz;
BEGIN
  IF auth.role()<>'service_role' OR p_amount_cents<>9700 OR p_environment NOT IN('sandbox','live')
    OR p_session_id NOT LIKE 'cs\_%' ESCAPE '\' OR p_period_end<=p_paid_at THEN RAISE EXCEPTION 'Invalid All Access payment'; END IF;
  INSERT INTO public.all_access_payments(user_id,stripe_payment_id,payment_kind,amount_paid_cents,payment_environment,paid_at)
    VALUES(p_user_id,p_session_id,'one_time',p_amount_cents,p_environment,p_paid_at)
    ON CONFLICT(stripe_payment_id) DO NOTHING RETURNING id INTO v_inserted;
  IF v_inserted IS NULL THEN RETURN false; END IF;
  SELECT * INTO v_existing FROM public.all_access_memberships WHERE user_id=p_user_id FOR UPDATE;
  v_end:=CASE WHEN v_existing.user_id IS NOT NULL AND v_existing.current_period_end>p_paid_at
    THEN v_existing.current_period_end+interval '1 year' ELSE p_period_end END;
  INSERT INTO public.all_access_memberships(user_id,plan_id,payment_kind,status,benefits_eligible,stripe_customer_id,payment_environment,current_period_start,current_period_end,renewal_amount_cents,cancel_at_period_end,last_payment_at,updated_at)
    VALUES(p_user_id,'locked','one_time','active',true,p_customer_id,p_environment,p_paid_at,v_end,9700,true,p_paid_at,now())
    ON CONFLICT(user_id) DO UPDATE SET plan_id='locked',payment_kind='one_time',status='active',benefits_eligible=public.all_access_memberships.benefits_eligible,
      stripe_customer_id=p_customer_id,stripe_subscription_id=NULL,payment_environment=p_environment,current_period_start=p_paid_at,
      current_period_end=v_end,renewal_amount_cents=9700,cancel_at_period_end=true,last_payment_at=p_paid_at,updated_at=now()
    WHERE public.all_access_memberships.last_payment_at IS NULL OR public.all_access_memberships.last_payment_at<=p_paid_at;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.fulfill_all_access_one_time(uuid,text,text,integer,text,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_all_access_one_time(uuid,text,text,integer,text,timestamptz,timestamptz) TO service_role;
