import { describe, expect, it } from 'vitest';
import { FALLBACK_BANNER, analyzeCode } from './analyzeClient';
import { sanitizeAnalysis } from './analysisSchema';

const code = 'function f() {\n  return 1;\n';

const okResponse = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }));

const aiSpirit = {
  archetype: 'SYNTAX_SPECTER',
  title: 'Missing brace',
  severity: 'CRITICAL',
  lineStart: 1,
  lineEnd: 2,
  beginnerExplanation: 'A curly brace is never closed.',
  conceptTag: 'Matching Brackets',
  hint: 'Count your braces.',
  exorcisedSnippet: 'function f() {\n  return 1;\n}',
};

describe('analyzeCode', () => {
  it('uses the AI result and re-derives trusted fields', async () => {
    const out = await analyzeCode(code, {
      fetchImpl: (() => okResponse({ language: 'javascript', purityScore: 100, spirits: [aiSpirit] })) as typeof fetch,
    });
    expect(out.usedFallback).toBe(false);
    expect(out.banner).toBeNull();
    expect(out.analysis.purityScore).toBe(0);
    expect(out.analysis.spirits[0].originalSnippet).toBe('function f() {\n  return 1;');
    expect(out.analysis.spirits[0].isExorcised).toBe(false);
  });

  it('falls back to the local scanner with the themed banner when the network fails', async () => {
    const out = await analyzeCode(code, {
      fetchImpl: (() => Promise.reject(new TypeError('offline'))) as typeof fetch,
    });
    expect(out.usedFallback).toBe(true);
    expect(out.banner).toBe(FALLBACK_BANNER);
    expect(out.analysis.spirits[0].archetype).toBe('SYNTAX_SPECTER');
  });

  it.each([429, 503])('falls back on HTTP %i', async (status) => {
    const out = await analyzeCode(code, {
      fetchImpl: (() => okResponse({ error: 'x' }, status)) as typeof fetch,
    });
    expect(out.usedFallback).toBe(true);
  });

  it('falls back on a malformed payload', async () => {
    const out = await analyzeCode(code, { fetchImpl: (() => okResponse({ nope: true })) as typeof fetch });
    expect(out.usedFallback).toBe(true);
  });

  it('falls back when the request times out', async () => {
    const hang = ((_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      })) as unknown as typeof fetch;
    const out = await analyzeCode(code, { fetchImpl: hang, timeoutMs: 20 });
    expect(out.usedFallback).toBe(true);
    expect(out.banner).toBe(FALLBACK_BANNER);
  });
});

describe('sanitizeAnalysis', () => {
  it('drops spirits with unknown archetypes or out-of-range lines', () => {
    const r = sanitizeAnalysis(
      { language: 'javascript', spirits: [{ ...aiSpirit, archetype: 'BOGUS' }, { ...aiSpirit, lineEnd: 99 }, aiSpirit] },
      code,
    );
    expect(r?.spirits).toHaveLength(1);
  });

  it('returns null for non-object input', () => {
    expect(sanitizeAnalysis('hi', code)).toBeNull();
  });
});
