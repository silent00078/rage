import { config } from "./config";

/**
 * Simple recursive character splitter with overlap.
 * Justified: good balance of context preservation vs. precision for general docs.
 * Alternatives (semantic, sentence) rejected for simplicity + lower latency.
 */
export function chunkText(
  text: string,
  chunkSize = config.chunkSize,
  overlap = config.chunkOverlap
): string[] {
  if (!text || text.trim().length === 0) return [];
  const cleaned = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (cleaned.length <= chunkSize) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);
    // try to break at paragraph or sentence
    if (end < cleaned.length) {
      const slice = cleaned.slice(start, end);
      const lastPara = slice.lastIndexOf("\n\n");
      const lastSent = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("? "), slice.lastIndexOf("! "));
      const breakAt = lastPara > chunkSize * 0.4 ? lastPara : lastSent > chunkSize * 0.4 ? lastSent + 1 : -1;
      if (breakAt > 0) end = start + breakAt;
    }
    const chunk = cleaned.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    start = end - overlap;
    if (start < 0) start = 0;
    if (end === cleaned.length) break;
  }
  return chunks;
}
