import { useRef, useState } from 'react';
import type { Provider } from '../state/types';

interface ExportedKeys {
  anthropicApiKey?: string;
  geminiApiKey?: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  provider: Provider;
  onProviderChange: (p: Provider) => void;
  apiKey: string;
  onApiKeyChange: (v: string) => void;
  geminiApiKey: string;
  onGeminiApiKeyChange: (v: string) => void;
  pollinationsToken: string;
  onPollinationsTokenChange: (v: string) => void;
}

export function SettingsDrawer({
  open,
  onClose,
  provider,
  onProviderChange,
  apiKey,
  onApiKeyChange,
  geminiApiKey,
  onGeminiApiKeyChange,
  pollinationsToken,
  onPollinationsTokenChange,
}: Props) {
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
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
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

  const handleImportClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ExportedKeys;
      if (
        (parsed.anthropicApiKey !== undefined &&
          typeof parsed.anthropicApiKey !== 'string') ||
        (parsed.geminiApiKey !== undefined &&
          typeof parsed.geminiApiKey !== 'string')
      ) {
        throw new Error('bad shape');
      }
      if (parsed.anthropicApiKey) onApiKeyChange(parsed.anthropicApiKey);
      if (parsed.geminiApiKey) onGeminiApiKeyChange(parsed.geminiApiKey);
      setImportMessage(
        `Imported: ${
          [
            parsed.anthropicApiKey && 'Anthropic',
            parsed.geminiApiKey && 'Gemini',
          ]
            .filter(Boolean)
            .join(' + ') || 'nothing (empty file)'
        }`,
      );
    } catch {
      setImportMessage('Import failed — file is not valid ecm keys JSON.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/30 transition-opacity duration-300 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden
      />
      {/* Drawer */}
      <aside
        role="dialog"
        aria-label="Settings"
        className={`fixed top-0 right-0 h-full w-full max-w-sm bg-stone-100 border-l border-stone-400 shadow-xl font-mono text-sm text-stone-800 overflow-y-auto transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-center justify-between border-b border-stone-300 p-4">
          <h2 className="text-xs uppercase tracking-widest">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-stone-600 hover:text-stone-900 text-xl leading-none"
            aria-label="Close settings"
          >
            ×
          </button>
        </header>

        <div className="p-4 space-y-6">
          <section>
            <div className="text-xs uppercase tracking-widest mb-2">
              Provider
            </div>
            <div className="space-y-1">
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="radio"
                  name="provider"
                  value="demo"
                  checked={provider === 'demo'}
                  onChange={() => onProviderChange('demo')}
                  className="mt-1"
                />
                <div>
                  <div>Demo</div>
                  <div className="text-xs text-stone-600">
                    Free public proxy. Add a Pollinations token below for
                    better models; leave blank for anonymous tier.
                  </div>
                </div>
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="radio"
                  name="provider"
                  value="direct"
                  checked={provider === 'direct'}
                  onChange={() => onProviderChange('direct')}
                  className="mt-1"
                />
                <div>
                  <div>Direct</div>
                  <div className="text-xs text-stone-600">
                    Use your own Anthropic / Gemini keys.
                  </div>
                </div>
              </label>
            </div>
          </section>

          {provider === 'demo' && (
            <section>
              <label
                htmlFor="drawer-pollinationsToken"
                className="block text-xs uppercase tracking-widest mb-1"
              >
                Pollinations Token
                <span className="ml-1 text-stone-500 normal-case tracking-normal">
                  (optional, publishable <code>pk_</code> only)
                </span>
              </label>
              <input
                id="drawer-pollinationsToken"
                type="password"
                value={pollinationsToken}
                onChange={(e) => onPollinationsTokenChange(e.target.value)}
                className="w-full bg-stone-50 border border-stone-400 p-2 font-mono text-sm"
                placeholder="pk_..."
              />
              <p className="text-xs text-stone-600 mt-1">
                Free. Get one at{' '}
                <a
                  href="https://auth.pollinations.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  auth.pollinations.ai
                </a>{' '}
                → GitHub login → create key at{' '}
                <a
                  href="https://enter.pollinations.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  enter.pollinations.ai
                </a>
                . Gives you stronger models (GPT-4o-mini etc) instead of the
                anonymous GPT-OSS-20B. Never use a <code>sk_</code> secret key
                here — it will be visible in your browser.
              </p>
            </section>
          )}

          {provider === 'direct' && (
            <>
              <section>
                <label
                  htmlFor="drawer-apiKey"
                  className="block text-xs uppercase tracking-widest mb-1"
                >
                  Anthropic API Key
                </label>
                <input
                  id="drawer-apiKey"
                  type="password"
                  value={apiKey}
                  onChange={(e) => onApiKeyChange(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-400 p-2 font-mono text-sm"
                  placeholder="sk-ant-..."
                />
              </section>

              <section>
                <label
                  htmlFor="drawer-geminiKey"
                  className="block text-xs uppercase tracking-widest mb-1"
                >
                  Gemini API Key
                  <span className="ml-1 text-stone-500 normal-case tracking-normal">
                    (auto mode)
                  </span>
                </label>
                <input
                  id="drawer-geminiKey"
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => onGeminiApiKeyChange(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-400 p-2 font-mono text-sm"
                  placeholder="AIza..."
                />
                <p className="text-xs text-stone-600 mt-1">
                  Keys stored only in your browser's localStorage.
                </p>
              </section>
            </>
          )}

          <section className="border-t border-stone-300 pt-4">
            <div className="text-xs uppercase tracking-widest mb-2">
              Key backup
            </div>
            <p className="text-xs text-stone-600 mb-2">
              Export copies both keys to a JSON file. Treat it like a password.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleExportKeys}
                className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest text-xs"
              >
                Export
              </button>
              <button
                type="button"
                onClick={handleImportClick}
                className="px-3 py-1 border border-stone-400 hover:bg-stone-200 uppercase tracking-widest text-xs"
              >
                Import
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
              <div className="text-xs text-stone-700 mt-2">{importMessage}</div>
            )}
          </section>
        </div>
      </aside>
    </>
  );
}
