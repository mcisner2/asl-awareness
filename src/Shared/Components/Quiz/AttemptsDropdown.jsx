// AttemptsDropdown.jsx
// "Previous attempts" dropdown for one quiz card. Attempts are fetched only
// when the dropdown is opened, so the dashboard does not make a request per quiz.
import { useState } from "react";
import { listAttempts } from "./quizModel.jsx";
import { attemptSummary, percentOf } from "./attemptStats.js";

export default function AttemptsDropdown({ quizId }) {
  const [attempts, setAttempts] = useState(null); // null = not loaded yet
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async (e) => {
    if (!e.currentTarget.open || attempts !== null || loading) return;
    setLoading(true);
    try {
      setAttempts(await listAttempts(quizId));
    } catch {
      setError("Could not load your attempts.");
    } finally {
      setLoading(false);
    }
  };

  const { count, best } = attemptSummary(attempts || []);

  return (
    <details className="attempts" onToggle={load}>
      <summary>Previous attempts</summary>
      {loading && <p role="status" className="muted">Loading...</p>}
      {error && <p role="alert">{error}</p>}
      {attempts && attempts.length === 0 && <p className="muted">You haven't taken this quiz yet.</p>}
      {attempts && attempts.length > 0 && (
        <>
          <p className="muted">
            {count} {count === 1 ? "attempt" : "attempts"} shown · best {best}%
          </p>
          <ul className="attempt-list">
            {attempts.map((a) => (
              <li key={a.id}>
                <span>{a.createdAt?.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span>
                <strong>
                  {a.score}/{a.total} ({percentOf(a.score, a.total)}%)
                </strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </details>
  );
}
