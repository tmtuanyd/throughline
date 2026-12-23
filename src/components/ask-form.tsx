"use client";

import { useRef } from "react";
import { ask } from "@/app/actions";
import { useFormAction } from "./use-form-action";

const STARTERS = [
  "Which ads are genuinely worn out, and which are struggling for another reason? Then make the case for the one creative to make first.",
  "Read what customers say about us online and find a tension none of our ads speaks to. Build one idea around it.",
  "Look at what our rivals are promising right now. Where is everyone saying the same thing, and what could we say instead?",
];

export function AskForm({ slug }: { slug: string }) {
  const { problem, submit, isPending, typed } = useFormAction(ask);
  const field = useRef<HTMLTextAreaElement>(null);
  const start = (text: string) => {
    if (!field.current) return;
    field.current.value = text;
    field.current.focus();
  };
  return (
    <form action={submit}>
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="instruction" className="display block text-4xl">What do you want to know?</label>
      <textarea ref={field} id="instruction" name="instruction" defaultValue={typed("instruction")} rows={4} required minLength={8} maxLength={1200} className="field mt-4" aria-describedby="ask-problem" placeholder="Ask in your own words. The strategist decides what to look at." />
      <p id="ask-problem" role="alert" className="mt-2 text-mark-red empty:hidden">{problem}</p>
      <button className="button mt-3" disabled={isPending}>{isPending ? "Starting" : "Start work"}</button>
      <p className="mt-6 font-semibold">Or begin with one of these</p>
      <ul className="mt-2 divide-y divide-rule border-y border-rule">
        {STARTERS.map((text) => (
          <li key={text}><button type="button" onClick={() => start(text)} className="w-full cursor-pointer py-3 text-left text-ink-soft hover:text-pencil">{text}</button></li>
        ))}
      </ul>
    </form>
  );
}
