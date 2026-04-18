// llm/llm.js
// Provider selection via LLM_PROVIDER env var.
//
// Built-in presets (set LLM_BASE_URL / LLM_API_KEY / LLM_MODEL automatically):
//   openai  → api.openai.com/v1          (needs OPENAI_API_KEY, OPENAI_MODEL)
//   local   → localhost:11434/v1 (Ollama) (needs LOCAL_LLM_MODEL)
//
// Generic OpenAI-compatible (any other provider):
//   generic → reads LLM_BASE_URL, LLM_API_KEY, LLM_MODEL directly
//             Works with: Groq, Together, Mistral, Azure, LM Studio, …
//
// Anthropic (different API shape):
//   claude  → reads ANTHROPIC_API_KEY

import { ask as claudeAsk } from "./providers/claude.js";
import { ask as genericAsk } from "./providers/generic.js";

const provider = (process.env.LLM_PROVIDER ?? "local").toLowerCase();

// Presets: normalise env vars into the three generic vars before calling ask()
function applyPreset() {
  if (provider === "openai") {
    process.env.LLM_BASE_URL = process.env.LLM_BASE_URL ?? "https://api.openai.com/v1";
    process.env.LLM_API_KEY  = process.env.LLM_API_KEY  ?? process.env.OPENAI_API_KEY;
    process.env.LLM_MODEL    = process.env.LLM_MODEL    ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  }
  if (provider === "local") {
    const base = process.env.LOCAL_LLM_URL ?? "http://localhost:11434";
    process.env.LLM_BASE_URL = process.env.LLM_BASE_URL ?? `${base}/v1`;
    process.env.LLM_API_KEY  = process.env.LLM_API_KEY  ?? "ollama";
    process.env.LLM_MODEL    = process.env.LLM_MODEL    ?? process.env.LOCAL_LLM_MODEL ?? "llama3.2";
  }
}

const VALID = ["openai", "local", "generic", "claude"];
if (!VALID.includes(provider))
  throw new Error(`Unknown LLM_PROVIDER: "${provider}". Valid: ${VALID.join(", ")} (or use "generic" with LLM_BASE_URL/LLM_API_KEY/LLM_MODEL)`);

applyPreset();

const askFn = provider === "claude" ? claudeAsk : genericAsk;
console.log(`[llm] Using provider: ${provider}${process.env.LLM_BASE_URL ? ` (${process.env.LLM_BASE_URL})` : ""}`);

/**
 * Build a RAG prompt from query + retrieved chunks, then call the LLM.
 */
export async function explain(query, chunks) {
  const context = chunks
    .map((c, i) => `[${i + 1}] (${c.source} / ${c.ref})\n${c.text}`)
    .join("\n\n");

  const prompt = `You are a helpful engineering assistant.
Use ONLY the context below to answer the question.
Be concise.
If you don't know the answer, say you don't know.
Don't make assumptions. And if there is no relevant information, say "No relevant information found."

CONTEXT:
${context}

QUESTION: ${query}

ANSWER:`;

  return await askFn(prompt);
}
