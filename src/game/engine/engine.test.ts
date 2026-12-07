import { describe, expect, it } from "vitest";
import { boardFromRows, type Deck } from "./board";
import { resolveCascades } from "./cascade";
import { newGame, trySwap, type GameState } from "./engine";
import { findMatches, findValidMoves } from "./match";
import { createRng, nextFloat, nextInt } from "./rng";
import { multForMatchSize } from "./scoring";

const deck = (seed = 1): Deck => ({ rng: createRng(seed), nextId: 1 });
const ids = (s: GameState) => s.board.tiles.map((t) => t!.id);

describe("rng", () => {
  it("is deterministic for a seed", () => {
    const a = createRng(42);
    const b = createRng(42);
    expect([nextFloat(a), nextFloat(a)]).toEqual([nextFloat(b), nextFloat(b)]);
  });

  it("stays in range", () => {
    const r = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const n = nextInt(r, 4);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(4);
    }
  });
});

describe("newGame", () => {
  it("deals the same board for the same seed", () => {
    expect(newGame(123)).toEqual(newGame(123));
    expect(newGame(123).board).not.toEqual(newGame(124).board);
  });

  it("deals a full 8×8 board with no matches and at least one move", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { board } = newGame(seed);
      expect(board.tiles).toHaveLength(64);
      expect(board.tiles.every(Boolean)).toBe(true);
      expect(findMatches(board)).toEqual([]);
      expect(findValidMoves(board).length).toBeGreaterThan(0);
    }
  });
});

describe("findMatches", () => {
  it("finds a row and a column run", () => {
    const b = boardFromRows(["cccw", "wsps", "wpsp", "wsww"], deck());
    const groups = findMatches(b);
    expect(groups.map((g) => [g.suit, g.cells.length]).sort()).toEqual([
      ["cups", 3],
      ["wands", 3],
    ]);
  });

  it("merges an L shape into one group of 5", () => {
    const b = boardFromRows(["cccw", "cwsp", "cspw"], deck());
    const groups = findMatches(b);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.cells).toHaveLength(5);
  });

  it("lets a wild complete runs on both sides", () => {
    const b = boardFromRows(["cc*ww", "wspsp", "pwswc"], deck());
    const groups = findMatches(b);
    expect(groups.map((g) => g.suit).sort()).toEqual(["cups", "wands"]);
    expect(groups.every((g) => g.cells.length === 3)).toBe(true);
  });

  it("finds nothing on a quiet board", () => {
    expect(
      findMatches(boardFromRows(["cwsp", "wspc", "spcw"], deck())),
    ).toEqual([]);
  });
});

describe("resolveCascades — first wave", () => {
  it("scores a match of 3 as 30 chips × 2 mult", () => {
    const b = boardFromRows(["cccw", "wsps", "pwsp"], deck());
    const [step] = resolveCascades(b, deck(9)).steps;
    expect(step).toMatchObject({
      depth: 1,
      chips: 30,
      mult: 2,
      score: 60,
      sparkBlasts: 0,
    });
    expect(step!.planted).toEqual([]);
  });

  it("plants a spark from a match of 4, where the player moved", () => {
    const b = boardFromRows(["ccccw", "wspsp", "pwswc"], deck());
    const [step] = resolveCascades(b, deck(9), [{ row: 0, col: 1 }]).steps;
    expect(step!.planted).toHaveLength(1);
    expect(step!.planted[0]!.cell).toEqual({ row: 0, col: 1 });
    expect(step!.planted[0]!.tile).toMatchObject({
      suit: "cups",
      kind: "spark",
    });
    expect(step).toMatchObject({ chips: 30, mult: multForMatchSize(4) });
  });

  it("plants a wild from a match of 5", () => {
    const b = boardFromRows(["cccccw", "wspspc", "pwswcs"], deck());
    const [step] = resolveCascades(b, deck(9)).steps;
    expect(step!.planted[0]!.tile.kind).toBe("wild");
    expect(step).toMatchObject({ chips: 40, mult: 8 });
  });

  it("blasts the row and column of a spark caught in a match", () => {
    const b = boardFromRows(["cCcw", "wsps", "pwsp"], deck());
    const [step] = resolveCascades(b, deck(9)).steps;
    // Row 0 (4 cells) + the rest of column 1 (2 cells) = 6 cleared.
    expect(step!.cleared).toHaveLength(6);
    expect(step).toMatchObject({ sparkBlasts: 1, chips: 6 * 10 + 30, mult: 2 });
  });

  it("adds +1 mult per chain wave and settles with no matches", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const b = boardFromRows(["cccw", "wsps", "pwsp"], deck());
      const { board, steps } = resolveCascades(b, deck(seed));
      steps.forEach((s, i) => expect(s.depth).toBe(i + 1));
      expect(findMatches(board)).toEqual([]);
      expect(board.tiles.every(Boolean)).toBe(true);
    }
  });
});

describe("trySwap", () => {
  it("rejects a non-adjacent swap", () => {
    const s = newGame(5);
    expect(trySwap(s, { row: 0, col: 0 }, { row: 2, col: 0 })).toEqual({
      ok: false,
      reason: "not-adjacent",
    });
  });

  it("rejects a swap that makes no match", () => {
    const s = newGame(5);
    const valid = new Set(
      findValidMoves(s.board).map(([a, b]) => JSON.stringify([a, b])),
    );
    const col = [...Array(7).keys()].find(
      (c) =>
        !valid.has(
          JSON.stringify([
            { row: 0, col: c },
            { row: 0, col: c + 1 },
          ]),
        ),
    )!;
    expect(trySwap(s, { row: 0, col }, { row: 0, col: col + 1 })).toEqual({
      ok: false,
      reason: "no-match",
    });
  });

  it("scores a valid move without changing the original state", () => {
    const s = newGame(5);
    const before = structuredClone(s);
    const [a, b] = findValidMoves(s.board)[0]!;
    const r = trySwap(s, a, b);
    expect(s).toEqual(before);
    if (!r.ok) throw new Error("expected a valid move");
    expect(r.scoreGained).toBeGreaterThan(0);
    expect(r.state.score).toBe(r.scoreGained);
    expect(r.state.moves).toBe(1);
    expect(r.scoreGained).toBe(r.steps.reduce((n, st) => n + st.score, 0));
  });

  it("keeps the board healthy over hundreds of random moves", () => {
    let s = newGame(2026);
    const pickRng = createRng(99);
    for (let i = 0; i < 300; i++) {
      const moves = findValidMoves(s.board);
      expect(moves.length).toBeGreaterThan(0);
      const [a, b] = moves[nextInt(pickRng, moves.length)]!;
      const r = trySwap(s, a, b);
      if (!r.ok) throw new Error(`move ${i} rejected`);
      s = r.state;
      expect(findMatches(s.board)).toEqual([]);
      expect(new Set(ids(s)).size).toBe(64);
    }
    expect(s.moves).toBe(300);
  });

  it("replays identically from the same seed", () => {
    const play = () => {
      let s = newGame(77);
      for (let i = 0; i < 20; i++) {
        const [a, b] = findValidMoves(s.board)[0]!;
        const r = trySwap(s, a, b);
        if (r.ok) s = r.state;
      }
      return s;
    };
    expect(play()).toEqual(play());
  });
});
