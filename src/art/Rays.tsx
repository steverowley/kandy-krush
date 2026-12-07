/** Radiating rays, as drawn around haloed heads. */
export function Rays({
  r1,
  r2,
  n,
  color,
  cx = 24,
  cy = 24,
  width = 1.3,
}: {
  r1: number;
  r2: number;
  n: number;
  color: string;
  cx?: number;
  cy?: number;
  width?: number;
}) {
  const d = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return `M${(cx + c * r1).toFixed(1)} ${(cy + s * r1).toFixed(1)}L${(cx + c * r2).toFixed(1)} ${(cy + s * r2).toFixed(1)}`;
  }).join("");
  return (
    <path d={d} stroke={color} stroke-width={width} stroke-linecap="round" />
  );
}
