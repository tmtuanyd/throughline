import "dotenv/config";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { db } from "@/lib/db";
import { endCutShort, startRun } from "./run";

const slug = `test-${randomUUID()}`;
const newRun = { instruction: "Which ads are tired?", revisesDossierId: null };
const load = () => db.workspace.findUniqueOrThrow({ where: { slug } });

beforeAll(async () => {
  vi.stubEnv("AGENT_RUNNER", "claude-code");
  await db.workspace.create({ data: { slug, name: "Test", storeUrl: "https://example.com", positioning: "", asOf: new Date(), importedAt: new Date() } });
});
afterAll(async () => {
  await db.workspace.delete({ where: { slug } });
  await db.$disconnect();
});

test("starts one run when several requests arrive together", async () => {
  const workspace = await load();
  // Open the connections first. Otherwise the first request finishes while the others are still connecting, and nothing races.
  await Promise.all(Array.from({ length: 5 }, () => db.$queryRaw`SELECT 1 FROM pg_sleep(0.05)`));
  for (let round = 0; round < 10; round++) {
    await db.run.deleteMany({ where: { workspaceId: workspace.id } });
    const results = await Promise.all(Array.from({ length: 5 }, () => startRun(workspace, newRun)));
    expect(results.map((result) => result.status).sort()).toEqual(["busy", "busy", "busy", "busy", "started"]);
  }
});

test("a run that lost its process does not block the brand for good", async () => {
  const workspace = await load();
  await db.run.updateMany({ where: { workspaceId: workspace.id }, data: { startedAt: new Date(Date.now() - 3 * 60 * 60_000) } });
  expect((await startRun(workspace, newRun)).status).toBe("started");
});

test("a run cut short fails, unless it had already submitted its dossier", async () => {
  const workspace = await load();
  const run = await db.run.findFirstOrThrow({ where: { workspaceId: workspace.id, status: "running" } });
  await endCutShort(run, new Error("Connection lost"));
  expect(await db.run.findUnique({ where: { id: run.id } })).toMatchObject({ status: "failed", error: "Connection lost" });

  await db.dossier.create({ data: { workspaceId: workspace.id, number: 1, versions: { create: { runId: run.id, number: 1, content: {} } } } });
  await db.run.update({ where: { id: run.id }, data: { status: "running", error: null } });
  await endCutShort(run, new Error("Connection lost"));
  expect(await db.run.findUnique({ where: { id: run.id }, include: { events: true } })).toMatchObject({ status: "finished", error: null, events: [{ seq: 1 }] });
});
