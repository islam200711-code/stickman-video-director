# Repository notes for Claude

- **PAPER BILLIONS START command:** when the user's message is `START` (any case), or is a reply to a PAPER BILLIONS menu (a category number, a topic rank, `more`, `back`, `custom …`), follow `.claude/skills/paper-billions/SKILL.md`. The state is in `paper_billions/WORKFLOW/state.json`.
- PAPER BILLIONS is independent of the stickman engine styles and of the `growkaz-stickman` plugin. Don't mix their assets, characters or rules.
- The narrator voice is locked to TEST_000 (`paper_billions/CONFIG/voice.lock.json`). Never substitute it.
- Never publish or upload anything without explicit user approval.
