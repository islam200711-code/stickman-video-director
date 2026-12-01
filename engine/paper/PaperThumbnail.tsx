/**
 * PAPER BILLIONS thumbnail renderer (1280×720 still). It reuses the exact scene renderer, characters and
 * graphics, so thumbnails stay visually continuous with the episode.
 * concepts.json → {selected: 1-3, concepts: [ThumbSpec × 3]}
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, FONT, W, H} from './style';
import {PaperDefs, PaperScene} from './PaperScene';
import type {Scene} from './types';

export type ThumbSpec = {
  name: string; headline_idea: string; why: string;
  scene: Omit<Scene, 'start' | 'duration'> & {duration?: number};
  t: number;                                   // scene time to freeze (pick a peak pose / finished graphic)
  headline: {text: string; color?: string; x: number; y: number; size?: number; rotate?: number; maxWidth?: number};
  sub?: {text: string; x: number; y: number; color?: string};
  arrow?: {from: [number, number]; to: [number, number]; color?: string};
  badge?: {text: string; x: number; y: number; color?: string};
};

export const PaperThumbnail: React.FC<{thumb: ThumbSpec}> = ({thumb}) => {
  const sc = {start: 0, duration: 10, ...thumb.scene} as Scene;
  const h = thumb.headline, size = h.size ?? 112;
  return (
    <AbsoluteFill style={{backgroundColor: C.paper}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
        <PaperDefs /><PaperScene scene={sc} t={thumb.t} />
        {thumb.arrow && (() => {
          const [a, b] = [thumb.arrow.from, thumb.arrow.to]; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
          const hd = (s: number) => `${b[0] - Math.cos(ang - s) * 46},${b[1] - Math.sin(ang - s) * 46}`;
          const col = thumb.arrow.color ?? C.red;
          return (<g filter="url(#pb-shadow)">
            <path d={`M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${Math.min(a[1], b[1]) - 60} ${b[0]},${b[1]}`} stroke={C.ink} strokeWidth={22} fill="none" strokeLinecap="round" />
            <path d={`M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${Math.min(a[1], b[1]) - 60} ${b[0]},${b[1]}`} stroke={col} strokeWidth={13} fill="none" strokeLinecap="round" />
            <polygon points={`${b[0] + Math.cos(ang) * 10},${b[1] + Math.sin(ang) * 10} ${hd(0.5)} ${hd(-0.5)}`} fill={col} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
          </g>);
        })()}
      </svg>
      {/* headline: torn paper card with heavy ink type */}
      <div style={{position: 'absolute', left: h.x, top: h.y, transform: `rotate(${h.rotate ?? -3}deg)`, maxWidth: h.maxWidth ?? 640,
        background: C.card, border: `6px solid ${C.ink}`, boxShadow: '12px 14px 0 rgba(29,27,25,0.35)', padding: '8px 26px 14px'}}>
        <div style={{fontFamily: FONT.head, fontWeight: 900, fontSize: size, lineHeight: 0.98, letterSpacing: -2, color: h.color ?? C.ink, textTransform: 'uppercase'}}>{h.text}</div>
      </div>
      {thumb.sub && <div style={{position: 'absolute', left: thumb.sub.x, top: thumb.sub.y, transform: 'rotate(2deg)', background: thumb.sub.color ?? C.red, color: '#fff',
        fontFamily: FONT.head, fontWeight: 900, fontSize: 44, padding: '4px 18px', border: `5px solid ${C.ink}`, textTransform: 'uppercase'}}>{thumb.sub.text}</div>}
      {thumb.badge && <div style={{position: 'absolute', left: thumb.badge.x, top: thumb.badge.y, width: 150, height: 150, borderRadius: 75, background: thumb.badge.color ?? C.gold,
        border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: FONT.head, fontWeight: 900, fontSize: 34, lineHeight: 1, color: C.ink, transform: 'rotate(8deg)'}}>{thumb.badge.text}</div>}
    </AbsoluteFill>
  );
};
