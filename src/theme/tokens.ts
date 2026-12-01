/**
 * Gothic design tokens. Single source of truth for Tailwind and contrast tests.
 * Every text/background pairing listed in `requiredPairs` must reach WCAG AA.
 */
export const colors = {
  crypt: '#0b0d10', // page background
  tomb: '#14181d', // panels, code blocks
  slab: '#1d232b', // raised surfaces, hover
  bone: '#ece9e4', // primary text
  ash: '#aab3be', // secondary text
  emerald: '#34d399', // primary accent / success
  emeraldDeep: '#065f46', // accent surface (pairs with bone text)
  amber: '#fbbf24', // warnings / medium severity
  blood: '#fb7185', // critical severity
  inkOnAccent: '#06130d', // text on emerald/amber/blood fills
} as const;

export type TokenName = keyof typeof colors;

/** [foreground, background, minimum ratio] */
export const requiredPairs: ReadonlyArray<[TokenName, TokenName, number]> = [
  ['bone', 'crypt', 4.5],
  ['bone', 'tomb', 4.5],
  ['bone', 'slab', 4.5],
  ['ash', 'crypt', 4.5],
  ['ash', 'tomb', 4.5],
  ['ash', 'slab', 4.5],
  ['emerald', 'crypt', 4.5],
  ['emerald', 'tomb', 4.5],
  ['amber', 'tomb', 4.5],
  ['blood', 'tomb', 4.5],
  ['inkOnAccent', 'emerald', 4.5],
  ['inkOnAccent', 'amber', 4.5],
  ['inkOnAccent', 'blood', 4.5],
  ['bone', 'emeraldDeep', 4.5],
  ['emerald', 'crypt', 3], // focus ring / UI component boundary (3:1)
];

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(fg: string, bg: string): number {
  const a = luminance(fg);
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
