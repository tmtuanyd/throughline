import { type Verdict, VERDICT_LABEL } from "@/modules/creative/domain/diagnosis";

const STROKE: Record<Verdict, { path: string; colour: string }> = {
  worn_out: { path: "M14 12 C38 38 62 66 90 92 M88 10 C64 34 40 62 11 91", colour: "var(--color-mark-red)" },
  wearing_out: { path: "M72 11 C36 0 6 24 8 54 C10 86 44 99 70 88 C96 76 99 38 78 18 C68 9 52 7 40 11", colour: "var(--color-mark-yellow)" },
  other_cause: { path: "M30 34 C30 6 74 6 72 33 C71 50 50 50 50 68 M50 86 L50.5 88", colour: "#9db4ff" },
  healthy: { path: "M12 56 C22 66 30 76 38 88 C50 58 68 34 92 12", colour: "#5fd394" },
  too_early: { path: "M20 50 L21 51 M50 50 L51 51 M80 50 L81 51", colour: "var(--color-on-film-soft)" },
};

/** A grease-pencil mark, the way a photo editor marks a contact sheet. Always shown beside its label. */
export function PencilMark({ verdict, className, weight = 7 }: { verdict: Verdict; className: string; weight?: number }) {
  const { path, colour } = STROKE[verdict];
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden fill="none" stroke={colour} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

export function VerdictLabel({ verdict }: { verdict: Verdict }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold">
      <PencilMark verdict={verdict} className="size-4 shrink-0" weight={14} />
      {VERDICT_LABEL[verdict]}
    </span>
  );
}
