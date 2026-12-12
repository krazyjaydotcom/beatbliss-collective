import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const sql = readFileSync(new URL("../db/all-access-preview.sql", import.meta.url), "utf8");

test("every undeployed All Access table has explicit Data API grants and RLS", () => {
  const tables = [...sql.matchAll(/CREATE TABLE public\.(all_access_[a-z_]+)/g)].map(
    (match) => match[1]!,
  );
  assert.ok(tables.length >= 9);
  for (const table of tables) {
    const start = sql.indexOf(`CREATE TABLE public.${table}`);
    const next = sql.indexOf("CREATE TABLE public.", start + 1);
    const block = sql.slice(start, next === -1 ? undefined : next);
    assert.match(block, new RegExp(`GRANT ALL ON public\\.${table} TO service_role`));
    assert.match(block, new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY`));
    assert.match(block, /CREATE POLICY/);
  }
});

test("member claims and monthly questions are protected by durable uniqueness", () => {
  assert.match(sql, /UNIQUE \(user_id, beat_id\)/);
  assert.match(
    sql,
    /CREATE UNIQUE INDEX all_access_one_question_month_idx[\s\S]*WHERE credit_used/,
  );
  assert.match(sql, /UNIQUE \(user_id,period_key\)/);
});

test("security-definer mutation functions are not publicly executable", () => {
  for (const fn of [
    "submit_all_access_ballot",
    "get_all_access_poll_results",
    "claim_all_access_beat",
    "record_all_access_invoice",
  ]) {
    assert.match(sql, new RegExp(`REVOKE ALL ON FUNCTION public\\.${fn}\\([^)]+\\) FROM PUBLIC`));
  }
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.record_all_access_invoice\([^)]+\) TO service_role/,
  );
  assert.doesNotMatch(
    sql,
    /^GRANT EXECUTE ON FUNCTION public\.record_all_access_invoice\([^)]+\) TO authenticated;$/m,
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
