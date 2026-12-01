/**
 * Detailed editorial human head (Victor Hale v2 draft). Drawn in head units
 * (crown→chin = 1, origin = head centre, SVG y down). Views: front, q3 (three-quarter),
 * side (profile), back — all facing screen-right; mirror with scale(-1,1) for left.
 * Every feature is driven by the Expr controls (ExpressionController.ts).
 */
import React from 'react';
import type {DesignV2} from './CharacterAnatomy';
import type {Expr} from './ExpressionController';

export type HeadView = 'front' | 'q3' | 'side' | 'back';
type P = {d: DesignV2; e: Expr; id: string};
const W = 0.016; // main ink width (head units)

// ---------- features ----------
function Eye({d, e, cx, cy, s, k, id}: P & {cx: number; cy: number; s: 1 | -1; k: number}) {
  // s: +1 eye on screen right (outer corner to the right), k: horizontal foreshortening
  const c = d.palette, ew = 0.068 * k, eh = 0.03;
  const ht = Math.max(0.004, eh * (1 - e.lidTop)), hb = Math.max(0.003, eh * 0.72 * (1 - e.lidBot) - e.cheek * 0.006);
  const shape = `M${-ew},0.003 C${-ew * 0.45},${-ht * 1.65} ${ew * 0.5},${-ht * 1.6} ${ew},${-0.002} C${ew * 0.5},${hb * 1.45} ${-ew * 0.45},${hb * 1.45} ${-ew},0.003 Z`;
  const gx = e.gazeX * 0.028 * s * (s === 1 ? 1 : -1) * k, gy = e.gazeY * 0.014;
  const r = 0.025;
  return (<g transform={`translate(${cx},${cy}) scale(${s},1)`}>
    <clipPath id={`${id}-c`}><path d={shape} /></clipPath>
    <path d={shape} fill="#FBF8F2" />
    <g clipPath={`url(#${id}-c)`}>
      <circle cx={gx * s} cy={gy} r={r} fill={c.iris} stroke={c.ink} strokeWidth={0.005} />
      <circle cx={gx * s} cy={gy} r={0.011 * e.pupil} fill={c.ink} />
      <circle cx={gx * s - 0.008} cy={gy - 0.009} r={0.0055} fill="#fff" />
      <path d={`M${-ew},${-ht * 1.2} L${ew},${-ht * 1.2} L${ew},${-ht * 0.55} C0,${-ht * 1.15} ${-ew * 0.5},${-ht * 0.6} ${-ew},${-ht * 0.4} Z`} fill={c.skinShade} opacity={0.25} />
    </g>
    {/* upper lid line + outer lash flick, crease, lower lid, age line */}
    <path d={`M${-ew},0.003 C${-ew * 0.45},${-ht * 1.65} ${ew * 0.5},${-ht * 1.6} ${ew},${-0.002} l0.012,-0.006`} fill="none" stroke={c.ink} strokeWidth={0.013} strokeLinecap="round" />
    <path d={`M${-ew * 0.7},${-ht * 1.6 - 0.018 + e.lidTop * 0.012} C${-ew * 0.2},${-ht * 2.1 - 0.02} ${ew * 0.5},${-ht * 1.9 - 0.016} ${ew * 0.95},${-ht * 0.9 - 0.012}`} fill="none" stroke={c.skinShade} strokeWidth={0.007} strokeLinecap="round" />
    <path d={`M${-ew * 0.6},${hb * 1.1} C${-ew * 0.2},${hb * 1.5} ${ew * 0.4},${hb * 1.45} ${ew * 0.85},${hb * 0.6}`} fill="none" stroke={c.ink} strokeWidth={0.005} opacity={0.6} />
    <path d={`M${-ew * 0.4},${hb * 1.4 + 0.022 - e.cheek * 0.01} Q${ew * 0.1},${hb * 1.4 + 0.034 - e.cheek * 0.014} ${ew * 0.7},${hb * 1.4 + 0.02 - e.cheek * 0.01}`} fill="none" stroke={c.skinShade} strokeWidth={0.006} strokeLinecap="round" />
  </g>);
}

function Brow({d, e, x0, x1, y, s}: {d: DesignV2; e: Expr; x0: number; x1: number; y: number; s: 1 | -1}) {
  // x0 inner, x1 outer (screen coords); s = +1 for the screen-right brow
  const asym = s === 1 ? e.browAsym : 0;
  const yi = y - (e.browY + e.browIn + asym) * 0.01, yo = y - (e.browY + e.browOut + asym) * 0.01;
  const xp = x0 + (x1 - x0) * 0.62, yp = yi + (yo - yi) * 0.62 - 0.014 + Math.max(0, e.browIn) * 0.002;
  return <path d={`M${x0},${yi - 0.017} Q${xp - (x1 - x0) * 0.2},${yp - 0.02} ${xp},${yp - 0.013} Q${x1 - (x1 - x0) * 0.12},${yo - 0.006} ${x1},${yo + 0.004} Q${xp},${yp + 0.006} ${x0 + (x1 - x0) * 0.25},${yi + 0.012} Q${x0 - 0.004},${yi + 0.014} ${x0},${yi - 0.017} Z`}
    fill={d.palette.brow} stroke={d.palette.ink} strokeWidth={0.004} strokeLinejoin="round" />;
}

function Mouth({d, e, cx, cy, wl, wr, id}: {d: DesignV2; e: Expr; cx: number; cy: number; wl: number; wr: number; id: string}) {
  const c = d.palette, m = e.mW;
  const L = -wl * m, R = wr * m;
  const yl = -e.corner * 0.03 + e.asym * 0.008, yr = -e.corner * 0.03 - e.asym * 0.032;
  const mid = 0.004 + e.corner * 0.014;
  const g = `translate(${cx},${cy + e.open * 0.015})`;
  if (e.open < 0.08) {
    return (<g transform={g}>
      <path d={`M${L * 0.9},${-0.02} Q${L * 0.2},${-0.03} 0,${-0.022} Q${R * 0.2},${-0.03} ${R * 0.9},${-0.02}`} fill="none" stroke={c.skinShade} strokeWidth={0.006} opacity={0.7} />
      <path d={`M${L},${yl} C${L * 0.4},${mid} ${R * 0.4},${mid} ${R},${yr}`} fill="none" stroke={c.ink} strokeWidth={0.013 + e.press * 0.006} strokeLinecap="round" />
      <path d={`M${L * 0.42},${0.036 - e.press * 0.008} Q0,${0.05 - e.press * 0.008} ${R * 0.42},${0.036 - e.press * 0.008}`} fill="none" stroke={c.lip} strokeWidth={0.011} strokeLinecap="round" opacity={0.8} />
      {e.corner > 0.3 && <><path d={`M${L - 0.008},${yl - 0.012} q-0.01,0.012 0,0.026`} fill="none" stroke={c.skinShade} strokeWidth={0.006} /><path d={`M${R + 0.008},${yr - 0.012} q0.01,0.012 0,0.026`} fill="none" stroke={c.skinShade} strokeWidth={0.006} /></>}
    </g>);
  }
  const up = -0.012 - e.open * 0.012 + e.corner * 0.006, lo = 0.02 + e.open * 0.105 - e.corner * 0.02;
  const shape = `M${L},${yl} C${L * 0.45},${up} ${R * 0.45},${up} ${R},${yr} C${R * 0.5},${lo} ${L * 0.5},${lo} ${L},${yl} Z`;
  return (<g transform={g}>
    <clipPath id={`${id}-m`}><path d={shape} /></clipPath>
    <path d={shape} fill="#3B1714" />
    <g clipPath={`url(#${id}-m)`}>
      {e.teeth >= 1 && <rect x={L} y={up - 0.03} width={R - L} height={0.052} fill="#F4F0E6" />}
      {e.teeth >= 2 && <rect x={L} y={lo - 0.045} width={R - L} height={0.04} fill="#EAE4D6" />}
      {e.open > 0.5 && <ellipse cx={0} cy={lo * 0.85} rx={(R - L) * 0.28} ry={0.03} fill="#B5534A" />}
    </g>
    <path d={shape} fill="none" stroke={c.ink} strokeWidth={0.012} strokeLinejoin="round" />
    <path d={`M${L * 0.4},${lo * 0.75 + 0.028} Q0,${lo * 0.75 + 0.04} ${R * 0.4},${lo * 0.75 + 0.028}`} fill="none" stroke={c.lip} strokeWidth={0.01} strokeLinecap="round" opacity={0.8} />
  </g>);
}

// ---------- hair (swept-back, silver temples, front wave) ----------
function HairFront({d}: {d: DesignV2}) {
  const c = d.palette;
  return (<g stroke={c.ink} strokeWidth={W} strokeLinejoin="round">
    <path d="M-0.352,-0.02 C-0.4,-0.3 -0.3,-0.56 -0.04,-0.585 C0.22,-0.605 0.41,-0.45 0.37,-0.06 L0.335,-0.15 C0.33,-0.25 0.28,-0.31 0.2,-0.33 C0.1,-0.355 -0.02,-0.33 -0.11,-0.37 C-0.2,-0.33 -0.29,-0.27 -0.315,-0.13 Z" fill={c.hair} />
    <path d="M-0.15,-0.37 C-0.06,-0.5 0.16,-0.5 0.29,-0.37 C0.15,-0.43 0.0,-0.425 -0.15,-0.37 Z" fill={c.hairMid} strokeWidth={0.009} />
    <path d="M-0.352,-0.02 C-0.372,-0.13 -0.355,-0.22 -0.318,-0.27 L-0.3,-0.12 Z" fill={c.hairSilver} strokeWidth={0.008} />
    <path d="M0.37,-0.06 C0.39,-0.15 0.375,-0.24 0.34,-0.28 L0.325,-0.14 Z" fill={c.hairSilver} strokeWidth={0.008} />
    <g fill="none" stroke={c.hairSilver} strokeWidth={0.006} opacity={0.75}><path d="M-0.25,-0.42 C-0.1,-0.53 0.1,-0.54 0.25,-0.47" /><path d="M-0.28,-0.33 C-0.2,-0.45 -0.05,-0.5 0.1,-0.5" /></g>
  </g>);
}

// ---------- views ----------
function Front({d, e, id}: P) {
  const c = d.palette;
  const outline = 'M-0.34,-0.08 C-0.36,-0.36 -0.2,-0.5 0,-0.5 C0.2,-0.5 0.36,-0.36 0.34,-0.08 C0.345,0.1 0.33,0.24 0.27,0.34 C0.22,0.42 0.14,0.47 0.075,0.49 L-0.075,0.49 C-0.14,0.47 -0.22,0.42 -0.27,0.34 C-0.33,0.24 -0.345,0.1 -0.34,-0.08 Z';
  return (<g>
    {[-1, 1].map((s) => <g key={s} transform={`scale(${s},1)`}><path d="M0.335,-0.06 C0.41,-0.09 0.43,0.07 0.345,0.13" fill={c.skin} stroke={c.ink} strokeWidth={W} /><path d="M0.35,-0.02 C0.385,-0.02 0.385,0.06 0.355,0.08" fill="none" stroke={c.skinShade} strokeWidth={0.008} /></g>)}
    <path d={outline} fill={c.skin} />
    <path d="M0.3,-0.02 C0.33,0.14 0.3,0.3 0.2,0.42 C0.15,0.465 0.1,0.485 0.075,0.49 L0.05,0.47 C0.14,0.38 0.2,0.25 0.24,0.08 Z" fill={c.skinShade} opacity={0.5} />
    <path d="M-0.22,0.06 C-0.2,0.12 -0.17,0.15 -0.13,0.16" fill="none" stroke={c.skinShade} strokeWidth={0.007} />
    <path d={outline} fill="none" stroke={c.ink} strokeWidth={W} strokeLinejoin="round" />
    {d.head.chinCleft && <path d="M0,0.44 L0,0.475" stroke={c.skinShade} strokeWidth={0.008} strokeLinecap="round" />}
    {/* nasolabial folds (age) */}
    {[-1, 1].map((s) => <path key={s} d={`M${s * (0.075 + e.cheek * 0.01)},${0.15 - e.cheek * 0.015} C${s * (0.11 + e.cheek * 0.02)},${0.2} ${s * (0.12 + e.cheek * 0.02)},${0.25} ${s * (0.115 + e.mW * 0.005)},${0.29}`} fill="none" stroke={c.skinShade} strokeWidth={0.008} strokeLinecap="round" />)}
    {/* nose */}
    <path d="M-0.022,-0.05 C-0.03,0.02 -0.04,0.08 -0.045,0.115" fill="none" stroke={c.skinShade} strokeWidth={0.008} strokeLinecap="round" />
    <path d={`M${-0.062 - e.flare * 0.008},0.13 C${-0.075 - e.flare * 0.01},0.115 -0.068,0.095 -0.05,0.093 M${0.062 + e.flare * 0.008},0.13 C${0.075 + e.flare * 0.01},0.115 0.068,0.095 0.05,0.093`} fill="none" stroke={c.ink} strokeWidth={0.009} strokeLinecap="round" />
    <path d={`M${-0.062 - e.flare * 0.008},0.13 C-0.05,0.165 -0.02,0.168 0,0.162 C0.02,0.168 0.05,0.165 ${0.062 + e.flare * 0.008},0.13`} fill="none" stroke={c.ink} strokeWidth={0.011} strokeLinecap="round" />
    <ellipse cx={-0.028} cy={0.149} rx={0.012 + e.flare * 0.004} ry={0.006} fill={c.ink} opacity={0.75} /><ellipse cx={0.028} cy={0.149} rx={0.012 + e.flare * 0.004} ry={0.006} fill={c.ink} opacity={0.75} />
    <Eye d={d} e={e} id={`${id}-el`} cx={-0.135} cy={-0.025} s={-1} k={1} />
    <Eye d={d} e={e} id={`${id}-er`} cx={0.135} cy={-0.025} s={1} k={1} />
    <Brow d={d} e={e} x0={-0.05} x1={-0.228} y={-0.105} s={-1} />
    <Brow d={d} e={e} x0={0.05} x1={0.228} y={-0.105} s={1} />
    <Mouth d={d} e={e} id={id} cx={0} cy={0.285} wl={0.092} wr={0.092} />
    <HairFront d={d} />
  </g>);
}

function Q3({d, e, id}: P) {
  const c = d.palette;
  const outline = 'M-0.33,-0.1 C-0.36,-0.38 -0.18,-0.5 0.02,-0.5 C0.22,-0.5 0.36,-0.37 0.355,-0.12 C0.36,-0.04 0.372,0.02 0.362,0.07 C0.355,0.2 0.32,0.32 0.25,0.42 C0.21,0.47 0.15,0.495 0.1,0.495 C0,0.49 -0.12,0.44 -0.2,0.33 C-0.26,0.26 -0.29,0.2 -0.3,0.12 C-0.33,0.05 -0.335,-0.03 -0.33,-0.1 Z';
  return (<g>
    <path d={outline} fill={c.skin} />
    <path d="M-0.33,-0.1 C-0.335,-0.03 -0.33,0.05 -0.3,0.12 C-0.29,0.2 -0.26,0.26 -0.2,0.33 C-0.12,0.44 0,0.49 0.08,0.494 C0.0,0.44 -0.08,0.36 -0.12,0.24 C-0.16,0.12 -0.2,0.0 -0.24,-0.12 Z" fill={c.skinShade} opacity={0.42} />
    <path d={outline} fill="none" stroke={c.ink} strokeWidth={W} strokeLinejoin="round" />
    {/* near ear (character's right) */}
    <path d="M-0.2,-0.04 C-0.29,-0.08 -0.31,0.1 -0.2,0.14 C-0.18,0.12 -0.17,0.0 -0.2,-0.04 Z" fill={c.skin} stroke={c.ink} strokeWidth={W} />
    <path d="M-0.215,0.0 C-0.26,0.0 -0.26,0.07 -0.21,0.09" fill="none" stroke={c.skinShade} strokeWidth={0.008} />
    {d.head.chinCleft && <path d="M0.11,0.445 L0.115,0.48" stroke={c.skinShade} strokeWidth={0.008} strokeLinecap="round" />}
    <path d={`M${0.03 - e.cheek * 0.01},${0.15 - e.cheek * 0.015} C${-0.0},0.21 ${-0.01},0.25 ${0.0},0.29`} fill="none" stroke={c.skinShade} strokeWidth={0.008} strokeLinecap="round" />
    {/* nose in three-quarter: bridge + tip breaking the cheek line */}
    <path d={`M0.1,-0.06 C0.13,0.0 0.18,0.08 0.22,0.135 C0.215,0.16 0.19,0.172 0.16,0.166 C0.14,0.172 0.11,0.17 ${0.085 - e.flare * 0.008},0.15 C0.072,0.13 0.08,0.11 0.1,0.105`} fill={c.skin} stroke={c.ink} strokeWidth={0.011} strokeLinejoin="round" strokeLinecap="round" />
    <ellipse cx={0.125} cy={0.155} rx={0.012 + e.flare * 0.004} ry={0.006} fill={c.ink} opacity={0.7} />
    <Eye d={d} e={e} id={`${id}-el`} cx={-0.045} cy={-0.025} s={-1} k={1} />
    <Eye d={d} e={e} id={`${id}-er`} cx={0.225} cy={-0.028} s={1} k={0.72} />
    <Brow d={d} e={e} x0={0.06} x1={-0.13} y={-0.105} s={-1} />
    <Brow d={d} e={e} x0={0.14} x1={0.3} y={-0.11} s={1} />
    <Mouth d={d} e={e} id={id} cx={0.125} cy={0.285} wl={0.1} wr={0.066} />
    <g stroke={c.ink} strokeWidth={W} strokeLinejoin="round">
      <path d="M-0.34,0.0 C-0.42,-0.3 -0.27,-0.58 0.0,-0.585 C0.25,-0.6 0.42,-0.43 0.365,-0.13 L0.33,-0.19 C0.31,-0.28 0.24,-0.33 0.16,-0.34 C0.06,-0.35 -0.04,-0.33 -0.1,-0.36 C-0.16,-0.3 -0.2,-0.2 -0.205,-0.06 L-0.26,-0.06 C-0.29,-0.02 -0.31,0.03 -0.32,0.07 Z" fill={c.hair} />
      <path d="M-0.08,-0.37 C0.02,-0.49 0.2,-0.48 0.3,-0.36 C0.18,-0.42 0.05,-0.42 -0.08,-0.37 Z" fill={c.hairMid} strokeWidth={0.009} />
      <path d="M-0.205,-0.06 C-0.21,-0.16 -0.19,-0.24 -0.15,-0.29 L-0.26,-0.2 C-0.28,-0.14 -0.27,-0.09 -0.26,-0.06 Z" fill={c.hairSilver} strokeWidth={0.008} />
      <g fill="none" stroke={c.hairSilver} strokeWidth={0.006} opacity={0.75}><path d="M-0.2,-0.44 C-0.05,-0.54 0.12,-0.54 0.26,-0.46" /><path d="M-0.3,-0.25 C-0.25,-0.4 -0.1,-0.48 0.05,-0.5" /></g>
    </g>
  </g>);
}

function Side({d, e, id}: P) {
  const c = d.palette;
  const outline = 'M-0.33,-0.05 C-0.36,-0.35 -0.15,-0.52 0.08,-0.5 C0.26,-0.48 0.36,-0.36 0.37,-0.18 C0.375,-0.1 0.365,-0.07 0.388,-0.05 C0.395,-0.02 0.385,0.0 0.402,0.04 L0.472,0.14 C0.462,0.165 0.432,0.172 0.402,0.165 C0.398,0.19 0.412,0.22 0.407,0.245 C0.398,0.262 0.392,0.272 0.402,0.292 C0.396,0.322 0.372,0.33 0.372,0.36 C0.392,0.42 0.372,0.47 0.332,0.49 C0.25,0.502 0.15,0.47 0.07,0.42 C0.0,0.37 -0.04,0.3 -0.06,0.24 L-0.1,0.2 C-0.22,0.16 -0.32,0.1 -0.33,-0.05 Z';
  const oy = e.open * 0.06;
  return (<g>
    <path d={outline} fill={c.skin} />
    <path d="M0.07,0.42 C0.0,0.37 -0.04,0.3 -0.06,0.24 L-0.1,0.2 C-0.05,0.18 0.05,0.3 0.2,0.36 C0.26,0.38 0.3,0.44 0.33,0.49 C0.25,0.5 0.15,0.47 0.07,0.42 Z" fill={c.skinShade} opacity={0.5} />
    <path d={outline} fill="none" stroke={c.ink} strokeWidth={W} strokeLinejoin="round" />
    {/* profile mouth: corner moves with expression, lower jaw opens */}
    {e.open > 0.08 ? <path d={`M0.4,0.262 L${0.34},${0.272 - e.corner * 0.03} L0.39,${0.29 + oy} Z`} fill="#3B1714" stroke={c.ink} strokeWidth={0.01} strokeLinejoin="round" />
      : <path d={`M0.4,0.268 Q0.37,${0.272 - e.corner * 0.012} 0.335,${0.275 - e.corner * 0.035 - e.asym * 0.02}`} fill="none" stroke={c.ink} strokeWidth={0.012} strokeLinecap="round" />}
    <path d={`M0.4,0.15 C0.37,0.18 0.34,0.22 0.33,0.27`} fill="none" stroke={c.skinShade} strokeWidth={0.008} />
    <path d={`M0.43,0.15 C0.415,0.135 ${0.395 - e.flare * 0.01},0.13 0.39,0.15`} fill="none" stroke={c.ink} strokeWidth={0.009} />
    <Eye d={d} e={e} id={`${id}-es`} cx={0.31} cy={-0.03} s={1} k={0.55} />
    <Brow d={d} e={e} x0={0.37} x1={0.24} y={-0.105} s={-1} />
    <path d="M-0.02,-0.02 C-0.1,-0.06 -0.13,0.12 -0.03,0.15 C0.0,0.12 0.01,0.03 -0.02,-0.02 Z" fill={c.skin} stroke={c.ink} strokeWidth={W} />
    <path d="M-0.035,0.02 C-0.08,0.02 -0.08,0.09 -0.04,0.1" fill="none" stroke={c.skinShade} strokeWidth={0.008} />
    <g stroke={c.ink} strokeWidth={W} strokeLinejoin="round">
      <path d="M-0.345,0.12 C-0.42,-0.2 -0.25,-0.6 0.1,-0.585 C0.3,-0.58 0.41,-0.45 0.38,-0.22 L0.34,-0.27 C0.3,-0.34 0.22,-0.35 0.15,-0.33 C0.1,-0.25 0.08,-0.15 0.06,-0.06 L0.02,-0.06 C-0.05,-0.08 -0.1,-0.04 -0.12,0.03 C-0.16,0.1 -0.2,0.16 -0.24,0.2 Z" fill={c.hair} />
      <path d="M0.06,-0.06 C0.08,-0.15 0.1,-0.25 0.15,-0.33 L0.0,-0.25 C-0.03,-0.18 -0.02,-0.11 0.02,-0.06 Z" fill={c.hairSilver} strokeWidth={0.008} />
      <g fill="none" stroke={c.hairSilver} strokeWidth={0.006} opacity={0.75}><path d="M0.25,-0.47 C0.05,-0.55 -0.2,-0.45 -0.3,-0.2" /><path d="M0.3,-0.38 C0.1,-0.47 -0.15,-0.38 -0.25,-0.1" /></g>
    </g>
  </g>);
}

function Back({d}: P) {
  const c = d.palette;
  return (<g>
    {[-1, 1].map((s) => <path key={s} transform={`scale(${s},1)`} d="M0.33,-0.04 C0.41,-0.07 0.42,0.08 0.34,0.13" fill={c.skin} stroke={c.ink} strokeWidth={W} />)}
    <path d="M-0.34,-0.08 C-0.36,-0.36 -0.2,-0.5 0,-0.5 C0.2,-0.5 0.36,-0.36 0.34,-0.08 C0.34,0.12 0.3,0.3 0.2,0.42 C0.1,0.47 -0.1,0.47 -0.2,0.42 C-0.3,0.3 -0.34,0.12 -0.34,-0.08 Z" fill={c.skin} stroke={c.ink} strokeWidth={W} />
    <path d="M-0.355,0.05 C-0.42,-0.3 -0.25,-0.6 0,-0.6 C0.25,-0.6 0.42,-0.3 0.355,0.05 C0.33,0.2 0.24,0.3 0.15,0.33 C0.05,0.3 -0.05,0.3 -0.15,0.33 C-0.24,0.3 -0.33,0.2 -0.355,0.05 Z" fill={c.hair} stroke={c.ink} strokeWidth={W} strokeLinejoin="round" />
    <path d="M-0.355,0.05 C-0.36,-0.05 -0.35,-0.12 -0.33,-0.18 L-0.28,0.05 Z M0.355,0.05 C0.36,-0.05 0.35,-0.12 0.33,-0.18 L0.28,0.05 Z" fill={c.hairSilver} stroke={c.ink} strokeWidth={0.008} />
    <g fill="none" stroke={c.hairSilver} strokeWidth={0.006} opacity={0.7}><path d="M-0.2,-0.5 C-0.25,-0.3 -0.2,-0.05 -0.12,0.25" /><path d="M0.05,-0.58 C0.02,-0.3 0.05,0.0 0.08,0.28" /><path d="M0.25,-0.45 C0.28,-0.2 0.24,0.05 0.2,0.24" /></g>
  </g>);
}

export const Head: React.FC<{d: DesignV2; e: Expr; view: HeadView; id: string}> = ({d, e, view, id}) =>
  view === 'front' ? <Front d={d} e={e} id={id} /> : view === 'q3' ? <Q3 d={d} e={e} id={id} /> : view === 'side' ? <Side d={d} e={e} id={id} /> : <Back d={d} e={e} id={id} />;

/** Pick the head drawing for a facing angle θ (0 = camera, 90° = screen-right, 180 = away). */
export function headViewFor(theta: number): {view: HeadView; mirror: boolean} {
  let a = ((theta % 360) + 360) % 360; const mirror = a > 180; if (mirror) a = 360 - a;
  return {view: a < 22 ? 'front' : a < 67 ? 'q3' : a < 135 ? 'side' : 'back', mirror};
}
