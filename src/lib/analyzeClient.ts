import type { AnalysisResponse } from '../types/exorcist';
import { sanitizeAnalysis } from './analysisSchema';
import { scanCode } from './localScanner';

export const FALLBACK_BANNER =
  'The Astral Plane is congested—showing local spirit detections';
export const DEFAULT_TIMEOUT_MS = 15000;

export interface AnalyzeOutcome {
  analysis: AnalysisResponse;
  /** True when the AI request failed and local results are shown instead. */
  usedFallback: boolean;
  /** Themed banner message, present only when falling back. */
  banner: string | null;
}

export interface AnalyzeOptions {
  endpoint?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Hybrid analysis: asks /api/analyze for the AI semantic pass and falls back to the local
 * scanner on any network error, timeout, non-2xx status or malformed response.
 */
export async function analyzeCode(code: string, options: AnalyzeOptions = {}): Promise<AnalyzeOutcome> {
  const { endpoint = '/api/analyze', timeoutMs = DEFAULT_TIMEOUT_MS } = options;
  const doFetch = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    if (!doFetch) throw new Error('fetch unavailable');
    const res = await doFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`analysis failed: ${res.status}`);
    const analysis = sanitizeAnalysis(await res.json(), code);
    if (!analysis) throw new Error('malformed analysis response');
    return { analysis, usedFallback: false, banner: null };
  } catch {
    return { analysis: scanCode(code), usedFallback: true, banner: FALLBACK_BANNER };
  } finally {
    clearTimeout(timer);
  }
}
