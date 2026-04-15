import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { sessionReducer, initialState, useSession, STORAGE_KEY } from './session';
import type { SeedConfig } from './session';
import type { Session, Segment } from './types';

const baseSeedConfig: SeedConfig = {
  seed: 'A dog barked at the moon.',
  foldDepth: 3,
  mode: 'alternating',
  rotation: ['human', 'claude'],
  toneHint: 'absurd',
  provider: 'direct',
};

describe('sessionReducer', () => {
  it('returns initial state as null', () => {
    expect(initialState).toBeNull();
  });

  it('seed action creates session with segments[0] as the seed, author=human', () => {
    const next = sessionReducer(null, { type: 'seed', payload: { ...baseSeedConfig } });
    expect(next).not.toBeNull();
    expect(next!.seed).toBe(baseSeedConfig.seed);
    expect(next!.segments).toHaveLength(1);
    expect(next!.segments[0].author).toBe('human');
    expect(next!.segments[0].text).toBe(baseSeedConfig.seed);
    expect(typeof next!.segments[0].id).toBe('string');
    expect(typeof next!.segments[0].createdAt).toBe('number');
  });

  it('is pure: seed action does not mutate input state', () => {
    const prev = null;
    const next = sessionReducer(prev, { type: 'seed', payload: baseSeedConfig });
    expect(prev).toBeNull();
    expect(next).not.toBe(prev);
  });

  it('is pure: appendSegment does not mutate input', () => {
    const seeded = sessionReducer(null, { type: 'seed', payload: baseSeedConfig })!;
    const frozen = Object.freeze({
      ...seeded,
      segments: Object.freeze([...seeded.segments]) as unknown as Segment[],
    });
    const seg: Segment = { id: 'x', author: 'claude', text: 'hello', createdAt: 1 };
    const next = sessionReducer(frozen as Session, { type: 'appendSegment', payload: seg });
    expect(next).not.toBe(frozen);
    expect(next!.segments).not.toBe(frozen.segments);
    expect(next!.segments).toHaveLength(2);
    expect(next!.segments[1]).toEqual(seg);
    expect(frozen.segments).toHaveLength(1);
  });

  it('startStreamingSegment appends empty segment with given id/author', () => {
    const seeded = sessionReducer(null, { type: 'seed', payload: baseSeedConfig })!;
    const next = sessionReducer(seeded, {
      type: 'startStreamingSegment',
      payload: { id: 'stream-1', author: 'claude' },
    });
    expect(next!.segments).toHaveLength(2);
    expect(next!.segments[1]).toMatchObject({ id: 'stream-1', author: 'claude', text: '' });
  });

  it('updateStreamingSegment appends text to targeted segment, leaves others untouched', () => {
    let s = sessionReducer(null, { type: 'seed', payload: baseSeedConfig })!;
    s = sessionReducer(s, {
      type: 'startStreamingSegment',
      payload: { id: 'stream-1', author: 'claude' },
    })!;
    s = sessionReducer(s, {
      type: 'updateStreamingSegment',
      payload: { id: 'stream-1', textDelta: 'Hel' },
    })!;
    s = sessionReducer(s, {
      type: 'updateStreamingSegment',
      payload: { id: 'stream-1', textDelta: 'lo.' },
    })!;
    expect(s!.segments[0].text).toBe(baseSeedConfig.seed);
    expect(s!.segments[1].text).toBe('Hello.');
  });

  it('updateStreamingSegment is a no-op when id not found', () => {
    const seeded = sessionReducer(null, { type: 'seed', payload: baseSeedConfig })!;
    const next = sessionReducer(seeded, {
      type: 'updateStreamingSegment',
      payload: { id: 'does-not-exist', textDelta: 'x' },
    });
    expect(next!.segments[0].text).toBe(baseSeedConfig.seed);
  });

  it('clear resets to null', () => {
    const seeded = sessionReducer(null, { type: 'seed', payload: baseSeedConfig })!;
    const next = sessionReducer(seeded, { type: 'clear' });
    expect(next).toBeNull();
  });

  it('JSON round-trip equals original', () => {
    let s = sessionReducer(null, { type: 'seed', payload: baseSeedConfig })!;
    s = sessionReducer(s, {
      type: 'appendSegment',
      payload: { id: 'a', author: 'claude', text: 'reply', createdAt: 123 },
    })!;
    const json = JSON.stringify(s);
    const parsed = JSON.parse(json);
    expect(parsed).toEqual(s);
  });
});

describe('useSession hook', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with null session when no storage', () => {
    const { result } = renderHook(() => useSession());
    expect(result.current.session).toBeNull();
  });

  it('seed creates a session and persists to localStorage', () => {
    const { result } = renderHook(() => useSession());
    act(() => {
      result.current.seed(baseSeedConfig);
    });
    expect(result.current.session).not.toBeNull();
    expect(result.current.session!.segments).toHaveLength(1);
    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!);
    expect(parsed.seed).toBe(baseSeedConfig.seed);
  });

  it('hydrates from localStorage on mount', () => {
    const pre: Session = {
      ...baseSeedConfig,
      rotation: [...baseSeedConfig.rotation],
      segments: [{ id: 'x', author: 'human', text: 'seeded', createdAt: 1 }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pre));
    const { result } = renderHook(() => useSession());
    expect(result.current.session).toEqual(pre);
  });

  it('clear removes session and storage', () => {
    const { result } = renderHook(() => useSession());
    act(() => {
      result.current.seed(baseSeedConfig);
    });
    act(() => {
      result.current.clear();
    });
    expect(result.current.session).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('streaming flow: start + update accumulate text', () => {
    const { result } = renderHook(() => useSession());
    act(() => {
      result.current.seed(baseSeedConfig);
    });
    act(() => {
      result.current.startStreamingSegment('s1', 'claude');
    });
    act(() => {
      result.current.updateStreamingSegment('s1', 'foo');
    });
    act(() => {
      result.current.updateStreamingSegment('s1', 'bar');
    });
    expect(result.current.session!.segments[1].text).toBe('foobar');
  });

  it('appendSegment adds a complete segment', () => {
    const { result } = renderHook(() => useSession());
    act(() => {
      result.current.seed(baseSeedConfig);
    });
    const seg: Segment = { id: 'done', author: 'gemini', text: 'ok', createdAt: 9 };
    act(() => {
      result.current.appendSegment(seg);
    });
    expect(result.current.session!.segments).toHaveLength(2);
    expect(result.current.session!.segments[1]).toEqual(seg);
  });
});
