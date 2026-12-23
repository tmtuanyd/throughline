"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Claim } from "@/modules/creative/domain/claims";
import { type EvidenceView, Exhibit, ExhibitStub } from "./exhibit";

interface Line {
  key: string;
  claim: number;
  d: string;
}

/** Claims on the left, what they rest on at the right, and a pencil line between the two. */
export function CaseBoard({ claims, evidence }: { claims: Claim[]; evidence: EvidenceView[] }) {
  const board = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [lines, setLines] = useState<Line[]>([]);
  const cited = [...new Set(claims.flatMap((claim) => claim.evidence))].flatMap((ref) => evidence.find((item) => item.ref === ref) ?? []);
  const isCited = (ref: string) => claims[active]!.evidence.includes(ref);

  const measure = useCallback(() => {
    const root = board.current;
    if (!root) return;
    const origin = root.getBoundingClientRect();
    const next = claims.flatMap((claim, index) => {
      const from = root.querySelector(`[data-claim="${index}"]`)?.getBoundingClientRect();
      return claim.evidence.flatMap((ref) => {
        const to = root.querySelector(`[data-exhibit="${ref}"]`)?.getBoundingClientRect();
        if (!from || !to || to.left < from.right) return [];
        const [x1, y1] = [from.right - origin.left, from.top + from.height / 2 - origin.top];
        const [x2, y2] = [to.left - origin.left, to.top + Math.min(30, to.height / 2) - origin.top];
        const bend = (x2 - x1) * 0.55;
        return [{ key: `${index}-${ref}`, claim: index, d: `M${x1} ${y1} C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}` }];
      });
    });
    setLines(next);
  }, [claims]);

  useLayoutEffect(measure, [measure, active]);
  useEffect(() => {
    if (!board.current) return;
    const observer = new ResizeObserver(measure);
    observer.observe(board.current);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <div ref={board} className="relative grid gap-x-24 gap-y-10 lg:grid-cols-2">
      <svg className="pointer-events-none absolute inset-0 hidden size-full overflow-visible lg:block" aria-hidden fill="none">
        {lines.filter((line) => line.claim !== active).map((line) => <path key={line.key} d={line.d} stroke="#a3b1b7" strokeWidth="1.5" />)}
        {lines.filter((line) => line.claim === active).map((line) => <path key={`${line.key}-on`} d={line.d} pathLength={1} className="drawn" stroke="var(--color-pencil)" strokeWidth="4" strokeLinecap="round" />)}
      </svg>
      <ol className="space-y-3 self-start lg:sticky lg:top-8">
        {claims.map((claim, index) => (
          <li key={claim.text}>
            <button type="button" data-claim={index} aria-pressed={active === index} onClick={() => setActive(index)} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)}
              className="w-full cursor-pointer rounded-lg p-4 text-left text-xl leading-snug aria-pressed:bg-pencil aria-pressed:text-white sm:p-5">
              {claim.text}
            </button>
            <div className="mt-3 space-y-4 lg:hidden" hidden={active !== index}>
              {evidence.filter((item) => claim.evidence.includes(item.ref)).map((item) => <Exhibit key={item.ref} evidence={item} claim={claim.text} />)}
            </div>
          </li>
        ))}
      </ol>
      <ul className="hidden space-y-2 lg:block" aria-label="Evidence">
        {cited.map((item) => (
          <li key={item.ref} data-exhibit={item.ref} className={`relative rounded-lg px-4 ${isCited(item.ref) ? "bg-sheet py-4 outline-3 outline-pencil" : "border border-rule py-2.5"}`}>
            {isCited(item.ref) ? <Exhibit evidence={item} claim={claims[active]!.text} /> : <ExhibitStub evidence={item} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
