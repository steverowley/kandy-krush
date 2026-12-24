/**
 * Dungeon Cascade as an installed app.
 *
 * On Android it is an APK (android/) with this build packed inside; the
 * native side offers `DungeonApp`. On an iPhone it is the website added to
 * the Home Screen, which a small service worker keeps playable offline.
 */
type Bridge = { version(): string; update(url: string): void };

declare global {
  interface Window {
    DungeonApp?: Bridge;
  }
}

const REPO = "steverowley/kandy-krush";
const APK = "dungeon-cascade.apk";

/** Always the newest release's app. */
export const APK_URL = `https://github.com/${REPO}/releases/latest/download/${APK}`;

export const inAndroidApp = (): boolean => window.DungeonApp !== undefined;

export const onAndroid = (): boolean => /android/i.test(navigator.userAgent);

/** iPads call themselves Macs, but Macs have no touch screen. */
export const onApple = (): boolean =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export const onHomeScreen = (): boolean =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as { standalone?: boolean }).standalone === true;

/** Is version a (1.10.0) later than b (1.9.2)? */
export function newer(a: string, b: string): boolean {
  const parts = (v: string) => v.replace(/^v/, "").split(".").map(Number);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < 3; i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

export type Update = { version: string; url: string };

type Release = {
  tag_name: string;
  assets: { name: string; browser_download_url: string }[];
};

/** The update a release offers to an app at `version`, if any. */
export function updateFrom(release: Release, version: string): Update | null {
  const apk = release.assets.find((a) => a.name === APK);
  if (!apk || !newer(release.tag_name, version)) return null;
  return {
    version: release.tag_name.replace(/^v/, ""),
    url: apk.browser_download_url,
  };
}

/** Ask GitHub for a newer release. Quietly none when offline. */
export async function findUpdate(): Promise<Update | null> {
  const app = window.DungeonApp;
  if (!app) return null;
  try {
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/releases/latest`,
    );
    if (!res.ok) return null;
    return updateFrom((await res.json()) as Release, app.version());
  } catch {
    return null;
  }
}

/** Keep the Home Screen version playable offline. */
export function keepOffline(): void {
  // The Android app carries its own files, and a visitor in a browser tab
  // shouldn't be made to download every monster.
  if (inAndroidApp() || !onHomeScreen() || !import.meta.env.PROD) return;
  void navigator.serviceWorker?.register("./sw.js").catch(() => {});
}
