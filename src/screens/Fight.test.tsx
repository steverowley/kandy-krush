import { afterEach, describe, expect, it } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/preact";
import { findValidMoves, type Cell } from "../game/engine";
import { newFight, playTurn, type MonsterKind } from "../game/fight";
import { monsterForFloor } from "../game/run";
import { Fight } from "./Fight";

afterEach(cleanup);

const SEED = 12345;
const RAT: MonsterKind = {
  id: "rat",
  name: "Test Rat",
  maxHp: 500,
  damage: 3,
  every: 2,
};
/** One blow takes three quarters of a hero's health at most. */
const frail = { hp: 1, maxHp: 40, armour: 0, gold: 0 };

const tile = ({ row, col }: Cell) =>
  document.querySelector(`[data-row="${row}"][data-col="${col}"]`)!;

/** Tap two tiles to swap them, then let the move finish resolving. */
const swap = async (a: Cell, b: Cell) => {
  fireEvent.click(tile(a));
  fireEvent.click(tile(b));
  await act(() => Promise.resolve());
};

const meter = (name: RegExp) =>
  Number(screen.getByRole("meter", { name }).getAttribute("aria-valuenow"));

describe("Fight", () => {
  it("shows the monster, both health bars and the attack countdown", () => {
    render(<Fight seed={SEED} monster={RAT} stepMs={0} />);
    expect(screen.getByRole("heading", { name: "Test Rat" })).toBeDefined();
    expect(meter(/test rat health/i)).toBe(500);
    expect(meter(/your health/i)).toBe(40);
    expect(screen.getByTestId("intent").textContent).toMatch(
      /attacks in 2 moves · 3 damage/i,
    );
  });

  it("applies a move's effects and ticks the countdown", async () => {
    render(<Fight seed={SEED} monster={RAT} stepMs={0} />);
    const shadow = newFight(SEED, RAT);
    const [a, b] = findValidMoves(shadow.game.board)[0]!;
    const r = playTurn(shadow, a, b);
    if (!r.ok) throw new Error("expected a valid move");

    await swap(a, b);
    expect(meter(/test rat health/i)).toBe(r.state.monster.hp);
    expect(screen.getByTestId("armour").textContent).toBe(
      String(r.state.hero.armour),
    );
    expect(screen.getByTestId("gold").textContent).toBe(
      String(r.state.hero.gold),
    );
    expect(screen.getByTestId("intent").textContent).toMatch(
      /attacks next move/i,
    );
  });

  it("refuses a swap that makes no match", async () => {
    render(<Fight seed={SEED} monster={RAT} stepMs={0} />);
    const shadow = newFight(SEED, RAT);
    const board = shadow.game.board;
    // Find a neighbouring pair that makes no match.
    for (let col = 0; col < board.cols - 1; col++) {
      const a = { row: 0, col };
      const b = { row: 0, col: col + 1 };
      if (!playTurn(shadow, a, b).ok) {
        await swap(a, b);
        break;
      }
    }
    expect(screen.getByRole("status").textContent).toMatch(/no match/i);
    expect(meter(/test rat health/i)).toBe(500);
  });

  it("shows defeat and lets you try again", async () => {
    const brute = { ...RAT, damage: 999, every: 1 };
    render(<Fight seed={SEED} monster={brute} stepMs={0} hero={frail} />);
    const shadow = newFight(SEED, brute, frail);
    const [a, b] = findValidMoves(shadow.game.board)[0]!;
    await swap(a, b);

    expect(screen.getByRole("dialog", { name: /defeated/i })).toBeDefined();
    expect(meter(/your health/i)).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(meter(/your health/i)).toBe(40);
  });

  it("shows victory when the monster falls", async () => {
    const weak = { ...RAT, maxHp: 1, damage: 0 };
    render(<Fight seed={SEED} monster={weak} stepMs={0} />);
    let shadow = newFight(SEED, weak);
    for (let i = 0; i < 50 && shadow.status === "fighting"; i++) {
      const [a, b] = findValidMoves(shadow.game.board)[0]!;
      const r = playTurn(shadow, a, b);
      if (!r.ok) throw new Error("expected a valid move");
      await swap(a, b);
      shadow = r.state;
    }
    expect(screen.getByRole("dialog", { name: /victory/i })).toBeDefined();
    expect(meter(/test rat health/i)).toBe(0);
  });

  it("keeps the board locked until the monster's attack lands", async () => {
    const biter = { ...RAT, every: 1 };
    render(<Fight seed={SEED} monster={biter} stepMs={15} />);
    const shadow = newFight(SEED, biter);
    const [a, b] = findValidMoves(shadow.game.board)[0]!;
    fireEvent.click(tile(a));
    fireEvent.click(tile(b));
    expect((tile(a) as HTMLButtonElement).disabled).toBe(true);
    // The board unlocks only once the whole turn, attack included, is done.
    await waitFor(
      () => expect((tile(a) as HTMLButtonElement).disabled).toBe(false),
      { timeout: 3000, interval: 1 },
    );
    expect(screen.getByRole("status").textContent).toMatch(/strikes/i);
  });

  it("shows the floor and starts with the hero a run carried over", () => {
    const hero = { hp: 17, maxHp: 50, armour: 4, gold: 12 };
    render(
      <Fight seed={SEED} monster={RAT} hero={hero} floor={3} stepMs={0} />,
    );
    expect(screen.getByText(/^floor 3$/i)).toBeDefined();
    expect(meter(/your health/i)).toBe(17);
    expect(screen.getByTestId("armour").textContent).toBe("0");
    expect(screen.getByTestId("gold").textContent).toBe("12");
  });

  it("announces a boss by name", () => {
    const boss = monsterForFloor(1, 10);
    render(<Fight seed={SEED} monster={boss} floor={10} stepMs={0} />);
    expect(screen.getByText(/floor 10 · boss/i)).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe(
      "The Rat King rises from the dark!",
    );
  });

  it("hands a finished fight back to the run instead of a rematch", async () => {
    const brute = { ...RAT, damage: 999, every: 1 };
    let done: string | undefined;
    render(
      <Fight
        seed={SEED}
        monster={brute}
        hero={frail}
        stepMs={0}
        onDone={(f) => (done = f.status)}
      />,
    );
    const [a, b] = findValidMoves(newFight(SEED, brute, frail).game.board)[0]!;
    await swap(a, b);
    expect(screen.queryByRole("button", { name: /try again/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    expect(done).toBe("lost");
  });

  it("fires a charged skill without using a move", () => {
    const hero = {
      hp: 40,
      maxHp: 40,
      armour: 0,
      gold: 0,
      skills: { fireball: 1, mend: 1 },
      charge: { fireball: 15 },
    } as const;
    render(<Fight seed={SEED} monster={RAT} hero={hero} stepMs={0} />);
    const mend = screen.getByRole("button", { name: /mend, 0 of 24/i });
    expect((mend as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /fireball, ready/i }));
    expect(meter(/test rat health/i)).toBe(500 - 75);
    expect(screen.getByRole("status").textContent).toBe(
      "Fireball hits for 75!",
    );
    expect(screen.getByTestId("intent").textContent).toMatch(/in 2 moves/i);
    expect(
      screen.getByRole("button", { name: /fireball, 0 of 15/i }),
    ).toBeDefined();
  });

  it("shows no skill bar for a hero without skills", () => {
    render(<Fight seed={SEED} monster={RAT} stepMs={0} />);
    expect(screen.queryByRole("region", { name: /skills/i })).toBeNull();
  });
});
