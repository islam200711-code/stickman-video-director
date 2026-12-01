# Animation bible

Every motion is driven by scene data (`engine/paper/types.ts`). Nothing is animated by hand per frame.

## Character action library
Implemented in `engine/paper/Character.tsx`.

| Action | Motion | Default expression |
|---|---|---|
| `walk` | Automatic whenever the path moves. Gait phase comes from distance travelled (no foot skating). Knee lift on swing, opposite arm swing, body bounce. | (unchanged) |
| `run` | Automatic above 430 px/s. Forward lean, bent elbows, bigger stride. | (unchanged) |
| `idle` | Breathing, head drift, blinks every ~3.7 s | neutral |
| `talk` | Hand gestures and head nods. The mouth moves only inside `talking` intervals (dialogue). | (unchanged) |
| `explain` | Open hand towards a chart, map or object | focused |
| `point` | Straight arm at the target | focused |
| `argue` | Forward lean, jabbing finger, fist | angry |
| `negotiate` / `handshake` | Extended hand; handshake pumps | smile |
| `hold-doc` | Holds a paper document prop | (unchanged) |
| `think` | Hand to chin, head tilt | focused |
| `shock` | Snap back, hands up, eyes wide, O-mouth, tremble | shock |
| `anger` | Clenched fists, forward lean, tremble | angry |
| `fear` | Backward lean, defensive arms, shaking | worried |
| `celebrate` | Jumps, arms up | happy |
| `defeat` | Slump, head down, limp arms | sad |

**Expressions:** neutral, smile, happy, shock, angry, worried, sad, smug, focused.

## Rules
- **Blending:** every action blends in over 0.28 s; walk settles into the next action over 0.3 s. There are no pops.
- **Match the narration:** pick each action from the narration beat ("investors celebrate" → celebrate; "who holds the power" → senator enters holding a document).
- **No repetition:** don't repeat the same action on the same character within ~6 s; vary with `think`, `hold-doc` and `explain`.
- **Background crowds:** mid-layer characters start their reactions 0.2 s apart, so crowds never move in sync.
- **Graphics:** motion graphics animate with GSAP eases (`power2.inOut` by default, `back.out` for headline drops, `power3.out` for count-ups).

## Timeline synchronisation
GSAP timelines are built paused and **seeked** to the frame time (`engine/paper/timeline.ts`). This is required because Remotion renders frames in parallel and out of order.


## v2: character direction (2026-12-01)

**New actions** (all blend in over 0.28 s):

| Action | Pose | Contact frame / sound |
|---|---|---|
| `listen` | arms folded, slow nods | — |
| `nod` / `shake-head` | head yes / no | — |
| `shrug` | palms up | cloth |
| `investigate` | lean in, hand at chin, scanning | — |
| `observe` | hands behind back | — |
| `present` | both hands open toward a board or chart | cloth |
| `decide` | fist comes down at **+0.35 s** | desk knock |
| `concern` | hand to neck, head down | cloth |
| `type` | both hands typing | typing |
| `sit` / `stand-up` | sits (hips drop 62 px); 0.6 s rise | chair + cloth |
| `phone` | handset to ear | phone handling |
| `sign` | writing | pen |
| `open-door` | reach, then pull at +0.45 s | handle |
| `pick-up` / `place` | bend toward the table; contact at **+0.35 s** | — |

**Objects** (`scene.objects`):
- `door` with `open` and `close` time ranges; the leaf swings and the doorway glows warm.
- Items `doc`, `folder`, `briefcase` and `phone`, with appear and until times.
- Characters can carry an item (`carry`). `place` with a `target` sets it on the desk at the contact frame.
- `enter` hides a character until they come through a door.

**Directing rules:**
1. **Purpose:** every character on screen must have a narrative purpose (speaker, listener, decision-maker, witness, crowd reaction).
2. **Conversations:** one character `talk`s or `present`s while the other `listen`s, then `nod`s, `shake-head`s or `investigate`s. Each response comes within about 0.5 s of the narration beat it reacts to.
3. **Activity:** no static pose longer than about 4 s; switch to a related action (listen → nod → investigate).
4. **Crowds:** mid-layer crowds react 0.2–0.3 s apart and only make sounds on big reactions (celebrate, shock).
5. **Object handling:** a character goes to an object before using it (walk → stop → place). The sound engine makes the timing audible.
