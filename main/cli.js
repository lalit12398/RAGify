#!/usr/bin/env node
import "dotenv/config";

import { loadAll } from "../ingestion/loader.js";
import { chunkAll } from "../ingestion/chunker.js";
import { embedChunks } from "../embeddings/embedder.js";
import { storeChunks } from "../vector/store.js";
import { retrieve } from "../retrieval/retrieve.js";
import { explain } from "../llm/llm.js";

const [, , first, second] = process.argv;

function printUsage() {
  console.log(`
Usage:
  node main/cli.js ingest                   → load, chunk, embed, store
  node main/cli.js "your query" search      → return top_k chunks
  node main/cli.js "your query" explain     → return LLM answer + chunks
  `);
  process.exit(1);
}

// ── Ingest ───────────────────────────────────────────────────────────────────
async function ingest() {
  console.log("\n🔹 Loading data...");
  const data = loadAll();

  console.log("🔹 Chunking...");
  const chunks = chunkAll({ jira: data.jira, confluence: data.confluence });
  console.log(`🔹 Created ${chunks.length} chunks`);

  console.log("🔹 Generating embeddings...");
  const embeddedChunks = await embedChunks(chunks);

  console.log("🔹 Storing in LanceDB...");
  await storeChunks(embeddedChunks);

  console.log("\n✅ Ingestion complete.\n");
}

// ── Search ───────────────────────────────────────────────────────────────────
async function search(query) {
  console.log(`\n🔎 Searching: "${query}"\n`);
  const { chunks: results, lowConfidence } = await retrieve(query, 5);

  if (!results.length) {
    console.log("No relevant results found.");
    return;
  }

  if (lowConfidence) console.log("⚠️  Low confidence — results may not be relevant.\n");

  results.forEach((r, i) => {
    console.log(`${i + 1}. [${r.source} / ${r.ref}] cross: ${r.crossScore?.toFixed(3)}`);
    console.log(`   ${r.text.slice(0, 200).replace(/\n/g, " ")}...\n`);
  });
}

// ── Explain ──────────────────────────────────────────────────────────────────
async function explainQuery(query) {
  console.log(`\n🔎 Retrieving context for: "${query}"\n`);
  const { chunks: results, lowConfidence } = await retrieve(query, 5);

  if (!results.length) {
    console.log("No relevant context found. Cannot generate answer.");
    return;
  }

  if (lowConfidence) console.log("⚠️  Low confidence — results may not be relevant.\n");

  console.log(`🤖 Generating answer from ${results.length} chunks...\n`);
  const answer = await explain(query, results);

  console.log("✅ Answer:\n");
  console.log(answer);

  console.log("\n📌 Sources used:");
  results.forEach((r, i) => {
    console.log(`  ${i + 1}. [${r.source} / ${r.ref}]`);
  });
}

// ── Entry ────────────────────────────────────────────────────────────────────
async function main() {
  if (!first) return printUsage();

  if (first === "ingest") {
    await ingest();
    return;
  }

  const query = first;
  const mode = second || "search";

  if (!query.trim()) return printUsage();

  if (mode === "search") await search(query);
  else if (mode === "explain") await explainQuery(query);
  else printUsage();
}

main().catch((err) => {
  console.error("❌ Error:", err.message);
  process.exit(1);
});
