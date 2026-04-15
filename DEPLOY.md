# Deploy to `tooling.snackdriven.com/ecm`

Static SPA on Cloudflare Pages. Served at `/ecm/` subpath. Not indexed.

## One-time setup

### 1. Install Wrangler (if you don't have it)

```bash
npm i -g wrangler
wrangler login
```

### 2. Create the Pages project

Either via CLI:

```bash
wrangler pages project create tooling --production-branch=main
```

…or in the Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Direct Upload** → name it `tooling`.

### 3. Add the custom domain

Dashboard → Pages → `tooling` project → **Custom domains** → **Set up a custom domain** → `tooling.snackdriven.com`.

Cloudflare automatically adds the CNAME for you if `snackdriven.com` is in your Cloudflare DNS. If it isn't, add manually:

```
CNAME   tooling   tooling.pages.dev
```

## Every deploy

```bash
npm run build
wrangler pages deploy dist --project-name=tooling
```

That's it. First deploy takes ~30s. Subsequent deploys ~10s.

## What this gives you

- `https://tooling.snackdriven.com/ecm` — the app
- `https://tooling.snackdriven.com/` — 404 (until you add a tool directory or landing page — fine for now)
- `X-Robots-Tag: noindex, nofollow` — Google won't crawl it
- `robots.txt` → `Disallow: /` — well-behaved bots stay out
- `X-Frame-Options: DENY` — can't be iframed elsewhere

## Adding more tools later under `tooling.snackdriven.com/other`

Two options:

**Option A — one Pages project per tool, route via Cloudflare Worker.** Cleanest for independent deploys. A Worker on `tooling.snackdriven.com` routes `/ecm/*` → ecm Pages, `/other/*` → other Pages.

**Option B — bundle tools in one repo.** This repo becomes `tooling-apps` with `ecm/` and `other/` subdirs. Each has its own `npm run build`. A top-level build script merges them into `dist/ecm/` and `dist/other/` and deploys as one project. Simpler infra, coupled release cycles.

For a second tool, start with Option B. Revisit Option A if you get 3+ tools or want independent deploy cadences.

## Making it less public (later)

Obscure URL is the current posture. If you want real gating:

- **Cloudflare Access** (free tier) — dashboard → **Zero Trust** → **Access** → add a self-hosted app on `tooling.snackdriven.com/ecm/*`. Login via Google/GitHub/email OTP. No code changes.
- **Client-side password prompt** — trivial React component gated on a hashed password. Fine for casual blocking, not real security.

## Gotchas

- The share-link feature puts the session in the URL fragment (`#...`). Fragments never hit the server, so `_redirects` doesn't affect them — works as-is.
- API keys are in `localStorage` per-browser. Cloudflare Access, if you add it, won't share keys across your devices — that's fine for a personal tool.
- The Vite `base: '/ecm/'` setting is hardcoded. If you ever move to `ecm.snackdriven.com` (subdomain), flip it back to `'/'` and rebuild.
