import { useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from './state/session';
import type { Author } from './state/types';
import { SeedScreen, type SeedConfig as UISeedConfig } from './ui/SeedScreen';
import { Tape } from './ui/Tape';
import { HumanInput } from './ui/HumanInput';
import { DriftMeter } from './ui/DriftMeter';
import { MutationTimeline } from './ui/MutationTimeline';
import { lastNLines } from './engine/fold';
import { nextAuthor, rotationForMode } from './engine/rotation';
import { streamClaude } from './engine/claude';
import { streamGemini } from './engine/gemini';
import { driftScore } from './engine/drift';
import {
  toPlaintext,
  toJSON,
  toMutationReportHTML,
  toStyledHTML,
  type MutationReportEntry,
} from './lib/export';
import { encodeSessionToFragment, decodeFragmentToSession } from './lib/share';

const API_KEY_STORAGE = 'ecm:apiKey';
const GEMINI_API_KEY_STORAGE = 'ecm:geminiApiKey';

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
  const isStreamingRef = useRef(false);

  const handleStart = (config: UISeedConfig) => {
    try {
      localStorage.setItem(API_KEY_STORAGE, config.apiKey);
      if (config.geminiApiKey) {
        localStorage.setItem(GEMINI_API_KEY_STORAGE, config.geminiApiKey);
      }
    } catch {
      // ignore
    }
    const rotation: Author[] = rotationForMode(config.mode);
    const fd = Math.min(5, Math.max(1, config.foldDepth)) as 1 | 2 | 3 | 4 | 5;
    seed({
      seed: config.seed,
      foldDepth: fd,
      mode: config.mode,
      rotation,
      toneHint: config.toneHint,
    });
  };

  const handleHumanSubmit = (text: string) => {
    setError(null);
    appendSegment({
      id: crypto.randomUUID(),
      author: 'human',
      text,
      createdAt: Date.now(),
    });
  };

  const handleNewSession = () => {
    setError(null);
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
    a.download = `exquisite-corpse-${Date.now()}.${ext}`;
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
        localStorage.setItem('ecm:session:v1', JSON.stringify(loaded));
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

  // Drive AI turns (Claude or Gemini)
  useEffect(() => {
    if (!session) return;
    if (next !== 'claude' && next !== 'gemini') return;
    if (isStreamingRef.current) return;

    const storageKey = next === 'claude' ? API_KEY_STORAGE : GEMINI_API_KEY_STORAGE;
    const apiKey = (() => {
      try {
        return localStorage.getItem(storageKey) ?? '';
      } catch {
        return '';
      }
    })();
    if (!apiKey) {
      setError(`Missing ${next === 'claude' ? 'Anthropic' : 'Gemini'} API key. Start a new session.`);
      return;
    }

    isStreamingRef.current = true;
    const id = crypto.randomUUID();
    const lastText = session.segments[session.segments.length - 1]?.text ?? '';
    const ctx = lastNLines(lastText, session.foldDepth);
    setStreamingSegmentId(id);
    startStreamingSegment(id, next);

    const streamer = next === 'claude' ? streamClaude : streamGemini;
    const author = next;

    let cancelled = false;
    (async () => {
      try {
        for await (const delta of streamer(ctx, session.toneHint, apiKey)) {
          if (cancelled) return;
          updateStreamingSegment(id, delta);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : `${author} streaming failed`);
          // Roll back the empty/partial segment so the user doesn't see a
          // stuck "TURN N // CLAUDE" card with no body and the rotation
          // advance past the failed turn.
          removeSegment(id);
        }
      } finally {
        if (!cancelled) {
          setStreamingSegmentId(null);
          isStreamingRef.current = false;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // Re-run when segment count, next author, or the retry nonce changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.segments.length, next, retryNonce]);

  if (!session) {
    return <SeedScreen onStart={handleStart} />;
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
          {(next === 'claude' || next === 'gemini') && (
            <button
              type="button"
              onClick={() => {
                setError(null);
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
