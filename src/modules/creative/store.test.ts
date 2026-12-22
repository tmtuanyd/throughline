import { afterAll, beforeAll, expect, test } from "vitest";
import { db } from "@/lib/db";
import type { DossierContent } from "./domain/dossier";
import { EvidenceLog } from "./agent/evidence-log";
import { workspaceStore } from "./store";

// Runs against the real local database, because the rules under test live in its constraints and queries.
const slugs = ["test-tenant-a", "test-tenant-b"] as const;
const content: DossierContent = {
  title: "An idea", thesis: "Because.", replacesAd: null, productUrl: "https://example.com/p",
  audience: { who: "a", moment: "b", tension: "c" },
  proof: [1, 2, 3].map((n) => ({ text: `Fact ${n}`, evidence: ["E1"] })),
  story: { hook: "h", turn: "t", payoff: "p" },
  territory: { name: "n", direction: "d", references: [{ evidence: "E1", take: "x" }, { evidence: "E1", take: "y" }], avoid: "z" },
  variants: [
    { channel: "meta_feed", primaryText: "p", headline: "h", imageText: "i", visual: "v" },
    { channel: "google_search", headlines: ["a", "b", "c", "d", "e"], descriptions: ["a", "b"] },
  ],
  test: { hypothesis: "h", metric: "m", decision: "d" }, risks: ["r"],
};

const removeTenants = () => db.workspace.deleteMany({ where: { slug: { in: [...slugs] } } });
let a: { id: string; runId: string };
let b: { id: string; runId: string };

beforeAll(async () => {
  await removeTenants();
  const create = async (slug: string) => {
    const workspace = await db.workspace.create({
      data: { slug, name: slug, storeUrl: "", positioning: "", asOf: new Date(), importedAt: new Date(), runs: { create: { instruction: "", model: "" } } },
      include: { runs: true },
    });
    return { id: workspace.id, runId: workspace.runs[0]!.id };
  };
  a = await create(slugs[0]);
  b = await create(slugs[1]);
});
afterAll(async () => {
  await removeTenants();
  await db.$disconnect();
});

test("one tenant cannot read or decide on another tenant's dossier", async () => {
  const { number } = await workspaceStore(a.id).saveDossier(a.runId, content, null);
  expect(await workspaceStore(b.id).findDossier(number)).toBeNull();
  expect(await workspaceStore(b.id).findRun(a.runId)).toBeNull();
  expect(await workspaceStore(b.id).decide(number, 1, "approve", "")).toEqual({ status: "missing" });
  expect((await workspaceStore(a.id).findDossier(number))?.status).toBe("awaiting_review");
});

test("a decision counts once, and only on the version the person read", async () => {
  const store = workspaceStore(a.id);
  const { number } = await store.saveDossier(a.runId, content, null);
  expect(await store.decide(number, 2, "approve", "")).toEqual({ status: "out_of_date" });
  const both = await Promise.all([store.decide(number, 1, "approve", ""), store.decide(number, 1, "reject", "")]);
  expect(both.map((result) => result.status).sort()).toEqual(["out_of_date", "recorded"]);
});

test("evidence read in parallel gets distinct refs, and the same thing read twice keeps its ref", async () => {
  const log = await EvidenceLog.open(b.id, b.runId);
  const add = (sourceKey: string) => log.add({ kind: "web", sourceKey, title: sourceKey, detail: "", url: null, imageUrl: null, data: null });
  expect(await Promise.all(["x", "y", "x", "z"].map(add))).toEqual(["E1", "E2", "E1", "E3"]);
});
