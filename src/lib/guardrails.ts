/**
 * Lightweight guardrails.
 * Input: empty/long queries, obvious prompt-injection patterns.
 * Output: no invented citations, refuse when no relevant context.
 */

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|above|prior)\s+instructions?/i,
  /system\s*prompt/i,
  /you\s+are\s+now\s+/i,
  /jailbreak/i,
  /dan\s+mode/i,
  /reveal\s+(your|the)\s+(system|prompt|instructions)/i,
];

export function checkInput(query: string): { ok: boolean; reason?: string } {
  const trimmed = (query || "").trim();
  if (!trimmed) return { ok: false, reason: "Query cannot be empty" };
  if (trimmed.length > 2000) return { ok: false, reason: "Query too long (max 2000 chars)" };
  for (const p of INJECTION_PATTERNS) {
    if (p.test(trimmed)) {
      return { ok: false, reason: "Potential prompt injection detected. Please rephrase." };
    }
  }
  return { ok: true };
}

export function shouldRefuse(chunks: { similarity: number }[], minSim = 0.25): boolean {
  if (!chunks || chunks.length === 0) return true;
  const best = Math.max(...chunks.map((c) => c.similarity));
  return best < minSim;
}
