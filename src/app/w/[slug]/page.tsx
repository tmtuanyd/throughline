import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AskForm } from "@/components/ask-form";
import { ReadOnlyNote } from "@/components/read-only-note";
import { ContactSheet } from "@/components/contact-sheet";
import { StatusTag } from "@/components/status-tag";
import { canEdit } from "@/lib/access";
import { agentConfig } from "@/modules/creative/agent/config";
import type { Verdict } from "@/modules/creative/domain/diagnosis";
import { day } from "@/modules/creative/domain/format";
import { findWorkspace, workspaceStore } from "@/modules/creative/store";

export async function generateMetadata({ params }: PageProps<"/w/[slug]">): Promise<Metadata> {
  return { title: (await findWorkspace((await params).slug))?.name };
}

const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const spell = (n: number) => COUNT[n] ?? String(n);

function headline(verdicts: (Verdict | undefined)[]): string {
  if (verdicts.every((verdict) => verdict === undefined)) return `${spell(verdicts.length)} ads running. None reviewed yet.`;
  const tired = verdicts.filter((verdict) => verdict === "worn_out" || verdict === "wearing_out").length;
  const other = verdicts.filter((verdict) => verdict === "other_cause").length;
  const first = tired === 0 ? "No ad is tired." : `${spell(tired)} ${tired === 1 ? "ad is" : "ads are"} tired.`;
  return other === 0 ? first : `${first} ${spell(other)} ${other === 1 ? "has" : "have"} a different problem.`;
}

export default async function AccountPage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const workspace = await findWorkspace(slug);
  if (!workspace) notFound();
  const store = workspaceStore(workspace.id);
  const canAsk = agentConfig().status === "ready" && (await canEdit());
  const [ads, dossiers, runs, events] = await Promise.all([store.listAds(), store.listDossiers(), store.listRuns(6), store.listEvents()]);

  return (
    <main>
      <div className="bg-film px-5 pt-8 text-on-film sm:px-8 lg:px-12">
        <h1 className="display max-w-[24ch] text-6xl sm:text-7xl lg:text-8xl">{headline(ads.map((ad) => ad.diagnosis?.content.verdict))}</h1>
        <p className="mt-5 max-w-[60ch] text-on-film-soft">
          Results up to {day(workspace.asOf)}. Figures are for the latest week, and each line runs from launch. Open a frame to see why it is marked that way.
        </p>
      </div>
      <ContactSheet slug={slug} ads={ads} />

      <div className="grid gap-x-16 gap-y-16 px-5 pt-16 sm:px-8 lg:grid-cols-[3fr_2fr] lg:px-12">
        <section aria-labelledby="ideas">
          <h2 id="ideas" className="display text-4xl">Ideas on the table</h2>
          {dossiers.length === 0 && <p className="mt-4 text-ink-soft">None yet. Ask the strategist for one, and it will arrive here with its evidence.</p>}
          <ul className="mt-6 space-y-4">
            {dossiers.map((dossier) => (
              <li key={dossier.id}>
                <Link href={`/w/${slug}/dossiers/${dossier.number}`} className="group block rounded-lg bg-sheet p-6 hover:bg-white sm:p-8">
                  <span className="flex flex-wrap items-center gap-3"><StatusTag status={dossier.status} />
                    <span className="text-sm text-ink-soft">{dossier.content.replacesAd ? `Would replace ${dossier.content.replacesAd}` : "A new line of attack"}{dossier.version > 1 && `, version ${dossier.version}`}</span>
                  </span>
                  <span className="display mt-4 block text-4xl group-hover:text-pencil">{dossier.content.title}</span>
                  <span className="mt-3 block max-w-[62ch] text-lg">{dossier.content.thesis}</span>
                </Link>
              </li>
            ))}
          </ul>

          <h2 className="display mt-16 text-3xl">What happened in the account</h2>
          <ul className="mt-4 divide-y divide-rule border-y border-rule">
            {events.map((event) => (
              <li key={event.id} className="grid grid-cols-[4.5rem_1fr] gap-4 py-3"><span className="font-semibold">{day(event.date)}</span>{event.note}</li>
            ))}
          </ul>
        </section>

        <div className="space-y-14">
          {canAsk ? <AskForm slug={slug} /> : (
            <ReadOnlyNote title="Watch it work">
              This demo replays work the strategist did in real runs.{runs[0] && <> <Link className="link" href={`/w/${slug}/runs/${runs[0].id}`}>Replay the latest run</Link>, step by step.</>}
            </ReadOnlyNote>
          )}
          <section aria-labelledby="work">
            <h2 id="work" className="display text-3xl">Work so far</h2>
            {runs.length === 0 && <p className="mt-3 text-ink-soft">Nothing yet.</p>}
            <ul className="mt-4 divide-y divide-rule border-y border-rule">
              {runs.map((run) => (
                <li key={run.id}>
                  <Link href={`/w/${slug}/runs/${run.id}`} className="block py-3 hover:text-pencil">
                    <span className="line-clamp-2">{run.revisesDossierId ? `Revision: ${run.instruction}` : run.instruction}</span>
                    <span className="text-sm text-ink-soft">{run.status === "running" ? "Working now" : run.status === "failed" ? "Stopped early" : "Finished. Watch the replay"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
