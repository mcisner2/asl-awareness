// Run: node --test src/Shared/Components/Quiz/learnerContext.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { buildLearnerContext } from "./learnerContext.js";

const ids = ["sign-a", "sign-b", "sign-c", "sign-d"];
const stat = (seen, correct, streak = 0) => ({ seen, correct, streak, lastSeen: null });

test("a brand-new user gets no context (nothing to tailor to)", () => {
  assert.equal(buildLearnerContext({ signStats: {}, signsLearned: [] }, ids), null);
  assert.equal(buildLearnerContext(null, ids), null);
});

test("weak signs are those under 70% accuracy, worst first", () => {
  const ctx = buildLearnerContext(
    { signStats: { "sign-a": stat(4, 1), "sign-b": stat(4, 2), "sign-c": stat(4, 4, 4) }, signsLearned: [] },
    ids
  );
  assert.deepEqual(ctx.weak, ["sign-a", "sign-b"]);
});

test("not-learned excludes signs marked learned and signs mastered in quizzes", () => {
  const ctx = buildLearnerContext(
    { signStats: { "sign-c": stat(5, 5, 5) }, signsLearned: ["sign-a"] },
    ids
  );
  assert.deepEqual(ctx.learned, ["sign-a"]);
  assert.deepEqual(ctx.notLearned, ["sign-b", "sign-d"]);
});
