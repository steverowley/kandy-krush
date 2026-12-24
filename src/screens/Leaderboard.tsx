import { useEffect, useState } from "preact/hooks";
import { Divider } from "../components/Ornaments";
import { CLASSES, CLASS_IDS, type ClassId } from "../game/fight";
import { TileIcon } from "../game/view/TileIcon";
import { fetchBoard, whoAmI, type BoardRow } from "../online/online";
import "./Descent.css";
import "./Online.css";

type Tab = "overall" | ClassId | "daily";

const TABS: { id: Tab; label: string }[] = [
  { id: "overall", label: "Overall" },
  ...CLASS_IDS.map((id) => ({ id, label: CLASSES[id].name })),
  { id: "daily", label: "Daily" },
];

type Props = {
  onAccount: () => void;
  onBack: () => void;
};

/** The leaderboards: deepest floor first, then fewest moves. */
export function Leaderboard({ onAccount, onBack }: Props) {
  const [tab, setTab] = useState<Tab>("overall");
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [me, setMe] = useState<string | null>(null);

  useEffect(() => {
    whoAmI()
      .then((m) => setMe(m?.id ?? null))
      .catch(() => setMe(null));
  }, []);

  useEffect(() => {
    if (tab === "daily") return;
    let live = true;
    setRows(null);
    setFailed(false);
    fetchBoard(tab)
      .then((r) => live && setRows(r))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [tab]);

  return (
    <main class="descent ranks-screen">
      <p class="descent__eyebrow">The Descent</p>
      <h1 class="descent__title">Leaderboards</h1>
      <Divider />
      <div class="tabs" role="tablist" aria-label="Leaderboard">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            class={`tab${tab === t.id ? " is-active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "daily" ? (
        <p class="descent__hero">
          The Daily Dungeon is coming next: one dungeon a day, the same for
          everyone, one attempt each.
        </p>
      ) : failed ? (
        <p class="descent__hero" role="alert">
          Couldn't load the board. Check your connection.
        </p>
      ) : rows === null ? (
        <p class="descent__hero">Loading…</p>
      ) : rows.length === 0 ? (
        <p class="descent__hero">No runs posted yet. Yours could be first.</p>
      ) : (
        <div class="ranks-wrap">
          <p class="ranks__head" aria-hidden="true">
            <span>Hero</span>
            <span>Deepest</span>
          </p>
          <ol
            class="ranks"
            aria-label={`${TABS.find((t) => t.id === tab)!.label} leaderboard`}
          >
            {rows.map((r, i) => (
              <li
                key={r.user_id + r.cls}
                class={[
                  "rank-row",
                  i < 3 && `rank-row--top rank-row--${i + 1}`,
                  r.user_id === me && "is-me",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <span class="rank-row__place">{i + 1}</span>
                <TileIcon suit={CLASSES[r.cls]?.suit ?? "sword"} />
                <span class="rank-row__name">
                  {r.name}
                  {r.user_id === me && <span class="rank-row__you">You</span>}
                  <span class="rank-row__cls">
                    {CLASSES[r.cls]?.name} · Lv {r.level}
                  </span>
                </span>
                <span class={`rank-row__depth${r.won ? " is-cleared" : ""}`}>
                  {r.won ? "Cleared" : `Floor ${r.floor}`}
                  <span class="rank-row__moves">{r.moves} moves</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div class="descent__actions">
        <button type="button" class="btn btn--primary" onClick={onAccount}>
          {me ? "Account" : "Sign in"}
        </button>
        <button type="button" class="btn" onClick={onBack}>
          Back
        </button>
      </div>
    </main>
  );
}
