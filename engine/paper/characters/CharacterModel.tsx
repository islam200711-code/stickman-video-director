/**
 * CharacterModel v2: draws a solved rig from any facing angle.
 * Body = classic articulated stickman (ink limbs, visible elbow/wrist/knee/ankle joints);
 * clothing = separate projected components (jacket, shirt, lapels, tie, cuffs, watch, shoes);
 * head = detailed editorial head (CharacterFace). Deterministic; no physics.
 */
import React from 'react';
import {add, mul, rotY, rotZ, norm, sub, type V3} from './CharacterIK';
import type {DesignV2} from './CharacterAnatomy';
import {solve, projector, type Pose} from './CharacterRig';
import {Head, headViewFor} from './CharacterFace';
import {Hand} from './CharacterHands';

type Pt = [number, number];
const path = (pts: Pt[], close = true) => {
  // Catmull-Rom → cubic Bézier for smooth paper-cut outlines
  if (pts.length < 3) return `M${pts.map((p) => p.join(',')).join('L')}${close ? 'Z' : ''}`;
  const P = close ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${P[1][0]},${P[1][1]}`;
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d + (close ? 'Z' : '');
};
function hull(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Pt[] = [], up: Pt[] = [];
  for (const q of p) {while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q);}
  for (const q of [...p].reverse()) {while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q);}
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

export type ModelProps = {d: DesignV2; pose: Pose; theta: number; x: number; groundY: number; px: number; id: string; showJoints?: boolean};

export const CharacterModel: React.FC<ModelProps> = ({d, pose, theta, x, groundY, px: px0, id}) => {
  const px = px0 * d.scale;
  const A = d.anatomy, c = d.palette;
  const O = d.outfit;
  const J = solve(pose, A);
  const pr = projector(theta, px, x, groundY);
  const P = pr.p;
  const lw = A.limbW * px;
  const stick = (pts: V3[], k: string, w = lw) => {const s = pts.map(P); const dd = `M${s.map((q) => q.join(',')).join('L')}`;
    return <path key={k} d={dd} stroke={c.limb} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />;};
  const dot = (v: V3, k: string, r = A.jointR) => {const [a, b] = P(v); return <circle key={k} cx={a} cy={b} r={r * px} fill={c.limb} />;};

  // ---- torso surface (elliptic sections along the spine) ----
  const spineUp = (h: number): V3 => rotZ([0, h, 0], pose.spinePitch);
  const yawAt = (h: number) => pose.pelvisYaw + (pose.chestYaw - pose.pelvisYaw) * Math.min(1, Math.max(0, h / A.torso));
  const secW = (h: number) => {
    const T = A.torso;
    const sw = A.shoulderHalf + 0.04;
    const waist = O.jacket === 'tailored-fem' ? 0.31 : O.jacket === 'field' ? 0.43 : O.jacket === 'slim-1btn' ? 0.37 : 0.39;
    const hipw = O.jacket === 'tailored-fem' ? 0.4 : O.jacket === 'field' ? 0.43 : 0.38;
    const k = [[-O.hemDrop, hipw - 0.01, 0.25], [0.05, hipw, 0.26], [0.62, waist, 0.25], [1.12, sw * 0.8, 0.29], [T - 0.12, sw, 0.29], [T - 0.02, sw - 0.06, 0.26], [T + 0.06, 0.17, 0.13]];
    for (let i = 0; i < k.length - 1; i++) if (h <= k[i + 1][0]) {const u = (h - k[i][0]) / (k[i + 1][0] - k[i][0]); return [k[i][1] + (k[i + 1][1] - k[i][1]) * u, k[i][2] + (k[i + 1][2] - k[i][2]) * u];}
    return [k[k.length - 1][1], k[k.length - 1][2]];
  };
  const surf = (h: number, phi: number, grow = 0): V3 => {const [w, dd] = secW(h); return add(add(J.pelvis, spineUp(h)), rotY([(dd + grow) * Math.cos(phi), 0, (w + grow) * Math.sin(phi)], yawAt(h)));};
  const visible = (h: number, phi: number) => pr.depth(sub(surf(h, phi), add(J.pelvis, spineUp(h)))) > 0.01;
  // silhouette: extreme screen points of each section
  const levels = [-O.hemDrop - pose.hemFlare * 0.02, 0.05, 0.62, 1.12, A.torso - 0.12, A.torso - 0.02, A.torso + 0.06];
  const edge = (h: number, side: 1 | -1): Pt => {
    let best: Pt = P(surf(h, 0)); let bx = -Infinity;
    for (let i = 0; i < 48; i++) {const q = P(surf(h, (i / 48) * Math.PI * 2, h < 0 ? pose.hemFlare * 0.03 : 0)); if (q[0] * side > bx) {bx = q[0] * side; best = q;}}
    return best;
  };
  const right = levels.map((h) => edge(h, 1)), left = levels.map((h) => edge(h, -1)).reverse();
  const neckBase = P(add(J.pelvis, spineUp(A.torso + 0.07)));
  const jacket = path([...right, neckBase, ...left]);
  const H = A.torso;
  const q = (h: number, phi: number) => P(surf(h, phi, 0.002));
  const frontVis = visible(0.9, 0), backVis = visible(0.9, Math.PI);
  const tieX = pose.tieLag * 0.035 * px;

  // ---- shoes: convex hull of the foot box ----
  const shoe = (s: 'L' | 'R') => {
    const an = J.ankle[s], he = J.heel[s], ba = J.ball[s], to = J.toe[s];
    const lat: V3 = rotY([0, 0, 1], pose.pelvisYaw * 0.5);
    const pts: V3[] = [];
    for (const k of [-0.07, 0.07]) {
      const L = mul(lat, k);
      pts.push(add(he, L), add(add(he, [0, 0.09, 0]), L), add(add(an, [-0.04, 0.02, 0]), L), add(add(ba, [0, 0.1, 0]), mul(L, 1.05)), add(ba, mul(L, 1.05)), add(add(to, [0, 0.055, 0]), mul(L, 0.8)), add(to, mul(L, 0.75)));
    }
    if (O.shoes === 'boot') for (const k of [-0.07, 0.07]) pts.push(add(add(an, [-0.06, 0.13, 0]), mul(lat, k)), add(add(an, [0.06, 0.12, 0]), mul(lat, k)));
    const h = hull(pts.map(P));
    const top = [P(add(an, [0.02, O.shoes === 'boot' ? 0.12 : 0.0, 0])), P(add(ba, [0, O.shoes === 'pump' ? 0.06 : 0.1, 0])), P(add(to, [0, 0.05, 0]))];
    const heelSpike = O.shoes === 'pump' ? <path d={`M${P(add(he, [0.01, 0.09, 0])).join(',')}L${P(add(he, [0.03, -0.0, 0])).join(',')}L${P(add(he, [0.06, 0.0, 0])).join(',')}L${P(add(he, [0.07, 0.07, 0])).join(',')}Z`} fill={c.shoe} stroke={c.ink} strokeWidth={0.01 * px} strokeLinejoin="round" /> : null;
    return (<g key={`shoe${s}`}>
      <path d={path(h)} fill={c.shoe} stroke={c.ink} strokeWidth={0.014 * px} strokeLinejoin="round" />
      {heelSpike}
      <path d={`M${top.map((t) => t.join(',')).join('L')}`} fill="none" stroke={c.shoeShine} strokeWidth={0.018 * px} strokeLinecap="round" opacity={0.7} />
      <path d={`M${P(he).join(',')}L${P(ba).join(',')}L${P(to).join(',')}`} stroke={O.shoes === 'boot' ? '#4A3220' : c.ink} strokeWidth={(O.shoes === 'boot' ? 0.035 : 0.022) * px} fill="none" strokeLinecap="round" />
    </g>);
  };
  const leg = (s: 'L' | 'R') => (<g key={`leg${s}`}>
    {stick([J.hip[s], J.knee[s], J.ankle[s]], `l${s}`)}
    {dot(J.knee[s], `k${s}`)}{shoe(s)}{O.shoes !== 'boot' && dot(J.ankle[s], `a${s}`, A.jointR * 0.85)}
  </g>);

  // ---- arms with cuffs, watch, hands ----
  const arm = (s: 'L' | 'R') => {
    const sh = J.shoulder[s], el = J.elbow[s], wr = J.wrist[s];
    const ctl = s === 'L' ? pose.armL : pose.armR;
    const fd = norm(sub(wr, el));
    const cuff0 = add(wr, mul(fd, -0.07));
    const [wx, wy] = P(wr), [ex, ey] = P(el);
    const ang = Math.atan2(wy - ey, wx - ex) + (ctl.wrist ?? 0);
    const side = s === 'L' ? 1 : -1;
    const thumbDir: V3 = norm([1, 0, -side * 0.6]);
    const T = [thumbDir[2] * pr.cos + thumbDir[0] * pr.sin, 0];
    const Y = [-Math.sin(ang), Math.cos(ang)];
    const flip = T[0] * Y[0] < 0;
    const watch = d.outfit.watch === (s === 'L' ? 'left' : 'right');
    const wPt = P(add(wr, mul(fd, -0.11)));
    return (<g key={`arm${s}`}>
      {stick([sh, el, wr], `a${s}`)}
      {dot(sh, `s${s}`, A.jointR * 1.15)}{dot(el, `e${s}`)}
      <path d={`M${P(cuff0).join(',')}L${P(add(wr, mul(fd, -0.012))).join(',')}`} stroke={c.ink} strokeWidth={lw * 2.1} strokeLinecap="butt" />
      <path d={`M${P(cuff0).join(',')}L${P(add(wr, mul(fd, -0.02))).join(',')}`} stroke={c.shirt} strokeWidth={lw * 1.55} strokeLinecap="butt" />
      {watch && <g><path d={`M${P(add(wr, mul(fd, -0.14))).join(',')}L${P(add(wr, mul(fd, -0.085))).join(',')}`} stroke={c.watch} strokeWidth={lw * 1.6} /><circle cx={wPt[0]} cy={wPt[1]} r={0.032 * px} fill="#EDEFF1" stroke={c.ink} strokeWidth={0.008 * px} /></g>}
      <Hand d={d} pose={ctl.hand} x={wx} y={wy} angle={ang} px={px} flip={flip} />
    </g>);
  };

  // ---- head ----
  const hv = headViewFor(theta + (pose.headYaw * 180) / Math.PI);
  const hc = P(J.head);
  const tilt = ((pose.spinePitch + pose.neckPitch + pose.headPitch) * pr.sin * 180) / Math.PI + (pose.headRoll * pr.cos * 180) / Math.PI;
  const head = (<g transform={`translate(${hc[0]},${hc[1]}) rotate(${tilt}) scale(${px * (hv.mirror ? -1 : 1)},${px})`}>
    <Head d={d} e={pose.expr} view={hv.view} id={`${id}-h`} />
  </g>);
  const neck = (<g>
    {stick([add(J.chest, [0, 0.0, 0]), add(J.head, rotZ([0, -0.42, 0], pose.spinePitch + pose.neckPitch + pose.headPitch))], 'neck', lw * 1.25)}
  </g>);

  // ---- jacket details ----
  const pts = (arr: [number, number][]) => arr.map(([h, phi]) => q(h, phi));
  const lapel = (s: number, outer: number, close: number, notch: boolean) => path(pts(notch
    ? [[H - 0.02, s * 0.36], [H - 0.06, s * outer], [H - 0.32, s * (outer + 0.02)], [H - 0.36, s * (outer - 0.1)], [close, s * 0.02], [H - 0.32, s * 0.25]]
    : [[H - 0.02, s * 0.3], [H - 0.08, s * outer], [close + 0.15, s * 0.12], [close, s * 0.02], [H - 0.3, s * 0.2]]));
  const vBottom = O.shirt === 'blouse' ? H - 0.5 : O.shirt.startsWith('open') ? H - 0.58 : 0.72;
  const field = O.jacket === 'field';
  const front = frontVis ? (<g>
    {field
      ? <path d={path(pts([[H - 0.04, -0.3], [H - 0.04, 0.3], [-O.hemDrop + 0.02, 0.2], [-O.hemDrop + 0.02, -0.2]]))} fill={c.shirt} stroke={c.ink} strokeWidth={0.01 * px} strokeLinejoin="round" />
      : <path d={path(pts([[H - 0.06, -0.36], [H - 0.06, 0.36], [vBottom, 0.0]]))} fill={c.shirt} stroke={c.ink} strokeWidth={0.01 * px} strokeLinejoin="round" />}
    {O.shirt.startsWith('open') && <path d={path(pts([[H - 0.02, -0.12], [H - 0.02, 0.12], [H - 0.26, 0.0]]))} fill={d.palette.skin} stroke={c.ink} strokeWidth={0.008 * px} />}
    {O.shirt === 'blouse' && <path d={path(pts([[H - 0.02, -0.2], [H - 0.02, 0.2], [H - 0.2, 0.0]]))} fill={d.palette.skin} stroke={c.ink} strokeWidth={0.008 * px} />}
    {O.necklace && <path d={`M${pts([[H - 0.04, -0.22], [H - 0.19, -0.08], [H - 0.22, 0], [H - 0.19, 0.08], [H - 0.04, 0.22]]).map((p) => p.join(',')).join('L')}`} fill="none" stroke="#F6F1E6" strokeWidth={0.03 * px} strokeDasharray={`${0.001 * px} ${0.034 * px}`} strokeLinecap="round" />}
    {O.shirt === 'collar-tie' && <g transform={`translate(${tieX},0)`}><path d={path(pts([[H - 0.09, -0.07], [H - 0.09, 0.07], [H - 0.2, 0.05], [0.8, 0.085], [0.7, 0], [0.8, -0.085], [H - 0.2, -0.05]]))} fill={c.tie} stroke={c.ink} strokeWidth={0.011 * px} strokeLinejoin="round" />
      <path d={path(pts([[H - 0.07, -0.06], [H - 0.07, 0.06], [H - 0.17, 0.04], [H - 0.17, -0.04]]))} fill={c.tieShade} stroke={c.ink} strokeWidth={0.01 * px} /></g>}
    {O.jacket === 'suit' && [-1, 1].map((s) => <path key={s} d={lapel(s, 0.6, 0.74, true)} fill={c.suitLight} stroke={c.ink} strokeWidth={0.011 * px} strokeLinejoin="round" />)}
    {O.jacket === 'slim-1btn' && [-1, 1].map((s) => <path key={s} d={lapel(s, 0.48, 0.66, true)} fill={c.suitLight} stroke={c.ink} strokeWidth={0.011 * px} strokeLinejoin="round" />)}
    {O.jacket === 'tailored-fem' && [-1, 1].map((s) => <path key={s} d={lapel(s, 0.46, 0.82, false)} fill={c.suitLight} stroke={c.ink} strokeWidth={0.011 * px} strokeLinejoin="round" />)}
    {field && [-1, 1].map((s) => <g key={s}>
      <path d={path(pts([[H + 0.02, s * 0.32], [H - 0.03, s * 0.6], [H - 0.18, s * 0.45], [H - 0.12, s * 0.26]]))} fill={c.suitLight} stroke={c.ink} strokeWidth={0.01 * px} />
      <path d={`M${q(H - 0.04, s * 0.3).join(',')}L${q(-O.hemDrop + 0.02, s * 0.2).join(',')}`} stroke={c.ink} strokeWidth={0.013 * px} />
      {visible(H - 0.45, s * 0.55) && <path d={path(pts([[H - 0.36, s * 0.4], [H - 0.36, s * 0.75], [H - 0.62, s * 0.75], [H - 0.62, s * 0.4]]))} fill={c.suitShade} stroke={c.ink} strokeWidth={0.009 * px} />}
      {visible(0.2, s * 0.6) && <path d={path(pts([[0.4, s * 0.4], [0.4, s * 0.85], [0.02, s * 0.85], [0.02, s * 0.4]]))} fill={c.suitShade} stroke={c.ink} strokeWidth={0.009 * px} />}
    </g>)}
    {O.shirt === 'collar-tie' && [-1, 1].map((s) => <path key={`c${s}`} d={path(pts([[H - 0.02, s * 0.1], [H - 0.04, s * 0.38], [H - 0.17, s * 0.3]]))} fill={c.shirt} stroke={c.ink} strokeWidth={0.009 * px} />)}
    {O.shirt.startsWith('open') && [-1, 1].map((s) => <path key={`c${s}`} d={path(pts([[H - 0.0, s * 0.14], [H - 0.05, s * 0.42], [H - 0.24, s * 0.2]]))} fill={c.shirt} stroke={c.ink} strokeWidth={0.009 * px} />)}
    {(O.jacket === 'suit' ? [0.62, 0.38] : O.jacket === 'slim-1btn' ? [0.6] : O.jacket === 'tailored-fem' ? [0.8] : []).map((h) => {const b = q(h, 0.04); return <circle key={h} cx={b[0]} cy={b[1]} r={0.022 * px} fill={c.suitShade} stroke={c.ink} strokeWidth={0.007 * px} />;})}
    {!field && <path d={`M${q(O.jacket === 'tailored-fem' ? 0.78 : 0.6, 0.04).join(',')} L${q(-O.hemDrop + 0.04, O.jacket === 'tailored-fem' ? 0.25 : 0.12).join(',')}`} stroke={c.ink} strokeWidth={0.01 * px} />}
    {O.pocketSquare && visible(H - 0.45, 0.62) && <path d={path(pts([[H - 0.42, 0.52], [H - 0.42, 0.72], [H - 0.36, 0.66], [H - 0.34, 0.58]]))} fill={c.accent} stroke={c.ink} strokeWidth={0.008 * px} />}
    {O.pin && visible(H - 0.3, 0.5) && (() => {const p0 = q(H - 0.3, 0.5); return <g><rect x={p0[0] - 0.035 * px} y={p0[1] - 0.022 * px} width={0.07 * px} height={0.045 * px} fill="#F4F1EA" stroke={c.ink} strokeWidth={0.006 * px} /><rect x={p0[0] - 0.035 * px} y={p0[1] - 0.022 * px} width={0.03 * px} height={0.022 * px} fill="#22355A" /><path d={`M${p0[0] - 0.005 * px},${p0[1] + 0.006 * px}h${0.04 * px}M${p0[0] - 0.035 * px},${p0[1] + 0.016 * px}h${0.07 * px}`} stroke={c.accent} strokeWidth={0.008 * px} /></g>;})()}
    {!field && [-1, 1].map((s) => visible(0.2, s * 0.62) && <path key={`p${s}`} d={`M${q(0.22, s * 0.45).join(',')}L${q(0.22, s * 0.85).join(',')}`} stroke={c.ink} strokeWidth={0.01 * px} />)}
  </g>) : null;
  const strap = O.strap ? (() => {
    const a0 = P(add(J.shoulder.L, [0, 0.02, 0])), a1 = q(0.0, -0.75), cam = q(-0.05, -0.85);
    return <g><path d={`M${a0.join(',')}L${a1.join(',')}`} stroke={c.accent} strokeWidth={0.045 * px} strokeLinecap="round" />
      <rect x={cam[0] - 0.13 * px} y={cam[1] - 0.06 * px} width={0.26 * px} height={0.18 * px} rx={0.03 * px} fill="#2B2B2B" stroke={c.ink} strokeWidth={0.01 * px} />
      <circle cx={cam[0]} cy={cam[1] + 0.03 * px} r={0.055 * px} fill="#4A5A66" stroke={c.ink} strokeWidth={0.01 * px} /></g>;
  })() : null;
  // pencil skirt: from hip to just below the knees, widening with the stride
  const skirt = O.skirt ? (() => {
    const top = [edge(-O.hemDrop + 0.02, -1), edge(-O.hemDrop + 0.02, 1)];
    const kL = P(J.knee.L), kR = P(J.knee.R);
    const cx = (kL[0] + kR[0]) / 2, ky = Math.max(kL[1], kR[1]) + 0.12 * px;
    const half = Math.max(Math.abs(kL[0] - kR[0]) / 2 + 0.13 * px, 0.3 * px);
    return <path d={path([top[1], [cx + half, ky], [cx + half * 0.9, ky + 0.02 * px], [cx - half * 0.9, ky + 0.02 * px], [cx - half, ky], top[0]])} fill={c.suit} stroke={c.ink} strokeWidth={0.014 * px} strokeLinejoin="round" />;
  })() : null;
  const back = backVis ? (<g>
    <path d={`M${q(H - 0.05, Math.PI).join(',')}L${q(-0.22, Math.PI).join(',')}`} stroke={c.suitShade} strokeWidth={0.014 * px} />
    <path d={`M${q(0.05, Math.PI).join(',')}L${q(-0.22, Math.PI).join(',')}`} stroke={c.ink} strokeWidth={0.01 * px} />
    <path d={path(pts([[H + 0.02, Math.PI - 0.5], [H + 0.04, Math.PI], [H + 0.02, Math.PI + 0.5], [H - 0.06, Math.PI + 0.4], [H - 0.04, Math.PI], [H - 0.06, Math.PI - 0.4]]))} fill={c.suitLight} stroke={c.ink} strokeWidth={0.01 * px} />
  </g>) : null;
  const torso = (<g>
    <path d={jacket} fill={c.suit} />
    <path d={path([...right.slice(0, 4), ...right.slice(0, 4).reverse().map(([a, b]) => [a - 0.07 * px, b] as Pt)])} fill={c.suitShade} opacity={0.55} />
    {front}{back}
    {/* collar band around the neck */}
    <path d={path(pts([[H + 0.05, -1.3], [H + 0.1, 0], [H + 0.05, 1.3], [H + 0.0, 0.9], [H + 0.03, 0], [H + 0.0, -0.9]]))} fill={frontVis ? c.shirt : c.suitLight} stroke={c.ink} strokeWidth={0.009 * px} />
    <path d={jacket} fill="none" stroke={c.ink} strokeWidth={0.016 * px} strokeLinejoin="round" />
  </g>);

  // ---- draw order by depth (legs always under the jacket) ----
  const legs = ([...(['L', 'R'] as const)] as ('L' | 'R')[]).sort((a, b) => pr.depth(J.knee[a]) - pr.depth(J.knee[b]));
  const arms = ([...(['L', 'R'] as const)] as ('L' | 'R')[]).sort((a, b) => pr.depth(J.elbow[a]) - pr.depth(J.elbow[b]));
  const cDepth = pr.depth(J.chest);
  const backArms = arms.filter((s) => pr.depth(J.elbow[s]) < cDepth - 0.05 && pr.depth(J.wrist[s]) < cDepth + 0.15);
  const frontArms = arms.filter((s) => !backArms.includes(s));
  const facingAway = Math.cos((theta * Math.PI) / 180) < -0.2;
  return (<g>
    <ellipse cx={x} cy={groundY} rx={0.55 * px} ry={0.06 * px} fill={c.ink} opacity={0.14} />
    {legs.map(leg)}
    {backArms.map(arm)}
    {facingAway && head}
    {neck}
    {skirt}
    {torso}
    {!facingAway && strap}
    {!facingAway && head}
    {frontArms.map(arm)}
  </g>);
};
