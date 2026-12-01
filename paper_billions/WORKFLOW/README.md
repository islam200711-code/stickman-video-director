# WORKFLOW: persistent START state

- `state.json` stores the current category, topic candidates, selected topic, active episode, production stage, approvals, voice lock and render status. It is written only by `engine/scripts/pb.ts`.
- `candidates/` holds every research batch, timestamped and never overwritten. This is the history behind "research another 10" and "back".
- Run `npx tsx scripts/pb.ts help` from `engine/`.
