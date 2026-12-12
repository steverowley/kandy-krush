import { useEffect, useState } from "preact/hooks";
import { Descent } from "./screens/Descent";
import { Fight } from "./screens/Fight";
import { Practice } from "./screens/Practice";
import { Splash } from "./screens/Splash";
import { Upgrades } from "./screens/Upgrades";

/** Screens are addressed by a plain #hash so the back button works. */
const DESCENT = "#descent";
const FIGHT = "#fight";
const PRACTICE = "#practice";
const UPGRADES = "#upgrades";

export function App() {
  const [hash, setHash] = useState(() => location.hash);

  useEffect(() => {
    const onChange = () => setHash(location.hash);
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);

  const go = (to: string) => {
    location.hash = to;
    setHash(to);
  };

  if (hash === DESCENT)
    return <Descent onLeave={() => go("")} onUpgrades={() => go(UPGRADES)} />;
  if (hash === UPGRADES)
    return <Upgrades onDescend={() => go(DESCENT)} onBack={() => go("")} />;
  if (hash === FIGHT) return <Fight onLeave={() => go("")} />;
  if (hash === PRACTICE) return <Practice />;
  return (
    <Splash
      onDescend={() => go(DESCENT)}
      onFight={() => go(FIGHT)}
      onPractice={() => go(PRACTICE)}
      onUpgrades={() => go(UPGRADES)}
    />
  );
}
