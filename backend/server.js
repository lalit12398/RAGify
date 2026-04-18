// server.js
import express from "express";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { retrieve } from "../retrieval/retrieve.js";
import { explain as llmExplain } from "../llm/llm.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json());
const UI_DIST = join(__dirname, "ui/dist");
app.use(express.static(UI_DIST));

// POST /api/search — returns top_k chunks
app.post("/api/search", async (req, res) => {
  try {
    const { query, k = 5, filters = {} } = req.body;
    if (!query) return res.status(400).json({ error: "query is required" });
    const { chunks, lowConfidence } = await retrieve(query, k, filters);
    res.json({ chunks, lowConfidence });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/explain — returns LLM answer + chunks used
app.post("/api/explain", async (req, res) => {
  try {
    const { query, k = 5, filters = {} } = req.body;
    if (!query) return res.status(400).json({ error: "query is required" });
    const { chunks, lowConfidence } = await retrieve(query, k, filters);
    const answer = await llmExplain(query, chunks);
    res.json({ answer, chunks, lowConfidence });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback: serve index.html for any non-API route (client-side routing)
app.get("*", (_req, res) => {
  res.sendFile(join(UI_DIST, "index.html"));
});

const PORT = process.env.PORT ?? 3000;
app.listen(PORT, () => console.log(`[server] Running at http://localhost:${PORT}`));