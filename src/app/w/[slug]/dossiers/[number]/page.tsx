/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseBoard } from "@/components/case-board";
import { DecisionPanel, ReviseButton } from "@/components/decision-panel";
import { Exhibit } from "@/components/exhibit";
import { ReadOnlyNote } from "@/components/read-only-note";
import { StatusTag } from "@/components/status-tag";
import { VariantPreview } from "@/components/variant-preview";
import { canEdit } from "@/lib/access";
import { DECISION_LABEL } from "@/modules/creative/domain/dossier";
import { day } from "@/modules/creative/domain/format";
import { findWorkspace, workspaceStore } from "@/modules/creative/store";

async function load(slug: string, number: string) {
  const workspace = await findWorkspace(slug);
  if (!workspace || !/^\d{1,6}$/.test(number)) notFound();
  const store = workspaceStore(workspace.id);
  const dossier = await store.findDossier(Number(number));
  if (!dossier) notFound();
  return { workspace, store, dossier };
}

export async function generateMetadata({ params }: PageProps<"/w/[slug]/dossiers/[number]">): Promise<Metadata> {
  const { slug, number } = await params;
  return { title: (await load(slug, number)).dossier.versions[0]?.content.title };
}

export default async function DossierPage({ params, searchParams }: PageProps<"/w/[slug]/dossiers/[number]">) {
  const [{ slug, number }, { version }] = await Promise.all([params, searchParams]);
  const { workspace, store, dossier } = await load(slug, number);
  const latest = dossier.versions[0];
  const shown = version === undefined ? latest : dossier.versions.find((candidate) => String(candidate.number) === version);
  if (!latest || !shown) notFound();

  const { content } = shown;
  const [evidence, ads, isEditor] = await Promise.all([store.listEvidence(shown.runId), store.listAds(), canEdit()]);
  const replaced = ads.find((ad) => ad.code === content.replacesAd);
  const photo = (ref: string) => evidence.find((item) => item.ref === ref);
  const standIn = photo(content.territory.references[0]!.evidence)?.imageUrl ?? null;
  const decisions = dossier.versions.flatMap((v) => v.decisions.map((decision) => ({ ...decision, version: v.number }))).sort((a, b) => a.at.getTime() - b.at.getTime());

  return (
    <main>
      <div className="bg-film px-5 pt-8 pb-14 text-on-film sm:px-8 lg:px-12">
        <Link href={`/w/${slug}`} className="underline underline-offset-4 hover:decoration-2">All {workspace.name} work</Link>
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_16rem]">
          <div>
            <p className="flex flex-wrap items-center gap-3"><StatusTag status={dossier.status} />
              {dossier.versions.length > 1 && dossier.versions.toReversed().map((v) => (
                <Link key={v.id} href={`/w/${slug}/dossiers/${number}?version=${v.number}`} aria-current={v.id === shown.id ? "true" : undefined} className="px-1 text-on-film-soft underline-offset-4 hover:underline aria-[current]:font-bold aria-[current]:text-white">Version {v.number}</Link>
              ))}
            </p>
            <h1 className="display mt-5 text-6xl sm:text-7xl lg:text-8xl">{content.title}</h1>
            <p className="mt-6 max-w-[44ch] text-2xl leading-snug sm:text-3xl">{content.thesis}</p>
          </div>
          {replaced && (
            <Link href={`/w/${slug}/ads/${replaced.code}`} className="group block w-52 self-end lg:w-auto">
              <Image src={replaced.imagePath} alt={`Ad reading “${replaced.headline}”`} width={432} height={replaced.channel === "meta_story" ? 768 : 540} />
              <span className="mt-2 block group-hover:underline">Would replace {replaced.code}</span>
            </Link>
          )}
        </div>
      </div>

      <div className="space-y-24 px-5 pt-16 sm:px-8 lg:px-12">
        <section aria-labelledby="case">
          <h2 id="case" className="display mb-8 text-5xl">The case for it</h2>
          <CaseBoard key={shown.id} claims={content.proof} evidence={evidence} />
        </section>

        <section aria-labelledby="people" className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <h2 id="people" className="display text-5xl">Who it is for</h2>
          <dl className="grid gap-8 text-lg sm:grid-cols-3">
            {([["Who", content.audience.who], ["The moment", content.audience.moment], ["What pulls at them", content.audience.tension]] as const).map(([term, text]) => (
              <div key={term}><dt className="font-bold">{term}</dt><dd className="mt-1">{text}</dd></div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="story" className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <h2 id="story" className="display text-5xl">The story</h2>
          <ol className="space-y-6 text-2xl leading-snug">
            {[content.story.hook, content.story.turn, content.story.payoff].map((beat) => <li key={beat} className="max-w-[46ch] border-l-4 border-pencil pl-5">{beat}</li>)}
          </ol>
        </section>

        <section aria-labelledby="look" className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 id="look" className="display text-5xl">How it should look</h2>
            <p className="mt-6 text-2xl font-semibold">{content.territory.name}</p>
            <p className="mt-3 max-w-[60ch] text-lg">{content.territory.direction}</p>
            <p className="mt-4 max-w-[60ch] text-lg"><strong>Keep away from.</strong> {content.territory.avoid}</p>
          </div>
          <ul className="grid content-start gap-8 sm:grid-cols-2">
            {content.territory.references.map((reference) => {
              const item = photo(reference.evidence);
              return item && (
                <li key={reference.evidence} className="min-w-0">
                  {item.imageUrl && <img src={item.imageUrl} alt={item.title} loading="lazy" className="aspect-[4/3] w-full object-cover" />}
                  <p className="mt-3 font-semibold">{reference.take}</p>
                  <div className="mt-3 border-t border-rule pt-3"><Exhibit evidence={{ ...item, imageUrl: null }} /></div>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="channels">
          <h2 id="channels" className="display text-5xl">In each channel</h2>
          <p className="mt-3 text-ink-soft">Layouts use a reference photograph as a stand-in for the shoot.</p>
          <div className="mt-8 grid items-start gap-10 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
            {content.variants.map((variant) => <VariantPreview key={variant.channel} variant={variant} brand={workspace.name} host={new URL(content.productUrl).hostname} standIn={standIn} />)}
          </div>
          <p className="mt-8"><a className="link" href={content.productUrl} target="_blank" rel="noreferrer">See the product in the store</a></p>
        </section>

        <section className="grid gap-12 lg:grid-cols-2" aria-label="Test and risks">
          <div>
            <h2 className="display text-4xl">How we would know</h2>
            <p className="mt-4 max-w-[60ch] text-lg">{content.test.hypothesis}</p>
            <p className="mt-3 max-w-[60ch]"><strong>Watch.</strong> {content.test.metric}</p>
            <p className="mt-3 max-w-[60ch]"><strong>If it fails.</strong> {content.test.decision}</p>
          </div>
          <div>
            <h2 className="display text-4xl">What could be wrong</h2>
            <ul className="mt-4 max-w-[60ch] list-disc space-y-2 pl-5 text-lg marker:text-mark-red">{content.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul>
          </div>
        </section>

        {dossier.status === "awaiting_review" && shown.id === latest.id && (isEditor ? <DecisionPanel slug={slug} number={dossier.number} version={latest.number} /> : (
          <ReadOnlyNote title="Waiting for a decision">
            Here a person approves the idea, sends it back with a reason or turns it down. You are viewing a read-only copy. <Link className="link" href="/unlock">Enter the access code</Link> to decide.
          </ReadOnlyNote>
        ))}

        {decisions.length > 0 && (
          <section aria-labelledby="decisions">
            <h2 id="decisions" className="display text-4xl">Decisions</h2>
            <ul className="mt-4 divide-y divide-rule border-y border-rule">
              {decisions.map((decision) => <li key={decision.id} className="py-4"><p className="font-semibold">{DECISION_LABEL[decision.kind]} on {day(decision.at)}, version {decision.version}</p>{decision.note && <p className="mt-1 max-w-[70ch]">{decision.note}</p>}</li>)}
            </ul>
            {dossier.status === "changes_requested" && isEditor && <ReviseButton slug={slug} number={dossier.number} />}
          </section>
        )}
        <p><Link className="link" href={`/w/${slug}/runs/${shown.runId}`}>See how the strategist got here</Link></p>
      </div>
    </main>
  );
}
