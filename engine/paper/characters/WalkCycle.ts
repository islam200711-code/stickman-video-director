/**
 * Eight-phase walk cycle (contact · down · passing · up × 2) with foot locking.
 * Phase φ ∈ [0,1): right heel contact at 0, left heel contact at 0.5.
 * A planted foot is locked in WORLD space: in body space it travels backward at exactly the
 * body speed (2·step per cycle), so feet never slide. Pelvis bob follows the classic
 * contact(0) → down(−1) → passing(+0.3) → up(+1) curve; heel-strike → flat → heel-off → toe-off roll.
 */
import {deg, type V3} from './CharacterIK';
import type {Anatomy} from './CharacterAnatomy';
import type {Pose, FootCtl} from './CharacterRig';
import {EXPRESSIONS, type Expr} from './ExpressionController';

export type WalkStyle = 'normal' | 'confident' | 'slow' | 'tired' | 'nervous';
export const WALK_STYLES: Record<WalkStyle, {step: number; lift: number; bob: number; arm: number; elbow: number; lean: number; head: number; cycle: number; hipYaw: number; chestLift: number}> = {
  normal: {step: 1.3, lift: 0.22, bob: 0.07, arm: 22, elbow: 18, lean: 4, head: 0, cycle: 1.05, hipYaw: 7, chestLift: 0},
  confident: {step: 1.45, lift: 0.22, bob: 0.045, arm: 27, elbow: 14, lean: -1, head: -4, cycle: 1.15, hipYaw: 9, chestLift: 0.03},
  slow: {step: 0.95, lift: 0.16, bob: 0.035, arm: 12, elbow: 12, lean: 3, head: 3, cycle: 1.4, hipYaw: 5, chestLift: 0},
  tired: {step: 0.85, lift: 0.1, bob: 0.07, arm: 8, elbow: 8, lean: 13, head: 16, cycle: 1.55, hipYaw: 4, chestLift: -0.05},
  nervous: {step: 0.8, lift: 0.16, bob: 0.03, arm: 7, elbow: 65, lean: 6, head: 4, cycle: 0.8, hipYaw: 4, chestLift: 0.05},
};
/** world speed in head units per second */
export const walkSpeed = (s: WalkStyle) => (2 * WALK_STYLES[s].step) / WALK_STYLES[s].cycle;

const STANCE = 0.62; // heel contact → toe off
const sm = (x: number) => x * x * (3 - 2 * x);
function footAt(p: number, step: number, lift: number, A: Anatomy): FootCtl & {contact: boolean} {
  const xc = 0.5 * step;               // heel lands this far ahead of the pelvis
  const travel = 2 * step;              // body travel per cycle
  if (p < STANCE) {
    // locked: contact point moves back at body speed
    const x = xc - p * travel;
    // roll: heel strike (toe up) → flat (by 0.12) → heel-off (from 0.42) → toe-off
    let pitch = 0, toe = 0;
    if (p < 0.12) pitch = deg(18) * (1 - sm(p / 0.12));
    else if (p > 0.42) {const u = (p - 0.42) / (STANCE - 0.42); pitch = -deg(38) * sm(u); toe = deg(38) * sm(u);}
    // exact pivots: heel stays on the ground during heel strike, the ball during heel-off (no slide)
    const H = A.heel, B = A.footLen * 0.62, K = A.ankleH, cp = Math.cos(pitch), sp = Math.sin(pitch);
    let xAdj = x, y = K;
    if (p < 0.12) {xAdj = x - H + H * cp - K * sp; y = H * sp + K * cp;}
    else if (p > 0.42) {xAdj = x + B - B * cp - K * sp; y = -B * sp + K * cp;}
    return {ankle: [xAdj, y, 0], pitch, toe, contact: true};
  }
  const u = (p - STANCE) / (1 - STANCE);
  const x0 = xc - STANCE * travel, x1 = xc;
  const x = x0 + (x1 - x0) * sm(u);
  const h = lift * Math.sin(Math.PI * Math.pow(u, 0.75));
  const pitch = -deg(38) * (1 - sm(Math.min(1, u * 2.2))) + deg(18) * sm(Math.max(0, (u - 0.6) / 0.4));
  const toe = deg(25) * (1 - sm(Math.min(1, u * 2.5)));
  // exact clearance: lift the ankle so the lowest of heel / ball / toe sits at height h
  const H = A.heel, B = A.footLen * 0.62, K = A.ankleH, T = A.footLen * 0.32, cp = Math.cos(pitch), sp = Math.sin(pitch);
  const heelY = -H * sp - K * cp, ballY = B * sp - K * cp, toeY = ballY + T * Math.sin(pitch + toe);
  return {ankle: [x, h - Math.min(heelY, ballY, toeY), 0], pitch, toe, contact: false};
}
/** bob key per eighth: contact, down, passing, up, contact, down, passing, up */
const BOB = [0, -1, 0.3, 1, 0, -1, 0.3, 1, 0];
function bobAt(phi: number) {
  const f = (phi * 8) % 8, i = Math.floor(f), u = sm(f - i);
  return BOB[i] + (BOB[i + 1] - BOB[i]) * u;
}

export function walkPose(phi: number, style: WalkStyle, A: Anatomy, expr: Expr = EXPRESSIONS.neutral): Pose & {contactL: boolean; contactR: boolean} {
  const S = WALK_STYLES[style];
  const fr = footAt(((phi % 1) + 1) % 1, S.step, S.lift, A);
  const fl = footAt((((phi + 0.5) % 1) + 1) % 1, S.step, S.lift, A);
  const legLen = A.thigh + A.shin;
  const hipH = A.ankleH + legLen * (0.985 - 0.045 * Math.min(1, S.step / 1.3)) + bobAt(phi) * S.bob;
  const w = Math.cos(2 * Math.PI * phi);            // +1 at right-heel contact (legs fully split), 0 at passing
  const lag = Math.cos(2 * Math.PI * (phi - 0.05)); // arms trail the legs slightly (overlapping action)
  const armF = (s: 1 | -1) => {const k = s * lag; return {mode: 'fk' as const, pitch: deg(S.arm) * k, abduct: deg(7), elbow: deg(S.elbow) + Math.max(0, k) * deg(S.elbow * 0.6), hand: 'relaxed' as const};};
  return {
    pelvis: [0, hipH, 0], pelvisYaw: deg(S.hipYaw) * w, pelvisRoll: deg(2.5) * Math.cos(4 * Math.PI * phi),
    spinePitch: deg(S.lean), chestYaw: -deg(S.hipYaw * 0.8) * lag, chestRoll: -deg(1.2) * Math.cos(4 * Math.PI * phi), chestLift: S.chestLift,
    neckPitch: 0, headPitch: deg(S.head) - deg(S.lean) * 0.6 - bobAt(phi) * deg(1.2), headYaw: 0, headRoll: deg(0.8) * Math.cos(4 * Math.PI * phi),
    armL: armF(1), armR: armF(-1),
    footR: {...fr, ankle: [fr.ankle[0], fr.ankle[1], -A.hipHalf * 0.9] as V3},
    footL: {...fl, ankle: [fl.ankle[0], fl.ankle[1], A.hipHalf * 0.9] as V3},
    expr, tieLag: -0.6 * Math.cos(4 * Math.PI * phi), hemFlare: 0.3 * Math.abs(w),
    contactL: fl.contact, contactR: fr.contact,
  };
}
