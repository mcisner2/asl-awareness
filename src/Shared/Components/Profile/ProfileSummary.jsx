import { Link } from "react-router-dom";
import library from "../Signs/Library/signLibrary.json";
import { useProgressSummary } from "../Progress/useProgressSummary.jsx";
import { recentQuizzes } from "../Progress/progressStats.js";

// ProfileSummary.jsx
// A short "Your learning" block for the profile page: signs learned, streak,
// accuracy, and the last few quiz scores. The full breakdown lives on /progress.
// Only the logged-in user can read their own progress (owner-only ACL).

const percent = (x) => (x === null ? "no data yet" : `${Math.round(x * 100)}%`);

export default function ProfileSummary() {
  const { loading, error, summary: s, progress } = useProgressSummary(library);

  if (loading) return <p role="status">Loading your progress...</p>;
  if (error) return <p role="alert">Could not load your progress: {error}</p>;
  if (!s || !progress) return null;

  // turn the saved sign ids ("sign-a") back into letters for display
  const learnedIds = new Set(progress.signsLearned);
  const learnedLabels = library.filter((sign) => learnedIds.has(sign.id)).map((sign) => sign.label);
  const recent = recentQuizzes(progress.quizHistory, 5);

  return (
    <section aria-labelledby="learning-heading">
      <h3 id="learning-heading">Your learning</h3>
      <p>
        Signs learned: <strong>{s.learnedCount}</strong> of {s.totalSigns}
        {learnedLabels.length > 0 && <> ({learnedLabels.join(", ")})</>}
      </p>
      <p>
        Study streak: <strong>{s.streak}</strong> {s.streak === 1 ? "day" : "days"}
        {" | "}
        Quiz accuracy: <strong>{percent(s.overallAccuracy)}</strong>
      </p>

      <h4>Recent quiz scores</h4>
      {recent.length === 0 ? (
        <p>No quizzes yet. Your scores will show up here.</p>
      ) : (
        <ul>
          {recent.map((q) => (
            <li key={q.date}>
              {q.title}: {q.score} / {q.total} ({q.percent}%) on{" "}
              {new Date(q.date).toLocaleDateString()}
            </li>
          ))}
        </ul>
      )}
      <p>
        <Link to="/progress">See your full progress</Link>
      </p>
    </section>
  );
}