interface DriftPoint {
  segmentId: string;
  turnNumber: number;
  score: number; // 0..1
}

interface Props {
  points: DriftPoint[];
  onSelectSegment?: (segmentId: string) => void;
}

const MAX_HEIGHT_PX = 24;
const MIN_HEIGHT_PX = 1;
const BAR_WIDTH_PX = 6;

function barColorClass(score: number): string {
  if (score < 0.33) {
    return 'bg-green-500 hover:bg-green-600 border-green-700';
  }
  if (score <= 0.66) {
    return 'bg-amber-500 hover:bg-amber-600 border-amber-700';
  }
  return 'bg-red-500 hover:bg-red-600 border-red-700';
}

export function MutationTimeline({ points, onSelectSegment }: Props) {
  // When points is empty, render a subtle "no data" placeholder.
  if (points.length === 0) {
    return (
      <div className="flex flex-col gap-1 py-2">
        <span className="text-xs font-mono tracking-widest text-stone-500">
          MUTATION TIMELINE
        </span>
        <span className="text-xs font-mono text-stone-400">no data</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 py-2">
      <span className="text-xs font-mono tracking-widest text-stone-600">
        MUTATION TIMELINE
      </span>
      <div
        className="flex items-end gap-0.5 bg-stone-100 border border-stone-300 p-1"
        style={{ minHeight: `${MAX_HEIGHT_PX + 2}px` }}
      >
        {points.map((p) => {
          const clamped = Math.max(0, Math.min(1, p.score));
          const height = Math.max(MIN_HEIGHT_PX, Math.round(clamped * MAX_HEIGHT_PX));
          const pct = Math.round(clamped * 100);
          const color = barColorClass(clamped);
          return (
            <button
              key={p.segmentId}
              type="button"
              data-testid="timeline-bar"
              data-segment-id={p.segmentId}
              title={`Turn ${p.turnNumber}: drift ${pct}%`}
              onClick={() => onSelectSegment?.(p.segmentId)}
              className={`${color} border-b-0 cursor-pointer transition-colors`}
              style={{
                width: `${BAR_WIDTH_PX}px`,
                height: `${height}px`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
