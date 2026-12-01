/**
 * PAPER BILLIONS composition: scene transition engine, captions, audio sync + mix.
 * Transitions: paper-slide (sheet pushed off with shadow), paper-tear (jagged torn
 * edge reveals the next sheet underneath), fold, cut.
 */
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {C, FONT, W, H} from './style';
import {PaperDefs, PaperScene} from './PaperScene';
import {hash, smooth, prog} from './timeline';
import type {PaperSpec, Scene, Caption} from './types';

const tearPath = (x: number, seed: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 24; i++) {const y = (i / 24) * H; pts.push(`${x + (hash(seed + i) - 0.5) * 46 + Math.sin(i * 1.7) * 10},${y}`);}
  return pts;
};

const Captions: React.FC<{caps: Caption[]; t: number}> = ({caps, t}) => {
  const c = caps.find((k) => t >= k.start - 0.05 && t <= k.end + 0.15);
  if (!c) return null;
  const a = smooth((t - c.start + 0.05) / 0.15) * (1 - smooth((t - c.end) / 0.15));
  const size = 36, text = c.words.map((w) => w.w).join(' ');
  const width = Math.min(W * 0.84, text.length * size * 0.52 + 60);
  return (<div style={{position: 'absolute', left: 0, right: 0, bottom: 44, display: 'flex', justifyContent: 'center', opacity: a}}>
    <div style={{maxWidth: width, background: C.card, border: `3px solid ${C.ink}`, boxShadow: `5px 6px 0 rgba(29,27,25,0.25)`, padding: '10px 22px', transform: 'rotate(-0.6deg)',
      fontFamily: FONT.body, fontWeight: 800, fontSize: size, lineHeight: 1.2, color: C.ink, textAlign: 'center'}}>
      {c.words.map((w, i) => {const on = t >= w.s - 0.02; const cur = t >= w.s && t <= w.e + 0.08;
        return <span key={i} style={{opacity: on ? 1 : 0.38, color: cur ? C.red : C.ink, transition: 'none'}}>{w.w}{i < c.words.length - 1 ? ' ' : ''}</span>;})}
    </div>
  </div>);
};

function SceneLayer({s, t, style}: {s: Scene; t: number; style?: React.CSSProperties}) {
  return (<svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, ...style}}>
    <PaperDefs /><PaperScene scene={s} t={t} /></svg>);
}

export const PaperVideo: React.FC<{spec: PaperSpec}> = ({spec}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const scenes = spec.scenes;
  // active scene = last scene whose start <= t; previous scene stays visible during the incoming transition
  let i = scenes.findIndex((s, k) => t >= s.start && (k === scenes.length - 1 || t < scenes[k + 1].start));
  if (i < 0) i = 0;
  const cur = scenes[i], prev = scenes[i - 1];
  const tr = cur.transitionIn ?? {type: 'cut', duration: 0};
  const p = tr.duration > 0 ? Math.min(1, (t - cur.start) / tr.duration) : 1;
  let content: React.ReactNode;
  if (!prev || p >= 1 || tr.type === 'cut') content = <SceneLayer s={cur} t={t - cur.start} />;
  else if (tr.type === 'paper-slide') {
    const e = prog(p, [0, 1], 'power3.inOut');
    content = (<>
      <SceneLayer s={cur} t={t - cur.start} style={{transform: `translateX(${(1 - e) * 18}%) scale(${1.04 - 0.04 * e})`}} />
      <SceneLayer s={prev} t={t - prev.start} style={{transform: `translateX(${-e * 105}%) rotate(${-e * 3}deg)`, boxShadow: '18px 0 30px rgba(0,0,0,0.35)'}} />
    </>);
  } else if (tr.type === 'paper-tear') {
    const e = prog(p, [0, 1], 'power2.in');
    const x = -80 + e * (W + 200);
    const edge = tearPath(x, 17);
    const keep = `polygon(${edge.map((q) => q.split(',').map((v) => v + 'px').join(' ')).join(',')}, ${W + 300}px ${H}px, ${W + 300}px 0px)`;
    content = (<>
      <SceneLayer s={cur} t={t - cur.start} />
      <div style={{position: 'absolute', inset: 0, clipPath: keep, transform: `translate(${e * 60}px, ${e * 18}px) rotate(${e * 2.5}deg)`, filter: 'drop-shadow(-8px 4px 6px rgba(0,0,0,0.4))'}}>
        <SceneLayer s={prev} t={t - prev.start} />
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}><polyline points={edge.join(' ')} fill="none" stroke={C.paperLight} strokeWidth={14} /><polyline points={edge.join(' ')} fill="none" stroke={C.paperShade} strokeWidth={3} transform="translate(5,0)" /></svg>
      </div>
    </>);
  } else { // fold
    const e = prog(p, [0, 1], 'power2.inOut');
    content = (<>
      <SceneLayer s={cur} t={t - cur.start} />
      <div style={{position: 'absolute', inset: 0, transformOrigin: 'left center', transform: `perspective(1400px) rotateY(${-e * 92}deg)`, filter: `brightness(${1 - e * 0.4})`}}><SceneLayer s={prev} t={t - prev.start} /></div>
    </>);
  }
  // ---- multi-layer mix: L1 narration · L2 music · L3–L7 event-driven cues ----
  const m = spec.audio.music;
  const Lg = {narration: 1, music: 1, character: 1, ambience: 1, action: 1, transition: 1, accent: 1, ...(spec.audio.layers ?? {})} as Record<string, number>;
  const layerName: Record<number, string> = {3: 'character', 4: 'ambience', 5: 'action', 6: 'transition', 7: 'accent'};
  const voActive = (tt: number) => spec.audio.vo.some((v) => tt >= v.start - 0.25 && tt <= v.start + (v.duration ?? 0) + 0.35);
  const voEnv = (tt: number) => {let a = 0; for (let d = -0.3; d <= 0.301; d += 0.1) a += voActive(tt + d) ? 1 : 0; return a / 7;}; // smoothed 0..1
  const silence = (tt: number) => {for (const [a, z] of spec.audio.silences ?? []) {if (tt >= a - 0.15 && tt <= z + 0.1) return Math.min(1, Math.min(tt - (a - 0.15), z + 0.1 - tt) / 0.15);} return 0;};
  const mutes = new Set<string>(((spec as unknown as {mute?: string[]}).mute) ?? []);
  return (
    <AbsoluteFill style={{backgroundColor: C.paper}}>
      {content}
      <Captions caps={spec.captions} t={t} />
      {!mutes.has('narration') && spec.audio.vo.map((v, k) => <Sequence key={`vo${k}`} from={Math.round(v.start * fps)}><Audio src={staticFile(v.src)} volume={v.volume * Lg.narration} /></Sequence>)}
      {!mutes.has('action') && spec.audio.sfx.map((v, k) => <Sequence key={`sfx${k}`} from={Math.max(0, Math.round(v.start * fps))}><Audio src={staticFile(v.src)} volume={v.volume} /></Sequence>)}
      {(spec.audio.cues ?? []).filter((c) => !mutes.has(layerName[c.layer])).map((c, k) => {
        const from = Math.max(0, Math.round(c.start * fps));
        const duck = c.layer === 4 ? 0.6 : 0.85; // keep narration intelligible: ambience and effects step back under the voice
        return <Sequence key={`cue${k}`} from={from} durationInFrames={Math.max(1, Math.ceil(((c.duration ?? 1) + 0.1) * fps))}>
          <Audio src={staticFile(c.src)} volume={(f) => Lg[layerName[c.layer]] * (1 - (1 - duck) * voEnv((from + f) / fps))} />
        </Sequence>;
      })}
      {m && !mutes.has('music') && <Sequence from={Math.round(m.start * fps)}><Audio src={staticFile(m.src)} volume={(f) => {
        const tt = f / fps + m.start;
        const fadeIn = interpolate(tt, [m.start, m.start + 1.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const fadeOut = interpolate(tt, [spec.duration - 1.8, spec.duration], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return Lg.music * m.volume * fadeIn * fadeOut * (1 - (1 - m.duckTo) * voEnv(tt)) * (1 - silence(tt));
      }} /></Sequence>}
    </AbsoluteFill>
  );
};
