// learnerContext.js
// Pure helper: turns the saved progress into the small { weak, notLearned,
// learned } lists (sign IDs only) that the AI quiz builder uses to target gaps.
import { isWeak, masteryOf, accuracy } from "../Progress/progressStats.js";

export function buildLearnerContext(progress, ids) {
  if (!progress) return null;
  const stats = progress.signStats || {};
  const learned = progress.signsLearned || [];
  const weak = ids
    .filter((id) => isWeak(stats[id]))
    .sort((a, b) => accuracy(stats[a]) - accuracy(stats[b]) || a.localeCompare(b))
    .slice(0, 8);
  const notLearned = ids.filter((id) => !learned.includes(id) && masteryOf(stats[id]) !== "mastered");
  const ctx = { weak, notLearned, learned };
  // nothing to tailor to yet (new user)
  return weak.length || learned.length || ids.length - notLearned.length ? ctx : null;
}
