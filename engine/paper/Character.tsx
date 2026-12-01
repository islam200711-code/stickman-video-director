/**
 * Character renderer + action controller (SVG, hand-drawn ink editorial style).
 * Same rig for every design; identity comes only from the locked registry
 * (paper_billions/ASSETS/CHARACTERS/characters.json), so a character looks
 * identical in every shot and every episode.
 */
import React from 'react';
import registry from '../../paper_billions/ASSETS/CHARACTERS/characters.json';
import {C} from './style';
import {track, smooth, hash, clamp01} from './timeline';
import type {Action, CharTrack, Expression} from './types';

type Design = {
  name: string; build: {height: number; width: number; head: number};
  hair: {style: string; color: string}; suit: string; shirt: string; tie: string | null; trousers: string; shoes: string;
  accessories: string[]; brows: string;
  face?: {shape?: 'oval' | 'square' | 'round' | 'long'; nose?: 'straight' | 'round' | 'hook'; age?: 'young' | 'mid' | 'old'; chin?: number};
};
export const DESIGNS = (registry as unknown as {characters: Record<string, Design>}).characters;

type Pose = {lean: number; tilt: number; dy: number; dx: number; aF: [number, number]; aB: [number, number]; lF: [number, number]; lB: [number, number]};
const P = (o: Partial<Pose>): Pose => ({lean: 0, tilt: 0, dy: 0, dx: 0, aF: [0.08, 0.15], aB: [-0.06, 0.15], lF: [0.04, 0.02], lB: [-0.04, 0.02], ...o});
const S = Math.sin;

/** Action library. t = seconds since action start, ph = gait phase (walk/run). */
function actionPose(a: Action, t: number, ph: number, seed: number): Pose {
  const br = S(t * 1.6 + seed) * 0.5 + 0.5; // breathing 0..1
  const idle = P({dy: br * 2, tilt: S(t * 0.7 + seed) * 0.03, aF: [0.08 + br * 0.03, 0.18], aB: [-0.06 - br * 0.02, 0.15]});
  const ramp = smooth(t / 0.3);
  const mix = (a0: number, a1: number) => a0 + (a1 - a0) * ramp;
  switch (a) {
    case 'walk': case 'run': {
      const run = a === 'run' ? 1 : 0, amp = 0.42 + run * 0.25;
      const sF = S(ph), sB = S(ph + Math.PI);
      const knee = (p: number) => 0.1 + (0.85 + run * 0.4) * Math.max(0, Math.sin(p + 2.2));
      return P({
        lean: 0.05 + run * 0.22, dy: -Math.abs(Math.cos(ph)) * (5 + run * 6) + 4,
        lF: [amp * sF, knee(ph)], lB: [amp * sB, knee(ph + Math.PI)],
        aF: [-0.36 * sF * (1 + run * 0.6), 0.22 + 0.12 * Math.max(0, -sF) + run * 1.1], aB: [-0.36 * sB * (1 + run * 0.6), 0.22 + 0.12 * Math.max(0, -sB) + run * 1.1],
        tilt: S(ph * 2) * 0.02,
      });
    }
    case 'talk':
      return {...idle, tilt: S(t * 4.2 + seed) * 0.05, aF: [mix(0.08, 0.55 + 0.22 * S(t * 2.7)), mix(0.18, 1.0 + 0.25 * S(t * 3.9))]};
    case 'explain':
      return {...idle, lean: mix(0, 0.04), aF: [mix(0.08, 1.15 + 0.08 * S(t * 2.2)), mix(0.18, 0.35)], tilt: S(t * 2) * 0.03};
    case 'point':
      return {...idle, lean: mix(0, 0.06), aF: [mix(0.08, 1.5), mix(0.18, 0.02)], aB: [mix(-0.06, -0.1), 0.2]};
    case 'argue': {
      const jab = Math.abs(S(t * 8.5));
      return {...idle, lean: mix(0, 0.2 + jab * 0.04), aF: [mix(0.08, 1.25 + jab * 0.18), mix(0.18, 0.15 + jab * 0.3)], aB: [mix(-0.06, 0.35), mix(0.15, 1.7)], tilt: -0.05};
    }
    case 'negotiate': case 'handshake': {
      const pump = a === 'handshake' ? S(t * 9) * 0.08 * clamp01(t - 0.3) : S(t * 2.5) * 0.12;
      return {...idle, lean: mix(0, 0.06), aF: [mix(0.08, 0.95 + pump), mix(0.18, 0.45)]};
    }
    case 'hold-doc':
      return {...idle, aF: [mix(0.08, 0.75), mix(0.18, 1.25)], tilt: 0.08};
    case 'think':
      return {...idle, aF: [mix(0.08, 0.35), mix(0.18, 2.45)], tilt: 0.1};
    case 'shock': {
      const k = smooth(t / 0.18), sh = S(t * 30) * 0.015 * clamp01(1 - t);
      return P({lean: -0.2 * k, dx: -16 * k, dy: -8 * k * clamp01(1 - (t - 0.2) * 2) + br * 2, tilt: -0.08 * k + sh,
        aF: [0.08 + 1.75 * k, 0.15 - 0.7 * k], aB: [-0.06 + 1.55 * k, 0.15 - 0.7 * k], lF: [0.12 * k, 0.1], lB: [-0.15 * k, 0.12]});
    }
    case 'anger': {
      const tr = S(t * 38) * 0.012;
      return {...idle, lean: mix(0, 0.16) + tr, aF: [mix(0.08, 0.25), mix(0.18, 1.85)], aB: [mix(-0.06, 0.15), mix(0.15, 1.85)], tilt: -0.06};
    }
    case 'fear': {
      const tr = S(t * 42) * 0.02;
      return P({lean: mix(0, -0.16) + tr, dx: -8 * ramp, aF: [mix(0.08, 1.25), mix(0.18, 1.7)], aB: [mix(-0.06, 1.05), mix(0.15, 1.8)], lF: [0.1, 0.25], lB: [-0.1, 0.3], dy: 6 * ramp});
    }
    case 'celebrate': {
      const j = Math.abs(S(t * Math.PI * 2.2));
      return P({dy: -34 * j * ramp, aF: [mix(0.08, 2.75 + S(t * 9) * 0.1), 0.25], aB: [mix(-0.06, 2.6 - S(t * 9) * 0.1), 0.25], lF: [0.15 * j, 0.5 * j], lB: [-0.1 * j, 0.6 * j]});
    }
    case 'defeat':
      return P({lean: mix(0, 0.34), tilt: mix(0, 0.32), dy: 8 * ramp + br, aF: [0.02, 0.06], aB: [0.0, 0.05], lF: [0.05, 0.12], lB: [-0.02, 0.14]});
    case 'listen': // arms folded, slow attentive nods, head tilted toward the speaker
      return {...idle, aF: [mix(0.08, 0.55), mix(0.18, 2.1)], aB: [mix(-0.06, 0.5), mix(0.15, 2.05)], tilt: 0.06 + 0.04 * Math.max(0, Math.sin(t * 2.4))};
    case 'nod':
      return {...idle, tilt: 0.14 * Math.abs(S(t * 7)) * clamp01(1.4 - t)};
    case 'shake-head':
      return {...idle, tilt: 0.07 * S(t * 11) * clamp01(1.3 - t), dx: 2 * S(t * 11) * clamp01(1.3 - t)};
    case 'shrug':
      return {...idle, dy: -4 * ramp, aF: [mix(0.08, 0.7), mix(0.18, -1.1)], aB: [mix(-0.06, 0.55), mix(0.15, -1.1)], tilt: 0.08};
    case 'investigate': // lean in, hand at chin, slow scanning
      return {...idle, lean: mix(0, 0.24), aF: [mix(0.08, 0.5), mix(0.18, 2.3)], tilt: 0.08 + 0.05 * S(t * 1.3)};
    case 'observe': // hands behind back, upright, small weight shifts
      return {...idle, aF: [mix(0.08, -0.45), mix(0.18, -1.2)], aB: [mix(-0.06, -0.4), mix(0.15, -1.25)], tilt: -0.03 + 0.02 * S(t * 0.8)};
    case 'present': // both hands open toward the board/chart
      return {...idle, lean: mix(0, 0.05), aF: [mix(0.08, 1.25 + 0.06 * S(t * 2)), mix(0.18, 0.2)], aB: [mix(-0.06, 0.85), mix(0.15, 0.35)]};
    case 'decide': { // raise fist, bring it down on the desk at t=0.35 (contact)
      const k = t < 0.25 ? smooth(t / 0.25) : 1 - smooth((t - 0.25) / 0.12) * 0.75;
      return {...idle, lean: 0.12, aF: [0.5 + 1.2 * k, 1.5], tilt: -0.05};
    }
    case 'concern': // hand to the back of the neck, head down
      return {...idle, aF: [mix(0.08, 2.75), mix(0.18, 2.2)], tilt: mix(0, 0.16)};
    case 'type':
      return {...idle, lean: 0.12, aF: [0.85, 0.95 + 0.1 * S(t * 23)], aB: [0.75, 1.0 + 0.1 * S(t * 19 + 1)], tilt: 0.1};
    case 'sit':
      return P({dy: 62 * ramp + br * 1.5, lF: [1.5 * ramp, 1.5 * ramp], lB: [1.45 * ramp, 1.5 * ramp], aF: [0.6, 0.9], aB: [0.5, 0.9], lean: -0.05});
    case 'stand-up': {
      const k = 1 - smooth(t / 0.6);
      return P({dy: 62 * k, lF: [1.5 * k, 1.5 * k], lB: [1.45 * k, 1.5 * k], lean: 0.2 * Math.sin(Math.PI * clamp01(t / 0.6)), aF: [0.3, 0.4], aB: [0.2, 0.4]});
    }
    case 'phone':
      return {...idle, aF: [mix(0.08, 2.35), mix(0.18, 2.55)], tilt: 0.1};
    case 'sign':
      return {...idle, lean: 0.25, aF: [0.95 + 0.05 * S(t * 14), 1.05 + 0.06 * S(t * 9)], tilt: 0.18};
    case 'open-door': { // reach for the handle, pull at t=0.45
      const r = smooth(t / 0.3), pull = smooth((t - 0.45) / 0.4);
      return {...idle, lean: 0.06, aF: [0.15 + 1.25 * r - 0.7 * pull, 0.1 + 0.9 * pull]};
    }
    case 'pick-up': case 'place': { // bend toward the table: contact at t=0.35
      const k = Math.sin(Math.PI * clamp01(t / 0.7));
      return {...idle, lean: 0.32 * k, aF: [0.4 + 0.9 * k, 0.15], tilt: 0.12 * k};
    }
    default:
      return idle;
  }
}
const lerpPose = (a: Pose, b: Pose, w: number): Pose => {
  const l = (x: number, y: number) => x + (y - x) * w;
  const l2 = (x: [number, number], y: [number, number]): [number, number] => [l(x[0], y[0]), l(x[1], y[1])];
  return {lean: l(a.lean, b.lean), tilt: l(a.tilt, b.tilt), dy: l(a.dy, b.dy), dx: l(a.dx, b.dx), aF: l2(a.aF, b.aF), aB: l2(a.aB, b.aB), lF: l2(a.lF, b.lF), lB: l2(a.lB, b.lB)};
};
const DEFAULT_EXPR: Partial<Record<Action, Expression>> = {listen: 'focused', investigate: 'focused', observe: 'neutral', present: 'smile', decide: 'angry', concern: 'worried', shrug: 'neutral', sign: 'focused', type: 'focused', phone: 'focused', shock: 'shock', anger: 'angry', argue: 'angry', fear: 'worried', celebrate: 'happy', defeat: 'sad', explain: 'focused', point: 'focused', think: 'focused', negotiate: 'smile', handshake: 'smile'};

export type CharState = {x: number; facing: 1 | -1; pose: Pose; expr: Expression; talking: boolean; moving: boolean; look: number; t: number};
const STRIDE = 92;

/** Evaluate a character track at scene time t (pure). */
export function evalChar(c: CharTrack, t: number): CharState {
  const keys = c.path.length ? c.path : [{t: 0, x: 0}];
  const x = keys.length > 1 ? track(keys.map((k) => ({t: k.t, x: k.x, ease: k.ease ?? 'sine.inOut'})), t, ['x']).x : keys[0].x;
  const dt = 1 / 24, x2 = keys.length > 1 ? track(keys.map((k) => ({t: k.t, x: k.x, ease: k.ease ?? 'sine.inOut'})), t + dt, ['x']).x : x;
  const speed = (x2 - x) / dt;
  const moving = Math.abs(speed) > 12;
  // gait phase from travelled distance so feet never skate
  let dist = 0;
  if (keys.length > 1) {for (let s = keys[0].t; s < t; s += 1 / 48) {const a = track(keys.map((k) => ({t: k.t, x: k.x, ease: k.ease ?? 'sine.inOut'})), s, ['x']).x; const b = track(keys.map((k) => ({t: k.t, x: k.x, ease: k.ease ?? 'sine.inOut'})), s + 1 / 48, ['x']).x; dist += Math.abs(b - a);}}
  const ph = (dist / STRIDE) * Math.PI;
  let facing: 1 | -1 = c.facing ?? 1;
  if (moving) facing = speed > 0 ? 1 : -1;
  for (const f of c.faceAt ?? []) if (t >= f.t && !moving) facing = f.facing;
  const acts = [...(c.actions ?? [])].sort((a, b) => a.t - b.t);
  const cur = [...acts].reverse().find((a) => a.t <= t);
  const prevI = cur ? acts.indexOf(cur) - 1 : -1;
  const seed = c.id.length * 1.7;
  const run = Math.abs(speed) > 430;
  let pose = moving ? actionPose(run ? 'run' : 'walk', 0, ph, seed) : actionPose(cur?.do ?? 'idle', cur ? t - cur.t : t, ph, seed);
  // blend out of walking and between actions
  if (!moving && cur) {
    const w = smooth((t - cur.t) / 0.28);
    const prev = prevI >= 0 ? actionPose(acts[prevI].do, t - acts[prevI].t, ph, seed) : actionPose('idle', t, ph, seed);
    pose = lerpPose(prev, pose, w);
  }
  if (!moving) { // settle from walk
    const lastMove = keys.filter((k) => k.t <= t).pop();
    if (lastMove && t - lastMove.t < 0.3 && keys.indexOf(lastMove) > 0) pose = lerpPose(actionPose('walk', 0, ph, seed), pose, smooth((t - lastMove.t) / 0.3));
  }
  let expr: Expression = (cur && DEFAULT_EXPR[cur.do]) || 'neutral';
  for (const e of c.expressions ?? []) if (t >= e.t) expr = e.is;
  const talking = (c.talking ?? []).some(([a, b]) => t >= a && t <= b);
  let look = 0;
  for (const l of c.lookAt ?? []) if (t >= l.t) look = Math.sign(l.x - x);
  return {x, facing, pose, expr, talking, moving, look, t};
}

// ---------- drawing ----------
const INK = C.ink;
const limb = (pts: [number, number][], color: string, w: number, key: string) => {
  const d = `M${pts.map((p) => p.join(',')).join('L')}`;
  return (<g key={key}><path d={d} stroke={INK} strokeWidth={w + 7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>);
};
const seg = (o: [number, number], len: number, ang: number): [number, number] => [o[0] + Math.sin(ang) * len, o[1] + Math.cos(ang) * len];

function Face({d, st, hx, hy, rx, ry}: {d: Design; st: CharState; hx: number; hy: number; rx: number; ry: number}) {
  const blink = (() => {const p = (st.t + d.name.length * 0.37) % 3.7; return p < 0.12 ? 0.12 : 1;})();
  const e = st.expr, look = st.look * st.facing * 2.5 + 3;
  const ex = hx + 5, ey = hy - 4;
  const browUp = e === 'shock' || e === 'worried' ? -6 : 0;
  const browAng = e === 'angry' || e === 'focused' ? 0.35 : e === 'worried' || e === 'sad' ? -0.35 : d.brows === 'sharp' ? 0.12 : 0;
  let mouth: React.ReactNode;
  const my = hy + ry * 0.48, mx = hx + 6;
  if (st.talking) {
    const v = Math.floor(hash(Math.floor(st.t * 11) + d.name.length) * 4);
    const h = [2, 6, 10, 7][v], w = [10, 12, 14, 9][v];
    mouth = <ellipse cx={mx} cy={my} rx={w / 2} ry={h / 2 + 0.5} fill={INK} />;
  } else if (e === 'shock') mouth = <ellipse cx={mx} cy={my + 2} rx={6} ry={9} fill={INK} />;
  else if (e === 'happy') mouth = <path d={`M${mx - 10},${my - 2} Q${mx},${my + 14} ${mx + 10},${my - 2} Z`} fill={INK} />;
  else if (e === 'smile' || e === 'smug') mouth = <path d={`M${mx - 9},${my} Q${mx},${my + (e === 'smug' ? 4 : 8)} ${mx + 9},${my - (e === 'smug' ? 3 : 0)}`} stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />;
  else if (e === 'angry') mouth = <path d={`M${mx - 9},${my + 4} Q${mx},${my - 4} ${mx + 9},${my + 4}`} stroke={INK} strokeWidth={3.6} fill="none" strokeLinecap="round" />;
  else if (e === 'sad' || e === 'worried') mouth = <path d={`M${mx - 8},${my + 5} Q${mx},${my - 2} ${mx + 8},${my + 5}`} stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />;
  else mouth = <g><path d={`M${mx - 8},${my + 1} Q${mx},${my - 2} ${mx + 8},${my}`} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" /><path d={`M${mx - 4},${my + 5} Q${mx},${my + 7} ${mx + 4},${my + 5}`} stroke={INK} strokeWidth={1.4} fill="none" opacity={0.5} strokeLinecap="round" /></g>;
  const f = d.face ?? {}, old = f.age === 'old';
  const lid = e === 'angry' || e === 'focused' || e === 'smug' ? 3.5 : e === 'sad' ? 2.5 : 0;
  const eye = (cx: number) => (<g transform={`translate(${cx},${ey}) scale(1,${blink})`}>
    <ellipse rx={7} ry={e === 'shock' ? 9 : 7.8} fill="#fff" stroke={INK} strokeWidth={1.8} />
    <circle cx={look * 0.6} cy={1} r={e === 'shock' ? 3.2 : 4.4} fill="#5a4636" />
    <circle cx={look * 0.6} cy={1} r={e === 'shock' ? 1.8 : 2.4} fill={INK} />
    <circle cx={look * 0.6 + 1.4} cy={-0.6} r={1.1} fill="#fff" />
    {lid > 0 && <path d={`M-7.5,${-7.8 + lid} Q0,${-9 + lid} 7.5,${-7.8 + lid} L7.5,-9 L-7.5,-9 Z`} fill={C.card} />}
    <path d={`M-8,${-3 + (lid > 0 ? lid - 4 : -4)} Q0,${-12 + (lid > 0 ? lid : 0)} 8,${-4 + (lid > 0 ? lid - 4 : -3)}`} stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    {old && <path d="M-6,10 Q0,13 6,10" stroke={INK} strokeWidth={1.2} fill="none" opacity={0.55} />}
  </g>);
  const brow = (cx: number, side: number) => <path d={`M${cx - 8},${ey - 13 + browUp + side * browAng * 6} L${cx + 8},${ey - 13 + browUp - side * browAng * 6}`} stroke={INK} strokeWidth={d.brows === 'sharp' ? 4.2 : 3.4} strokeLinecap="round" />;
  return (<g>
    {eye(ex - 12)}{eye(ex + 12)}{brow(ex - 12, -1)}{brow(ex + 12, 1)}
    {/* nose (3/4 view, points toward facing side) */}
    {f.nose === 'hook' ? <path d={`M${ex + 2},${ey + 4} q9,6 7,16 q-4,3 -9,0`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      : f.nose === 'round' ? <path d={`M${ex + 1},${ey + 5} q4,9 1,13 q4,4 -6,3`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      : <path d={`M${ex + 2},${ey + 4} l6,13 l-7,2`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    {/* cheeks + age lines */}
    <ellipse cx={ex + 22} cy={ey + 20} rx={7} ry={4.5} fill={C.red} opacity={0.1} />
    <ellipse cx={ex - 22} cy={ey + 20} rx={6} ry={4} fill={C.red} opacity={0.08} />
    {old && <g stroke={INK} strokeWidth={1.4} fill="none" opacity={0.5} strokeLinecap="round"><path d={`M${ex - 14},${ey - 26} q14,-4 28,0`} /><path d={`M${ex - 10},${ey - 31} q10,-3 20,0`} /><path d={`M${ex + 15},${ey + 18} q-3,8 -1,14`} /><path d={`M${ex - 11},${ey + 18} q2,8 1,14`} /></g>}
    {mouth}
    {d.accessories.includes('glasses') && <g fill="none" stroke={INK} strokeWidth={2.6}><circle cx={ex - 12} cy={ey} r={10} /><circle cx={ex + 12} cy={ey} r={10} /><path d={`M${ex - 2},${ey} L${ex + 2},${ey}`} /></g>}
  </g>);
}

function Hair({d, hx, hy, rx, ry}: {d: Design; hx: number; hy: number; rx: number; ry: number}) {
  const c = d.hair.color, sw = 3.2;
  switch (d.hair.style) {
    case 'slick': return <path d={`M${hx - rx - 2},${hy - 2} C${hx - rx},${hy - ry - 14} ${hx + rx * 0.6},${hy - ry - 16} ${hx + rx + 3},${hy - ry * 0.35} C${hx + rx * 0.3},${hy - ry * 0.62} ${hx - rx * 0.4},${hy - ry * 0.5} ${hx - rx + 4},${hy + 4} Z`} fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />;
    case 'bob': return <path d={`M${hx - rx - 7},${hy + ry * 0.55} C${hx - rx - 14},${hy - ry - 10} ${hx + rx + 12},${hy - ry - 18} ${hx + rx + 6},${hy - ry * 0.1} C${hx + rx * 0.2},${hy - ry * 0.55} ${hx - rx * 0.4},${hy - ry * 0.45} ${hx - rx + 3},${hy + ry * 0.55} Z`} fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />;
    case 'short': return <path d={`M${hx - rx},${hy - 4} C${hx - rx},${hy - ry - 10} ${hx + rx},${hy - ry - 10} ${hx + rx + 1},${hy - ry * 0.3} L${hx + rx * 0.5},${hy - ry * 0.62} L${hx - rx * 0.6},${hy - ry * 0.55} Z`} fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />;
    case 'bald-sides': return <g fill={c} stroke={INK} strokeWidth={sw}><path d={`M${hx - rx - 1},${hy + 4} q-2,-22 10,-30 l2,26 Z`} /><path d={`M${hx + rx + 1},${hy + 4} q2,-22 -10,-30 l-2,26 Z`} /></g>;
    case 'side-part': return <path d={`M${hx - rx - 1},${hy + 2} C${hx - rx - 2},${hy - ry - 12} ${hx + rx * 0.4},${hy - ry - 14} ${hx + rx + 2},${hy - ry * 0.2} C${hx + rx * 0.5},${hy - ry * 0.75} ${hx - rx * 0.1},${hy - ry * 0.7} ${hx - rx * 0.35},${hy - ry * 0.95} C${hx - rx * 0.6},${hy - ry * 0.5} ${hx - rx + 2},${hy - ry * 0.2} ${hx - rx + 3},${hy + 4} Z`} fill={c} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />;
    case 'curly': return <g fill={c} stroke={INK} strokeWidth={2.6}>{[-1, -0.5, 0, 0.5, 1].map((k, i) => <circle key={i} cx={hx + k * rx * 0.85} cy={hy - ry * 0.8 + Math.abs(k) * 10} r={13} />)}</g>;
    default: return null;
  }
}

export const Character: React.FC<{c: CharTrack; t: number; groundY: number}> = ({c, t, groundY}) => {
  const d = DESIGNS[c.design];
  if (!d) throw new Error(`Unknown character design "${c.design}"`);
  const st = evalChar(c, t);
  const {pose} = st;
  const s = (c.scale ?? 1) * d.build.height, wd = d.build.width;
  const thigh = 68, shin = 68, torso = 102, up = 54, fore = 52;
  const hip: [number, number] = [0, -(thigh + shin) - 6 + pose.dy];
  // legs (in body space, facing +x)
  const legPts = (l: [number, number], dz: number): [number, number][] => {const k = seg([hip[0] + dz, hip[1]], thigh, l[0]); const a = seg(k, shin, l[0] - l[1]); return [[hip[0] + dz, hip[1]], k, a];};
  const LF = legPts(pose.lF, 6), LB = legPts(pose.lB, -6);
  const lean = pose.lean;
  const sh: [number, number] = [hip[0] + Math.sin(lean) * torso, hip[1] - Math.cos(lean) * torso];
  const armPts = (a: [number, number], dz: number): [number, number][] => {const o: [number, number] = [sh[0] + dz, sh[1] + 8]; const e = seg(o, up, a[0]); const w = seg(e, fore, a[0] + a[1]); return [o, e, w];};
  const AF = armPts(pose.aF, 10 * wd), AB = armPts(pose.aB, -10 * wd);
  const hr = 40 * d.build.head, hrx = hr * 0.92;
  const neck: [number, number] = [sh[0] + Math.sin(lean) * 8, sh[1] - Math.cos(lean) * 8];
  const hc: [number, number] = [neck[0] + Math.sin(lean + pose.tilt) * (hr + 2), neck[1] - Math.cos(lean + pose.tilt) * (hr + 2)];
  const tw = 33 * wd, bw = 28 * wd;
  // torso polygon (rotated by lean around hip)
  const R = (x: number, y: number): [number, number] => {const dy = y - hip[1]; return [hip[0] + x * Math.cos(lean) + Math.sin(lean) * -dy, hip[1] + dy * Math.cos(lean) + x * Math.sin(lean)];};
  const pt = (p: [number, number]) => p.join(',');
  const body = [R(-tw, hip[1] - torso + 4), R(tw, hip[1] - torso + 4), R(bw + 3, hip[1] + 10), R(-bw - 3, hip[1] + 10)];
  const vneck = [R(-9, hip[1] - torso + 4), R(9, hip[1] - torso + 4), R(0, hip[1] - torso + 42)];
  const tie = [R(-3.5, hip[1] - torso + 8), R(3.5, hip[1] - torso + 8), R(5, hip[1] - torso + 50), R(0, hip[1] - torso + 57), R(-5, hip[1] - torso + 50)];
  const hand = (p: [number, number], k: string) => <circle key={k} cx={p[0]} cy={p[1]} r={8.5} fill={C.card} stroke={INK} strokeWidth={3} />;
  const shoe = (p: [number, number], k: string) => <path key={k} d={`M${p[0] - 7},${p[1] - 2} q2,-9 12,-7 q12,2 14,9 Z`} fill={d.shoes} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
  const curAct = [...(c.actions ?? [])].reverse().find((a) => a.t <= t);
  const placed = (c.actions ?? []).find((a) => a.do === 'place' && t >= a.t + 0.35);
  const carrying = c.carry && t >= (c.carry.from ?? -1) && t < (c.carry.until ?? Infinity) && !placed ? c.carry.item : null;
  const docProp = curAct?.do === 'hold-doc' || curAct?.do === 'sign' || carrying === 'doc' || carrying === 'folder';
  const phoneProp = curAct?.do === 'phone' || carrying === 'phone';
  return (
    <g transform={`translate(${st.x + pose.dx * st.facing},${c.y ?? groundY}) scale(${st.facing * s},${s})`}>
      <ellipse cx={0} cy={2} rx={46 * wd} ry={7} fill={INK} opacity={0.16} />
      {limb(AB, d.suit, 15, 'ab')}{hand(AB[2], 'hb')}
      {limb(LB, d.trousers, 19, 'lb')}{shoe(LB[2], 'sb')}
      {limb(LF, d.trousers, 19, 'lf')}{shoe(LF[2], 'sf')}
      <polygon points={body.map(pt).join(' ')} fill={d.suit} stroke={INK} strokeWidth={3.6} strokeLinejoin="round" />
      <polygon points={vneck.map(pt).join(' ')} fill={d.shirt} stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
      {d.tie && <polygon points={tie.map(pt).join(' ')} fill={d.tie} stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />}
      {d.accessories.includes('pearls') && <path d={`M${pt(R(-9, hip[1] - torso + 6))} Q${pt(R(0, hip[1] - torso + 22))} ${pt(R(9, hip[1] - torso + 6))}`} stroke="#fff" strokeWidth={4} strokeDasharray="1 5" strokeLinecap="round" fill="none" />}
      {d.accessories.includes('flag-pin') && <rect x={R(-20, hip[1] - torso + 24)[0] - 4} y={R(-20, hip[1] - torso + 24)[1]} width={8} height={5} fill={C.blue} stroke={INK} strokeWidth={1.2} />}
      {d.accessories.includes('pocket-square') && <polygon points={[R(14, hip[1] - torso + 26), R(24, hip[1] - torso + 24), R(22, hip[1] - torso + 30)].map(pt).join(' ')} fill="#fff" stroke={INK} strokeWidth={1.6} />}
      {d.accessories.includes('lanyard') && <path d={`M${pt(R(-8, hip[1] - torso + 6))} L${pt(R(0, hip[1] - torso + 44))} L${pt(R(8, hip[1] - torso + 6))}`} stroke={C.red} strokeWidth={2.4} fill="none" />}
      {/* lapels */}
      <path d={`M${pt(R(-9, hip[1] - torso + 5))} L${pt(R(-3, hip[1] - torso + 44))} M${pt(R(9, hip[1] - torso + 5))} L${pt(R(3, hip[1] - torso + 44))}`} stroke={INK} strokeWidth={2} opacity={0.6} />
      <path d={`M${neck[0]},${neck[1] + 6} L${neck[0]},${neck[1] - 6}`} stroke={INK} strokeWidth={11} strokeLinecap="round" /><path d={`M${neck[0]},${neck[1] + 6} L${neck[0]},${neck[1] - 6}`} stroke={C.card} strokeWidth={6} strokeLinecap="round" />
      <g transform={`rotate(${((lean + pose.tilt) * 180) / Math.PI * 0.5},${hc[0]},${hc[1]})`}>
        {(() => {
          const f = d.face ?? {}, x = hc[0], y = hc[1];
          const k = {oval: [0.62, 1.0], square: [0.8, 0.98], round: [0.74, 0.92], long: [0.56, 1.08]}[f.shape ?? 'oval'];
          const jw = hrx * (f.chin ?? k[0]), by = hr * k[1];
          const headD = `M${x - hrx},${y} C${x - hrx},${y - hr * 1.38} ${x + hrx},${y - hr * 1.38} ${x + hrx},${y} C${x + hrx},${y + hr * 0.5} ${x + jw + 4},${y + by * 0.8} ${x + 6},${y + by} C${x - 4},${y + by + 2} ${x - jw - 6},${y + by * 0.78} ${x - hrx},${y} Z`;
          return (<g>
            <path d={`M${x - hrx + 2},${y - 2} q-12,4 -6,16 q4,7 9,3`} fill={C.card} stroke={INK} strokeWidth={3} />
            <path d={headD} fill={C.card} stroke={INK} strokeWidth={3.8} strokeLinejoin="round" />
            <path d={`M${x - hrx + 4},${y + 6} C${x - hrx + 8},${y + by * 0.6} ${x - jw},${y + by * 0.85} ${x},${y + by - 2}`} stroke={INK} strokeWidth={7} opacity={0.07} fill="none" />
          </g>);
        })()}
        <Hair d={d} hx={hc[0]} hy={hc[1]} rx={hrx} ry={hr} />
        <Face d={d} st={st} hx={hc[0]} hy={hc[1]} rx={hrx} ry={hr} />
        {d.accessories.includes('hardhat') && <path d={`M${hc[0] - hrx - 6},${hc[1] - hr * 0.35} Q${hc[0]},${hc[1] - hr * 1.6} ${hc[0] + hrx + 6},${hc[1] - hr * 0.35} Z`} fill={C.gold} stroke={INK} strokeWidth={3} />}
      </g>
      {limb(AF, d.suit, 15, 'af')}{hand(AF[2], 'hf')}
      {carrying === 'briefcase' && <g transform={`translate(${AF[2][0]},${AF[2][1]})`}><path d="M-8,0 v-8 h16 v8" fill="none" stroke={INK} strokeWidth={3} /><rect x={-26} y={0} width={52} height={36} rx={4} fill="#5a3a22" stroke={INK} strokeWidth={3} /><path d="M-26,12 h52" stroke={INK} strokeWidth={1.6} opacity={0.6} /></g>}
      {phoneProp && <rect x={AF[2][0] - 5} y={AF[2][1] - 18} width={11} height={20} rx={2} fill={INK} />}
      {docProp && <g transform={`translate(${AF[2][0] + 4},${AF[2][1] - 30}) rotate(-8)`}><rect width={38} height={50} fill={C.card} stroke={INK} strokeWidth={2.6} /><path d="M7,12 h24 M7,20 h24 M7,28 h16" stroke={INK} strokeWidth={2} /></g>}
    </g>
  );
};
