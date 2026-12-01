# TEST_001: character direction and cinematic sound design demo

A 36.6 s demo: 1280×720, 24 fps, H.264 + AAC 48 kHz. The narrator is the same locked voice (Christian, eleven_v4); the 4 segments used about 418 characters. Everything shown is fictional, and the figure is labelled ILLUSTRATIVE.

## What the demo shows
| Requirement | Where |
|---|---|
| Character walking | The seller enters through the door: 5 contact-synced carpet steps, then a shoe scuff on the stop (3.9–5.75 s) |
| Opening a door | The door opens at 3.6 s (sound synced to the leaf movement) and closes at 9.1 s |
| Interacting with a document | The seller *places* the folder on the table (contact 6.20 s). The buyer *picks up* a document, reads it (*hold-doc*) and *investigates* it (15.2–17 s) |
| Business discussion | Sit → stand-up; present / listen; decide (fist on the desk, knock at 12.87 s); nod, shake-head; walk-in; handshake (18.3 s) |
| Animated financial chart | Panel-open, a rising tonal accent, ticks on the data points, a crowd celebrating, a positive musical lift |
| Map transition | Paper tear, marker strokes on highlights and drawn routes |
| Cinematic reveal | Riser → **0.75 s intentional silence** → low hit + count-up of the illustrative figure (33.0 s) |
| Music and ambience | Corporate bed (business profile), ducked under narration; boardroom, trading-floor and map-room ambiences |

## Results vs TEST_000
| | TEST_000 | TEST_001 |
|---|---|---|
| Sound events | 16, placed by hand | **57, derived from scene events** (23 character, 4 ambience, 24 action/object, 3 transition, 3 accent) |
| Layers | 3 (VO, music, SFX) | **7**, each controllable on its own |
| Footsteps | none | on gait contact frames, surface-matched, panned |
| Ambience | none | per environment, faded at cuts, ducked |
| Stereo | mono-centred effects | pan follows on-screen position |
| Integrated loudness / LRA | -14.7 LUFS / 2.6 LU | -14.3 LUFS / **3.6 LU** (more dynamic, same target) |
| True peak | -1.4 dBTP | -1.2 dBTP |
| Audio QC checks | 2 (loudness, peak) | **9** (+ intelligibility, ducking, sync, repetition, cuts, silence, clipping) |

## Audio QC (measured on rendered stems and the final master)
- **Narration intelligibility:** median **14.5 dB**, p10 6.9 dB above all other layers in the speech band. Pass.
- **Music ducking:** 4.6 dB lower under narration. Pass. It is modest by design, since the bed is already quiet (−37.8 dBFS RMS).
- **Sync:** 14 measurable hard-contact cues; median **7.1 ms**, p95 17.7 ms; **100% within one frame**. Pass.
  - Before contact alignment, the median was 41.5 ms and only 66% were within one frame. The cause was the assets' own lead-in (a door creak reaches its peak 144 ms after the file starts).
- **Repetition:** none. **Abrupt cuts:** 0. **Unintended silence:** 0 s (one declared pre-reveal silence). **Clipping:** 0 samples (max 0.88).

## Listening caveat
Claude cannot hear audio. "Listening" here means objective analysis: stem loudness, onset detection against visual contact frames, spectrogram and waveform comparison (`renders/audio_compare.png`), and level, ducking and silence measurements. A human listening pass is still recommended for taste, such as how natural the procedural sounds feel.

## Remaining limitations
1. Several procedural sounds (typing, cash count, vault, radar, servo) are synthetic approximations. Good under music and narration, but less realistic soloed. A licensed foley pack would improve them.
2. Paper/stationery assets were classified by measured duration and envelope, not by listening, so a few may be mis-tagged (for example, "handle" vs "slide").
3. Music beds: 3 original synthesised beds plus 4 CC-BY library tracks. A licensed documentary score library is still recommended.
4. Ducking is 4.6 dB (pass), but music that is already quiet makes the duck subtle. A future option is sidechain-style compression for denser beds.
5. Chair sounds are approximated with wood creaks.
6. Placed items don't yet disappear when picked up by another character.
