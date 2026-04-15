export function lastNLines(text: string, n: number): string {
  if (text === '') return '';
  const lines = text.split('\n');
  if (lines.length <= n) return text;
  return lines.slice(-n).join('\n');
}
