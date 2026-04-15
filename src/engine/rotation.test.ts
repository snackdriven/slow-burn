import { describe, it, expect } from 'vitest';
import { nextAuthor, rotationForMode, ROTATION_PRESETS } from './rotation';
import type { Session, Author, Segment } from '../state/types';

function makeSession(rotation: Author[], segmentCount: number): Session {
  const segments: Segment[] = Array.from({ length: segmentCount }, (_, i) => ({
    id: `s${i}`,
    author: 'human',
    text: '',
    createdAt: i,
  }));
  return {
    seed: '',
    foldDepth: 3,
    mode: 'alternating',
    rotation,
    toneHint: 'none',
    provider: 'direct',
    segments,
  };
}

describe('nextAuthor', () => {
  it('cycles alternating human/claude at various segment counts', () => {
    const rot: Author[] = ['human', 'claude'];
    expect(nextAuthor(makeSession(rot, 0))).toBe('human');
    expect(nextAuthor(makeSession(rot, 1))).toBe('claude');
    expect(nextAuthor(makeSession(rot, 2))).toBe('human');
    expect(nextAuthor(makeSession(rot, 3))).toBe('claude');
  });

  it('wraps a 4-element custom rotation', () => {
    const rot: Author[] = ['human', 'claude', 'gemini', 'claude'];
    expect(nextAuthor(makeSession(rot, 0))).toBe('human');
    expect(nextAuthor(makeSession(rot, 1))).toBe('claude');
    expect(nextAuthor(makeSession(rot, 2))).toBe('gemini');
    expect(nextAuthor(makeSession(rot, 3))).toBe('claude');
    expect(nextAuthor(makeSession(rot, 4))).toBe('human');
    expect(nextAuthor(makeSession(rot, 7))).toBe('claude');
  });

  it('always returns same author for single-element rotation', () => {
    const rot: Author[] = ['claude'];
    expect(nextAuthor(makeSession(rot, 0))).toBe('claude');
    expect(nextAuthor(makeSession(rot, 1))).toBe('claude');
    expect(nextAuthor(makeSession(rot, 42))).toBe('claude');
  });
});

describe('rotationForMode', () => {
  it('returns [human, claude] for alternating', () => {
    expect(rotationForMode('alternating')).toEqual(['human', 'claude']);
  });

  it('returns [claude, gemini] for auto (pure AI-to-AI)', () => {
    expect(rotationForMode('auto')).toEqual(['claude', 'gemini']);
  });

  it('returns the provided custom rotation exactly', () => {
    const custom: Author[] = ['human', 'human', 'gemini'];
    expect(rotationForMode('custom', custom)).toEqual(['human', 'human', 'gemini']);
  });

  it('returns a copy of the custom rotation, not the same reference', () => {
    const custom: Author[] = ['human', 'gemini'];
    const result = rotationForMode('custom', custom);
    expect(result).toEqual(custom);
    expect(result).not.toBe(custom);
  });

  it('falls back to alternating when custom is undefined', () => {
    expect(rotationForMode('custom')).toEqual(['human', 'claude']);
  });

  it('falls back to alternating when custom is empty array', () => {
    expect(rotationForMode('custom', [])).toEqual(['human', 'claude']);
  });
});

describe('ROTATION_PRESETS', () => {
  it('alternating preset', () => {
    expect(ROTATION_PRESETS.alternating).toEqual(['human', 'claude']);
  });

  it('autoAi preset is claude/gemini', () => {
    expect(ROTATION_PRESETS.autoAi).toEqual(['claude', 'gemini']);
  });

  it('bookend preset is YOU -> AI -> AI -> YOU', () => {
    expect(ROTATION_PRESETS.bookend).toEqual(['human', 'claude', 'gemini', 'human']);
  });

  it('triAi preset is AI -> AI -> AI', () => {
    expect(ROTATION_PRESETS.triAi).toEqual(['claude', 'gemini', 'claude']);
  });
});
