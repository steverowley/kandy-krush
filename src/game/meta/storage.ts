import { emptyMeta, type Meta } from "./meta";

const KEY = "dungeon:meta";

/** Gems and upgrades saved on this device; empty if none or unreadable. */
export function loadMeta(): Meta {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyMeta();
    const data = JSON.parse(raw) as Partial<Meta>;
    return {
      gems: Number(data.gems) || 0,
      upgrades: data.upgrades ?? {},
      ...(data.damage ? { damage: Number(data.damage) || 0 } : {}),
    };
  } catch {
    return emptyMeta();
  }
}

export function saveMeta(meta: Meta): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(meta));
  } catch {
    // Storage can be off (private browsing); progress just isn't kept.
  }
}
