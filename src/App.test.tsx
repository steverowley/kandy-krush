import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { App } from "./App";

beforeEach(() => {
  location.hash = "";
});
afterEach(cleanup);

describe("App", () => {
  it("opens on the title screen with the Death card", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: /arcana cascada/i }),
    ).toBeDefined();
    expect(screen.getByText("XIII")).toBeDefined();
    expect(screen.getByRole("img", { name: /skeleton/i })).toBeDefined();
  });

  it("begins a Free Reading and records it in the address", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /begin the reading/i }));
    expect(screen.getByText(/free reading/i)).toBeDefined();
    expect(location.hash).toBe("#free-reading");
  });

  it("goes back to the title screen when the hash is cleared", async () => {
    location.hash = "#free-reading";
    render(<App />);
    expect(screen.getByText(/free reading/i)).toBeDefined();
    location.hash = "";
    dispatchEvent(new HashChangeEvent("hashchange"));
    expect(
      await screen.findByRole("button", { name: /begin the reading/i }),
    ).toBeDefined();
  });
});
