/**
 * Environment renderer: modular layered paper sets. Each environment returns
 * depth layers (bg 0.25 · mid 0.6 · main 1 · fg 1.35). The scene applies the
 * camera to each layer with its depth factor (parallax). Characters live in
 * 'mid' (background crowd) or 'main'; 'fg' paints in front of them, so people
 * can walk behind desks and tables.
 */
import React from 'react';
import {C, FONT} from './style';
import {hash} from './timeline';

export type Layers = {groundY: number; midGroundY: number; bg: React.ReactNode; mid: React.ReactNode; main: React.ReactNode; fg: React.ReactNode; screen?: {x: number; y: number; w: number; h: number}};
const st = {stroke: C.ink, strokeWidth: 3, strokeLinejoin: 'round' as const};

function Skyline({y, color, seed, h = 1}: {y: number; color: string; seed: number; h?: number}) {
  const b: React.ReactNode[] = [];
  let x = -400;
  for (let i = 0; x < 1700; i++) {
    const w = 50 + hash(seed + i) * 90, hh = (70 + hash(seed + i * 3.1) * 190) * h;
    b.push(<g key={i}><rect x={x} y={y - hh} width={w} height={hh + 400} fill={color} {...st} strokeWidth={2.4} />
      {Array.from({length: Math.floor(hh / 34)}).map((_, r) => <rect key={r} x={x + 10} y={y - hh + 14 + r * 34} width={w - 20} height={8} fill={C.paperLight} opacity={0.45} />)}
    </g>);
    x += w + 6;
  }
  return <g>{b}</g>;
}

function Boardroom(t: number): Layers {
  const groundY = 640;
  return {
    groundY, midGroundY: 560, screen: {x: 760, y: 120, w: 400, h: 250},
    bg: (<g>
      <rect x={-500} y={-300} width={2300} height={1400} fill={C.sky} />
      <circle cx={260} cy={150} r={70} fill="#F2C27B" opacity={0.85} />
      <Skyline y={430} color="#D9C7A6" seed={3} h={1.25} />
      <Skyline y={470} color="#C2AD87" seed={11} />
    </g>),
    mid: (<g>
      {/* wall with a wide window cut-out */}
      <path d="M-600,-300 H1900 V1000 H-600 Z M-60,70 H700 V470 H-60 Z" fill={C.wall} fillRule="evenodd" {...st} />
      {[100, 260, 420, 580].map((x) => <rect key={x} x={x - 6} y={70} width={12} height={400} fill={C.wall} {...st} strokeWidth={2.4} />)}
      <rect x={-70} y={466} width={780} height={18} fill={C.woodDark} {...st} />
      {/* wall screen frame (graphics with layer 'screen' are drawn inside it) */}
      <rect x={746} y={106} width={428} height={278} fill={C.ink} {...st} rx={6} />
      <rect x={1060} y={384} width={14} height={60} fill={C.ink} />
      {/* company plaque */}
      <rect x={1230} y={150} width={180} height={64} fill={C.card} {...st} />
      <text x={1320} y={192} textAnchor="middle" fontFamily={FONT.head} fontWeight={900} fontSize={26} fill={C.navy} letterSpacing={3}>MERIDIAN</text>
      <path d="M1250,560 q-14,-60 6,-110 q6,40 14,0 q14,40 8,110 Z" fill={C.green} {...st} />
      <rect x={1236} y={556} width={56} height={60} fill={C.woodDark} {...st} />
    </g>),
    main: (<g>
      <rect x={-600} y={groundY - 70} width={2500} height={600} fill={C.floor} {...st} />
      {[-200, 100, 400, 700, 1000, 1300].map((x) => <line key={x} x1={x} y1={groundY - 70} x2={x - 80} y2={groundY + 200} stroke={C.ink} strokeOpacity={0.12} strokeWidth={2} />)}
      {[330, 520, 710].map((x) => <g key={x}><rect x={x - 30} y={groundY - 200} width={60} height={110} rx={14} fill={C.navy} {...st} /><rect x={x - 34} y={groundY - 100} width={68} height={16} fill={C.navy} {...st} /></g>)}
    </g>),
    fg: (<g>
      {/* boardroom table: characters standing behind it are cut at the waist */}
      <path d="M160,548 L1020,548 L1060,600 L120,600 Z" fill={C.wood} {...st} />
      <rect x={120} y={600} width={940} height={26} fill={C.woodDark} {...st} />
      <rect x={160} y={626} width={26} height={120} fill={C.woodDark} {...st} /><rect x={994} y={626} width={26} height={120} fill={C.woodDark} {...st} />
      <g transform="rotate(-6 420 560)"><rect x={380} y={548} width={78} height={22} fill={C.card} {...st} strokeWidth={2} /></g>
      <rect x={760} y={540} width={26} height={30} rx={4} fill={C.card} {...st} strokeWidth={2.4} /><path d="M786,548 q12,2 0,14" stroke={C.ink} strokeWidth={2.4} fill="none" />
      <rect x={1440} y={330} width={38} height={420} fill={C.ink} />
    </g>),
  };
}

function TradingFloor(t: number): Layers {
  const groundY = 660;
  const tick = ['MRDN ▲ 4.2', 'INDEX ▲ 1.1', 'BOND ▼ 0.3', 'OIL ▼ 2.0', 'CHIP ▲ 6.8', 'BANK ▲ 0.9', 'USD ▲ 0.2'];
  const off = (t * 90) % 1400;
  return {
    groundY, midGroundY: 540,
    bg: (<g>
      <rect x={-500} y={-300} width={2400} height={1400} fill="#DCCDB0" />
      {[-300, 100, 500, 900, 1300].map((x) => <rect key={x} x={x} y={-100} width={70} height={700} fill="#CFBD9B" {...st} strokeWidth={2} />)}
      <rect x={-200} y={40} width={1700} height={86} fill={C.ink} {...st} />
      <g clipPath="url(#pb-ticker)">{[0, 1].map((k) => tick.map((s, i) => <text key={`${k}${i}`} x={-off + k * 1400 + i * 200 - 160} y={95} fontFamily={FONT.head} fontWeight={800} fontSize={30} fill={s.includes('▲') ? '#6FD18F' : '#FF6B5E'}>{s}</text>))}</g>
      <text x={640} y={190} textAnchor="middle" fontFamily={FONT.head} fontWeight={900} fontSize={40} fill={C.inkSoft} letterSpacing={18} opacity={0.5}>EXCHANGE</text>
    </g>),
    mid: (<g>
      <rect x={-500} y={500} width={2400} height={500} fill={C.floor} {...st} />
      {[-120, 180, 480, 780, 1080, 1380].map((x) => <g key={x}><rect x={x} y={455} width={190} height={50} fill={C.woodDark} {...st} />
        {[0, 1, 2].map((m) => <g key={m}><rect x={x + 8 + m * 60} y={396} width={54} height={40} fill={C.navy} {...st} strokeWidth={2.2} /><path d={`M${x + 12 + m * 60},${426} l12,-8 l10,5 l14,-14 l10,6`} stroke={m === 1 ? '#FF6B5E' : '#6FD18F'} strokeWidth={2.4} fill="none" /><rect x={x + 32 + m * 60} y={436} width={6} height={20} fill={C.ink} /></g>)}</g>)}
    </g>),
    main: (<g><rect x={-500} y={groundY - 30} width={2400} height={600} fill="#CDB993" {...st} /></g>),
    fg: (<g>
      <rect x={-260} y={560} width={260} height={200} fill={C.woodDark} {...st} />
      <rect x={-230} y={480} width={120} height={84} fill={C.navy} {...st} /><path d="M-220,540 l20,-14 l20,8 l30,-26 l20,10" stroke="#6FD18F" strokeWidth={3} fill="none" />
    </g>),
  };
}

export const GoldBars: React.FC<{x: number; y: number; rows?: number; w?: number}> = ({x, y, rows = 3, w = 6}) => (<g>
  {Array.from({length: rows}).flatMap((_, r) => Array.from({length: w - r}).map((_, i) => {
    const bx = x + i * 58 + r * 29, by = y - r * 26;
    return <g key={`${r}-${i}`}><path d={`M${bx},${by} l8,-24 h40 l8,24 Z`} fill="#D9A93A" stroke={C.ink} strokeWidth={2.6} strokeLinejoin="round" /><path d={`M${bx + 12},${by - 18} h30`} stroke="#F6D77A" strokeWidth={3} /></g>;
  }))}
</g>);

function GoldVault(t: number): Layers {
  const groundY = 650;
  return {
    groundY, midGroundY: 560,
    bg: (<g>
      <rect x={-500} y={-300} width={2400} height={1400} fill="#5E5547" />
      {Array.from({length: 14}).map((_, i) => <rect key={i} x={-300 + i * 140} y={-100} width={136} height={900} fill={i % 2 ? '#665C4D' : '#615848'} stroke={C.ink} strokeOpacity={0.25} strokeWidth={2} />)}
      {/* round vault door, slowly turning wheel */}
      <circle cx={640} cy={300} r={230} fill="#8A8170" {...st} strokeWidth={4} />
      <circle cx={640} cy={300} r={190} fill="#9C9381" {...st} />
      <g transform={`rotate(${t * 6} 640 300)`}>{[0, 60, 120].map((a) => <rect key={a} x={630} y={170} width={20} height={260} rx={8} fill="#6F6757" {...st} transform={`rotate(${a} 640 300)`} />)}<circle cx={640} cy={300} r={36} fill="#C9A24A" {...st} /></g>
    </g>),
    mid: (<g>
      <rect x={-500} y={500} width={2400} height={500} fill="#4E463B" {...st} />
      {[-160, 1000].map((x) => <g key={x}><rect x={x} y={250} width={300} height={260} fill="#3F382F" {...st} />{[0, 1, 2].map((r) => <rect key={r} x={x} y={330 + r * 80} width={300} height={10} fill="#2E2922" />)}<GoldBars x={x + 20} y={325} rows={2} w={4} /><GoldBars x={x + 20} y={405} rows={2} w={4} /><GoldBars x={x + 20} y={485} rows={2} w={4} /></g>)}
    </g>),
    main: (<g><rect x={-500} y={groundY - 40} width={2400} height={600} fill="#6B6152" {...st} />
      {[-200, 100, 400, 700, 1000, 1300].map((x) => <line key={x} x1={x} y1={groundY - 40} x2={x - 90} y2={groundY + 200} stroke={C.ink} strokeOpacity={0.15} strokeWidth={2} />)}</g>),
    fg: (<g>
      <rect x={330} y={575} width={620} height={40} fill="#3A342C" {...st} />
      <rect x={350} y={615} width={24} height={140} fill="#3A342C" {...st} /><rect x={906} y={615} width={24} height={140} fill="#3A342C" {...st} />
      <GoldBars x={400} y={575} rows={3} w={7} />
      <path d={`M${-200},560 L${-40},560`} stroke="#C9A24A" strokeWidth={8} /><path d={`M${1320},560 L${1480},560`} stroke="#C9A24A" strokeWidth={8} />
    </g>),
  };
}

function MapRoom(): Layers {
  return {groundY: 760, midGroundY: 760, bg: <rect x={-600} y={-400} width={2500} height={1500} fill="#D6C7A8" />, mid: null, main: null, fg: null};
}
function PaperStudio(): Layers {
  return {groundY: 600, midGroundY: 560, bg: <rect x={-600} y={-400} width={2500} height={1500} fill={C.paper} />, mid: null,
    main: <rect x={-600} y={600} width={2500} height={400} fill={C.paperShade} {...st} />, fg: null};
}

export function environment(name: string, t: number): Layers {
  switch (name) {
    case 'boardroom': return Boardroom(t);
    case 'trading-floor': return TradingFloor(t);
    case 'world-map': return MapRoom();
    case 'gold-vault': return GoldVault(t);
    default: return PaperStudio();
  }
}
