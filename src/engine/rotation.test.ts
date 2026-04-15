import { describe, it, expect } from 'vitest';
import { nextAuthor } from './rotation';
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
