// ingestion/adapters/index.js
// Adapter registry — maps source keys to their adapter modules.
//
// To add a new source:
//   1. Create ingestion/adapters/mysource.js  (export SOURCE + toChunks)
//   2. Import it here and add one line to ADAPTERS
//   3. Pass raw records under that key to normalizeAll()

import * as jiraAdapter       from "./jira.js";
import * as confluenceAdapter from "./confluence.js";

const ADAPTERS = {
  [jiraAdapter.SOURCE]:       jiraAdapter,
  [confluenceAdapter.SOURCE]: confluenceAdapter,
};

/**
 * Normalise and chunk all raw records from every registered source.
 *
 * @param {Object} rawData  e.g. { jira: [...], confluence: [...] }
 * @returns {Array}         flat array of chunk objects { id, source, ref, text }
 */
export function normalizeAll(rawData) {
  const chunks = [];

  for (const [sourceKey, records] of Object.entries(rawData)) {
    const adapter = ADAPTERS[sourceKey];

    if (!adapter) {
      console.warn(`[adapters] No adapter registered for source "${sourceKey}" — skipping.`);
      continue;
    }

    if (!Array.isArray(records) || records.length === 0) continue;

    for (const record of records) {
      try {
        chunks.push(...adapter.toChunks(record));
      } catch (err) {
        console.warn(`[adapters] ${sourceKey} record failed: ${err.message}`);
      }
    }

    console.log(
      `[adapters] ${sourceKey}: ${records.length} records → ` +
      `${chunks.filter((c) => c.source === sourceKey).length} chunks`
    );
  }

  return chunks;
}
