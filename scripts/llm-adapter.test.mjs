// Run: node scripts/llm-adapter.test.mjs   (uses a fake fetch, no network or keys)
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);

const calls = [];
globalThis.fetch = async (url, opt = {}) => {
  calls.push({ url, body: opt.body ? JSON.parse(opt.body) : null, auth: opt.headers?.Authorization });
  if (url.endsWith("/models")) {
    return { ok: true, json: async () => ({ data: [{ id: "grok-4" }, { id: "grok-4-fast" }, { id: "grok-2-image" }, { id: "grok-3-mini" }] }) };
  }
  return { ok: true, json: async () => ({ choices: [{ message: { content: '{"reply":"hi","quiz":null}' } }] }) };
};

process.env.XAI_API_KEY = "test-key";
const llm = require("../cloud/llm.js");
assert.equal(llm.providerName(), "grok"); // picked from the key that exists
const out = await llm.generate("sys", [{ role: "user", text: "make a quiz" }]);
assert.deepEqual(out, { reply: "hi", quiz: null });
assert.equal(calls[0].url, "https://api.x.ai/v1/models");
assert.equal(calls[0].auth, "Bearer test-key");
assert.equal(calls[1].body.model, "grok-4-fast", "prefers a fast model and skips image models");
assert.equal(calls[1].body.response_format.type, "json_object");
assert.equal(calls[1].body.messages[0].role, "system");
assert.match(calls[1].body.messages[0].content, /OUTPUT FORMAT/);

process.env.LLM_PROVIDER = "groq"; // explicit setting wins
assert.equal(llm.providerName(), "groq");
await assert.rejects(llm.generate("s", [{ role: "user", text: "x" }]), /GROQ_API_KEY is not configured/);
process.env.LLM_PROVIDER = "nope";
await assert.rejects(llm.generate("s", [{ role: "user", text: "x" }]), /Unknown LLM_PROVIDER/);
console.log("llm adapter: all tests passed");
