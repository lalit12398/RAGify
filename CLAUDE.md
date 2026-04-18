# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

**Setup — install all dependencies:**
```bash
npm install
cd frontend && npm install
```

**Ingest data into vector store (required before searching):**
```bash
npm run ingest
```
This drops and recreates the LanceDB table every time. Re-run after any change to `data/` or the adapter/chunking logic.

**Start the backend API server (port 3000):**
```bash
npm run server
```

**Start the frontend dev server (port 5173, proxies `/api` to port 3000):**
```bash
npm run ui
```

**Build frontend for production (output to `frontend/dist/`, served by Express as `backend/ui/dist/`):**
```bash
npm run build:ui
```

**CLI search without the server:**
```bash
node main/cli.js "your query" search
node main/cli.js "your query" explain
```

## Environment

Copy `.env` and set before starting the server:
```
LLM_PROVIDER=local          # "local" (Ollama) or "claude" (Anthropic API)
LOCAL_LLM_URL=http://127.0.0.1:11434
LOCAL_LLM_MODEL=llama3.2
ANTHROPIC_API_KEY=sk-...    # only needed when LLM_PROVIDER=claude
```

## Architecture

The project is a RAG (Retrieval-Augmented Generation) tool over Jira and Confluence data. It has three runtimes that share the same core modules:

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

### Retrieval pipeline (`retrieval/retrieve.js`)

Hybrid search combining semantic and keyword signals:
1. Embed the query with `all-MiniLM-L6-v2` (384-dim, via `@xenova/transformers`)
2. ANN search in LanceDB for the top-20 candidates (L2 distance)
3. Score each candidate with a BM25-inspired keyword scorer
4. Semantic score = `1 / (1 + L2_distance)` — not min-max normalised (intentional, preserves absolute quality differences)
5. Keyword scores are min-max normalised across the candidate pool
6. `hybridScore = 0.7 * semantic + 0.3 * keyword`
7. Filter `hybridScore < 0.2`, sort descending, return top-k (capped at 5)

### Ingestion pipeline (`main/cli.js ingest`)

`loadAll → chunkAll → embedChunks → storeChunks`

- `ingestion/loader.js` reads `data/jira.json` and `data/confluence.json` (supports bare arrays or `{jira:[...], confluence:[...]}` wrapper)
- `ingestion/adapters/` holds per-source normalisation; each adapter exports `SOURCE` (string key) and `toChunks(record)` returning `{id, source, ref, text}[]`
- Confluence uses sliding-window chunking (500-char chunks, 50-char overlap); Jira produces 1–2 chunks per ticket
- `storeChunks` drops and recreates the `chunks` table on every ingest — there is no incremental update

### Adding a new data source

1. Create `ingestion/adapters/mysource.js` — export `SOURCE` and `toChunks(record)`
2. Register it in `ingestion/adapters/index.js`
3. Add raw records under the matching key when calling `chunkAll()`

### LLM provider (`llm/llm.js`)

Selected at startup via `LLM_PROVIDER` env var. Both providers implement a single `ask(prompt)` function. The `explain()` function in `llm.js` owns prompt construction — it injects the retrieved chunks as numbered context blocks.

### Frontend (`frontend/src/App.jsx`)

Single-file React 18 component. All state lives in `App`. Two notable UX details:
- Search history is persisted to `localStorage` under `contextops_history` (max 20 entries); filtered suggestions appear in a dropdown on input focus
- The Vite dev server proxies `/api/*` to `http://localhost:3000` — both servers must be running during development
