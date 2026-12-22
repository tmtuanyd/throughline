"use client";

import { useState } from "react";

export interface TrendPoint {
  label: string;
  value: number | null;
  shown: string;
}

const W = 360;
const H = 150;
const PAD = { top: 12, right: 10, bottom: 22, left: 8 };

/** One measure, one axis. Hover or use the arrow keys to read a day. */
export function TrendChart({ title, meaning, points }: { title: string; meaning: string; points: TrendPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = Math.max(...points.map((p) => p.value ?? 0)) * 1.1 || 1;
  const x = (index: number) => PAD.left + (index / Math.max(1, points.length - 1)) * (W - PAD.left - PAD.right);
  const y = (value: number) => H - PAD.bottom - (value / top) * (H - PAD.top - PAD.bottom);
  // A day without a value breaks the line instead of dropping it to zero.
  const path = points.map((p, i) => (p.value === null ? "" : `${i === 0 || points[i - 1]!.value === null ? "M" : "L"}${x(i)} ${y(p.value)}`)).join(" ");
  const last = points.length - 1;
  const shown = points[active ?? last]!;
  const step = (by: number) => setActive((now) => Math.min(last, Math.max(0, (now ?? last) + by)));

  return (
    <figure className="min-w-0">
      <figcaption>
        <span className="font-semibold">{title}</span>
        <span className="block text-sm text-ink-soft">{meaning}</span>
      </figcaption>
      <p className="mt-3 flex items-baseline gap-2" aria-live="polite">
        <span className="display text-4xl">{shown.shown}</span>
        <span className="text-sm text-ink-soft">{shown.label}</span>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full touch-pan-y" role="slider" tabIndex={0}
        aria-label={`${title} by day`} aria-valuemin={0} aria-valuemax={last} aria-valuenow={active ?? last} aria-valuetext={`${shown.label}: ${shown.shown}`}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") step(-1);
          else if (event.key === "ArrowRight") step(1);
          else return;
          event.preventDefault();
        }}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const at = ((event.clientX - box.left) / box.width) * W;
          setActive(Math.min(last, Math.max(0, Math.round(((at - PAD.left) / (W - PAD.left - PAD.right)) * last))));
        }}
        onPointerLeave={() => setActive(null)}>
        {[0, 0.5, 1].map((share) => <line key={share} x1={PAD.left} x2={W - PAD.right} y1={y(share * top)} y2={y(share * top)} stroke="var(--color-rule)" strokeWidth={share === 0 ? 1.5 : 0.75} />)}
        <path d={path} fill="none" stroke="var(--color-pencil)" strokeWidth="2" strokeLinejoin="round" />
        {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--color-ink-soft)" />}
        {shown.value !== null && <circle cx={x(active ?? last)} cy={y(shown.value)} r="4.5" fill="var(--color-pencil)" stroke="var(--color-table)" strokeWidth="2" />}
        <text x={PAD.left} y={H - 5} fontSize="12" fill="var(--color-ink-soft)">{points[0]!.label}</text>
        <text x={W - PAD.right} y={H - 5} fontSize="12" textAnchor="end" fill="var(--color-ink-soft)">{points[last]!.label}</text>
      </svg>
    </figure>
  );
}
