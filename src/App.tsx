import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from './state/session';
import type { Author, Session } from './state/types';
import { SeedScreen, type SeedConfig as UISeedConfig } from './ui/SeedScreen';
import { Tape } from './ui/Tape';
import { HumanInput } from './ui/HumanInput';
import { DriftMeter } from './ui/DriftMeter';
import { MutationTimeline } from './ui/MutationTimeline';
import { lastNLines } from './engine/fold';
import { nextAuthor, rotationForMode } from './engine/rotation';
import { streamClaude } from './engine/claude';
import { streamGemini } from './engine/gemini';
import { streamOllama } from './engine/ollama';
import { driftScore } from './engine/drift';
import {
  toPlaintext,
  toJSON,
  toMutationReportHTML,
  toStyledHTML,
  type MutationReportEntry,
} from './lib/export';
import { encodeSessionToFragment, decodeFragmentToSession } from './lib/share';

const API_KEY_STORAGE = 'slow-burn:apiKey';
const GEMINI_API_KEY_STORAGE = 'slow-burn:geminiApiKey';
const OLLAMA_MODEL_STORAGE = 'slow-burn:ollamaModel';

function App() {
  const {
    session,
    seed,
    appendSegment,
    startStreamingSegment,
    updateStreamingSegment,
    removeSegment,
    clear,
  } = useSession();
  const [streamingSegmentId, setStreamingSegmentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [attemptCount, setAttemptCount] = useState(0);
  const isStreamingRef = useRef(false);
  const retryTimerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const MAX_AUTO_RETRIES = 3;

  const handleStart = (config: UISeedConfig) => {
    try {
      if (config.apiKey) localStorage.setItem(API_KEY_STORAGE, config.apiKey);
      if (config.geminiApiKey) {
        localStorage.setItem(GEMINI_API_KEY_STORAGE, config.geminiApiKey);
      }
      if (config.ollamaModel) {
        localStorage.setItem(OLLAMA_MODEL_STORAGE, config.ollamaModel);
      }
    } catch {
      // ignore
    }
    const rotation: Author[] = rotationForMode(config.mode, undefined, config.provider);
    const fd = Math.min(5, Math.max(1, config.foldDepth)) as 1 | 2 | 3 | 4 | 5;
    seed({
      seed: config.seed,
      foldDepth: fd,
      mode: config.mode,
      rotation,
      toneHint: config.toneHint,
      provider: config.provider,
    });
  };

  // Hydrate SeedScreen inputs from whatever's in localStorage so returning
  // users don't have to re-paste. Only read once on mount (values won't
  // change during a session because keys aren't edited during play).
  const initialApiKey = (() => {
    try {
      return localStorage.getItem(API_KEY_STORAGE) ?? '';
    } catch {
      return '';
    }
  })();
  const initialGeminiApiKey = (() => {
    try {
      return localStorage.getItem(GEMINI_API_KEY_STORAGE) ?? '';
    } catch {
      return '';
    }
  })();
  const initialOllamaModel = (() => {
    try {
      return localStorage.getItem(OLLAMA_MODEL_STORAGE) ?? 'gemma3:latest';
    } catch {
      return 'gemma3:latest';
    }
  })();

  const handleHumanSubmit = (text: string) => {
    setError(null);
    setAttemptCount(0);
    appendSegment({
      id: crypto.randomUUID(),
      author: 'human',
      text,
      createdAt: Date.now(),
    });
  };

  const handleNewSession = () => {
    if (retryTimerRef.current !== null) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    abortInFlight();
    setError(null);
    setAttemptCount(0);
    setStreamingSegmentId(null);
    isStreamingRef.current = false;
    clear();
  };

  const handleCopy = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(toPlaintext(session));
    } catch {
      setError('Could not copy to clipboard');
    }
  };

  const downloadBlob = (data: string, mime: string, ext: string) => {
    const blob = new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `slow-burn-${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownload = () => {
    if (!session) return;
    downloadBlob(toJSON(session), 'application/json', 'json');
  };

  const handleDownloadReport = () => {
    if (!session) return;
    const entries: MutationReportEntry[] = session.segments.map((segment, i) => ({
      segment,
      turnNumber: i,
      driftScore: i === 0 ? 0 : driftScore(segment.text, session.seed),
    }));
    downloadBlob(toMutationReportHTML(session, entries), 'text/html', 'report.html');
  };

  const handleDownloadTape = () => {
    if (!session) return;
    downloadBlob(toStyledHTML(session), 'text/html', 'tape.html');
  };

  const handleShareLink = async () => {
    if (!session) return;
    try {
      const fragment = await encodeSessionToFragment(session);
      const url = `${window.location.origin}${window.location.pathname}#${fragment}`;
      await navigator.clipboard.writeText(url);
      setError('Share link copied to clipboard.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build share link.');
    }
  };

  const handleSelectSegment = (segmentId: string) => {
    const el = document.querySelector(`[data-segment-id="${segmentId}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const driftPoints = useMemo(() => {
    if (!session) return [];
    return session.segments.map((segment, i) => ({
      segmentId: segment.id,
      turnNumber: i,
      score: i === 0 ? 0 : driftScore(segment.text, session.seed),
    }));
  }, [session]);

  // Hydrate from URL fragment on first mount (only when no existing session).
  useEffect(() => {
    if (session) return;
    const raw = window.location.hash.replace(/^#/, '');
    if (!raw) return;
    let cancelled = false;
    (async () => {
      const loaded = await decodeFragmentToSession(raw);
      if (cancelled || !loaded) return;
      try {
        localStorage.setItem('slow-burn:session:v1', JSON.stringify(loaded));
      } catch {
        // ignore
      }
      history.replaceState(null, '', window.location.pathname);
      window.location.reload();
    })();
    return () => {
      cancelled = true;
    };
    // Only run on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const latestDrift = useMemo(() => {
    if (!session || session.segments.length < 2) return 0;
    const latest = session.segments[session.segments.length - 1];
    return driftScore(latest.text, session.seed);
  }, [session]);

  const next = session ? nextAuthor(session) : null;

  // Drive AI turns imperatively. The earlier useEffect-based approach had a
  // subtle bug: `startStreamingSegment` mutates session.segments, which
  // changed the effect's deps and fired its cleanup → set `cancelled = true`
  // → the in-flight stream silently completed with no state updates (no
  // error surfaced, no rollback). Running the stream outside the effect's
  // cancellation scope lets errors propagate normally.
  const runAiTurn = useCallback(
    async (author: 'claude' | 'gemini' | 'ollama', currentSession: Session) => {
      if (isStreamingRef.current) return;
      const isLocal = currentSession.provider === 'local';
      const storageKey = author === 'claude' ? API_KEY_STORAGE : GEMINI_API_KEY_STORAGE;
      const apiKey = isLocal
        ? ''
        : (() => {
            try {
              return localStorage.getItem(storageKey) ?? '';
            } catch {
              return '';
            }
          })();
      if (!isLocal && !apiKey) {
        setError(`Missing ${author === 'claude' ? 'Anthropic' : 'Gemini'} API key. Start a new session.`);
        return;
      }

      isStreamingRef.current = true;
      const id = crypto.randomUUID();
      const lastText = currentSession.segments[currentSession.segments.length - 1]?.text ?? '';
      const ctx = lastNLines(lastText, currentSession.foldDepth);
      setStreamingSegmentId(id);
      startStreamingSegment(id, author);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const ollamaModel = (() => {
        try {
          return localStorage.getItem(OLLAMA_MODEL_STORAGE) ?? 'gemma3:latest';
        } catch {
          return 'gemma3:latest';
        }
      })();
      const streamer = isLocal
        ? (ctx: string, tone: typeof currentSession.toneHint, _key: string, sig?: AbortSignal) =>
            streamOllama(ctx, tone, ollamaModel, sig)
        : author === 'claude'
          ? streamClaude
          : streamGemini;
      try {
        for await (const delta of streamer(ctx, currentSession.toneHint, apiKey, controller.signal)) {
          updateStreamingSegment(id, delta);
        }
        // Success — reset retry counter.
        setAttemptCount(0);
      } catch (err) {
        // If we aborted intentionally, treat as a silent cancel — no error UI,
        // no retry, no empty segment left behind.
        if (controller.signal.aborted) {
          removeSegment(id);
          return;
        }
        const message = err instanceof Error ? err.message : `${author} streaming failed`;
        removeSegment(id);

        // Detect non-retryable errors (auth/config/quota — 4xx). The SDK
        // serializes errors like `401 {"type":"error",...}`, so we sniff the
        // prefix. 5xx or network errors get auto-retried with backoff.
        const is4xx = /^4\d\d\b/.test(message);
        const nextAttempt = attemptCount + 1;

        if (!is4xx && nextAttempt < MAX_AUTO_RETRIES) {
          const backoffMs = 500 * Math.pow(3, attemptCount); // 500ms, 1.5s, 4.5s
          setError(`${message} — retrying (attempt ${nextAttempt}/${MAX_AUTO_RETRIES})…`);
          setAttemptCount(nextAttempt);
          retryTimerRef.current = window.setTimeout(() => {
            setError(null);
            setRetryNonce((n) => n + 1);
          }, backoffMs);
        } else if (is4xx) {
          setError(`${message} — the keys don't fit. Not trying again.`);
          setAttemptCount(0);
        } else {
          setError(`${message} — the response didn't come through after ${MAX_AUTO_RETRIES} tries.`);
          setAttemptCount(0);
        }
      } finally {
        setStreamingSegmentId(null);
        isStreamingRef.current = false;
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    },
    [startStreamingSegment, updateStreamingSegment, removeSegment, attemptCount],
  );

  const abortInFlight = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  // Cancel pending retry timer + in-flight fetch on unmount.
  useEffect(() => {
    return () => {
      if (retryTimerRef.current !== null) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  // Kick off AI turn when `next` rotates to claude/gemini, and on retry nonce.
  // Guarded by `error`: if the previous attempt failed, require an explicit
  // Retry (which clears error + bumps the nonce) to prevent an infinite
  // auto-retry loop when `removeSegment` flips `next` back to the AI author.
  useEffect(() => {
    if (!session) return;
    if (next !== 'claude' && next !== 'gemini' && next !== 'ollama') return;
    if (error) return;
    void runAiTurn(next, session);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next, retryNonce, error]);

  if (!session) {
    return (
      <SeedScreen
        onStart={handleStart}
        initialApiKey={initialApiKey}
        initialGeminiApiKey={initialGeminiApiKey}
        initialOllamaModel={initialOllamaModel}
      />
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800 flex flex-col">
      <div className="flex items-center gap-2 p-2 border-b border-stone-300 bg-stone-50 font-mono text-xs">
        <div className="flex-1">
          <DriftMeter score={latestDrift} />
        </div>
        <button
          onClick={handleCopy}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          Copy
        </button>
        <button
          onClick={handleDownload}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          JSON
        </button>
        <button
          onClick={handleDownloadTape}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          Tape HTML
        </button>
        <button
          onClick={handleDownloadReport}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          Mutation report
        </button>
        <button
          onClick={handleShareLink}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          Share link
        </button>
        <button
          onClick={handleNewSession}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          New
        </button>
      </div>

      {driftPoints.length > 1 && (
        <div className="px-2 py-1 border-b border-stone-300 bg-stone-50">
          <MutationTimeline points={driftPoints} onSelectSegment={handleSelectSegment} />
        </div>
      )}

      {error && (
        <div className="px-4 py-2 text-sm text-red-800 bg-red-100 border-b border-red-300 font-mono flex items-start gap-3">
          <span className="flex-1">{error}</span>
          {(next === 'claude' || next === 'gemini' || next === 'ollama') && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setAttemptCount(0);
                setRetryNonce((n) => n + 1);
              }}
              className="underline whitespace-nowrap"
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={() => setError(null)}
            className="underline whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <Tape
          segments={session.segments}
          streamingSegmentId={streamingSegmentId}
          foldDepth={session.foldDepth}
        />
      </div>

      {next === 'human' && (
        <HumanInput
          visibleContext={lastNLines(
            session.segments[session.segments.length - 1]?.text ?? '',
            session.foldDepth,
          )}
          foldDepth={session.foldDepth}
          onSubmit={handleHumanSubmit}
        />
      )}
    </div>
  );
}

export default App;
