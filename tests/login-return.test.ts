import assert from "node:assert/strict";
import { test } from "node:test";
import { safeLoginReturn } from "../src/lib/login-return.ts";

test("existing-member login returns to My Access and preserves local catalog context", () => {
  assert.equal(safeLoginReturn("/members"), "/members");
  assert.equal(safeLoginReturn("/?q=swac%20dreams&view=saved"), "/?q=swac%20dreams&view=saved");
});
test("login refuses external, protocol-relative, encoded and malformed return targets", () => {
  for (const value of [
    "https://example.com",
    "//example.com",
    "/\\example.com",
    "/%2fexample.com",
    "/%5cexample.com",
    "/%00",
    "/%zz",
    null,
  ]) {
    assert.equal(safeLoginReturn(value), undefined);
  }
});
