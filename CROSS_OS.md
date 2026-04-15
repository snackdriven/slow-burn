# Cross-OS Compatibility

Notes on making this repo reliable across Windows, macOS, and Linux contributors + CI.

## What we enforce

- **`.nvmrc`** pins Node to 20. Contributors with `nvm` get the right version automatically (`nvm use`).
- **`"engines"` in `package.json`** fails `npm install` if Node <20.
- **`"packageManager"`** pins npm to 10.9.0. With Node 20's corepack enabled, everyone uses the same npm.
- **`.npmrc`** with `engine-strict=true` — npm refuses install on wrong Node.
- **CI uses `npm install`** (not `npm ci`). `npm ci` requires an exact lockfile match including optional platform deps, which breaks when a Windows-generated lockfile goes to Linux CI. `npm install` is more forgiving; the tradeoff is slightly slower installs (~5 sec) and slightly less lockfile-strict reproducibility. For a small tool this is the right call.

## If you still hit a lockfile error

```bash
rm -rf node_modules package-lock.json
npm install
git add package-lock.json
git commit -m "chore: regenerate lockfile"
```

Easiest way to avoid it entirely: have one person regenerate the lockfile on Linux/WSL and commit it. All other platforms will be fine consuming it via `npm install`.

## Line endings

If you add contributors on different OSes, add `.gitattributes`:

```
* text=auto eol=lf
```

This keeps line endings as LF in the repo regardless of contributor OS. Not added yet because you're the only contributor.

## Shell scripts

No shell scripts in this repo — everything runs through npm scripts. If you add any, put them in `scripts/` with `.mjs` (Node) rather than `.sh`. Bash scripts don't run on Windows natively.

## File paths

The code uses forward slashes everywhere. Node handles translation on Windows. TypeScript imports always use `/`. No hardcoded Windows paths.

## Tests

Vitest runs identically on all three OSes. Playwright too — just make sure contributors run `npx playwright install chromium` once.

## Known fragility

- Native Anthropic SDK binaries: none. The SDK is pure JS. Safe.
- `@google/generative-ai`: pure JS. Safe.
- `esbuild` (used by Vite): has per-platform native binaries. This was the source of the CI lockfile drift. `npm install` (not `npm ci`) handles it correctly.
