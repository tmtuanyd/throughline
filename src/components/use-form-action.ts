import { useActionState } from "react";
import type { FormProblem } from "@/app/actions";

interface Sent {
  problem: FormProblem;
  form: FormData | null;
}

/** Runs a server action and keeps what was typed: React empties a form once its action returns, even when it was refused. */
export function useFormAction(action: (form: FormData) => Promise<FormProblem>) {
  const [sent, submit, isPending] = useActionState<Sent, FormData>(async (_, form) => ({ problem: await action(form), form }), { problem: null, form: null });
  const typed = (field: string) => String(sent.form?.get(field) ?? "");
  return { problem: sent.problem, submit, isPending, typed };
}
