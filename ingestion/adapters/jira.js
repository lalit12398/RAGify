// ingestion/adapters/jira.js
// Normalises a raw Jira record (both flat and fields-wrapped exports)
// and produces 1–2 chunks ready for embedding.

export const SOURCE = "jira";

/**
 * Normalise a raw Jira record to a common internal shape.
 * Handles both the standard Jira API { key, fields: {} } format
 * and flat exports where fields are at the top level.
 */
export function normalize(raw) {
  const f   = raw.fields ?? raw;
  const ref = raw.key ?? String(raw.id);

  const labels = [
    ...(f.labels ?? []),
    ...(f.components ?? []).map((c) => (typeof c === "string" ? c : c.name)),
  ].filter(Boolean);

  return {
    id:     ref,
    source: SOURCE,
    ref,
    title:  f.summary ?? f.title ?? "",
    body:   f.description ?? "",
    metadata: {
      type:       f.issuetype?.name  ?? f.type     ?? "",
      priority:   f.priority?.name   ?? f.priority ?? "",
      status:     f.status?.name     ?? f.status   ?? "",
      project:    f.project?.name    ?? f.component ?? "",
      assignee:   f.assignee?.displayName ?? f.assignee ?? "",
      reporter:   f.reporter?.displayName ?? f.reporter ?? "",
      fixVersion: (f.fixVersions ?? [])[0]?.name ?? "",
      labels,
    },
    comments: (f.comment?.comments ?? f.comments ?? []).map((c) =>
      typeof c === "string"
        ? c
        : `${c.author?.displayName ?? c.author ?? "User"}: ${c.body ?? ""}`
    ),
  };
}

/**
 * Build a compact keyword-dense prefix so the embedding model sees the most
 * discriminating signal first: [PROJECT] [TYPE] [PRIORITY] [STATUS]
 */
function metaPrefix(m) {
  return [m.project, m.type, m.priority, m.status]
    .filter(Boolean)
    .map((v) => `[${v}]`)
    .join(" ");
}

/**
 * Convert a normalised Jira record into 1–2 text chunks.
 *   chunk 0 – metadata + description  (always present)
 *   chunk 1 – comments                (only if comments exist)
 */
export function toChunks(raw) {
  const n = normalize(raw);
  const chunks = [];
  const m = n.metadata;

  const prefix = metaPrefix(m);

  const metaLines = [
    `Type: ${m.type}`,
    `Priority: ${m.priority}`,
    `Status: ${m.status}`,
    `Project: ${m.project}`,
    m.assignee   && `Assignee: ${m.assignee}`,
    m.reporter   && `Reporter: ${m.reporter}`,
    m.fixVersion && `Fix Version: ${m.fixVersion}`,
    m.labels.length && `Labels: ${m.labels.join(", ")}`,
  ].filter(Boolean).join("\n");

  const main = [
    `${prefix} ${n.ref}: ${n.title}`.trim(),
    metaLines,
    "",
    n.body,
  ]
    .filter((l) => l !== undefined)
    .join("\n")
    .trim();

  chunks.push({
    id: `${n.id}::main`, source: SOURCE, ref: n.ref,
    text: main, parentText: main,
    project: m.project, status: m.status, priority: m.priority,
  });

  if (n.comments.length > 0) {
    // Include ticket context so the comments chunk is self-contained
    const commentText = [
      `${prefix} ${n.ref}: ${n.title} — Comments`.trim(),
      `Status: ${m.status} | Priority: ${m.priority}`,
      "",
      n.comments.join("\n"),
    ].join("\n").trim();

    chunks.push({
      id: `${n.id}::comments`, source: SOURCE, ref: n.ref,
      text: commentText, parentText: commentText,
      project: m.project, status: m.status, priority: m.priority,
    });
  }

  return chunks;
}
