// retrieval/crossEncoder.js
// Cross-encoder re-ranker using ms-marco-MiniLM-L-6-v2 (runs fully local)
// Scores each (query, passage) pair directly — much more accurate than
// bi-encoder cosine similarity, but too slow for full-corpus search.
// Intended use: re-rank a small candidate pool (≤20) after initial ANN retrieval.

import { pipeline } from "@xenova/transformers";

let _reranker = null;

async function getReranker() {
  if (!_reranker) {
    console.log("[crossEncoder] Loading model Xenova/ms-marco-MiniLM-L-6-v2 ...");
    _reranker = await pipeline(
      "text-classification",
      "Xenova/ms-marco-MiniLM-L-6-v2"
    );
    console.log("[crossEncoder] Model ready.");
  }
  return _reranker;
}

/**
 * Re-rank an array of chunks against a query using a cross-encoder.
 *
 * @param {string}   query
 * @param {Array}    chunks   — each must have a `text` field
 * @returns {Array}           — same chunks, each with a `crossScore` field added,
 *                              sorted descending by crossScore
 */
export async function rerank(query, chunks) {
  if (!chunks.length) return chunks;

  const reranker = await getReranker();

  const scored = await Promise.all(
    chunks.map(async (chunk) => {
      const result = await reranker(query, { text_pair: chunk.text });
      // Transformers.js may name labels "true"/"false" or "LABEL_1"/"LABEL_0"
      // depending on the model config. The positive/relevant class is always
      // the one whose label matches a "true/yes/1" pattern OR is the entry
      // with the *lower* index in the original id2label map (index 1 for binary
      // models where 0=not-relevant, 1=relevant).
      // Safest approach: find the entry with the highest index label, since
      // relevance models always put the positive class last in id2label.
      const positiveEntry =
        result.find((r) => /^(true|yes|1|label_1)$/i.test(r.label)) ??
        result.reduce((best, r) => {
          const idx = (r.label.match(/\d+$/) ?? [0])[0];
          return Number(idx) > Number((best.label.match(/\d+$/) ?? [0])[0]) ? r : best;
        });
      const score = positiveEntry.score;
      return { ...chunk, crossScore: score };
    })
  );

  return scored.sort((a, b) => b.crossScore - a.crossScore);
}
