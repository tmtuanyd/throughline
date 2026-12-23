import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import type { Prisma } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";

type Unowned<Row> = Omit<Row, "workspaceId">;

/** Finished work for one brand, as real runs left it. A fresh copy of the app replays it without an AI account. */
interface Recording {
  runs: Unowned<Prisma.RunCreateManyInput>[];
  events: Prisma.RunEventCreateManyInput[];
  evidence: Unowned<Prisma.EvidenceCreateManyInput>[];
  /** Ads get new ids on every seed, so a diagnosis names its ad by code. */
  diagnoses: (Omit<Unowned<Prisma.DiagnosisCreateManyInput>, "adId"> & { ad: string })[];
  dossiers: Unowned<Prisma.DossierCreateManyInput>[];
  versions: Prisma.DossierVersionCreateManyInput[];
  decisions: Prisma.DecisionCreateManyInput[];
}

const fileFor = (slug: string) => `prisma/fixtures/${slug}-work.json`;

function disown<Row extends { workspaceId: string }>({ workspaceId, ...row }: Row) {
  return row;
}

export async function saveRecording(slug: string): Promise<string> {
  const { id: workspaceId } = await db.workspace.findUniqueOrThrow({ where: { slug } });
  const isFinished = { workspaceId, status: "finished" as const };
  const runs = await db.run.findMany({ where: isFinished, orderBy: { startedAt: "asc" } });
  const dossiers = await db.dossier.findMany({ where: { workspaceId }, orderBy: { number: "asc" } });
  const versions = await db.dossierVersion.findMany({ where: { dossier: { workspaceId } }, orderBy: [{ dossierId: "asc" }, { number: "asc" }] });
  const diagnoses = await db.diagnosis.findMany({ where: { run: isFinished }, include: { ad: { select: { code: true } } }, orderBy: { createdAt: "asc" } });
  const recording = {
    runs: runs.map(disown),
    events: await db.runEvent.findMany({ where: { run: isFinished }, orderBy: [{ runId: "asc" }, { seq: "asc" }] }),
    evidence: (await db.evidence.findMany({ where: { run: isFinished }, orderBy: [{ runId: "asc" }, { ref: "asc" }] })).map(disown),
    diagnoses: diagnoses.map(({ adId, ad, ...row }) => ({ ...disown(row), ad: ad.code })),
    dossiers: dossiers.map(disown),
    versions,
    decisions: await db.decision.findMany({ where: { version: { dossier: { workspaceId } } }, orderBy: { at: "asc" } }),
  };
  const unfinished = versions.find((version) => !runs.some((run) => run.id === version.runId));
  if (unfinished) throw new Error(`Version ${unfinished.number} of a ${slug} dossier belongs to a run that did not finish. Record again once it has.`);
  await writeFile(fileFor(slug), `${JSON.stringify(recording, null, 1)}\n`);
  return `${slug}: ${runs.length} runs, ${dossiers.length} dossiers, ${versions.length} versions, ${recording.decisions.length} decisions`;
}

/** Puts recorded work into a newly seeded workspace. Does nothing for a brand without a recording. */
export async function loadRecording(slug: string): Promise<void> {
  if (!existsSync(fileFor(slug))) return;
  const recording = JSON.parse(await readFile(fileFor(slug), "utf8")) as Recording;
  const { id: workspaceId, ads } = await db.workspace.findUniqueOrThrow({ where: { slug }, include: { ads: { select: { id: true, code: true } } } });
  const own = <Row extends object>(row: Row) => ({ ...row, workspaceId });
  const adId = (code: string) => {
    const ad = ads.find((candidate) => candidate.code === code);
    if (!ad) throw new Error(`The ${slug} recording mentions ${code}, which is not in its ad set.`);
    return ad.id;
  };
  await db.$transaction([
    db.run.createMany({ data: recording.runs.map(own) }),
    db.runEvent.createMany({ data: recording.events }),
    db.evidence.createMany({ data: recording.evidence.map((row) => own({ ...row, data: row.data ?? undefined })) }),
    db.diagnosis.createMany({ data: recording.diagnoses.map(({ ad, ...row }) => own({ ...row, adId: adId(ad) })) }),
    db.dossier.createMany({ data: recording.dossiers.map(own) }),
    db.dossierVersion.createMany({ data: recording.versions }),
    db.decision.createMany({ data: recording.decisions }),
  ]);
  console.log(`Loaded recorded work for ${slug}: ${recording.runs.length} runs`);
}
