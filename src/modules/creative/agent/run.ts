import { db } from "@/lib/db";
import type { Run, Workspace } from "@/generated/prisma/client";
import { dossierSchema } from "../domain/dossier";
import type { RunEventData } from "../domain/run-event";
import { sourcesFor } from "../sources";
import { workspaceStore } from "../store";
import { agentConfig } from "./config";
import { EvidenceLog } from "./evidence-log";
import { revisionRequest, systemPrompt } from "./prompt";
import type { RunnerInput } from "./runners";
import { ToolProblem } from "./tool";
import { buildToolkit } from "./toolkit";

const TIME_LIMIT_MS = 20 * 60_000;

export type StartResult = { status: "started"; run: Run } | { status: "busy"; runId: string } | { status: "off" };

interface NewRun {
  instruction: string;
  revisesDossierId: string | null;
}

/** Creates the run row. The caller then hands it to `executeRun` in the background. */
export async function startRun(workspace: Workspace, { instruction, revisesDossierId }: NewRun): Promise<StartResult> {
  const config = agentConfig();
  if (config.status === "off") return { status: "off" };

  return db.$transaction(async (tx) => {
    // Locking the workspace row makes two simultaneous clicks take turns, so only one run starts.
    await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id = ${workspace.id} FOR UPDATE`;
    // A run that outlived its time limit lost its process; it must not block new ones.
    await tx.run.updateMany({
      where: { workspaceId: workspace.id, status: "running", startedAt: { lt: new Date(Date.now() - TIME_LIMIT_MS - 60_000) } },
      data: { status: "failed", endedAt: new Date(), error: "The server restarted while this was running." },
    });
    const active = await tx.run.findFirst({ where: { workspaceId: workspace.id, status: "running" } });
    if (active) return { status: "busy", runId: active.id } as const;

    const run = await tx.run.create({ data: { workspaceId: workspace.id, instruction, revisesDossierId, model: config.model } });
    return { status: "started", run } as const;
  });
}

export async function executeRun(workspace: Workspace, run: Run): Promise<void> {
  try {
    const config = agentConfig();
    if (config.status === "off") throw new Error("The agent is switched off on this server.");
    await config.run(await prepare(workspace, run, config.model));
    await db.run.update({ where: { id: run.id }, data: { status: "finished", endedAt: new Date() } });
  } catch (error) {
    console.error(`Run ${run.id} was cut short`, error);
    await endCutShort(run, error);
  }
}

/** A run that had already submitted its dossier did its job, and the log says what is missing. Any other run failed. */
export async function endCutShort(run: Run, error: unknown): Promise<void> {
  const submitted = await db.dossierVersion.findFirst({ where: { runId: run.id } });
  if (!submitted) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await db.run.update({ where: { id: run.id }, data: { status: "failed", endedAt: new Date(), error: message } });
    return;
  }
  const last = await db.runEvent.findFirst({ where: { runId: run.id }, orderBy: { seq: "desc" } });
  const note = { type: "note", text: "The connection ended here, before a closing summary. Everything above was saved." } satisfies RunEventData;
  await db.$transaction([
    db.runEvent.create({ data: { runId: run.id, seq: (last?.seq ?? 0) + 1, data: note } }),
    db.run.update({ where: { id: run.id }, data: { status: "finished", endedAt: new Date() } }),
  ]);
}

async function prepare(workspace: Workspace, run: Run, model: string): Promise<RunnerInput> {
  const store = workspaceStore(workspace.id);
  const prompt = run.revisesDossierId === null ? run.instruction : await prepareRevision(workspace.id, run.id, run.revisesDossierId, run.instruction);
  const evidence = await EvidenceLog.open(workspace.id, run.id);
  const tools = buildToolkit({ runId: run.id, workspace, sources: sourcesFor(workspace.id), evidence, store, revisesDossierId: run.revisesDossierId });

  let seq = 0;
  let queue: Promise<void> = Promise.resolve();
  const record = (event: RunEventData) => {
    const position = ++seq;
    queue = queue.then(() => store.appendRunEvent(run.id, position, event));
    return queue;
  };

  return {
    model,
    system: systemPrompt(workspace),
    prompt,
    tools,
    record,
    signal: AbortSignal.timeout(TIME_LIMIT_MS),
    execute: async (tool, rawInput) => {
      const parsed = tool.input.safeParse(rawInput);
      if (!parsed.success) {
        const text = `The input did not fit: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`;
        await record({ type: "tool", name: tool.name, label: tool.name.replaceAll("_", " "), outcome: "Input needs fixing", refs: [], failed: true });
        return { isError: true, output: { text, images: [], outcome: text, refs: [] } };
      }
      const label = tool.label(parsed.data);
      try {
        const output = await tool.run(parsed.data);
        await record({ type: "tool", name: tool.name, label, outcome: output.outcome, refs: output.refs, failed: false });
        return { isError: false, output };
      } catch (error) {
        if (!(error instanceof ToolProblem)) console.error(`${tool.name} failed`, error);
        const text = error instanceof Error ? error.message : "The tool failed.";
        await record({ type: "tool", name: tool.name, label, outcome: text, refs: [], failed: true });
        return { isError: true, output: { text, images: [], outcome: text, refs: [] } };
      }
    },
  };
}

/** Carries the earlier evidence into the new run under the same refs, so kept claims stay checkable. */
async function prepareRevision(workspaceId: string, runId: string, dossierId: string, note: string): Promise<string> {
  const latest = await db.dossierVersion.findFirstOrThrow({
    where: { dossier: { id: dossierId, workspaceId } },
    orderBy: { number: "desc" },
  });
  const earlier = await db.evidence.findMany({ where: { workspaceId, runId: latest.runId } });
  await db.evidence.createMany({ data: earlier.map((row) => ({ ...row, runId, data: row.data ?? undefined })) });
  const dossier = dossierSchema.parse(latest.content);
  return revisionRequest(dossier.title, JSON.stringify(dossier, null, 2), note);
}
