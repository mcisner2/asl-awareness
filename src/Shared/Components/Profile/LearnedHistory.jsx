// LearnedHistory.jsx
// Compact section for the Profile page: which signs the user has learned and
// which they have not yet. Reads the same saved progress as the Progress page
// (useProgressSummary), and links to the Signs page where signs are marked.
import { Link } from "react-router-dom";
import library from "../Signs/Library/signLibrary.json";
import { useProgressSummary } from "../Progress/useProgressSummary.jsx";

function Group({ title, signs, empty }) {
  return (
    <div>
      <h4>{title} ({signs.length})</h4>
      {signs.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="chip-list">
          {signs.map((s) => (
            <li key={s.id}>{s.label}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function LearnedHistory() {
  const { loading, error, progress } = useProgressSummary(library);

  if (loading) return <p role="status">Loading your learned signs...</p>;
  if (error) return <p role="alert">Could not load your learned signs: {error}</p>;
  if (!progress) return null;

  const learnedIds = new Set(progress.signsLearned);
  const learned = library.filter((s) => learnedIds.has(s.id));
  const notLearned = library.filter((s) => !learnedIds.has(s.id));

  return (
    <section aria-labelledby="learned-heading" className="learned-history">
      <h3 id="learned-heading">Signs you've learned</h3>
      <Group title="Learned" signs={learned} empty="No signs marked as learned yet." />
      <Group title="Not learned yet" signs={notLearned} empty="You've learned every sign. Nice work." />
      <p className="muted">
        Mark signs as learned on the <Link to="/signs">Signs page</Link>.
      </p>
    </section>
  );
}