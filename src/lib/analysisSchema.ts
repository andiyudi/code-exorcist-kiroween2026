import type {
  AnalysisResponse,
  DetectedLanguage,
  DetectedSpirit,
  SpiritArchetype,
  SpiritSeverity,
} from '../types/exorcist';
import { detectLanguage } from './codeInput';

export const ARCHETYPES: readonly SpiritArchetype[] = [
  'SYNTAX_SPECTER',
  'INFINITE_LOOP_POLTERGEIST',
  'NULL_POINTER_WRAITH',
  'SECURITY_DEMON',
  'DEAD_CODE_ZOMBIE',
];
export const SEVERITIES: readonly SpiritSeverity[] = ['LOW', 'MEDIUM', 'CRITICAL'];
const LANGUAGES: readonly DetectedLanguage[] = ['javascript', 'typescript', 'python', 'unknown'];

/** JSON schema the LLM must follow (OpenAI-style strict structured output). */
export const ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['language', 'spirits'],
  properties: {
    language: { type: 'string', enum: LANGUAGES },
    spirits: {
      type: 'array',
      maxItems: 25,
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'archetype',
          'title',
          'severity',
          'lineStart',
          'lineEnd',
          'beginnerExplanation',
          'conceptTag',
          'hint',
          'exorcisedSnippet',
        ],
        properties: {
          archetype: { type: 'string', enum: ARCHETYPES },
          title: { type: 'string' },
          severity: { type: 'string', enum: SEVERITIES },
          lineStart: { type: 'integer', minimum: 1 },
          lineEnd: { type: 'integer', minimum: 1 },
          beginnerExplanation: { type: 'string' },
          conceptTag: { type: 'string' },
          hint: { type: 'string' },
          exorcisedSnippet: {
            type: 'string',
            description: 'Replacement text for exactly lines lineStart..lineEnd.',
          },
        },
      },
    },
  },
} as const;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown, max: number): string | null =>
  typeof v === 'string' ? v.slice(0, max) : null;

/**
 * Validates untrusted analysis JSON (from the network or an LLM) and turns it into an
 * AnalysisResponse. The original snippet is always re-derived from `code`, ids are generated,
 * and the purity score is recomputed. Returns null when the payload is unusable.
 */
export function sanitizeAnalysis(raw: unknown, code: string): AnalysisResponse | null {
  if (!isObj(raw) || !Array.isArray(raw.spirits)) return null;
  const lines = code.split(/\r\n|\r|\n/);
  const language: DetectedLanguage = LANGUAGES.includes(raw.language as DetectedLanguage) &&
    raw.language !== 'unknown'
    ? (raw.language as DetectedLanguage)
    : detectLanguage(code);
  const spirits: DetectedSpirit[] = [];
  for (const item of raw.spirits.slice(0, 25)) {
    if (!isObj(item)) continue;
    if (!ARCHETYPES.includes(item.archetype as SpiritArchetype)) continue;
    if (!SEVERITIES.includes(item.severity as SpiritSeverity)) continue;
    const start = Number(item.lineStart);
    const end = Number(item.lineEnd);
    if (!Number.isInteger(start) || !Number.isInteger(end)) continue;
    if (start < 1 || end < start || end > lines.length) continue;
    const title = str(item.title, 120);
    const explanation = str(item.beginnerExplanation, 1000);
    const concept = str(item.conceptTag, 80);
    const hint = str(item.hint, 500);
    const patch = str(item.exorcisedSnippet, 5000);
    if (title === null || !explanation || concept === null || !hint || patch === null) continue;
    spirits.push({
      id: `ai-${(item.archetype as string).toLowerCase()}-${start}-${spirits.length + 1}`,
      archetype: item.archetype as SpiritArchetype,
      title,
      severity: item.severity as SpiritSeverity,
      lineStart: start,
      lineEnd: end,
      beginnerExplanation: explanation,
      conceptTag: concept,
      hint,
      originalSnippet: lines.slice(start - 1, end).join('\n'),
      exorcisedSnippet: patch,
      isExorcised: false,
    });
  }
  spirits.sort((a, b) => a.lineStart - b.lineStart);
  return { language, purityScore: spirits.length === 0 ? 100 : 0, spirits };
}
