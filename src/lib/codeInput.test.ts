import { describe, expect, it } from 'vitest';
import { MAX_LINES, countLines, detectLanguage, validateCode } from './codeInput';
import { cursedSamples } from '../data/cursedSamples';
import { getHauntedLines } from '../components/GrimoireEditor';
import type { DetectedSpirit } from '../types/exorcist';

describe('validateCode', () => {
  it('rejects empty and whitespace-only input', () => {
    expect(validateCode('')).toMatchObject({ ok: false, reason: 'EMPTY' });
    expect(validateCode('  \n ')).toMatchObject({ ok: false, reason: 'EMPTY' });
  });
  it('accepts exactly 500 lines and rejects 501', () => {
    const lines = (n: number) => Array.from({ length: n }, () => 'x = 1').join('\n');
    expect(validateCode(lines(MAX_LINES)).ok).toBe(true);
    expect(validateCode(lines(MAX_LINES + 1))).toMatchObject({ ok: false, reason: 'TOO_LONG' });
    expect(countLines(lines(3))).toBe(3);
  });
});

describe('detectLanguage', () => {
  it('detects python, typescript, javascript', () => {
    expect(detectLanguage('def f(x):\n    return x\n\nprint(f(1))')).toBe('python');
    expect(detectLanguage('interface A { id: number }\nconst a: A = { id: 1 };')).toBe('typescript');
    expect(detectLanguage('const a = () => { console.log(1); };')).toBe('javascript');
    expect(detectLanguage('')).toBe('unknown');
  });
  it('matches each sample preset language', () => {
    for (const s of cursedSamples) expect(detectLanguage(s.code)).toBe(s.language);
  });
});

describe('cursedSamples', () => {
  it('has 4 unique, non-empty presets within the line limit', () => {
    expect(cursedSamples).toHaveLength(4);
    expect(new Set(cursedSamples.map((s) => s.id)).size).toBe(4);
    for (const s of cursedSamples) expect(validateCode(s.code).ok).toBe(true);
  });
});

describe('getHauntedLines', () => {
  const base: DetectedSpirit = {
    id: 'a', archetype: 'SECURITY_DEMON', title: 't', severity: 'LOW', lineStart: 2, lineEnd: 4,
    beginnerExplanation: '', conceptTag: '', hint: '', originalSnippet: '', exorcisedSnippet: '', isExorcised: false,
  };
  it('expands ranges, clamps to doc, and prefers higher severity', () => {
    const r = getHauntedLines([base, { ...base, id: 'b', severity: 'CRITICAL', lineStart: 4, lineEnd: 9 }], 5);
    expect(r.map((x) => x.line)).toEqual([2, 3, 4, 5]);
    expect(r.find((x) => x.line === 4)?.severity).toBe('CRITICAL');
  });
});
