import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export type EvidenceKind = "account" | "performance" | "ad_image" | "event" | "product" | "web" | "reference" | "decision";

export interface NewEvidence {
  kind: EvidenceKind;
  /** Identifies what was read, so reading it twice gives the same ref. */
  sourceKey: string;
  title: string;
  /** Exactly what the agent was shown. Claim figures are checked against this text. */
  detail: string;
  url: string | null;
  imageUrl: string | null;
  data: Prisma.InputJsonObject | null;
}

/** Numbers everything the agent reads in a run, so its claims can point back to it. */
export class EvidenceLog {
  readonly #rows = new Map<string, { sourceKey: string; kind: string; text: string }>();
  /** Tools run in parallel; writes go one at a time so two never take the same number. */
  #queue: Promise<unknown> = Promise.resolve();

  private constructor(private readonly workspaceId: string, private readonly runId: string) {}

  static async open(workspaceId: string, runId: string): Promise<EvidenceLog> {
    const log = new EvidenceLog(workspaceId, runId);
    const rows = await db.evidence.findMany({ where: { workspaceId, runId } });
    for (const row of rows) log.#remember(row.ref, row);
    return log;
  }

  add(evidence: NewEvidence): Promise<string> {
    const write = this.#queue.then(() => this.#write(evidence));
    this.#queue = write.catch(() => undefined);
    return write;
  }

  get texts(): ReadonlyMap<string, string> {
    return new Map([...this.#rows].map(([ref, row]) => [ref, row.text]));
  }

  isKind(ref: string, kind: EvidenceKind): boolean {
    return this.#rows.get(ref)?.kind === kind;
  }

  async #write({ data, ...evidence }: NewEvidence): Promise<string> {
    const known = [...this.#rows].find(([, row]) => row.sourceKey === evidence.sourceKey);
    if (known) return known[0];
    const highest = Math.max(0, ...[...this.#rows.keys()].map((ref) => Number(ref.slice(1))));
    const ref = `E${highest + 1}`;
    await db.evidence.create({
      data: { ...evidence, data: data ?? undefined, ref, runId: this.runId, workspaceId: this.workspaceId },
    });
    this.#remember(ref, evidence);
    return ref;
  }

  #remember(ref: string, row: { sourceKey: string; kind: string; title: string; detail: string }) {
    this.#rows.set(ref, { sourceKey: row.sourceKey, kind: row.kind, text: `${row.title}\n${row.detail}` });
  }
}
