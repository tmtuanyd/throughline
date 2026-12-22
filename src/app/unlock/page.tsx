"use client";

import { useActionState } from "react";
import { enterCode } from "../actions";

export default function UnlockPage() {
  const [problem, submit, isPending] = useActionState(enterCode, null);
  return (
    <main className="mx-auto max-w-sm px-5 py-24">
      <h1 className="text-2xl font-bold">Enter the access code</h1>
      <p className="mt-2 text-ink-soft">It lets you start new work and record decisions. Reading needs no code.</p>
      <form action={submit} className="mt-6 space-y-4">
        <label className="block font-semibold" htmlFor="code">Access code</label>
        <input id="code" name="code" type="password" autoComplete="current-password" required className="field" aria-describedby="code-problem" />
        <p id="code-problem" role="alert" className="text-mark-red empty:hidden">{problem}</p>
        <button className="button" disabled={isPending}>Unlock</button>
      </form>
    </main>
  );
}
