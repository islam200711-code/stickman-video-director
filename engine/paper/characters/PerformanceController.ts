/**
 * PerformanceController: turns a structured performance track into a Pose per frame.
 *  - Locomotion: gait phase is derived from distance travelled, so planted feet stay locked at ANY speed profile.
 *  - Stop: the planted foot stays put; the trailing foot steps in with a small lift; weight shifts over it.
 *  - Turn: facing θ follows eased keys; the head leads by ~0.12 s (overlapping action); feet step in place.
 *  - Actions: every action = anticipation → primary (eased, slight overshoot) → hold → settle.
 *    Body parts are offset in time: head leads, arms trail (no part starts/stops with all the others).
 *  - Targets: world-space points (screen px) are converted to body space, so pointing/handshakes/reaches hit them.
 * Pure & deterministic (Remotion-safe).
 */
import gsap from 'gsap';
import {deg, type V3} from './CharacterIK';
import type {DesignV2} from './CharacterAnatomy';
import {solve, type Pose, type ArmCtl} from './CharacterRig';
import {basePose, keyPose, mixPose} from './CharacterMotion';
import {walkPose, WALK_STYLES, type WalkStyle} from './WalkCycle';
import {EXPRESSIONS, mixExpr, type ExprName} from './ExpressionController';
import {add, sub, mul} from './CharacterIK';

export type ActName = 'explain' | 'point' | 'sit' | 'stand' | 'pickup' | 'handshake' | 'surprised' | 'phone' | 'think' | 'look';
export type PerfTrack = {
  id: string; d: DesignV2; px: number; groundY: number;
  moves: {t0: number; t1: number; x0: number; x1: number; style?: WalkStyle}[]; // walking segments (world px)
  x: number;                                   // starting world x
  facing: {t: number; th: number; dur?: number}[]; // θ keys (0 = camera, 90 = screen-right, -90 = screen-left)
  acts: {t: number; do: ActName; dur: number; target?: [number, number]; to?: number}[];
  expr: {t: number; is: ExprName}[];
};
type Out = {x: number; theta: number; pose: Pose};
const ease = (n: string) => gsap.parseEase(n);
const sm = (u: number) => {const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x);};

/** Blend two poses, converting arms to IK targets when their control modes differ. */
export function blendPose(a: Pose, b: Pose, w: number, d: DesignV2): Pose {
  if (w <= 0) return a; if (w >= 1) return b;
  const o = mixPose(a, b, w);
  const arm = (s: 'L' | 'R'): ArmCtl => {
    const aa = s === 'L' ? a.armL : a.armR, bb = s === 'L' ? b.armL : b.armR;
    const hand = w < 0.5 ? aa.hand : bb.hand;
    if (aa.mode === 'fk' && bb.mode === 'fk') return {mode: 'fk', pitch: aa.pitch + (bb.pitch - aa.pitch) * w, abduct: aa.abduct + (bb.abduct - aa.abduct) * w, elbow: aa.elbow + (bb.elbow - aa.elbow) * w, hand, wrist: (aa.wrist ?? 0) + ((bb.wrist ?? 0) - (aa.wrist ?? 0)) * w};
    const ja = solve(a, d.anatomy), jb = solve(b, d.anatomy);
    const pole = (j: typeof ja): V3 => {const m = mul(add(j.shoulder[s], j.wrist[s]), 0.5); return add(j.elbow[s], mul(sub(j.elbow[s], m), 3));};
    const lerp = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w, p[2] + (q[2] - p[2]) * w];
    return {mode: 'ik', target: lerp(ja.wrist[s], jb.wrist[s]), pole: lerp(pole(ja), pole(jb)), hand};
  };
  o.armL = arm('L'); o.armR = arm('R');
  return o;
}

/** world screen point → body-space point for a character at world x0 facing θ (depth d0 toward camera). */
export function worldToBody(X: number, Y: number, x0: number, groundY: number, pxs: number, theta: number, d0 = 0): V3 {
  const t = (theta * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), u = (X - x0) / pxs;
  return [s * u + c * d0, (groundY - Y) / pxs, c * u - s * d0];
}

function facingAt(tr: PerfTrack, t: number) {
  let th = tr.facing[0]?.th ?? 90;
  for (const k of tr.facing.slice(1)) {const dur = k.dur ?? 0.7; if (t >= k.t) th = th + (k.th - th) * ease('power2.inOut')(Math.min(1, (t - k.t) / dur));}
  return th;
}
function exprAt(tr: PerfTrack, t: number) {
  let e = EXPRESSIONS[tr.expr[0]?.is ?? 'neutral'];
  for (const k of tr.expr.slice(1)) if (t >= k.t) e = mixExpr(e, EXPRESSIONS[k.is], sm((t - k.t) / 0.25));
  // blink every ~3.7 s (offset per character), 0.13 s long
  const ph = (t + tr.id.length * 0.9) % 3.7;
  if (ph < 0.13) e = {...e, lidTop: Math.max(e.lidTop, 1 - Math.abs(ph - 0.065) / 0.065 * 0.2)};
  return e;
}

/** Locomotion: returns body world x, gait pose (or null when standing), and the standing anchor offset. */
function locomotion(tr: PerfTrack, t: number) {
  const A = tr.d.anatomy, pxs = tr.px * tr.d.scale;
  let x = tr.x;
  for (const m0 of tr.moves) {
    if (t < m0.t0) break;
    const m = {...m0, x0: x}; // each walk starts where the previous stop actually left the character
    const style = m.style ?? 'normal', step = WALK_STYLES[style].step;
    const k = (tt: number) => ease('sine.inOut')(Math.min(1, Math.max(0, (tt - m.t0) / (m.t1 - m.t0))));
    const dist = (tt: number) => Math.abs(m.x1 - m.x0) * k(tt) / pxs; // head units travelled
    if (t <= m.t1) {
      x = m.x0 + (m.x1 - m.x0) * k(t);
      const phi = dist(t) / (2 * step);
      const start = sm((t - m.t0) / 0.35);
      return {x, walk: walkPose(phi, style, A), w: start, settle: null as null | {u: number; pose: Pose}};
    }
    // settle after stopping: keep planted foot, step trailing foot in
    const phiEnd = dist(m.t1) / (2 * step);
    const last = walkPose(phiEnd, style, A);
    const u = (t - m.t1) / 0.45;
    // choose planted foot = the one in stance (contact) with ankle nearest under the body
    const plantR = last.contactR && (!last.contactL || Math.abs(last.footR.ankle[0]) < Math.abs(last.footL.ankle[0]));
    const P = plantR ? last.footR : last.footL, Q = plantR ? last.footL : last.footR;
    const anchor = P.ankle[0];
    x = m.x1 + anchor * pxs * Math.sign(Math.sin((facingAt(tr, m.t1) * Math.PI) / 180) || 1);
    if (u < 1) {
      const e = sm(u), lift = Math.sin(Math.PI * Math.min(1, u * 1.1)) * 0.1;
      const stand = basePose(A);
      const pose: Pose = {...blendPose(last, stand, e, tr.d)};
      // in settle, body space is re-centred on the final anchor: planted foot fixed at x≈0
      const pf = {...P, ankle: [P.ankle[0] - anchor, A.ankleH, P.ankle[2]] as V3, pitch: P.pitch * (1 - e), toe: P.toe * (1 - e)};
      const qx = (Q.ankle[0] - anchor) * (1 - e) + 0.02 * e;
      const qf = {ankle: [qx, A.ankleH + lift * (1 - Math.abs(2 * e - 1)) + Math.max(0, Q.ankle[1] - A.ankleH) * (1 - e), Q.ankle[2]] as V3, pitch: Q.pitch * (1 - e), toe: Q.toe * (1 - e)};
      pose.pelvis = [(-anchor) * (1 - e) + 0 * e, last.pelvis[1] + (stand.pelvis[1] - last.pelvis[1]) * e, 0];
      if (plantR) {pose.footR = pf; pose.footL = qf;} else {pose.footL = pf; pose.footR = qf;}
      return {x, walk: null, w: 0, settle: {u, pose}};
    }
  }
  return {x, walk: null, w: 0, settle: null};
}

/** Target pose for an action at local time lt (seconds since start); returns pose + envelope weight. */
function actionPose(tr: PerfTrack, a: PerfTrack['acts'][number], lt: number, x: number, theta: number, base: Pose): {pose: Pose; w: number} {
  const A = tr.d.anatomy, pxs = tr.px * tr.d.scale;
  const attack = a.do === 'surprised' ? 0.18 : 0.38, release = 0.45;
  // envelope: anticipation dip (negative), overshooting attack, hold, settle
  let w: number;
  if (lt < 0) w = 0;
  else if (lt < attack) w = ease('back.out(1.4)')(lt / attack);
  else if (lt < a.dur - release) w = 1;
  else w = 1 - ease('power2.inOut')(Math.min(1, (lt - (a.dur - release)) / release));
  const target = (dz = 0.25) => a.target ? worldToBody(a.target[0], a.target[1], x, tr.groundY, pxs, theta, dz) : undefined;
  let p: Pose;
  switch (a.do) {
    case 'point': {const T = target(); p = {...keyPose('point', A), armR: {mode: 'ik', target: T ?? [2, 3.9, -0.4], pole: [-0.6, 2.4, -1.8], hand: 'point'}}; break;}
    case 'handshake': {
      const T = target(0.2) ?? [1.1, 3, -0.25];
      const pump = lt > attack ? Math.sin((lt - attack) * Math.PI * 2 * 2.2) * 0.07 * Math.max(0, 1 - (lt - attack) / 1.6) : 0;
      p = {...keyPose('negotiate', A), armR: {mode: 'ik', target: [T[0], T[1] + pump, T[2]], pole: [-1, 1.4, -1.6], hand: 'shake'}}; break;
    }
    case 'pickup': {
      // reach down to the table (0–0.55), grip, lift to reading position (0.55–1.15), read
      const T = target(0.35) ?? [0.9, 2.5, -0.3];
      const reach = {...keyPose('explain', A), spinePitch: deg(24), headPitch: deg(18), armR: {mode: 'ik' as const, target: T, pole: [-1, 2.4, -1.8] as V3, hand: (lt > 0.5 ? 'grip' : 'open') as never}};
      const read = keyPose('doc', A);
      p = lt < 0.55 ? reach : blendPose(reach, read, ease('power2.inOut')(Math.min(1, (lt - 0.55) / 0.6)), tr.d);
      w = lt < 0.15 ? sm(lt / 0.15) * 0.4 + 0.6 * ease('power2.out')(lt / 0.55) : w; // smoother start for a reach
      break;
    }
    case 'surprised': {
      p = keyPose('surprised', A);
      if (lt < 0.08) {p = {...base, pelvis: [base.pelvis[0], base.pelvis[1] - 0.05, 0]}; w = 1;} // anticipation dip
      break;
    }
    case 'look': {p = {...base, headYaw: deg(35) * Math.sin(lt * 1.6)}; break;}
    case 'sit': case 'stand': {
      // feet stay planted; pelvis travels back/down onto the seat with an anticipatory forward lean
      const seat = {...basePose(A), pelvis: [-0.95, 1.6, 0] as V3, spinePitch: deg(4), armL: {mode: 'fk' as const, pitch: deg(30), abduct: deg(6), elbow: deg(60), hand: 'relaxed' as const}, armR: {mode: 'fk' as const, pitch: deg(32), abduct: deg(6), elbow: deg(64), hand: 'relaxed' as const}};
      const u = Math.min(1, Math.max(0, lt / a.dur));
      const k = a.do === 'sit' ? u : 1 - u;
      const lean = Math.sin(Math.PI * k) * deg(26);
      p = blendPose(base, seat, ease('power2.inOut')(k), tr.d);
      p.spinePitch += lean; p.headPitch -= lean * 0.6;
      return {pose: p, w: 1};
    }
    default: p = keyPose(a.do === 'think' ? 'thinking' : a.do, A);
  }
  return {pose: p, w};
}

export function perform(tr: PerfTrack, t: number): Out {
  const A = tr.d.anatomy;
  const loc = locomotion(tr, t);
  const theta = facingAt(tr, t);
  const lead = facingAt(tr, t + 0.12) - theta; // head leads the turn
  let pose: Pose = basePose(A);
  // persistent seated state
  const sat = tr.acts.filter((a) => (a.do === 'sit' || a.do === 'stand') && t >= a.t + a.dur).pop();
  const seated = sat?.do === 'sit';
  if (seated) pose = actionPose(tr, sat!, sat!.dur, loc.x, theta, pose).pose;
  // idle breathing + weight shift
  const br = Math.sin((t + tr.id.length) * Math.PI * 2 / 4.2);
  pose.chestLift += br * 0.012; pose.pelvis = [pose.pelvis[0] + (seated ? 0 : Math.sin(t * 0.7) * 0.015), pose.pelvis[1], pose.pelvis[2]];
  pose.headPitch += Math.sin(t * 0.9 + 1) * deg(1.2);
  if (loc.walk) pose = blendPose(pose, loc.walk, loc.w, tr.d);
  if (loc.settle) pose = loc.settle.pose;
  // turning in place: small alternating foot lifts
  const turning = Math.abs(lead) > 2 && !loc.walk;
  if (turning && !seated) {const sw = Math.sin(t * Math.PI * 4); pose.footL = {...pose.footL, ankle: [pose.footL.ankle[0], pose.footL.ankle[1] + Math.max(0, sw) * 0.06, pose.footL.ankle[2]]}; pose.footR = {...pose.footR, ankle: [pose.footR.ankle[0], pose.footR.ankle[1] + Math.max(0, -sw) * 0.06, pose.footR.ankle[2]]};}
  // layered actions with overlapping body parts: arms trail by 0.06 s, head leads by 0.04 s
  for (const a of tr.acts) {
    const lt = t - a.t;
    if (lt < -0.2 || lt > a.dur + 0.05) continue;
    if ((a.do === 'sit' || a.do === 'stand')) {if (lt >= 0 && lt <= a.dur) pose = actionPose(tr, a, lt, loc.x, theta, pose).pose; continue;}
    const body = actionPose(tr, a, lt, loc.x, theta, pose);
    const arms = actionPose(tr, a, lt - 0.06, loc.x, theta, pose);
    const head = actionPose(tr, a, lt + 0.04, loc.x, theta, pose);
    const keepFeet = {footL: pose.footL, footR: pose.footR, pelvis: pose.pelvis};
    const b = blendPose(pose, body.pose, body.w, tr.d), ar = blendPose(pose, arms.pose, arms.w, tr.d), hd = blendPose(pose, head.pose, head.w, tr.d);
    pose = {...b, armL: ar.armL, armR: ar.armR, headPitch: hd.headPitch, headYaw: hd.headYaw, headRoll: hd.headRoll, ...(seated || a.do !== 'surprised' ? keepFeet : {})};
    if (a.do === 'surprised') pose.footL = keepFeet.footL, pose.footR = keepFeet.footR;
  }
  pose.headYaw += Math.max(-0.6, Math.min(0.6, (lead * Math.PI) / 180 * 1.5));
  pose.expr = exprAt(tr, t);
  return {x: loc.x, theta, pose};
}
