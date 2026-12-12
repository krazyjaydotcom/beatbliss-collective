import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ALL_ACCESS_PLANS,
  anniversaryIso,
  easternMonthKey,
  getAccessPlan,
  hasAllAccessBenefits,
  installmentPhaseCounts,
  isSafeMusicLink,
  monthlyQuestionAvailable,
  pollSchedule,
  stemUpgradeCents,
  validateBallot,
} from "../src/lib/all-access.ts";

test("All Access prices and first-year totals match the approved membership offers", () => {
  assert.deepEqual(
    ALL_ACCESS_PLANS.map((plan) => [
      plan.id,
      plan.amountCents,
      plan.totalCents,
      plan.installments,
      plan.renewalCents,
    ]),
    [
      ["locked", 15000, 15000, 1, 15000],
      ["installments_3", 6000, 18000, 3, 15000],
      ["installments_6", 3500, 21000, 6, 15000],
      ["standard", 50000, 50000, 1, 50000],
    ],
  );
  assert.equal(getAccessPlan("installments_3").interval, "month");
  assert.equal(getAccessPlan("standard").interval, "year");
});

test("installment schedules stop paid months and reach annual renewal on the anniversary", () => {
  assert.deepEqual(installmentPhaseCounts("installments_3"), {
    paidMonthlyPhases: 3,
    noChargeMonthlyPhases: 9,
  });
  assert.deepEqual(installmentPhaseCounts("installments_6"), {
    paidMonthlyPhases: 6,
    noChargeMonthlyPhases: 6,
  });
  assert.equal(installmentPhaseCounts("locked"), null);
  assert.equal(installmentPhaseCounts("standard"), null);
});

test("STEM upgrades are exactly half the eligible trackout price", () => {
  assert.equal(stemUpgradeCents(15000), 7500);
  assert.equal(stemUpgradeCents(14999), 7500);
});

test("only active and eligible members receive new benefits", () => {
  assert.equal(hasAllAccessBenefits("active", true), true);
  assert.equal(hasAllAccessBenefits("active", false), false);
  assert.equal(hasAllAccessBenefits("delinquent", true), false);
  assert.equal(hasAllAccessBenefits("expired", true), false);
  assert.equal(hasAllAccessBenefits("none", true), false);
});

test("monthly question credit follows Eastern calendar months and never rolls over", () => {
  const december = new Date("2026-12-15T17:00:00.000Z");
  const january = new Date("2027-01-01T05:30:00.000Z");
  assert.equal(easternMonthKey(december), "2026-12");
  assert.equal(easternMonthKey(january), "2027-01");
  assert.equal(monthlyQuestionAvailable(["2026-11"], december), true);
  assert.equal(monthlyQuestionAvailable(["2026-12"], december), false);
  assert.equal(monthlyQuestionAvailable(["2026-12"], january), true);
});

test("voting closes on the 25th Eastern and results begin on the 26th", () => {
  assert.equal(pollSchedule(new Date("2026-12-24T17:00:00.000Z")).phase, "open");
  assert.equal(pollSchedule(new Date("2026-12-25T05:00:00.000Z")).phase, "closed");
  assert.equal(pollSchedule(new Date("2026-12-26T05:00:00.000Z")).phase, "results");
  assert.equal(pollSchedule(new Date("2026-12-15T17:00:00.000Z")).releaseMonth, "January 2027");
});

test("ballots require one to three distinct supported styles", () => {
  assert.equal(validateBallot(["R&B"]), null);
  assert.equal(validateBallot(["R&B", "Memphis Trap", "Southern Soul"]), null);
  assert.equal(validateBallot([]), "Choose between one and three styles.");
  assert.equal(validateBallot(["R&B", "R&B"]), "Each style can be selected only once.");
  assert.equal(
    validateBallot(["R&B", "Memphis Trap", "Southern Soul", "SWAC/Marching Band"]),
    "Choose between one and three styles.",
  );
  assert.equal(validateBallot(["Unknown"]), "Choose a style from the ballot.");
});

test("annual renewal preserves the anniversary including leap-day starts", () => {
  assert.equal(anniversaryIso("2026-12-12T21:00:00.000Z"), "2027-12-12T21:00:00.000Z");
  assert.equal(anniversaryIso("2024-02-29T12:00:00.000Z"), "2025-02-28T12:00:00.000Z");
});

test("optional music links allow only complete HTTP(S) URLs", () => {
  assert.equal(isSafeMusicLink(""), true);
  assert.equal(isSafeMusicLink("https://soundcloud.com/example/track"), true);
  assert.equal(isSafeMusicLink("javascript:alert(1)"), false);
  assert.equal(isSafeMusicLink("soundcloud.com/example"), false);
});
