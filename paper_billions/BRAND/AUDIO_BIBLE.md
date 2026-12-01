# Audio bible

## Narrator
Configured in `CONFIG/voice.json`: the ElevenLabs "Christian – Warm Documentary Narrator" voice (American baritone, conversational authority) with model `eleven_v4`. Delivery is curiosity first, rising tension, a pause before each revelation, and a calm, firm ending. There is no advertising-style enthusiasm.

## Workflow
Implemented in `engine/scripts/paper.ts`.
1. **Generate narration.** The approved script is split into one segment per scene, and each is generated once through the ElevenLabs connector. The file is saved to `EPISODES/<EP>/audio/vo/s<N>.mp3`. Approved files are cached and never regenerated.
2. **Tighten pauses.** Overlong pauses (more than ~0.9 s) are tightened with ffmpeg; the edits are recorded in the storyboard.
3. **Time captions.** Word timing comes from `s<N>.words.json` when an aligner output exists. Otherwise words are spread across the speech spans found by silence detection, weighted by character count.
4. **Mix.** Music is ducked under narration with a smooth ±0.3 s envelope, faded in over 1.2 s and out over 1.8 s.
5. **Normalise.** A two-pass loudnorm targets **-14 LUFS integrated, -1.5 dBTP true peak** (YouTube). QC fails the render on clipping.

## Sound kit
The kit is original and synthesised (`engine/scripts/paper-sfx.sh` writes to `AUDIO/SOUND_EFFECTS`), so there are no licence obligations.

| Cue | Use |
|---|---|
| `whoosh` | camera whips, slides |
| `paper-slide` | paper-slide transition |
| `paper-tear` | paper-tear transition |
| `riser` | 1.5 s before a turning point |
| `low-hit` | revelations, a barrier closing, a crash |
| `pen-scratch` | lines drawn on maps or documents |
| `tick` | count-ups (every 0.7–0.8 s, never per frame) |

Music: `AUDIO/MUSIC/tension-bed-dmin.wav`, an original synthesised D-minor drone with a pulse. It is placeholder quality. A licensed or commissioned documentary score library should replace it before launch (see TECHNICAL_AUDIT outstanding issues).

## Mix levels
These are the starting levels before normalisation.

| Element | Level |
|---|---|
| Narration | 1.0 |
| Music | 0.5, ducked to 38% under VO |
| SFX | 0.25 (ticks) to 0.75 (tears) |


## v2: event-driven cinematic sound design (2026-12-01)

**Principle.** Every sound corresponds to a visible action or meaningful environmental event. Cues are *derived* from scene data by `engine/paper/sound.ts`; they are never placed by hand.

| Layer | Content | Derived from | Ducking under narration |
|---|---|---|---|
| L1 | Narration (Christian, locked) | `narration[]` | always on top |
| L2 | Music (per sound profile) | `sound.profile` | to `duckTo` (30–32%), ±0.3 s smoothing, 0 during declared `silence` accents |
| L3 | Character sounds | footsteps (foot-contact frames of the gait), cloth on gestures, sit, stand, handshake, phone, pen | 85% |
| L4 | Ambience | environment/profile (boardroom, trading floor, vault, government hall, newsroom, server room, map room…) | 60% |
| L5 | Action, object and graphics sounds | `place`/`pick-up` contact (+0.35 s), door open/close, chart reveal + ticks per data point, count-up ticks, labels, map markers/routes | 85% |
| L6 | Transitions and impacts | `transitionIn` (slide, tear, fold), big camera pushes, barrier completion | 85% |
| L7 | Emotional accents | sparse `accents[]`: riser, low-hit, impact-loss, tension-pulse, positive-lift, **silence** | 85% |

- **Independent control:** every layer has its own control (`sound.layers` in an episode; defaults in `CONFIG/sound_profiles.json`), and QC can render any layer muted.
- **Contact alignment:** each library asset carries its measured perceptual onset (`features.onset_s`). One-shots start early by that amount, so the audible hit lands on the contact frame.
- **Stereo:** pan follows the event's on-screen x, using the camera at that moment (±0.75 maximum).
- **No repetition:** variants rotate per group, so no file plays back-to-back.
- **Footsteps:** only while a character actually moves. Steps are on the gait's contact frames, with the surface set per environment or per character (`surface`). Above 430 px/s they become running steps. A shoe scuff plays when a walk of 2+ strides stops. Off-stage characters (`enter`) are silent.
- **Sound profiles** (`CONFIG/sound_profiles.json`): business · finance · politics · war · technology · investigative · success · failure. They set different music beds and layer gains, so not every scene sounds dramatic.

### Library
`AUDIO/library.json` is built by `engine/scripts/paper_sound_library.py`; run it once per machine (WAVs are git-ignored and rebuilt deterministically).
- **Reused from the bundled licensed catalogue (127 assets):** footsteps on 5 surfaces, doors, handles, latches, cloth, chairs, desk knocks, phones, paper and stationery (classified by measured duration), page flips, file placement, banknotes, coins, camera shutters, applause, UI clicks, confirmations and errors, machine loops, and 4 CC-BY music beds.
- **Original procedural sounds, made only where nothing licensed fit (58):**
  - motion and contact: shoe scuffs, handshake/sit/stand composites, pen writing, typing bursts (built from licensed clicks), calculator, stamp;
  - finance and data cues: ticker, chart rise and fall, transaction, cash count, vault mechanism, crash impact, warning;
  - politics and geopolitics: mic handling, gavel, map reveal, radar, aircraft, naval, radio squelch (never speech), distant explosion (only where shown);
  - technology: data processing, data transfer, servo, alert;
  - transitions and accents: whooshes (forward and reverse), sweep, riser, marker, text pop, camera accent, low hits, tension pulse, positive lift;
  - beds: 9 ambiences and 3 original music beds.
- **Metadata per asset:** file, category, duration, licence, restrictions, volume recommendation, suggested use, tags, measured features.
- **Credits:** CC-BY assets must be credited in the episode description (see `library.json`, field `license.attribution`).

### Audio QC (`paper.ts qc`, when an episode uses event-driven sound)
QC renders three stems through the same mixer (narration only, everything except narration, music only) and analyses them with `scripts/paper_audio_qc.py`.

| Check | Pass rule |
|---|---|
| Narration intelligibility | median ≥ 10 dB and p10 ≥ 6 dB above the other layers (speech band, 0.5 s windows) |
| Music ducking | ≥ 4 dB lower under narration |
| Sync | ≥ 90% of measurable hard-contact cues within one frame of their visual contact |
| Repetition | no file 3+ times within 3 s (footsteps, ticks and markers excluded) |
| Abrupt cuts | no 24 dB drops within 10 ms |
| Silence | no unintended silence (> 0.5 s total) outside declared silences |
| Clipping | no samples ≥ 0.999 per channel |
| Master | loudness and true peak, as before |
