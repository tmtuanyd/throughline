import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseBoard } from "@/components/case-board";
import { TrendChart } from "@/components/trend-chart";
import { VerdictLabel } from "@/components/verdict";
import { count, day, money, percent } from "@/modules/creative/domain/format";
import { findWorkspace, workspaceStore } from "@/modules/creative/store";

export async function generateMetadata({ params }: PageProps<"/w/[slug]/ads/[code]">): Promise<Metadata> {
  return { title: (await params).code };
}

const divide = (a: number, b: number) => (b === 0 ? null : a / b);

export default async function AdPage({ params }: PageProps<"/w/[slug]/ads/[code]">) {
  const { slug, code } = await params;
  const workspace = await findWorkspace(slug);
  if (!workspace) notFound();
  const store = workspaceStore(workspace.id);
  const ad = (await store.listAds()).find((candidate) => candidate.code === code);
  if (!ad) notFound();
  const { days } = ad;
  const evidence = ad.diagnosis ? await store.listEvidence(ad.diagnosis.runId) : [];

  const measure = (value: (d: (typeof days)[number], index: number) => number | null, show: (v: number | null) => string) =>
    days.map((d, index) => ({ label: day(d.date), value: value(d, index), shown: show(value(d, index)) }));
  const trailing = (index: number, key: "clicks" | "purchases") => days.slice(Math.max(0, index - 6), index + 1).reduce((sum, d) => sum + d[key], 0);

  return (
    <main className="px-5 pt-10 sm:px-8 lg:px-12">
      <Link href={`/w/${slug}`} className="link">All {workspace.name} ads</Link>
      <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <figure>
          <Image src={ad.imagePath} alt={`Ad reading “${ad.headline}”`} width={864} height={ad.channel === "meta_story" ? 1536 : 1080} className="w-full" priority />
          <figcaption className="mt-3 text-ink-soft">“{ad.primaryText}”</figcaption>
        </figure>
        <div className="min-w-0">
          <p className="edge text-2xl font-bold">{ad.code}</p>
          <h1 className="display mt-2 max-w-[20ch] text-5xl sm:text-6xl">{ad.diagnosis?.content.headline ?? "Not reviewed yet"}</h1>
          {ad.diagnosis && (
            <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="rounded bg-film px-3 py-1.5 text-on-film"><VerdictLabel verdict={ad.diagnosis.content.verdict} /></span>
              <span className="text-ink-soft">Confidence: {ad.diagnosis.content.confidence}</span>
              <Link className="link" href={`/w/${slug}/runs/${ad.diagnosis.runId}`}>See how this was worked out</Link>
            </p>
          )}
          <div className="mt-12 grid gap-10 sm:grid-cols-2 xl:grid-cols-3">
            <TrendChart title="Click-through rate" meaning="Does it still earn attention?" points={measure((d) => divide(d.clicks, d.impressions), (v) => percent(v, 2))} />
            <TrendChart title="Conversion rate, 7-day" meaning="Do clicks still turn into orders?" points={measure((_, i) => divide(trailing(i, "purchases"), trailing(i, "clicks")), (v) => percent(v, 2))} />
            <TrendChart title="Frequency" meaning="How often has each person seen it?" points={measure((d) => d.frequency, (v) => (v === null ? "n/a" : v.toFixed(1)))} />
          </div>
          <details className="mt-8">
            <summary className="cursor-pointer font-semibold">Daily figures</summary>
            <div className="mt-3 max-h-96 overflow-auto bg-sheet">
              <table className="w-full text-right text-sm tabular-nums">
                <thead className="sticky top-0 bg-sheet"><tr className="border-b border-rule [&>th]:p-2 [&>th:first-child]:text-left"><th>Day</th><th>Spend</th><th>Impressions</th><th>Clicks</th><th>Purchases</th><th>Frequency</th></tr></thead>
                <tbody>{days.map((d) => <tr key={d.date.toISOString()} className="border-b border-rule [&>td]:p-2 [&>td:first-child]:text-left"><td>{day(d.date)}</td><td>{money(d.spendCents)}</td><td>{count(d.impressions)}</td><td>{count(d.clicks)}</td><td>{d.purchases}</td><td>{d.frequency.toFixed(1)}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        </div>
      </div>

      {ad.diagnosis && (
        <section className="mt-20" aria-labelledby="why">
          <h2 id="why" className="display mb-8 text-4xl">Why we think so</h2>
          <CaseBoard claims={ad.diagnosis.content.reasoning} evidence={evidence} />
          <dl className="mt-14 grid gap-10 md:grid-cols-2">
            <div><dt className="text-xl font-bold">What else it could be</dt><dd className="mt-2 max-w-[60ch]">{ad.diagnosis.content.ruledOut}</dd></div>
            <div><dt className="text-xl font-bold">What to do next</dt><dd className="mt-2 max-w-[60ch]">{ad.diagnosis.content.nextStep}</dd></div>
          </dl>
        </section>
      )}
    </main>
  );
}
