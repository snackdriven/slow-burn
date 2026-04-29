import { useEffect, useReducer, useRef, useCallback } from 'react';
import type { Author, Segment, Session } from './types';

export const STORAGE_KEY = 'slow-burn:session:v1';

export type SeedConfig = Omit<Session, 'segments'>;

export type SessionAction =
  | { type: 'seed'; payload: SeedConfig }
  | { type: 'appendSegment'; payload: Segment }
  | { type: 'startStreamingSegment'; payload: { id: string; author: Author } }
  | { type: 'updateStreamingSegment'; payload: { id: string; textDelta: string } }
  | { type: 'removeSegment'; payload: { id: string } }
  | { type: 'clear' }
  | { type: 'hydrate'; payload: Session | null };

export type SessionState = Session | null;

export const initialState: SessionState = null;

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'hydrate':
      return action.payload;

    case 'seed': {
      const { seed, foldDepth, mode, rotation, toneHint, provider } = action.payload;
      const firstSegment: Segment = {
        id: newId(),
        author: 'human',
        text: seed,
        createdAt: Date.now(),
      };
      return {
        seed,
        foldDepth,
        mode,
        rotation: [...rotation],
        toneHint,
        provider,
        segments: [firstSegment],
      };
    }

    case 'appendSegment': {
      if (!state) return state;
      return { ...state, segments: [...state.segments, action.payload] };
    }

    case 'startStreamingSegment': {
      if (!state) return state;
      const seg: Segment = {
        id: action.payload.id,
        author: action.payload.author,
        text: '',
        createdAt: Date.now(),
      };
      return { ...state, segments: [...state.segments, seg] };
    }

    case 'updateStreamingSegment': {
      if (!state) return state;
      const { id, textDelta } = action.payload;
      let changed = false;
      const nextSegments = state.segments.map((s) => {
        if (s.id === id) {
          changed = true;
          return { ...s, text: s.text + textDelta };
        }
        return s;
      });
      if (!changed) return state;
      return { ...state, segments: nextSegments };
    }

    case 'removeSegment': {
      if (!state) return state;
      const nextSegments = state.segments.filter((s) => s.id !== action.payload.id);
      if (nextSegments.length === state.segments.length) return state;
      return { ...state, segments: nextSegments };
    }

    case 'clear':
      return null;

    default:
      return state;
  }
}

function loadFromStorage(): SessionState {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function useSession() {
  const [session, dispatch] = useReducer(sessionReducer, initialState, () => loadFromStorage());
  const hydrated = useRef(true);

  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    try {
      if (session === null) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      }
    } catch {
      // ignore quota / access errors
    }
  }, [session]);

  const seed = useCallback((config: SeedConfig) => {
    dispatch({ type: 'seed', payload: config });
  }, []);

  const appendSegment = useCallback((segment: Segment) => {
    dispatch({ type: 'appendSegment', payload: segment });
  }, []);

  const startStreamingSegment = useCallback((id: string, author: Author) => {
    dispatch({ type: 'startStreamingSegment', payload: { id, author } });
  }, []);

  const updateStreamingSegment = useCallback((id: string, textDelta: string) => {
    dispatch({ type: 'updateStreamingSegment', payload: { id, textDelta } });
  }, []);

  const removeSegment = useCallback((id: string) => {
    dispatch({ type: 'removeSegment', payload: { id } });
  }, []);

  const clear = useCallback(() => {
    dispatch({ type: 'clear' });
  }, []);

  return {
    session,
    seed,
    appendSegment,
    startStreamingSegment,
    updateStreamingSegment,
    removeSegment,
    clear,
  };
}
