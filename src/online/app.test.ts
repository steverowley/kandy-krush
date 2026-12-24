import { describe, expect, it } from "vitest";
import { newer, updateFrom } from "./app";

describe("newer", () => {
  it("compares numbers, not text", () => {
    expect(newer("v0.10.0", "0.9.0")).toBe(true);
    expect(newer("v0.9.0", "0.10.0")).toBe(false);
    expect(newer("v1.0.0", "0.99.9")).toBe(true);
    expect(newer("v0.10.0", "0.10.0")).toBe(false);
  });
});

describe("updateFrom", () => {
  const apk = {
    name: "dungeon-cascade.apk",
    browser_download_url: "https://example.com/dungeon-cascade.apk",
  };

  it("offers a newer release that carries the app", () => {
    expect(
      updateFrom({ tag_name: "v0.11.0", assets: [apk] }, "0.10.0"),
    ).toEqual({ version: "0.11.0", url: apk.browser_download_url });
  });

  it("ignores the release it already is, and ones without the app", () => {
    expect(updateFrom({ tag_name: "v0.10.0", assets: [apk] }, "0.10.0")).toBe(
      null,
    );
    expect(updateFrom({ tag_name: "v0.11.0", assets: [] }, "0.10.0")).toBe(
      null,
    );
  });
});
