import { useEffect, useState } from "preact/hooks";
import {
  APK_URL,
  findUpdate,
  inAndroidApp,
  onAndroid,
  onApple,
  onHomeScreen,
  type Update,
} from "../online/app";
import "./AppNotice.css";

type Progress = {
  stage: "downloading" | "permission" | "ready" | "failed";
  percent: number;
};

/**
 * One line on the title screen. In the Android app: a new release, ready
 * to install. In a phone's browser: how to get the game as an app.
 */
export function AppNotice() {
  const [update, setUpdate] = useState<Update | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    if (!inAndroidApp()) return;
    const look = () => {
      if (!document.hidden) void findUpdate().then((u) => u && setUpdate(u));
    };
    const onProgress = (e: Event) =>
      setProgress((e as CustomEvent<Progress>).detail);
    look();
    document.addEventListener("visibilitychange", look);
    addEventListener("app-update", onProgress);
    return () => {
      document.removeEventListener("visibilitychange", look);
      removeEventListener("app-update", onProgress);
    };
  }, []);

  if (inAndroidApp()) {
    if (!update) return null;
    const busy = progress?.stage === "downloading";
    return (
      <div class="app-notice" role="status">
        <button
          type="button"
          class="btn btn--primary"
          disabled={busy}
          onClick={() => {
            setProgress({ stage: "downloading", percent: 0 });
            window.DungeonApp?.update(update.url);
          }}
        >
          {busy
            ? `Downloading ${progress.percent}%`
            : `Update to ${update.version}`}
        </button>
        {progress?.stage === "permission" && (
          <p>Allow installs from Dungeon Cascade, then come back.</p>
        )}
        {progress?.stage === "failed" && (
          <p>The download failed. Check your connection and try again.</p>
        )}
      </div>
    );
  }

  if (onHomeScreen()) return null;
  if (onAndroid())
    return (
      <p class="app-notice">
        <a href={APK_URL}>Get the Android app</a>
      </p>
    );
  if (onApple())
    return (
      <p class="app-notice">To install: tap Share, then Add to Home Screen</p>
    );
  return null;
}
