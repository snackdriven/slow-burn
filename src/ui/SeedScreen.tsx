import { useRef, useState } from 'react';
import type { Mode, Tone } from '../state/types';

interface ExportedKeys {
  anthropicApiKey?: string;
  geminiApiKey?: string;
}

export interface SeedConfig {
  seed: string;
  foldDepth: number;
  mode: Mode;
  toneHint: Tone;
  apiKey: string;
  geminiApiKey: string;
}

interface Props {
  onStart: (config: SeedConfig) => void;
}

export function SeedScreen({ onStart }: Props) {
  const [seed, setSeed] = useState('');
  const [foldDepth, setFoldDepth] = useState(3);
  const [apiKey, setApiKey] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [mode, setMode] = useState<Mode>('alternating');
  const [tone, setTone] = useState<Tone>('none');
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportKeys = () => {
    const payload: ExportedKeys = {
      anthropicApiKey: apiKey || undefined,
      geminiApiKey: geminiApiKey || undefined,
    };
    if (!payload.anthropicApiKey && !payload.geminiApiKey) {
      setImportMessage('Nothing to export — enter at least one key first.');
      return;
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecm-keys-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setImportMessage('Keys exported. Store that file like a password.');
  };

  const handleImportKeys = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ExportedKeys;
      if (
        (parsed.anthropicApiKey !== undefined && typeof parsed.anthropicApiKey !== 'string') ||
        (parsed.geminiApiKey !== undefined && typeof parsed.geminiApiKey !== 'string')
      ) {
        throw new Error('bad shape');
      }
      if (parsed.anthropicApiKey) setApiKey(parsed.anthropicApiKey);
      if (parsed.geminiApiKey) setGeminiApiKey(parsed.geminiApiKey);
      setImportMessage(
        `Imported: ${[parsed.anthropicApiKey && 'Anthropic', parsed.geminiApiKey && 'Gemini']
          .filter(Boolean)
          .join(' + ') || 'nothing (empty file)'}`,
      );
    } catch {
      setImportMessage('Import failed — file is not valid ecm keys JSON.');
    } finally {
      // Reset so selecting the same file again re-triggers change.
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const needsGemini = mode === 'auto';
  const canSubmit =
    seed.trim().length > 0 &&
    apiKey.trim().length > 0 &&
    (!needsGemini || geminiApiKey.trim().length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onStart({
      seed,
      foldDepth,
      mode,
      toneHint: tone,
      apiKey,
      geminiApiKey,
    });
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-800 font-mono p-8">
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl mx-auto space-y-6"
      >
        <header className="border-b border-stone-400 pb-4">
          <h1 className="font-serif text-4xl tracking-wide">
            Exquisite Corpse Machine
          </h1>
          <p className="text-sm text-stone-600 mt-2 italic">
            A writing tool that forgets on purpose.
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
            placeholder="A line to start from. You won't see it again."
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
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="mode"
                value="auto"
                checked={mode === 'auto'}
                onChange={() => setMode('auto')}
              />
              Auto <span className="text-xs text-stone-500">(Claude ↔ Gemini)</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="mode"
                value="custom"
                checked={mode === 'custom'}
                onChange={() => setMode('custom')}
              />
              Custom <span className="text-xs text-stone-500">(same as alternating in MVP)</span>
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
            <option value="dark">dark</option>
            <option value="absurd">absurd</option>
            <option value="clinical">clinical</option>
            <option value="lyrical">lyrical</option>
          </select>
        </div>

        <div>
          <label htmlFor="apiKey" className="block text-xs uppercase tracking-wider mb-1">
            Anthropic API Key
          </label>
          <input
            id="apiKey"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full bg-stone-50 border border-stone-400 p-2 font-mono text-sm focus:outline-none focus:border-stone-800"
            placeholder="sk-ant-..."
          />
        </div>

        <div>
          <label htmlFor="geminiApiKey" className="block text-xs uppercase tracking-wider mb-1">
            Gemini API Key {needsGemini ? <span className="text-red-700">(required)</span> : <span className="text-stone-500">(optional — auto mode)</span>}
          </label>
          <input
            id="geminiApiKey"
            type="password"
            value={geminiApiKey}
            onChange={(e) => setGeminiApiKey(e.target.value)}
            className="w-full bg-stone-50 border border-stone-400 p-2 font-mono text-sm focus:outline-none focus:border-stone-800"
            placeholder="AIza..."
          />
          <p className="text-xs text-stone-600 mt-1">
            Keys stored only in your browser's localStorage. Cleared when you clear site data.
          </p>
        </div>

        <div className="border border-dashed border-stone-400 p-3 text-xs space-y-2">
          <div className="uppercase tracking-wider text-stone-600">Key backup</div>
          <p className="text-stone-600">
            Export copies both keys to a JSON file. That file is plaintext — treat it like a
            password. Import reads it back on another browser.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExportKeys}
              className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
            >
              Export keys
            </button>
            <button
              type="button"
              onClick={handleImportKeys}
              className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest"
            >
              Import keys
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Import keys file"
            />
          </div>
          {importMessage && (
            <div className="text-stone-700 pt-1">{importMessage}</div>
          )}
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full bg-stone-800 text-stone-100 py-3 uppercase tracking-widest text-sm disabled:bg-stone-400 disabled:cursor-not-allowed hover:bg-stone-900"
        >
          Begin
        </button>
      </form>
    </div>
  );
}
