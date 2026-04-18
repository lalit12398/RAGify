// retrieval/keywordScore.js
// Lightweight BM25-inspired term overlap score — no extra dependencies

const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "it",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "and",
  "or",
  "but",
  "with",
  "this",
  "that",
  "was",
  "are",
  "be",
  "as",
  "by",
  "from",
  "have",
  "has",
  "had",
  "not",
  "we",
  "i",
]);

/**
 * Tokenize text into lowercase terms, strip stopwords + punctuation.
 */
function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

/**
 * Term frequency map for a token list.
 */
function termFreq(tokens) {
  const tf = {};
  for (const t of tokens) tf[t] = (tf[t] ?? 0) + 1;
  return tf;
}

/**
 * BM25-inspired score between query and document text.
 * Returns a normalized float in [0, 1].
 *
 * @param {string} query
 * @param {string} docText
 */
export function keywordScore(query, docText) {
  const queryTokens = tokenize(query);
  if (!queryTokens.length) return 0;

  const docTokens = tokenize(docText);
  const docTF = termFreq(docTokens);
  const docLen = docTokens.length || 1;

  // BM25 constants
  const k1 = 1.5;
  const b = 0.75;
  const avgDocLen = 100; // rough average chunk length in tokens

  let score = 0;
  for (const term of queryTokens) {
    const tf = docTF[term] ?? 0;
    if (!tf) continue;
    // Simplified BM25 term score (no IDF — single doc scoring)
    const numerator = tf * (k1 + 1);
    const denominator = tf + k1 * (1 - b + b * (docLen / avgDocLen));
    score += numerator / denominator;
  }

  // Normalize by query length so scores are comparable across queries
  return score / queryTokens.length;
}
