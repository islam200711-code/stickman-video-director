# QC report — EPISODE_001

Generated 2026-12-01T10:32:56.208Z

## ⚠️ Scope
This package covers the **opening preview** (72 s, script segments s01–s06 of 49), not the full 12-minute documentary.
- **Blocker:** ElevenLabs quota. The full narration needs 9,624 characters; 8,936 remained at the start (`pb voice-check` → STOP, exit 2), and 7,960 remain after the preview.
- **Unblock options:** the quota resets around Dec 12, 2026, or you can upgrade the plan. Then generate s07–s49 with the same locked voice, extend `storyboard/episode.json` using storyboard.md section B, and re-run build, render, chapters and package.
- **Chapters:** `seo/chapters.txt` reflects the preview timeline and will be regenerated from the full render.

## Video QC (engine/scripts/paper.ts qc)
```
┌─────────┬─────────────────────────────────────┬──────┬──────────────────────────────┐
│ (index) │ check                               │ pass │ info                         │
├─────────┼─────────────────────────────────────┼──────┼──────────────────────────────┤
│ 0       │ 'resolution'                        │ true │ '1280x720'                   │
│ 1       │ 'frame rate'                        │ true │ '24/1'                       │
│ 2       │ 'frame count'                       │ true │ '1728 (want 1728)'           │
│ 3       │ 'codec / pixfmt'                    │ true │ 'h264 yuv420p'               │
│ 4       │ 'audio stream'                      │ true │ 'aac 48000Hz 2ch'            │
│ 5       │ 'no black segments'                 │ true │ '0 found'                    │
│ 6       │ 'no frozen picture >1.5s'           │ true │ '0 found'                    │
│ 7       │ 'loudness -14 LUFS ±1'              │ true │ '-14.5 LUFS'                 │
│ 8       │ 'true peak ≤ -1 dBTP (no clipping)' │ true │ '-1.2 dBTP'                  │
│ 9       │ 'no missing audio assets'           │ true │ 'all present'                │
│ 10      │ 'captions do not overlap'           │ true │ '32 captions'                │
│ 11      │ 'narration ends before video end'   │ true │ 'VO ends 70.76s / video 72s' │
└─────────┴─────────────────────────────────────┴──────┴──────────────────────────────┘
qc PASS 12/12 (I=-14.5 LUFS, TP=-1.2 dBTP)
```

## Package completeness
- [x] research/topic.json
- [x] research/dossier.md
- [x] research/sources.md
- [x] script/script.md
- [x] script/script.json
- [x] storyboard/episode.json
- [x] storyboard/storyboard.md
- [x] audio/voice_settings.json
- [x] audio/narration_manifest.json
- [x] final/EPISODE_001.mp4
- [x] thumbnail/concept-1.png
- [x] thumbnail/concept-2.png
- [x] thumbnail/concept-3.png
- [x] thumbnail/thumbnail.jpg
- [x] thumbnail/concepts.json
- [x] seo/titles.md
- [x] seo/description.md
- [x] seo/tags.txt
- [x] seo/hashtags.txt
- [x] seo/chapters.txt
- [x] seo/pinned_comment.md
- [x] seo/seo_report.md
- [x] seo/thumbnail_metadata.json

- Title alternatives: 5 (need 5)

## Result: READY FOR APPROVAL

Publishing requires explicit user approval. Nothing has been uploaded.
