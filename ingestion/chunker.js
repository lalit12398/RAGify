// ingestion/chunker.js
// Thin wrapper — delegates to the adapter registry.
// Source-specific normalisation and chunking logic lives in ingestion/adapters/.

import { normalizeAll } from "./adapters/index.js";

/**
 * Convert raw source data into flat text chunks ready for embedding.
 *
 * @param {Object} rawData  e.g. { jira: [...], confluence: [...] }
 * @returns {Array}         chunk objects { id, source, ref, text }
 */
export function chunkAll(rawData) {
  return normalizeAll(rawData);
}
