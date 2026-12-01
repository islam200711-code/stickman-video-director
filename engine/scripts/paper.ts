/**
 * PAPER BILLIONS production CLI (independent of `sve`; shares only Remotion + ffmpeg).
 *   npx tsx scripts/paper.ts build  <EPISODE>     resolve audio, captions, timing → public/paper/<EP>/spec.json
 *   npx tsx scripts/paper.ts stills <EPISODE> t1 t2 …
 *   npx tsx scripts/paper.ts render <EPISODE>     render + loudness-normalise → EPISODES/<EP>/final/<EP>.mp4
 *   npx tsx scripts/paper.ts qc     <EPISODE>
 * Episodes live in ../paper_billions/EPISODES/<EP>/storyboard/episode.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import type {PaperSpec, Caption, Word, Scene} from '../paper/types';
import {deriveCues, resolveFiles, LAYERS, type LibAsset, type Profile} from '../paper/sound';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const PB = path.resolve(ROOT, '../paper_billions');
const [cmd, ep, ...rest] = process.argv.slice(2);
if (!cmd || !ep) {console.log('usage: paper.ts build|stills|render|qc <EPISODE>'); process.exit(1);}
const EPD = path.join(PB, 'EPISODES', ep);
const PUB = path.join(ROOT, 'public/paper', ep);
const SPEC = path.join(PUB, 'spec.json');
const PROPS = path.join(PUB, 'props.json');
const log = (m: string) => {fs.appendFileSync(path.join(PB, 'PRODUCTION_LOG.md'), `- ${new Date().toISOString()} · ${ep} · ${m}\n`); console.log(m);};
const ff = (...a: string[]) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const dur = (f: string) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());

/** Speech spans from silence detection (used to time words when no aligner output exists). */
function speechSpans(file: string, total: number): [number, number][] {
  const out = execFileSync('ffmpeg', ['-i', file, '-af', 'silencedetect=n=-38dB:d=0.12', '-f', 'null', '-'], {stdio: ['ignore', 'pipe', 'pipe']}).toString() +
    '';
  const err = (() => {try {return execFileSync('bash', ['-c', `ffmpeg -i "${file}" -af silencedetect=n=-38dB:d=0.12 -f null - 2>&1`]).toString();} catch (e) {return String(e);}})();
  const s = [...(out + err).matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const e = [...(out + err).matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const sil: [number, number][] = s.map((a, i) => [a, e[i] ?? total]);
  const spans: [number, number][] = [];
  let cur = 0;
  for (const [a, b] of sil) {if (a - cur > 0.08) spans.push([cur, a]); cur = b;}
  if (total - cur > 0.08) spans.push([cur, total]);
  return spans;
}
/** Distribute words over speech spans by character weight (punctuation adds a small hold). */
function timeWords(text: string, spans: [number, number][], offset: number): Word[] {
  const words = text.replace(/\.\.\./g, '…').split(/\s+/).filter(Boolean).map((w) => w.replace(/…/g, '...'));
  const weight = (w: string) => w.replace(/[^a-z0-9$%]/gi, '').length + 1.5;
  const total = words.reduce((a, w) => a + weight(w), 0);
  const speech = spans.reduce((a, [x, y]) => a + (y - x), 0);
  const at = (u: number) => {let acc = 0; for (const [x, y] of spans) {const l = y - x; if (u <= acc + l) return x + (u - acc); acc += l;} return spans.at(-1)![1];};
  let u = 0;
  return words.map((w) => {const d = (weight(w) / total) * speech; const s = at(u + 0.001), e = at(u + d - 0.001); u += d; return {w, s: +(s + offset).toFixed(3), e: +(e + offset).toFixed(3)};});
}
/** Caption chunks: ≤ 7 words, break after punctuation; never across narration segments. */
function chunk(words: Word[]): Caption[] {
  const caps: Caption[] = []; let cur: Word[] = [];
  const flush = () => {if (cur.length) caps.push({start: cur[0].s, end: cur.at(-1)!.e, words: cur}); cur = [];};
  for (const w of words) {cur.push(w); if (cur.length >= 7 || /[.,;:!?]$|\.\.\.$/.test(w.w) && cur.length >= 3) flush();}
  flush();
  // never leave a 1–2 word orphan: merge it into the previous caption of the same segment
  for (let i = caps.length - 1; i > 0; i--) if (caps[i].words.length <= 2 && caps[i].start - caps[i - 1].end < 0.3) {caps[i - 1].words.push(...caps[i].words); caps[i - 1].end = caps[i].end; caps.splice(i, 1);}
  return caps;
}

function build() {
  const b = JSON.parse(fs.readFileSync(path.join(EPD, 'storyboard/episode.json'), 'utf8'));
  fs.mkdirSync(PUB, {recursive: true});
  const rel = (f: string) => `paper/${ep}/${path.basename(f)}`;
  const toWav = (src: string, name: string) => {const out = path.join(PUB, name); if (!fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(src).mtimeMs) ff('-i', src, '-ar', '48000', '-ac', '2', out); return out;};
  const vo = [], captions: Caption[] = [];
  for (const n of b.narration) {
    const src = path.resolve(EPD, n.file);
    if (!fs.existsSync(src)) throw new Error(`missing narration ${src}`);
    const wav = toWav(src, `vo-${n.scene}.wav`), d = dur(wav);
    const align = path.resolve(EPD, n.file.replace(/\.\w+$/, '.words.json'));
    const words: Word[] = fs.existsSync(align) ? JSON.parse(fs.readFileSync(align, 'utf8')).map((w: Word) => ({...w, s: w.s + n.start, e: w.e + n.start})) : timeWords(n.text, speechSpans(wav, d), n.start);
    captions.push(...chunk(words));
    vo.push({src: rel(wav), start: n.start, volume: 1, duration: d});
    const sc = b.scenes.find((s: Scene) => s.id === n.scene);
    const next = b.scenes[b.scenes.indexOf(sc) + 1];
    const endBy = next ? next.start : b.end;
    if (n.start + d > endBy + 0.05) console.warn(`⚠ narration ${n.scene} ends at ${(n.start + d).toFixed(2)}s, after its scene (${endBy}s)`);
  }
  const sfx = b.sfx.map((s: {name: string; start: number; volume: number}) => {
    const src = path.join(PB, 'AUDIO/SOUND_EFFECTS', `${s.name}.wav`);
    if (!fs.existsSync(src)) throw new Error(`missing sfx ${s.name} (run scripts/paper-sfx.sh)`);
    return {src: rel(toWav(src, `sfx-${s.name}.wav`)), start: s.start, volume: s.volume};
  });
  const scenes = b.scenes.map((s: Scene, i: number) => ({...s, duration: (b.scenes[i + 1]?.start ?? b.end) - s.start}));
  let music = b.music ? {src: rel(toWav(path.resolve(EPD, b.music.file), 'music.wav')), start: 0, volume: b.music.volume, duckTo: b.music.duckTo} : undefined;
  let cues: NonNullable<PaperSpec['audio']['cues']> = [], layers: Record<string, number> | undefined, silences: [number, number][] = [];
  if (b.sound?.auto) { // event-driven sound design
    const lib: LibAsset[] = JSON.parse(fs.readFileSync(path.join(PB, 'AUDIO/library.json'), 'utf8')).assets.map((a: LibAsset) => ({...a, file: path.join(PB, a.file)}));
    const profs = JSON.parse(fs.readFileSync(path.join(PB, 'CONFIG/sound_profiles.json'), 'utf8'));
    const prof: Profile = profs.profiles[b.sound.profile ?? profs.default];
    layers = {...profs.layers, ...(b.sound.layers ?? {})};
    const raw = deriveCues(scenes, prof, {episodeEnd: b.end});
    const missing = resolveFiles(raw, lib, {});
    if (missing.length) throw new Error(`unresolved sound groups: ${[...new Set(missing)].join(', ')}`);
    fs.mkdirSync(path.join(PUB, 'cues'), {recursive: true});
    for (const c of raw) {
      const a = lib.find((x) => x.file === c.file)!;
      // contact alignment: start one-shots early by the asset's own lead-in so the audible hit lands on the contact frame
      const onset = (c.layer === 3 || c.layer === 5) && !c.loop ? Math.min(0.45, a.features?.onset_s ?? 0) : 0;
      c.t = +(c.t - onset).toFixed(3);
      const gain = c.gain * a.volume, gl = Math.min(1, 1 - c.pan), gr = Math.min(1, 1 + c.pan);
      const len = c.loop ?? Math.min(c.maxDur ?? a.duration, a.duration);
      const fin = c.fadeIn ?? 0, fout = c.fadeOut ?? (len < a.duration - 0.01 ? 0.05 : 0);
      const af = [`atrim=0:${len.toFixed(3)}`, 'asetpts=N/SR/TB', fin ? `afade=t=in:d=${fin}` : '', fout ? `afade=t=out:st=${Math.max(0, len - fout).toFixed(3)}:d=${fout}` : '',
        `pan=stereo|c0=${gl.toFixed(3)}*c0|c1=${gr.toFixed(3)}*c1`, `volume=${gain.toFixed(4)}`].filter(Boolean).join(',');
      const name = crypto.createHash('sha1').update(c.file + af + (c.loop ?? '')).digest('hex').slice(0, 16) + '.wav';
      const out = path.join(PUB, 'cues', name);
      if (!fs.existsSync(out)) ff(...(c.loop ? ['-stream_loop', '-1'] : []), '-i', c.file!, '-af', af, '-ar', '48000', '-ac', '2', out);
      cues.push({src: `paper/${ep}/cues/${name}`, start: Math.max(0, c.t), onset: +onset.toFixed(4), contact: +(c.t + onset).toFixed(3), volume: 1, duration: +len.toFixed(3), layer: c.layer, event: c.event, scene: c.scene, group: c.group, pan: c.pan, gainDb: +(20 * Math.log10(gain)).toFixed(1)});
    }
    if (!b.music) music = {src: rel(toWav(path.join(PB, 'AUDIO', prof.music), 'music.wav')), start: 0, volume: prof.musicVolume, duckTo: prof.duckTo};
    for (const sc of scenes) for (const a of sc.accents ?? []) if (a.kind === 'silence') silences.push([+(sc.start + a.t - (a.dur ?? 0.8)).toFixed(3), +(sc.start + a.t).toFixed(3)]);
    writeAudioPlan(b, scenes, cues, music, silences, layers!, prof, vo);
  }
  const spec: PaperSpec = {id: ep, title: b.title, fps: b.format.fps, width: b.format.width, height: b.format.height, duration: b.end, scenes, captions, audio: {vo, sfx, music, cues, layers, silences}};
  fs.writeFileSync(SPEC, JSON.stringify(spec, null, 1));
  fs.writeFileSync(PROPS, JSON.stringify({spec}));
  fs.writeFileSync(path.join(EPD, 'storyboard/captions.json'), JSON.stringify(captions, null, 1));
  log(`build ok: ${scenes.length} scenes, ${b.end}s, ${captions.length} captions, ${sfx.length} manual sfx, ${cues.length} event-driven cues`);
}

/** Human-readable per-scene audio plan with exact cue timing, levels, fades and ducking. */
function writeAudioPlan(b: {narration: {scene: string; start: number; text: string}[]}, scenes: (Scene & {duration: number})[], cues: NonNullable<PaperSpec['audio']['cues']>,
  music: {src: string; volume: number; duckTo: number} | undefined, silences: [number, number][], layers: Record<string, number>, prof: Profile, vo: {start: number; duration?: number}[]) {
  const L: Record<number, string> = {3: 'L3 character', 4: 'L4 ambience', 5: 'L5 action/object', 6: 'L6 transition/impact', 7: 'L7 emotional accent'};
  const md = ['# Audio plan (generated from scene events: do not edit by hand)', '',
    `- **Music (L2):** \`${music?.src}\` at ${music?.volume}, ducked to ${(music?.duckTo ?? 1) * 100}% under narration (±0.3 s smoothing), fade-in 1.2 s / fade-out 1.8 s.`,
    `- **Narration (L1):** always on top. Layers 3/5/6/7 are reduced to 85% and ambience (L4) to 60% while narration plays.`,
    `- **Intentional silences (music to 0):** ${silences.map(([a, z]) => `${a.toFixed(2)}–${z.toFixed(2)} s`).join(', ') || 'none'}.`,
    `- **Layer controls:** ${Object.entries(layers).map(([k, v]) => `${k}=${v}`).join(', ')}. Profile gains: sfx ${prof.sfxGain}, ambience ${prof.ambienceGain}, transitions ${prof.transitionGain}, accents ${prof.accentGain}.`, ''];
  for (const sc of scenes) {
    const n = b.narration.find((x) => x.scene === sc.id);
    md.push(`## Scene ${sc.id} (${sc.start.toFixed(2)}–${(sc.start + sc.duration).toFixed(2)} s): ${sc.environment}, profile ${sc.soundProfile ?? 'episode default'}`, '',
      `**Narration:** ${n ? `"${n.text}" (starts ${n.start.toFixed(2)} s)` : '—'}`, '', '| Time (s) | Layer | Sound | Visual event | Level | Pan | Length/fades |', '|---|---|---|---|---|---|---|');
    for (const c of cues.filter((x) => x.scene === sc.id)) md.push(`| ${c.start.toFixed(2)} | ${L[c.layer]} | ${c.group} | ${c.event} | ${c.gainDb} dB | ${c.pan > 0.05 ? 'R' : c.pan < -0.05 ? 'L' : 'C'} ${c.pan} | ${c.duration}s |`);
    md.push('');
  }
  fs.writeFileSync(path.join(EPD, 'storyboard/audio_plan.md'), md.join('\n'));
}

function remotion(args: string[]) {
  execFileSync('npx', ['remotion', ...args, '--browser-executable=/opt/pw-browsers/chromium', '--gl=angle'], {cwd: ROOT, stdio: 'inherit'});
}

function stills() {
  const out = path.join(EPD, 'scenes');
  for (const t of rest) remotion(['still', 'remotion/index.ts', 'PaperBillions', path.join(out, `still-${t}.png`), `--props=${PROPS}`, `--frame=${Math.round(Number(t) * 24)}`]);
}

function render() {
  const raw = path.join(EPD, 'renders', `${ep}-raw.mp4`), fin = path.join(EPD, 'final', `${ep}.mp4`);
  const t0 = Date.now();
  try {remotion(['render', 'remotion/index.ts', 'PaperBillions', raw, `--props=${PROPS}`, '--concurrency=3']);}
  catch (e) {log(`RENDER FAILED: ${String(e).slice(0, 200)}`); throw e;}
  // YouTube loudness target: -14 LUFS integrated, -1.5 dBTP true peak (two-pass loudnorm)
  const m = execFileSync('bash', ['-c', `ffmpeg -i "${raw}" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | tail -12`]).toString();
  const j = JSON.parse(m.slice(m.indexOf('{')));
  ff('-i', raw, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-af',
    `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000`,
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', fin);
  log(`render ok in ${((Date.now() - t0) / 1000).toFixed(0)}s → ${path.relative(PB, fin)}`);
}

function qc() {
  const fin = path.join(EPD, 'final', `${ep}.mp4`);
  const spec: PaperSpec = JSON.parse(fs.readFileSync(SPEC, 'utf8'));
  const sh = (c: string) => execFileSync('bash', ['-c', c]).toString();
  const probe = JSON.parse(sh(`ffprobe -v error -show_streams -show_format -of json "${fin}"`));
  const v = probe.streams.find((s: {codec_type: string}) => s.codec_type === 'video'), a = probe.streams.find((s: {codec_type: string}) => s.codec_type === 'audio');
  const frames = parseInt(sh(`ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "${fin}"`).trim(), 10);
  const black = sh(`ffmpeg -i "${fin}" -vf blackdetect=d=0.2:pix_th=0.08 -an -f null - 2>&1 | grep -c black_start || true`).trim();
  const freeze = sh(`ffmpeg -i "${fin}" -vf freezedetect=n=0.001:d=1.5 -an -f null - 2>&1 | grep -c freeze_start || true`).trim();
  const ebu = sh(`ffmpeg -i "${fin}" -af ebur128=peak=true -f null - 2>&1 | tail -12`);
  const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(ebu)?.[1]), TP = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(ebu)?.[1]);
  const missing = [...spec.audio.vo, ...spec.audio.sfx].filter((x) => !fs.existsSync(path.join(ROOT, 'public', x.src))).map((x) => x.src);
  const capGap = spec.captions.filter((c, i) => i && c.start < spec.captions[i - 1].end - 0.01).length;
  const voEnd = Math.max(...spec.audio.vo.map((x) => x.start + (x.duration ?? 0)));
  const rows: [string, boolean, string][] = [
    ['resolution', v.width === spec.width && v.height === spec.height, `${v.width}x${v.height}`],
    ['frame rate', v.r_frame_rate === `${spec.fps}/1`, v.r_frame_rate],
    ['frame count', Math.abs(frames - Math.round(spec.duration * spec.fps)) <= 1, `${frames} (want ${Math.round(spec.duration * spec.fps)})`],
    ['codec / pixfmt', v.codec_name === 'h264' && v.pix_fmt === 'yuv420p', `${v.codec_name} ${v.pix_fmt}`],
    ['audio stream', !!a, a ? `${a.codec_name} ${a.sample_rate}Hz ${a.channels}ch` : 'none'],
    ['no black segments', black === '0', `${black} found`],
    ['no frozen picture >1.5s', freeze === '0', `${freeze} found`],
    ['loudness -14 LUFS ±1', Math.abs(I + 14) <= 1, `${I} LUFS`],
    ['true peak ≤ -1 dBTP (no clipping)', TP <= -1, `${TP} dBTP`],
    ['no missing audio assets', missing.length === 0, missing.join(', ') || 'all present'],
    ['captions do not overlap', capGap === 0, `${spec.captions.length} captions`],
    ['narration ends before video end', voEnd <= spec.duration - 0.3, `VO ends ${voEnd.toFixed(2)}s / video ${spec.duration}s`],
  ];
  if (spec.audio.cues?.length) { // audio QC: render stems through the same mixer, analyse them
    const stems: Record<string, string[]> = {vo: ['music', 'character', 'ambience', 'action', 'transition', 'accent'], beds: ['narration'], music: ['narration', 'character', 'ambience', 'action', 'transition', 'accent']};
    const files: Record<string, string> = {};
    for (const [name, mute] of Object.entries(stems)) {
      const pf = path.join(PUB, `props-stem-${name}.json`); fs.writeFileSync(pf, JSON.stringify({spec: {...spec, mute}}));
      files[name] = path.join(EPD, 'renders', `stem-${name}.wav`);
      execFileSync('npx', ['remotion', 'render', 'remotion/index.ts', 'PaperBillions', files[name], `--props=${pf}`, '--codec=wav', '--browser-executable=/opt/pw-browsers/chromium', '--gl=angle', '--concurrency=3'], {cwd: ROOT, stdio: 'ignore'});
    }
    const out = path.join(EPD, 'qc', 'audio_qc.json'); fs.mkdirSync(path.dirname(out), {recursive: true});
    execFileSync('python3', [path.join(ROOT, 'scripts/paper_audio_qc.py'), SPEC, files.vo, files.beds, files.music, fin, out], {stdio: 'ignore'});
    const a = JSON.parse(fs.readFileSync(out, 'utf8'));
    rows.push(['narration intelligibility (VO ≥10 dB over beds, p10 ≥6)', a.intelligibility.pass, `median ${a.intelligibility.median_margin_db} dB, p10 ${a.intelligibility.p10_margin_db} dB`],
      ['music ducking ≥4 dB under narration', a.music_ducking.pass, `${a.music_ducking.duck_depth_db} dB (outside ${a.music_ducking.music_outside_vo_dbfs} / under ${a.music_ducking.music_under_vo_dbfs} dBFS)`],
      ['sfx sync (≥90% within 1 frame)', a.sync.pass, `${a.sync.cues_measured} cues, median ${a.sync.median_abs_offset_ms} ms, p95 ${a.sync.p95_abs_offset_ms} ms, ${a.sync.within_one_frame_pct}% ≤1 frame`],
      ['no excessive repetition', a.repetition.pass, a.repetition.issues.join('; ') || 'none'],
      ['no abrupt sound cuts', a.abrupt_cuts.pass, `${a.abrupt_cuts.count} found ${a.abrupt_cuts.at_s.join(',')}`],
      ['silence consistency', a.silence.pass, `${a.silence.unintended_silent_seconds}s unintended; declared ${JSON.stringify(a.silence.declared_silences)}`],
      ['no sample clipping', a.clipping.pass, `${a.clipping.final_samples_over_0_999 ?? a.clipping['final_samples_over_0.999']} samples ≥0.999`]);
  }
  console.table(rows.map(([check, pass, info]) => ({check, pass, info})));
  const ok = rows.every((r) => r[1]);
  log(`qc ${ok ? 'PASS' : 'FAIL'} ${rows.filter((r) => r[1]).length}/${rows.length} (I=${I} LUFS, TP=${TP} dBTP)`);
  sh(`ffmpeg -y -loglevel error -i "${fin}" -vf "fps=1/2,scale=320:-1,tile=6x2" -frames:v 1 "${path.join(EPD, 'renders', `${ep}-contact.png`)}"`);
}

({build, stills, render, qc} as Record<string, () => void>)[cmd]?.();
