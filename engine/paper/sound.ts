/**
 * PAPER BILLIONS sound design engine.
 * Derives every sound cue from structured scene events — never placed by hand on the timeline:
 *   L1 narration · L2 music · L3 character interaction · L4 ambience · L5 action/object/graphics
 *   L6 transitions & impacts · L7 emotional accents
 * Footsteps come from the walk cycle's foot-contact frames; action sounds from each action's contact
 * frame (e.g. 'place' touches the desk at +0.35 s); graphics from their reveal times; transitions
 * from their first visible movement. Pan follows the event's on-screen x position.
 */
import {track} from './timeline';
import type {Scene, CharTrack, Action, Item} from './types';
import {W} from './style';

export type LibAsset = {id: string; file: string; category: string; duration: number; volume: number; tags: string[]; features?: {onset_s?: number}};
export type Cue = {t: number; group: string; layer: 3 | 4 | 5 | 6 | 7; gain: number; pan: number; fadeIn?: number; fadeOut?: number; maxDur?: number; loop?: number;
  scene: string; event: string; file?: string};
export type Profile = {music: string; musicVolume: number; duckTo: number; ambienceGain: number; sfxGain: number; accentGain: number; transitionGain: number};

export const LAYERS = {3: 'character', 4: 'ambience', 5: 'action', 6: 'transition', 7: 'accent'} as const;

const STRIDE = 92; // must match Character.tsx gait
const SURFACE: Record<string, string> = {boardroom: 'carpet', 'trading-floor': 'concrete', 'gold-vault': 'concrete', 'paper-studio': 'wood', 'world-map': 'wood'};
const AMBIENCE: Record<string, string> = {boardroom: 'ambience/boardroom', 'trading-floor': 'ambience/trading-floor', 'gold-vault': 'ambience/vault', 'paper-studio': 'ambience/office', 'world-map': 'ambience/map-room'};

/** Action → sound events at the action's contact frames: [offset s, library group, relative gain]. */
const ACTION_SFX: Partial<Record<Action, [number, string, number][]>> = {
  'open-door': [[0.15, 'character/door-handle', 0.8]],
  'pick-up': [[0.35, 'paper/paper-handle', 0.9]],
  decide: [[0.37, 'character/desk-knock', 1]],
  sit: [[0.05, 'character/sit-down', 1]], 'stand-up': [[0, 'character/stand-up', 1]],
  handshake: [[0.3, 'character/handshake', 1]],
  type: [[0.05, 'business/typing', 0.7]], phone: [[0.15, 'character/phone-handle', 0.9]], sign: [[0.1, 'character/pen-write', 0.8]],
  'hold-doc': [[0.12, 'paper/paper-handle', 0.6]], shock: [[0, 'character/cloth', 0.55]], celebrate: [[0, 'character/cloth', 0.45]],
  present: [[0.05, 'character/cloth', 0.3]], shrug: [[0, 'character/cloth', 0.35]], fear: [[0, 'character/cloth', 0.35]], argue: [[0.05, 'character/cloth', 0.35]],
  concern: [[0.05, 'character/cloth', 0.3]], 'shake-head': [[0, 'character/cloth', 0.2]],
};
const PLACE_SFX: Record<Item, [number, string, number][]> = {
  doc: [[0.35, 'paper/paper-tap', 1], [0.36, 'paper/paper-handle', 0.35]],
  folder: [[0.35, 'paper/file-place', 1]],
  briefcase: [[0.35, 'character/drop-leather', 1], [0.37, 'character/desk-knock', 0.55]],
  phone: [[0.35, 'character/desk-knock', 0.5]],
};
const TRANSITION_SFX: Record<string, [number, string, number][]> = {
  'paper-slide': [[-0.05, 'transitions/whoosh-short', 0.7], [0, 'transitions/paper-slide', 1]],
  'paper-tear': [[0, 'transitions/paper-tear', 1]],
  fold: [[0, 'paper/page-flip', 1], [0.05, 'transitions/whoosh-short', 0.4]],
};
const ACCENT_SFX: Record<string, string> = {riser: 'transitions/riser-short', 'low-hit': 'impacts/low-hit', 'impact-loss': 'finance/crash-impact', 'tension-pulse': 'impacts/accent-tension-pulse', 'positive-lift': 'impacts/accent-positive-lift'};

const keyed = (c: CharTrack) => (c.path.length ? c.path : [{t: 0, x: 0}]).map((k) => ({t: k.t, x: k.x, ease: k.ease ?? 'sine.inOut'}));
const xAt = (c: CharTrack, t: number) => {const k = keyed(c); return k.length > 1 ? track(k, t, ['x']).x : k[0].x;};

function panAt(scene: Scene, x: number, t: number, depth = 1) {
  const cam = track(scene.camera.map((k) => ({...k})), t, ['x', 'y', 'zoom']);
  const sx = W / 2 + (x - cam.x) * depth * Math.pow(cam.zoom, depth);
  return Math.max(-0.75, Math.min(0.75, (sx / W * 2 - 1) * 0.7));
}

/** Foot-contact times + walk/run/stop events from the same gait model the renderer uses. */
export function footEvents(c: CharTrack, duration: number) {
  const k = keyed(c); if (k.length < 2) return [];
  const out: {t: number; kind: 'step' | 'run' | 'stop'; x: number}[] = [];
  const dt = 1 / 240; let dist = 0, next = STRIDE * 0.5, prevX = xAt(c, 0), wasMoving = false, walked = 0;
  for (let t = dt; t <= duration; t += dt) {
    const x = xAt(c, t), dx = Math.abs(x - prevX), speed = dx / dt; prevX = x; dist += dx;
    const moving = speed > 12;
    if (moving && dist >= next) {out.push({t, kind: speed > 430 ? 'run' : 'step', x}); next += STRIDE; walked++;}
    if (wasMoving && !moving && walked >= 2) {out.push({t, kind: 'stop', x}); next = dist + STRIDE * 0.5; walked = 0;}
    wasMoving = moving;
  }
  return out;
}

export function deriveCues(scenes: (Scene & {start: number})[], profile: Profile, opts: {episodeEnd: number}): Cue[] {
  const cues: Cue[] = [];
  const add = (sc: Scene & {start: number}, t: number, group: string, layer: Cue['layer'], gain: number, x: number | null, event: string, extra: Partial<Cue> = {}) => {
    if (t < -0.05 || t > sc.duration + 0.6) return;
    cues.push({t: +(sc.start + Math.max(0, t)).toFixed(3), group, layer, gain, pan: x === null ? 0 : +panAt(sc, x, Math.max(0, t)).toFixed(2), scene: sc.id, event, ...extra});
  };
  for (const sc of scenes) {
    const env = sc.environment;
    // L4 ambience (whole scene, faded at the boundaries)
    const amb = sc.ambience ?? AMBIENCE[env];
    if (amb && amb !== 'none') add(sc, 0, amb, 4, profile.ambienceGain, null, 'scene ambience', {fadeIn: sc.transitionIn?.duration ? sc.transitionIn.duration : 0.4, fadeOut: 0.5, loop: sc.duration + 0.6, maxDur: sc.duration + 0.6});
    // L6 transitions: synchronised with the first visible movement of the transition
    const tr = sc.transitionIn;
    if (tr && TRANSITION_SFX[tr.type]) for (const [o, g, gain] of TRANSITION_SFX[tr.type]) add(sc, o, g, 6, profile.transitionGain * gain, null, `transition ${tr.type}`, {maxDur: Math.max(0.4, tr.duration + 0.35), fadeOut: 0.15});
    // camera accents on large moves only
    for (let i = 1; i < sc.camera.length; i++) {const a = sc.camera[i - 1], b = sc.camera[i]; if (Math.abs(b.zoom - a.zoom) >= 0.3) add(sc, a.t, 'transitions/camera-accent', 6, 0.5 * profile.transitionGain, (a.x + b.x) / 2, 'camera push');}
    // L3 characters
    for (const c of sc.characters) {
      const crowd = (c.layer ?? 'main') === 'mid', presenter = c.layer === 'fg';
      const cg = (crowd ? 0.35 : 1) * (c.scale ?? 1) * profile.sfxGain;
      const surf = c.surface ?? SURFACE[env] ?? 'concrete';
      if (!presenter) for (const f of footEvents(c, sc.duration).filter((f) => f.t >= (c.enter ?? -1))) {
        if (f.kind === 'stop') add(sc, f.t, 'footsteps/shoe-stop', 3, 0.7 * cg, f.x, `${c.id} stops`);
        else add(sc, f.t, `footsteps/${surf}`, 3, (f.kind === 'run' ? 1.35 : 1) * cg, f.x, `${c.id} ${f.kind} contact`);
      }
      for (const a of c.actions ?? []) {
        const list = a.do === 'place' ? PLACE_SFX[a.item ?? c.carry?.item ?? 'doc'] : ACTION_SFX[a.do];
        if (!list || (crowd && !['celebrate', 'shock'].includes(a.do))) continue;
        for (const [o, g, gain] of list) add(sc, a.t + o, g, a.do === 'place' || a.do === 'decide' || a.do === 'type' ? 5 : 3, gain * cg, a.target?.x ?? xAt(c, a.t + o), `${c.id} ${a.do}${o ? ` +${o}s contact` : ''}`, a.do === 'type' ? {maxDur: 1.4, fadeOut: 0.3} : {});
      }
      if (c.label) add(sc, c.label.t, 'transitions/text-pop', 5, 0.6 * profile.sfxGain, xAt(c, c.label.t), `${c.id} label "${c.label.text}"`);
    }
    // L5 objects
    for (const o of sc.objects ?? []) {
      if (o.type === 'door') {
        if (o.open) add(sc, o.open[0], 'character/door-open', 5, profile.sfxGain, o.x + (o.w ?? 120) / 2, `door ${o.id} opens`);
        if (o.close) add(sc, o.close[1] - 0.08, 'character/door-close', 5, 0.9 * profile.sfxGain, o.x + (o.w ?? 120) / 2, `door ${o.id} closes`);
      } else if (o.appear > 0.05) add(sc, o.appear, o.type === 'briefcase' ? 'character/drop-leather' : 'paper/paper-tap', 5, 0.8 * profile.sfxGain, o.x, `${o.type} ${o.id} appears`);
    }
    // L5 graphics
    for (const g of sc.graphics) {
      if (g.type === 'chart') {
        const up = g.data[g.data.length - 1] >= g.data[0], span = g.draw[1] - g.draw[0];
        if (g.layer !== 'screen') add(sc, g.draw[0] - 0.45, 'digital/open', 5, 0.6 * profile.sfxGain, g.x + g.w / 2, 'chart panel appears');
        add(sc, g.draw[0], up ? 'finance/chart-rise' : 'finance/chart-fall', 5, 0.8 * profile.sfxGain, g.x + g.w / 2, `chart ${up ? 'rises' : 'falls'}`, {maxDur: Math.min(1.8, span + 0.4), fadeOut: 0.4});
        const n = g.data.length, step = Math.max(1, Math.ceil(n / 7));
        for (let i = step; i < n; i += step) add(sc, g.draw[0] + span * (i / (n - 1)), 'digital/tick', 5, 0.45 * profile.sfxGain, g.x + g.w * (i / (n - 1)), `chart point ${i}`);
      } else if (g.type === 'figure') {
        add(sc, g.t, 'transitions/text-pop', 5, 0.7 * profile.sfxGain, g.x, `figure "${g.text}" appears`);
        if (g.count) {const d = g.count.dur ?? 1.4; for (let k = 1; k <= Math.min(6, Math.round(d / 0.25)); k++) add(sc, g.t + k * (d / Math.min(6, Math.round(d / 0.25))) * 0.9, 'digital/tick', 5, 0.35 * profile.sfxGain, g.x, 'count-up tick');}
      } else if (g.type === 'headline') add(sc, g.t, 'paper/paper-slide', 5, 0.8 * profile.sfxGain, W / 2, `headline "${g.text}"`);
      else if (g.type === 'map') {
        if (!tr || tr.type === 'cut') add(sc, 0, 'geopolitics/map-reveal', 6, profile.transitionGain, null, 'map reveal');
        for (const h of g.highlight) add(sc, h.at, 'transitions/marker', 5, 0.45 * profile.sfxGain, null, `highlight ${h.label}`, {maxDur: 0.6, fadeOut: 0.2});
        for (const r of g.routes ?? []) add(sc, r.draw[0], 'transitions/marker', 5, 0.5 * profile.sfxGain, null, 'route drawn', {maxDur: r.draw[1] - r.draw[0], fadeOut: 0.25, loop: r.draw[1] - r.draw[0]});
        if (g.barrier) {add(sc, g.barrier.draw[0], 'transitions/marker', 5, 0.6 * profile.sfxGain, null, 'barrier drawn', {maxDur: g.barrier.draw[1] - g.barrier.draw[0], fadeOut: 0.2}); add(sc, g.barrier.draw[1], 'impacts/low-hit', 6, 0.7 * profile.transitionGain, null, 'barrier complete');}
      }
    }
    // L7 emotional accents (explicit, sparse by design)
    for (const a of sc.accents ?? []) if (a.kind !== 'silence') add(sc, a.kind === 'riser' ? a.t - 1.5 : a.t, ACCENT_SFX[a.kind], 7, profile.accentGain, null, `accent ${a.kind}`, a.kind === 'tension-pulse' ? {maxDur: a.dur ?? 5.4, fadeOut: 0.8} : {});
  }
  return cues.sort((a, b) => a.t - b.t);
}

/** Resolve a group ("footsteps/carpet") to concrete library files, rotating variants so no file repeats back-to-back. */
export function resolveFiles(cues: Cue[], lib: LibAsset[], legacy: Record<string, string>) {
  const counters: Record<string, number> = {};
  const missing: string[] = [];
  for (const c of cues) {
    if (c.group.startsWith('legacy/')) {c.file = legacy[c.group.slice(7)]; if (!c.file) missing.push(c.group); continue;}
    const exact = lib.find((a) => a.id === c.group);
    const pool = exact ? [exact] : lib.filter((a) => a.id.startsWith(c.group + '-') || a.id.startsWith(c.group));
    if (!pool.length) {missing.push(c.group); continue;}
    const i = counters[c.group] = ((counters[c.group] ?? -1) + 1) % pool.length;
    c.file = pool[i].file;
  }
  return missing;
}
