// llm/providers/generic.js
// Works with any OpenAI-compatible chat completions endpoint:
//   OpenAI, Groq, Together, Mistral, Azure OpenAI, Ollama (/v1), LM Studio, etc.
//
// Required env vars:
//   LLM_BASE_URL  — e.g. https://api.openai.com/v1
//   LLM_API_KEY   — API key (use any non-empty string for keyless local servers)
//   LLM_MODEL     — model name as recognised by the provider
import axios from "axios";

export async function ask(prompt) {
  const baseURL = process.env.LLM_BASE_URL;
  const apiKey  = process.env.LLM_API_KEY  ?? "no-key";
  const model   = process.env.LLM_MODEL    ?? "gpt-4o-mini";

  if (!baseURL) throw new Error("LLM_BASE_URL is required when LLM_PROVIDER=generic");

  const res = await axios.post(
    `${baseURL}/chat/completions`,
    { model, max_tokens: 1024, messages: [{ role: "user", content: prompt }] },
    { headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" } }
  );
  return res.data.choices[0].message.content;
}
