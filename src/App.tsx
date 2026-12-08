import { useEffect, useState } from "preact/hooks";
import { Practice } from "./screens/Practice";
import { Splash } from "./screens/Splash";

/** Screens are addressed by a plain #hash so the back button works. */
const PRACTICE = "#practice";

export function App() {
  const [hash, setHash] = useState(() => location.hash);

  useEffect(() => {
    const onChange = () => setHash(location.hash);
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);

  if (hash === PRACTICE) return <Practice />;
  return (
    <Splash
      onBegin={() => {
        location.hash = PRACTICE;
        setHash(PRACTICE);
      }}
    />
  );
}
