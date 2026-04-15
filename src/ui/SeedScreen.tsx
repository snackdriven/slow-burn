import { useState } from 'react';
import type { Mode, Tone } from '../state/types';

export interface SeedConfig {
  seed: string;
  foldDepth: number;
  mode: 'alternating';
  toneHint: 'none';
  apiKey: string;
}

interface Props {
  onStart: (config: SeedConfig) => void;
}

export function SeedScreen({ onStart }: Props) {
  const [seed, setSeed] = useState('');
  const [foldDepth, setFoldDepth] = useState(3);
  const [apiKey, setApiKey] = useState('');
  const [mode, setMode] = useState<Mode>('alternating');
  const [tone, setTone] = useState<Tone>('none');

  const canSubmit = seed.trim().length > 0 && apiKey.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onStart({
      seed,
      foldDepth,
      mode: 'alternating',
      toneHint: 'none',
      apiKey,
    });
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800 font-mono p-8">
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl mx-auto space-y-6"
      >
        <header className="border-b border-stone-400 pb-4">
          <h1 className="text-2xl tracking-widest uppercase">
            Exquisite Corpse Machine
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Feed the tape. Fold the page. Pass it on.
          </p>
        </header>

        <div>
          <label htmlFor="seed" className="block text-xs uppercase tracking-wider mb-1">
            Seed
          </label>
          <textarea
            id="seed"
            autoFocus
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            rows={5}
            className="w-full bg-stone-50 border border-stone-400 p-3 font-mono text-sm focus:outline-none focus:border-stone-800"
            placeholder="A sentence, a fragment, a provocation..."
          />
        </div>

        <div>
          <label htmlFor="foldDepth" className="block text-xs uppercase tracking-wider mb-1">
            Fold Depth ({foldDepth} lines visible)
          </label>
          <input
            id="foldDepth"
            type="range"
            min={1}
            max={5}
            value={foldDepth}
            onChange={(e) => setFoldDepth(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <fieldset>
          <legend className="text-xs uppercase tracking-wider mb-2">Mode</legend>
          <div className="space-y-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="mode"
                value="alternating"
                checked={mode === 'alternating'}
                onChange={() => setMode('alternating')}
              />
              Alternating
            </label>
            <label className="flex items-center gap-2 text-sm text-stone-500">
              <input
                type="radio"
                name="mode"
                value="auto"
                disabled
                checked={false}
                onChange={() => {}}
              />
              Auto <span className="text-xs">(Phase 2)</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-stone-500">
              <input
                type="radio"
                name="mode"
                value="custom"
                disabled
                checked={false}
                onChange={() => {}}
              />
              Custom <span className="text-xs">(Phase 2)</span>
            </label>
          </div>
        </fieldset>

        <div>
          <label htmlFor="tone" className="block text-xs uppercase tracking-wider mb-1">
            Tone
          </label>
          <select
            id="tone"
            value={tone}
            onChange={(e) => setTone(e.target.value as Tone)}
            className="w-full bg-stone-50 border border-stone-400 p-2 font-mono text-sm"
          >
            <option value="none">none</option>
            <option value="dark" disabled>dark (Phase 4)</option>
            <option value="absurd" disabled>absurd (Phase 4)</option>
            <option value="clinical" disabled>clinical (Phase 4)</option>
            <option value="lyrical" disabled>lyrical (Phase 4)</option>
          </select>
        </div>

        <div>
          <label htmlFor="apiKey" className="block text-xs uppercase tracking-wider mb-1">
            API Key
          </label>
          <input
            id="apiKey"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full bg-stone-50 border border-stone-400 p-2 font-mono text-sm focus:outline-none focus:border-stone-800"
            placeholder="sk-ant-..."
          />
          <p className="text-xs text-stone-600 mt-1">
            Stored only in your browser's localStorage. Cleared when you clear site data.
          </p>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full bg-stone-800 text-stone-100 py-3 uppercase tracking-widest text-sm disabled:bg-stone-400 disabled:cursor-not-allowed hover:bg-stone-900"
        >
          Start the tape
        </button>
      </form>
    </div>
  );
}
