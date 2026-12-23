const HEIGHT = 48;

/** Click-through rate since launch, smoothed over 7 days. `ratio` is the shape of the frame above it, so every line in a strip has the same height. Decorative: the figure beside it carries the value. */
export function Pulse({ values, ratio }: { values: number[]; ratio: number }) {
  const width = 300 * ratio;
  if (values.length < 2) return <div style={{ aspectRatio: `${width}/${HEIGHT}` }} />;
  const smooth = values.map((_, index) => {
    const slice = values.slice(Math.max(0, index - 6), index + 1);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
  const top = Math.max(...smooth) * 1.08;
  const points = smooth.map((value, index) => [(index / (smooth.length - 1)) * (width - 10) + 5, HEIGHT - (value / top) * (HEIGHT - 6) - 2] as const);
  const [endX, endY] = points[points.length - 1]!;
  return (
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} className="w-full" aria-hidden>
      <line x1="0" x2={width} y1={HEIGHT - 1} y2={HEIGHT - 1} stroke="var(--color-film-soft)" />
      <polyline points={points.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--color-on-film)" strokeWidth="2" strokeLinejoin="round" />
      <circle cx={endX} cy={endY} r="4" fill="var(--color-on-film)" stroke="var(--color-film)" strokeWidth="2" />
    </svg>
  );
}
