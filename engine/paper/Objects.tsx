/** Interactive scene objects: doors that open/close, items placed on desks (documents, folders, briefcases, phones). */
import React from 'react';
import {C} from './style';
import {prog} from './timeline';
import type {Item, Scene, SceneObject} from './types';

const st = {stroke: C.ink, strokeWidth: 3, strokeLinejoin: 'round' as const};

export const ItemShape: React.FC<{item: Item; x: number; y: number}> = ({item, x, y}) => {
  switch (item) {
    case 'briefcase': return <g transform={`translate(${x},${y})`}><path d="M-9,-36 v-8 h18 v8" fill="none" {...st} /><rect x={-30} y={-36} width={60} height={38} rx={5} fill="#5a3a22" {...st} /><path d="M-30,-22 h60" stroke={C.ink} strokeWidth={1.6} opacity={0.6} /><rect x={-4} y={-26} width={8} height={6} fill="#C99A3B" stroke={C.ink} strokeWidth={1.2} /></g>;
    case 'folder': return <g transform={`translate(${x},${y}) skewX(-28)`}><rect x={-34} y={-10} width={68} height={10} fill="#C9A06A" {...st} strokeWidth={2.4} /><rect x={-30} y={-13} width={60} height={4} fill={C.card} stroke={C.ink} strokeWidth={1.4} /></g>;
    case 'phone': return <g transform={`translate(${x},${y}) skewX(-28)`}><rect x={-10} y={-5} width={20} height={5} rx={1} fill={C.ink} /></g>;
    default: return <g transform={`translate(${x},${y}) skewX(-30)`}><rect x={-28} y={-6} width={56} height={6} fill={C.card} {...st} strokeWidth={2.2} /><path d="M-20,-3 h34" stroke={C.ink} strokeWidth={1.2} opacity={0.5} /></g>;
  }
};

export const Door: React.FC<{o: Extract<SceneObject, {type: 'door'}>; t: number}> = ({o, t}) => {
  const w = o.w ?? 120, h = o.h ?? 250;
  const p = (o.open ? prog(t, o.open, 'power2.out') : 0) * (1 - (o.close ? prog(t, o.close, 'power2.in') : 0));
  const leafW = w * (1 - 0.82 * p);
  return (<g>
    <rect x={o.x - 10} y={o.y - h - 10} width={w + 20} height={h + 10} fill="#7A5A3A" {...st} />
    <rect x={o.x} y={o.y - h} width={w} height={h} fill="#2C2620" />
    <rect x={o.x} y={o.y - h} width={w} height={h} fill="#E9C98A" opacity={0.25 * p} />
    <g>
      <rect x={o.x} y={o.y - h} width={leafW} height={h} fill={p > 0.5 ? '#8E6A43' : '#A07850'} {...st} />
      {leafW > 30 && <><rect x={o.x + leafW * 0.15} y={o.y - h * 0.85} width={leafW * 0.7} height={h * 0.3} fill="none" stroke={C.ink} strokeWidth={2} opacity={0.5} /><rect x={o.x + leafW * 0.15} y={o.y - h * 0.45} width={leafW * 0.7} height={h * 0.3} fill="none" stroke={C.ink} strokeWidth={2} opacity={0.5} /></>}
      <circle cx={o.x + leafW - 14 * (1 - 0.6 * p)} cy={o.y - h * 0.48} r={6} fill="#C99A3B" stroke={C.ink} strokeWidth={2} />
    </g>
  </g>);
};

/** Items: explicit scene objects + items set down by 'place' actions (appear at the contact frame, t+0.35). */
export function placedItems(scene: Scene, t: number, layer: 'main' | 'fg') {
  const out: React.ReactNode[] = [];
  for (const o of scene.objects ?? []) if (o.type !== 'door' && (o.layer ?? 'fg') === layer && t >= o.appear && t < (o.until ?? Infinity)) out.push(<ItemShape key={o.id} item={o.type} x={o.x} y={o.y} />);
  if (layer === 'fg') for (const c of scene.characters) for (const a of c.actions ?? []) {
    if (a.do === 'place' && a.target && t >= a.t + 0.35) out.push(<ItemShape key={`${c.id}-${a.t}`} item={a.item ?? c.carry?.item ?? 'doc'} x={a.target.x} y={a.target.y} />);
  }
  return out;
}
