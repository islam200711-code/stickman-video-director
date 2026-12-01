# Camera bible

The camera is set per scene as keyframes `{t, x, y, zoom, ease}` in world pixels (1280×720 world at zoom 1). Each layer receives the camera multiplied by its depth (bg 0.3, mid 0.65, main 1, fg 1.35), so every move produces parallax automatically.

| Move | How to author it | Use for |
|---|---|---|
| Slow push-in | zoom 1.0 → 1.2–1.35 over ≥ 3 s, `power2.inOut` | building tension, focus on a chart or object |
| Slow pull-out | zoom 1.2 → 1.0 | revealing scale or a new character |
| Horizontal track | x changes, zoom constant | following a character, timelines |
| Vertical track or tilt | y changes | skyscrapers, stacks of money, org charts |
| Overhead map | `world-map` environment; push 1.0 → 1.25 while tracking the route | geopolitics, trade, shipping |
| Close-up reaction | zoom ≥ 1.5 centred on the head; hold ≤ 2 s | emotional beats |
| Wide establishing | zoom 0.95–1.0 for the first 1.5–2.5 s of a location | every new location |

## Rules
- **Purpose:** every shot moves with a purpose; a static camera is allowed only during information-dense graphics (≤ 4 s).
- **Easing:** always eased. Never use linear camera moves (except `none` for ticker-like drift).
- **Information beats:** keep moves small (≤ 0.05 zoom change) while text or numbers are being read.
- **Framing:** keep characters inside the frame during their key action. This is checked in stills review. (TEST_000 fix: foreground characters drifted off-screen on a 1.4× zoom.)
- **Transitions:**
  - `paper-slide`: same story, new place;
  - `paper-tear`: reveal or turning point;
  - `fold`: time jump;
  - `cut`: rhythm within a location.
