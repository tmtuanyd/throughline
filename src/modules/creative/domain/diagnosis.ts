import { z } from "zod";
import { claimSchema } from "./claims";

export const VERDICTS = ["healthy", "wearing_out", "worn_out", "other_cause", "too_early"] as const;
export type Verdict = (typeof VERDICTS)[number];

export const diagnosisSchema = z.object({
  ad: z.string().describe('Ad code, for example "AB-01".'),
  verdict: z.enum(VERDICTS).describe(
    "wearing_out and worn_out mean the audience is tired of the creative itself. Use other_cause when results fell for a reason a new creative would not fix, such as stock, price or season.",
  ),
  confidence: z.enum(["low", "medium", "high"]),
  headline: z.string().max(110).describe("The finding in one plain sentence, for someone who will read nothing else."),
  reasoning: z.array(claimSchema).min(1).max(5),
  ruledOut: z.string().max(280).describe("The most plausible other explanation, and why the evidence argues against it."),
  nextStep: z.string().max(200),
});
export type DiagnosisContent = z.infer<typeof diagnosisSchema>;

export const VERDICT_LABEL: Record<Verdict, string> = {
  healthy: "Healthy",
  wearing_out: "Wearing out",
  worn_out: "Worn out",
  other_cause: "Not the creative",
  too_early: "Too early to say",
};
