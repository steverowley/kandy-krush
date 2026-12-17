import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { App } from "./App";

beforeEach(() => {
  location.hash = "";
});
afterEach(cleanup);

describe("App", () => {
  it("opens on the title screen with the dungeon emblem", () => {
    render(<App />);
    expect(
      screen.getByRole("heading", { name: /dungeon cascade/i }),
    ).toBeDefined();
    expect(screen.getByRole("img", { name: /doorway/i })).toBeDefined();
  });

  it("opens Practice and records it in the address", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /^practise$/i }));
    expect(screen.getByText(/^practice$/i)).toBeDefined();
    expect(location.hash).toBe("#practice");
  });

  it("goes back to the title screen when the hash is cleared", async () => {
    location.hash = "#practice";
    render(<App />);
    expect(screen.getByText(/^practice$/i)).toBeDefined();
    location.hash = "";
    dispatchEvent(new HashChangeEvent("hashchange"));
    expect(
      await screen.findByRole("button", { name: /^practise$/i }),
    ).toBeDefined();
  });

  it("begins the Descent on floor 1 from the title screen", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /begin the descent/i }));
    expect(location.hash).toBe("#descent");
    fireEvent.click(screen.getByRole("button", { name: /knight/i }));
    expect(screen.getByText(/^floor 1$/i)).toBeDefined();
  });

  it("opens a quick fight from the title screen", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /quick fight/i }));
    expect(location.hash).toBe("#fight");
    expect(screen.getByRole("meter", { name: /your health/i })).toBeDefined();
  });
});
