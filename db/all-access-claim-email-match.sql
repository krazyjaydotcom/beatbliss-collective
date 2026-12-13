CREATE OR REPLACE FUNCTION public.claim_all_access_pending(p_token text,p_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_pending public.all_access_pending_claims; v_profile public.profiles;
BEGIN
  IF auth.role()<>'service_role' THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO v_pending FROM public.all_access_pending_claims WHERE token=p_token FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Claim link not found'; END IF;
  IF v_pending.claimed_at IS NOT NULL AND v_pending.claimed_by<>p_user_id THEN RAISE EXCEPTION 'Claim link already used'; END IF;
  SELECT * INTO v_profile FROM public.profiles WHERE id=p_user_id;
  IF NOT FOUND OR v_profile.email IS NULL OR lower(v_profile.email)<>lower(v_pending.email) THEN RAISE EXCEPTION 'Account email does not match this purchase'; END IF;
  IF v_pending.payment_kind='one_time' THEN
    INSERT INTO public.all_access_memberships(user_id,plan_id,payment_kind,status,benefits_eligible,stripe_customer_id,payment_environment,current_period_start,current_period_end,renewal_amount_cents,cancel_at_period_end,last_payment_at,updated_at)
      VALUES(p_user_id,'locked','one_time','active',true,v_pending.stripe_customer_id,v_pending.payment_environment,v_pending.current_period_start,v_pending.current_period_end,9700,true,v_pending.current_period_start,now())
      ON CONFLICT(user_id) DO UPDATE SET plan_id='locked',payment_kind='one_time',status='active',benefits_eligible=public.all_access_memberships.benefits_eligible,
        stripe_customer_id=v_pending.stripe_customer_id,stripe_subscription_id=NULL,payment_environment=v_pending.payment_environment,
        current_period_start=v_pending.current_period_start,current_period_end=v_pending.current_period_end,renewal_amount_cents=9700,
        cancel_at_period_end=true,last_payment_at=v_pending.current_period_start,updated_at=now();
  END IF;
  UPDATE public.all_access_pending_claims SET claimed_by=p_user_id,claimed_at=COALESCE(claimed_at,now()) WHERE token=p_token;
  RETURN to_jsonb(v_pending);
END $$;
REVOKE ALL ON FUNCTION public.claim_all_access_pending(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_all_access_pending(text,uuid) TO service_role;
