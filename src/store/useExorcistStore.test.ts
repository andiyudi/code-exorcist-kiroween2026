import { beforeEach, describe, expect, it } from 'vitest';
import {
  calculatePurityScore,
  getLearnedConcepts,
  useExorcistStore,
} from './useExorcistStore';
import type { DetectedSpirit } from '../types/exorcist';

function spirit(over: Partial<DetectedSpirit> = {}): DetectedSpirit {
  return {
    id: 'a',
    archetype: 'SYNTAX_SPECTER',
    title: 't',
    severity: 'LOW',
    lineStart: 1,
    lineEnd: 1,
    beginnerExplanation: 'e',
    conceptTag: 'Concept A',
    hint: 'h',
    originalSnippet: 'x',
    exorcisedSnippet: 'y',
    isExorcised: false,
    ...over,
  };
}

describe('calculatePurityScore', () => {
  it('is 100 with no spirits', () => {
    expect(calculatePurityScore([])).toBe(100);
  });

  it('is 0 when nothing is exorcised', () => {
    expect(calculatePurityScore([spirit(), spirit({ id: 'b', severity: 'CRITICAL' })])).toBe(0);
  });

  it('is 100 when all are exorcised', () => {
    expect(
      calculatePurityScore([
        spirit({ isExorcised: true }),
        spirit({ id: 'b', severity: 'CRITICAL', isExorcised: true }),
      ]),
    ).toBe(100);
  });

  it('weights by severity (LOW=1, MEDIUM=2, CRITICAL=4)', () => {
    const spirits = [
      spirit({ id: 'a', severity: 'LOW', isExorcised: true }),
      spirit({ id: 'b', severity: 'CRITICAL' }),
      spirit({ id: 'c', severity: 'MEDIUM', isExorcised: true }),
    ];
    // 3 of 7 -> 43
    expect(calculatePurityScore(spirits)).toBe(43);
  });
});

describe('getLearnedConcepts', () => {
  it('returns unique tags of exorcised spirits only', () => {
    const spirits = [
      spirit({ id: 'a', conceptTag: 'X', isExorcised: true }),
      spirit({ id: 'b', conceptTag: 'X', isExorcised: true }),
      spirit({ id: 'c', conceptTag: 'Y', isExorcised: false }),
      spirit({ id: 'd', conceptTag: 'Z', isExorcised: true }),
    ];
    expect(getLearnedConcepts(spirits)).toEqual(['X', 'Z']);
  });
});

describe('useExorcistStore transitions', () => {
  beforeEach(() => useExorcistStore.getState().reset());

  it('starts empty and pure', () => {
    const s = useExorcistStore.getState();
    expect(s.code).toBe('');
    expect(s.spirits).toEqual([]);
    expect(s.purityScore).toBe(100);
  });

  it('setCode updates editor content', () => {
    useExorcistStore.getState().setCode('let a = 1;');
    expect(useExorcistStore.getState().code).toBe('let a = 1;');
  });

  it('setAnalysis recomputes purity locally and ignores the provided score', () => {
    useExorcistStore.getState().setAnalysis({
      language: 'python',
      purityScore: 99,
      spirits: [spirit({ id: 'a' }), spirit({ id: 'b', conceptTag: 'B' })],
    });
    const s = useExorcistStore.getState();
    expect(s.language).toBe('python');
    expect(s.purityScore).toBe(0);
    expect(s.learnedConcepts).toEqual([]);
  });

  it('markExorcised updates purity and learned concepts until 100%', () => {
    const st = useExorcistStore.getState();
    st.setAnalysis({
      language: 'javascript',
      purityScore: 0,
      spirits: [spirit({ id: 'a', conceptTag: 'A' }), spirit({ id: 'b', conceptTag: 'B' })],
    });

    useExorcistStore.getState().markExorcised('a');
    let s = useExorcistStore.getState();
    expect(s.purityScore).toBe(50);
    expect(s.learnedConcepts).toEqual(['A']);

    useExorcistStore.getState().markExorcised('b');
    s = useExorcistStore.getState();
    expect(s.purityScore).toBe(100);
    expect(s.learnedConcepts).toEqual(['A', 'B']);
  });

  it('markExorcised with unknown id leaves state unchanged', () => {
    useExorcistStore.getState().setAnalysis({
      language: 'javascript',
      purityScore: 0,
      spirits: [spirit({ id: 'a' })],
    });
    const before = useExorcistStore.getState().spirits;
    useExorcistStore.getState().markExorcised('nope');
    expect(useExorcistStore.getState().spirits).toBe(before);
  });

  it('selectSpirit and reset work', () => {
    useExorcistStore.getState().selectSpirit('a');
    expect(useExorcistStore.getState().selectedSpiritId).toBe('a');
    useExorcistStore.getState().setCode('x');
    useExorcistStore.getState().reset();
    expect(useExorcistStore.getState().selectedSpiritId).toBeNull();
    expect(useExorcistStore.getState().code).toBe('');
  });
});
