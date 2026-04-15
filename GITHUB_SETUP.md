# GitHub + Auto-Deploy Setup

One-time steps to push this to GitHub and have it auto-deploy on merge to `main`.

## 1. Rename local branch

Cloudflare Pages project `tooling` was created with production branch `main`, but this repo is on `master`. Rename:

```bash
git branch -m master main
```

## 2. Create the GitHub repo

Via `gh` CLI (recommended):

```bash
gh auth login   # if not already
gh repo create snackdriven/ecm --private --source=. --remote=origin --push
```

Or via the GitHub web UI: create a new private repo called `ecm`, then:

```bash
git remote add origin https://github.com/snackdriven/ecm.git
git push -u origin main
```

## 3. Add Cloudflare secrets to GitHub

The workflow in `.github/workflows/deploy.yml` needs two secrets.

### Get your Cloudflare API token

1. https://dash.cloudflare.com/profile/api-tokens → **Create Token**
2. Use the **Custom token** template with these permissions:
   - Account → Cloudflare Pages → **Edit**
3. Copy the token.

### Get your account ID

Dashboard → right sidebar on the overview page, or:

```bash
npx wrangler whoami
```

### Add both to GitHub

Repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:

- `CLOUDFLARE_API_TOKEN` → the token from above
- `CLOUDFLARE_ACCOUNT_ID` → your account ID

Or via `gh` CLI:

```bash
gh secret set CLOUDFLARE_API_TOKEN
gh secret set CLOUDFLARE_ACCOUNT_ID
```

## 4. Test the workflow

Push anything to `main`:

```bash
git commit --allow-empty -m "ci: test auto-deploy"
git push
```

Watch: **Actions** tab in the GitHub repo. The job runs tests, builds, and deploys. Takes ~1 minute.

## What the workflow does

On every push to `main`:

1. Install deps (`npm ci`)
2. Run tests (`npm run test:run`) — fails deploy if any test fails
3. Build (`npm run build`)
4. Deploy `dist/` to Cloudflare Pages project `tooling`

You can also trigger it manually: Actions tab → **Deploy to Cloudflare Pages** → **Run workflow**.

## Notes

- PR builds → you get **preview deployments** automatically (Cloudflare Pages does this even with the Wrangler action — each non-main branch gets a `<branch>.tooling-55s.pages.dev` URL).
- If you want to skip tests for a hotfix deploy, edit the workflow to remove the test step, or run `npm run deploy` locally.
- The `wrangler pages deploy` CLI you used yesterday still works — both paths coexist fine.
