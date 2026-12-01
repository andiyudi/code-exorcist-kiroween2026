import { describe, expect, it, vi } from 'vitest';
import { cursedSamples } from './cursedSamples';
import { scanCode } from '../lib/localScanner';
import { applyExorcism } from '../lib/patcher';

const localDetected = new Set(['js-async-bug', 'sql-injection']);

describe('cursed sample presets end-to-end', () => {
  it('has 4 presets', () => {
    expect(cursedSamples).toHaveLength(4);
  });

  for (const sample of cursedSamples) {
    it(`${sample.id}: scans and exorcises without errors`, () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        const result = scanCode(sample.code, sample.language);
        // The offline scanner only covers syntax/anti-patterns; logic bugs (off-by-one,
        // stale React state) are found by the AI endpoint, so zero local spirits is valid there.
        if (localDetected.has(sample.id)) {
          expect(result.spirits.length).toBeGreaterThan(0);
          expect(result.purityScore).toBeLessThan(100);
        } else {
          expect(result.purityScore).toBe(100);
        }

        let code = sample.code;
        let spirits = result.spirits;
        for (const id of result.spirits.map((s) => s.id)) {
          const spirit = spirits.find((s) => s.id === id)!;
          const patched = applyExorcism(code, spirit, spirits);
          expect(patched.ok).toBe(true);
          if (patched.ok) {
            code = patched.code;
            spirits = patched.spirits;
          }
        }
        expect(spirits.every((s) => s.isExorcised)).toBe(true);
        expect(errorSpy).not.toHaveBeenCalled();
        expect(warnSpy).not.toHaveBeenCalled();
      } finally {
        errorSpy.mockRestore();
        warnSpy.mockRestore();
      }
    });
  }
});

