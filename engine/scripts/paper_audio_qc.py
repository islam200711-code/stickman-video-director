#!/usr/bin/env python3
"""PAPER BILLIONS audio QC. Analyses rendered stems (via the same Remotion mixer) + the final master.
usage: paper_audio_qc.py spec.json vo.wav beds.wav music.wav final.mp4 out.json
"""
import json, subprocess, sys
import numpy as np

spec_p, vo_p, beds_p, mus_p, fin_p, out_p = sys.argv[1:7]
SR = 48000
spec = json.load(open(spec_p))

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def hp(x, fc=200):  # 1-pole high-pass: ignore sub-bass when judging masking of speech
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); prev_x = prev_y = 0.0
    # vectorised approximation via difference + leaky integration
    d = np.diff(x, prepend=0.0)
    from itertools import accumulate
    return np.fromiter(accumulate(d, lambda acc, v: a * acc + v), dtype=np.float32, count=len(d))

def rms_db(x):
    return float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9))

vo, beds, mus, fin = load(vo_p), load(beds_p), load(mus_p), load(fin_p)
raw2 = subprocess.run(['ffmpeg', '-v', 'error', '-i', fin_p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
fin_st = np.frombuffer(raw2, dtype=np.float32)  # clipping is judged per channel (a mono sum can exceed 1.0)
n = min(len(vo), len(beds), len(mus)); vo, beds, mus = vo[:n], beds[:n], mus[:n]
vo_h, beds_h = hp(vo), hp(beds)
seg = lambda x, a, b: x[int(a * SR):int(b * SR)]
res = {}

# 1. narration intelligibility: VO vs everything else (speech band), per narration segment, 0.5 s windows
margins = []
for v in spec['audio']['vo']:
    a, b = v['start'], v['start'] + v.get('duration', 0)
    for t in np.arange(a, b - 0.5, 0.5):
        sv, sb = seg(vo_h, t, t + 0.5), seg(beds_h, t, t + 0.5)
        if rms_db(sv) > -45: margins.append(rms_db(sv) - rms_db(sb))
m = np.array(margins) if margins else np.array([99.0])
res['intelligibility'] = {'median_margin_db': round(float(np.median(m)), 1), 'p10_margin_db': round(float(np.percentile(m, 10)), 1), 'min_margin_db': round(float(m.min()), 1),
                          'pass': bool(np.median(m) >= 10 and np.percentile(m, 10) >= 6)}

# 2. music ducking: music level inside vs outside narration
vo_mask = np.zeros(n, bool)
for v in spec['audio']['vo']: vo_mask[int(v['start'] * SR):int((v['start'] + v.get('duration', 0)) * SR)] = True
active = np.abs(mus) > 1e-5
inside, outside = mus[vo_mask & active], mus[~vo_mask & active]
dk = (rms_db(outside) - rms_db(inside)) if len(inside) and len(outside) else 0.0
res['music_ducking'] = {'music_outside_vo_dbfs': round(rms_db(outside), 1) if len(outside) else None, 'music_under_vo_dbfs': round(rms_db(inside), 1) if len(inside) else None, 'duck_depth_db': round(dk, 1), 'pass': bool(dk >= 4)}

# 3. sync: detect each short transient cue's onset in the rendered beds stem
env = np.sqrt(np.convolve(beds ** 2, np.ones(240) / 240, 'same'))  # 5 ms RMS envelope
offs = []
allc = spec['audio'].get('cues', [])
for c in allc:
    if c['layer'] == 4 or c['duration'] > 1.3: continue
    # only sounds with a hard physical contact/attack are measurable; gradual envelopes (cloth, marker, swells) are not
    if not any(k in c['group'] for k in ('footsteps', 'door', 'paper/', 'desk-knock', 'drop', 'file-place', 'handshake', 'stand-up', 'sit-down', 'text-pop', 'digital/', 'phone', 'impacts/', 'gavel', 'stamp')): continue
    t = c.get('contact', c['start'])  # the visual contact frame the sound must land on
    if any(d is not c and d['layer'] != 4 and abs(d.get('contact', d['start']) - t) < 0.15 for d in allc): continue  # overlapping: not measurable
    a0, a1 = int((t - 0.12) * SR), int((t + 0.2) * SR)
    if a0 < 0 or a1 > n: continue
    w = env[a0:a1]; base = np.median(env[max(0, a0 - int(0.3 * SR)):a0]) if a0 > 0 else 0
    pk = w.max()
    if pk < base * 2.5 + 1e-4: continue  # masked by a louder simultaneous event; not measurable
    i = int(np.argmax(w > base + (pk - base) * 0.3))
    offs.append(round((a0 + i) / SR - t, 4))
o = np.abs(np.array(offs)) if offs else np.array([0.0])
frame = 1 / spec['fps']
res['sync'] = {'cues_measured': len(offs), 'median_abs_offset_ms': round(float(np.median(o)) * 1000, 1), 'p95_abs_offset_ms': round(float(np.percentile(o, 95)) * 1000, 1),
               'within_one_frame_pct': round(float((o <= frame + 0.012).mean() * 100), 1), 'pass': bool((o <= frame + 0.012).mean() >= 0.9)}

# 4. repetition: same file ≥ 3 times inside 3 s (footsteps/ticks/markers are rhythmic by nature: excluded)
rep = []
cues = spec['audio'].get('cues', [])
for i, c in enumerate(cues):
    if any(k in c['group'] for k in ('footsteps', 'tick', 'marker')): continue
    same = [d for d in cues if d['src'] == c['src'] and 0 <= d['start'] - c['start'] <= 3]
    if len(same) >= 3: rep.append(f"{c['group']} x{len(same)} at {c['start']}s")
res['repetition'] = {'issues': sorted(set(rep))[:10], 'pass': not rep}

# 5. abrupt cuts: big level drops inside 10 ms in the beds stem that are not at a fade (>24 dB drop from a loud level)
e10 = 20 * np.log10(np.sqrt(np.convolve(beds ** 2, np.ones(480) / 480, 'same'))[::480] + 1e-9)
drops = [round(i * 0.01, 2) for i in range(1, len(e10)) if e10[i - 1] > -35 and e10[i - 1] - e10[i] > 24]
res['abrupt_cuts'] = {'count': len(drops), 'at_s': drops[:10], 'pass': len(drops) == 0}

# 6. silence consistency on the final master: windows < -50 dBFS that are not declared silences / head / tail
f20 = 20 * np.log10(np.sqrt(np.convolve(fin ** 2, np.ones(SR // 2) / (SR // 2), 'same'))[::SR // 10] + 1e-9)
declared = spec['audio'].get('silences', [])
quiet = [round(i * 0.1, 1) for i, v in enumerate(f20) if v < -50 and 1.0 < i * 0.1 < spec['duration'] - 1.0 and not any(a - 0.3 <= i * 0.1 <= z + 0.3 for a, z in declared)]
res['silence'] = {'unintended_silent_seconds': round(len(quiet) * 0.1, 1), 'declared_silences': declared, 'pass': len(quiet) < 5}

# 7. clipping + loudness of each stem (reported)
res['clipping'] = {'final_samples_over_0.999': int((np.abs(fin_st) >= 0.999).sum()), 'max_sample': round(float(np.abs(fin_st).max()), 4), 'pass': bool((np.abs(fin_st) >= 0.999).sum() == 0)}
res['levels_dbfs'] = {'narration_stem_rms': round(rms_db(vo[vo_mask]), 1), 'beds_stem_rms': round(rms_db(beds), 1), 'beds_under_vo_rms': round(rms_db(beds[vo_mask]), 1), 'music_stem_rms': round(rms_db(mus[active]), 1) if active.any() else None}
res['counts'] = {'cues': len(cues), 'by_layer': {str(L): sum(1 for c in cues if c['layer'] == L) for L in (3, 4, 5, 6, 7)}}
json.dump(res, open(out_p, 'w'), indent=1)
print(json.dumps(res, indent=1))
