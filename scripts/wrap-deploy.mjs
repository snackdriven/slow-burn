// Moves the built app into dist/ecm/ so that on Cloudflare Pages it serves at
// tooling.snackdriven.com/ecm/. The _headers, _redirects, and robots.txt must
// stay at the deploy root (dist/) to apply site-wide.
import { rename, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT_FILES = new Set(['_headers', '_redirects', 'robots.txt', 'ecm']);
const DIST = 'dist';
const TARGET = join(DIST, 'ecm');

await mkdir(TARGET, { recursive: true });

const entries = await readdir(DIST);
for (const name of entries) {
  if (ROOT_FILES.has(name)) continue;
  await rename(join(DIST, name), join(TARGET, name));
}

console.log(`wrapped dist/ into dist/ecm/ (kept site-root files: ${[...ROOT_FILES].filter((f) => f !== 'ecm').join(', ')})`);
