import type { DecisionKind } from "@/generated/prisma/enums";
import { z } from "zod";
import { claimSchema } from "./claims";

const metaFeed = z.object({
  channel: z.literal("meta_feed"),
  primaryText: z.string().max(125).describe("Shown above the image. Meta cuts it off after about 125 characters."),
  headline: z.string().max(40),
  imageText: z.string().max(60).describe("Words set on the image itself."),
  visual: z.string().max(400).describe("What the image shows, specific enough to shoot."),
});

const metaStory = z.object({
  channel: z.literal("meta_story"),
  frames: z
    .array(z.object({ text: z.string().max(60), visual: z.string().max(220), seconds: z.number().min(1).max(6) }))
    .min(3)
    .max(5),
});

const googleSearch = z.object({
  channel: z.literal("google_search"),
  headlines: z.array(z.string().max(30)).min(5).max(15).describe("Google allows at most 30 characters each."),
  descriptions: z.array(z.string().max(90)).min(2).max(4).describe("Google allows at most 90 characters each."),
});

export const variantSchema = z.discriminatedUnion("channel", [metaFeed, metaStory, googleSearch]);
export type Variant = z.infer<typeof variantSchema>;

export const dossierSchema = z.object({
  title: z.string().max(60).describe("A working name for the idea, not a slogan."),
  thesis: z
    .string()
    .max(260)
    .describe("Why this creative should work, as an argument that could turn out to be wrong. Not a description of the ad."),
  replacesAd: z.string().nullable().describe("Code of the ad this takes over from, or null for a new line of attack."),
  productUrl: z.string().url().describe("Store page of the product, exactly as find_products returned it."),
  audience: z.object({
    who: z.string().max(160),
    moment: z.string().max(200).describe("The situation they are in when this ad reaches them."),
    tension: z.string().max(200).describe("What they want and what stands in the way."),
  }),
  proof: z.array(claimSchema).min(3).max(6).describe("The facts the thesis rests on. Together they should make the thesis hard to dismiss."),
  story: z.object({
    hook: z.string().max(200),
    turn: z.string().max(200),
    payoff: z.string().max(200),
  }),
  territory: z.object({
    name: z.string().max(50),
    direction: z.string().max(400).describe("Light, framing, colour, setting and pace. Concrete enough that two photographers would shoot similar pictures."),
    references: z
      .array(z.object({ evidence: z.string().regex(/^E\d+$/), take: z.string().max(180).describe("What to borrow from this picture, and what to leave.") }))
      .min(2)
      .max(4)
      .describe("The picture closest to the finished frame goes first: it stands in for the shoot in the layouts people review."),
    avoid: z.string().max(240),
  }),
  variants: z.array(variantSchema).min(2).max(3).describe("One per channel. Each must be written for how people use that channel, not resized."),
  test: z.object({
    hypothesis: z.string().max(240),
    metric: z.string().max(80),
    decision: z.string().max(240).describe("What result would prove the thesis wrong, and what to do then."),
  }),
  risks: z.array(z.string().max(200)).min(1).max(4),
});
export type DossierContent = z.infer<typeof dossierSchema>;

export const CHANNEL_LABEL: Record<Variant["channel"], string> = {
  meta_feed: "Meta feed",
  meta_story: "Instagram story",
  google_search: "Google search",
};

export const DECISION_LABEL = { approve: "Approved", request_changes: "Sent back for changes", reject: "Turned down" } as const satisfies Record<DecisionKind, string>;
