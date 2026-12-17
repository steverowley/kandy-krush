import { useEffect, useState } from "preact/hooks";
import { Divider } from "../components/Ornaments";
import { CLASSES } from "../game/fight";
import {
  NAME_RULE,
  googleEnabled,
  postRun,
  sendMagicLink,
  setName,
  signInWithGoogle,
  signOut,
  takePending,
  peekPending,
  whoAmI,
  type Me,
} from "../online/online";
import "./Descent.css";
import "./Online.css";

type Props = {
  onBoards: () => void;
  onBack: () => void;
};

type State =
  | { kind: "loading" }
  | { kind: "out"; google: boolean }
  | { kind: "sent"; email: string }
  | { kind: "in"; me: Me }
  | { kind: "error"; message: string };

/**
 * Sign in (Google or an email link), pick the name shown on the boards,
 * and post a run that finished while logged out.
 */
export function Account({ onBoards, onBack }: Props) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [email, setEmail] = useState("");
  const [name, setNameInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [posted, setPosted] = useState<string | null>(null);

  const refresh = async () => {
    try {
      const me = await whoAmI();
      if (me) {
        setState({ kind: "in", me });
        if (me.name) await postWaiting();
      } else {
        setState({ kind: "out", google: await googleEnabled() });
      }
    } catch {
      setState({
        kind: "error",
        message: "Couldn't reach the leaderboards. Check your connection.",
      });
    }
  };

  // A run that finished while logged out goes up once there's a name.
  const postWaiting = async () => {
    const run = takePending();
    if (!run) return;
    try {
      await postRun(run);
      setPosted(
        `Your ${CLASSES[run.cls].name}'s run ${
          run.won ? "that cleared the Descent" : `to floor ${run.floor}`
        } is on the boards.`,
      );
    } catch {
      setNote("Your last run couldn't be posted.");
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const send = async (e: Event) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      await sendMagicLink(email.trim());
      setState({ kind: "sent", email: email.trim() });
    } catch {
      setNote("That didn't send. Check the address and try again.");
    } finally {
      setBusy(false);
    }
  };

  const save = async (e: Event) => {
    e.preventDefault();
    if (state.kind !== "in") return;
    if (!NAME_RULE.test(name.trim())) {
      setNote("3 to 20 letters, numbers, spaces, - or _.");
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      await setName(state.me.id, name);
      await refresh();
    } catch (err) {
      setNote((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const waiting = peekPending();

  return (
    <main class="descent">
      <p class="descent__eyebrow">Leaderboards</p>
      <h1 class="descent__title">
        {state.kind === "in" && state.me.name ? state.me.name : "Sign in"}
      </h1>
      <Divider />

      {state.kind === "loading" && <p class="descent__hero">One moment…</p>}

      {state.kind === "error" && (
        <p class="descent__hero" role="alert">
          {state.message}
        </p>
      )}

      {state.kind === "out" && (
        <div class="account">
          <p class="descent__hero">
            {waiting
              ? `Sign in to post your run to floor ${waiting.floor}.`
              : "Sign in to post your runs. Playing never needs an account."}
          </p>
          {state.google && (
            <button
              type="button"
              class="btn btn--primary account__wide"
              onClick={() => void signInWithGoogle()}
            >
              Continue with Google
            </button>
          )}
          <form class="account__form" onSubmit={send}>
            <label class="account__label" for="email">
              {state.google ? "Or get a sign-in link by email" : "Email"}
            </label>
            <input
              id="email"
              class="account__input"
              type="email"
              autocomplete="email"
              required
              value={email}
              onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
            />
            <button
              type="submit"
              class={`btn account__wide${state.google ? "" : " btn--primary"}`}
              disabled={busy}
            >
              Email me a link
            </button>
          </form>
        </div>
      )}

      {state.kind === "sent" && (
        <p class="descent__hero account__sent" role="status">
          A sign-in link is on its way to <strong>{state.email}</strong>. Open
          it on this device and you'll come straight back here.
        </p>
      )}

      {state.kind === "in" && !state.me.name && (
        <form class="account__form" onSubmit={save}>
          <label class="account__label" for="name">
            Pick the name shown on the leaderboards
          </label>
          <input
            id="name"
            class="account__input"
            maxLength={20}
            autocomplete="nickname"
            required
            value={name}
            onInput={(e) => setNameInput((e.target as HTMLInputElement).value)}
          />
          <button
            type="submit"
            class="btn btn--primary account__wide"
            disabled={busy}
          >
            Save name
          </button>
        </form>
      )}

      {state.kind === "in" && state.me.name && (
        <p class="descent__hero">
          Signed in{state.me.email ? ` as ${state.me.email}` : ""}. Every run
          you finish is posted.
        </p>
      )}

      {posted && (
        <p class="descent__unlock" role="status">
          {posted}
        </p>
      )}
      {note && (
        <p class="account__note" role="alert">
          {note}
        </p>
      )}

      <div class="descent__actions">
        <button type="button" class="btn btn--primary" onClick={onBoards}>
          Leaderboards
        </button>
        {state.kind === "in" && (
          <button
            type="button"
            class="btn"
            onClick={async () => {
              await signOut();
              void refresh();
            }}
          >
            Sign out
          </button>
        )}
        <button type="button" class="btn" onClick={onBack}>
          Back
        </button>
      </div>
    </main>
  );
}
