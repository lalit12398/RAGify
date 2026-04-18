// embeddings/embedder.js
// Generates vector embeddings using all-MiniLM-L6-v2 (runs fully local)

import { pipeline } from "@xenova/transformers";

let _embedder = null;

// Lazy-load the model once, reuse across calls
async function getEmbedder() {
  if (!_embedder) {
    console.log("[embedder] Loading model all-MiniLM-L6-v2 ...");
    _embedder = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
    console.log("[embedder] Model ready.");
  }
  return _embedder;
}

/**
 * Embed a single string → Float32Array (384 dims)
 */
export async function embed(text) {
  const embedder = await getEmbedder();
  const output = await embedder(text, { pooling: "mean", normalize: true });
  return Array.from(output.data); // plain JS array for LanceDB compatibility
}

/**
 * Embed an array of chunks in sequence.
 * Returns chunks with an added `vector` field.
 */
export async function embedChunks(chunks) {
  console.log(`[embedder] Embedding ${chunks.length} chunks...`);
  const results = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const vector = await embed(chunk.text);
    results.push({ ...chunk, vector });
    if ((i + 1) % 10 === 0) {
      console.log(`[embedder] ${i + 1}/${chunks.length} done`);
    }
  }

  console.log(`[embedder] All ${chunks.length} chunks embedded.`);
  return results;
}