import { useState } from 'react';

interface Props {
  visibleContext: string;
  foldDepth: number;
  onSubmit: (text: string) => void;
}

export function HumanInput({ visibleContext, foldDepth, onSubmit }: Props) {
  const [text, setText] = useState('');

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setText('');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 border-t border-stone-400 bg-stone-50 font-mono">
      <div className="mb-3">
        <div className="text-xs uppercase tracking-widest text-stone-500 mb-1">
          Visible through the fold ({foldDepth} lines)
        </div>
        <pre className="whitespace-pre-wrap text-sm text-stone-500/80 italic border-l-2 border-stone-400 pl-3">
          {visibleContext}
        </pre>
      </div>

      <textarea
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        className="w-full bg-white border border-stone-400 p-3 font-mono text-sm text-stone-800 focus:outline-none focus:border-stone-800"
        placeholder="Add your line. The next contributor only sees the last few."
      />

      <button
        type="button"
        onClick={handleSubmit}
        className="mt-2 w-full bg-stone-800 text-stone-100 py-2 uppercase tracking-widest text-xs hover:bg-stone-900"
      >
        Pass to next contributor
      </button>
    </div>
  );
}
