/** Design sheets for approval (1920×1080 stills): turnaround · faces · details · motion. DRAFT watermark until approved. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, FONT} from '../style';
import {CAST_V2, type DesignV2} from './CharacterAnatomy';
import {CharacterModel} from './CharacterModel';
import {basePose, keyPose} from './CharacterMotion';
import {walkPose} from './WalkCycle';
import {Head} from './CharacterFace';
import {Hand, HAND_POSES} from './CharacterHands';
import {EXPRESSIONS, type ExprName} from './ExpressionController';

const Wm = 1920, Hm = 1080;
const Frame: React.FC<{title: string; sub: string; children: React.ReactNode}> = ({title, sub, children}) => (
  <AbsoluteFill style={{background: C.paper}}>
    <svg width={Wm} height={Hm} viewBox={`0 0 ${Wm} ${Hm}`}>
      <defs><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={3} seed={7} /><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.18  0 0 0 0.5 -0.12" /></filter></defs>
      {children}
      <rect width={Wm} height={Hm} filter="url(#g)" style={{mixBlendMode: 'multiply'}} />
      <text x={60} y={70} fontFamily={FONT.head} fontWeight={900} fontSize={40} fill={C.ink}>{title}</text>
      <text x={60} y={104} fontFamily={FONT.body} fontWeight={600} fontSize={20} fill={C.inkSoft}>{sub}</text>
      <g transform="translate(1600,58) rotate(-4)"><rect x={-10} y={-34} width={290} height={50} fill="none" stroke={C.red} strokeWidth={4} /><text x={135} y={0} textAnchor="middle" fontFamily={FONT.head} fontWeight={900} fontSize={24} fill={C.red} letterSpacing={2}>DRAFT · NOT LOCKED</text></g>
    </svg>
  </AbsoluteFill>
);
const Label: React.FC<{x: number; y: number; t: string; size?: number}> = ({x, y, t, size = 22}) => <text x={x} y={y} textAnchor="middle" fontFamily={FONT.head} fontWeight={800} fontSize={size} fill={C.ink} letterSpacing={2}>{t}</text>;

function Turnaround({V}: {V: DesignV2}) {
  const A = V.anatomy, px = 135, gy = 1000;
  const pose = basePose(A, 'neutral');
  const views: [number, string][] = [[0, 'FRONT'], [38, 'THREE-QUARTER'], [90, 'SIDE'], [180, 'BACK']];
  return (<Frame title={`${V.name.toUpperCase()} — character design v2`} sub={`${V.role} · detailed editorial head on an articulated stickman body · ≈5.8 heads tall · front / ¾ / side / back from one rig`}>
    {Array.from({length: 7}).map((_, i) => <g key={i}><line x1={80} x2={1840} y1={gy - i * px} y2={gy - i * px} stroke={C.ink} strokeOpacity={0.12} strokeDasharray="8 8" /><text x={70} y={gy - i * px - 6} textAnchor="end" fontFamily={FONT.body} fontSize={16} fill={C.inkSoft}>{i}</text></g>)}
    {views.map(([th, name], i) => <g key={name}><CharacterModel d={V} pose={pose} theta={th} x={300 + i * 440} groundY={gy} px={px} id={`t${i}`} /><Label x={300 + i * 440} y={gy + 50} t={name} /></g>)}
  </Frame>);
}

function Faces({V}: {V: DesignV2}) {
  const names = Object.keys(EXPRESSIONS) as ExprName[];
  const hp = 240;
  return (<Frame title={`${V.name.toUpperCase()} — facial expression sheet`} sub="12 expressions built from coordinated brow · lid · cheek · mouth · gaze controls (ExpressionController.ts)">
    {names.map((n, i) => {const cx = 190 + (i % 6) * 305, cy = 330 + Math.floor(i / 6) * 390;
      return <g key={n}><g transform={`translate(${cx},${cy}) scale(${hp})`}><Head d={V} e={EXPRESSIONS[n]} view="front" id={`f${i}`} /></g><Label x={cx} y={cy + 172} t={n.toUpperCase()} size={20} /></g>;})}
    {(['front', 'q3', 'side', 'back'] as const).map((v, i) => <g key={v}><g transform={`translate(${1760},${190 + i * 0}) scale(0)`} /></g>)}
  </Frame>);
}

function Details({V}: {V: DesignV2}) {
  const A = V.anatomy;
  return (<Frame title={`${V.name.toUpperCase()} — head views · hands · footwear · wardrobe`} sub="Hands: palm + articulated fingers and thumb · shoes with heel/ball/toe pivots · outfit as separate reusable components">
    {(['front', 'q3', 'side', 'back'] as const).map((v, i) => <g key={v}><g transform={`translate(${170 + i * 260},330) scale(260)`}><Head d={V} e={EXPRESSIONS.neutral} view={v} id={`hv${i}`} /></g><Label x={170 + i * 260} y={500} t={v === 'q3' ? '¾ VIEW' : v.toUpperCase()} size={18} /></g>)}
    {HAND_POSES.map((h, i) => {const x = 1150 + (i % 3) * 250, y = 200 + Math.floor(i / 3) * 175;
      return <g key={h}><Hand d={V} pose={h} x={x - 60} y={y} angle={0} px={520} flip /><Label x={x} y={y + 85} t={h.toUpperCase()} size={16} /></g>;})}
    {/* footwear roll */}
    {[{p: 0.02, t: 'HEEL STRIKE'}, {p: 0.25, t: 'FLAT'}, {p: 0.55, t: 'HEEL-OFF / TOE ROLL'}].map((f, i) => {
      const w = walkPose(f.p, 'normal', A);
      const pose = {...basePose(A), footR: w.footR, footL: {...w.footR, ankle: [w.footR.ankle[0], w.footR.ankle[1], 0.24] as [number, number, number]}};
      return (<g key={f.t}><clipPath id={`fc${i}`}><rect x={90 + i * 330} y={850} width={300} height={170} /></clipPath>
        <g clipPath={`url(#fc${i})`}><CharacterModel d={V} pose={pose} theta={90} x={240 + i * 330 - w.footR.ankle[0] * 330} groundY={1000} px={330} id={`ft${i}`} /></g>
        <line x1={90 + i * 330} x2={390 + i * 330} y1={1000} y2={1000} stroke={C.ink} strokeWidth={2} /><Label x={240 + i * 330} y={1040} t={f.t} size={16} /></g>);
    })}
    <g transform="translate(1110,760)">
      {Object.entries({SUIT: V.palette.suit, LAPEL: V.palette.suitLight, SHIRT: V.palette.shirt, TIE: V.palette.tie, SHOES: V.palette.shoe, WATCH: V.palette.watch, SKIN: V.palette.skin, HAIR: V.palette.hair, SILVER: V.palette.hairSilver}).map(([k, v], i) =>
        <g key={k} transform={`translate(${(i % 5) * 150},${Math.floor(i / 5) * 110})`}><rect width={70} height={56} fill={v} stroke={C.ink} strokeWidth={3} /><text x={0} y={80} fontFamily={FONT.head} fontWeight={800} fontSize={15} fill={C.ink}>{k}</text><text x={0} y={98} fontFamily={FONT.body} fontSize={13} fill={C.inkSoft}>{v}</text></g>)}
    </g>
  </Frame>);
}

function Motion({V}: {V: DesignV2}) {
  const A = V.anatomy, px = 72;
  const phases = ['CONTACT', 'DOWN', 'PASSING', 'UP', 'CONTACT', 'DOWN', 'PASSING', 'UP'];
  const step = 2 * 0.55 / 8; // body travel per eighth (normal walk)
  return (<Frame title={`${V.name.toUpperCase()} — 8-phase walk cycle + key poses`} sub="Walk: contact · down · passing · up (×2) — planted feet locked in world space (no sliding) · key poses from the performance library">
    <line x1={60} x2={1860} y1={520} y2={520} stroke={C.ink} strokeWidth={2} />
    {phases.map((ph, i) => {const w = walkPose(i / 8, 'normal', A); const x = 140 + i * 225;
      return <g key={i}><CharacterModel d={V} pose={w} theta={90} x={x} groundY={520} px={px} id={`w${i}`} />
        <Label x={x} y={556} t={`${i + 1}. ${ph}`} size={16} /></g>;})}
    {['explain', 'point', 'doc', 'phone', 'negotiate', 'sit', 'run', 'surprised', 'angry', 'thinking'].map((n, i) => {
      const x = 120 + i * 186, th = n === 'run' ? 90 : n === 'sit' ? 70 : 35;
      return <g key={n}>
        {n === 'sit' && <g><rect x={x - 70} y={1000 - 1.5 * 62} width={110} height={14} fill="#5B6670" stroke={C.ink} strokeWidth={2} /><rect x={x - 68} y={1000 - 1.5 * 62 - 110} width={14} height={120} fill="#5B6670" stroke={C.ink} strokeWidth={2} /><rect x={x - 62} y={1000 - 1.5 * 62 + 14} width={8} height={76} fill={C.ink} /></g>}
        <CharacterModel d={V} pose={keyPose(n, A)} theta={th} x={x} groundY={1000} px={62} id={`k${i}`} />
        <Label x={x} y={1040} t={n.toUpperCase()} size={15} /></g>;
    })}
  </Frame>);
}

function Cast() {
  const A = CAST_V2.victor.anatomy, px = 140, gy = 1000;
  const list = Object.values(CAST_V2);
  return (<Frame title="PAPER BILLIONS — core cast v2" sub="One anatomy and rendering standard (set by Victor Hale) · individual heads, silhouettes, wardrobes and walk styles">
    {list.map((V, i) => <g key={V.key}><CharacterModel d={V} pose={basePose(V.anatomy, (['confident', 'determined', 'suspicious', 'neutral'] as const)[i])} theta={[30, -30, 25, -25][i]} x={290 + i * 450} groundY={gy} px={px} id={`c${i}`} />
      <Label x={290 + i * 450} y={gy + 44} t={V.name.toUpperCase()} size={24} /><text x={290 + i * 450} y={gy + 70} textAnchor="middle" fontFamily={FONT.body} fontSize={17} fill={C.inkSoft}>{V.role}</text></g>)}
  </Frame>);
}
export const CharacterSheet: React.FC<{page: string; who?: string}> = ({page, who = 'victor'}) => {
  const V = CAST_V2[who] ?? CAST_V2.victor;
  return page === 'cast' ? <Cast /> : page === 'faces' ? <Faces V={V} /> : page === 'details' ? <Details V={V} /> : page === 'motion' ? <Motion V={V} /> : <Turnaround V={V} />;
};

/** Animated preview: walk styles in side view + a turn to camera. World-space travel = walk speed, so locked feet must not slide. */
import {useCurrentFrame} from 'remotion';
import {walkSpeed, type WalkStyle} from './WalkCycle';
import {WALK_STYLES} from './WalkCycle';
export const WalkPreview: React.FC = () => {
  const V = CAST_V2.victor;
  const f = useCurrentFrame(), t = f / 24, A = V.anatomy, px = 110, gy = 900;
  const seq: [WalkStyle, number][] = [['normal', 4], ['confident', 4], ['tired', 4], ['nervous', 3]];
  let t0 = 0, style: WalkStyle = 'normal';
  for (const [s, d] of seq) {if (t < t0 + d) {style = s; break;} t0 += d;}
  const lt = t - t0, sp = walkSpeed(style) * px;
  const phi = lt / WALK_STYLES[style].cycle;
  const x = 120 + sp * lt;
  return (<Frame title={`VICTOR HALE — walk preview: ${style.toUpperCase()}`} sub="24 fps · body travels at exactly the stride speed, so planted feet stay locked to the floor">
    {Array.from({length: 40}).map((_, i) => <line key={i} x1={i * 50} x2={i * 50} y1={gy} y2={gy + 14} stroke={C.ink} strokeOpacity={0.35} />)}
    <line x1={0} x2={1920} y1={gy} y2={gy} stroke={C.ink} strokeWidth={3} />
    <CharacterModel d={V} pose={walkPose(phi, style, A)} theta={90} x={x} groundY={gy} px={px} id="wp" />
  </Frame>);
};
