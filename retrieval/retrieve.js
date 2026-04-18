// retrieval/retrieve.js
// Hybrid retrieval: semantic (LanceDB) + keyword (BM25) via RRF + cross-encoder re-rank

import { embed } from "../embeddings/embedder.js";
import { queryTopK } from "../vector/store.js";
import { keywordScore } from "./keywordScore.js";
import { rerank } from "./crossEncoder.js";
import { mmrSelect } from "./mmr.js";

// Standard RRF constant — dampens rank differences; 60 is the empirical sweet spot
const RRF_K = 60;

// Cross-encoder confidence below this → flag results as low-confidence.
// The ms-marco cross-encoder is domain-shifted on Jira/Confluence, so absolute
// scores are suppressed. Tune this against your own data: log crossScores for
// known-relevant queries and set the threshold below your lowest good result.
const CONFIDENCE_THRESHOLD = 0.1;

// Jira ticket ID: one or more uppercase letters, a dash, then digits (e.g. PROJ-123)
const TICKET_RE = /\b[A-Z]+-\d+\b/;

// Terms that signal a structured/attribute lookup rather than a conceptual question
const KEYWORD_TERMS_RE =
  /\b(open|closed|resolved|in progress|to.?do|done|high|medium|low|critical|bug|blocker|story|task|epic|priority|status|assigned|reporter|fixversion|sprint)\b/i;

/**
 * Pick semantic/keyword weights based on query characteristics.
 *
 * - Ticket ID present  → heavy keyword (exact match matters most)
 * - Status/field terms → balanced
 * - Conceptual query   → heavy semantic (default)
 */
function getWeights(query) {
  if (TICKET_RE.test(query))        return { semantic: 0.3, keyword: 0.7 };
  if (KEYWORD_TERMS_RE.test(query)) return { semantic: 0.5, keyword: 0.5 };
  return                                   { semantic: 0.7, keyword: 0.3 };
}

/**
 * Hybrid retrieval pipeline:
 *  1. Embed query → semantic ANN search (top-20 candidates)
 *  2. Score each candidate with BM25 keyword scorer
 *  3. Rank each list independently → weighted RRF fusion
 *  4. Cross-encoder re-rank the fused candidates
 *  5. Return top_k
 *
 * @param {string} query
 * @param {number} k      max results (capped at 5)
 * @returns {Array}       ranked chunks with semanticScore, keywordScore, rrfScore, crossScore
 */
/**
 * Build a LanceDB SQL WHERE clause from a filters object.
 * Supported keys: source (string[]), status (string[]), priority (string[]), project (string)
 */
function buildWhere(filters = {}) {
  const esc = (v) => String(v).replace(/'/g, "''");
  const inList = (col, vals) =>
    `${col} IN (${vals.map((v) => `'${esc(v)}'`).join(", ")})`;

  const parts = [];
  if (filters.source?.length) parts.push(inList("source", filters.source));

  // status / priority / project only exist on Jira chunks.
  // Wrap with a source guard so Confluence chunks always pass through —
  // otherwise Confluence rows (status="") would be excluded by the filter.
  const jiraMeta = [];
  if (filters.status?.length)   jiraMeta.push(inList("status",   filters.status));
  if (filters.priority?.length) jiraMeta.push(inList("priority", filters.priority));
  if (filters.project)          jiraMeta.push(`project = '${esc(filters.project)}'`);

  if (jiraMeta.length) {
    parts.push(`((source = 'jira' AND ${jiraMeta.join(" AND ")}) OR source != 'jira')`);
  }

  return parts.length ? parts.join(" AND ") : null;
}

export async function retrieve(query, k = 5, filters = {}) {
  if (!query || typeof query !== "string")
    throw new Error("Query must be a non-empty string");

  const safeK = Math.min(k, 5);
  const { semantic: W_SEM, keyword: W_KW } = getWeights(query);
  const where = buildWhere(filters);

  console.log(
    `[retrieve] Query: "${query}" | top_k: ${safeK} | weights: semantic=${W_SEM} keyword=${W_KW}${where ? ` | filter: ${where}` : ""}`
  );

  // Step 1: wider ANN candidate pool (pre-filtered if where clause provided)
  const queryVector = await embed(query);
  const candidates = await queryTopK(queryVector, 20, where);

  if (!candidates.length) return [];

  // Step 2: per-candidate scores (not normalised — only ranks matter for RRF)
  const semScores = candidates.map((c) => 1 / (1 + c.score)); // L2 → similarity
  const kwScores  = candidates.map((c) => keywordScore(query, c.text));

  // Step 3: build rank arrays (1-based, rank 1 = best)
  const semRank = buildRanks(semScores);
  const kwRank  = buildRanks(kwScores);

  // Step 4: weighted RRF fusion — scale-invariant, no normalisation needed
  const scored = candidates.map((chunk, i) => ({
    ...chunk,
    semanticScore: semScores[i],
    keywordScore:  kwScores[i],
    rrfScore:
      W_SEM / (RRF_K + semRank[i]) +
      W_KW  / (RRF_K + kwRank[i]),
  }));

  // Sort by RRF score so cross-encoder receives candidates in rough relevance order
  scored.sort((a, b) => b.rrfScore - a.rrfScore);

  // Step 5: cross-encoder re-rank on small chunk text (precise signal)
  const reranked = await rerank(query, scored);

  // Step 6: MMR — pick top-k that are both relevant and mutually dissimilar
  const diverse = mmrSelect(reranked, safeK);

  // Step 7: swap text ← parentText; strip vector (not needed by consumers)
  const chunks = diverse.map(({ vector, ...c }) => ({
    ...c,
    text: c.parentText ?? c.text,
  }));

  // Flag low confidence when the cross-encoder gave a real score but it's weak.
  // Skip the flag when crossScore is 0 (model not calibrated for this domain)
  // to avoid false negatives on every query.
  const topCross = reranked[0]?.crossScore ?? 0;
  const lowConfidence = topCross > 0 && topCross < CONFIDENCE_THRESHOLD;

  console.log(
    `[retrieve] ${candidates.length} candidates → cross-encoder → MMR → top ${chunks.length}${lowConfidence ? " [LOW CONFIDENCE]" : ""}.`
  );
  return { chunks, lowConfidence };
}

/**
 * Convert an array of scores into 1-based rank positions.
 * Rank 1 = highest score. Ties share the same rank.
 */
function buildRanks(scores) {
  const indexed = scores.map((score, i) => ({ score, i }));
  indexed.sort((a, b) => b.score - a.score);

  const ranks = new Array(scores.length);
  indexed.forEach(({ i }, position) => {
    ranks[i] = position + 1;
  });
  return ranks;
}
