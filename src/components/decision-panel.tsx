"use client";

import { decide, revise } from "@/app/actions";
import { useFormAction } from "./use-form-action";

export function DecisionPanel({ slug, number, version }: { slug: string; number: number; version: number }) {
  const { problem, submit, isPending, typed } = useFormAction(decide);
  return (
    <form action={submit} className="rounded-lg bg-mark-yellow p-6 sm:p-10">
      <h2 className="display text-5xl">Would you make this?</h2>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="number" value={number} />
      <input type="hidden" name="version" value={version} />
      <label htmlFor="note" className="mt-6 block font-semibold">Your reason</label>
      <p id="note-help">Needed if you send it back or turn it down. The strategist reads it before its next idea.</p>
      <textarea id="note" name="note" defaultValue={typed("note")} rows={3} maxLength={1200} aria-describedby="note-help decision-problem" className="field mt-2 max-w-[70ch]" />
      <p id="decision-problem" role="alert" className="mt-2 font-semibold empty:hidden">{problem}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button name="kind" value="approve" className="button" disabled={isPending}>Approve</button>
        <button name="kind" value="request_changes" className="button-quiet" disabled={isPending}>Send back for changes</button>
        <button name="kind" value="reject" className="button-quiet" disabled={isPending}>Turn down</button>
      </div>
    </form>
  );
}

export function ReviseButton({ slug, number }: { slug: string; number: number }) {
  const { problem, submit, isPending } = useFormAction(revise);
  return (
    <form action={submit} className="mt-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="number" value={number} />
      <button className="button" disabled={isPending}>Start the revision</button>
      <p role="alert" className="mt-2 text-mark-red empty:hidden">{problem}</p>
    </form>
  );
}
