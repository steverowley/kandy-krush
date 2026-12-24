import { useEffect, useRef } from "preact/hooks";
import type { Board } from "../engine";

type Grain = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  colour: string;
};

const COLOUR = {
  sword: "#e2483d",
  shield: "#2fa6a6",
  potion: "#5fae4a",
  coin: "#e8892f",
  wild: "#8a5cd6",
} as const;

/** Light thrown by a cleared tile: additive, so chains bloom. */
type Light = {
  x: number;
  y: number;
  r: number;
  life: number;
  span: number;
  colour: string;
  /** A bomb's beam along its row and column. */
  beam?: boolean;
};

/** A soft round glow in one colour, drawn once and stamped many times. */
const stamps = new Map<string, HTMLCanvasElement>();
function stamp(colour: string): HTMLCanvasElement {
  const known = stamps.get(colour);
  if (known) return known;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "#fff6e0");
  fade.addColorStop(0.25, colour);
  fade.addColorStop(1, `${colour}00`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  stamps.set(colour, c);
  return c;
}

const PER_TILE = 9;
/** Overdrive can clear most of the board in one wave. */
const MAX_GRAINS = 320;

/**
 * Chalk dust: every cleared tile flares and smudges into a puff of its own
 * colour; a bomb throws light along its row and column.
 * One canvas over the board, drawing only while there is dust in the air.
 */
export function Dust({
  board,
  clearing,
}: {
  board: Board;
  clearing: Set<number>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grains = useRef<Grain[]>([]);
  const lights = useRef<Light[]>([]);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || clearing.size === 0) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const w = el.clientWidth;
    const h = el.clientHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (el.width !== Math.round(w * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    const cw = w / board.cols;
    const ch = h / board.rows;

    for (const i of clearing) {
      const tile = board.tiles[i];
      if (!tile) continue;
      const colour = COLOUR[tile.kind === "wild" ? "wild" : tile.suit];
      const cx = ((i % board.cols) + 0.5) * cw;
      const cy = (Math.floor(i / board.cols) + 0.5) * ch;
      const bomb = tile.kind === "bomb";
      const span = bomb ? 0.42 : 0.3;
      lights.current.push({
        x: cx,
        y: cy,
        r: cw * (bomb ? 2.6 : 1.25),
        life: span,
        span,
        colour: bomb ? "#e8892f" : colour,
        beam: bomb,
      });
      for (let n = 0; n < PER_TILE; n++) {
        if (grains.current.length >= MAX_GRAINS) break;
        const a = Math.random() * Math.PI * 2;
        const v = 30 + Math.random() * 110;
        grains.current.push({
          x: cx + Math.cos(a) * cw * 0.2,
          y: cy + Math.sin(a) * ch * 0.2,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 30,
          size: 1.5 + Math.random() * 3.5,
          life: 0.35 + Math.random() * 0.4,
          colour: n % 3 === 0 ? "#f0e6d2" : colour,
        });
      }
    }

    cancelAnimationFrame(frame.current);
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      lights.current = lights.current.filter((l) => (l.life -= dt) > 0);
      ctx.globalCompositeOperation = "lighter";
      for (const l of lights.current) {
        const t = l.life / l.span;
        const r = l.r * (1.25 - t * 0.45);
        const glow = stamp(l.colour);
        ctx.globalAlpha = t * 0.6;
        ctx.drawImage(glow, l.x - r, l.y - r, r * 2, r * 2);
        if (l.beam) {
          const thick = ch * 0.9 * t;
          ctx.drawImage(glow, l.x - w, l.y - thick / 2, w * 2, thick);
          ctx.drawImage(glow, l.x - thick / 2, l.y - h, thick, h * 2);
        }
      }
      ctx.globalCompositeOperation = "source-over";
      grains.current = grains.current.filter((g) => (g.life -= dt) > 0);
      for (const g of grains.current) {
        g.vy += 190 * dt;
        g.vx *= 0.97;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        ctx.globalAlpha = Math.min(1, g.life * 3);
        ctx.fillStyle = g.colour;
        ctx.fillRect(g.x, g.y, g.size, g.size);
      }
      if (grains.current.length + lights.current.length > 0)
        frame.current = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, w, h);
    };
    frame.current = requestAnimationFrame(draw);
  }, [clearing]);

  return <canvas ref={canvas} class="board-dust" aria-hidden="true" />;
}
