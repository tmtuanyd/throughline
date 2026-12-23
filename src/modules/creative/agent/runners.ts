import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { createSdkMcpServer, query, tool as sdkTool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import type { RunEventData } from "../domain/run-event";
import type { AgentTool, ToolOutput } from "./tool";

export interface RunnerInput {
  model: string;
  system: string;
  prompt: string;
  tools: AgentTool[];
  /** Runs a tool, records it, and never throws for problems the agent can fix. */
  execute: (tool: AgentTool, input: unknown) => Promise<{ output: ToolOutput; isError: boolean }>;
  record: (event: RunEventData) => Promise<void>;
  signal: AbortSignal;
}

/** Drives one agent run to completion, or throws with a message a person can act on. */
export type AgentRunner = (input: RunnerInput) => Promise<void>;

const MAX_TURNS = 60;
const MAX_SEARCHES = 12;

/** Claude API. Used by deployed apps. */
export const anthropicRunner: AgentRunner = async ({ model, system, prompt, tools, execute, record, signal }) => {
  const runner = new Anthropic().beta.messages.toolRunner(
    {
      model,
      max_tokens: 32_000,
      max_iterations: MAX_TURNS,
      system,
      cache_control: { type: "ephemeral" },
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      // If a safety classifier declines a turn, the API retries it on another model. That needs full history, not a thread.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thread: false,
      stream: true,
      messages: [{ role: "user", content: prompt }],
      tools: [
        ...tools.map((tool) =>
          betaZodTool({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.input,
            run: async (input) => {
              const { output, isError } = await execute(tool, input);
              if (isError) throw new Error(output.text);
              return [
                { type: "text" as const, text: output.text },
                ...output.images.map((image) => ({
                  type: "image" as const,
                  source: { type: "base64" as const, media_type: image.mimeType, data: image.base64 },
                })),
              ];
            },
          }),
        ),
        { type: "web_search_20260318", name: "web_search", max_uses: MAX_SEARCHES },
      ],
    },
    { signal },
  );

  let stopReason: string | null = null;
  for await (const stream of runner) {
    const message = await stream.finalMessage();
    stopReason = message.stop_reason;
    for (const block of message.content) {
      if (block.type === "text" && block.text.trim()) await record({ type: "note", text: block.text.trim() });
      if (block.type === "server_tool_use" && block.name === "web_search") {
        const { query: words } = z.object({ query: z.string() }).parse(block.input);
        await record({ type: "web_search", query: words });
      }
    }
  }
  if (stopReason !== "end_turn") throw new Error(`The model stopped before finishing (${stopReason ?? "no response"}).`);
};

const SERVER = "throughline";

/** The Claude Code login on this computer. For local use by its owner; a public deployment must use the API. */
export const claudeCodeRunner: AgentRunner = async ({ model, system, prompt, tools, execute, record, signal }) => {
  const abortController = new AbortController();
  signal.addEventListener("abort", () => abortController.abort(), { once: true });

  const server = createSdkMcpServer({
    name: SERVER,
    alwaysLoad: true,
    tools: tools.map((tool) =>
      sdkTool(
        tool.name,
        tool.description,
        tool.input.shape,
        async (input) => {
          const { output, isError } = await execute(tool, input);
          return {
            isError,
            content: [
              { type: "text" as const, text: output.text },
              ...output.images.map((image) => ({ type: "image" as const, data: image.base64, mimeType: image.mimeType })),
            ],
          };
        },
        { annotations: { readOnlyHint: tool.isReadOnly } },
      ),
    ),
  });

  const messages = query({
    prompt,
    options: {
      model,
      systemPrompt: system,
      effort: "medium",
      tools: ["WebSearch"],
      allowedTools: ["WebSearch", `mcp__${SERVER}__*`],
      mcpServers: { [SERVER]: server },
      strictMcpConfig: true,
      settingSources: [],
      persistSession: false,
      maxTurns: MAX_TURNS,
      abortController,
    },
  });

  for await (const message of messages) {
    // An assistant message with an error is a notice about the account, not something the strategist said.
    if (message.type === "assistant" && !message.error) {
      for (const block of message.message.content) {
        if (block.type === "text" && block.text.trim()) await record({ type: "note", text: block.text.trim() });
        if (block.type === "tool_use" && block.name === "WebSearch") {
          const { query: words } = z.object({ query: z.string() }).parse(block.input);
          await record({ type: "web_search", query: words });
        }
      }
    }
    if (message.type === "result" && message.subtype !== "success") {
      throw new Error(`The agent stopped before finishing (${message.subtype}).`);
    }
  }
};
