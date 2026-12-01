import { describe, expect, it } from 'vitest';
import { maskCode, scanCode } from './localScanner';
import { cursedSamples } from '../data/cursedSamples';

const archetypes = (code: string) => scanCode(code).spirits.map((s) => s.archetype);

describe('maskCode', () => {
  it('hides brackets inside strings and comments but keeps line layout', () => {
    const src = 'const a = "(" // )\nfoo(a);';
    const masked = maskCode(src, 'javascript');
    expect(masked.split('\n')).toHaveLength(2);
    expect(masked.length).toBe(src.length);
    expect(masked).not.toContain(')\nfoo(a);'.slice(0, 1) + ' //');
    expect(masked.split('\n')[0]).not.toMatch(/[()]/);
  });
});

describe('scanCode', () => {
  it('returns a pure result for empty and clean code', () => {
    expect(scanCode('').spirits).toEqual([]);
    const clean = scanCode('function add(a, b) {\n  return a + b;\n}\nconsole.log(add(1, 2));\n');
    expect(clean.spirits).toEqual([]);
    expect(clean.purityScore).toBe(100);
  });

  it('flags an unclosed bracket as a Syntax Specter on the opening line', () => {
    const r = scanCode('function f() {\n  return 1;\n');
    expect(r.spirits).toHaveLength(1);
    expect(r.spirits[0]).toMatchObject({ archetype: 'SYNTAX_SPECTER', lineStart: 1, severity: 'CRITICAL' });
    expect(r.spirits[0].exorcisedSnippet).toBe('function f() {}');
    expect(r.purityScore).toBe(0);
  });

  it('flags mismatched and stray closing brackets', () => {
    expect(scanCode('foo(1, 2];').spirits[0]).toMatchObject({ archetype: 'SYNTAX_SPECTER', lineStart: 1 });
    expect(scanCode('x = 1;\n}').spirits[0]).toMatchObject({ archetype: 'SYNTAX_SPECTER', lineStart: 2 });
  });

  it('ignores brackets inside strings and comments', () => {
    expect(scanCode('const s = "(((";\n// }}}\nconsole.log(s);').spirits).toEqual([]);
  });

  it('detects an unbounded JS loop but not one with a break', () => {
    const bad = scanCode('while (true) {\n  work();\n}');
    expect(bad.spirits[0]).toMatchObject({ archetype: 'INFINITE_LOOP_POLTERGEIST', lineStart: 1, lineEnd: 3 });
    expect(bad.spirits[0].exorcisedSnippet).toContain('guard++ < 1000');
    expect(archetypes('while (true) {\n  if (done()) break;\n}')).toEqual([]);
  });

  it('detects an unbounded Python loop and keeps indentation in the patch', () => {
    const r = scanCode('def run():\n    while True:\n        step()\n');
    const s = r.spirits.find((x) => x.archetype === 'INFINITE_LOOP_POLTERGEIST')!;
    expect(s).toBeDefined();
    expect(s.lineStart).toBe(2);
    expect(s.exorcisedSnippet).toContain('        guard += 1');
  });

  it('detects SQL injection and eval as Security Demons', () => {
    expect(archetypes(`const q = "SELECT * FROM users WHERE name = '" + name + "'";\nrun(q);`)).toContain('SECURITY_DEMON');
    expect(archetypes('const r = eval(userText);\nconsole.log(r);')).toContain('SECURITY_DEMON');
    expect(archetypes('cur.execute("SELECT * FROM t WHERE id = " + uid)')).toContain('SECURITY_DEMON');
  });

  it('detects a variable that is never used again', () => {
    const r = scanCode('const unused = 5;\nconst used = 1;\nconsole.log(used);');
    expect(r.spirits).toHaveLength(1);
    expect(r.spirits[0]).toMatchObject({ archetype: 'DEAD_CODE_ZOMBIE', severity: 'LOW', lineStart: 1, exorcisedSnippet: '' });
  });

  it('detects a missing await and patches it', () => {
    const r = scanCode('async function f() {\n  const res = fetch("/x");\n  return res;\n}');
    const s = r.spirits.find((x) => x.archetype === 'NULL_POINTER_WRAITH')!;
    expect(s.exorcisedSnippet).toBe('  const res = await fetch("/x");');
  });

  it('fills snippet, id and explanation fields for every spirit', () => {
    for (const sample of cursedSamples) {
      const r = scanCode(sample.code, sample.language);
      for (const s of r.spirits) {
        expect(s.id).toBeTruthy();
        expect(s.beginnerExplanation.length).toBeGreaterThan(10);
        expect(s.originalSnippet).toBe(sample.code.split('\n').slice(s.lineStart - 1, s.lineEnd).join('\n'));
        expect(s.isExorcised).toBe(false);
      }
    }
  });

  it('finds the injection and missing-await samples', () => {
    const find = (id: string) => scanCode(cursedSamples.find((s) => s.id === id)!.code).spirits.map((s) => s.archetype);
    expect(find('sql-injection')).toContain('SECURITY_DEMON');
    expect(find('js-async-bug')).toContain('NULL_POINTER_WRAITH');
  });

  it('is fast on 500 lines', () => {
    const big = Array.from({ length: 500 }, (_, i) => `console.log(${i});`).join('\n');
    const t = performance.now();
    scanCode(big);
    expect(performance.now() - t).toBeLessThan(500);
  });
});
