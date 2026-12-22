import { db } from "@/lib/db";
import type { DecisionKind, DossierStatus } from "@/generated/prisma/client";
import { type DiagnosisContent, diagnosisSchema } from "./domain/diagnosis";
import { type DossierContent, dossierSchema } from "./domain/dossier";
import { type RunEventData, runEventSchema } from "./domain/run-event";

const STATUS_AFTER: Record<DecisionKind, DossierStatus> = {
  approve: "approved",
  request_changes: "changes_requested",
  reject: "rejected",
};

export const findWorkspace = (slug: string) => db.workspace.findUnique({ where: { slug } });
export const listWorkspaces = () => db.workspace.findMany({ orderBy: { name: "asc" }, include: { ads: { orderBy: { code: "asc" }, take: 6 } } });

export type WorkspaceStore = ReturnType<typeof workspaceStore>;

/** All reads and writes for one tenant. Nothing here takes a workspace id from its caller. */
export const workspaceStore = (workspaceId: string) => ({
  async listAds() {
    const ads = await db.ad.findMany({
      where: { workspaceId },
      include: { days: { orderBy: { date: "asc" } }, diagnoses: { orderBy: { createdAt: "desc" }, take: 1 } },
      orderBy: { code: "asc" },
    });
    return ads.map(({ diagnoses: [latest], ...ad }) => ({
      ...ad,
      diagnosis: latest ? { runId: latest.runId, content: diagnosisSchema.parse(latest.content) } : null,
    }));
  },

  listEvents: () => db.accountEvent.findMany({ where: { workspaceId }, orderBy: { date: "asc" } }),

  async listDossiers() {
    const dossiers = await db.dossier.findMany({
      where: { workspaceId },
      include: { versions: { orderBy: { number: "desc" }, take: 1 } },
      orderBy: { number: "desc" },
    });
    return dossiers.flatMap(({ versions: [latest], ...dossier }) =>
      latest ? [{ ...dossier, version: latest.number, content: dossierSchema.parse(latest.content) }] : [],
    );
  },

  async findDossier(number: number) {
    const dossier = await db.dossier.findUnique({
      where: { workspaceId_number: { workspaceId, number } },
      include: { versions: { orderBy: { number: "desc" }, include: { decisions: { orderBy: { at: "asc" } } } } },
    });
    if (!dossier) return null;
    return { ...dossier, versions: dossier.versions.map((v) => ({ ...v, content: dossierSchema.parse(v.content) })) };
  },

  async listDecisions() {
    const decisions = await db.decision.findMany({
      where: { version: { dossier: { workspaceId } } },
      include: { version: true },
      orderBy: { at: "desc" },
      take: 20,
    });
    return decisions.map(({ version, ...decision }) => {
      const { title, thesis } = dossierSchema.parse(version.content);
      return { ...decision, title, thesis };
    });
  },

  /** Records a person's decision on the newest version. A decision on an older one is refused, not misapplied. */
  async decide(number: number, version: number, kind: DecisionKind, note: string) {
    return db.$transaction(async (tx) => {
      const dossier = await tx.dossier.findUnique({
        where: { workspaceId_number: { workspaceId, number } },
        include: { versions: { orderBy: { number: "desc" }, take: 1 } },
      });
      const latest = dossier?.versions[0];
      if (!dossier || !latest) return { status: "missing" } as const;
      if (latest.number !== version) return { status: "out_of_date" } as const;
      const moved = await tx.dossier.updateMany({
        where: { id: dossier.id, status: "awaiting_review" },
        data: { status: STATUS_AFTER[kind] },
      });
      if (moved.count === 0) return { status: "out_of_date" } as const;
      await tx.decision.create({ data: { versionId: latest.id, kind, note } });
      return { status: "recorded", dossierId: dossier.id } as const;
    });
  },

  async saveDiagnosis(runId: string, adId: string, content: DiagnosisContent) {
    await db.diagnosis.upsert({
      where: { runId_adId: { runId, adId } },
      create: { workspaceId, runId, adId, content },
      update: { content },
    });
  },

  async saveDossier(runId: string, content: DossierContent, revisesDossierId: string | null) {
    return db.$transaction(async (tx) => {
      if (revisesDossierId === null) {
        const last = await tx.dossier.findFirst({ where: { workspaceId }, orderBy: { number: "desc" } });
        const dossier = await tx.dossier.create({
          data: { workspaceId, number: (last?.number ?? 0) + 1, versions: { create: { runId, number: 1, content } } },
        });
        return { number: dossier.number, version: 1 };
      }
      const dossier = await tx.dossier.update({
        where: { id: revisesDossierId, workspaceId },
        data: { status: "awaiting_review" },
        include: { versions: { orderBy: { number: "desc" }, take: 1 } },
      });
      const latest = dossier.versions[0];
      // Saving twice in one revision run corrects that version instead of stacking another.
      if (latest?.runId === runId) {
        await tx.dossierVersion.update({ where: { id: latest.id }, data: { content } });
        return { number: dossier.number, version: latest.number };
      }
      const version = (latest?.number ?? 0) + 1;
      await tx.dossierVersion.create({ data: { dossierId: dossier.id, runId, number: version, content } });
      return { number: dossier.number, version };
    });
  },

  listRuns: (take: number) => db.run.findMany({ where: { workspaceId }, orderBy: { startedAt: "desc" }, take }),
  findRun: (id: string) => db.run.findUnique({ where: { workspaceId_id: { workspaceId, id } } }),

  async listRunEvents(runId: string, after: number) {
    const events = await db.runEvent.findMany({ where: { run: { workspaceId, id: runId }, seq: { gt: after } }, orderBy: { seq: "asc" } });
    return events.map(({ seq, at, data }) => ({ seq, at, data: runEventSchema.parse(data) }));
  },

  async appendRunEvent(runId: string, seq: number, data: RunEventData) {
    await db.runEvent.create({ data: { runId, seq, data } });
  },

  async listEvidence(runId: string) {
    const rows = await db.evidence.findMany({ where: { workspaceId, runId } });
    return rows.sort((a, b) => Number(a.ref.slice(1)) - Number(b.ref.slice(1)));
  },
});
