import { useEffect, useState } from "preact/hooks";
import { depthFor } from "./art/depths";
import { Scene } from "./components/Scene";
import { online, returningFromSignIn, wayBackToApp } from "./online/online";
import { Account } from "./screens/Account";
import { Descent } from "./screens/Descent";
import { Fight } from "./screens/Fight";
import { Leaderboard } from "./screens/Leaderboard";
import { Practice } from "./screens/Practice";
import { Splash } from "./screens/Splash";
import { Upgrades } from "./screens/Upgrades";

/** Screens are addressed by a plain #hash so the back button works. */
const DESCENT = "#descent";
const FIGHT = "#fight";
const PRACTICE = "#practice";
const UPGRADES = "#upgrades";
const ACCOUNT = "#account";
const BOARDS = "#leaderboards";

export function App() {
  const [hash, setHash] = useState(() =>
    returningFromSignIn() ? ACCOUNT : location.hash,
  );

  useEffect(() => {
    const onChange = () => setHash(location.hash);
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);

  // Back from an email link or Google: the client swaps the ?code= for a
  // session as it loads; then tidy the address bar.
  const [toApp] = useState(wayBackToApp);
  useEffect(() => {
    if (!returningFromSignIn() || toApp) return;
    void online()
      .then((sb) => sb.auth.getSession())
      .finally(() => {
        history.replaceState(null, "", location.pathname + ACCOUNT);
        setHash(ACCOUNT);
      });
  }, []);

  const go = (to: string) => {
    location.hash = to;
    setHash(to);
  };

  // The quieter screens share the cellars, with the torches low.
  const room = <Scene depth={depthFor()} dark={0.6} />;

  if (toApp)
    return (
      <>
        {room}
        <main class="descent">
          <h1 class="descent__title">Almost there</h1>
          <p class="descent__hero">Go back to the app to finish signing in.</p>
          <div class="descent__actions">
            <a class="btn btn--primary" href={toApp}>
              Open Dungeon Cascade
            </a>
          </div>
        </main>
      </>
    );
  if (hash === DESCENT)
    return (
      <Descent
        onLeave={() => go("")}
        onUpgrades={() => go(UPGRADES)}
        onAccount={() => go(ACCOUNT)}
        onBoards={() => go(BOARDS)}
      />
    );
  if (hash === UPGRADES)
    return (
      <>
        {room}
        <Upgrades onDescend={() => go(DESCENT)} onBack={() => go("")} />
      </>
    );
  if (hash === ACCOUNT)
    return (
      <>
        {room}
        <Account onBoards={() => go(BOARDS)} onBack={() => go("")} />
      </>
    );
  if (hash === BOARDS)
    return (
      <>
        {room}
        <Leaderboard onAccount={() => go(ACCOUNT)} onBack={() => go("")} />
      </>
    );
  if (hash === FIGHT) return <Fight onLeave={() => go("")} />;
  if (hash === PRACTICE)
    return (
      <>
        {room}
        <Practice onLeave={() => go("")} />
      </>
    );
  return (
    <Splash
      onDescend={() => go(DESCENT)}
      onFight={() => go(FIGHT)}
      onPractice={() => go(PRACTICE)}
      onUpgrades={() => go(UPGRADES)}
      onBoards={() => go(BOARDS)}
    />
  );
}
