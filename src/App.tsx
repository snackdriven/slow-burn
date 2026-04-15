import { useEffect, useRef, useState } from 'react';
import { useSession } from './state/session';
import type { Author } from './state/types';
import { SeedScreen, type SeedConfig as UISeedConfig } from './ui/SeedScreen';
import { Tape } from './ui/Tape';
import { HumanInput } from './ui/HumanInput';
import { lastNLines } from './engine/fold';
import { nextAuthor } from './engine/rotation';
import { streamClaude } from './engine/claude';
import { toPlaintext, toJSON } from './lib/export';

const API_KEY_STORAGE = 'ecm:apiKey';

function App() {
  const { session, seed, appendSegment, startStreamingSegment, updateStreamingSegment, clear } =
    useSession();
  const [streamingSegmentId, setStreamingSegmentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isStreamingRef = useRef(false);

  const handleStart = (config: UISeedConfig) => {
    try {
      localStorage.setItem(API_KEY_STORAGE, config.apiKey);
    } catch {
      // ignore
    }
    const rotation: Author[] = ['human', 'claude'];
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

  const handleDownload = () => {
    if (!session) return;
    const blob = new Blob([toJSON(session)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `exquisite-corpse-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const next = session ? nextAuthor(session) : null;

  // Drive Claude turns
  useEffect(() => {
    if (!session || next !== 'claude') return;
    if (isStreamingRef.current) return;

    const apiKey = (() => {
      try {
        return localStorage.getItem(API_KEY_STORAGE) ?? '';
      } catch {
        return '';
      }
    })();
    if (!apiKey) {
      setError('Missing API key. Start a new session.');
      return;
    }

    isStreamingRef.current = true;
    const id = crypto.randomUUID();
    const lastText = session.segments[session.segments.length - 1]?.text ?? '';
    const ctx = lastNLines(lastText, session.foldDepth);
    setStreamingSegmentId(id);
    startStreamingSegment(id, 'claude');

    let cancelled = false;
    (async () => {
      try {
        for await (const delta of streamClaude(ctx, session.toneHint, apiKey)) {
          if (cancelled) return;
          updateStreamingSegment(id, delta);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Claude streaming failed');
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
    // Re-run only when the segment count or author rotation changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.segments.length, next]);

  if (!session) {
    return <SeedScreen onStart={handleStart} />;
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800 flex flex-col">
      <div className="flex justify-end gap-2 p-2 border-b border-stone-300 bg-stone-50 font-mono text-xs">
        <button
          onClick={handleCopy}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          Copy text
        </button>
        <button
          onClick={handleDownload}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          Download JSON
        </button>
        <button
          onClick={handleNewSession}
          className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
        >
          New session
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <Tape
          segments={session.segments}
          streamingSegmentId={streamingSegmentId}
          foldDepth={session.foldDepth}
        />
        {error && (
          <div className="max-w-2xl mx-auto px-4 py-2 text-sm text-red-700 bg-red-50 border border-red-300 font-mono">
            {error}{' '}
            {next === 'claude' && (
              <button
                onClick={() => {
                  setError(null);
                  isStreamingRef.current = false;
                  // bump effect by toggling: append a noop is too invasive; instead clear streaming flag
                  // and rely on next render. If user wants retry, they can submit a turn or reload.
                }}
                className="underline ml-2"
              >
                Dismiss
              </button>
            )}
          </div>
        )}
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
