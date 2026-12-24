import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { newHero } from "../game/fight";
import {
  WARES,
  drawLoot,
  drawStock,
  endFight,
  newRun,
  type RunState,
} from "../game/run";
import { loadMeta, saveMeta } from "../game/meta";
import { Descent, bank, bestFloor, progress } from "./Descent";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const pickKnight = () =>
  fireEvent.click(screen.getByRole("button", { name: /knight/i }));

const meter = (name: RegExp) =>
  Number(screen.getByRole("meter", { name }).getAttribute("aria-valuenow"));

/** A run that has just cleared `floor` with a hurt hero, picking loot. */
const cleared = (floor: number): RunState => ({
  ...newRun(7),
  floor,
  stage: "loot",
  loot: drawLoot(7, floor),
  hero: { ...newHero(), hp: 10, gold: 5 },
});

describe("Descent", () => {
  it("starts with a choice of hero, then floor 1", () => {
    render(<Descent seed={7} stepMs={0} />);
    expect(
      screen.getByRole("heading", { name: /choose your hero/i }),
    ).toBeDefined();
    pickKnight();
    expect(screen.getByText(/^floor 1$/i)).toBeDefined();
    expect(meter(/your health/i)).toBe(44);
    // The Knight starts with Shield Bash and 5 armour.
    expect(screen.getByRole("button", { name: /shield bash/i })).toBeDefined();
    expect(screen.getByTestId("armour").textContent).toBe("5");
  });

  it("keeps heroes locked until they're earned", () => {
    render(<Descent seed={7} stepMs={0} />);
    const card = (name: RegExp) =>
      screen.getByRole("button", { name }) as HTMLButtonElement;
    expect(card(/knight/i).disabled).toBe(false);
    expect(card(/rogue/i).disabled).toBe(true);
    expect(card(/rogue/i).textContent).toMatch(/reach floor 5/i);
    expect(card(/berserker/i).textContent).toMatch(/0 \/ 10,000 dealt/);
  });

  it("opens heroes as floors are reached and damage is dealt", () => {
    localStorage.setItem("dungeon:best-floor", "11");
    saveMeta({ gems: 0, upgrades: {}, damage: 10000 });
    render(<Descent seed={7} stepMs={0} />);
    for (const name of [/rogue/i, /alchemist/i, /berserker/i])
      expect(
        (screen.getByRole("button", { name }) as HTMLButtonElement).disabled,
      ).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: /berserker/i }));
    expect(meter(/your health/i)).toBe(28);
  });

  it("starts a run with the permanent upgrades bought", () => {
    saveMeta({ gems: 0, upgrades: { vitality: 2 } });
    render(<Descent seed={7} stepMs={0} />);
    pickKnight();
    expect(meter(/your health/i)).toBe(54);
  });

  it("shows the gems a finished run earns", () => {
    const lost = endFight({ ...newRun(7), floor: 12 }, newHero(), false);
    render(<Descent start={lost} stepMs={0} onUpgrades={() => {}} />);
    // 11 floors cleared + the floor 10 boss.
    expect(screen.getByText(/\+16 gems/)).toBeDefined();
    expect(screen.getByRole("button", { name: /upgrades/i })).toBeDefined();
  });

  it("offers three rewards, then goes down with the hero as they were", () => {
    const run = cleared(2);
    render(<Descent start={run} stepMs={0} />);
    expect(screen.getByText(/floor 2 cleared/i)).toBeDefined();
    const cards = screen.getAllByRole("button");
    expect(cards).toHaveLength(3);

    const draught = run.loot.find((l) => l.id === "draught");
    const pick = draught ?? run.loot.find((l) => l.id !== "heart")!;
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(pick.name) }),
    );
    expect(screen.getByText(/^floor 3$/i)).toBeDefined();
    expect(meter(/your health/i)).toBe(draught ? 30 : 10);
    expect(screen.getByTestId("gold").textContent).toBe("5");
  });

  it("warns when a boss waits below", () => {
    render(<Descent start={cleared(19)} stepMs={0} />);
    expect(screen.getByText(/a boss waits on floor 20/i)).toBeDefined();
  });

  it("sums up a lost run and starts again from floor 1", () => {
    localStorage.setItem("dungeon:best-floor", "6");
    const lost = endFight({ ...newRun(7), floor: 4 }, newHero(), false);
    render(<Descent start={lost} stepMs={0} />);
    expect(screen.getByText(/you fell on floor 4 of 30/i)).toBeDefined();
    expect(screen.getByText(/deepest floor reached: 6/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: /descend again/i }));
    pickKnight();
    expect(screen.getByText(/^floor 1$/i)).toBeDefined();
  });

  it("banks a run's gems and damage, and names any hero it unlocked", () => {
    // The run reached floor 5 (recorded as its fight ended): the Rogue opens.
    localStorage.setItem("dungeon:best-floor", "5");
    const lost = {
      ...newRun(7),
      floor: 5,
      stage: "lost" as const,
      damage: 300,
    };
    expect(bank(lost, { best: 4, damage: 0 })).toEqual({
      gems: 4,
      unlocked: ["rogue"],
    });
    expect(loadMeta()).toMatchObject({ gems: 4, damage: 300 });
    expect(progress()).toEqual({ best: 5, damage: 300 });
  });

  it("celebrates a cleared Descent", () => {
    const won = endFight({ ...newRun(7), floor: 30 }, newHero(), true);
    render(<Descent start={won} stepMs={0} />);
    expect(screen.getByRole("heading", { name: /conquered/i })).toBeDefined();
  });
});

describe("Descent level-ups", () => {
  it("offers three skills after a level-up, then the rewards", () => {
    const run = endFight(
      { ...newRun(7), floor: 2 },
      { ...newHero(), hp: 20, xp: 30, level: 1 },
      true,
    );
    render(<Descent start={run} stepMs={0} />);
    expect(screen.getByText(/^level 2$/i)).toBeDefined();
    expect(
      screen.getByRole("heading", { name: /choose a skill/i }),
    ).toBeDefined();
    const cards = screen.getAllByRole("button");
    expect(cards).toHaveLength(3);
    expect(cards[0]!.textContent).toMatch(/ I\s*New/);

    fireEvent.click(cards[0]!);
    expect(
      screen.getByRole("heading", { name: /choose a reward/i }),
    ).toBeDefined();
    expect(screen.getByText(/level 2/i)).toBeDefined();
  });

  it("shows the hero's level in the fight", () => {
    const r = newRun(7);
    render(
      <Descent
        start={{ ...r, level: 3, hero: { ...r.hero, level: 3 } }}
        stepMs={0}
      />,
    );
    expect(screen.getByText("Lv 3")).toBeDefined();
  });
});

describe("Descent merchant", () => {
  /** At the merchant after floor 6 with `gold`. */
  const shopping = (gold: number): RunState => ({
    ...newRun(7),
    floor: 6,
    stage: "shop",
    stock: drawStock(99, 6),
    hero: { ...newHero(), hp: 20, gold },
  });

  it("is announced on the reward screen before it opens", () => {
    render(<Descent start={cleared(3)} stepMs={0} />);
    expect(screen.getByText(/a merchant waits by the stairs/i)).toBeDefined();
  });

  it("sells wares for gold, once each", () => {
    const run = shopping(1000);
    render(<Descent start={run} stepMs={0} />);
    expect(screen.getByRole("img", { name: /the merchant/i })).toBeDefined();
    const item = run.stock[0]!;
    const card = screen.getByRole("button", {
      name: new RegExp(WARES[item.id].name),
    }) as HTMLButtonElement;
    fireEvent.click(card);
    expect(
      screen.getByText(`Gold ${1000 - item.price} · Health`, { exact: false }),
    ).toBeDefined();
    expect(card.disabled).toBe(true);
    expect(card.textContent).toMatch(/sold/i);
  });

  it("greys out what you can't afford", () => {
    render(<Descent start={shopping(0)} stepMs={0} />);
    const wares = screen
      .getAllByRole("button")
      .filter((b) => b.classList.contains("loot__card")) as HTMLButtonElement[];
    expect(wares).toHaveLength(4);
    expect(wares.every((b) => b.disabled)).toBe(true);
  });

  it("leaves for the next floor", () => {
    render(<Descent start={shopping(0)} stepMs={0} />);
    fireEvent.click(
      screen.getByRole("button", { name: /descend to floor 7/i }),
    );
    expect(screen.getByText(/^floor 7$/i)).toBeDefined();
  });
});

describe("bestFloor", () => {
  it("is 0 before any run", () => {
    expect(bestFloor()).toBe(0);
  });
});
