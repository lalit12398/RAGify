// ingestion/loader.js
// Reads mock JSON files from data/ and returns parsed arrays

import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "../data");

function loadJSON(filename) {
  const filepath = join(DATA_DIR, filename);
  if (!existsSync(filepath)) {
    console.warn(`[loader] ${filename} not found, skipping.`);
    return [];
  }
  const raw = readFileSync(filepath, "utf-8");
  const parsed = JSON.parse(raw);
  // Accept both a bare array or { issues: [] } / { pages: [] } wrapper
  return Array.isArray(parsed) ? parsed : Object.values(parsed)[0] ?? [];
}

export function loadAll() {
  const jira = loadJSON("jira.json");
  const confluence = loadJSON("confluence.json");
  console.log(`[loader] Loaded ${jira.length} Jira tickets, ${confluence.length} Confluence pages`);
  return { jira, confluence };
}