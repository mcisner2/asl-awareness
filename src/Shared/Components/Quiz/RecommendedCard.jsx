// RecommendedCard.jsx
// "Recommended for you" on the quiz dashboard. Closes the feedback loop: the
// signs you miss in quizzes show up here with a one-click practice quiz.
// Numbers come from Progress/progressStats.js (summarize).
import { Link } from "react-router-dom";
import library from "../Signs/Library/signLibrary.json";
import { useProgressSummary } from "../Progress/useProgressSummary.jsx";
import { AnimatedSign } from "../Signs/Library/AnimatedSign.jsx";
import { signsById } from "./quizEngine.js";

export default function RecommendedCard() {
  const { loading, error, summary: s } = useProgressSummary(library);

  if (loading) return <p role="status" className="muted">Checking what to practice...</p>;
  if (error || !s) return null; // the dashboard still works without recommendations

  // nothing quizzed yet: invite them to start
  if (s.attempts === 0) {
    return (
      <section className="recommend-card" aria-labelledby="rec-heading">
        <h2 id="rec-heading">Recommended for you</h2>
        <p>
          Take a quiz and I'll track which signs you miss, then recommend a practice quiz built
          around them.
        </p>
        <Link to="/quiz/starter" className="btn">Start with the starter quiz</Link>
      </section>
    );
  }

  const needsWork = s.weakest;
  return (
    <section className="recommend-card" aria-labelledby="rec-heading">
      <h2 id="rec-heading">Recommended for you</h2>
      {needsWork.length === 0 ? (
        <>
          <p>
            Nothing is flagged right now. Your quiz accuracy is{" "}
            <strong>{Math.round((s.overallAccuracy ?? 0) * 100)}%</strong>. A practice quiz will
            bring up signs you haven't been asked yet.
          </p>
          <Link to="/quiz/practice" className="btn">Practice new signs</Link>
        </>
      ) : (
        <>
          <p>
            These signs are tripping you up. A practice quiz is built from them first, then signs
            you haven't tried.
          </p>
          <ul className="weak-signs">
            {needsWork.map((w) => (
              <li key={w.id}>
                {signsById[w.id] && <AnimatedSign sign={signsById[w.id]} size={84} showCaption={false} />}
                <span className="weak-label">
                  <strong>{w.label}</strong>
                  <span className="muted">{Math.round(w.accuracy * 100)}% over {w.seen} {w.seen === 1 ? "try" : "tries"}</span>
                </span>
              </li>
            ))}
          </ul>
          {s.claimedButWeak.length > 0 && (
            <p className="muted">
              You marked {s.claimedButWeak.map((w) => w.label).join(", ")} as learned, but quizzes
              say they need another look.
            </p>
          )}
          <Link to="/quiz/practice" className="btn">Practice these signs</Link>
        </>
      )}
    </section>
  );
}
