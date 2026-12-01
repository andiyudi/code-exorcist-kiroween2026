import { describe, expect, it } from 'vitest';
import { colors, contrastRatio, requiredPairs } from './tokens';

describe('gothic theme tokens (Requirement 4.1)', () => {
  it('computes known contrast ratios', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
  });

  it.each(requiredPairs)('%s on %s meets %d:1', (fg, bg, min) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(min);
  });
});
