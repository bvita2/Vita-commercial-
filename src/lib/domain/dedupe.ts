/** Opportunity deduplication and expiration detection. */

const STOP = new Set(["the", "a", "an", "of", "for", "and", "to", "in", "at", "on", "services", "service"]);

export function normalizeText(s: string | null | undefined): string {
  return (s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function tokens(s: string): Set<string> {
  return new Set(normalizeText(s).split(" ").filter((t) => t && !STOP.has(t)));
}

export interface DedupeCandidate {
  id?: string;
  source: string;
  solicitationNumber: string | null;
  title: string;
  issuingOrganization: string | null;
  submissionDeadline: string | null;
}

/** Stable key. Solicitation number wins when present; otherwise title+org+deadline date. */
export function dedupeKey(c: DedupeCandidate): string {
  const org = normalizeText(c.issuingOrganization);
  if (c.solicitationNumber && normalizeText(c.solicitationNumber)) {
    return `sol:${org}:${normalizeText(c.solicitationNumber).replace(/ /g, "")}`;
  }
  const day = c.submissionDeadline ? c.submissionDeadline.slice(0, 10) : "nodate";
  return `ttl:${org}:${[...tokens(c.title)].sort().join("-")}:${day}`;
}

export function titleSimilarity(a: string, b: string): number {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size && !B.size) return 1;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

export type DuplicateMatch = { kind: "exact" | "probable"; existingId: string | undefined; similarity: number };

/**
 * Exact = same dedupe key. Probable = same org, deadline within 1 day,
 * title similarity >= threshold (same bid posted on two portals).
 */
export function findDuplicate(
  incoming: DedupeCandidate,
  existing: DedupeCandidate[],
  threshold = 0.75,
): DuplicateMatch | null {
  const key = dedupeKey(incoming);
  for (const e of existing) if (dedupeKey(e) === key) return { kind: "exact", existingId: e.id, similarity: 1 };
  const org = normalizeText(incoming.issuingOrganization);
  let best: DuplicateMatch | null = null;
  for (const e of existing) {
    if (!org || normalizeText(e.issuingOrganization) !== org) continue;
    if (incoming.submissionDeadline && e.submissionDeadline) {
      const gap = Math.abs(new Date(incoming.submissionDeadline).getTime() - new Date(e.submissionDeadline).getTime());
      if (gap > 86_400_000) continue;
    }
    const sim = titleSimilarity(incoming.title, e.title);
    if (sim >= threshold && (!best || sim > best.similarity)) best = { kind: "probable", existingId: e.id, similarity: sim };
  }
  return best;
}

export function isExpired(submissionDeadline: string | null, now: Date = new Date()): boolean {
  if (!submissionDeadline) return false;
  return new Date(submissionDeadline).getTime() <= now.getTime();
}
