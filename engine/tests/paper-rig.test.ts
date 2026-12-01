/** PAPER BILLIONS v2 rig: foot locking, ground contact, IK reach, determinism. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {walkPose, WALK_STYLES, walkSpeed, type WalkStyle} from '../paper/characters/WalkCycle';
import {solve} from '../paper/characters/CharacterRig';
import {ANATOMY_ADULT as A} from '../paper/characters/CharacterAnatomy';
import {keyPose, KEY_POSES} from '../paper/characters/CharacterMotion';

for (const st of Object.keys(WALK_STYLES) as WalkStyle[]) {
  test(`walk "${st}": planted foot never slides, feet never go below the floor, IK always reaches`, () => {
    const cyc = WALK_STYLES[st].cycle, sp = walkSpeed(st);
    let prev: number | null = null;
    for (let f = 0; f < 24 * 4; f++) {
      const t = f / 24, phi = t / cyc, p = walkPose(phi, st, A), J = solve(p, A);
      for (const s of ['L', 'R'] as const) {
        const ft = s === 'L' ? p.footL : p.footR;
        assert.ok(Math.hypot(J.ankle[s][0] - ft.ankle[0], J.ankle[s][1] - ft.ankle[1]) < 0.01, `IK miss ${s} f${f}`);
        assert.ok(Math.min(J.heel[s][1], J.ball[s][1], J.toe[s][1]) > -0.005, `floor penetration ${s} f${f}`);
      }
      const lp = ((phi % 1) + 1) % 1;
      if (lp > 0.13 && lp < 0.42) {const x = J.ball.R[0] + sp * t; if (prev !== null) assert.ok(Math.abs(x - prev) < 0.002, `slide ${x - prev}`); prev = x;} else prev = null;
    }
  });
}
test('key poses solve and are deterministic', () => {
  for (const k of KEY_POSES) assert.deepEqual(solve(keyPose(k, A), A), solve(keyPose(k, A), A));
});
