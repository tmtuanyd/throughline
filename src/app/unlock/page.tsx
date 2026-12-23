"use client";

import { useFormAction } from "@/components/use-form-action";
import { enterCode } from "../actions";

export default function UnlockPage() {
  const { problem, submit, isPending } = useFormAction(enterCode);
  return (
    <main className="mx-auto max-w-sm px-5 py-24">
      <h1 className="display text-5xl">Enter the access code</h1>
      <p className="mt-4 text-ink-soft">It lets you start new work and record decisions. Reading needs no code.</p>
      <form action={submit} className="mt-6 space-y-4">
        <label className="block font-semibold" htmlFor="code">Access code</label>
        <input id="code" name="code" type="password" autoComplete="current-password" required className="field" aria-describedby="code-problem" />
        <p id="code-problem" role="alert" className="text-mark-red empty:hidden">{problem}</p>
        <button className="button" disabled={isPending}>Unlock</button>
      </form>
    </main>
  );
}
