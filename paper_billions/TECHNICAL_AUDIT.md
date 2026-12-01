# PAPER BILLIONS: technical audit and test report

Date: 2026-12-01. Scope: Phases A–I of the master directive. Full-episode production is **not started**; it waits for approval of the visual identity and this test.

## A. Existing project inspected
- **Stickman Video Director skill** (`skills/directing-stickman-videos`): a story-direction skill plus a CC0/CC-BY audio catalogue of 890 items. Kept untouched.
- **`engine/`:**
  - Remotion 4.0.300 + React 18, with Three.js/R3F used for Style C 3D stickmen;
  - zod schemas, the `sve` CLI (build, render, QC) and 16 unit tests;
  - three character modes (stylized_3d, flat_2d, hybrid_2_5d), an action director, VFX, HUD and foley.
- **Plugin `growkaz-stickman`:** belongs to another production system. **Not used** here, as the brief requires independence.
- **Tools:** Chromium at `/opt/pw-browsers/chromium` (software WebGL), ffmpeg, Node 22, espeak-ng, Inter and DejaVu fonts, GSAP 3.15.1 (installed earlier).

## B. Capabilities chosen for PAPER BILLIONS
| Need | Decision | Why |
|---|---|---|
| Rendering | **Remotion** (existing) | Already installed and tested; frame-accurate audio; parallel rendering |
| Characters, environments, graphics | **SVG in React** | Vector art with crisp ink lines at any resolution, data-driven, no 3D needed |
| Timeline animation | **GSAP** timelines, *seeked* per frame | Professional easing library, deterministic under parallel rendering |
| Maps | **d3-geo + topojson-client + world-atlas** (new, small) | Accurate Natural Earth borders (public domain); any projection; great-circle routes |
| Final assembly | **FFmpeg** | Two-pass loudnorm, H.264/yuv420p, QC probes |
| Narration | **ElevenLabs** via the connected MCP connector | Official integration with account-level auth; no API key in the repo |
| Three.js | Not used in this style | Only for a future scene where 3D clearly helps the story |
| Lottie | Not added | No Lottie assets exist yet; SVG components cover the need. Revisit if licensed Lottie packs are bought. |
| Canvas | Not needed yet | SVG performance is fine at 720p (0.34 s/frame) |

## C. Missing tools, credentials and limitations
1. **ElevenLabs quota:** Creator tier, with about 9,200 characters left this cycle before the test; the test used about 305. A 15-minute episode needs about 14k characters, so **the next cycle or a plan upgrade is needed before a full episode**.
2. **ElevenLabs connector scope:** the connected connector is restricted to voice, with no music or SFX generation. The **full ElevenLabs connector** (`https://api.elevenlabs.io/v1/mcp`) would add music and SFX.
3. **Word-level alignment:** the connector returns audio without timestamps. Captions currently use silence-detected speech spans weighted by character count, which is close but not exact. Fix: run ElevenLabs speech-to-text (`creative_transcribe_audio`) on each segment, or use a local aligner. Installing a local Whisper was blocked by this session's permission policy.
4. **Network:** two hosts were added to this environment's allowlist to download generated audio: `elevenlabsusercontent.com` (ElevenLabs) and `d8j0ntlcm91z4.cloudfront.net` (Higgsfield).
5. **Music:** the bundled library is cartoon-leaning (Kevin MacLeod comedy beds), so the test uses an **original synthesised tension bed**. That is acceptable for a test but not premium. A licensed documentary music library or commissioned score is recommended.
6. **Trend research:** WebSearch is available, and **vidIQ** is connected (trending videos, keyword research, outliers). Google Trends has no API or connector here, so use vidIQ and news sources instead, or add a Trends connector.
7. **Rendering:** a 4-core container with software rendering. The test took **184 s for 22.6 s of video (0.34 s/frame)**, so a 15-minute episode would take roughly **2 hours**. Re-renders can target only the affected scenes.
8. **Publishing:** no YouTube upload is configured. vidIQ has upload tools, but publishing stays manual and approval-gated.

## D. Architecture
```
paper_billions/                       ← channel namespace (brand, research, assets, episodes)
  BRAND/*.md · CONFIG/voice.json · ASSETS/CHARACTERS/characters.json (locked registry)
  AUDIO/{SOUND_EFFECTS,MUSIC} (original synthesised kit, cached)
  EPISODES/<EP>/{research,script,storyboard/episode.json,audio/vo,scenes,renders,final}
  TEMPLATES/ · RESEARCH/ · PRODUCTION_LOG.md (append-only)
engine/paper/                         ← renderer code (isolated module; Style C untouched)
  types.ts        structured scene data (camera keys, character tracks, graphics, transitions, captions, audio)
  timeline.ts     GSAP timeline sync (paused + seek), eases, deterministic noise
  Character.tsx   character renderer + action controller (16 actions, 9 expressions, blink, auto-gait)
  Environments.tsx layered environments: boardroom, trading-floor, world-map, paper-studio
  graphics.tsx    charts with count-up, figures, headlines, paper tags, world map (d3-geo)
  PaperScene.tsx  camera + parallax controller, paper texture system, ink boil, mood lighting
  PaperVideo.tsx  scene transition engine (paper-slide, paper-tear, fold, cut), captions, audio mix + ducking
engine/remotion/Root.tsx   + new composition "PaperBillions" (existing "StickmanVideo" unchanged)
engine/scripts/paper.ts    build | stills | render | qc
engine/scripts/paper-sfx.sh original procedural sound kit
```
**Regression check:** all 16 existing engine tests pass, typecheck passes, and the `StickmanVideo` composition is unmodified.

## E. Identity specification
See `BRAND/` (visual identity, characters, animation, camera, audio, storytelling, research workflow).

## F–H. 20-second visual test (TEST_000)
**Output:** `EPISODES/TEST_000/final/TEST_000.mp4` (git-ignored; rebuild with the commands in README). 1280×720, 24 fps, 22.6 s (542 frames).

| Requirement | Shown by |
|---|---|
| Two editorial characters | CEO Victor Hale and Sen. Ruth Calder, both fictional, plus three anonymous traders |
| Walking + gestures | CEO walks in behind the boardroom table, explains, points, shocks; senator thinks, holds a document, points at the map; traders celebrate |
| Business / political environment | Boardroom (window skyline, wall screen, table occlusion), exchange trading floor (scrolling ticker) |
| Animated financial graphics | Wall-screen chart $0.1B→$1.2B and a share-price chart $42→$118 with draw-on lines (both labelled ILLUSTRATIVE); world map with highlighted countries, shipping route and an animated EXPORT CONTROLS barrier |
| Camera movement | Push-ins, pull-out reveal, overhead map push and track; parallax on 4 depth layers |
| Layered paper backgrounds | bg, mid, main and fg layers with paper drop shadows, grain, fibres, vignette and ink boil |
| ElevenLabs narration | "Christian – Warm Documentary Narrator", eleven_v4, 3 segments (one 0.53 s pause tightened) |
| Synchronised captions | 10 caption chunks with active-word highlight (heuristic timing; see C3) |
| Sound effects | Original kit: low hit, ticks, whoosh, paper slide, riser, paper tear, pen scratch |
| Professional transitions | Paper slide (scene 1→2) and paper tear (2→3) |

**QC (`paper.ts qc`): 12/12 PASS.**
- Resolution, frame rate, frame count (542), H.264 yuv420p and AAC 48 kHz are all correct.
- No black segments and no frozen frames.
- Loudness is -14.7 LUFS and true peak -1.4 dBTP (no clipping).
- No assets are missing, captions don't overlap, and the narration ends before the video does.
- Frames from across the final MP4 were inspected visually.

**Fixed during review:**
- the map-scene zoom pushed the foreground characters off-screen;
- the "EXPORT CONTROLS" tag overlapped the "UNITED STATES" tag;
- a stray barrier cap showed before the line started drawing;
- the CEO crossed the run threshold, so the walk read as a run;
- a QC frame-count parsing bug.

## I. Outstanding issues
1. Caption word timing is heuristic (see C3). Planned upgrade: ElevenLabs speech-to-text alignment.
2. The music bed is a synthesised placeholder; it needs a licensed or commissioned score.
3. Environments built so far: 4 of the 20 requested (boardroom, trading floor, world map, paper studio). The rest are built per episode from the same layered-kit pattern.
4. Character dialogue lip-sync uses generic mouth flaps (no phoneme alignment). The narrator-driven style rarely needs it.
5. No 9:16 Shorts layout pass yet. The engine supports any width and height, but Shorts need their own framing presets.
6. The test is 22.6 s rather than 20 s, because the narration as delivered runs 20.5 s.
