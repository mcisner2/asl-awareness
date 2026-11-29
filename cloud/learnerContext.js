// learnerContext.js
// Turns the app's progress summary into a short note for the LLM so quizzes
// target what the learner struggles with. The browser sends only sign IDs
// ({ weak, notLearned, learned }); everything is filtered to real library IDs,
// so nothing the client sends can inject text into the prompt.
const { SIGN_IDS } = require("./validateQuiz");

const MAX_PER_LIST = 26;

function cleanList(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  for (const id of raw) {
    if (typeof id === "string" && SIGN_IDS.has(id)) seen.add(id);
    if (seen.size >= MAX_PER_LIST) break;
  }
  return [...seen];
}

const letter = (id) => id.replace("sign-", "").toUpperCase();

// Returns "" when there is nothing useful to say.
function learnerNote(raw) {
  if (!raw || typeof raw !== "object") return "";
  const weak = cleanList(raw.weak);
  const notLearned = cleanList(raw.notLearned).filter((id) => !weak.includes(id));
  const learned = cleanList(raw.learned).filter((id) => !weak.includes(id));
  if (!weak.length && !notLearned.length && !learned.length) return "";

  const lines = ["", "## Learner context (from the app, not typed by the user)"];
  if (weak.length) lines.push(`- Signs the learner keeps getting wrong (highest priority): ${weak.map(letter).join(", ")}`);
  if (notLearned.length) lines.push(`- Signs not learned yet: ${notLearned.map(letter).join(", ")}`);
  if (learned.length) lines.push(`- Signs already marked learned: ${learned.map(letter).join(", ")}`);
  lines.push(
    "When the user asks for a quiz on signs or the alphabet without naming specific letters, build it mostly from the",
    "weak signs first, then not-yet-learned signs, and include one or two already-learned signs as confidence builders.",
    "If the user names specific letters or a different topic, follow the user instead. Mention letters, never raw IDs."
  );
  return lines.join("\n");
}

module.exports = { learnerNote, cleanList };
