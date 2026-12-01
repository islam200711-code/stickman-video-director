# PAPER BILLIONS — Editorial Motion World

An independent English-language documentary animation channel. It covers how power, money, politics, business, technology and global conflict shape the world.

The channel shares **no branding, characters, assets or rules** with any other channel in this repository. It reuses only the generic render infrastructure: Remotion and ffmpeg in `engine/`. Its renderer code lives in `engine/paper/`.

- **Start here:** `TECHNICAL_AUDIT.md`, then `BRAND/`.

## Commands
Run these from `engine/`.
```bash
bash scripts/paper-sfx.sh                        # original sound kit (cached)
npx tsx scripts/paper.ts build  TEST_000         # audio + captions + timing → spec
npx tsx scripts/paper.ts stills TEST_000 1.5 8 17 # review frames → EPISODES/TEST_000/scenes/
npx tsx scripts/paper.ts render TEST_000         # render + -14 LUFS master → EPISODES/TEST_000/final/
npx tsx scripts/paper.ts qc     TEST_000         # 12 automated checks + contact sheet
```

## Adding an episode
1. Copy `TEMPLATES/episode.example.json` to `EPISODES/EP_###/storyboard/episode.json`.
2. Put the approved narration segments in `audio/vo/` (one per scene, generated with `CONFIG/voice.json`).
3. Record every factual visual in `research/sources.md`.
4. Run build, then stills (review), then render, then QC.
5. Prepare the publishing package from `TEMPLATES/publishing-package.template.md`.

Nothing is published automatically.
