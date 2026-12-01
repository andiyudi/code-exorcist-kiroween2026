import type { DetectedLanguage } from '../types/exorcist';

export const MAX_LINES = 500;

export function countLines(code: string): number {
  if (code.length === 0) return 0;
  return code.split(/\r\n|\r|\n/).length;
}

export type ValidationResult = { ok: true } | { ok: false; reason: 'EMPTY' | 'TOO_LONG'; message: string };

/** Validates input size before analysis (empty or more than 500 lines is rejected). */
export function validateCode(code: string): ValidationResult {
  if (code.trim().length === 0) {
    return {
      ok: false,
      reason: 'EMPTY',
      message: 'The grimoire is blank. Paste some haunted code or pick a cursed sample to begin.',
    };
  }
  const lines = countLines(code);
  if (lines > MAX_LINES) {
    return {
      ok: false,
      reason: 'TOO_LONG',
      message: `This spell is too long (${lines} lines). The ritual handles up to ${MAX_LINES} lines, so try a smaller piece.`,
    };
  }
  return { ok: true };
}

const PYTHON_HINTS: RegExp[] = [
  /^\s*def\s+\w+\s*\(.*\)\s*(->\s*[^:]+)?:\s*$/m,
  /^\s*(elif\b.*|else|try|finally|except\b.*|class\s+\w+(\(.*\))?|for\b.*\bin\b.*|while\b.*|if\b.*):\s*$/m,
  /^\s*from\s+[\w.]+\s+import\s+/m,
  /^\s*import\s+[\w.]+(\s+as\s+\w+)?\s*$/m,
  /\bprint\(/,
  /\bself\b/,
  /\b(True|False|None)\b/,
  /\brange\(/,
];

const JS_HINTS: RegExp[] = [
  /\b(const|let|var)\s+\w+/,
  /\bfunction\b/,
  /=>/,
  /\bconsole\.\w+\(/,
  /\b(await|async)\b/,
  /\bimport\s+.*\bfrom\s+['"]/,
  /\brequire\(/,
  /;\s*$/m,
  /\bdocument\./,
];

const TS_HINTS: RegExp[] = [
  /^\s*interface\s+\w+/m,
  /^\s*(export\s+)?type\s+\w+(<.*>)?\s*=/m,
  /\b(const|let|var)\s+\w+\s*:\s*[\w<>\[\]|&. ]+\s*[=;]/,
  /\)\s*:\s*(string|number|boolean|void|any|unknown|Promise<[^>]*>|\w+\[\])\s*(\{|=>)/,
  /\w+\s*:\s*(string|number|boolean|any|unknown)\b\s*[,)]/,
  /\bas\s+(string|number|boolean|any|unknown|const|\w+)\b/,
  /\b(enum|readonly|implements|private|public|protected)\b/,
  /<\w+(\s*,\s*\w+)*>\s*\(/,
];

function score(code: string, patterns: RegExp[]): number {
  return patterns.reduce((n, p) => n + (p.test(code) ? 1 : 0), 0);
}

/** Heuristic language detection for JavaScript, TypeScript and Python. */
export function detectLanguage(code: string): DetectedLanguage {
  if (code.trim().length === 0) return 'unknown';
  const py = score(code, PYTHON_HINTS);
  const ts = score(code, TS_HINTS);
  const js = score(code, JS_HINTS);

  // Python has no braces/semicolons in typical code; penalize when JS-like punctuation dominates.
  const braceHeavy = /[{};]\s*$/m.test(code) && /\bfunction\b|=>|\b(const|let|var)\b/.test(code);
  const pyScore = braceHeavy ? py - 2 : py;

  if (pyScore >= 2 && pyScore > js) return 'python';
  if (ts >= 1 && ts + js >= 2 && js + ts > pyScore) return 'typescript';
  if (js >= 1 && js >= pyScore) return 'javascript';
  if (pyScore >= 1) return 'python';
  return 'unknown';
}
