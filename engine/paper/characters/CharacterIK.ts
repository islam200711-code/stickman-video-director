/** Vector math + two-bone IK with joint limits (pure, deterministic). Units: head heights; body space x=forward, y=up, z=character's left. */
export type V3 = [number, number, number];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l];};
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** rotate about y (yaw, + turns forward axis toward -z... i.e. toward character's right) */
export const rotY = (p: V3, a: number): V3 => [p[0] * Math.cos(a) + p[2] * Math.sin(a), p[1], -p[0] * Math.sin(a) + p[2] * Math.cos(a)];
/** rotate about z (pitch: + tips the up axis forward toward +x) */
export const rotZ = (p: V3, a: number): V3 => [p[0] * Math.cos(a) + p[1] * Math.sin(a), -p[0] * Math.sin(a) + p[1] * Math.cos(a), p[2]];
/** rotate about x (roll: + tips the up axis toward +z, the character's left) */
export const rotX = (p: V3, a: number): V3 => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
export const deg = (d: number) => (d * Math.PI) / 180;

/**
 * Two-bone IK. Returns the middle joint (knee/elbow) and the reached end point.
 * `pole` is a point the middle joint bends toward. `minBend`/`maxBend` (radians) are the joint limits
 * of the interior bend (0 = straight); the reach is clamped so limits are never violated.
 */
export function ik2(root: V3, target: V3, a: number, b: number, pole: V3, minBend = 0.02, maxBend = deg(150)) {
  const d = sub(target, root);
  const maxReach = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(minBend));
  const minReach = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(maxBend));
  const dist = Math.min(maxReach, Math.max(minReach, len(d)));
  const dir = norm(d);
  const end = add(root, mul(dir, dist));
  const cosA = Math.max(-1, Math.min(1, (a * a + dist * dist - b * b) / (2 * a * dist)));
  const sinA = Math.sqrt(1 - cosA * cosA);
  const pv = sub(pole, root);
  let perp = sub(pv, mul(dir, dot(pv, dir)));
  if (len(perp) < 1e-6) perp = [1, 0, 0];
  perp = norm(perp);
  const mid = add(root, add(mul(dir, a * cosA), mul(perp, a * sinA)));
  return {mid, end, reached: Math.abs(len(d) - dist) < 1e-4};
}
