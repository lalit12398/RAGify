// ingestion/adapters/confluence.js
// Normalises a raw Confluence record and produces 1–N text chunks.
// Handles the Confluence REST API nested body format:
//   body.storage.value  (HTML string)
// as well as plain string body or content fields.
//
// Chunking strategy: semantic (paragraph/heading boundaries) rather than
// fixed sliding window. Block-level HTML tags are converted to \n\n before
// stripping so natural paragraph breaks survive into plain text.

export const SOURCE = "confluence";

const MIN_CHUNK   = 100; // merge short paragraphs until at least this length
const MAX_CHUNK   = 600; // split long paragraphs at sentence boundaries above this
const CHILD_SIZE  = 175; // small retrieval chunk size (embedded + cross-encoded)
const CHILD_OVERLAP = 35; // overlap between consecutive child chunks

/** Strip HTML, preserving paragraph structure as double newlines. */
function extractText(raw) {
  if (typeof raw === "string") return raw;

  if (raw?.storage?.value) {
    return raw.storage.value
      // Block-level tags → paragraph break
      .replace(/<\/?(h[1-6]|p|div|li|blockquote|tr)[^>]*>/gi, "\n\n")
      .replace(/<br\s*\/?>/gi, "\n")
      // Strip remaining inline tags
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&[a-z]+;/gi, "")
      // Normalise horizontal whitespace (preserve newlines)
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  if (typeof raw === "object") {
    return JSON.stringify(raw).replace(/[{}"[\]]/g, " ").replace(/\s+/g, " ").trim();
  }

  return "";
}

/**
 * Normalise a raw Confluence page to a common internal shape.
 * Supports both Confluence REST API exports and plain JSON exports.
 */
export function normalize(raw) {
  const id    = String(raw.id ?? raw.key ?? "");
  const title = raw.title ?? "";
  const space = raw.space?.name ?? raw.space ?? "";
  const body  = extractText(raw.body ?? raw.content ?? "");

  return { id, source: SOURCE, ref: id, title, space, body };
}

/**
 * Split text that exceeds MAX_CHUNK at sentence boundaries.
 * Falls back to hard truncation if no sentence boundary is found.
 */
function splitAtSentences(text) {
  if (text.length <= MAX_CHUNK) return [text];

  const sentences = text.match(/[^.!?]+[.!?]+\s*/g) ?? [];
  if (!sentences.length) return [text.slice(0, MAX_CHUNK), text.slice(MAX_CHUNK)].filter(Boolean);

  const result = [];
  let current = "";

  for (const sentence of sentences) {
    const joined = current + sentence;
    if (current && joined.length > MAX_CHUNK) {
      result.push(current.trim());
      current = sentence;
    } else {
      current = joined;
    }
  }
  if (current.trim()) result.push(current.trim());
  return result;
}

/**
 * Greedy paragraph merger: accumulate paragraphs until adding the next one
 * would exceed MAX_CHUNK, then flush. Ensures chunks are semantically coherent
 * and avoids mid-sentence splits from a fixed sliding window.
 */
function semanticChunks(text) {
  const paragraphs = text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 1);

  const result = [];
  let current = "";

  for (const para of paragraphs) {
    const joined = current ? `${current}\n\n${para}` : para;

    if (current && joined.length > MAX_CHUNK) {
      result.push(...splitAtSentences(current));
      current = para;
    } else {
      current = joined;
    }
  }

  if (current) result.push(...splitAtSentences(current));

  // Merge orphaned tiny trailing chunks back into the previous chunk
  return result.reduce((acc, chunk) => {
    if (acc.length && chunk.length < MIN_CHUNK) {
      acc[acc.length - 1] += `\n\n${chunk}`;
    } else {
      acc.push(chunk);
    }
    return acc;
  }, []);
}

/**
 * Slice a parent segment into small overlapping child windows.
 * Each child carries parentText so retrieval can return the richer context.
 */
function childChunks(segmentText, parentText, pageId, segIdx, space) {
  const children = [];
  let start = 0;
  let childIdx = 0;

  while (start < segmentText.length) {
    const slice = segmentText.slice(start, start + CHILD_SIZE).trim();
    if (slice) {
      children.push({
        id:         `${pageId}::seg${segIdx}::child${childIdx}`,
        source:     SOURCE,
        ref:        pageId,
        text:       slice,
        parentText,
        project:    space,
        status:     "",
        priority:   "",
      });
      childIdx++;
    }
    start += CHILD_SIZE - CHILD_OVERLAP;
  }

  return children;
}

/**
 * Convert a normalised Confluence page into 1–N text chunks.
 * Parent sections are split at paragraph/heading boundaries (semantic);
 * each parent is then sliced into small child chunks for precise retrieval.
 * Child chunks carry parentText so callers can return richer context.
 */
export function toChunks(raw) {
  const n = normalize(raw);
  const header = `Confluence: ${n.title}\nSpace: ${n.space}\n\n`;

  if (!n.body) {
    return [{
      id:         `${n.id}::full`,
      source:     SOURCE,
      ref:        n.ref,
      text:       `${header}(no content)`.trim(),
      parentText: `${header}(no content)`.trim(),
      project:    n.space,
      status:     "",
      priority:   "",
    }];
  }

  const segments = semanticChunks(n.body);
  const chunks   = [];

  segments.forEach((seg, segIdx) => {
    const parentText = `Confluence: ${n.title}${segments.length > 1 ? ` (part ${segIdx + 1})` : ""}\nSpace: ${n.space}\n\n${seg}`.trim();

    if (seg.length <= CHILD_SIZE) {
      chunks.push({
        id:         `${n.id}::seg${segIdx}`,
        source:     SOURCE,
        ref:        n.ref,
        text:       parentText,
        parentText,
        project:    n.space,
        status:     "",
        priority:   "",
      });
    } else {
      chunks.push(...childChunks(seg, parentText, n.id, segIdx, n.space));
    }
  });

  return chunks;
}
