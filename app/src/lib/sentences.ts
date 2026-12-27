/**
 * Sentence splitting, shared with the importer.
 *
 * select-in-passage answers are stored as an index into this split, so the app
 * and the importer must agree exactly. The importer additionally stores the
 * sentence text alongside the index and cross-checks them, which is what catches
 * any drift between this function and the one in tools/import/schema.mjs.
 */
export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z"\u201c(])/)
    .map((s) => s.trim())
    .filter(Boolean);
}
