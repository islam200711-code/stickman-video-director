# Scene plan: <EP> / scene <N>

| Field | Value |
|---|---|
| Narration | "…" (VO file: audio/vo/s<N>.mp3) |
| Duration | s (from the VO length + 0.4 s) |
| Location | environment id + background details |
| Characters | registry keys + layer |
| Actions | t → action (match narration beats) |
| Expressions | t → expression |
| Props | |
| Camera | position + movement (CAMERA_BIBLE) |
| Animation instructions | |
| Motion graphics | type, data, source ref |
| On-screen text | ≤ 1 headline + 2 labels |
| Lighting / mood | warm, neutral or crisis |
| SFX | cue @ t |
| Music direction | |
| Transition to next | cut, paper-slide, paper-tear or fold |
| Research refs | sources.md #ids for every factual visual |

## Audio plan (generated: `storyboard/audio_plan.md`; review, don't hand-place cues)

| Field | Value |
|---|---|
| Narration | line + start time (L1) |
| Background music | profile bed, level, ducking (L2) |
| Environmental ambience | bed + level, fades (L4) |
| Character sound effects | footsteps (surface), gestures (L3) |
| Object interaction sounds | doors, documents, desk contacts (L5) |
| Transition sounds | matched to transition type and duration (L6) |
| Emotional accents | sparse: riser / low-hit / silence / pulse / lift (L7) |
| Exact cue timing | from scene events (contact-aligned) |
| Relative level | dB per cue |
| Fade-in / fade-out | per bed and loop |
| Ducking | music to profile `duckTo`; ambience 60%; FX 85% under narration |
