interface Props {
  score: number;
}

const CELL_COUNT = 10;

function colorClasses(score: number): { root: string; lit: string } {
  if (score < 0.33) {
    return { root: 'text-green-600', lit: 'bg-green-500' };
  }
  if (score <= 0.66) {
    return { root: 'text-amber-600', lit: 'bg-amber-500' };
  }
  return { root: 'text-red-600', lit: 'bg-red-500' };
}

export function DriftMeter({ score }: Props) {
  const clamped = Math.max(0, Math.min(1, score));
  const litCount = Math.round((1 - clamped) * CELL_COUNT);
  const pct = Math.round(clamped * 100);
  const { root, lit } = colorClasses(clamped);

  return (
    <div className={`flex items-center gap-3 py-2 ${root}`}>
      <div className="flex gap-1">
        {Array.from({ length: CELL_COUNT }).map((_, i) => {
          const isLit = i < litCount;
          return (
            <div
              key={i}
              data-testid="drift-cell"
              data-lit={isLit ? 'true' : 'false'}
              className={`w-2 h-4 border border-stone-400 ${
                isLit ? lit : 'bg-stone-100'
              }`}
            />
          );
        })}
      </div>
      <span className="text-xs font-mono tracking-widest">
        DRIFT {pct}%
      </span>
    </div>
  );
}
