/**
 * Every sound is synthesised with the Web Audio API — no audio files.
 * Cascade notes climb a pentatonic scale, so any chain sounds consonant.
 * Browsers only allow audio after a tap, so the context starts lazily on
 * the first sound, which is always triggered by a player gesture.
 */
const MUTE_KEY = "arcana:muted";

/** C major pentatonic from C5. */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

let ctx: AudioContext | null = null;
let muted = readMuted();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {
    // Storage unavailable (private mode): the setting just won't persist.
  }
}

function audio(): AudioContext | null {
  if (muted) return null;
  if (!ctx) {
    const AC =
      globalThis.AudioContext ??
      (globalThis as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

type Tone = {
  freq: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  /** Seconds from now. */
  at?: number;
  /** Glide to this frequency over the note. */
  to?: number;
};

function play(...tones: Tone[]): void {
  const ac = audio();
  if (!ac) return;
  for (const {
    freq,
    dur,
    type = "triangle",
    gain = 0.12,
    at = 0,
    to,
  } of tones) {
    const t = ac.currentTime + at;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}

export const sound = {
  /** A tile is picked up. */
  select: () => play({ freq: 1046.5, dur: 0.06, gain: 0.06 }),
  /** The cards refuse a swap. */
  refuse: () =>
    play({ freq: 180, to: 110, dur: 0.18, type: "square", gain: 0.05 }),
  /** One cascade wave clears; deeper waves ring higher. */
  wave: (depth: number) => {
    const note = SCALE[Math.min(depth + 1, SCALE.length - 1)]!;
    play(
      { freq: note, dur: 0.28 },
      { freq: note * 2, dur: 0.18, type: "sine", gain: 0.04 },
    );
  },
  /** A spark blasts its row and column. */
  spark: () =>
    play({ freq: 1600, to: 240, dur: 0.22, type: "sawtooth", gain: 0.05 }),
  /** A fresh board is dealt. */
  deal: () =>
    play(
      ...[0, 2, 4].map((n, i) => ({
        freq: SCALE[n]!,
        dur: 0.16,
        at: i * 0.07,
        gain: 0.08,
      })),
    ),
};
