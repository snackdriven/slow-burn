import { describe, it, expect } from 'vitest';
import { toPlaintext, toJSON } from './export';
import type { Session } from '../state/types';

const fixture: Session = {
  seed: 'A dog barked.',
  foldDepth: 2,
  mode: 'alternating',
  rotation: ['human', 'claude'],
  toneHint: 'absurd',
  segments: [
    { id: '1', author: 'human', text: 'A dog barked.', createdAt: 1 },
    { id: '2', author: 'claude', text: 'The moon replied.', createdAt: 2 },
    { id: '3', author: 'gemini', text: 'Silence fell.', createdAt: 3 },
  ],
};

describe('toPlaintext', () => {
  it('formats each segment with uppercase author header and blank line between', () => {
    const out = toPlaintext(fixture);
    expect(out).toContain('--- HUMAN ---\nA dog barked.');
    expect(out).toContain('--- CLAUDE ---\nThe moon replied.');
    expect(out).toContain('--- GEMINI ---\nSilence fell.');
  });

  it('includes a footer with seed and total turns', () => {
    const out = toPlaintext(fixture);
    expect(out).toMatch(/A dog barked\./);
    expect(out).toMatch(/3/); // total turns
  });

  it('matches expected snapshot format', () => {
    const out = toPlaintext(fixture);
    const expected =
      '--- HUMAN ---\n' +
      'A dog barked.\n' +
      '\n' +
      '--- CLAUDE ---\n' +
      'The moon replied.\n' +
      '\n' +
      '--- GEMINI ---\n' +
      'Silence fell.\n' +
      '\n' +
      '---\n' +
      'Seed: A dog barked.\n' +
      'Turns: 3\n';
    expect(out).toBe(expected);
  });

  it('handles empty segments array', () => {
    const empty: Session = { ...fixture, segments: [] };
    const out = toPlaintext(empty);
    expect(out).toContain('Turns: 0');
    expect(out).toContain('Seed: A dog barked.');
  });
});

describe('toJSON', () => {
  it('produces pretty-printed JSON that round-trips', () => {
    const json = toJSON(fixture);
    expect(json).toContain('\n');
    expect(json).toContain('  ');
    const parsed = JSON.parse(json);
    expect(parsed).toEqual(fixture);
  });

  it('is equivalent to JSON.stringify with 2-space indent', () => {
    expect(toJSON(fixture)).toBe(JSON.stringify(fixture, null, 2));
  });
});
