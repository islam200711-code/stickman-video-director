#!/usr/bin/env python3
"""PAPER BILLIONS categorized sound library builder (idempotent, cached).

1. Classifies the bundled licensed catalog (890 assets) and REUSES every suitable asset
   (copied as 48 kHz stereo WAV, peak-normalised to -3 dBFS, licence kept in metadata).
2. Generates ORIGINAL procedural sounds with ffmpeg only where no licensed asset fits.
3. Writes paper_billions/AUDIO/library.json with: file, category, duration, license,
   restrictions, volume recommendation, suggested use, tags, source.
Usage: python3 scripts/paper_sound_library.py [--force]
"""
import json, os, subprocess, sys, hashlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PB = os.path.join(os.path.dirname(ROOT), 'paper_billions')
AUD = os.path.join(PB, 'AUDIO')
SFX = os.path.join(AUD, 'SOUND_EFFECTS')
MUS = os.path.join(AUD, 'MUSIC')
CATDIR = os.path.join(os.path.dirname(ROOT), 'skills/directing-stickman-videos/assets/b-audio-library')
CAT = {a['id']: a for a in json.load(open(os.path.join(CATDIR, 'catalog.json')))['assets']}
FORCE = '--force' in sys.argv
lib = []

def ff(*args):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args], check=True)

def dur(path):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True).stdout.strip() or 0)

def pcm(path, sr=48000):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def features(path):
    x = pcm(path, 24000)
    if not len(x): return {}
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)))); f = np.fft.rfftfreq(len(x), 1 / 24000)
    centroid = float((spec * f).sum() / max(spec.sum(), 1e-9))
    env = np.convolve(np.abs(x), np.ones(240) / 240, 'same')
    onsets = int(((env[1:] > env.max() * 0.35) & (env[:-1] <= env.max() * 0.35)).sum())
    onset_s = float(np.argmax(env > env.max() * 0.3) / 24000)  # perceptual onset: time to 30% of peak envelope
    return {'centroid_hz': round(centroid), 'onsets': onsets, 'peak': float(np.abs(x).max()), 'onset_s': round(onset_s, 4)}

def add(cat, name, path, license_, restrictions, volume, use, tags, source, extra=None):
    e = {'id': f'{cat.lower()}/{name}', 'file': os.path.relpath(path, PB), 'category': cat, 'duration': round(dur(path), 3),
         'license': license_, 'restrictions': restrictions, 'volume': volume, 'use': use, 'tags': tags, 'source': source}
    if extra: e.update(extra)
    lib.append(e)

def reuse(cat, name, cid, volume, use, tags, af=None):
    """Copy a licensed catalog asset into the categorised library."""
    a = CAT[cid]; src = os.path.join(CATDIR, a['path'])
    out = os.path.join(SFX if cat not in MUSIC_CATS else MUS, cat.replace('_MUSIC', ''), f'{name}.wav'); os.makedirs(os.path.dirname(out), exist_ok=True)
    if FORCE or not os.path.exists(out):
        ff('-i', src, '-af', (af + ',' if af else '') + 'loudnorm=I=-20:TP=-3:LRA=11' if cat in MUSIC_CATS else (af + ',' if af else '') + 'volume=0dB', '-ar', '48000', '-ac', '2', out)
        if cat not in MUSIC_CATS:  # peak-normalise one-shots to -3 dBFS
            pk = float(np.abs(pcm(out)).max() or 1); g = 10 ** (-3 / 20) / pk
            tmp = out + '.tmp.wav'; ff('-i', out, '-af', f'volume={g:.4f}', '-ar', '48000', '-ac', '2', tmp); os.replace(tmp, out)
    lic = a['license']
    add(cat, name, out, {'id': lic['id'], 'attribution': lic.get('attribution'), 'attribution_required': lic.get('attribution_required', False)},
        'none (CC0)' if lic['id'] == 'CC0-1.0' else f"credit required: {lic.get('attribution')}", volume, use, tags + a.get('tags', [])[:4], {'catalog_id': cid, 'author': a.get('author')}, {'features': features(out)})

def gen(cat, name, lavfi, af, volume, use, tags, d=None, inputs=None):
    """Original procedural sound (PAPER BILLIONS, CC0-equivalent)."""
    out = os.path.join(SFX if cat not in MUSIC_CATS else MUS, cat.replace('_MUSIC', ''), f'{name}.wav'); os.makedirs(os.path.dirname(out), exist_ok=True)
    if FORCE or not os.path.exists(out):
        if inputs:  # composite of other library files: inputs = [(path, delay_s, gain)]
            args, fc = [], []
            for i, (p, dl, g) in enumerate(inputs):
                args += ['-i', p]; fc.append(f'[{i}]adelay={int(dl*1000)}|{int(dl*1000)},volume={g}[a{i}]')
            fc.append(''.join(f'[a{i}]' for i in range(len(inputs))) + f'amix=inputs={len(inputs)}:normalize=0' + (f',{af}' if af else '') + '[o]')
            ff(*args, '-filter_complex', ';'.join(fc), '-map', '[o]', '-ar', '48000', '-ac', '2', out)
        else:
            if lavfi.startswith('aevalsrc=') and not lavfi.startswith("aevalsrc='"):
                expr, rest = lavfi[len('aevalsrc='):].split(':d=', 1); lavfi = f"aevalsrc='{expr}':d={rest}"
            ff('-f', 'lavfi', '-i', lavfi, '-af', af or 'anull', '-ar', '48000', '-ac', '2', out)
    add(cat, name, out, {'id': 'ORIGINAL', 'attribution': 'PAPER BILLIONS (procedural, ffmpeg)', 'attribution_required': False},
        'none (original work)', volume, use, tags, {'generator': 'ffmpeg', 'recipe': (lavfi or 'composite')[:240]}, {'features': features(out)})

MUSIC_CATS = {'DOCUMENTARY', 'TENSION', 'INVESTIGATION', 'BUSINESS_MUSIC', 'EMOTIONAL', 'SUCCESS', 'CONFLICT'}
S = lambda c, n: os.path.join(SFX, c, f'{n}.wav')

# ---------------- REUSE licensed assets ----------------
for i, s in enumerate(['000', '001', '003']): reuse('FOOTSTEPS', f'carpet-{i+1}', f'kenney-impact-footstep-carpet-{s}', 0.35, 'walking on carpet (offices, boardrooms)', ['footstep', 'carpet'])
for i in range(5): reuse('FOOTSTEPS', f'concrete-{i+1}', f'kenney-impact-footstep-concrete-00{i}', 0.32, 'walking on hard floors (trading floor, vault, studio)', ['footstep', 'concrete'])
for i in range(5): reuse('FOOTSTEPS', f'wood-{i+1}', f'kenney-impact-footstep-wood-00{i}', 0.32, 'walking on wooden floors (old offices, chambers)', ['footstep', 'wood'])
for i in range(5): reuse('FOOTSTEPS', f'grass-{i+1}', f'kenney-impact-footstep-grass-00{i}', 0.3, 'outdoor walking', ['footstep', 'grass'])
for i, n in enumerate(['01', '02']): reuse('FOOTSTEPS', f'heel-{i+1}', f'rubberduck-general-100-2-sfx100v2-footstep-{n}', 0.3, 'formal shoes on stone (government halls)', ['footstep', 'heel'])
for i in range(4): reuse('CHARACTER', f'cloth-{i+1}', f'kenney-rpg-cloth{i+1}', 0.3, 'body movement, gestures, sit/stand, handshake layer', ['cloth', 'movement'])
reuse('CHARACTER', 'cloth-belt', 'kenney-rpg-cloth-belt', 0.3, 'larger body movement', ['cloth'])
for i in range(3): reuse('CHARACTER', f'chair-creak-{i+1}', f'kenney-rpg-creak{i+1}', 0.35, 'chair movement / sitting', ['chair', 'creak'])
for i in range(3): reuse('CHARACTER', f'chair-wood-{i+1}', f'rubberduck-general-100-2-sfx100v2-wood-0{i+1}', 0.35, 'chair scrape / desk objects moved', ['chair', 'wood'])
reuse('CHARACTER', 'door-open-1', 'kenney-rpg-door-open-1', 0.5, 'door opening', ['door', 'open'])
reuse('CHARACTER', 'door-open-2', 'kenney-rpg-door-open-2', 0.5, 'door opening (slow, heavy)', ['door', 'open'])
for i in range(4): reuse('CHARACTER', f'door-close-{i+1}', f'kenney-rpg-door-close-{i+1}', 0.45, 'door closing', ['door', 'close'])
# door handles: short key/lock clicks (analysed: < 0.8 s, few onsets)
handles = [k for k, a in CAT.items() if a['category'] == 'keys-locks-door' and a['duration'] < 0.8][:4]
for i, cid in enumerate(handles): reuse('CHARACTER', f'door-handle-{i+1}', cid, 0.4, 'door handle / latch before opening', ['door', 'handle'])
reuse('CHARACTER', 'briefcase-latch', 'kenney-rpg-metal-latch', 0.45, 'briefcase opening / clasp', ['briefcase', 'latch'])
reuse('CHARACTER', 'briefcase-click', 'kenney-rpg-metal-click', 0.4, 'briefcase clasp, pen click', ['briefcase', 'click'])
reuse('CHARACTER', 'pickup-leather', 'kenney-rpg-handle-small-leather', 0.35, 'picking up a briefcase/bag', ['pickup'])
reuse('CHARACTER', 'pickup-leather-2', 'kenney-rpg-handle-small-leather2', 0.35, 'picking up an object', ['pickup'])
reuse('CHARACTER', 'drop-leather', 'kenney-rpg-drop-leather', 0.4, 'bag/briefcase set down', ['drop', 'place'])
for i in range(3): reuse('CHARACTER', f'desk-knock-{i+1}', f'rubberduck-general-100-2-sfx100v2-wood-hit-0{i+1}', 0.35, 'object placed on desk / knock', ['desk', 'place'])
for i, n in enumerate(['01', '05', '07', '09']): reuse('CHARACTER', f'phone-handle-{i+1}', f'owlish-home-202-plastic-plastic-{n}', 0.3, 'phone picked up / handled', ['phone', 'plastic'])
# paper: classify the 44 'paper-stationery' assets by duration + analysed onsets
paper = sorted([k for k, a in CAT.items() if a['category'] == 'paper-stationery'])
taps = slides = handles_p = 0
for cid in paper:
    d = CAT[cid]['duration']
    if d < 0.35 and taps < 6: taps += 1; reuse('PAPER', f'paper-tap-{taps}', cid, 0.35, 'document placed on desk (contact)', ['paper', 'tap', 'place'])
    elif 0.45 <= d <= 0.95 and handles_p < 8: handles_p += 1; reuse('PAPER', f'paper-handle-{handles_p}', cid, 0.35, 'paper handled / picked up / shuffled', ['paper', 'handle'])
    elif 1.2 <= d <= 1.7 and slides < 5: slides += 1; reuse('PAPER', f'paper-slide-{slides}', cid, 0.4, 'paper slid across desk / longer handling', ['paper', 'slide'])
for i in range(3): reuse('PAPER', f'page-flip-{i+1}', f'kenney-rpg-book-flip{i+1}', 0.4, 'page turn', ['page', 'flip'])
for i in range(3): reuse('PAPER', f'file-place-{i+1}', f'kenney-rpg-book-place{i+1}', 0.4, 'folder/file placed on desk', ['file', 'place'])
reuse('PAPER', 'folder-open', 'kenney-rpg-book-open', 0.4, 'folder opened', ['folder'])
reuse('PAPER', 'folder-close', 'kenney-rpg-book-close', 0.4, 'folder closed', ['folder'])
money = sorted([k for k, a in CAT.items() if a['category'] == 'money-foley'])
for i, cid in enumerate(money[:10]): reuse('FINANCE', f'cash-{i+1}', cid, 0.35, 'banknotes handled / counted', ['cash', 'money'])
reuse('FINANCE', 'coins-1', 'kenney-rpg-handle-coins', 0.4, 'coins handled', ['coins'])
reuse('FINANCE', 'coins-2', 'kenney-rpg-handle-coins2', 0.4, 'coins handled', ['coins'])
for i in range(1, 4): reuse('POLITICS', f'camera-shutter-{i}', f'owlish-home-202-camera-camera-0{i}', 0.4, 'press camera shutter (illustrative, not real event audio)', ['camera', 'press'])
reuse('POLITICS', 'applause', 'expl0it3r-applause-applause-clapping-church-crowd-immersive', 0.3, 'audience applause (generic)', ['applause'])
reuse('POLITICS', 'crowd-shout', 'starninjas-crowd-crowd-shouting-0', 0.25, 'protest/crowd (generic, never as real event)', ['crowd'])
for i, n in enumerate(['01', '02', '04']): reuse('TECHNOLOGY', f'machine-loop-{i+1}', f'rubberduck-general-100-2-sfx100v2-loop-machine-{n}', 0.2, 'machinery / fab / factory bed', ['machine', 'loop'])
for i, n in enumerate(['001', '002', '003', '004', '005']): reuse('DIGITAL', f'click-{i+1}', f'kenney-interface-click-{n}', 0.3, 'mouse click / UI press', ['click', 'ui'])
for i, n in enumerate(['001', '002', '003']): reuse('DIGITAL', f'confirm-{i+1}', f'kenney-interface-confirmation-{n}', 0.3, 'transaction confirmed / success UI', ['confirm'])
for i, n in enumerate(['001', '003']): reuse('DIGITAL', f'error-{i+1}', f'kenney-interface-error-{n}', 0.3, 'error / rejection UI', ['error'])
for i, n in enumerate(['002', '005']): reuse('DIGITAL', f'open-{i+1}', f'kenney-interface-maximize-{n}', 0.3, 'window/panel opens, chart panel appears', ['open', 'ui'])
for i, n in enumerate(['001', '002', '004']): reuse('DIGITAL', f'tick-{i+1}', f'kenney-interface-tick-{n}', 0.25, 'number tick, count-up', ['tick'])
for i, n in enumerate(['1', '5', '8', '9']): reuse('TRANSITIONS', f'swish-{i+1}', f'artisticdude-swishes-swish-{n}', 0.35, 'fast gesture / small camera accent', ['swish'])
reuse('TRANSITIONS', 'erase', 'fupi-erase-erase-0', 0.35, 'erasing / clearing a board', ['erase'])
reuse('IMPACTS', 'soft-heavy', 'kenney-impact-impact-soft-heavy-001', 0.4, 'soft heavy contact (stamp, folder slam)', ['impact'])
reuse('IMPACTS', 'wood-heavy', 'kenney-impact-impact-wood-heavy-001', 0.4, 'gavel / desk slam', ['impact', 'gavel'])
reuse('IMPACTS', 'metal-heavy', 'kenney-impact-impact-metal-heavy-001', 0.35, 'vault door / heavy metal', ['impact', 'metal'])
# licensed music beds (Kevin MacLeod etc.: CC-BY, credit required)
reuse('INVESTIGATION', 'investigations', 'bgm-investigations', 0.4, 'light investigative bed', ['music'])
reuse('EMOTIONAL', 'heartbreaking', 'bgm-heartbreaking', 0.35, 'restrained emotional piano', ['music'])
reuse('SUCCESS', 'morning', 'bgm-morning', 0.35, 'warm, hopeful success bed', ['music'])
reuse('CONFLICT', 'volatile-reaction', 'bgm-volatile-reaction', 0.35, 'intense conflict bed (use sparingly)', ['music'])

# ---------------- ORIGINAL procedural sounds (only where no licensed asset fits) ----------------
N = lambda c, d, s, a=0.8: f'anoisesrc=d={d}:c={c}:a={a}:seed={s}'
gen('FOOTSTEPS', 'shoe-stop-1', N('white', 0.25, 11), 'bandpass=f=2200:w=1800,afade=t=in:d=0.02,afade=t=out:st=0.06:d=0.18,volume=0.9', 0.3, 'shoe scuff when a walk stops', ['footstep', 'stop'])
gen('FOOTSTEPS', 'shoe-stop-2', N('pink', 0.3, 12), 'bandpass=f=1600:w=1400,afade=t=in:d=0.03,afade=t=out:st=0.08:d=0.2,volume=1.2', 0.3, 'shoe scuff when a walk stops', ['footstep', 'stop'])
gen('CHARACTER', 'handshake-1', None, 'afade=t=out:st=0.5:d=0.3', 0.35, 'handshake: cloth + soft palm contact', ['handshake'],
    inputs=[(S('CHARACTER', 'cloth-2'), 0, 0.7), (S('CHARACTER', 'pickup-leather'), 0.18, 0.45)])
gen('CHARACTER', 'sit-down', None, None, 0.35, 'sitting down: cloth then chair creak', ['sit', 'chair'], inputs=[(S('CHARACTER', 'cloth-3'), 0, 0.8), (S('CHARACTER', 'chair-creak-1'), 0.2, 0.8)])
gen('CHARACTER', 'stand-up', None, None, 0.35, 'standing up: chair then cloth', ['stand', 'chair'], inputs=[(S('CHARACTER', 'chair-wood-1'), 0, 0.7), (S('CHARACTER', 'cloth-belt'), 0.12, 0.8)])
gen('CHARACTER', 'phone-notify', 'aevalsrc=0.5*sin(2*PI*1318*t)*exp(-14*t)+0.4*sin(2*PI*1760*(t-0.12))*exp(-14*(t-0.12))*gte(t,0.12):d=0.7:s=48000', 'volume=0.9', 0.3, 'phone notification (generic two-tone, original)', ['phone', 'notification'])
gen('CHARACTER', 'pen-write', N('white', 1.6, 21, 0.5), 'bandpass=f=3800:w=2600,tremolo=f=11:d=0.85,tremolo=f=3:d=0.5,afade=t=in:d=0.05,afade=t=out:st=1.3:d=0.3,volume=1.5', 0.3, 'pen writing / signing a document', ['pen', 'sign'])
gen('BUSINESS', 'typing-1', None, None, 0.25, 'keyboard typing burst (built from licensed UI clicks)', ['typing', 'keyboard'],
    inputs=[(S('DIGITAL', f'click-{1 + (i % 5)}'), round(0.11 * i + 0.03 * ((i * 7) % 3), 3), 0.6 + 0.1 * (i % 3)) for i in range(14)])
gen('BUSINESS', 'typing-2', None, None, 0.25, 'keyboard typing burst (variant)', ['typing', 'keyboard'],
    inputs=[(S('DIGITAL', f'click-{1 + ((i * 3) % 5)}'), round(0.13 * i + 0.04 * ((i * 5) % 3), 3), 0.55 + 0.1 * (i % 2)) for i in range(11)])
gen('BUSINESS', 'calculator', 'aevalsrc=0.35*sin(2*PI*(1900+200*floor(mod(t*7,3)))*t)*lt(mod(t,0.14),0.05):d=0.9:s=48000', 'afade=t=out:st=0.8:d=0.1', 0.2, 'calculator buttons', ['calculator'])
gen('BUSINESS', 'stamp', None, None, 0.4, 'rubber stamp on paper', ['stamp'], inputs=[(S('IMPACTS', 'soft-heavy'), 0, 0.8), (S('PAPER', 'paper-tap-1'), 0.01, 0.6)])
gen('FINANCE', 'ticker-1', 'aevalsrc=0.25*sin(2*PI*(1400+300*lt(mod(t,0.5),0.25))*t)*lt(mod(t,0.125),0.02):d=2:s=48000', 'lowpass=f=5000,afade=t=out:st=1.8:d=0.2', 0.15, 'stock ticker blips (subtle)', ['ticker'])
gen('FINANCE', 'chart-rise', 'aevalsrc=0.3*sin(2*PI*(420*t+180*t*t))*(0.6+0.4*sin(2*PI*8*t)):d=1.8:s=48000', 'afade=t=in:d=0.3,afade=t=out:st=1.4:d=0.4,lowpass=f=3000', 0.22, 'rising chart tonal accent', ['chart', 'rise'])
gen('FINANCE', 'chart-fall', 'aevalsrc=0.3*sin(2*PI*(900*t-170*t*t))*(0.6+0.4*sin(2*PI*6*t)):d=1.8:s=48000', 'afade=t=in:d=0.2,afade=t=out:st=1.3:d=0.5,lowpass=f=2500', 0.22, 'falling chart tonal accent', ['chart', 'fall'])
gen('FINANCE', 'transaction', 'aevalsrc=0.4*sin(2*PI*1568*t)*exp(-9*t)+0.3*sin(2*PI*2093*(t-0.08))*exp(-9*(t-0.08))*gte(t,0.08):d=0.6:s=48000', None, 0.2, 'digital transaction completed', ['transaction'])
gen('FINANCE', 'cash-count', None, None, 0.3, 'cash counting (built from licensed banknote sounds)', ['cash', 'count'],
    inputs=[(S('FINANCE', f'cash-{1 + (i % 6)}'), 0.16 * i, 0.7) for i in range(8)])
gen('FINANCE', 'vault-mechanism', None, 'afade=t=out:st=1.6:d=0.4', 0.4, 'bank vault mechanism: latch, bolts, heavy clunk', ['vault'],
    inputs=[(S('CHARACTER', 'briefcase-latch'), 0, 0.8), (S('CHARACTER', 'briefcase-click'), 0.35, 0.8), (S('CHARACTER', 'briefcase-click'), 0.55, 0.7), (S('IMPACTS', 'metal-heavy'), 0.95, 0.7)])
gen('FINANCE', 'crash-impact', 'aevalsrc=0.9*sin(2*PI*42*t)*exp(-2.6*t)+0.25*sin(2*PI*84*t)*exp(-6*t):d=2.2:s=48000', 'lowpass=f=300,volume=1.2', 0.5, 'controlled low impact for a financial loss reveal', ['impact', 'crash'])
gen('FINANCE', 'warning', 'aevalsrc=0.3*sin(2*PI*(880-220*lt(mod(t,0.5),0.25))*t)*lt(mod(t,0.25),0.18):d=1.5:s=48000', 'lowpass=f=3500,afade=t=out:st=1.3:d=0.2', 0.15, 'restrained warning signal', ['warning'])
gen('POLITICS', 'mic-handle', N('brown', 0.6, 31), 'lowpass=f=600,afade=t=in:d=0.02,afade=t=out:st=0.15:d=0.4,volume=1.6', 0.3, 'microphone handling thump', ['microphone'])
gen('POLITICS', 'gavel', None, None, 0.4, 'gavel strike', ['gavel'], inputs=[(S('IMPACTS', 'wood-heavy'), 0, 0.9)])
gen('GEOPOLITICS', 'map-reveal', None, None, 0.35, 'map reveal: paper slide + airy sweep', ['map', 'reveal'], inputs=[(S('PAPER', 'paper-slide-1'), 0, 0.7), (S('TRANSITIONS', 'swish-2'), 0.05, 0.4)])
gen('GEOPOLITICS', 'radar-ping', 'aevalsrc=0.5*sin(2*PI*1200*t)*exp(-6*t):d=1.2:s=48000', 'aecho=0.8:0.5:180:0.35,lowpass=f=4000', 0.2, 'radar / tracking ping', ['radar'])
gen('GEOPOLITICS', 'aircraft-distant', N('brown', 6, 41), 'lowpass=f=500,highpass=f=40,afade=t=in:d=2,afade=t=out:st=4:d=2,volume=1.8', 0.2, 'distant aircraft pass (ambience)', ['aircraft'])
gen('GEOPOLITICS', 'naval-hull', 'aevalsrc=0.4*sin(2*PI*38*t)*(0.7+0.3*sin(2*PI*0.3*t)):d=6:s=48000', 'lowpass=f=200,afade=t=in:d=1.5,afade=t=out:st=4.5:d=1.5', 0.2, 'ship engine / hull drone', ['naval'])
gen('MILITARY', 'radio-squelch', N('white', 0.9, 51), 'bandpass=f=1800:w=1200,tremolo=f=30:d=0.6,afade=t=in:d=0.02,afade=t=out:st=0.6:d=0.3,volume=0.9', 0.2, 'radio squelch / static burst (no speech, never presented as real comms)', ['radio'])
gen('MILITARY', 'explosion-distant', 'aevalsrc=0.9*sin(2*PI*35*t)*exp(-1.6*t)+0.4*(random(0)-0.5)*exp(-3*t):d=3:s=48000', 'lowpass=f=260,aecho=0.8:0.6:300:0.3,volume=1.1', 0.3, 'distant explosion: ONLY where a scene shows it', ['explosion'])
gen('TECHNOLOGY', 'data-process', 'aevalsrc=0.2*sin(2*PI*(2000+800*sin(2*PI*13*t))*t)*lt(mod(t,0.09),0.03):d=1.6:s=48000', 'lowpass=f=6000,afade=t=out:st=1.3:d=0.3', 0.12, 'data processing chatter (subtle)', ['data'])
gen('TECHNOLOGY', 'data-transfer', 'aevalsrc=0.25*sin(2*PI*(600+900*t)*t):d=1.2:s=48000', 'tremolo=f=24:d=0.7,afade=t=in:d=0.1,afade=t=out:st=0.9:d=0.3,lowpass=f=5000', 0.15, 'data transfer sweep', ['data', 'transfer'])
gen('TECHNOLOGY', 'servo', 'aevalsrc=0.3*sin(2*PI*(320+260*sin(2*PI*1.2*t))*t):d=1.0:s=48000', 'highpass=f=150,afade=t=in:d=0.05,afade=t=out:st=0.8:d=0.2', 0.18, 'robotic servo move', ['robotics'])
gen('TECHNOLOGY', 'alert', 'aevalsrc=0.3*sin(2*PI*1046*t)*lt(mod(t,0.3),0.12):d=0.9:s=48000', 'afade=t=out:st=0.8:d=0.1', 0.15, 'electronic alert', ['alert'])
gen('TRANSITIONS', 'whoosh-1', N('pink', 0.9, 61, 0.9), 'bandpass=f=900:w=1400,afade=t=in:d=0.45:curve=exp,afade=t=out:st=0.45:d=0.45:curve=exp,highpass=f=180,volume=2.2', 0.4, 'whoosh (0.9 s)', ['whoosh'])
gen('TRANSITIONS', 'whoosh-short', N('pink', 0.45, 62, 0.9), 'bandpass=f=1200:w=1600,afade=t=in:d=0.2:curve=exp,afade=t=out:st=0.2:d=0.25:curve=exp,highpass=f=200,volume=2.2', 0.35, 'short whoosh (0.45 s)', ['whoosh'])
gen('TRANSITIONS', 'whoosh-reverse', N('pink', 0.9, 63, 0.9), 'bandpass=f=900:w=1400,afade=t=in:d=0.8:curve=exp,afade=t=out:st=0.82:d=0.08,highpass=f=180,volume=2.2', 0.4, 'reverse whoosh into a cut', ['whoosh', 'reverse'])
gen('TRANSITIONS', 'sweep', 'aevalsrc=0.25*sin(2*PI*(200*t+900*t*t)):d=1.0:s=48000', 'afade=t=in:d=0.4,afade=t=out:st=0.7:d=0.3,lowpass=f=4000', 0.25, 'transition sweep', ['sweep'])
gen('TRANSITIONS', 'riser-short', 'aevalsrc=0.35*sin(2*PI*(180*t+260*t*t))+0.12*(random(0)-0.5):d=1.6:s=48000', 'afade=t=in:d=1.4:curve=exp,afade=t=out:st=1.5:d=0.1,lowpass=f=5000', 0.35, 'short riser before a reveal', ['riser'])
gen('TRANSITIONS', 'marker', N('white', 1.0, 64, 0.5), 'bandpass=f=2600:w=900,tremolo=f=6:d=0.7,afade=t=in:d=0.05,afade=t=out:st=0.8:d=0.2,volume=1.6', 0.3, 'marker drawing on paper/map', ['marker'])
gen('TRANSITIONS', 'text-pop', 'aevalsrc=0.4*sin(2*PI*900*t)*exp(-40*t)+0.2*(random(0)-0.5)*exp(-60*t):d=0.2:s=48000', 'highpass=f=300', 0.2, 'text / label appears (restrained)', ['text'])
gen('TRANSITIONS', 'camera-accent', N('pink', 0.6, 65, 0.6), 'bandpass=f=600:w=800,afade=t=in:d=0.3,afade=t=out:st=0.3:d=0.3,volume=1.4', 0.15, 'subtle camera push accent', ['camera'])
gen('IMPACTS', 'low-hit-1', 'aevalsrc=0.95*sin(2*PI*48*t)*exp(-3.2*t)+0.3*sin(2*PI*96*t)*exp(-9*t):d=1.6:s=48000', 'lowpass=f=400,volume=1.4', 0.5, 'low cinematic hit (revelation)', ['impact', 'low'])
gen('IMPACTS', 'low-hit-2', 'aevalsrc=0.9*sin(2*PI*55*t)*exp(-4*t)+0.2*(random(0)-0.5)*exp(-20*t):d=1.4:s=48000', 'lowpass=f=500,volume=1.4', 0.5, 'low hit variant with transient', ['impact', 'low'])
gen('IMPACTS', 'accent-tension-pulse', 'aevalsrc=0.5*sin(2*PI*50*t)*exp(-8*mod(t,0.9)):d=5.4:s=48000', 'lowpass=f=180,afade=t=in:d=0.5,afade=t=out:st=4.4:d=1', 0.3, 'subtle heartbeat-like tension pulse (investigations)', ['accent', 'tension'])
gen('IMPACTS', 'accent-positive-lift', 'aevalsrc=0.12*sin(2*PI*261.6*t)+0.1*sin(2*PI*329.6*t)+0.09*sin(2*PI*392*t)+0.06*sin(2*PI*523.3*t):d=3:s=48000', 'afade=t=in:d=1.2,afade=t=out:st=1.8:d=1.2,aecho=0.8:0.5:250:0.3', 0.25, 'subtle positive musical lift (success)', ['accent', 'lift'])
gen('AMBIENCE', 'office', N('pink', 30, 71, 0.25), 'highpass=f=120,lowpass=f=1800,afade=t=in:d=1,volume=0.8', 0.12, 'corporate office room tone (HVAC air)', ['ambience', 'office'])
gen('AMBIENCE', 'boardroom', N('brown', 30, 72, 0.3), 'highpass=f=60,lowpass=f=700,volume=0.8', 0.1, 'quiet boardroom room tone', ['ambience', 'boardroom'])
gen('AMBIENCE', 'trading-floor', None, 'lowpass=f=3500,volume=1', 0.14, 'trading floor: murmur bed + typing + ticker', ['ambience', 'trading'],
    inputs=[(S('AMBIENCE', 'office'), 0, 0.9), (S('BUSINESS', 'typing-1'), 2, 0.25), (S('BUSINESS', 'typing-2'), 9, 0.2), (S('FINANCE', 'ticker-1'), 5, 0.3), (S('CHARACTER', 'phone-notify'), 13, 0.15), (S('BUSINESS', 'typing-1'), 18, 0.2), (S('FINANCE', 'ticker-1'), 22, 0.3)])
gen('AMBIENCE', 'vault', 'aevalsrc=0.25*sin(2*PI*60*t)+0.12*sin(2*PI*120*t)+0.05*sin(2*PI*180*t):d=30:s=48000', 'lowpass=f=300,volume=0.8', 0.12, 'vault / bank basement hum', ['ambience', 'vault'])
gen('AMBIENCE', 'government-hall', N('brown', 30, 73, 0.3), 'highpass=f=80,lowpass=f=1200,aecho=0.8:0.7:120|260:0.3|0.2,volume=0.7', 0.1, 'large institutional hall', ['ambience', 'government'])
gen('AMBIENCE', 'newsroom', None, None, 0.13, 'newsroom: room tone + typing + phones', ['ambience', 'newsroom'],
    inputs=[(S('AMBIENCE', 'office'), 0, 0.9), (S('BUSINESS', 'typing-2'), 1, 0.3), (S('CHARACTER', 'phone-notify'), 7, 0.2), (S('BUSINESS', 'typing-1'), 12, 0.3), (S('POLITICS', 'camera-shutter-1'), 20, 0.15)])
gen('AMBIENCE', 'server-room', N('pink', 30, 74, 0.35), 'highpass=f=200,lowpass=f=4000,volume=0.7', 0.12, 'server room fans', ['ambience', 'server'])
gen('AMBIENCE', 'map-room', N('brown', 30, 75, 0.2), 'highpass=f=50,lowpass=f=500,volume=0.6', 0.08, 'quiet map-table room tone', ['ambience', 'map'])
gen('AMBIENCE', 'conflict-distant', 'aevalsrc=0.3*sin(2*PI*40*t)*(0.6+0.4*sin(2*PI*0.07*t)):d=30:s=48000', 'lowpass=f=180,volume=0.8', 0.1, 'distant conflict rumble (war scenes only)', ['ambience', 'war'])
# original music beds
MB = lambda freqs, pulse: '+'.join(f'{a}*sin(2*PI*{f}*t)*(0.7+0.3*sin(2*PI*{0.05 + i*0.03:.2f}*t))' for i, (f, a) in enumerate(freqs)) + (f'+{pulse}' if pulse else '')
gen('DOCUMENTARY', 'paper-drone-d', f"aevalsrc='{MB([(73.42,0.16),(110,0.1),(174.61,0.08),(220,0.05)], '0.25*sin(2*PI*52*t)*exp(-7*mod(t,1.6))*lt(mod(t,3.2),1.6)')}':d=120:s=48000", 'lowpass=f=2400,aecho=0.8:0.6:180|370:0.25|0.15,afade=t=in:d=2,volume=1.5', 0.45, 'default documentary bed (D minor)', ['music'])
gen('TENSION', 'clock-pulse-a', f"aevalsrc='{MB([(55,0.14),(130.81,0.09),(164.81,0.07)], '0.08*sin(2*PI*1760*t)*exp(-80*mod(t,0.5))+0.28*sin(2*PI*48*t)*exp(-6*mod(t,2))')}':d=120:s=48000", 'lowpass=f=3000,aecho=0.8:0.6:240|410:0.22|0.12,afade=t=in:d=2,volume=1.5', 0.45, 'ticking tension bed (A minor)', ['music', 'tension'])
gen('BUSINESS_MUSIC', 'corporate-pulse', f"aevalsrc='{MB([(130.81,0.1),(196,0.08),(261.6,0.06),(329.6,0.05)], '0.18*sin(2*PI*65.4*t)*exp(-9*mod(t,0.5))')}':d=120:s=48000", 'lowpass=f=3500,aecho=0.8:0.5:200:0.2,afade=t=in:d=2,volume=1.4', 0.4, 'light corporate pulse (C major, 120 bpm)', ['music', 'business'])

# legacy kit (already used by TEST_000 / EPISODE_001) registered as TRANSITIONS so episodes can reference them by id
for n in ['paper-slide', 'paper-tear', 'pen-scratch']:
    gen('TRANSITIONS', n, None, None, 0.4, f'{n} (original kit v1)', [n], inputs=[(os.path.join(SFX, f'{n}.wav'), 0, 1.0)])
json.dump({'_doc': 'PAPER BILLIONS categorised sound library. Generated by engine/scripts/paper_sound_library.py. Reused licensed assets keep their original licence; ORIGINAL = procedural PAPER BILLIONS work.',
           'count': len(lib), 'by_category': {c: sum(1 for e in lib if e['category'] == c) for c in sorted({e['category'] for e in lib})},
           'reused_licensed': sum(1 for e in lib if e['license']['id'] != 'ORIGINAL'), 'original': sum(1 for e in lib if e['license']['id'] == 'ORIGINAL'),
           'assets': lib}, open(os.path.join(AUD, 'library.json'), 'w'), indent=1)
print(f"library: {len(lib)} assets ({sum(1 for e in lib if e['license']['id'] != 'ORIGINAL')} reused licensed, {sum(1 for e in lib if e['license']['id'] == 'ORIGINAL')} original)")
