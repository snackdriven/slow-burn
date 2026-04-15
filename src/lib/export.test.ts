import { describe, it, expect } from 'vitest';
import {
  toPlaintext,
  toJSON,
  toMutationReportHTML,
  toStyledHTML,
  type MutationReportEntry,
} from './export';
import type { Session } from '../state/types';

const fixture: Session = {
  seed: 'A dog barked.',
  foldDepth: 2,
  mode: 'alternating',
  rotation: ['human', 'claude'],
  toneHint: 'absurd',
  provider: 'direct',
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

describe('toMutationReportHTML', () => {
  const entries: MutationReportEntry[] = [
    { segment: fixture.segments[0], turnNumber: 1, driftScore: 0 },
    { segment: fixture.segments[1], turnNumber: 2, driftScore: 0.4 },
    { segment: fixture.segments[2], turnNumber: 3, driftScore: 0.85 },
  ];

  it('returns a valid doctype html string', () => {
    const out = toMutationReportHTML(fixture, entries);
    expect(out).toContain('<!DOCTYPE html>');
    expect(out).toContain('</html>');
  });

  it('contains title and seed', () => {
    const out = toMutationReportHTML(fixture, entries);
    expect(out).toContain('Exquisite Corpse Mutation Report');
    expect(out).toContain('A dog barked.');
  });

  it('contains each segment text (escaped)', () => {
    const out = toMutationReportHTML(fixture, entries);
    expect(out).toContain('The moon replied.');
    expect(out).toContain('Silence fell.');
  });

  it('contains turn numbers', () => {
    const out = toMutationReportHTML(fixture, entries);
    expect(out).toContain('turn 1');
    expect(out).toContain('turn 2');
    expect(out).toContain('turn 3');
  });

  it('drift bar width reflects driftScore', () => {
    const out = toMutationReportHTML(fixture, entries);
    expect(out).toContain('width:40%');
    expect(out).toContain('width:85%');
  });

  it('renders with empty entries array using segments as ground truth', () => {
    const out = toMutationReportHTML(fixture, []);
    expect(out).toContain('<!DOCTYPE html>');
    expect(out).toContain('A dog barked.');
    expect(out).toContain('The moon replied.');
    expect(out).toContain('turn 1');
    // no drift block rendered when no score provided
    expect(out).not.toContain('class="drift-bar"');
    expect(out).not.toContain('class="drift"');
  });

  it('escapes HTML in segment text', () => {
    const malicious: Session = {
      ...fixture,
      segments: [
        {
          id: 'x',
          author: 'human',
          text: '<script>alert(1)</script>',
          createdAt: 1,
        },
      ],
    };
    const out = toMutationReportHTML(malicious, []);
    expect(out).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(out).not.toContain('<script>alert(1)</script>');
  });
});

describe('toStyledHTML', () => {
  it('returns valid doctype html', () => {
    const out = toStyledHTML(fixture);
    expect(out).toContain('<!DOCTYPE html>');
    expect(out).toContain('</html>');
  });

  it('contains inline style block', () => {
    const out = toStyledHTML(fixture);
    expect(out).toContain('<style>');
    expect(out).toContain('</style>');
  });

  it('contains seed text and all segment texts', () => {
    const out = toStyledHTML(fixture);
    expect(out).toContain('A dog barked.');
    expect(out).toContain('The moon replied.');
    expect(out).toContain('Silence fell.');
  });

  it('orders cards oldest to newest (seed first)', () => {
    const out = toStyledHTML(fixture);
    const iSeed = out.indexOf('A dog barked.');
    const iMoon = out.indexOf('The moon replied.');
    const iSilence = out.indexOf('Silence fell.');
    expect(iSeed).toBeGreaterThan(-1);
    expect(iSeed).toBeLessThan(iMoon);
    expect(iMoon).toBeLessThan(iSilence);
  });

  it('applies progressive blur/opacity to older cards', () => {
    const out = toStyledHTML(fixture);
    // newest card (distance 0) has no blur
    expect(out).toContain('blur(0px)');
    // older cards have higher blur values
    expect(out).toMatch(/blur\(1px\)/);
  });

  it('escapes HTML in segment text', () => {
    const malicious: Session = {
      ...fixture,
      segments: [
        {
          id: 'x',
          author: 'human',
          text: '<script>alert(1)</script>',
          createdAt: 1,
        },
      ],
    };
    const out = toStyledHTML(malicious);
    expect(out).toContain('&lt;script&gt;');
    expect(out).not.toContain('<script>alert(1)</script>');
  });
});
