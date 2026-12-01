# Character bible

The source of truth is `ASSETS/CHARACTERS/characters.json`, which the renderer reads. Every character shares one rig (`engine/paper/Character.tsx`). Identity comes only from the registry entry, so a character looks the same in every shot and every episode.

## Design rules
1. **Silhouette first.** Distinguish characters by height and width (`build`), hairstyle, and suit colour.
2. **Line and skin.** Black ink outlines; warm paper-white heads and hands.
3. **Selective colour.** Colour goes on clothing only: suit, tie and accessories.
4. **Expressive faces.** Faces use large eyes with blinks, brows (sharp or soft), and mouth shapes.
5. **Role proportions.**
   - Executives: tall and narrow.
   - Politicians: wider, with a heavier head.
   - Workers: sturdy, with props such as a hard hat.
6. **Locked designs.** Approved designs are locked. A redesign gets a new `version` and a new key; the old one stays, so old episodes still re-render identically.

## Real public figures
- Draw them as original editorial caricatures: keep the recognisable context (role, flag pin, setting) without copying anyone's artwork.
- A drawing is never presented as a photograph.
- Add a registry entry with `"real_person": true`, `"source_refs": [...]`, and a neutral depiction note.
- Never give a real person an invented quote. Their characters speak only through the narrator or a sourced quotation shown as an on-screen document.

## Registry (v1)

| Key | Role | Silhouette notes |
|---|---|---|
| `ceo_victor_hale` (fictional) | CEO | Tall and narrow, slicked hair, navy suit, red tie, pocket square |
| `senator_ruth_calder` (fictional) | Politician | Shorter and wider, white bob, glasses, burgundy suit, pearls, flag pin |
| `anon_trader` | Investor or trader | Slate suit, green tie, lanyard |
| `anon_banker` | Banker | Near-black suit, gold tie, balding |
| `citizen_worker` | Worker or citizen | Mustard shirt, blue trousers, hard hat |

## Planned additions
To be added when a story needs them:
- president or world leader (generic, with a podium kit);
- journalist (notepad, press badge);
- military officer (cap, insignia);
- central banker;
- tech founder (hoodie variant);
- ordinary citizens (3 variants);
- institution "suits" (faceless, with a logo slot).
