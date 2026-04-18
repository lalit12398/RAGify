# RAGify

**AI-powered hybrid search over your Jira and Confluence knowledge base.**

RAGify combines semantic vector search with BM25 keyword scoring to surface the most relevant tickets and documentation — no prompt engineering required. Built for teams who want precise, explainable retrieval without black-box magic.

---

## Screenshots

### Home
![RAGify Home](docs/screenshots/home.png)

### Search Results — Dark Mode
![Search Results Dark](docs/screenshots/results-dark.png)

### Search Results — Light Mode
![Search Results Light](docs/screenshots/results-light.png)

---

## Why RAGify

| | RAGify | Plain keyword search | Generic ChatGPT |
|---|---|---|---|
| Understands intent | Yes (semantic) | No | Yes |
| Grounds answers in your data | Yes | Partial | No |
| Source attribution | Yes — chunk-level | No | No |
| Works offline / on-prem | Yes (Ollama mode) | Yes | No |
| Explainable scoring | Yes — hybrid score breakdown | N/A | No |

**Key strengths:**

- **Hybrid retrieval** — fuses semantic similarity (MiniLM embeddings) with BM25-inspired keyword scoring via Reciprocal Rank Fusion (RRF), so exact-match queries and conceptual queries both work well
- **Source filtering** — toggle Jira and Confluence independently; pre-filter by priority or status before the vector search runs
- **Explainable results** — every result shows its source, reference ID, and confidence score; the Sources panel ranks all matched chunks
- **Two LLM backends** — swap between a local Ollama model (zero cost, fully private) and Claude (Anthropic) with a single env var
- **No cloud lock-in** — LanceDB runs embedded; embeddings run locally via `@xenova/transformers`; no data leaves your machine in local mode
- **Instant re-ingestion** — drop updated `data/jira.json` or `data/confluence.json` and run `npm run ingest`; the vector table is rebuilt in seconds

---

## Prerequisites

- **Node.js** 18 or later
- **One of:**
  - [Ollama](https://ollama.com) running locally (free, private) — pull a model, e.g. `ollama pull llama3.2`
  - An [Anthropic API key](https://console.anthropic.com) for Claude

---

## Setup

### 1. Clone and install dependencies

```bash
git clone <repo-url> ragify
cd ragify
npm install
cd frontend && npm install && cd ..
```

### 2. Configure environment

Create a `.env` file in the project root:

```env
# Choose your LLM backend: "local" (Ollama) or "claude" (Anthropic)
LLM_PROVIDER=local

# --- Local / Ollama ---
LOCAL_LLM_URL=http://127.0.0.1:11434
LOCAL_LLM_MODEL=llama3.2

# --- Claude (Anthropic) ---
# LLM_PROVIDER=claude
# ANTHROPIC_API_KEY=sk-ant-...
```

> `.env` is git-ignored — never commit real credentials.

### 3. Add your data

Place your exports in the `data/` directory:

```
data/
  jira.json        # array of Jira issue objects, or { "jira": [...] }
  confluence.json  # array of Confluence page objects, or { "confluence": [...] }
```

### 4. Ingest into the vector store

```bash
npm run ingest
```

This embeds all chunks and writes them to a local LanceDB table. Re-run any time `data/` changes.

### 5. Start the servers

In two separate terminals:

```bash
# Terminal 1 — API backend (port 3000)
npm run server

# Terminal 2 — Frontend dev server (port 5173)
npm run ui
```

Open [http://localhost:5173](http://localhost:5173).

### Production build

```bash
npm run build:ui   # compiles frontend into backend/ui/dist/
npm run server     # Express also serves the built frontend at port 3000
```

---

## Usage

### Web UI

- Type a natural-language query into the search bar and press Enter or click the arrow button
- **Explain mode** (toggle below the search bar) — when off, returns raw matched chunks; when on, sends chunks to the LLM for a synthesised answer
- **Filter Sources** (left panel) — enable/disable Jira and Confluence independently; use Jira Filters to narrow by priority or status before retrieval
- **Sources** (right panel) — shows all matched chunks ranked by confidence score, expandable for full text

### CLI (no server needed)

```bash
# Semantic + keyword search, returns top chunks
node main/cli.js "overtime calculation for split shifts" search

# Search + LLM explanation
node main/cli.js "how are EU rest periods enforced" explain
```

---

## Architecture

```
CLI (main/cli.js)  ──┐
                     ├──▶  retrieval/retrieve.js  ──▶  embeddings/embedder.js
Express API          │                            ──▶  vector/store.js (LanceDB)
(backend/server.js) ─┘                            ──▶  retrieval/keywordScore.js
                               │
                               ▼
                          llm/llm.js  ──▶  llm/providers/claude.js
                                      ──▶  llm/providers/local.js
```

**Retrieval pipeline (hybrid scoring):**

1. Embed query with `all-MiniLM-L6-v2` (384-dim, runs locally)
2. ANN search in LanceDB — top-20 candidates by L2 distance
3. BM25-inspired keyword scoring across the candidate pool
4. `semanticScore = 1 / (1 + L2_distance)`
5. Keyword scores are min-max normalised
6. `hybridScore = 0.7 × semantic + 0.3 × keyword`
7. Filter scores < 0.2, sort descending, return top-5

**Adding a new data source:**

1. Create `ingestion/adapters/mysource.js` — export `SOURCE` string and `toChunks(record)` returning `{ id, source, ref, text }[]`
2. Register in `ingestion/adapters/index.js`
3. Add records under the matching key when calling `chunkAll()`

---

## Roadmap

### In progress

- **Vectorless RAG** — retrieve directly from structured Jira/Confluence APIs at query time with no pre-ingestion step; zero setup, always-fresh data, and ideal for live environments where rebuilding a vector index on every update is impractical

### Planned

- **Incremental ingestion** — update individual records without dropping and rebuilding the full LanceDB table
- **Multi-tenant isolation** — per-team or per-project index partitioning so different teams share one deployment without cross-contaminating results
- **Streaming responses** — stream LLM tokens to the UI as they are generated rather than waiting for the full answer
- **Slack / Teams integration** — query RAGify directly from a chat message without opening the web UI
- **Feedback loop** — thumbs up/down on results feeds a re-ranking signal that improves retrieval over time
- **Generic OpenAI-compatible provider** — point RAGify at any OpenAI-API-compatible endpoint (Groq, Together AI, Mistral, Azure OpenAI, LM Studio)

---

## Project structure

```
ragify/
├── backend/          # Express API server
├── data/             # Raw Jira & Confluence exports (git-ignored)
├── docs/screenshots/ # UI screenshots
├── embeddings/       # Embedding model wrapper
├── frontend/         # React 18 + Vite UI
├── ingestion/        # Loaders, adapters, chunkers
├── llm/              # LLM providers (claude, local)
├── main/             # CLI entry point & ingest runner
├── retrieval/        # Hybrid search, keyword scorer
├── vector/           # LanceDB store wrapper
└── .env              # Local config — never committed
```
