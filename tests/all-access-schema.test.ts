import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const sql = [
  "../db/all-access-production.sql",
  "../db/all-access-pending-claims.sql",
  "../db/all-access-renewal-recovery.sql",
  "../db/all-access-preserve-eligibility.sql",
]
  .map((path) => readFileSync(new URL(path, import.meta.url), "utf8"))
  .join("\n");

test("every All Access table has explicit service grants and RLS", () => {
  const tables = [...sql.matchAll(/CREATE TABLE public\.(all_access_[a-z_]+)/g)].map(
    (match) => match[1]!,
  );
  assert.ok(tables.length >= 13);
  for (const table of tables) {
    const start = sql.indexOf(`CREATE TABLE public.${table}`);
    const next = sql.indexOf("CREATE TABLE public.", start + 1);
    const block = sql.slice(start, next === -1 ? undefined : next);
    assert.match(block, new RegExp(`GRANT ALL ON public\\.${table} TO service_role`));
    assert.match(block, new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY`));
  }
});

test("activation defaults off and cannot be enabled by an anonymous caller", () => {
  assert.match(sql, /enabled boolean NOT NULL DEFAULT false/);
  assert.match(sql, /INSERT INTO public\.all_access_settings\(id,enabled\) VALUES\(true,false\)/);
  assert.match(
    sql,
    /IF NOT public\.has_role\(auth\.uid\(\),'admin'\) THEN RAISE EXCEPTION 'Forbidden'/,
  );
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.admin_set_all_access_enabled\(boolean\) FROM PUBLIC,anon/,
  );
});

test("locked billing validates $97 and removes merchant installments", () => {
  assert.match(sql, /renewal_amount_cents integer NOT NULL DEFAULT 9700/);
  assert.match(sql, /p_amount_cents<>9700/);
  assert.doesNotMatch(sql, /installments_3|installments_6|installments_paid|subscriptionSchedules/);
});

test("early manual renewal extends the existing paid term by a year", () => {
  assert.match(sql, /v_existing\.current_period_end\+interval '1 year'/);
  assert.match(sql, /ELSE p_period_end END/);
});

test("renewals preserve an admin benefit suspension", () => {
  assert.match(sql, /benefits_eligible=public\.all_access_memberships\.benefits_eligible/);
});

test("member claims, questions, ballots, payments and account links have durable uniqueness", () => {
  assert.match(sql, /UNIQUE\(user_id,beat_id\)/);
  assert.match(
    sql,
    /CREATE UNIQUE INDEX all_access_one_question_month_idx[\s\S]*WHERE credit_used/,
  );
  assert.match(sql, /UNIQUE\(user_id,period_key\)/);
  assert.match(sql, /stripe_payment_id text NOT NULL UNIQUE/);
  assert.match(sql, /stripe_session_id text NOT NULL UNIQUE/);
});

test("security-definer mutation functions are not publicly executable", () => {
  for (const fn of [
    "submit_all_access_ballot",
    "get_all_access_poll_results",
    "claim_all_access_beat",
    "record_all_access_invoice",
    "fulfill_all_access_one_time",
    "claim_all_access_pending",
  ]) {
    assert.match(sql, new RegExp(`REVOKE ALL ON FUNCTION public\\.${fn}\\([^)]+\\) FROM PUBLIC`));
  }
  assert.doesNotMatch(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.fulfill_all_access_one_time\([^)]+\) TO authenticated/,
  );
  assert.doesNotMatch(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.claim_all_access_pending\([^)]+\) TO authenticated/,
  );
});

test("application tables do not add forbidden auth.users foreign keys", () => {
  assert.doesNotMatch(sql, /REFERENCES auth\.users/);
  assert.match(sql, /REFERENCES public\.profiles\(id\)/);
});

test("expired members retain owned license reads but only All Access-issued rows", () => {
  assert.match(sql, /CREATE POLICY "Members read their All Access licenses"/);
  assert.match(sql, /auth\.uid\(\)\)=user_id AND stripe_session_id LIKE 'all_access_%'/);
});

test("public video display omits phone and direct public table policy is removed", () => {
  assert.match(sql, /DROP POLICY IF EXISTS "Anyone can view global video"/);
  const view = sql.slice(sql.indexOf("CREATE OR REPLACE VIEW public.global_video_public"));
  assert.match(view, /SELECT id,video_url,contact_instagram,contact_email,updated_at/);
  assert.doesNotMatch(view, /contact_phone/);
});

test("voice replies use an admin-only private storage policy", () => {
  assert.match(sql, /CREATE POLICY "Admins manage All Access voice files" ON storage\.objects/);
  assert.match(sql, /bucket_id='all-access-voice'/);
  assert.match(sql, /public\.has_role\(\(select auth\.uid\(\)\),'admin'\)/);
});
