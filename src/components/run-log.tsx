"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { RunEventData } from "@/modules/creative/domain/run-event";
import { type EvidenceView, Exhibit } from "./exhibit";

export interface LoggedEvent {
  seq: number;
  at: string;
  data: RunEventData;
}

type Status = "running" | "finished" | "failed";

interface RunLogProps {
  slug: string;
  runId: string;
  initial: { status: Status; error: string | null; events: LoggedEvent[]; evidence: EvidenceView[] };
}

const POLL_MS = 1500;
/** Replay keeps the rhythm of the work but squeezes the waiting out of it. */
const REPLAY_SPEED = 14;
const REPLAY_STEP = { min: 120, max: 1400 };

export function RunLog({ slug, runId, initial }: RunLogProps) {
  const router = useRouter();
  const [run, setRun] = useState(initial);
  /** Number of events on screen during a replay, or null when everything is shown. */
  const [replayed, setReplayed] = useState<number | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const isRunning = run.status === "running";
  const lastSeq = run.events.at(-1)?.seq ?? 0;

  useEffect(() => {
    if (!isRunning) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/w/${slug}/runs/${runId}?after=${lastSeq}`, { signal: abort.signal });
        if (!response.ok) throw new Error(String(response.status));
        const next = (await response.json()) as RunLogProps["initial"];
        setIsOffline(false);
        setRun((now) => ({ ...next, events: [...now.events, ...next.events] }));
        if (next.status !== "running") router.refresh();
      } catch {
        if (!abort.signal.aborted) {
          setIsOffline(true);
          setRun((now) => ({ ...now }));
        }
      }
    }, POLL_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [isRunning, lastSeq, run, router, runId, slug]);

  useEffect(() => {
    if (replayed === null) return;
    const next = run.events[replayed];
    if (!next) {
      const timer = setTimeout(() => setReplayed(null), 0);
      return () => clearTimeout(timer);
    }
    const before = run.events[replayed - 1];
    const gap = before ? (Date.parse(next.at) - Date.parse(before.at)) / REPLAY_SPEED : 0;
    const timer = setTimeout(() => setReplayed(replayed + 1), Math.min(REPLAY_STEP.max, Math.max(REPLAY_STEP.min, gap)));
    return () => clearTimeout(timer);
  }, [replayed, run.events]);

  useEffect(() => {
    if (replayed !== null) end.current?.scrollIntoView({ block: "nearest" });
  }, [replayed]);

  const events = replayed === null ? run.events : run.events.slice(0, replayed);
  const seen = new Set(events.flatMap((event) => (event.data.type === "tool" ? event.data.refs : [])));
  const collected = run.evidence.filter((item) => seen.has(item.ref));

  return (
    <div className="grid grid-cols-1 gap-12 px-5 pt-10 sm:px-8 lg:grid-cols-[3fr_2fr] lg:px-12">
      <section aria-labelledby="log">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <h2 id="log" className="display text-4xl">{isRunning ? "Working on it" : "How it was worked out"}</h2>
          {!isRunning && run.events.length > 0 && (
            <button type="button" className="button-quiet" onClick={() => setReplayed(replayed === null ? 0 : null)}>{replayed === null ? "Replay the work" : "Skip to the end"}</button>
          )}
        </div>
        <ol className="space-y-1.5" aria-live={isRunning ? "polite" : "off"}>
          {events.map((event) => <LogEntry key={event.seq} slug={slug} data={event.data} />)}
        </ol>
        {isRunning && <p role="status" className="mt-6 flex items-center gap-3 font-semibold"><span className="size-3 animate-pulse rounded-full bg-pencil" />{isOffline ? "Connection lost. Trying again." : "The strategist is thinking"}</p>}
        {run.status === "failed" && <p role="alert" className="mt-6 max-w-[60ch] rounded-lg bg-sheet p-5"><strong className="text-mark-red">Stopped early.</strong> {run.error} Anything saved before this is kept. You can start the work again from the brand page.</p>}
        <div ref={end} />
      </section>
      <section aria-labelledby="collected">
        <h2 id="collected" className="display mb-6 text-4xl">{collected.length === 0 ? "Nothing collected yet" : `${collected.length} pieces of evidence`}</h2>
        <ul className="space-y-3">
          {collected.toReversed().map((item) => <li key={item.ref} className="rounded-lg bg-sheet p-4"><Exhibit evidence={item} compact /></li>)}
        </ul>
      </section>
    </div>
  );
}

function LogEntry({ slug, data }: { slug: string; data: RunEventData }) {
  switch (data.type) {
    case "note":
      return <li className="note"><Markdown remarkPlugins={[remarkGfm]}>{data.text}</Markdown></li>;
    case "web_search":
      return <li className="border-l-4 border-rule pl-4"><span className="font-semibold">Searched the web</span> <span className="text-ink-soft">{data.query}</span></li>;
    case "tool": {
      const isDossier = data.name === "save_dossier" && !data.failed;
      return (
        <li className={`border-l-4 pl-4 ${data.failed ? "border-mark-yellow" : isDossier ? "border-pencil" : "border-rule"}`}>
          <span className="font-semibold">{data.label}</span> <span className="break-words whitespace-pre-line text-ink-soft">{data.outcome}</span>
          {isDossier && <Link className="link ml-2" href={`/w/${slug}`}>Read the idea</Link>}
        </li>
      );
    }
    default:
      return data satisfies never;
  }
}
