import { describe, expect, it } from "vitest";
import { darkness, depthFor } from "./depths";

describe("depths", () => {
  it("changes the scenery after each boss", () => {
    expect([1, 10, 11, 20, 21, 30].map((f) => depthFor(f).id)).toEqual([
      "cellars",
      "cellars",
      "crypt",
      "crypt",
      "bones",
      "bones",
    ]);
    expect(depthFor().id).toBe("cellars");
    expect(depthFor(99).id).toBe("bones");
  });

  it("darkens with depth and wounds, but never blacks out", () => {
    expect(darkness(1, 1)).toBe(0);
    expect(darkness(9, 1)).toBeGreaterThan(darkness(2, 1));
    expect(darkness(5, 0.2)).toBeGreaterThan(darkness(5, 0.9));
    expect(darkness(30, 0)).toBeLessThanOrEqual(0.6);
  });
});
