import { useState } from 'react';
import type { Mode, Provider, Tone } from '../state/types';
import { SettingsDrawer } from './SettingsDrawer';

export interface SeedConfig {
  seed: string;
  foldDepth: number;
  mode: Mode;
  toneHint: Tone;
  provider: Provider;
  apiKey: string;
  geminiApiKey: string;
  pollinationsToken: string;
}

interface Props {
  onStart: (config: SeedConfig) => void;
  initialProvider?: Provider;
  initialApiKey?: string;
  initialGeminiApiKey?: string;
  initialPollinationsToken?: string;
}

export function SeedScreen({
  onStart,
  initialProvider = 'demo',
  initialApiKey = '',
  initialGeminiApiKey = '',
  initialPollinationsToken = '',
}: Props) {
  const [seed, setSeed] = useState('');
  const [foldDepth, setFoldDepth] = useState(3);
  const [mode, setMode] = useState<Mode>('alternating');
  const [tone, setTone] = useState<Tone>('none');
  const [provider, setProvider] = useState<Provider>(initialProvider);
  const [apiKey, setApiKey] = useState(initialApiKey);
  const [geminiApiKey, setGeminiApiKey] = useState(initialGeminiApiKey);
  const [pollinationsToken, setPollinationsToken] = useState(initialPollinationsToken);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const needsAnthropic = provider === 'direct';
  const needsGemini = provider === 'direct' && mode === 'auto';
  const canSubmit =
    seed.trim().length > 0 &&
    (!needsAnthropic || apiKey.trim().length > 0) &&
    (!needsGemini || geminiApiKey.trim().length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onStart({
      seed,
      foldDepth,
      mode,
      toneHint: tone,
      provider,
      apiKey,
      geminiApiKey,
      pollinationsToken,
    });
  };

  const providerLabel =
    provider === 'demo' ? 'Demo mode — no keys needed' : 'Your own keys';

  return (
    <div className="min-h-screen text-stone-800 font-mono p-8">
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl mx-auto space-y-6 relative"
      >
        <header className="border-b border-stone-400 pb-4 flex items-start justify-between">
          <div>
            <h1 className="font-serif text-4xl tracking-wide">
              Exquisite Corpse Machine
            </h1>
            <p className="text-sm text-stone-600 mt-2 italic">
              A writing tool that forgets on purpose.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="text-xs uppercase tracking-widest border border-stone-400 px-3 py-1 hover:bg-stone-200"
            aria-label="Open settings"
          >
            ⚙ Settings
          </button>
        </header>

        <div className="text-xs text-stone-500 italic">{providerLabel}</div>

        <div>
          <label
            htmlFor="seed"
            className="block text-xs uppercase tracking-wider mb-1"
          >
            Seed
          </label>
          <textarea
            id="seed"
            autoFocus
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            rows={5}
            className="w-full bg-stone-50 border border-stone-400 p-3 font-mono text-sm focus:outline-none focus:border-stone-800"
            placeholder="A line to start from. You won't see it again."
          />
        </div>

        <div>
          <label
            htmlFor="foldDepth"
            className="block text-xs uppercase tracking-wider mb-1"
          >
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
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="mode"
                value="auto"
                checked={mode === 'auto'}
                onChange={() => setMode('auto')}
              />
              Auto{' '}
              <span className="text-xs text-stone-500">
                {provider === 'demo' ? '(demo ↔ demo)' : '(Claude ↔ Gemini)'}
              </span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="mode"
                value="custom"
                checked={mode === 'custom'}
                onChange={() => setMode('custom')}
              />
              Custom{' '}
              <span className="text-xs text-stone-500">
                (same as alternating in MVP)
              </span>
            </label>
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="tone"
            className="block text-xs uppercase tracking-wider mb-1"
          >
            Tone
          </label>
          <select
            id="tone"
            value={tone}
            onChange={(e) => setTone(e.target.value as Tone)}
            className="w-full bg-stone-50 border border-stone-400 p-2 font-mono text-sm"
          >
            <option value="none">none</option>
            <option value="dark">dark</option>
            <option value="absurd">absurd</option>
            <option value="clinical">clinical</option>
            <option value="lyrical">lyrical</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full bg-stone-800 text-stone-100 py-3 uppercase tracking-widest text-sm disabled:bg-stone-400 disabled:cursor-not-allowed hover:bg-stone-900"
        >
          Begin
        </button>

        {!canSubmit && provider === 'direct' && seed.trim().length > 0 && (
          <div className="text-xs text-stone-600">
            {needsGemini && !geminiApiKey.trim()
              ? 'Add a Gemini key in settings, or switch to demo mode.'
              : 'Add your Anthropic key in settings, or switch to demo mode.'}
          </div>
        )}
      </form>

      <SettingsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        provider={provider}
        onProviderChange={setProvider}
        apiKey={apiKey}
        onApiKeyChange={setApiKey}
        geminiApiKey={geminiApiKey}
        onGeminiApiKeyChange={setGeminiApiKey}
        pollinationsToken={pollinationsToken}
        onPollinationsTokenChange={setPollinationsToken}
      />
    </div>
  );
}
