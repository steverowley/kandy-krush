import { describe, expect, it } from "vitest";
import { isMuted, setMuted, sound } from "./sound";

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
      sound.spark();
      sound.refuse();
      sound.deal();
    }).not.toThrow();
  });
});
