// retrieval/mmr.js
// Maximal Marginal Relevance — diversifies a ranked list of chunks by
// penalising candidates that are too similar to already-selected ones.
//
// Formula: MMR(c) = λ · relevance(c) − (1−λ) · max_sim(c, selected)
//
// λ close to 1 → pure relevance ordering (no diversity penalty)
// λ close to 0 → pure diversity (ignores relevance)
// λ = 0.6      → default: relevance-first with meaningful diversity

const DEFAULT_LAMBDA = 0.6;

/** Cosine similarity between two equal-length numeric arrays. */
function cosineSim(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot   += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

/**
 * Select up to k diverse chunks from a list pre-sorted by relevance (desc).
 * Each chunk must have a `vector` field and a `crossScore` field.
 *
 * @param {Array}  candidates - cross-encoder ranked chunks, each with vector + crossScore
 * @param {number} k          - number of results to return
 * @param {number} lambda     - relevance/diversity trade-off (default 0.6)
 * @returns {Array}           - up to k diverse chunks, preserving all fields
 */
export function mmrSelect(candidates, k, lambda = DEFAULT_LAMBDA) {
  if (candidates.length <= k) return candidates;

  const remaining = [...candidates];
  const selected  = [];

  // Always start with the highest-relevance chunk
  selected.push(remaining.shift());

  while (selected.length < k && remaining.length > 0) {
    let bestScore = -Infinity;
    let bestIdx   = 0;

    for (let i = 0; i < remaining.length; i++) {
      const c         = remaining[i];
      const relevance = c.crossScore ?? 0;
      const maxSim    = Math.max(...selected.map((s) => cosineSim(c.vector, s.vector)));
      const score     = lambda * relevance - (1 - lambda) * maxSim;

      if (score > bestScore) {
        bestScore = score;
        bestIdx   = i;
      }
    }

    selected.push(remaining.splice(bestIdx, 1)[0]);
  }

  return selected;
}
