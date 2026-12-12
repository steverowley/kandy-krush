import { describe, expect, it } from "vitest";
import { isMuted, pitchForDepth, setMuted, sound } from "./sound";

describe("sound", () => {
  it("remembers the mute setting", () => {
    setMuted(true);
    expect(isMuted()).toBe(true);
    expect(localStorage.getItem("arcana:muted")).toBe("1");
    setMuted(false);
    expect(isMuted()).toBe(false);
    expect(localStorage.getItem("arcana:muted")).toBe("0");
  });

  it("is silent, not broken, where audio isn't supported", () => {
    // The test DOM has no AudioContext.
    expect(() => {
      sound.select();
      sound.wave(3);
      sound.wave(1, ["sword", "shield", "potion", "coin"]);
      sound.bomb();
      sound.refuse();
      sound.deal();
      sound.monsterAttack();
      sound.block();
      sound.victory();
      sound.defeat();
    }).not.toThrow();
  });

  it("rings a higher note for every deeper cascade wave, for 21 waves", () => {
    const pitches = Array.from({ length: 21 }, (_, i) => pitchForDepth(i + 1));
    for (let i = 1; i < pitches.length; i++)
      expect(pitches[i]!).toBeGreaterThan(pitches[i - 1]!);
    expect(pitchForDepth(1)).toBe(220);
    expect(pitchForDepth(30)).toBe(pitches[20]);
  });
});
