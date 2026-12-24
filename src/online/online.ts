import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClassId } from "../game/fight";
import type { RunState } from "../game/run";
import { inAndroidApp, onAndroid } from "./app";

/**
 * Accounts and leaderboards, on Supabase. Playing never needs an
 * account: logging in only lets a player post their runs.
 *
 * The client is loaded on first use, so the game itself stays small.
 * The publishable key is meant to ship in the browser; what players may
 * read and write is enforced by row-level security in the database.
 */
export const SUPABASE_URL = "https://saykcnjzreqsygrearml.supabase.co";
export const SUPABASE_KEY = "sb_publishable_6nuyQlch3AqzbsljkGopIA_a4BM6aZN";

let client: Promise<SupabaseClient> | null = null;

export function online(): Promise<SupabaseClient> {
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(SUPABASE_URL, SUPABASE_KEY, {
      // PKCE puts the sign-in code in ?code=, which leaves the game's
      // #hash routes alone (the implicit flow would use the hash).
      auth: { flowType: "pkce", detectSessionInUrl: true },
    }),
  );
  return client;
}

/** A finished run, as posted to the boards. */
export type PostedRun = {
  cls: ClassId;
  floor: number;
  won: boolean;
  moves: number;
  level: number;
  seed: number;
  daily?: string;
};

export function toPosted(run: RunState): PostedRun | null {
  if (run.stage !== "lost" && run.stage !== "won") return null;
  if (!run.hero.cls) return null;
  return {
    cls: run.hero.cls,
    floor: run.floor,
    won: run.stage === "won",
    moves: run.moves ?? 0,
    level: run.level,
    seed: run.seed,
  };
}

/** A row on a leaderboard. */
export type BoardRow = {
  user_id: string;
  name: string;
  cls: ClassId;
  floor: number;
  won: boolean;
  moves: number;
  level: number;
};

export type Board = "overall" | ClassId | { daily: string };

export const BOARD_SIZE = 50;

/** The top of a board: deepest floor first, then fewest moves. */
export async function fetchBoard(board: Board): Promise<BoardRow[]> {
  const sb = await online();
  const cols = "user_id,name,cls,floor,won,moves,level";
  const query =
    board === "overall"
      ? sb.from("leaderboard_overall").select(cols)
      : typeof board === "string"
        ? sb.from("leaderboard").select(cols).eq("cls", board)
        : sb.from("leaderboard_daily").select(cols).eq("daily", board.daily);
  const { data, error } = await query
    .order("floor", { ascending: false })
    .order("moves", { ascending: true })
    .limit(BOARD_SIZE);
  if (error) throw error;
  return (data ?? []) as BoardRow[];
}

const PENDING = "dungeon:pending-post";

/**
 * A run finished while logged out, kept until the player logs in so it
 * can still be posted (the email link reloads the page).
 */
export function keepPending(run: PostedRun): void {
  try {
    localStorage.setItem(PENDING, JSON.stringify(run));
  } catch {
    // Storage off: the run just can't wait for a login.
  }
}

export function takePending(): PostedRun | null {
  try {
    const raw = localStorage.getItem(PENDING);
    localStorage.removeItem(PENDING);
    return raw ? (JSON.parse(raw) as PostedRun) : null;
  } catch {
    return null;
  }
}

export function peekPending(): PostedRun | null {
  try {
    const raw = localStorage.getItem(PENDING);
    return raw ? (JSON.parse(raw) as PostedRun) : null;
  } catch {
    return null;
  }
}

/** Post a finished run for the logged-in player. */
export async function postRun(run: PostedRun): Promise<void> {
  const sb = await online();
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("Not logged in");
  const { error } = await sb.from("runs").insert({
    user_id: data.user.id,
    cls: run.cls,
    floor: run.floor,
    won: run.won,
    moves: run.moves,
    level: run.level,
    seed: run.seed,
    daily: run.daily ?? null,
  });
  if (error) throw error;
}

/** Names: 3 to 20 letters, numbers, spaces, - or _ (as the database checks). */
export const NAME_RULE = /^[A-Za-z0-9 _-]{3,20}$/;

export type Me = { id: string; email: string | null; name: string | null };

/** The logged-in player, or null. */
export async function whoAmI(): Promise<Me | null> {
  const sb = await online();
  const { data } = await sb.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const { data: profile } = await sb
    .from("profiles")
    .select("name")
    .eq("id", user.id)
    .maybeSingle();
  return {
    id: user.id,
    email: user.email ?? null,
    name: (profile?.name as string | undefined) ?? null,
  };
}

/** Choose (or change) the name shown on the boards. */
export async function setName(id: string, name: string): Promise<void> {
  const sb = await online();
  const { error } = await sb.from("profiles").upsert({ id, name: name.trim() });
  if (error)
    throw new Error(
      error.code === "23505" ? "That name is taken." : "That name won't do.",
    );
}

/** Where the email link and Google bring the player back to. */
const home = () => location.origin + location.pathname;

export async function sendMagicLink(email: string): Promise<void> {
  const sb = await online();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: home() },
  });
  if (error) throw error;
}

export async function signInWithGoogle(): Promise<void> {
  const sb = await online();
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: home() },
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const sb = await online();
  await sb.auth.signOut();
}

/** Whether Google sign-in is switched on for the project. */
export async function googleEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_KEY },
    });
    const settings = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(settings.external?.google);
  } catch {
    return false;
  }
}

/** True if the page was opened from a sign-in link (?code=…). */
export const returningFromSignIn = (): boolean =>
  new URLSearchParams(location.search).has("code");

/**
 * A sign-in begun in the Android app ends in the browser, which can't
 * finish it: the other half of the key is in the app. This is the way back.
 */
export function wayBackToApp(): string | null {
  const code = new URLSearchParams(location.search).get("code");
  if (!code || inAndroidApp() || !onAndroid()) return null;
  const project = new URL(SUPABASE_URL).hostname.split(".")[0];
  if (localStorage.getItem(`sb-${project}-auth-token-code-verifier`))
    return null;
  return `dungeoncascade://auth?code=${encodeURIComponent(code)}`;
}
