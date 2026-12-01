import { describe, expect, it } from 'vitest';
import { applyExorcism, snippetStillMatches } from './patcher';
import type { DetectedSpirit } from '../types/exorcist';

function spirit(over: Partial<DetectedSpirit>): DetectedSpirit {
  return {
    id: 's1',
    archetype: 'DEAD_CODE_ZOMBIE',
    title: 't',
    severity: 'LOW',
    lineStart: 1,
    lineEnd: 1,
    beginnerExplanation: 'e',
    conceptTag: 'c',
    hint: 'h',
    originalSnippet: '',
    exorcisedSnippet: '',
    isExorcised: false,
    ...over,
  };
}

const CODE = ['a', 'b', 'c', 'd', 'e'].join('\n');

describe('applyExorcism', () => {
  it('replaces a single line', () => {
    const s = spirit({ lineStart: 2, lineEnd: 2, originalSnippet: 'b', exorcisedSnippet: 'B' });
    const r = applyExorcism(CODE, s);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.code).toBe('a\nB\nc\nd\ne');
      expect(r.lineDelta).toBe(0);
      expect(r.spirits[0].isExorcised).toBe(true);
    }
  });

  it('removes the lines when exorcisedSnippet is empty', () => {
    const s = spirit({ lineStart: 2, lineEnd: 3, originalSnippet: 'b\nc', exorcisedSnippet: '' });
    const r = applyExorcism(CODE, s);
    expect(r.ok && r.code).toBe('a\nd\ne');
    expect(r.ok && r.lineDelta).toBe(-2);
  });

  it('shifts later spirits when the line count changes and leaves earlier ones alone', () => {
    const target = spirit({
      id: 'x',
      lineStart: 2,
      lineEnd: 2,
      originalSnippet: 'b',
      exorcisedSnippet: 'b1\nb2\nb3',
    });
    const before = spirit({ id: 'before', lineStart: 1, lineEnd: 1 });
    const after = spirit({ id: 'after', lineStart: 4, lineEnd: 5 });
    const r = applyExorcism(CODE, target, [before, target, after]);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.code).toBe('a\nb1\nb2\nb3\nc\nd\ne');
      const byId = Object.fromEntries(r.spirits.map((s) => [s.id, s]));
      expect(byId.before).toMatchObject({ lineStart: 1, lineEnd: 1 });
      expect(byId.after).toMatchObject({ lineStart: 6, lineEnd: 7 });
      expect(byId.x).toMatchObject({ lineStart: 2, lineEnd: 4, isExorcised: true });
    }
  });

  it('shifts later spirits up when lines are removed', () => {
    const target = spirit({ id: 'x', lineStart: 2, lineEnd: 3, originalSnippet: 'b\nc' });
    const after = spirit({ id: 'after', lineStart: 5, lineEnd: 5 });
    const r = applyExorcism(CODE, target, [target, after]);
    expect(r.ok && r.spirits.find((s) => s.id === 'after')).toMatchObject({ lineStart: 3, lineEnd: 3 });
  });

  it('refuses to patch when the code was edited and leaves it untouched', () => {
    const s = spirit({ lineStart: 2, lineEnd: 2, originalSnippet: 'b', exorcisedSnippet: 'B' });
    const edited = 'a\nchanged\nc\nd\ne';
    const r = applyExorcism(edited, s);
    expect(r).toMatchObject({ ok: false, reason: 'MISMATCH' });
  });

  it('refuses when the range is outside the code', () => {
    const s = spirit({ lineStart: 9, lineEnd: 9, originalSnippet: 'z' });
    expect(applyExorcism(CODE, s)).toMatchObject({ ok: false, reason: 'OUT_OF_RANGE' });
  });

  it('refuses an already exorcised spirit', () => {
    const s = spirit({ lineStart: 1, lineEnd: 1, originalSnippet: 'a', isExorcised: true });
    expect(applyExorcism(CODE, s)).toMatchObject({ ok: false, reason: 'ALREADY_EXORCISED' });
  });

  it('preserves CRLF line endings and ignores trailing whitespace when matching', () => {
    const s = spirit({ lineStart: 2, lineEnd: 2, originalSnippet: 'b', exorcisedSnippet: 'B' });
    const r = applyExorcism('a\r\nb  \r\nc', s);
    expect(r.ok && r.code).toBe('a\r\nB\r\nc');
  });
});

describe('snippetStillMatches', () => {
  it('is true for matching text and false otherwise', () => {
    const s = spirit({ lineStart: 1, lineEnd: 2, originalSnippet: 'a\nb' });
    expect(snippetStillMatches(CODE, s)).toBe(true);
    expect(snippetStillMatches('a\nx', s)).toBe(false);
  });
});
