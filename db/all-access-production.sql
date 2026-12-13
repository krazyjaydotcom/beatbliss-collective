-- KRAZYJAY ALL ACCESS — isolated additive production schema.
-- New-customer activation is stored OFF. Existing individual beat sales are unchanged.

CREATE TABLE public.all_access_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  enabled boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.all_access_settings(id,enabled) VALUES(true,false);
GRANT SELECT ON public.all_access_settings TO authenticated;
GRANT ALL ON public.all_access_settings TO service_role;
ALTER TABLE public.all_access_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read All Access activation" ON public.all_access_settings
  FOR SELECT TO authenticated USING (public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_memberships (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id text NOT NULL DEFAULT 'locked' CHECK (plan_id IN ('standard','locked')),
  payment_kind text NOT NULL DEFAULT 'card_subscription' CHECK (payment_kind IN ('card_subscription','one_time')),
  status text NOT NULL DEFAULT 'none' CHECK (status IN ('none','active','delinquent','expired')),
  benefits_eligible boolean NOT NULL DEFAULT true,
  stripe_customer_id text,
  stripe_subscription_id text UNIQUE,
  payment_environment text NOT NULL DEFAULT 'sandbox' CHECK (payment_environment IN ('sandbox','live')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  renewal_amount_cents integer NOT NULL DEFAULT 9700 CHECK (renewal_amount_cents IN (9700,50000)),
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  last_payment_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.all_access_memberships TO authenticated;
GRANT ALL ON public.all_access_memberships TO service_role;
ALTER TABLE public.all_access_memberships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members and admins read All Access membership" ON public.all_access_memberships
  FOR SELECT TO authenticated
  USING ((select auth.uid())=user_id OR public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_beat_exclusions (
  beat_id uuid PRIMARY KEY REFERENCES public.beats(id) ON DELETE CASCADE,
  reason text CHECK (reason IS NULL OR length(reason)<=500),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.all_access_beat_exclusions TO authenticated;
GRANT ALL ON public.all_access_beat_exclusions TO service_role;
ALTER TABLE public.all_access_beat_exclusions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read All Access beat exclusions" ON public.all_access_beat_exclusions
  FOR SELECT TO authenticated USING (public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  beat_id uuid NOT NULL REFERENCES public.beats(id) ON DELETE RESTRICT,
  purchase_license_id uuid UNIQUE REFERENCES public.purchase_licenses(id) ON DELETE SET NULL,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id,beat_id)
);
CREATE INDEX all_access_claims_beat_idx ON public.all_access_claims(beat_id);
GRANT SELECT ON public.all_access_claims TO authenticated;
GRANT ALL ON public.all_access_claims TO service_role;
ALTER TABLE public.all_access_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members and admins read All Access claims" ON public.all_access_claims
  FOR SELECT TO authenticated
  USING ((select auth.uid())=user_id OR public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_key text NOT NULL CHECK (period_key~'^[0-9]{4}-[0-9]{2}$'),
  category text NOT NULL CHECK (category IN ('Release strategy','Creative direction','Marketing','Career guidance','Studio & production')),
  body text NOT NULL CHECK (length(body) BETWEEN 12 AND 2000),
  music_link text CHECK (music_link IS NULL OR (music_link~'^https?://' AND length(music_link)<=2048)),
  credit_used boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX all_access_one_question_month_idx ON public.all_access_questions(user_id,period_key) WHERE credit_used;
GRANT SELECT,INSERT ON public.all_access_questions TO authenticated;
GRANT ALL ON public.all_access_questions TO service_role;
ALTER TABLE public.all_access_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members and admins read private questions" ON public.all_access_questions
  FOR SELECT TO authenticated
  USING ((select auth.uid())=user_id OR public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.all_access_questions(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('written','voice')),
  body text NOT NULL DEFAULT '' CHECK (length(body)<=4000),
  voice_path text,
  duration_seconds integer CHECK (duration_seconds IS NULL OR duration_seconds BETWEEN 1 AND 90),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind='written' AND length(body)>0 AND voice_path IS NULL) OR (kind='voice' AND voice_path IS NOT NULL))
);
GRANT SELECT ON public.all_access_replies TO authenticated;
GRANT ALL ON public.all_access_replies TO service_role;
ALTER TABLE public.all_access_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Question owners and admins read replies" ON public.all_access_replies
  FOR SELECT TO authenticated
  USING (EXISTS(SELECT 1 FROM public.all_access_questions q WHERE q.id=question_id AND ((select auth.uid())=q.user_id OR public.has_role((select auth.uid()),'admin'))));

CREATE TABLE public.all_access_polls (
  period_key text PRIMARY KEY CHECK (period_key~'^[0-9]{4}-[0-9]{2}$'),
  phase text NOT NULL DEFAULT 'automatic' CHECK (phase IN ('automatic','open','closed','results')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.all_access_polls TO authenticated;
GRANT ALL ON public.all_access_polls TO service_role;
ALTER TABLE public.all_access_polls ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read poll controls" ON public.all_access_polls
  FOR SELECT TO authenticated USING (public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_ballots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_key text NOT NULL CHECK (period_key~'^[0-9]{4}-[0-9]{2}$'),
  styles text[] NOT NULL,
  suggestion text NOT NULL DEFAULT '' CHECK (length(suggestion)<=280),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id,period_key),
  CHECK(cardinality(styles) BETWEEN 1 AND 3)
);
GRANT SELECT ON public.all_access_ballots TO authenticated;
GRANT ALL ON public.all_access_ballots TO service_role;
ALTER TABLE public.all_access_ballots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own ballot and admins read ballots" ON public.all_access_ballots
  FOR SELECT TO authenticated
  USING ((select auth.uid())=user_id OR public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.all_access_notifications TO authenticated;
GRANT ALL ON public.all_access_notifications TO service_role;
ALTER TABLE public.all_access_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members and admins read All Access alerts" ON public.all_access_notifications
  FOR SELECT TO authenticated
  USING ((select auth.uid())=user_id OR public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  stripe_payment_id text NOT NULL UNIQUE,
  stripe_subscription_id text,
  payment_kind text NOT NULL CHECK (payment_kind IN ('card_subscription','one_time')),
  amount_paid_cents integer NOT NULL CHECK(amount_paid_cents>=0),
  payment_environment text NOT NULL CHECK(payment_environment IN ('sandbox','live')),
  paid_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX all_access_payments_user_idx ON public.all_access_payments(user_id,paid_at DESC);
GRANT SELECT ON public.all_access_payments TO authenticated;
GRANT ALL ON public.all_access_payments TO service_role;
ALTER TABLE public.all_access_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members and admins read All Access payments" ON public.all_access_payments
  FOR SELECT TO authenticated
  USING ((select auth.uid())=user_id OR public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_requested_releases (
  beat_id uuid PRIMARY KEY REFERENCES public.beats(id) ON DELETE CASCADE,
  period_key text NOT NULL CHECK(period_key~'^[0-9]{4}-[0-9]{2}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.all_access_requested_releases TO authenticated;
GRANT ALL ON public.all_access_requested_releases TO service_role;
ALTER TABLE public.all_access_requested_releases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read requested release badges" ON public.all_access_requested_releases
  FOR SELECT TO authenticated USING(public.has_role((select auth.uid()),'admin'));

CREATE TABLE public.all_access_webhook_events (
  environment text NOT NULL CHECK(environment IN ('sandbox','live')),
  event_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(environment,event_id)
);
GRANT ALL ON public.all_access_webhook_events TO service_role;
ALTER TABLE public.all_access_webhook_events ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.purchase_licenses ADD COLUMN IF NOT EXISTS user_id uuid;
CREATE INDEX IF NOT EXISTS purchase_licenses_user_id_idx ON public.purchase_licenses(user_id);
CREATE POLICY "Members read their All Access licenses" ON public.purchase_licenses
  FOR SELECT TO authenticated
  USING ((select auth.uid())=user_id AND stripe_session_id LIKE 'all_access_%');

CREATE OR REPLACE FUNCTION public.all_access_is_enabled()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT COALESCE((SELECT enabled FROM public.all_access_settings WHERE id=true),false)
$$;
REVOKE ALL ON FUNCTION public.all_access_is_enabled() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.all_access_is_enabled() TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.admin_set_all_access_enabled(p_enabled boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  UPDATE public.all_access_settings SET enabled=p_enabled,updated_by=auth.uid(),updated_at=now() WHERE id=true;
  RETURN p_enabled;
END $$;
REVOKE ALL ON FUNCTION public.admin_set_all_access_enabled(boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_set_all_access_enabled(boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.has_all_access_benefits(p_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(SELECT 1 FROM public.all_access_memberships
    WHERE user_id=p_user_id AND status='active' AND benefits_eligible
      AND current_period_end IS NOT NULL AND current_period_end>now())
$$;
REVOKE ALL ON FUNCTION public.has_all_access_benefits(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_all_access_benefits(uuid) TO authenticated,service_role;

CREATE POLICY "Eligible members ask one current-month question" ON public.all_access_questions
  FOR INSERT TO authenticated WITH CHECK(
    (select auth.uid())=user_id AND public.has_all_access_benefits((select auth.uid()))
    AND period_key=to_char((now() AT TIME ZONE 'America/New_York'),'YYYY-MM') AND credit_used=true
  );

CREATE OR REPLACE FUNCTION public.submit_all_access_ballot(p_styles text[],p_suggestion text DEFAULT '')
RETURNS public.all_access_ballots LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_user uuid:=auth.uid(); v_period text:=to_char((now() AT TIME ZONE 'America/New_York'),'YYYY-MM');
  v_day integer:=extract(day FROM (now() AT TIME ZONE 'America/New_York')); v_phase text:='automatic'; v_ballot public.all_access_ballots;
BEGIN
  IF v_user IS NULL OR NOT public.has_all_access_benefits(v_user) THEN RAISE EXCEPTION 'Active All Access membership required'; END IF;
  IF p_styles IS NULL OR cardinality(p_styles) NOT BETWEEN 1 AND 3 OR (SELECT count(DISTINCT s) FROM unnest(p_styles) s)<>cardinality(p_styles) THEN RAISE EXCEPTION 'Choose one to three distinct styles'; END IF;
  IF EXISTS(SELECT 1 FROM unnest(p_styles) s WHERE s NOT IN ('SWAC/Marching Band','Southern Soul','R&B','Memphis Trap')) THEN RAISE EXCEPTION 'Invalid style'; END IF;
  IF length(p_suggestion)>280 THEN RAISE EXCEPTION 'Suggestion too long'; END IF;
  SELECT phase INTO v_phase FROM public.all_access_polls WHERE period_key=v_period; v_phase:=coalesce(v_phase,'automatic');
  IF v_phase IN ('closed','results') OR (v_phase='automatic' AND v_day>=25) THEN RAISE EXCEPTION 'Voting is closed'; END IF;
  INSERT INTO public.all_access_ballots(user_id,period_key,styles,suggestion) VALUES(v_user,v_period,p_styles,trim(p_suggestion)) RETURNING * INTO v_ballot;
  RETURN v_ballot;
END $$;
REVOKE ALL ON FUNCTION public.submit_all_access_ballot(text[],text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_all_access_ballot(text[],text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_all_access_poll_results(p_period text)
RETURNS TABLE(style text,votes bigint) LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_phase text:='automatic'; v_day integer:=extract(day FROM (now() AT TIME ZONE 'America/New_York'));
BEGIN
  IF auth.uid() IS NULL OR p_period!~'^[0-9]{4}-[0-9]{2}$' THEN RAISE EXCEPTION 'Invalid poll request'; END IF;
  SELECT phase INTO v_phase FROM public.all_access_polls WHERE period_key=p_period; v_phase:=coalesce(v_phase,'automatic');
  IF v_phase<>'results' AND NOT(v_phase='automatic' AND v_day>=26 AND p_period=to_char((now() AT TIME ZONE 'America/New_York'),'YYYY-MM')) THEN RAISE EXCEPTION 'Results are not published'; END IF;
  RETURN QUERY SELECT s,count(b.id) FROM unnest(ARRAY['SWAC/Marching Band','Southern Soul','R&B','Memphis Trap']::text[]) s
    LEFT JOIN public.all_access_ballots b ON b.period_key=p_period AND b.styles @> ARRAY[s] GROUP BY s ORDER BY s;
END $$;
REVOKE ALL ON FUNCTION public.get_all_access_poll_results(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_all_access_poll_results(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.fulfill_all_access_one_time(
  p_user_id uuid,p_session_id text,p_customer_id text,p_amount_cents integer,p_environment text,p_paid_at timestamptz,p_period_end timestamptz
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_inserted uuid;
BEGIN
  IF auth.role()<>'service_role' OR p_amount_cents<>9700 OR p_environment NOT IN('sandbox','live')
    OR p_session_id NOT LIKE 'cs\_%' ESCAPE '\' OR p_period_end<=p_paid_at THEN RAISE EXCEPTION 'Invalid All Access payment'; END IF;
  INSERT INTO public.all_access_payments(user_id,stripe_payment_id,payment_kind,amount_paid_cents,payment_environment,paid_at)
    VALUES(p_user_id,p_session_id,'one_time',p_amount_cents,p_environment,p_paid_at)
    ON CONFLICT(stripe_payment_id) DO NOTHING RETURNING id INTO v_inserted;
  IF v_inserted IS NULL THEN RETURN false; END IF;
  INSERT INTO public.all_access_memberships(user_id,plan_id,payment_kind,status,benefits_eligible,stripe_customer_id,payment_environment,current_period_start,current_period_end,renewal_amount_cents,cancel_at_period_end,last_payment_at,updated_at)
    VALUES(p_user_id,'locked','one_time','active',true,p_customer_id,p_environment,p_paid_at,p_period_end,9700,true,p_paid_at,now())
    ON CONFLICT(user_id) DO UPDATE SET plan_id='locked',payment_kind='one_time',status='active',benefits_eligible=true,
      stripe_customer_id=p_customer_id,stripe_subscription_id=NULL,payment_environment=p_environment,current_period_start=p_paid_at,
      current_period_end=p_period_end,renewal_amount_cents=9700,cancel_at_period_end=true,last_payment_at=p_paid_at,updated_at=now()
    WHERE public.all_access_memberships.last_payment_at IS NULL OR public.all_access_memberships.last_payment_at<=p_paid_at;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.fulfill_all_access_one_time(uuid,text,text,integer,text,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fulfill_all_access_one_time(uuid,text,text,integer,text,timestamptz,timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.record_all_access_invoice(
  p_user_id uuid,p_invoice_id text,p_subscription_id text,p_amount_paid_cents integer,p_environment text,p_paid_at timestamptz
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_inserted uuid;
BEGIN
  IF auth.role()<>'service_role' OR p_amount_paid_cents NOT IN(9700,50000) OR p_environment NOT IN('sandbox','live') THEN RAISE EXCEPTION 'Forbidden or invalid invoice'; END IF;
  INSERT INTO public.all_access_payments(user_id,stripe_payment_id,stripe_subscription_id,payment_kind,amount_paid_cents,payment_environment,paid_at)
    VALUES(p_user_id,p_invoice_id,p_subscription_id,'card_subscription',p_amount_paid_cents,p_environment,p_paid_at)
    ON CONFLICT(stripe_payment_id) DO NOTHING RETURNING id INTO v_inserted;
  RETURN v_inserted IS NOT NULL;
END $$;
REVOKE ALL ON FUNCTION public.record_all_access_invoice(uuid,text,text,integer,text,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_all_access_invoice(uuid,text,text,integer,text,timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_all_access_beat(p_beat_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_user uuid:=auth.uid(); v_membership public.all_access_memberships; v_beat public.beats;
  v_profile public.profiles; v_claim public.all_access_claims; v_license public.purchase_licenses; v_session text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT * INTO v_membership FROM public.all_access_memberships WHERE user_id=v_user FOR UPDATE;
  IF NOT FOUND OR v_membership.status<>'active' OR NOT v_membership.benefits_eligible OR v_membership.current_period_end IS NULL OR v_membership.current_period_end<=now() THEN RAISE EXCEPTION 'Active eligible membership required'; END IF;
  SELECT * INTO v_beat FROM public.beats WHERE id=p_beat_id AND is_active AND landing_visibility='public';
  IF NOT FOUND OR EXISTS(SELECT 1 FROM public.all_access_beat_exclusions WHERE beat_id=p_beat_id) THEN RAISE EXCEPTION 'Beat is not eligible'; END IF;
  SELECT * INTO v_profile FROM public.profiles WHERE id=v_user;
  IF NOT FOUND OR v_profile.email IS NULL THEN RAISE EXCEPTION 'Member email is required'; END IF;
  INSERT INTO public.all_access_claims(user_id,beat_id) VALUES(v_user,p_beat_id) ON CONFLICT(user_id,beat_id) DO NOTHING RETURNING * INTO v_claim;
  IF NOT FOUND THEN
    SELECT * INTO v_claim FROM public.all_access_claims WHERE user_id=v_user AND beat_id=p_beat_id;
    SELECT * INTO v_license FROM public.purchase_licenses WHERE id=v_claim.purchase_license_id;
    RETURN to_jsonb(v_license);
  END IF;
  v_session:='all_access_'||v_claim.id;
  PERFORM public.record_beat_checkout_item(jsonb_build_object(
    'agreement_code','MBC-AA-'||upper(substr(replace(v_claim.id::text,'-',''),1,16)),
    'email',lower(v_profile.email),'buyer_name',coalesce(v_profile.display_name,v_profile.full_name),
    'beat_id',v_beat.id,'beat_title',v_beat.title,'license_tier','unlimited','license_label','Unlimited License (WAV + MP3)',
    'rights_text','Unlimited, worldwide, non-exclusive rights to record, release, distribute, perform, stream, and monetize music created with this beat. Licensee retains 100% of master recording royalties.',
    'amount_cents',0,'stripe_session_id',v_session,'payment_environment',v_membership.payment_environment),'{}'::jsonb);
  SELECT * INTO STRICT v_license FROM public.purchase_licenses WHERE stripe_session_id=v_session AND beat_id=p_beat_id;
  UPDATE public.purchase_licenses SET user_id=v_user WHERE id=v_license.id;
  UPDATE public.all_access_claims SET purchase_license_id=v_license.id WHERE id=v_claim.id;
  RETURN to_jsonb(v_license);
END $$;
REVOKE ALL ON FUNCTION public.claim_all_access_beat(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_all_access_beat(uuid) TO authenticated;

-- Scoped security fix: public pages can read display fields without contact_phone.
DROP POLICY IF EXISTS "Anyone can view global video" ON public.global_video;
CREATE OR REPLACE VIEW public.global_video_public AS
  SELECT id,video_url,contact_instagram,contact_email,updated_at FROM public.global_video WHERE id=1;
GRANT SELECT ON public.global_video_public TO anon,authenticated,service_role;
