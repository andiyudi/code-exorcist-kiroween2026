import type { DetectedSpirit } from '../types/exorcist';

export type PatchFailureReason = 'NOT_FOUND' | 'OUT_OF_RANGE' | 'MISMATCH' | 'ALREADY_EXORCISED';

export type PatchResult =
  | {
      ok: true;
      /** The patched source code. */
      code: string;
      /** All spirits with line ranges adjusted; the patched one is marked exorcised. */
      spirits: DetectedSpirit[];
      /** New line count minus old line count for the patched range. */
      lineDelta: number;
    }
  | { ok: false; reason: PatchFailureReason; message: string };

const EOL = /\r\n|\r|\n/;

/** Splits into lines. An empty string has zero lines. */
function toLines(text: string): string[] {
  return text.length === 0 ? [] : text.split(EOL);
}

/** Compares ignoring line-ending style, trailing whitespace and a trailing blank line. */
function normalize(lines: string[]): string[] {
  const out = lines.map((l) => l.replace(/\s+$/, ''));
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return out;
}

function sameLines(a: string[], b: string[]): boolean {
  const x = normalize(a);
  const y = normalize(b);
  return x.length === y.length && x.every((line, i) => line === y[i]);
}

function detectEol(code: string): string {
  const m = code.match(EOL);
  return m ? m[0] : '\n';
}

/**
 * Whether the spirit's `originalSnippet` still matches the code at its line range.
 * Used to refuse a patch (instead of corrupting the file) after manual edits.
 */
export function snippetStillMatches(code: string, spirit: DetectedSpirit): boolean {
  const lines = code.length === 0 ? [] : code.split(EOL);
  if (spirit.lineStart < 1 || spirit.lineEnd < spirit.lineStart || spirit.lineEnd > lines.length) {
    return false;
  }
  const target = lines.slice(spirit.lineStart - 1, spirit.lineEnd);
  return sameLines(target, toLines(spirit.originalSnippet));
}

/**
 * Shifts line ranges of other spirits after the patched range changed size by `delta`.
 * Spirits after the range move by delta; spirits overlapping its end are stretched or shrunk.
 */
export function shiftSpirits(
  spirits: readonly DetectedSpirit[],
  patchedId: string,
  patchedEnd: number,
  delta: number,
): DetectedSpirit[] {
  return spirits.map((s) => {
    if (s.id === patchedId || delta === 0) return { ...s };
    let { lineStart, lineEnd } = s;
    if (lineStart > patchedEnd) lineStart += delta;
    if (lineEnd >= patchedEnd) lineEnd += delta;
    lineStart = Math.max(1, lineStart);
    lineEnd = Math.max(lineStart, lineEnd);
    return { ...s, lineStart, lineEnd };
  });
}

/**
 * Safely replaces the spirit's line range with its `exorcisedSnippet`.
 * - Refuses (without changing anything) if the original snippet no longer matches.
 * - An empty `exorcisedSnippet` removes the lines.
 * - Other spirits' line ranges are adjusted when the line count changes.
 */
export function applyExorcism(
  code: string,
  spirit: DetectedSpirit,
  allSpirits: readonly DetectedSpirit[] = [spirit],
): PatchResult {
  if (spirit.isExorcised) {
    return { ok: false, reason: 'ALREADY_EXORCISED', message: 'This spirit has already been banished.' };
  }
  const lines = code.length === 0 ? [] : code.split(EOL);
  if (spirit.lineStart < 1 || spirit.lineEnd < spirit.lineStart || spirit.lineEnd > lines.length) {
    return {
      ok: false,
      reason: 'OUT_OF_RANGE',
      message: 'The haunted lines have moved. Run Summon & Scan again to find the spirit.',
    };
  }
  if (!snippetStillMatches(code, spirit)) {
    return {
      ok: false,
      reason: 'MISMATCH',
      message: 'The code changed since the scan, so the patch was not applied. Run Summon & Scan again.',
    };
  }

  const replacement = toLines(spirit.exorcisedSnippet);
  // Drop a trailing newline from the replacement so it does not add a stray blank line.
  while (replacement.length > 0 && replacement[replacement.length - 1] === '') replacement.pop();

  const oldCount = spirit.lineEnd - spirit.lineStart + 1;
  const next = [
    ...lines.slice(0, spirit.lineStart - 1),
    ...replacement,
    ...lines.slice(spirit.lineEnd),
  ];
  const lineDelta = replacement.length - oldCount;
  const joined = next.join(detectEol(code));

  const shifted = shiftSpirits(allSpirits, spirit.id, spirit.lineEnd, lineDelta).map((s) =>
    s.id === spirit.id
      ? {
          ...s,
          isExorcised: true,
          lineEnd: Math.max(s.lineStart, s.lineStart + replacement.length - 1),
        }
      : s,
  );
  const hasSelf = shifted.some((s) => s.id === spirit.id);
  return {
    ok: true,
    code: joined,
    spirits: hasSelf ? shifted : [...shifted, { ...spirit, isExorcised: true }],
    lineDelta,
  };
}
