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
