import type { Session, Segment } from '../state/types';

export function toPlaintext(session: Session): string {
  const body = session.segments
    .map((seg) => `--- ${seg.author.toUpperCase()} ---\n${seg.text}\n`)
    .join('\n');
  const footer = `---\nSeed: ${session.seed}\nTurns: ${session.segments.length}\n`;
  const separator = session.segments.length > 0 ? '\n' : '';
  return body + separator + footer;
}

export function toJSON(session: Session): string {
  return JSON.stringify(session, null, 2);
}

export interface MutationReportEntry {
  segment: Segment;
  turnNumber: number;
  driftScore?: number; // 0..1, optional — caller may pre-compute
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BASE_STYLES = `
  * { box-sizing: border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    background: #f4f1ea;
    color: #1a1a1a;
    margin: 0;
    padding: 2rem 1.5rem;
    line-height: 1.5;
  }
  .wrap { max-width: 720px; margin: 0 auto; }
  h1 {
    font-size: 1.5rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    margin: 0 0 1rem;
    border-bottom: 2px solid #1a1a1a;
    padding-bottom: 0.5rem;
  }
  .meta {
    font-size: 0.8rem;
    color: #555;
    margin-bottom: 2rem;
    white-space: pre-wrap;
  }
  .card {
    background: #fdfbf5;
    border: 1px solid #1a1a1a;
    padding: 1rem 1.25rem;
    margin-bottom: 1rem;
  }
  .card-head {
    display: flex;
    justify-content: space-between;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #555;
    margin-bottom: 0.5rem;
  }
  .card-body {
    white-space: pre-wrap;
    font-size: 0.95rem;
  }
  .drift {
    margin-top: 0.75rem;
    font-size: 0.7rem;
    color: #555;
  }
  .drift-bar {
    height: 6px;
    background: #e5e0d3;
    border: 1px solid #1a1a1a;
    margin-top: 0.25rem;
    position: relative;
  }
  .drift-fill { height: 100%; background: #1a1a1a; }
  .legend {
    margin-top: 2rem;
    padding-top: 1rem;
    border-top: 1px dashed #999;
    font-size: 0.75rem;
    color: #555;
  }
`;

export function toMutationReportHTML(
  session: Session,
  entries: MutationReportEntry[],
): string {
  const driftById = new Map<string, number | undefined>();
  const turnById = new Map<string, number>();
  for (const e of entries) {
    driftById.set(e.segment.id, e.driftScore);
    turnById.set(e.segment.id, e.turnNumber);
  }

  const cards = session.segments
    .map((seg, idx) => {
      const turn = turnById.get(seg.id) ?? idx + 1;
      const drift = driftById.get(seg.id);
      const driftBlock =
        typeof drift === 'number'
          ? `<div class="drift">drift ${(drift * 100).toFixed(0)}%` +
            `<div class="drift-bar"><div class="drift-fill" style="width:${Math.max(0, Math.min(1, drift)) * 100}%"></div></div>` +
            `</div>`
          : '';
      return (
        `<div class="card">` +
        `<div class="card-head"><span>turn ${turn}</span><span>${escapeHtml(seg.author)}</span></div>` +
        `<div class="card-body">${escapeHtml(seg.text)}</div>` +
        driftBlock +
        `</div>`
      );
    })
    .join('\n');

  const meta =
    `Seed: ${escapeHtml(session.seed)}\n` +
    `Total turns: ${session.segments.length}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Exquisite Corpse Mutation Report</title>
<style>${BASE_STYLES}</style>
</head>
<body>
<div class="wrap">
<h1>Exquisite Corpse Mutation Report</h1>
<div class="meta">${meta}</div>
${cards}
<div class="legend">drift score: 0% = faithful continuation, 100% = full semantic departure from seed.</div>
</div>
</body>
</html>`;
}

const TAPE_STYLES = `
  * { box-sizing: border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    background: #f4f1ea;
    color: #1a1a1a;
    margin: 0;
    padding: 2rem 1.5rem;
  }
  .wrap { max-width: 640px; margin: 0 auto; display: flex; flex-direction: column; gap: 0.75rem; }
  h1 {
    font-size: 1.25rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin: 0 0 1rem;
    border-bottom: 2px solid #1a1a1a;
    padding-bottom: 0.5rem;
  }
  .card {
    background: #fdfbf5;
    border: 1px solid #1a1a1a;
    padding: 0.9rem 1.1rem;
    line-height: 1.5;
  }
  .author {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #555;
    margin-bottom: 0.4rem;
  }
  .text { white-space: pre-wrap; font-size: 0.95rem; }
`;

export function toStyledHTML(session: Session): string {
  const total = session.segments.length;
  const cards = session.segments
    .map((seg, idx) => {
      const distance = total - 1 - idx; // 0 = newest, largest = oldest
      const blur = Math.min(distance * 0.5, 4);
      const opacity = Math.max(1 - distance * 0.08, 0.35);
      const style = `opacity:${opacity.toFixed(3)};filter:blur(${blur}px);`;
      return (
        `<div class="card" style="${style}">` +
        `<div class="author">${escapeHtml(seg.author)}</div>` +
        `<div class="text">${escapeHtml(seg.text)}</div>` +
        `</div>`
      );
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Exquisite Corpse Tape</title>
<style>${TAPE_STYLES}</style>
</head>
<body>
<div class="wrap">
<h1>Exquisite Corpse</h1>
${cards}
</div>
</body>
</html>`;
}
