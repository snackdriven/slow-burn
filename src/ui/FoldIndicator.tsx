interface Props {
  foldDepth: number;
}

export function FoldIndicator({ foldDepth }: Props) {
  return (
    <div className="flex items-center gap-3 py-4 text-stone-500">
      <div className="flex-1 border-t border-stone-300" />
      <span className="text-xs uppercase tracking-widest font-mono">
        ⋅ fold ⋅ {foldDepth} lines visible
      </span>
      <div className="flex-1 border-t border-stone-300" />
    </div>
  );
}
