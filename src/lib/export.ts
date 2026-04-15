import type { Session } from '../state/types';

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
