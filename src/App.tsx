import { useEffect, useState } from "preact/hooks";
import { FreeReading } from "./screens/FreeReading";
import { Splash } from "./screens/Splash";

/** Screens are addressed by a plain #hash so the back button works. */
const FREE_READING = "#free-reading";

export function App() {
  const [hash, setHash] = useState(() => location.hash);

  useEffect(() => {
    const onChange = () => setHash(location.hash);
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);

  if (hash === FREE_READING) return <FreeReading />;
  return (
    <Splash
      onBegin={() => {
        location.hash = FREE_READING;
        setHash(FREE_READING);
      }}
    />
  );
}
