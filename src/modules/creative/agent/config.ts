import { z } from "zod";
import { type AgentRunner, anthropicRunner, claudeCodeRunner } from "./runners";

const envSchema = z.object({
  AGENT_RUNNER: z.enum(["claude-code", "anthropic", "off"]).default("off"),
  AGENT_MODEL: z.string().min(1).default("claude-opus-5-6"),
});

export type AgentConfig = { status: "off" } | { status: "ready"; model: string; run: AgentRunner };

export function agentConfig(): AgentConfig {
  const env = envSchema.parse(process.env);
  switch (env.AGENT_RUNNER) {
    case "off":
      return { status: "off" };
    case "anthropic":
      return { status: "ready", model: env.AGENT_MODEL, run: anthropicRunner };
    case "claude-code":
      return { status: "ready", model: env.AGENT_MODEL, run: claudeCodeRunner };
    default:
      return env.AGENT_RUNNER satisfies never;
  }
}
