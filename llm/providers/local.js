// llm/providers/local.js
// Compatible with Ollama API (http://localhost:11434)
import axios from "axios";

const BASE_URL = process.env.LOCAL_LLM_URL ?? "http://localhost:11434";
const MODEL = process.env.LOCAL_LLM_MODEL ?? "llama3.2";

export async function ask(prompt) {
  const res = await axios.post(`${BASE_URL}/api/generate`, {
    model: MODEL,
    prompt,
    stream: false,
  });
  return res.data.response;
}
