import type { Segment } from '../state/types';

interface Props {
  segment: Segment;
  distanceFromNewest: number;
  turnNumber: number;
  isSeed?: boolean;
  isStreaming?: boolean;
}

/**
 * Each segment fades + blurs as it ages on the tape.
 * Newest segment (distanceFromNewest = 0) is fully sharp. Further up, it dissolves.
 *   blur    = min(distance * 0.5, 4) px
 *   opacity = max(1 - distance * 0.08, 0.35)
 */
export function SegmentCard({
  segment,
  distanceFromNewest,
  turnNumber,
  isSeed = false,
  isStreaming = false,
}: Props) {
  const header = isSeed
    ? 'SEED // YOU'
    : `TURN ${turnNumber} // ${segment.author.toUpperCase()}`;

  return (
    <article
      className="slow-burn-aged border border-stone-400/70 bg-stone-50/60 p-4 font-mono text-sm text-stone-800 shadow-sm"
      style={
        {
          '--slow-burn-distance': distanceFromNewest,
          transition: 'filter 400ms ease, opacity 400ms ease',
        } as React.CSSProperties
      }
    >
      <header className="text-xs uppercase tracking-widest text-stone-600 border-b border-stone-300 pb-2 mb-3">
        {header}
      </header>
      <div className="whitespace-pre-wrap leading-relaxed">
        {segment.text}
        {isStreaming && (
          <span
            data-testid="stream-cursor"
            className="slow-burn-cursor bg-stone-800 h-4 ml-0.5 align-middle"
            aria-hidden
          />
        )}
      </div>
    </article>
  );
}
