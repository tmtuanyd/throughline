import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RunLog } from "@/components/run-log";
import { findWorkspace, workspaceStore } from "@/modules/creative/store";

export const metadata: Metadata = { title: "The strategist at work" };

/** A revision started here keeps running after the response is sent. 300 seconds is the most every Vercel plan allows. */
export const maxDuration = 300;

export default async function RunPage({ params }: PageProps<"/w/[slug]/runs/[id]">) {
  const { slug, id } = await params;
  const workspace = await findWorkspace(slug);
  const store = workspace && workspaceStore(workspace.id);
  const run = await store?.findRun(id);
  if (!workspace || !store || !run) notFound();
  const [events, evidence] = await Promise.all([store.listRunEvents(id, 0), store.listEvidence(id)]);

  return (
    <main>
      <div className="bg-film px-5 pt-8 pb-12 text-on-film sm:px-8 lg:px-12">
        <Link href={`/w/${slug}`} className="underline underline-offset-4 hover:decoration-2">All {workspace.name} work</Link>
        <h1 className="display mt-8 max-w-[46ch] text-3xl sm:text-4xl lg:text-5xl">{run.instruction}</h1>
      </div>
      <RunLog key={run.id} slug={slug} runId={id}
        initial={{ status: run.status, error: run.error, evidence, events: events.map((event) => ({ ...event, at: event.at.toISOString() })) }} />
    </main>
  );
}
