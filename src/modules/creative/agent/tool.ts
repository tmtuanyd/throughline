import type { z } from "zod";

export interface ToolImage {
  base64: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
}

export interface ToolOutput {
  /** What the model reads. */
  text: string;
  images: ToolImage[];
  /** What a person watching the run reads. */
  outcome: string;
  refs: string[];
}

export interface AgentTool<Shape extends z.ZodRawShape = z.ZodRawShape> {
  name: string;
  /** What a person watching the run sees while the tool works. */
  label: (input: z.infer<z.ZodObject<Shape>>) => string;
  description: string;
  input: z.ZodObject<Shape>;
  isReadOnly: boolean;
  run: (input: z.infer<z.ZodObject<Shape>>) => Promise<ToolOutput>;
}

/** Keeps each tool's input type while it is written, then lets tools with different inputs share a list. */
export const defineTool = <Shape extends z.ZodRawShape>(tool: AgentTool<Shape>) => tool as unknown as AgentTool;

/** A problem the agent can fix by itself. The message is sent back to it. */
export class ToolProblem extends Error {}
