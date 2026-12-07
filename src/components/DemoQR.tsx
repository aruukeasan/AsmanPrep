/**
 * A decorative QR-like placeholder (NOT a real, scannable code).
 * Deterministic pattern from a seed so it looks stable between renders.
 */
export default function DemoQR({ seed, label }: { seed: string; label: string }) {
  const size = 25;
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rand = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 100) / 100;
  };
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
  const cells: [number, number][] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (!inFinder(x, y) && rand() > 0.52) cells.push([x, y]);
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill="#0f172a" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="#0f172a" />
    </g>
  );
  return (
    <figure className="mx-auto w-48">
      <svg
        viewBox={`-1 -1 ${size + 2} ${size + 2}`}
        className="w-full rounded-xl bg-white"
        role="img"
        aria-label={label}
      >
        {cells.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#0f172a" />
        ))}
        {finder(0, 0)}
        {finder(size - 7, 0)}
        {finder(0, size - 7)}
        <rect x={9} y={10.5} width={7} height={4} rx={0.8} fill="#fff" />
        <text x={12.5} y={13.6} textAnchor="middle" fontSize={2.4} fontWeight={800} fill="#0f766e">
          DEMO
        </text>
      </svg>
    </figure>
  );
}
