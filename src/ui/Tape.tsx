import { useEffect, useRef } from 'react';
import type { Segment } from '../state/types';
import { SegmentCard } from './SegmentCard';

interface Props {
  segments: Segment[];
  streamingSegmentId?: string | null;
  foldDepth: number;
}

// Temporary inline fold indicator — extracted into its own component in a follow-up commit.
function InlineFold({ foldDepth }: { foldDepth: number }) {
  return (
    <div className="flex items-center gap-3 py-4 text-stone-500">
      <div className="flex-1 border-t border-stone-300" />
      <span className="text-xs uppercase tracking-widest">
        ▼ FOLD ({foldDepth} lines visible)
      </span>
      <div className="flex-1 border-t border-stone-300" />
    </div>
  );
}

export function Tape({ segments, streamingSegmentId, foldDepth }: Props) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [segments.length]);

  const newestIndex = segments.length - 1;

  return (
    <div className="max-h-full overflow-y-auto bg-stone-100 px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-0">
        {segments.map((segment, i) => {
          const distance = newestIndex - i;
          const isSeed = i === 0;
          const turnNumber = i; // seed = 0, first turn = 1...
          return (
            <div key={segment.id}>
              <SegmentCard
                segment={segment}
                distanceFromNewest={distance}
                turnNumber={turnNumber}
                isSeed={isSeed}
                isStreaming={streamingSegmentId === segment.id}
              />
              {i < segments.length - 1 && <InlineFold foldDepth={foldDepth} />}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
