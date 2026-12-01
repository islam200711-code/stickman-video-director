---
name: paper-billions
description: PAPER BILLIONS documentary production control system. Use when the user sends START (any case), picks a category number or topic rank from a PAPER BILLIONS menu, says "more", "back" or "custom <topic>", or asks to research, produce, render, thumbnail or package a PAPER BILLIONS episode.
---

# PAPER BILLIONS — START workflow

All state lives in `paper_billions/WORKFLOW/state.json`, managed by `engine/scripts/pb.ts`. Run every command from `engine/` as `npx tsx scripts/pb.ts <cmd>`. Always check `pb status` first when resuming.

## 1. START
- Run `pb start` and show the full 22-category menu **verbatim**: every category and every subtopic.
- Do no research yet. Never ask the user to type a topic. If an episode is active, mention it; never create a duplicate.

## 2. Category chosen
1. Run `pb category <n>` (for 21, add `--topic "<text>"`). It prints a research brief with the recency window, priority sources and the titles to exclude.
2. Research **live**: WebSearch, plus vidIQ trending and keyword tools where available.
   - Several outlets (Reuters, AP, NYT, WSJ, BBC, FT) can't be used as `allowed_domains` filters. Search them by name instead, and say so in `source_reliability`.
3. Build exactly 10 **different** stories. Every claim needs a source with its publication date. Mark single-source claims or one party's claims as such.
4. Score with the weights 20/20/20/15/15/10, put the breakdown in `score_breakdown`, and sort by score. Never invent search volumes or popularity figures.
5. Save to `paper_billions/WORKFLOW/candidates/<YYYYMMDD-HHMM>-cat<NN>.json` and run `pb candidates <file>`. Fix anything the validator rejects.
6. Show the ranked menu: all 13 fields, with links.

## 3. Navigation
| User says | Command |
|---|---|
| a rank 1–10 | `pb select <rank>` |
| `more` | `pb more`, then research 10 new ones |
| `back` | `pb back` |
| `custom <topic>` | `pb custom "<topic>"` |

`pb select` allocates the next `EPISODE_XXX`, writes `research/topic.json`, and locks the narrator voice from `CONFIG/voice.lock.json`. If the lock is broken it exits with code 2: **stop and report**.

## 4. Production
After a topic is selected, run the whole production without per-step approvals. Set each stage with `pb stage <name>` as you go.
1. **Dossier.** Write `research/dossier.md` (background, chronology, people and organisations, figures, context, confirmed / disputed / unknown, primary and independent sources) and `research/sources.md` (numbered sources, archived URLs and dates). Facts, allegations, opinions and forecasts must be labelled. **Stop if a critical claim can't be verified.**
2. **Script.** Write it before any animation.
   - Save `script/script.md` (human-readable, with source refs `[S#]`) and `script/script.json` (`{segments:[{id:"s01",scene,text,refs}]}`).
   - 12–20 min, American English, following the 9-part structure in `BRAND/STORYTELLING_BIBLE.md`.
   - Write numbers as spoken words.
3. **Voice.**
   - Run `pb narration-plan`, then fix its pronunciation warnings.
   - Check the quota with ElevenLabs `account_get_usage`, then run `pb voice-check --remaining <chars>`.
   - **Exit 2 means stop.** Report the needed and remaining characters, and offer a shorter cut, the next quota reset, or a plan upgrade.
4. **Narration.** Use ElevenLabs `creative_generate_speech` with `voice_id` and `model_id` taken **only** from `audio/voice_settings.json` and `generations_count: 1`, one call per segment, all on one flow.
   - Download to `audio/vo/<id>.mp3`. The host `elevenlabsusercontent.com` is allow-listed.
   - Never regenerate a file that already exists.
5. **Storyboard.**
   - Write `storyboard/storyboard.md` with every required field per scene (`TEMPLATES/scene-plan.template.md`).
   - Write `storyboard/episode.json` in the PAPER BILLIONS schema (`engine/paper/types.ts`; example: `TEMPLATES/episode.example.json`), with a `chapters` array.
   - Characters come from `ASSETS/CHARACTERS/characters.json`: reuse existing ones, and only add new **versioned** ones. The style is the approved v1 (stickman body + detailed human head).
6. **Sound and character direction.**
   - Set `"sound": {"auto": true, "profile": "<business|finance|politics|war|technology|investigative|success|failure>"}` in `episode.json`. Sound comes from scene events (`BRAND/AUDIO_BIBLE.md` v2).
   - Direct characters with the v2 action set (`BRAND/ANIMATION_BIBLE.md`): conversations, listening, doors, documents, crowds.
   - Add sparse `accents` (riser, low-hit, silence) only on real turning points.
   - On a new machine, run `python3 scripts/paper_sound_library.py` once first.
   - Review `storyboard/audio_plan.md`.
7. **Render.**
   - `npx tsx scripts/paper.ts build <EP>`, then `stills <EP> …`. **Look at the stills** and fix cropping, overlaps or wrong labels.
   - Then `render <EP>` and `qc <EP>`. QC now includes the audio checks: intelligibility, ducking, sync, repetition, cuts, silence and clipping. Inspect frames from the final MP4.
   - **Stop and report if rendering fails;** re-render only the scenes that failed.
8. **Thumbnails.** Write `thumbnail/concepts.json` (3 concepts plus `selected`; schema in `engine/paper/PaperThumbnail.tsx`), run `pb thumbs`, then look at all 3 PNGs.
9. **SEO.** In `seo/`, write:
   - `titles.md` (5 numbered titles and the recommended one);
   - `description.md` (with sources), `tags.txt` and `hashtags.txt`;
   - `pinned_comment.md`, `seo_report.md` (no invented search volumes) and `thumbnail_metadata.json`.

   Then run `pb chapters` to build chapters from the real final timeline.
10. **Final gate.** Run `pb package`. It writes `qc/QC_REPORT.md` and sets `awaiting_approval`. Present the MP4, the thumbnail and the package to the user. **Never upload or publish without explicit approval.**

Each step appends to `PRODUCTION_LOG.md`.
