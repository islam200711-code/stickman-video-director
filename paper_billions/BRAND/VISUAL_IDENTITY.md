# PAPER BILLIONS — Editorial Motion World: visual identity

> **Status: APPROVED, v1 (2026-12-01).** This is the official channel style. The reference is `EPISODES/TEST_000` and `BRAND/reference/approved-v1-*.jpg`. Any change needs a v2 and approval.

An original 2D world built from layered paper, ink outlines and editorial caricature. It takes inspiration from the broad genre of illustrated financial storytelling; it copies no existing channel's characters, compositions, thumbnails or assets.

## Palette
These are the tokens in `engine/paper/style.ts`; change them only there.

| Token | Hex | Use |
|---|---|---|
| paper | `#F1E8D6` | base sheet |
| paperLight / card | `#F8F2E4` / `#FBF7EE` | character skin, cards, captions |
| paperShade | `#E2D5BC` | folds, torn edges |
| ink | `#1D1B19` | all outlines and type |
| red | `#C8372D` | crisis, conflict, losses, active caption word |
| green | `#2F7D4F` | gains, growth |
| navy | `#22344F` | corporate power, US government |
| gold | `#C99A3B` | money, trade routes |
| slate | `#5B6670` | institutions, neutral parties |
| blue | `#3C5A80` | allied or national highlights |

Colour discipline: each frame has at most two accent colours. The rest of the frame is paper and ink.

## Materials
- **Paper:** static fractal grain, horizontal fibres and a soft vignette (`PaperGrade`).
- **Ink:** 3–4 px outlines at 720p. They are redrawn every third frame ("ink boil", `pb-ink`) for a hand-drawn feel.
- **Layer separation:** each depth layer casts a soft paper drop shadow (`pb-shadow`). This is the only "lighting" on the paper layers.

## Lighting moods
Set with `scene.mood`.
- `warm`: an editorial golden wash from the upper left. Use for success, origin stories and boardrooms.
- `neutral`: plain paper.
- `crisis`: a slowly pulsing red edge light. Use for collapses, wars and confrontations. Readability is preserved.
- **Darker scenes:** for conflict, darken the environment palette rather than the whole frame.

## Typography
- **Headlines and figures:** Inter Display 800–900, tight tracking. Large numbers get an ink stroke.
- **Labels:** the paper "tag" component (pinned slip, coloured edge strip, uppercase, max 3 words).
- **Captions:** Inter 800 on a paper strip. The current word is red; upcoming words are dimmed. Max 7 words per caption.
- **Newspaper and document text:** DejaVu Serif, used inside the world (on headlines and documents), never as overlay type.
- **Limits:** at most one headline and two labels on screen at once. All text is integrated into the world as paper objects rather than floating overlays.

## Composition
- **Depth layers:** bg 0.3 · mid 0.65 · main 1.0 · fg 1.35, with parallax.
- **Characters:** stand on the main ground line. Crowds use the mid layer at 0.6× scale.
- **Foreground props:** desks and screens occlude characters (people walk *behind* tables).
- **Static frames:** no frame stays static for more than about 2 s; something always breathes, ticks or moves.
