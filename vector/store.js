// vector/store.js
// LanceDB setup: create table, insert embedded chunks, query top_k

import { connect } from "vectordb";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "../.lancedb"); // local folder, git-ignored

const TABLE_NAME = "chunks";
let _db = null;
let _table = null;

async function getDB() {
  if (!_db) _db = await connect(DB_PATH);
  return _db;
}

/**
 * Insert embedded chunks into LanceDB.
 * Creates table on first run, overwrites if it already exists.
 * @param {Array} embeddedChunks - chunks with { id, source, ref, text, vector }
 */
export async function storeChunks(embeddedChunks) {
  const db = await getDB();

  // LanceDB expects plain objects; vector must be a JS number array
  const records = embeddedChunks.map((c) => ({
    id:         c.id,
    source:     c.source,
    ref:        c.ref,
    text:       c.text,
    parentText: c.parentText ?? c.text,
    project:    c.project   ?? "",
    status:     c.status    ?? "",
    priority:   c.priority  ?? "",
    vector:     c.vector,
  }));

  // Drop and recreate for clean ingestion
  const existing = await db.tableNames();
  if (existing.includes(TABLE_NAME)) {
    await db.dropTable(TABLE_NAME);
    console.log("[store] Dropped existing table.");
  }

  _table = await db.createTable(TABLE_NAME, records);
  console.log(`[store] Stored ${records.length} chunks in LanceDB.`);
}

/**
 * Get (or open) the chunks table.
 */
async function getTable() {
  if (_table) return _table;
  const db = await getDB();
  _table = await db.openTable(TABLE_NAME);
  return _table;
}

/**
 * Query top_k nearest chunks to a query vector.
 * @param {number[]} queryVector - 384-dim embedding
 * @param {number} k - number of results (default 5)
 * @returns {Array} top_k chunk objects (without vector field)
 */
/**
 * Query top_k nearest chunks to a query vector.
 * @param {number[]} queryVector - 384-dim embedding
 * @param {number}   k           - number of results
 * @param {string}   [where]     - optional SQL WHERE clause for pre-filtering
 */
export async function queryTopK(queryVector, k = 5, where = null) {
  const table = await getTable();
  let q = table.search(queryVector).limit(k);
  if (where) q = q.where(where);
  const results = await q.execute();

  return results.map(({ _distance, ...rest }) => ({
    ...rest,
    score: _distance, // L2 distance — lower = more similar
    // vector is kept so callers can compute MMR similarity; stripped in retrieve.js
  }));
}