# Character system v2: Victor Hale draft (Phase 1, awaiting approval)

**Status: DRAFT, NOT LOCKED.** The v1 registry (`../characters.json`) and TEST_000 are untouched. Nothing in production uses v2 yet.

**Design rule** (from the directive's final section): a detailed editorial human head on a classic articulated stickman body. The body has ink limbs with visible shoulder, elbow, wrist, knee and ankle joints, and clothing is built from separate components. The figure is about 5.8 heads tall. The first part of the directive asked for semi-realistic bodies about 7 heads tall; the closing section overrides that, so I followed the closing section.

## Files
| File | Shows |
|---|---|
| `victor_hale_v2_turnaround.jpg` | Front, three-quarter, side and back, all projected from one rig pose, so they are consistent by construction |
| `victor_hale_v2_faces.jpg` | 12 expressions: neutral, thinking, confident, happy, surprised, shocked, angry, worried, sad, suspicious, fearful, determined |
| `victor_hale_v2_details.jpg` | Head in 4 views, 9 hand poses, shoe roll (heel strike, flat, toe roll), wardrobe palette |
| `victor_hale_v2_motion.jpg` | 8-phase walk (contact, down, passing, up, ×2) and 10 key poses |
| `victor_hale_v2_walk_preview.mp4` | 15 s at 24 fps: normal, confident, tired and nervous walks |

## Code
The code is in `engine/paper/characters/`:
- `CharacterAnatomy`: proportions and the design entry;
- `CharacterIK`: two-bone IK with joint limits;
- `CharacterRig`: the joint hierarchy and orthographic view projection;
- `WalkCycle`: 8 phases, 5 styles, foot locking;
- `CharacterMotion`: key poses and blending;
- `ExpressionController`: coordinated facial controls;
- `CharacterFace`: the four head views;
- `CharacterHands`;
- `CharacterModel`: clothing projected from 3D torso sections;
- `CharacterSheet`: the review compositions `PBCharacterSheet` and `PBWalkPreview`.

**Verified by `tests/paper-rig.test.ts`:** for all 5 walk styles,
- a planted foot drifts less than 0.002 head units per frame;
- no foot point goes below the floor;
- every IK target is reached;
- key poses are deterministic.

## Open items before approval
- The three-quarter "point" pose reaches across the body; it needs a better target.
- The phone prop is small.
- Clothing secondary motion is limited to tie lag and hem flare. The jacket doesn't yet react separately to torso twist.
- Phases 3–7 have not started (remaining cast, scene integration with the action controllers, and the A–J animation test). They wait for your approval.

---
## Phases 3–6 (after "continue"): still DRAFT, NOT LOCKED

Victor Hale is the anatomy and rendering standard for the whole cast.

| Character | Silhouette | Head | Wardrobe |
|---|---|---|---|
| Ruth Calder (fictional senator) | Narrower shoulders, nipped waist, 0.95 scale | Soft jaw, silver bob, gold glasses, lashes, lips, pearl earrings | Navy tailored jacket and pencil skirt, blouse, pearls, flag pin, pumps |
| Li Wei (fictional tech executive) | Slim, 1.0 scale | Angular face, black side-parted hair, thin black glasses | Charcoal slim one-button jacket, open black shirt, loafers |
| Alex Morris (journalist) | Average build, 0.99 scale | Tousled brown hair, stubble, younger face | Olive field jacket with pockets, light-blue open shirt, camera strap, tan boots |

**New files**
- `*_v2_turnaround.jpg`, `*_v2_faces.jpg` and `*_v2_motion.jpg` for Ruth, Li Wei and Alex.
- `cast_v2_lineup.jpg`.
- `cast_v2_animation_test.mp4`: 30 s, 1280×720, 24 fps, covering beats A–J.

**Performance controller** (`PerformanceController.ts`):
- **Gait** is driven by distance, so feet stay locked at any speed.
- **Stopping:** the planted foot holds while the trailing foot steps in.
- **Turning:** the head leads the body by 0.12 s.
- **Actions** run anticipation → overshooting attack → hold → settle. Arms trail by 0.06 s and the head leads by 0.04 s.
- **Targets** are converted from world space, so pointing, the document pickup and the handshake hit real positions.
- **Sitting and standing** keep the feet planted and use an anticipatory forward lean.

### Known issues
- Ruth's bob reads helmet-like from the side and back; it needs more shape and strand breaks.
- Ruth's phone prop is hard to see during the "phone" beat.
- Turning in place rotates the feet around the pelvis (with small foot lifts) rather than doing real pivot steps.
- Hands use one silhouette per pose from every view; there are no per-view hand drawings yet.
- The jacket doesn't yet react separately to torso twist beyond tie lag and hem flare.
- Walk start-up blends from standing over 0.35 s, which can show a slight foot shift on the first step.
