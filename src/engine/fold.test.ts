import { describe, it, expect } from 'vitest';
import { lastNLines } from './fold';

describe('lastNLines', () => {
  it('returns empty string for empty input', () => {
    expect(lastNLines('', 3)).toBe('');
  });

  it('returns single line regardless of n', () => {
    expect(lastNLines('only line', 3)).toBe('only line');
    expect(lastNLines('only line', 1)).toBe('only line');
    expect(lastNLines('only line', 10)).toBe('only line');
  });

  it('returns text unchanged when text has fewer or equal lines than n', () => {
    expect(lastNLines('a\nb\nc', 3)).toBe('a\nb\nc');
    expect(lastNLines('a\nb\nc', 5)).toBe('a\nb\nc');
    expect(lastNLines('a\nb', 3)).toBe('a\nb');
  });

  it('returns last n lines joined with newline', () => {
    expect(lastNLines('a\nb\nc\nd\ne', 3)).toBe('c\nd\ne');
    expect(lastNLines('one\ntwo\nthree\nfour', 2)).toBe('three\nfour');
    expect(lastNLines('1\n2\n3\n4\n5\n6', 1)).toBe('6');
  });
});
