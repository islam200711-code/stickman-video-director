/**
 * Hierarchical rig: ROOT → PELVIS → SPINE → CHEST → NECK → HEAD, CHEST → L/R SHOULDER → UPPER ARM →
 * ELBOW → FOREARM → WRIST → HAND, PELVIS → L/R HIP → THIGH → KNEE → LOWER LEG → ANKLE → FOOT (+toe).
 * Legs are solved with two-bone IK from ankle targets (foot locking); arms use FK or IK (reach/point/shake).
 * Joint limits: knee 2°–150°, elbow 0°–150°, toe bend 0°–60°. Pure and deterministic.
 */
import {add, sub, mul, rotY, rotZ, rotX, ik2, norm, deg, type V3} from './CharacterIK';
import type {Anatomy} from './CharacterAnatomy';
import type {Expr} from './ExpressionController';
import type {HandPose} from './CharacterHands';

export type ArmCtl =
  | {mode: 'fk'; pitch: number; abduct: number; elbow: number; hand: HandPose; wrist?: number}
  | {mode: 'ik'; target: V3; pole?: V3; hand: HandPose; wrist?: number};
export type FootCtl = {ankle: V3; pitch: number; toe: number}; // ankle target (body space), foot pitch (+ toe up), toe bend
export type Pose = {
  pelvis: V3; pelvisYaw: number; pelvisRoll: number;
  spinePitch: number; chestYaw: number; chestRoll: number; chestLift: number;
  neckPitch: number; headPitch: number; headYaw: number; headRoll: number;
  armL: ArmCtl; armR: ArmCtl; footL: FootCtl; footR: FootCtl;
  expr: Expr; tieLag: number; hemFlare: number;
};
export type Joints = {
  pelvis: V3; chest: V3; neck: V3; head: V3;
  hip: {L: V3; R: V3}; knee: {L: V3; R: V3}; ankle: {L: V3; R: V3}; heel: {L: V3; R: V3}; ball: {L: V3; R: V3}; toe: {L: V3; R: V3};
  shoulder: {L: V3; R: V3}; elbow: {L: V3; R: V3}; wrist: {L: V3; R: V3}; handDir: {L: V3; R: V3};
};

export function solve(p: Pose, A: Anatomy): Joints {
  const pel = p.pelvis;
  const up = (h: number): V3 => rotX(rotZ([0, h, 0], p.spinePitch), p.chestRoll);
  const chest = add(add(pel, up(A.torso)), [0, p.chestLift, 0]);
  const neck = add(chest, rotZ([0, A.neck, 0], p.spinePitch + p.neckPitch));
  const head = add(neck, rotZ([0, 0.5, 0], p.spinePitch + p.neckPitch + p.headPitch));
  const hip = (s: 1 | -1) => add(pel, rotY(rotX([0, 0, s * A.hipHalf], p.pelvisRoll), p.pelvisYaw));
  const sh = (s: 1 | -1) => add(chest, rotY(rotX([0, -0.06, s * A.shoulderHalf], p.chestRoll), p.chestYaw));
  const leg = (s: 1 | -1, f: FootCtl) => {
    const h = hip(s);
    const r = ik2(h, f.ankle, A.thigh, A.shin, add(h, [2, -0.6, s * 0.15]), deg(2), deg(150));
    const fwd: V3 = rotY([1, 0, 0], p.pelvisYaw * 0.5);
    const footDir = norm(rotZ(fwd, -f.pitch)); // + pitch lifts the toe
    const downDir: V3 = rotZ([0, -1, 0], -f.pitch);
    const heel = add(add(r.end, mul(footDir, -A.heel)), mul(downDir, A.ankleH));
    const ball = add(add(r.end, mul(footDir, A.footLen * 0.62)), mul(downDir, A.ankleH));
    const toe = add(ball, mul(norm(rotZ(footDir, -Math.min(deg(60), Math.max(0, f.toe)))), A.footLen * 0.32)); // toe bend keeps the toe flat while the heel rolls up
    return {hip: h, knee: r.mid, ankle: r.end, heel, ball, toe};
  };
  const arm = (s: 1 | -1, a: ArmCtl) => {
    const o = sh(s);
    if (a.mode === 'ik') {
      const r = ik2(o, a.target, A.upperArm, A.foreArm, a.pole ?? add(o, [-1.2, -1, s * 0.6]), deg(0), deg(150));
      return {sh: o, el: r.mid, wr: r.end, dir: norm(sub(r.end, r.mid))};
    }
    const ud = rotX(rotZ([0, -1, 0], -a.pitch), -s * a.abduct);           // pitch + swings forward
    const el = add(o, mul(ud, A.upperArm));
    const fd = rotX(rotZ([0, -1, 0], -(a.pitch + Math.min(deg(150), Math.max(0, a.elbow)))), -s * a.abduct * 0.7);
    const wr = add(el, mul(fd, A.foreArm));
    return {sh: o, el, wr, dir: fd};
  };
  const lL = leg(1, p.footL), lR = leg(-1, p.footR), aL = arm(1, p.armL), aR = arm(-1, p.armR);
  return {
    pelvis: pel, chest, neck, head,
    hip: {L: lL.hip, R: lR.hip}, knee: {L: lL.knee, R: lR.knee}, ankle: {L: lL.ankle, R: lR.ankle},
    heel: {L: lL.heel, R: lR.heel}, ball: {L: lL.ball, R: lR.ball}, toe: {L: lL.toe, R: lR.toe},
    shoulder: {L: aL.sh, R: aR.sh}, elbow: {L: aL.el, R: aR.el}, wrist: {L: aL.wr, R: aR.wr}, handDir: {L: aL.dir, R: aR.dir},
  };
}

/** Orthographic view of body space. θ = 0 faces camera, 90° faces screen-right, 180° faces away. */
export function projector(theta: number, px: number, ox: number, groundY: number) {
  const t = (theta * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  return {
    p: (v: V3): [number, number] => [ox + (v[2] * c + v[0] * s) * px, groundY - v[1] * px],
    depth: (v: V3) => v[0] * c - v[2] * s, // toward the viewer = larger
    cos: c, sin: s,
  };
}
