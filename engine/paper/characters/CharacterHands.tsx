/** Articulated hands: palm + 4 two-segment fingers + thumb, reusable poses. Hand space: wrist at origin, fingers toward +x, thumb toward +y (flip for the other side). Units: head heights. */
import React from 'react';
import type {DesignV2} from './CharacterAnatomy';

export type HandPose = 'relaxed' | 'point' | 'open' | 'fist' | 'grip' | 'phone' | 'shake' | 'type' | 'doc';
type F = [number, number]; // [base curl, tip curl] in degrees
const POSES: Record<HandPose, {f: [F, F, F, F]; spread: number; thumb: [number, number]; prop?: 'phone' | 'doc'}> = {
  relaxed: {f: [[22, 25], [26, 28], [30, 30], [34, 32]], spread: 3, thumb: [38, 15]},
  point: {f: [[0, 0], [100, 95], [105, 95], [108, 95]], spread: 2, thumb: [75, 35]},
  open: {f: [[2, 4], [0, 2], [2, 4], [6, 6]], spread: 8, thumb: [58, 6]},
  fist: {f: [[105, 100], [108, 100], [110, 100], [112, 100]], spread: 0, thumb: [80, 45]},
  grip: {f: [[72, 62], [75, 64], [78, 66], [80, 68]], spread: 1, thumb: [35, 20]},
  phone: {f: [[65, 50], [68, 52], [70, 55], [72, 56]], spread: 1, thumb: [30, 12], prop: 'phone'},
  shake: {f: [[12, 10], [10, 8], [12, 10], [14, 12]], spread: 1, thumb: [85, 10]},
  type: {f: [[38, 35], [40, 36], [42, 38], [44, 40]], spread: 4, thumb: [45, 20]},
  doc: {f: [[60, 45], [62, 46], [64, 48], [66, 50]], spread: 1, thumb: [25, 8], prop: 'doc'},
};
const rad = (d: number) => (d * Math.PI) / 180;

export const Hand: React.FC<{d: DesignV2; pose: HandPose; x: number; y: number; angle: number; px: number; flip?: boolean; back?: boolean}> = ({d, pose, x, y, angle, px, flip, back}) => {
  const c = d.palette, P = POSES[pose];
  // Back-of-hand view: a curl folds the finger toward the palm, so its visible length shortens (cos)
  // and a curled finger ends in a rounded knuckle nub instead of a long segment.
  const finger = (i: number) => {
    const by = -0.045 + i * 0.03, bx = 0.135 - Math.abs(i - 1.3) * 0.009;
    const a0 = rad((i - 1.5) * P.spread);
    const l1 = [0.07, 0.078, 0.074, 0.06][i], l2 = [0.055, 0.06, 0.058, 0.048][i];
    const k1 = rad(P.f[i][0]), k2 = rad(P.f[i][0] + P.f[i][1]);
    const v1 = Math.max(0.016, l1 * Math.cos(Math.min(k1, rad(88)))), v2 = k2 > rad(95) ? 0 : Math.max(0.0, l2 * Math.cos(k2));
    const p1: [number, number] = [bx + Math.cos(a0) * v1, by + Math.sin(a0) * v1];
    const p2: [number, number] = [p1[0] + Math.cos(a0) * v2, p1[1] + Math.sin(a0) * v2];
    return v2 > 0.004 ? `M${bx},${by} L${p1[0]},${p1[1]} L${p2[0]},${p2[1]}` : `M${bx},${by} L${p1[0]},${p1[1]}`;
  };
  const ta = rad(P.thumb[0]), tb = rad(P.thumb[0] + P.thumb[1]);
  const t1: [number, number] = [0.05 + Math.cos(ta * 0.8) * 0.055, 0.045 + Math.sin(ta * 0.8) * 0.035];
  const t2: [number, number] = [t1[0] + Math.cos(tb * 0.7) * 0.045, t1[1] + Math.sin(tb * 0.7) * 0.03];
  const thumb = `M0.04,0.035 L${t1[0]},${t1[1]} L${t2[0]},${t2[1]}`;
  const fingers = [0, 1, 2, 3].map(finger);
  const s = px;
  const strokeO = 0.052, strokeI = 0.034;
  const drawF = (dd: string, k: string | number) => (<g key={k}><path d={dd} fill="none" stroke={c.ink} strokeWidth={strokeO} strokeLinecap="round" strokeLinejoin="round" /><path d={dd} fill="none" stroke={c.skin} strokeWidth={strokeI} strokeLinecap="round" strokeLinejoin="round" /></g>);
  const behind = back ? fingers : [], front = back ? [] : fingers;
  return (<g transform={`translate(${x},${y}) rotate(${(angle * 180) / Math.PI}) scale(${s},${flip ? -s : s})`}>
    {P.prop === 'doc' && <g transform="translate(0.1,-0.02) rotate(-10)"><rect x={-0.04} y={-0.5} width={0.4} height={0.52} fill="#FBF7EE" stroke={c.ink} strokeWidth={0.014} /><path d="M0.01,-0.42 h0.3 M0.01,-0.36 h0.3 M0.01,-0.3 h0.22 M0.01,-0.24 h0.3 M0.01,-0.18 h0.26" stroke={c.ink} strokeWidth={0.008} /></g>}
    {behind.map(drawF)}
    {P.prop === 'phone' && <g transform="translate(0.12,-0.01) rotate(-75)"><rect x={-0.035} y={-0.06} width={0.07} height={0.13} rx={0.012} fill="#202326" stroke={c.ink} strokeWidth={0.01} /><rect x={-0.027} y={-0.05} width={0.054} height={0.105} rx={0.006} fill="#6FA7C9" /></g>}
    <path d="M-0.005,-0.05 C0.05,-0.062 0.11,-0.06 0.14,-0.05 C0.15,-0.01 0.15,0.03 0.135,0.05 C0.1,0.065 0.04,0.06 -0.005,0.045 Z" fill={c.skin} stroke={c.ink} strokeWidth={0.012} strokeLinejoin="round" />
    {drawF(thumb, 'thumb')}
    {front.map(drawF)}
    <path d="M0.02,0.0 C0.06,0.01 0.09,0.0 0.11,-0.012" fill="none" stroke={c.skinShade} strokeWidth={0.008} />
  </g>);
};
export const HAND_POSES = Object.keys(POSES) as HandPose[];
