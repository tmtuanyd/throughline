import { z } from "zod";

export const claimSchema = z.object({
  text: z.string().min(1).max(280).describe("One plain sentence stating a single fact or reading of the facts."),
  evidence: z
    .array(z.string().regex(/^E\d+$/))
    .min(1)
    .describe('Refs of the evidence this sentence rests on, for example ["E3","E7"].'),
});
export type Claim = z.infer<typeof claimSchema>;

export type ClaimProblem =
  | { kind: "unknown_evidence"; claim: string; refs: string[] }
  | { kind: "unsupported_figures"; claim: string; figures: string[] };

interface Figure {
  written: string;
  value: number;
  decimals: number;
}

const AD_CODE = /\b[A-Z]{2}-\d+\b/g;
const FIGURE = /([$€£]?)(\d[\d,]*)(\.\d+)?(%|x\b)?/g;

function figuresIn(text: string): Figure[] {
  return [...text.replace(AD_CODE, "").matchAll(FIGURE)].flatMap(([written, currency, whole, fraction, unit]) => {
    const value = Number(`${whole!.replaceAll(",", "")}${fraction ?? ""}`);
    // Bare small integers are dates, counts of days or list sizes, and bare 20xx numbers are years.
    const isBareInteger = !currency && !unit && !fraction;
    if (isBareInteger && (value <= 31 || (value >= 2000 && value < 2100))) return [];
    return [{ written, value, decimals: fraction ? fraction.length - 1 : 0 }];
  });
}

/** 53% is supported by 53.2%, because it is the same number at the precision the claim uses. */
const supports = (source: Figure, figure: Figure) =>
  Number(source.value.toFixed(figure.decimals)) === figure.value;

/** Finds claims that cite evidence the agent never collected, or quote a figure their evidence does not contain. */
export function findClaimProblems(
  claims: readonly Claim[],
  evidenceText: ReadonlyMap<string, string>,
): ClaimProblem[] {
  return claims.flatMap((claim): ClaimProblem[] => {
    const unknown = claim.evidence.filter((ref) => !evidenceText.has(ref));
    if (unknown.length > 0) return [{ kind: "unknown_evidence", claim: claim.text, refs: unknown }];

    const sources = claim.evidence.flatMap((ref) => figuresIn(evidenceText.get(ref) ?? ""));
    const unsupported = figuresIn(claim.text).filter((figure) => !sources.some((source) => supports(source, figure)));
    return unsupported.length === 0
      ? []
      : [{ kind: "unsupported_figures", claim: claim.text, figures: unsupported.map((figure) => figure.written) }];
  });
}

export function describeProblem(problem: ClaimProblem): string {
  switch (problem.kind) {
    case "unknown_evidence":
      return `"${problem.claim}" cites ${problem.refs.join(", ")}, which you have not collected in this run.`;
    case "unsupported_figures":
      return `"${problem.claim}" states ${problem.figures.join(", ")}, which its cited evidence does not show. Cite the evidence that does, or restate the sentence.`;
    default:
      return problem satisfies never;
  }
}
