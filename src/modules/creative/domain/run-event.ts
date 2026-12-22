import { z } from "zod";

export const runEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("note"), text: z.string() }),
  z.object({ type: z.literal("web_search"), query: z.string() }),
  z.object({ type: z.literal("tool"), name: z.string(), label: z.string(), outcome: z.string(), refs: z.array(z.string()), failed: z.boolean() }),
]);
export type RunEventData = z.infer<typeof runEventSchema>;
