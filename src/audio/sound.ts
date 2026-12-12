/**
 * Every sound is synthesised with the Web Audio API — no audio files.
 *
 * The dungeon voice: each tile type has its own sound — steel for
 * swords, a clonk for shields, bubbles for potions, clinks for coins —
 * all sent through a dark cave echo. Cascade waves climb a harmonic-minor
 * scale, one step per wave over three octaves, so a long chain keeps
 * rising.
 *
 * Browsers only allow audio after a tap, so the context starts lazily on
 * the first sound, which is always triggered by a player gesture.
 */
import type { Suit } from "../game/engine";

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

/** A burst of white noise through a sweeping band-pass: a blade's swish. */
function swish(from: number, to: number, dur: number, gain: number, at = 0) {
  const ac = audio();
  if (!ac || !bus) return;
  const t = ac.currentTime + at;
  const buffer = ac.createBuffer(
    1,
    Math.ceil(ac.sampleRate * dur),
    ac.sampleRate,
  );
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  const band = ac.createBiquadFilter();
  const amp = ac.createGain();
  src.buffer = buffer;
  band.type = "bandpass";
  band.Q.value = 6;
  band.frequency.setValueAtTime(from, t);
  band.frequency.exponentialRampToValueAtTime(to, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(band).connect(amp).connect(bus);
  src.start(t);
}

/**
 * Each tile type's voice, at the wave's pitch `note`, so a chain of
 * swords still climbs like any other cascade.
 */
const VOICES: Record<Suit, (note: number, at: number) => void> = {
  /** Steel: a fast swish up into a bright metallic ring. */
  sword: (note, at) => {
    swish(1200, 6000, 0.16, 0.12, at);
    play(...bell(note * 2, 0.07, at + 0.06));
  },
  /** Wood and iron: a heavy clonk with a short, low ring. */
  shield: (note, at) =>
    play(
      thud(0.3, at),
      { freq: note / 2, dur: 0.3, type: "triangle", gain: 0.14, at },
      { freq: note * 1.42, dur: 0.12, type: "square", gain: 0.025, at },
    ),
  /** Liquid: three quick rising bubbles. */
  potion: (note, at) =>
    play(
      ...[0, 0.07, 0.14].map((d, i) => ({
        freq: note * (1.2 + i * 0.25),
        to: note * (1.9 + i * 0.3),
        dur: 0.09,
        gain: 0.1,
        at: at + d,
      })),
    ),
  /** Gold: two bright clinks, the second a fourth higher. */
  coin: (note, at) =>
    play(
      { freq: note * 4, dur: 0.12, type: "triangle", gain: 0.07, at },
      {
        freq: note * 4 * 1.335,
        dur: 0.4,
        type: "triangle",
        gain: 0.07,
        at: at + 0.08,
      },
      { freq: note * 4 * 1.335 * 2.76, dur: 0.15, gain: 0.015, at: at + 0.08 },
    ),
};

export const sound = {
  /** A tile is picked up: a dry tap on stone. */
  select: () =>
    play({ freq: 520, to: 380, dur: 0.05, type: "triangle", gain: 0.06 }),
  /** The swap is refused: a low grinding scrape. */
  refuse: () =>
    play({ freq: 95, to: 60, dur: 0.24, type: "square", gain: 0.05 }),
  /**
   * One cascade wave clears. Each matched tile type plays its own voice,
   * pitched one step higher per wave; from the third wave on, a bell a
   * fifth up joins in so long chains swell.
   */
  wave: (depth: number, suits: readonly Suit[] = []) => {
    const note = pitchForDepth(depth);
    const kinds = [...new Set(suits)];
    if (kinds.length === 0) play(thud(0.2), ...bell(note));
    kinds.forEach((suit, i) => VOICES[suit](note, i * 0.04));
    if (depth >= 3) play(...bell(note * 1.5, 0.04, 0.03));
  },
  /** A bomb blasts its row and column: a falling roar and a heavy hit. */
  bomb: () =>
    play(
      { freq: 700, to: 55, dur: 0.35, type: "sawtooth", gain: 0.05 },
      thud(0.35, 0.02),
    ),
  /** The monster strikes: a low snarl and a heavy hit. */
  monsterAttack: () => {
    play(
      { freq: 160, to: 70, dur: 0.35, type: "sawtooth", gain: 0.06 },
      { freq: 167, to: 74, dur: 0.35, type: "sawtooth", gain: 0.04 },
      thud(0.4, 0.12),
    );
    swish(900, 300, 0.25, 0.08, 0.1);
  },
  /** A skill fires: a rising rush, then its tile's voice up high. */
  skill: (suit: Suit) => {
    swish(300, 1600, 0.3, 0.07);
    VOICES[suit](pitchForDepth(10), 0.18);
  },
  /** Gold changes hands: two coin clinks, the second a little higher. */
  buy: () => {
    VOICES.coin(pitchForDepth(6), 0);
    VOICES.coin(pitchForDepth(8), 0.09);
  },
  /** A level is gained: bells climbing an octave and a half. */
  levelUp: () =>
    play(
      ...[1, 5, 8, 12].flatMap((step, i) =>
        bell(pitchForDepth(step), 0.06, i * 0.09),
      ),
    ),
  /** Armour soaks a hit: a dull iron clang. */
  block: () => play(...bell(pitchForDepth(2) / 2, 0.1), thud(0.2)),
  /** The monster falls: a rising minor arpeggio that resolves high. */
  victory: () =>
    play(
      ...[1, 3, 5, 8].flatMap((step, i) =>
        bell(pitchForDepth(step), 0.07, i * 0.13),
      ),
    ),
  /** The hero falls: a slow descent into the dark. */
  defeat: () =>
    play(
      ...[5, 4, 2, 1].flatMap((step, i) =>
        bell(pitchForDepth(step) / 2, 0.08, i * 0.28),
      ),
      thud(0.3, 1.1),
    ),
  /** A fresh board is dealt: a slow minor arpeggio. */
  deal: () =>
    play(
      ...[1, 3, 5].flatMap((step, i) =>
        bell(pitchForDepth(step), 0.06, i * 0.12),
      ),
    ),
};
