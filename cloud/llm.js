// llm.js
// Picks which LLM provider answers. main.js only calls generate() from here.
//   LLM_PROVIDER = "grok" (xAI) | "groq" | "gemini"
// If LLM_PROVIDER is not set, use whichever key exists: Grok, then Groq, then Gemini.
function providerName() {
  const set = (process.env.LLM_PROVIDER || "").toLowerCase();
  if (set) return set;
  if (process.env.XAI_API_KEY) return "grok";
  if (process.env.GROQ_API_KEY) return "groq";
  return "gemini";
}

async function generate(systemPrompt, messages) {
  const provider = providerName();
  if (provider === "gemini") return require("./gemini").generate(systemPrompt, messages);
  if (provider === "grok" || provider === "groq") {
    return require("./openaiCompat").generate(provider, systemPrompt, messages);
  }
  throw new Error(`Unknown LLM_PROVIDER "${provider}" (use grok, groq, or gemini)`);
}

module.exports = { generate, providerName };
