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
