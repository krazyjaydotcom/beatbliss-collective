CREATE TABLE public.all_access_pending_claims (
  token text PRIMARY KEY CHECK(token~'^[A-Za-z0-9_-]{32,80}$'),
  email text NOT NULL,
  stripe_customer_id text NOT NULL,
  stripe_subscription_id text UNIQUE,
  stripe_session_id text NOT NULL UNIQUE,
  payment_kind text NOT NULL CHECK(payment_kind IN ('card_subscription','one_time')),
  payment_environment text NOT NULL CHECK(payment_environment IN ('sandbox','live')),
  amount_paid_cents integer NOT NULL CHECK(amount_paid_cents=9700),
  current_period_start timestamptz,
  current_period_end timestamptz,
  claimed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX all_access_pending_claims_email_idx ON public.all_access_pending_claims(lower(email));
GRANT ALL ON public.all_access_pending_claims TO service_role;
ALTER TABLE public.all_access_pending_claims ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY "Admins manage All Access voice files" ON storage.objects
  FOR ALL TO authenticated
  USING(bucket_id='all-access-voice' AND (select public.has_role((select auth.uid()),'admin')))
  WITH CHECK(bucket_id='all-access-voice' AND (select public.has_role((select auth.uid()),'admin')));
