import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceReveal, maySubmitReveal, revealContactSchema } from "../src/lib/secret-reveal.ts";
test("first six logo activations are silent; only seventh reveals", () => {
  let state = { count: 0, lastAt: 0 };
  for (let i = 1; i <= 7; i++) {
    const next = advanceReveal(state, 1000 + i * 100);
    assert.equal(next.reveal, i === 7);
    state = next.sequence;
  }
  assert.equal(state.count, 0);
});
test("ten seconds idle and dismissal reset the sequence", () => {
  assert.equal(advanceReveal({ count: 6, lastAt: 1000 }, 11000).reveal, false);
  assert.equal(advanceReveal({ count: 0, lastAt: 0 }, 12000).sequence.count, 1);
});
test("closed enrollment and in-flight submissions cannot submit", () => {
  assert.equal(maySubmitReveal(false, false), false);
  assert.equal(maySubmitReveal(false, true), false);
  assert.equal(maySubmitReveal(true, true), false);
  assert.equal(maySubmitReveal(true, false), true);
});
test("contact validation accepts autofill and normalizes email, rejects invalid fields", () => {
  assert.deepEqual(
    revealContactSchema.parse({
      name: " Artist ",
      email: "Artist@example.com ",
      phone: "+1 (555) 123-4567",
    }),
    { name: "Artist", email: "artist@example.com", phone: "+1 (555) 123-4567" },
  );
  for (const field of ["name", "email", "phone"])
    assert.equal(
      revealContactSchema.safeParse({
        name: "Artist",
        email: "artist@example.com",
        phone: "5551234567",
        [field]: "",
      }).success,
      false,
    );
  assert.equal(
    revealContactSchema.safeParse({ name: "Artist", email: "artist@example.com", phone: "123" })
      .success,
    false,
  );
});
