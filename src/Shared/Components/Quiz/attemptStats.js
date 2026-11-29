// attemptStats.js
// Pure helpers (no React, no Parse) for the "Previous attempts" dropdown.

export const percentOf = (score, total) => (total ? Math.round((score / total) * 100) : 0);

// attempts = [{ score, total, createdAt }] newest first.
// Returns { count, best } where best is the highest percentage, or null if none.
export function attemptSummary(attempts) {
  if (!attempts.length) return { count: 0, best: null };
  return {
    count: attempts.length,
    best: Math.max(...attempts.map((a) => percentOf(a.score, a.total))),
  };
}
