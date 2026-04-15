import { describe, it, expect } from 'vitest';
import { tokenize, jaccardSimilarity, driftScore } from './drift';

describe('tokenize', () => {
  it('lowercases and splits on non-alphanumeric', () => {
    expect(tokenize('Hello, World!')).toEqual(['hello', 'world']);
  });

  it('filters empty strings', () => {
    expect(tokenize('  ...   ')).toEqual([]);
  });

  it('removes stop words', () => {
    expect(tokenize('the cat is on a mat')).toEqual(['cat', 'mat']);
  });

  it('handles empty input', () => {
    expect(tokenize('')).toEqual([]);
  });

  it('keeps alphanumeric tokens', () => {
    expect(tokenize('report42 was fine')).toEqual(['report42', 'fine']);
  });
});

describe('jaccardSimilarity', () => {
  it('returns 1 for identical strings', () => {
    expect(jaccardSimilarity('cat dog', 'cat dog')).toBe(1);
  });

  it('returns 0 for fully disjoint sets', () => {
    expect(jaccardSimilarity('cat dog', 'fish bird')).toBe(0);
  });

  it('returns 1 when both token sets are empty', () => {
    expect(jaccardSimilarity('', '')).toBe(1);
    expect(jaccardSimilarity('the a an', 'of to in')).toBe(1);
  });

  it('returns 0 when one set is empty and the other is not', () => {
    expect(jaccardSimilarity('', 'cat')).toBe(0);
    expect(jaccardSimilarity('cat', '')).toBe(0);
  });

  it('computes half-overlap correctly', () => {
    // tokens: {cat, dog} vs {cat, fish} -> intersection 1, union 3 -> 1/3
    const s = jaccardSimilarity('cat dog', 'cat fish');
    expect(s).toBeCloseTo(1 / 3, 5);
  });

  it('ignores stop words in similarity', () => {
    expect(jaccardSimilarity('the cat', 'cat')).toBe(1);
  });
});

describe('driftScore', () => {
  it('returns 0 for identical strings', () => {
    expect(driftScore('the cat sat', 'the cat sat')).toBe(0);
  });

  it('returns 1 for fully disjoint tokens', () => {
    expect(driftScore('cat dog', 'fish bird')).toBe(1);
  });

  it('returns in (0,1) for partial overlap', () => {
    const d = driftScore('cat dog', 'cat fish');
    expect(d).toBeGreaterThan(0);
    expect(d).toBeLessThan(1);
  });

  it('handles empty latest against non-empty seed', () => {
    expect(driftScore('', 'something here')).toBe(1);
  });

  it('treats stop-word-only changes as no drift', () => {
    expect(driftScore('the cat', 'cat')).toBe(0);
  });

  it('known fixture is in sanity range', () => {
    const seed = 'The last QA report said everything was fine';
    const latest = 'fire was fine once everything flammable is gone';
    const d = driftScore(latest, seed);
    expect(d).toBeGreaterThan(0.3);
    expect(d).toBeLessThanOrEqual(0.8);
  });
});
