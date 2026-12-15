import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { loadMeta, saveMeta } from "../game/meta";
import { Upgrades } from "./Upgrades";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const noop = () => {};
const card = (name: RegExp) => screen.getByRole("button", { name });

describe("Upgrades", () => {
  it("shows the gem total and locks upgrades you cannot afford", () => {
    saveMeta({ gems: 12, upgrades: {} });
    render(<Upgrades onDescend={noop} onBack={noop} />);
    expect(screen.getByTestId("gems").textContent).toBe("12");
    expect(card(/vitality/i).hasAttribute("disabled")).toBe(false);
    expect(card(/heirloom purse/i).hasAttribute("disabled")).toBe(true);
  });

  it("spends gems, saves the level, and raises the next price", () => {
    saveMeta({ gems: 35, upgrades: {} });
    render(<Upgrades onDescend={noop} onBack={noop} />);
    fireEvent.click(card(/vitality/i));
    expect(screen.getByTestId("gems").textContent).toBe("25");
    expect(card(/vitality/i).textContent).toMatch(/1 \/ 5.*20 gems/);
    expect(loadMeta()).toEqual({ gems: 25, upgrades: { vitality: 1 } });
  });

  it("marks a fully bought upgrade as maxed", () => {
    saveMeta({ gems: 0, upgrades: { edge: 2 } });
    render(<Upgrades onDescend={noop} onBack={noop} />);
    expect(card(/keen edge/i).textContent).toMatch(/maxed/i);
  });
});
