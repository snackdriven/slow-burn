const STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'and', 'or', 'to', 'in', 'on', 'at',
  'is', 'was', 'were', 'be', 'it', 'its', 'this', 'that', 'these', 'those',
]);

/** Tokenize to lowercase alphanumeric words, stop words removed. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t));
}

/** Jaccard similarity of two token sets. Returns 0..1. */
export function jaccardSimilarity(a: string, b: string): number {
  const setA = new Set(tokenize(a));
  const setB = new Set(tokenize(b));

  if (setA.size === 0 && setB.size === 0) return 1;
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return intersection / union;
}

/**
 * Drift score for the latest segment vs the seed.
 * Returns 0..1 where 0 = identical to seed, 1 = fully drifted.
 */
export function driftScore(latestText: string, seedText: string): number {
  return 1 - jaccardSimilarity(latestText, seedText);
}
