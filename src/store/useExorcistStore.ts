import { create } from 'zustand';
import type {
  AnalysisResponse,
  DetectedLanguage,
  DetectedSpirit,
  SpiritSeverity,
} from '../types/exorcist';
import { applyExorcism } from '../lib/patcher';
import type { PatchResult } from '../lib/patcher';

/** Weight of each severity when computing purity. */
export const SEVERITY_WEIGHT: Record<SpiritSeverity, number> = {
  LOW: 1,
  MEDIUM: 2,
  CRITICAL: 4,
};

/**
 * Purity = share of total severity weight that has been exorcised, 0-100 (rounded).
 * No spirits means a pure sanctuary (100).
 */
export function calculatePurityScore(spirits: readonly DetectedSpirit[]): number {
  if (spirits.length === 0) return 100;
  let total = 0;
  let banished = 0;
  for (const s of spirits) {
    const w = SEVERITY_WEIGHT[s.severity];
    total += w;
    if (s.isExorcised) banished += w;
  }
  return Math.round((banished / total) * 100);
}

/** Unique concept tags of exorcised spirits, in order of first appearance. */
export function getLearnedConcepts(spirits: readonly DetectedSpirit[]): string[] {
  const seen = new Set<string>();
  for (const s of spirits) {
    if (s.isExorcised && s.conceptTag) seen.add(s.conceptTag);
  }
  return [...seen];
}

export interface ExorcistState {
  code: string;
  language: DetectedLanguage;
  spirits: DetectedSpirit[];
  purityScore: number;
  learnedConcepts: string[];
  selectedSpiritId: string | null;

  setCode: (code: string) => void;
  setLanguage: (language: DetectedLanguage) => void;
  setAnalysis: (analysis: AnalysisResponse) => void;
  selectSpirit: (id: string | null) => void;
  /** Applies the spirit's patch to the code (safely) and marks it exorcised on success. */
  performExorcism: (id: string) => PatchResult;
  markExorcised: (id: string) => void;
  reset: () => void;
}

const initialState = {
  code: '',
  language: 'unknown' as DetectedLanguage,
  spirits: [] as DetectedSpirit[],
  purityScore: 100,
  learnedConcepts: [] as string[],
  selectedSpiritId: null as string | null,
};

function derive(spirits: DetectedSpirit[]) {
  return {
    spirits,
    purityScore: calculatePurityScore(spirits),
    learnedConcepts: getLearnedConcepts(spirits),
  };
}

export const useExorcistStore = create<ExorcistState>((set, get) => ({
  ...initialState,

  setCode: (code) => set({ code }),

  setLanguage: (language) => set({ language }),

  // Purity is always recomputed locally; the server-provided score is not trusted.
  setAnalysis: (analysis) =>
    set({
      language: analysis.language,
      selectedSpiritId: null,
      ...derive(analysis.spirits.map((s) => ({ ...s }))),
    }),

  selectSpirit: (id) => set({ selectedSpiritId: id }),

  performExorcism: (id) => {
    const state = get();
    const spirit = state.spirits.find((s) => s.id === id);
    if (!spirit) {
      return { ok: false, reason: 'NOT_FOUND', message: 'That spirit is no longer here.' };
    }
    const result = applyExorcism(state.code, spirit, state.spirits);
    if (result.ok) set({ code: result.code, ...derive(result.spirits) });
    return result;
  },

  markExorcised: (id) =>
    set((state) => {
      if (!state.spirits.some((s) => s.id === id)) return state;
      const spirits = state.spirits.map((s) =>
        s.id === id ? { ...s, isExorcised: true } : s,
      );
      return derive(spirits);
    }),

  reset: () => set({ ...initialState }),
}));
