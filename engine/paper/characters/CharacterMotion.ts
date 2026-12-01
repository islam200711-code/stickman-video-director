/** Reusable key poses (performance library). Body space, head units. Each is a full Pose; blend with mixPose(). */
import {deg, type V3} from './CharacterIK';
import type {Anatomy} from './CharacterAnatomy';
import type {Pose, ArmCtl} from './CharacterRig';
import {EXPRESSIONS, mixExpr, type ExprName} from './ExpressionController';
import {walkPose} from './WalkCycle';

const relaxed = (s: 1 | -1, k = 0): ArmCtl => ({mode: 'fk', pitch: deg(4 + k), abduct: deg(9), elbow: deg(12), hand: 'relaxed'});
export function basePose(A: Anatomy, expr: ExprName = 'neutral'): Pose {
  const hip = A.ankleH + (A.thigh + A.shin) * 0.985;
  return {
    pelvis: [0, hip, 0], pelvisYaw: 0, pelvisRoll: 0, spinePitch: deg(1), chestYaw: 0, chestRoll: 0, chestLift: 0,
    neckPitch: 0, headPitch: 0, headYaw: 0, headRoll: 0,
    armL: relaxed(1), armR: relaxed(-1),
    footL: {ankle: [0.02, A.ankleH, A.hipHalf * 1.05], pitch: 0, toe: 0}, footR: {ankle: [0.02, A.ankleH, -A.hipHalf * 1.05], pitch: 0, toe: 0},
    expr: EXPRESSIONS[expr], tieLag: 0, hemFlare: 0,
  };
}
const P = (A: Anatomy, e: ExprName, o: Partial<Pose>): Pose => ({...basePose(A, e), ...o});

export function keyPose(name: string, A: Anatomy): Pose {
  const b = basePose(A);
  const hip = b.pelvis[1];
  switch (name) {
    case 'run': {
      const w = walkPose(0.3, 'normal', A);
      return {...w, pelvis: [0, hip - 0.05, 0], spinePitch: deg(14), headPitch: deg(-8),
        footR: {ankle: [0.75, 0.55, -A.hipHalf], pitch: deg(10), toe: 0}, footL: {ankle: [-0.7, 0.45, A.hipHalf], pitch: deg(-50), toe: deg(30)},
        armL: {mode: 'fk', pitch: deg(55), abduct: deg(8), elbow: deg(95), hand: 'fist'}, armR: {mode: 'fk', pitch: deg(-50), abduct: deg(8), elbow: deg(85), hand: 'fist'},
        expr: EXPRESSIONS.determined, tieLag: -1.4, hemFlare: 1};
    }
    case 'explain': return P(A, 'confident', {spinePitch: deg(3), chestYaw: deg(-8), headYaw: deg(-10),
      armR: {mode: 'fk', pitch: deg(62), abduct: deg(22), elbow: deg(35), hand: 'open', wrist: deg(-15)}, armL: {mode: 'fk', pitch: deg(25), abduct: deg(10), elbow: deg(70), hand: 'open'}});
    case 'point': return P(A, 'determined', {spinePitch: deg(5), chestYaw: deg(-12),
      armR: {mode: 'ik', target: [2.1, 3.85, -0.45], pole: [-0.5, 2.5, -1.8], hand: 'point'}, armL: relaxed(1, 6),
      footR: {ankle: [0.22, A.ankleH, -A.hipHalf * 1.1], pitch: 0, toe: 0}, footL: {ankle: [-0.12, A.ankleH, A.hipHalf], pitch: 0, toe: 0}});
    case 'doc': return P(A, 'thinking', {headPitch: deg(14), armL: {mode: 'ik', target: [0.62, 2.95, 0.12], pole: [-1, 2, 1.2], hand: 'doc'}, armR: {mode: 'ik', target: [0.58, 3.0, -0.25], pole: [-1, 2, -1.2], hand: 'grip'}});
    case 'phone': return P(A, 'neutral', {headPitch: deg(8), headYaw: deg(-6), armR: {mode: 'ik', target: [0.12, 4.55, -0.5], pole: [0.6, 2.6, -1.2], hand: 'phone', wrist: deg(-20)}, armL: relaxed(1)});
    case 'negotiate': return P(A, 'confident', {spinePitch: deg(6), armR: {mode: 'ik', target: [1.15, 3.05, -0.25], pole: [-1, 1, -1.5], hand: 'shake'}, armL: relaxed(1, 4),
      footR: {ankle: [0.3, A.ankleH, -A.hipHalf], pitch: 0, toe: 0}});
    case 'sit': return P(A, 'neutral', {pelvis: [-0.1, 1.58, 0], spinePitch: deg(-2),
      footL: {ankle: [1.12, A.ankleH, A.hipHalf * 1.2], pitch: 0, toe: 0}, footR: {ankle: [1.0, A.ankleH, -A.hipHalf * 1.2], pitch: 0, toe: 0},
      armL: {mode: 'fk', pitch: deg(35), abduct: deg(6), elbow: deg(55), hand: 'relaxed'}, armR: {mode: 'fk', pitch: deg(38), abduct: deg(6), elbow: deg(60), hand: 'type'}});
    case 'surprised': return P(A, 'shocked', {pelvis: [-0.06, hip, 0], spinePitch: deg(-9), headPitch: deg(-4),
      armL: {mode: 'fk', pitch: deg(40), abduct: deg(30), elbow: deg(105), hand: 'open'}, armR: {mode: 'fk', pitch: deg(45), abduct: deg(28), elbow: deg(110), hand: 'open'},
      footR: {ankle: [0.25, A.ankleH, -A.hipHalf * 1.15], pitch: 0, toe: 0}});
    case 'angry': return P(A, 'angry', {spinePitch: deg(12), headPitch: deg(-6), chestLift: 0.02,
      armR: {mode: 'fk', pitch: deg(70), abduct: deg(10), elbow: deg(30), hand: 'point'}, armL: {mode: 'fk', pitch: deg(10), abduct: deg(14), elbow: deg(95), hand: 'fist'}});
    case 'thinking': return P(A, 'thinking', {headPitch: deg(-6), headRoll: deg(4),
      armR: {mode: 'ik', target: [0.42, 4.05, -0.05], pole: [0.3, 2, -1.6], hand: 'fist'}, armL: {mode: 'fk', pitch: deg(20), abduct: deg(-30), elbow: deg(95), hand: 'relaxed'}});
    default: return b;
  }
}
export const KEY_POSES = ['run', 'explain', 'point', 'doc', 'phone', 'negotiate', 'sit', 'surprised', 'angry', 'thinking'] as const;

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const n = (x: number, y: number) => x + (y - x) * t;
  const v = (x: V3, y: V3): V3 => [n(x[0], y[0]), n(x[1], y[1]), n(x[2], y[2])];
  const o = {...b} as Pose;
  for (const k of ['pelvisYaw', 'pelvisRoll', 'spinePitch', 'chestYaw', 'chestRoll', 'chestLift', 'neckPitch', 'headPitch', 'headYaw', 'headRoll', 'tieLag', 'hemFlare'] as const) o[k] = n(a[k], b[k]);
  o.pelvis = v(a.pelvis, b.pelvis);
  o.footL = {ankle: v(a.footL.ankle, b.footL.ankle), pitch: n(a.footL.pitch, b.footL.pitch), toe: n(a.footL.toe, b.footL.toe)};
  o.footR = {ankle: v(a.footR.ankle, b.footR.ankle), pitch: n(a.footR.pitch, b.footR.pitch), toe: n(a.footR.toe, b.footR.toe)};
  o.expr = mixExpr(a.expr, b.expr, t);
  return o;
}
