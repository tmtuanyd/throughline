"use server";

import { after } from "next/server";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { canEdit, unlock } from "@/lib/access";
import { executeRun, startRun } from "@/modules/creative/agent/run";
import { findWorkspace, workspaceStore } from "@/modules/creative/store";

/** What a form shows after it is sent. Null means nothing has gone wrong. */
export type FormProblem = string | null;

const LOCKED = "This demo is read-only. Enter the access code to make changes.";

const askSchema = z.object({ slug: z.string(), instruction: z.string().trim().min(8, "Say a little more about what you want to know.").max(1200) });

export async function ask(_: FormProblem, form: FormData): Promise<FormProblem> {
  if (!(await canEdit())) return LOCKED;
  const parsed = askSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return parsed.error.issues[0]!.message;
  return begin(parsed.data.slug, parsed.data.instruction, null);
}

const decisionSchema = z
  .object({
    slug: z.string(),
    number: z.coerce.number().int(),
    version: z.coerce.number().int(),
    kind: z.enum(["approve", "request_changes", "reject"]),
    note: z.string().trim().max(1200),
  })
  .refine((decision) => decision.kind === "approve" || decision.note.length >= 8, "Add a reason. The strategist reads it before its next idea.");

export async function decide(_: FormProblem, form: FormData): Promise<FormProblem> {
  if (!(await canEdit())) return LOCKED;
  const parsed = decisionSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return parsed.error.issues[0]!.message;
  const { slug, number, version, kind, note } = parsed.data;
  const workspace = await findWorkspace(slug);
  if (!workspace) return "This brand no longer exists.";

  const result = await workspaceStore(workspace.id).decide(number, version, kind, note);
  switch (result.status) {
    case "missing":
      return "This dossier no longer exists.";
    case "out_of_date":
      return "Someone has already decided on this, or there is a newer version. Reload the page to see it.";
    case "recorded":
      if (kind === "request_changes") {
        const problem = await begin(slug, note, result.dossierId);
        refresh();
        return problem;
      }
      refresh();
      return null;
    default:
      return result satisfies never;
  }
}

/** For a dossier that was sent back while the agent was busy or switched off. */
export async function revise(_: FormProblem, form: FormData): Promise<FormProblem> {
  if (!(await canEdit())) return LOCKED;
  const { slug, number } = z.object({ slug: z.string(), number: z.coerce.number().int() }).parse(Object.fromEntries(form));
  const workspace = await findWorkspace(slug);
  const dossier = workspace && (await workspaceStore(workspace.id).findDossier(number));
  const note = dossier?.versions[0]?.decisions.at(-1)?.note;
  if (!dossier || dossier.status !== "changes_requested" || !note) return "There is no change request to act on.";
  return begin(slug, note, dossier.id);
}

async function begin(slug: string, instruction: string, revisesDossierId: string | null): Promise<FormProblem> {
  const workspace = await findWorkspace(slug);
  if (!workspace) return "This brand no longer exists.";
  const result = await startRun(workspace, { instruction, revisesDossierId });
  switch (result.status) {
    case "off":
      return "The strategist is switched off on this server. You can still replay earlier work.";
    case "busy":
      return "The strategist is still working on an earlier request. Try again when it has finished.";
    case "started":
      after(() => executeRun(workspace, result.run));
      redirect(`/w/${slug}/runs/${result.run.id}`);
    default:
      return result satisfies never;
  }
}

export async function enterCode(_: FormProblem, form: FormData): Promise<FormProblem> {
  if (!(await unlock(String(form.get("code") ?? "")))) return "That code is not right.";
  redirect("/");
}
