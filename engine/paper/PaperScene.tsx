/**
 * Scene composer: camera controller + parallax controller + paper texture system.
 * Layer order: bg → mid (+crowd) → main (+characters) → fg → paper grain → mood light.
 */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, W, H} from './style';
import {track} from './timeline';
import {environment} from './Environments';
import {Character} from './Character';
import {Chart, Figure, Headline, WorldMap, Tag} from './graphics';
import {Door, placedItems} from './Objects';
import type {Scene} from './types';

export const DEPTH = {bg: 0.3, mid: 0.65, main: 1, fg: 1.35};

/** Parallax: a layer at depth d moves d× the camera offset and scales with zoom^d. */
export const layerTransform = (cam: {x: number; y: number; zoom: number}, d: number) => {
  const z = Math.pow(cam.zoom, d);
  return `translate(${W / 2},${H / 2}) scale(${z}) translate(${-W / 2 - (cam.x - W / 2) * d},${-H / 2 - (cam.y - H / 2) * d})`;
};

export const PaperDefs: React.FC = () => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 3) % 8; // "ink boil": outlines re-jitter every 3 frames like hand-drawn animation
  return (<defs>
    <filter id="pb-ink" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={seed} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={2.6} xChannelSelector="R" yChannelSelector="G" />
    </filter>
    <filter id="pb-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx={4} dy={7} stdDeviation={3} floodColor={C.ink} floodOpacity={0.22} /></filter>
    <filter id="pb-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={3} seed={7} />
      <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.28  0 0 0 0 0.18  0 0 0 0.55 -0.12" />
    </filter>
    <filter id="pb-fibers" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.07" numOctaves={2} seed={3} />
      <feColorMatrix values="0 0 0 0 0.4  0 0 0 0 0.32  0 0 0 0 0.2  0 0 0 0.35 -0.1" />
    </filter>
    <radialGradient id="pb-vignette" cx="50%" cy="50%" r="75%"><stop offset="55%" stopColor={C.ink} stopOpacity={0} /><stop offset="100%" stopColor={C.ink} stopOpacity={0.42} /></radialGradient>
    <radialGradient id="pb-crisis" cx="50%" cy="45%" r="70%"><stop offset="30%" stopColor={C.red} stopOpacity={0} /><stop offset="100%" stopColor={C.red} stopOpacity={0.38} /></radialGradient>
    <radialGradient id="pb-warm" cx="30%" cy="20%" r="90%"><stop offset="0%" stopColor="#FFD9A0" stopOpacity={0.22} /><stop offset="100%" stopColor="#FFD9A0" stopOpacity={0} /></radialGradient>
    <clipPath id="pb-ticker"><rect x={-200} y={40} width={1700} height={86} /></clipPath>
  </defs>);
};

/** Paper texture overlay (static grain + fibres + vignette) and mood lighting. */
export const PaperGrade: React.FC<{mood?: Scene['mood']; t: number}> = ({mood, t}) => (<g pointerEvents="none">
  <rect width={W} height={H} filter="url(#pb-grain)" style={{mixBlendMode: 'multiply'}} />
  <rect width={W} height={H} filter="url(#pb-fibers)" style={{mixBlendMode: 'multiply'}} opacity={0.6} />
  {mood === 'warm' && <rect width={W} height={H} fill="url(#pb-warm)" />}
  {mood === 'crisis' && <rect width={W} height={H} fill="url(#pb-crisis)" opacity={0.75 + 0.25 * Math.sin(t * 3)} style={{mixBlendMode: 'multiply'}} />}
  <rect width={W} height={H} fill="url(#pb-vignette)" />
</g>);

export const PaperScene: React.FC<{scene: Scene; t: number}> = ({scene, t}) => {
  const cam = track(scene.camera.map((k) => ({...k})), t, ['x', 'y', 'zoom']) as {x: number; y: number; zoom: number};
  const env = environment(scene.environment, t);
  const g = scene.graphics;
  const chars = (layer: 'mid' | 'main' | 'fg') => scene.characters.filter((c) => (c.layer ?? 'main') === layer && t >= (c.enter ?? -Infinity))
    .map((c) => <Character key={c.id} c={c} t={t} groundY={layer === 'mid' ? env.midGroundY : env.groundY} />);
  const sc = env.screen;
  return (
    <g>
      <g transform={layerTransform(cam, DEPTH.bg)}>{env.bg}</g>
      <g transform={layerTransform(cam, DEPTH.mid)} filter="url(#pb-shadow)">
        {env.mid}
        {(scene.objects ?? []).filter((o) => o.type === 'door' && (o.layer ?? 'mid') === 'mid').map((o) => <Door key={o.id} o={o as never} t={t} />)}
        {sc && <svg x={sc.x} y={sc.y} width={sc.w} height={sc.h} viewBox={`0 0 ${sc.w} ${sc.h}`}><rect width={sc.w} height={sc.h} fill="#1f2a38" />
          {g.filter((x) => x.type === 'chart' && x.layer === 'screen').map((x, i) => <Chart key={i} g={x as never} t={t} />)}</svg>}
        {g.filter((x) => x.type === 'chart' && x.layer === 'mid').map((x, i) => <Chart key={i} g={x as never} t={t} />)}
        <g filter="url(#pb-ink)">{chars('mid')}</g>
      </g>
      <g transform={layerTransform(cam, DEPTH.main)}>
        {env.main}
        {(scene.objects ?? []).filter((o) => o.type === 'door' && o.layer === 'main').map((o) => <Door key={o.id} o={o as never} t={t} />)}
        {placedItems(scene, t, 'main')}
        {g.filter((x) => x.type === 'map').map((x, i) => <WorldMap key={i} g={x as never} t={t} />)}
        {g.filter((x) => x.type === 'chart' && x.layer === 'main').map((x, i) => <g key={i} filter="url(#pb-shadow)"><Chart g={x as never} t={t} /></g>)}
        <g filter="url(#pb-ink)"><g filter="url(#pb-shadow)">{chars('main')}</g></g>
        {scene.characters.filter((c) => c.label && t >= c.label.t - 0.1 && t <= c.label.until + 0.4).map((c) => {
          const x = c.path.length > 1 ? track(c.path.map((k) => ({...k, ease: k.ease ?? 'sine.inOut'})), t, ['x']).x : c.path[0].x;
          const a = Math.min(1, (t - c.label!.t) / 0.35) * (1 - Math.max(0, (t - c.label!.until) / 0.4));
          return <Tag key={c.id} x={x} y={(c.y ?? env.groundY) - 380 * (c.scale ?? 1)} text={c.label!.text} appear={a} />;
        })}
      </g>
      <g transform={layerTransform(cam, DEPTH.fg)} filter="url(#pb-shadow)">{env.fg}
        {placedItems(scene, t, 'fg')}
        <g filter="url(#pb-ink)">{chars('fg')}</g>
        {g.filter((x) => x.type === 'chart' && x.layer === 'fg').map((x, i) => <Chart key={i} g={x as never} t={t} />)}
      </g>
      {g.filter((x) => x.type === 'figure').map((x, i) => <Figure key={i} g={x as never} t={t} />)}
      {g.filter((x) => x.type === 'headline').map((x, i) => <Headline key={i} g={x as never} t={t} />)}
      <PaperGrade mood={scene.mood} t={t} />
    </g>
  );
};
