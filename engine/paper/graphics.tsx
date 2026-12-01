/** Motion graphics: charts, count-ups, maps (Natural Earth, d3-geo), headlines, labels. All data-driven, all frame-deterministic. */
import React from 'react';
import {geoNaturalEarth1, geoPath, geoInterpolate, geoGraticule10} from 'd3-geo';
import {feature} from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import {C, FONT, W, H} from './style';
import {prog, clamp01, smooth} from './timeline';
import type {Graphic} from './types';

export const fmt = (v: number, c: {prefix?: string; suffix?: string; decimals?: number}) =>
  `${c.prefix ?? ''}${v.toLocaleString('en-US', {minimumFractionDigits: c.decimals ?? 0, maximumFractionDigits: c.decimals ?? 0})}${c.suffix ?? ''}`;

/** Paper tag label (typography integrated into the world: pinned paper slip with shadow). */
export const Tag: React.FC<{x: number; y: number; text: string; color?: string; size?: number; appear?: number; rotate?: number}> = ({x, y, text, color = C.ink, size = 22, appear = 1, rotate = -2}) => {
  const w = text.length * size * 0.66 + 26, h = size + 18, a = smooth(appear);
  return (<g transform={`translate(${x},${y + (1 - a) * 14}) rotate(${rotate}) scale(${0.85 + 0.15 * a})`} opacity={a}>
    <rect x={-w / 2 + 4} y={-h / 2 + 5} width={w} height={h} fill={C.ink} opacity={0.18} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={C.card} stroke={C.ink} strokeWidth={2.6} />
    <rect x={-w / 2} y={-h / 2} width={7} height={h} fill={color} />
    <text x={4} y={size * 0.36} textAnchor="middle" fontFamily={FONT.head} fontWeight={800} fontSize={size} fill={C.ink} letterSpacing={0.5}>{text}</text>
  </g>);
};

export const Chart: React.FC<{g: Extract<Graphic, {type: 'chart'}>; t: number}> = ({g, t}) => {
  const p = prog(t, g.draw, 'power1.inOut');
  const n = g.data.length, max = Math.max(...g.data), min = Math.min(...g.data);
  const pts = g.data.map((v, i) => [g.x + 30 + (i / (n - 1)) * (g.w - 50), g.y + g.h - 26 - ((v - min) / (max - min || 1)) * (g.h - 70)] as [number, number]);
  const d = `M${pts.map((q) => q.join(',')).join('L')}`;
  const color = g.color ?? C.green;
  const cut = Math.max(1, Math.round(p * (n - 1)));
  const head = (() => {const f = p * (n - 1), i = Math.min(n - 2, Math.floor(f)), u = f - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];})();
  const area = `M${pts[0][0]},${g.y + g.h - 26} L${pts.slice(0, cut + 1).map((q) => q.join(',')).join('L')} L${head[0]},${head[1]} L${head[0]},${g.y + g.h - 26} Z`;
  const appear = smooth((t - g.draw[0] + 0.6) / 0.5);
  const pulse = 1 + 0.25 * Math.sin(t * 7);
  return (<g opacity={appear}>
    <rect x={g.x + 6} y={g.y + 8} width={g.w} height={g.h} fill={C.ink} opacity={0.18} />
    <rect x={g.x} y={g.y} width={g.w} height={g.h} fill={C.card} stroke={C.ink} strokeWidth={3} />
    {[0.25, 0.5, 0.75].map((k) => <line key={k} x1={g.x + 22} x2={g.x + g.w - 14} y1={g.y + 30 + k * (g.h - 60)} y2={g.y + 30 + k * (g.h - 60)} stroke={C.ink} strokeOpacity={0.12} strokeWidth={1.5} strokeDasharray="6 6" />)}
    <path d={`M${g.x + 22},${g.y + 20} L${g.x + 22},${g.y + g.h - 26} L${g.x + g.w - 14},${g.y + g.h - 26}`} stroke={C.ink} strokeWidth={2.6} fill="none" />
    <path d={area} fill={color} opacity={0.16} />
    <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke={C.ink} strokeWidth={9} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke={color} strokeWidth={5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    {p > 0.01 && <circle cx={head[0]} cy={head[1]} r={7 * pulse} fill={color} stroke={C.ink} strokeWidth={2.5} />}
    {(g.points ?? []).map((q) => {const pp = pts[q.i]; const on = p * (n - 1) >= q.i - 0.05; return on ? <g key={q.i}><circle cx={pp[0]} cy={pp[1]} r={6} fill={C.card} stroke={C.ink} strokeWidth={2.5} /><text x={pp[0]} y={pp[1] < g.y + g.h * 0.3 ? pp[1] + 26 : pp[1] - 14} textAnchor="middle" fontFamily={FONT.head} fontWeight={800} fontSize={Math.max(11, g.h * 0.05)} fill={C.ink} stroke={C.card} strokeWidth={4} paintOrder="stroke">{q.text}</text></g> : null;})}
    {g.label && <text x={g.x + 26} y={g.y + 22} fontFamily={FONT.head} fontWeight={800} fontSize={Math.max(11, g.h * 0.06)} fill={C.ink} letterSpacing={1}>{g.label}</text>}
    {g.count && <text x={g.x + g.w - 18} y={g.y + g.h * 0.36} textAnchor="end" fontFamily={FONT.head} fontWeight={900} fontSize={g.h * 0.2} fill={color} stroke={C.ink} strokeWidth={1.2}>{fmt(g.count.from + (g.count.to - g.count.from) * p, g.count)}</text>}
    {g.note && <text x={g.x + g.w - 16} y={g.y + g.h - 8} textAnchor="end" fontFamily={FONT.body} fontWeight={600} fontSize={Math.max(9, g.h * 0.045)} fill={C.inkSoft}>{g.note}</text>}
  </g>);
};

export const Figure: React.FC<{g: Extract<Graphic, {type: 'figure'}>; t: number}> = ({g, t}) => {
  const a = smooth((t - g.t) / 0.35) * (1 - smooth((t - g.until) / 0.3));
  if (a <= 0) return null;
  const v = g.count ? fmt(g.count.from + (g.count.to - g.count.from) * prog(t, [g.t, g.t + (g.count.dur ?? 1.4)], 'power3.out'), g.count) : g.text;
  return (<g transform={`translate(${g.x},${g.y}) scale(${0.9 + 0.1 * a}) rotate(-3)`} opacity={a}>
    <text textAnchor="middle" fontFamily={FONT.head} fontWeight={900} fontSize={g.size ?? 92} fill={g.color ?? C.green} stroke={C.ink} strokeWidth={3.5} paintOrder="stroke" letterSpacing={-2}>{v}</text>
    {g.sub && <text y={(g.size ?? 92) * 0.43} textAnchor="middle" fontFamily={FONT.head} fontWeight={800} fontSize={Math.max(16, (g.size ?? 92) * 0.26)} fill={C.ink} letterSpacing={3}>{g.sub}</text>}
  </g>);
};

export const Headline: React.FC<{g: Extract<Graphic, {type: 'headline'}>; t: number}> = ({g, t}) => {
  const a = prog(t, [g.t, g.t + 0.45], 'back.out(1.6)'), o = 1 - smooth((t - g.until) / 0.3);
  if (t < g.t || o <= 0) return null;
  return (<g transform={`translate(${W / 2},${H * 0.3}) rotate(${-4 + a * 2}) scale(${0.5 + a * 0.5})`} opacity={o}>
    <rect x={-330} y={-80} width={660} height={160} fill={C.card} stroke={C.ink} strokeWidth={3} />
    <text y={-46} textAnchor="middle" fontFamily={FONT.serif} fontWeight={700} fontSize={20} fill={C.inkSoft} letterSpacing={4}>{g.kicker ?? 'THE DAILY LEDGER'}</text>
    <line x1={-300} x2={300} y1={-34} y2={-34} stroke={C.ink} strokeWidth={2} />
    <text y={22} textAnchor="middle" fontFamily={FONT.serif} fontWeight={700} fontSize={44} fill={C.ink}>{g.text}</text>
  </g>);
};

// ---------- maps ----------
type Feat = {id?: string; properties: {name: string}; type: string; geometry: unknown};
const COUNTRIES = (feature(world as never, (world as never as {objects: {countries: never}}).objects.countries) as unknown as {features: Feat[]}).features;
/** Projection cache per map centre longitude (centre on the Pacific for US–Asia stories so routes never wrap). */
const PROJ = new Map<number, {project: (p: [number, number]) => [number, number]; path: ReturnType<typeof geoPath>; grat: string; sphere: string; land: {id: string; name: string; d: string}[]}>();
export function mapProjection(centerLon = 0) {
  let m = PROJ.get(centerLon);
  if (!m) {
    const projection = geoNaturalEarth1().rotate([-centerLon, 0]).fitExtent([[40, 40], [W - 40, H - 40]], {type: 'Sphere'} as never);
    const path = geoPath(projection);
    m = {project: (p) => projection(p) as [number, number], path, grat: path(geoGraticule10()) ?? '', sphere: path({type: 'Sphere'} as never) ?? '',
      land: COUNTRIES.map((f) => ({id: String(f.id ?? ''), name: f.properties.name, d: path(f as never) ?? ''}))};
    PROJ.set(centerLon, m);
  }
  return m;
}

/** Overhead world map with highlighted countries (ISO 3166 numeric ids), great-circle routes, a drawn barrier line. */
export const WorldMap: React.FC<{g: Extract<Graphic, {type: 'map'}>; t: number}> = ({g, t}) => {
  const hl = new Map(g.highlight.map((h) => [h.id, h]));
  const {project, path, grat: GRAT, sphere: SPHERE, land: LAND} = mapProjection(g.focus?.[0] ?? 0);
  return (<g>
    <path d={SPHERE} fill="#E6DCC4" stroke={C.ink} strokeWidth={3} />
    <path d={GRAT} fill="none" stroke={C.ink} strokeOpacity={0.09} strokeWidth={1} />
    <g filter="url(#pb-shadow)">
      {LAND.map((c) => {
        const h = hl.get(c.id); const k = h ? smooth((t - h.at) / 0.6) : 0;
        return <path key={c.id + c.name} d={c.d} fill={h && k > 0 ? mixHex(C.card, h.color, k) : C.card} stroke={C.ink} strokeWidth={1.1} strokeLinejoin="round" />;
      })}
    </g>
    {(g.routes ?? []).map((r, i) => {
      const interp = geoInterpolate(r.from, r.to);
      const pts = Array.from({length: 41}, (_, k) => project(interp(k / 40) as [number, number]));
      const d = `M${pts.map((q) => q.join(',')).join('L')}`;
      const p = prog(t, r.draw, 'sine.inOut');
      const s = pts[Math.min(40, Math.floor(p * 40))];
      return (<g key={i}>
        <mask id={`pb-route-${i}`}><path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} stroke="#fff" strokeWidth={14} fill="none" /></mask>
        <path d={d} stroke={r.color} strokeWidth={4} fill="none" strokeDasharray={r.dashed ? '10 8' : undefined} strokeLinecap="round" mask={`url(#pb-route-${i})`} />
        {r.ship && p > 0.02 && <g transform={`translate(${s[0]},${s[1]})`}><path d="M-12,0 L12,0 L8,8 L-8,8 Z M-4,0 L-4,-9 L5,-9 L5,0" fill={C.card} stroke={C.ink} strokeWidth={2} /></g>}
      </g>);
    })}
    {g.highlight.map((h) => {
      const f = COUNTRIES.find((c) => String(c.id) === h.id); if (!f) return null;
      const [cx, cy] = path.centroid(f as never);
      return <Tag key={h.id} x={cx} y={cy} text={h.label} color={h.color} size={18} appear={clamp01((t - h.at - 0.3) / 0.4)} />;
    })}
    {g.barrier && (() => {
      const a = project(g.barrier.a), b = project(g.barrier.b), p = prog(t, g.barrier.draw, 'power2.inOut');
      const e = [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (p <= 0.01) return null;
      return (<g>
        <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={C.ink} strokeWidth={12} strokeLinecap="round" />
        <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={C.red} strokeWidth={7} strokeLinecap="round" strokeDasharray="18 10" />
        <Tag x={b[0] + 30} y={b[1] + 40} text={g.barrier.label} color={C.red} size={20} appear={clamp01((t - g.barrier.draw[1] + 0.2) / 0.4)} rotate={3} />
      </g>);
    })()}
  </g>);
};

function mixHex(a: string, b: string, k: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * k)).join(',')})`;
}
