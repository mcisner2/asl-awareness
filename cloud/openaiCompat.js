// openaiCompat.js
// Adapter for any OpenAI-style chat API. Used for Grok (xAI) and Groq, which
// differ only in base URL, key, and model name. Same contract as gemini.js:
// generate(systemPrompt, messages) -> { reply, quiz }.
//
// Environment variables (Back4App > Server Settings > Environment Variables):
//   LLM_PROVIDER   "grok" | "groq" | "gemini"   (see llm.js)
//   XAI_API_KEY    key for Grok (xAI)
//   GROQ_API_KEY   key for Groq
//   LLM_MODEL      optional: force a model name. Otherwise we ask the provider
//                  which models the key can use and pick a good one.
const PROVIDERS = {
  grok: {
    baseUrl: "https://api.x.ai/v1",
    keyVar: "XAI_API_KEY",
    // fast, cheaper models first
    prefer: [/grok-.*(fast|mini)/, /^grok-\d/],
  },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    keyVar: "GROQ_API_KEY",
    prefer: [/llama.*(70b|versatile)/, /gpt-oss/, /llama/, /qwen/],
  },
};

const NOT_CHAT = /image|vision|imagine|video|embed|whisper|tts|audio|guard|moderation|transcri|speech/i;
const TIMEOUT_MS = 25000; // the Back4App proxy drops requests after ~30s
const chosen = {}; // provider -> model, remembered between requests

function naturalSort(a, b) {
  return b.localeCompare(a, undefined, { numeric: true });
}

async function api(provider, path, init = {}) {
  const cfg = PROVIDERS[provider];
  const key = process.env[cfg.keyVar];
  if (!key) throw new Error(`${cfg.keyVar} is not configured`);
  try {
    return await fetch(`${cfg.baseUrl}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      throw new Error(`${provider} took too long to answer. Please try again in a moment.`, { cause: err });
    }
    throw err;
  }
}

async function pickModel(provider) {
  if (process.env.LLM_MODEL) return process.env.LLM_MODEL;
  if (chosen[provider]) return chosen[provider];
  const res = await api(provider, "/models");
  if (!res.ok) throw new Error(`${provider} model list failed (${res.status})`);
  const ids = ((await res.json()).data || []).map((m) => m.id).filter((id) => !NOT_CHAT.test(id));
  ids.sort(naturalSort);
  const model = PROVIDERS[provider].prefer.map((re) => ids.find((id) => re.test(id))).find(Boolean) || ids[0];
  if (!model) throw new Error(`No usable ${provider} chat model is available for this key`);
  chosen[provider] = model;
  console.log(`${provider}: using model ${model}`);
  return model;
}

const FORMAT_NOTE =
  '\n\nOUTPUT FORMAT: respond with ONLY one JSON object, no markdown: {"reply": string, "quiz": object or null}. ' +
  'When quiz is not null it must follow the Quiz format above exactly.';

async function generate(provider, systemPrompt, messages) {
  const model = await pickModel(provider);
  const started = Date.now();
  const res = await api(provider, "/chat/completions", {
    method: "POST",
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt + FORMAT_NOTE },
        ...messages.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.text })),
      ],
    }),
  });
  console.log(`${provider} ${model}: ${res.ok ? "ok" : res.status} in ${Date.now() - started}ms`);
  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body.error?.message || body.error || "";
    } catch { /* ignore */ }
    if (res.status === 404) delete chosen[provider]; // model gone: re-pick next time
    throw new Error(`${provider} request failed (${res.status}) using ${model}: ${detail}`.slice(0, 300));
  }
  const text = (await res.json()).choices?.[0]?.message?.content;
  if (!text) throw new Error(`${provider} returned no content`);
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${provider} did not return valid JSON`, { cause: err });
  }
}

module.exports = { generate };
