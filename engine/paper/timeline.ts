/**
 * Timeline synchronisation. GSAP timelines are built paused and *seeked* to the
 * current frame time, so every render of a frame is deterministic (Remotion
 * renders frames out of order and in parallel; GSAP must never run on its own clock).
 */
import gsap from 'gsap';

type Key = {t: number; ease?: string} & Record<string, number | string | undefined>;
const cache = new Map<string, gsap.core.Timeline & {__o: Record<string, number>}>();

/** Interpolate numeric fields of keyframes at time t using GSAP eases. Cached per key set. */
export function track<K extends Key>(keys: K[], t: number, fields: string[]): Record<string, number> {
  if (!keys.length) return {};
  const id = JSON.stringify(keys) + fields.join();
  let tl = cache.get(id);
  if (!tl) {
    const o: Record<string, number> = {};
    for (const f of fields) o[f] = Number(keys[0][f] ?? 0);
    const timeline = gsap.timeline({paused: true}) as gsap.core.Timeline & {__o: Record<string, number>};
    timeline.__o = o;
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i];
      const to: Record<string, number> = {};
      for (const f of fields) to[f] = Number(b[f] ?? a[f] ?? 0);
      timeline.to(o, {...to, duration: Math.max(0.001, b.t - a.t), ease: b.ease ?? 'power2.inOut'}, a.t - keys[0].t);
    }
    if (cache.size > 400) cache.clear();
    cache.set(id, timeline);
    tl = timeline;
  }
  tl.seek(Math.max(0, t - keys[0].t), false);
  return {...tl.__o};
}

/** 0→1 progress over [a,b] with a GSAP ease. */
export function prog(t: number, [a, b]: [number, number], ease = 'power2.inOut') {
  const u = Math.min(1, Math.max(0, (t - a) / Math.max(0.001, b - a)));
  return gsap.parseEase(ease)(u);
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => {const u = clamp01(x); return u * u * (3 - 2 * u);};
/** Deterministic hash noise. */
export const hash = (n: number) => {const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s);};
