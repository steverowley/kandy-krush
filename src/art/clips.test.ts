import { describe, expect, it } from "vitest";
import { MONSTERS, type MonsterKind } from "../game/fight";
import { monsterForFloor } from "../game/run";
import {
  ATTACKS,
  FLINCH_COUNT,
  abilityClip,
  another,
  attackClip,
  flinchClip,
  lengthOf,
  type Clip,
} from "./clips";

const BOSSES = [10, 20, 30].map((f) => monsterForFloor(1, f));
const ALL: MonsterKind[] = [...MONSTERS, ...BOSSES];

const sound = (clip: Clip) => {
  for (const [pose, ms] of clip.frames) {
    expect(pose).toBeGreaterThanOrEqual(0);
    expect(pose).toBeLessThan(16);
    expect(ms).toBeGreaterThan(0);
  }
  expect(clip.impact).toBeLessThan(lengthOf(clip));
  if (clip.second) expect(clip.second).toBeLessThan(lengthOf(clip));
};

/** The pose on screen `at` ms into a clip. */
const poseAt = (clip: Clip, at: number) => {
  let t = 0;
  for (const [pose, ms] of clip.frames) if (at < (t += ms)) return pose;
  return -1;
};

describe("monster clips", () => {
  it("gives every monster three different attacks that land on the strike", () => {
    for (const kind of ALL) {
      const strikes = new Set<number>();
      for (let i = 0; i < ATTACKS; i++) {
        const clip = attackClip(kind, i);
        sound(clip);
        strikes.add(poseAt(clip, clip.impact));
      }
      expect([...strikes]).toEqual([2, 5, 7]);
    }
  });

  it("shows abilities in the attacks that use them", () => {
    const rat = MONSTERS[0]!;
    const poses = (c: Clip) => c.frames.map(([p]) => p);
    expect(poses(attackClip(rat, 0, { bites: 2 }))).toContain(12);
    expect(poses(attackClip(rat, 0, { drained: 4 }))).toContain(13);
    expect(poses(attackClip(rat, 0, { enraged: true }))).toContain(14);
    const [king, ooze, lord] = BOSSES;
    expect(poses(attackClip(king!, 1, { bites: 2 }))).toEqual(
      expect.arrayContaining([12, 13]),
    );
    expect(poses(abilityClip(ooze!, "divide"))).toEqual([12, 13]);
    expect(poses(abilityClip(ooze!, "regen"))).toEqual([14, 15]);
    expect(poses(abilityClip(lord!, "ward"))).toEqual([12, 13]);
    expect(poses(attackClip(lord!, 0, { enraged: true }))).toEqual(
      expect.arrayContaining([14, 15]),
    );
    for (const kind of ALL)
      for (const how of [{ bites: 2 }, { drained: 4 }, { enraged: true }])
        sound(attackClip(kind, 0, how));
  });

  it("has three flinches and never repeats the last pick", () => {
    expect(
      new Set([0, 1, 2].map((i) => flinchClip(i, false).frames[0]![0])).size,
    ).toBe(FLINCH_COUNT);
    for (let last = 0; last < 3; last++)
      for (const r of [0, 0.3, 0.5, 0.99])
        expect(another(3, last, () => r)).not.toBe(last);
  });
});
