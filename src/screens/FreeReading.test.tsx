import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/preact";
import { findValidMoves, newGame, type Cell } from "../game/engine";
import { FreeReading } from "./FreeReading";

const SEED = 1234;
const tileAt = (c: Cell) =>
  document.querySelector<HTMLButtonElement>(
    `[data-row="${c.row}"][data-col="${c.col}"]`,
  )!;

afterEach(cleanup);

describe("FreeReading", () => {
  it("shows the title, an empty score and a full board", () => {
    render(<FreeReading seed={SEED} stepMs={0} />);
    expect(
      screen.getByRole("heading", { name: /arcana cascada/i }),
    ).toBeDefined();
    expect(screen.getByTestId("score").textContent).toBe("0");
    expect(document.querySelectorAll(".tile")).toHaveLength(64);
  });

  it("scores a valid swap made by tapping two tiles", () => {
    render(<FreeReading seed={SEED} stepMs={0} />);
    const [a, b] = findValidMoves(newGame(SEED).board)[0]!;
    fireEvent.click(tileAt(a));
    expect(tileAt(a).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(tileAt(b));
    expect(
      Number(screen.getByTestId("score").textContent!.replace(/\D/g, "")),
    ).toBeGreaterThan(0);
    expect(screen.getByTestId("moves").textContent).toBe("1");
    expect(screen.getByRole("status").textContent).toMatch(
      /chips × \d+ mult|cascade/,
    );
  });

  it("animates cascades and unlocks the board afterwards", async () => {
    render(<FreeReading seed={SEED} stepMs={1} />);
    const [a, b] = findValidMoves(newGame(SEED).board)[0]!;
    fireEvent.click(tileAt(a));
    fireEvent.click(tileAt(b));
    await waitFor(() => expect(tileAt(a).disabled).toBe(false));
    expect(screen.getByTestId("moves").textContent).toBe("1");
  });

  it("refuses a swap that makes no match", () => {
    render(<FreeReading seed={SEED} stepMs={0} />);
    const valid = new Set(
      findValidMoves(newGame(SEED).board).map(
        ([a, b]) => `${a.row},${a.col}-${b.row},${b.col}`,
      ),
    );
    const col = [...Array(7).keys()].find(
      (c) => !valid.has(`0,${c}-0,${c + 1}`),
    )!;
    fireEvent.click(tileAt({ row: 0, col }));
    fireEvent.click(tileAt({ row: 0, col: col + 1 }));
    expect(screen.getByRole("status").textContent).toMatch(/refuse/);
    expect(screen.getByTestId("moves").textContent).toBe("0");
  });

  it("moves focus with the arrow keys", () => {
    render(<FreeReading seed={SEED} stepMs={0} />);
    const start = tileAt({ row: 0, col: 0 });
    start.focus();
    fireEvent.keyDown(start, { key: "ArrowRight" });
    expect(document.activeElement).toBe(tileAt({ row: 0, col: 1 }));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(tileAt({ row: 1, col: 1 }));
  });

  it("starts a new reading", () => {
    render(<FreeReading seed={SEED} stepMs={0} />);
    const [a, b] = findValidMoves(newGame(SEED).board)[0]!;
    fireEvent.click(tileAt(a));
    fireEvent.click(tileAt(b));
    fireEvent.click(screen.getByRole("button", { name: /new reading/i }));
    expect(screen.getByTestId("score").textContent).toBe("0");
    expect(screen.getByTestId("moves").textContent).toBe("0");
  });
});

describe("FreeReading sound toggle", () => {
  it("switches sound off and on", () => {
    render(<FreeReading seed={SEED} stepMs={0} />);
    const toggle = screen.getByRole("button", { name: /sound/i });
    const wasOn = toggle.getAttribute("aria-pressed") === "true";
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe(String(!wasOn));
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe(String(wasOn));
  });
});
