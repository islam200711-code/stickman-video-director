#!/usr/bin/env bash
# PAPER BILLIONS original procedural sound kit (synthesised with ffmpeg; no third-party audio, no licence obligations).
# Usage: bash scripts/paper-sfx.sh [outdir]   (idempotent; existing files are kept = cache)
set -euo pipefail
OUT=${1:-../paper_billions/AUDIO/SOUND_EFFECTS}; mkdir -p "$OUT"
gen(){ [ -f "$OUT/$1.wav" ] && return 0; ffmpeg -y -loglevel error -f lavfi -i "$2" -af "$3" -ar 48000 -ac 2 "$OUT/$1.wav"; echo "made $1"; }
# whoosh: pink noise, band-pass sweep, swell envelope
gen whoosh "anoisesrc=d=0.9:c=pink:a=0.9" "bandpass=f=900:w=1400,afade=t=in:d=0.45:curve=exp,afade=t=out:st=0.45:d=0.45:curve=exp,highpass=f=180,volume=2.2"
# paper slide: brown noise with grainy amplitude modulation
gen paper-slide "anoisesrc=d=0.7:c=brown:a=0.8" "highpass=f=700,lowpass=f=6000,tremolo=f=38:d=0.6,afade=t=in:d=0.12,afade=t=out:st=0.3:d=0.4,volume=2.5"
# paper tear: crackly white noise bursts
gen paper-tear "anoisesrc=d=0.85:c=white:a=0.7" "highpass=f=1400,tremolo=f=55:d=0.9,tremolo=f=13:d=0.7,afade=t=in:d=0.05,afade=t=out:st=0.55:d=0.3,volume=1.6"
# riser: rising sine sweep + noise
gen riser "aevalsrc=0.35*sin(2*PI*(180*t+260*t*t))+0.12*(random(0)-0.5):d=1.6:s=48000" "afade=t=in:d=1.4:curve=exp,afade=t=out:st=1.5:d=0.1,lowpass=f=5000"
# low hit: decaying 48 Hz sine + click
gen low-hit "aevalsrc=0.95*sin(2*PI*48*t)*exp(-3.2*t)+0.3*sin(2*PI*96*t)*exp(-9*t):d=1.6:s=48000" "lowpass=f=400,volume=1.4"
# pen scratch (for drawn lines on maps)
gen pen-scratch "anoisesrc=d=1.2:c=white:a=0.5" "bandpass=f=3500:w=2500,tremolo=f=9:d=0.8,afade=t=in:d=0.1,afade=t=out:st=0.9:d=0.3,volume=1.4"
# count tick (for number count-ups)
gen tick "aevalsrc=0.6*sin(2*PI*2400*t)*exp(-60*t):d=0.08:s=48000" "volume=1"
# music bed: original tension pad in D minor (drone + slow pulse + air), 30 s
MUS=${OUT%/SOUND_EFFECTS}/MUSIC; mkdir -p "$MUS"
if [ ! -f "$MUS/tension-bed-dmin.wav" ]; then
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.16*sin(2*PI*73.42*t)*(0.8+0.2*sin(2*PI*0.11*t))+0.10*sin(2*PI*110*t)*(0.7+0.3*sin(2*PI*0.07*t))+0.08*sin(2*PI*174.61*t)*(0.6+0.4*sin(2*PI*0.13*t))+0.05*sin(2*PI*220*t+sin(2*PI*0.5*t))+0.30*sin(2*PI*52*t)*exp(-7*mod(t,0.8))*lt(mod(t,3.2),1.6)':d=30:s=48000" \
  -f lavfi -i "anoisesrc=d=30:c=pink:a=0.04" -filter_complex "[0][1]amix=inputs=2:normalize=0,lowpass=f=2400,aecho=0.8:0.6:180|370:0.25|0.15,afade=t=in:d=2,volume=1.6" -ar 48000 -ac 2 "$MUS/tension-bed-dmin.wav"; echo "made music"; fi
# EPISODE_001 bed: slower minor pulse with a "ticking clock" (A minor), 120 s, original
if [ ! -f "$MUS/clock-bed-amin.wav" ]; then
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.14*sin(2*PI*55*t)*(0.75+0.25*sin(2*PI*0.09*t))+0.09*sin(2*PI*130.81*t)*(0.6+0.4*sin(2*PI*0.06*t))+0.07*sin(2*PI*164.81*t)*(0.5+0.5*sin(2*PI*0.11*t))+0.05*sin(2*PI*220*t+0.8*sin(2*PI*0.3*t))+0.22*sin(2*PI*1760*t)*exp(-80*mod(t,0.5))*0.35+0.28*sin(2*PI*48*t)*exp(-6*mod(t,2))':d=120:s=48000" \
  -f lavfi -i "anoisesrc=d=120:c=pink:a=0.03" -filter_complex "[0][1]amix=inputs=2:normalize=0,lowpass=f=3000,aecho=0.8:0.6:240|410:0.22|0.12,afade=t=in:d=2,volume=1.5" -ar 48000 -ac 2 "$MUS/clock-bed-amin.wav"; echo "made clock bed"; fi
# coin clink + vault hum (vault hum original; coins = Kenney CC0 from the bundled catalog, credited in episode credits)
gen vault-hum "aevalsrc=0.25*sin(2*PI*60*t)+0.12*sin(2*PI*120*t)+0.05*sin(2*PI*180*t):d=6:s=48000" "lowpass=f=300,volume=0.8"
[ -f "$OUT/coins.wav" ] || { ffmpeg -y -loglevel error -i "../skills/directing-stickman-videos/assets/b-audio-library/$(python3 -c "import json;print([a['path'] for a in json.load(open('../skills/directing-stickman-videos/assets/b-audio-library/catalog.json'))['assets'] if a['id']=='kenney-rpg-handle-coins'][0])")" -ar 48000 -ac 2 "$OUT/coins.wav" && echo "made coins (Kenney CC0)"; }
