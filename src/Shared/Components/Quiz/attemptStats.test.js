// Run: node --test src/Shared/Components/Quiz/attemptStats.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { attemptSummary, percentOf } from "./attemptStats.js";

test("percentOf rounds and handles an empty quiz", () => {
  assert.equal(percentOf(7, 10), 70);
  assert.equal(percentOf(2, 3), 67);
  assert.equal(percentOf(0, 0), 0);
});

test("attemptSummary finds the best attempt", () => {
  assert.deepEqual(attemptSummary([]), { count: 0, best: null });
  const s = attemptSummary([
    { score: 5, total: 10 },
    { score: 9, total: 10 },
    { score: 7, total: 10 },
  ]);
  assert.deepEqual(s, { count: 3, best: 90 });
});
