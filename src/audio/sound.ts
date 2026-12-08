/**
 * Every sound is synthesised with the Web Audio API — no audio files.
 *
 * The dungeon voice: a low stone thud under a bell (inharmonic partials,
 * like struck iron), all sent through a dark cave echo. Cascade waves
 * climb a harmonic-minor scale, one step per wave over three octaves,
 * so a long chain keeps rising.
 *
 * Browsers only allow audio after a tap, so the context starts lazily on
 * the first sound, which is always triggered by a player gesture.
 */
const MUTE_KEY = "arcana:muted";

/** A3 — low enough to feel like stone, high enough for small speakers. */
const ROOT = 220;
/** Harmonic minor, in semitones above the root: dark, a little exotic. */
const HARMONIC_MINOR = [0, 2, 3, 5, 7, 8, 11];
/** Three octaves of steps; waves past this hold the top note. */
const MAX_STEP = HARMONIC_MINOR.length * 3 - 1;

/** The bell's pitch for cascade wave `depth` (1 = the player's own match). */
export function pitchForDepth(depth: number): number {
  const step = Math.min(Math.max(0, depth - 1), MAX_STEP);
  const n = HARMONIC_MINOR.length;
  const semitones = HARMONIC_MINOR[step % n]! + 12 * Math.floor(step / n);
  return ROOT * 2 ** (semitones / 12);
}

let ctx: AudioContext | null = null;
/** Where every voice connects: dry to the speakers, plus the cave echo. */
let bus: AudioNode | null = null;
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

/** A feedback delay through a low-pass filter: each echo darker and softer. */
function caveEcho(ac: AudioContext): AudioNode {
  const input = ac.createGain();
  const delay = ac.createDelay(1);
  const dark = ac.createBiquadFilter();
  const feedback = ac.createGain();
  const wet = ac.createGain();
  delay.delayTime.value = 0.21;
  dark.type = "lowpass";
  dark.frequency.value = 1400;
  feedback.gain.value = 0.38;
  wet.gain.value = 0.5;
  input.connect(ac.destination);
  input.connect(delay);
  delay.connect(dark).connect(feedback).connect(delay);
  dark.connect(wet).connect(ac.destination);
  return input;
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
    bus = caveEcho(ctx);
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
  if (!ac || !bus) return;
  for (const { freq, dur, type = "sine", gain = 0.1, at = 0, to } of tones) {
    const t = ac.currentTime + at;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}

/** Struck iron: a fundamental plus two inharmonic partials that fade fast. */
const bell = (freq: number, gain = 0.1, at = 0): Tone[] => [
  { freq, dur: 0.9, gain, at },
  { freq: freq * 2.76, dur: 0.45, gain: gain * 0.4, at },
  { freq: freq * 5.4, dur: 0.2, gain: gain * 0.2, at },
];

/** A heavy stone landing. */
const thud = (gain = 0.25, at = 0): Tone => ({
  freq: 120,
  to: 42,
  dur: 0.2,
  gain,
  at,
});

export const sound = {
  /** A tile is picked up: a dry tap on stone. */
  select: () =>
    play({ freq: 520, to: 380, dur: 0.05, type: "triangle", gain: 0.06 }),
  /** The swap is refused: a low grinding scrape. */
  refuse: () =>
    play({ freq: 95, to: 60, dur: 0.24, type: "square", gain: 0.05 }),
  /**
   * One cascade wave clears. Each wave rings one step higher; from the
   * third wave on, a fifth joins in so long chains swell.
   */
  wave: (depth: number) => {
    const note = pitchForDepth(depth);
    play(
      thud(depth === 1 ? 0.25 : 0.15),
      ...bell(note),
      ...(depth >= 3 ? bell(note * 1.5, 0.04, 0.03) : []),
    );
  },
  /** A bomb blasts its row and column: a falling roar and a heavy hit. */
  bomb: () =>
    play(
      { freq: 700, to: 55, dur: 0.35, type: "sawtooth", gain: 0.05 },
      thud(0.35, 0.02),
    ),
  /** A fresh board is dealt: a slow minor arpeggio. */
  deal: () =>
    play(
      ...[1, 3, 5].flatMap((step, i) =>
        bell(pitchForDepth(step), 0.06, i * 0.12),
      ),
    ),
};
