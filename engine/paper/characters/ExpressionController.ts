/**
 * Expressions are built from coordinated facial controls (brows, lids, cheeks, mouth, gaze),
 * never by scaling eyes or randomising the mouth. Blend any two with mixExpr().
 */
export type Expr = {
  browY: number; browIn: number; browOut: number; browAsym: number; // + = up (head units ×0.01)
  lidTop: number;  // 0 normal, + heavier/closing, − wider (white above iris)
  lidBot: number;  // 0..1 lower-lid squint
  cheek: number;   // 0..1 cheek raise (smile)
  gazeX: number; gazeY: number; pupil: number; // gaze −1..1, pupil scale
  mW: number;      // mouth half-width factor (1 = rest)
  open: number;    // 0..1 jaw/lip opening
  corner: number;  // −1..1 mouth corners (sad..smile)
  asym: number;    // −1..1 one-sided corner (smirk)
  press: number;   // 0..1 pressed lips
  teeth: 0 | 1 | 2; // none, upper, both
  flare: number;   // nostril flare 0..1
};
const Z: Expr = {browY: 0, browIn: 0, browOut: 0, browAsym: 0, lidTop: 0, lidBot: 0, cheek: 0, gazeX: 0, gazeY: 0, pupil: 1, mW: 1, open: 0, corner: 0, asym: 0, press: 0, teeth: 0, flare: 0};
const E = (o: Partial<Expr>): Expr => ({...Z, ...o});

export const EXPRESSIONS = {
  neutral: E({}),
  thinking: E({browAsym: 3, browIn: 1, gazeX: -0.5, gazeY: -0.6, press: 0.5, asym: -0.3, mW: 0.85}),
  confident: E({browY: -0.5, lidTop: 0.28, asym: 0.55, corner: 0.2, mW: 1.0, cheek: 0.2}),
  happy: E({cheek: 1, lidBot: 0.45, corner: 0.85, open: 0.35, teeth: 1, mW: 1.2, browY: 1}),
  surprised: E({browY: 4, browIn: 1, lidTop: -0.35, open: 0.45, mW: 0.6, pupil: 0.9}),
  shocked: E({browY: 5, browIn: 2.5, lidTop: -0.55, pupil: 0.7, open: 0.95, mW: 0.75, teeth: 1, corner: -0.2}),
  angry: E({browY: -1.5, browIn: -4, browOut: 1, lidTop: 0.15, lidBot: 0.3, corner: -0.35, open: 0.28, teeth: 2, mW: 1.05, flare: 1}),
  worried: E({browIn: 3.5, browOut: -1.5, lidTop: 0.05, corner: -0.3, open: 0.1, mW: 0.9, gazeX: 0.3}),
  sad: E({browIn: 3, browOut: -2, lidTop: 0.4, gazeY: 0.6, corner: -0.55, mW: 0.9}),
  suspicious: E({browAsym: -3, browIn: -1.5, lidTop: 0.45, lidBot: 0.4, gazeX: 0.75, press: 0.6, asym: -0.35, corner: -0.1, mW: 0.85}),
  fearful: E({browIn: 4.5, browY: 2.5, browOut: -1, lidTop: -0.4, pupil: 0.75, open: 0.4, mW: 1.15, corner: -0.35, teeth: 2}),
  determined: E({browIn: -3, browY: -1, lidTop: 0.18, lidBot: 0.25, press: 1, corner: -0.08, mW: 0.95, flare: 0.4}),
} satisfies Record<string, Expr>;
export type ExprName = keyof typeof EXPRESSIONS;

export function mixExpr(a: Expr, b: Expr, t: number): Expr {
  const o = {...a};
  for (const k of Object.keys(a) as (keyof Expr)[]) (o as Record<string, number>)[k] = (a[k] as number) + ((b[k] as number) - (a[k] as number)) * t;
  o.teeth = (t < 0.5 ? a.teeth : b.teeth);
  return o;
}
