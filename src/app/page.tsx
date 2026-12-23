import Image from "next/image";
import Link from "next/link";
import { FRAME, frameShape } from "@/components/contact-sheet";
import { Marked } from "@/components/exhibit";
import { PencilMark } from "@/components/verdict";
import { listWorkspaces, workspaceStore } from "@/modules/creative/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const workspaces = await listWorkspaces();
  const brands = await Promise.all(workspaces.map(async (brand) => ({ ...brand, ads: await workspaceStore(brand.id).listAds() })));
  const example = brands.flatMap((brand) => brand.ads.map((ad) => ({ ad, slug: brand.slug }))).find(({ ad }) => ad.diagnosis?.content.verdict === "worn_out");
  const finding = example?.ad.diagnosis?.content.reasoning[0]?.text;

  return (
    <main className="min-h-screen bg-film text-on-film">
      <div className="grid gap-x-12 gap-y-16 px-5 pt-8 pb-20 sm:px-8 lg:grid-cols-[1fr_27rem] lg:px-12">
        <div>
          <p className="font-display text-xl font-extrabold tracking-tight">Throughline</p>
          <h1 className="display mt-14 max-w-[13ch] text-7xl sm:text-8xl xl:text-[8.75rem] xl:leading-[0.88]">Know why the next ad should work</h1>
          <p className="mt-8 max-w-[52ch] text-xl text-on-film-soft">
            An AI strategist reads the account, looks at the ads, listens to customers and argues for what to make next. Every claim leads back to its proof. You decide.
          </p>
        </div>
        {example && finding && (
          <Link href={`/w/${example.slug}/ads/${example.ad.code}`} className="group relative block max-w-sm self-end lg:max-w-none">
            <span className="relative ml-auto block w-[78%]">
              <Image src={example.ad.imagePath} alt={`Ad reading “${example.ad.headline}”, marked as worn out`} width={432} height={540} preload className="w-full" />
              <PencilMark verdict="worn_out" className="absolute inset-[12%] size-[76%]" weight={5} />
            </span>
            <span className="relative -mt-16 block w-[86%] rounded-lg bg-sheet p-5 text-lg leading-snug text-ink outline-3 outline-pencil">
              <svg viewBox="0 0 100 100" className="absolute bottom-full left-0 z-10 w-[38%]" aria-hidden fill="none">
                <path d="M10 100 C 6 52 34 22 92 30" pathLength={1} className="drawn" stroke="var(--color-pencil)" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <Marked text={finding} claim={finding} />
              <span className="mt-2 block text-sm text-ink-soft">The ad and its results were made up for this demo.</span>
              <span className="mt-3 block font-semibold text-pencil group-hover:underline">See the proof</span>
            </span>
          </Link>
        )}
      </div>
      <ul>
        {brands.map((brand) => (
          <li key={brand.id} className="border-t border-film-soft">
            <Link href={`/w/${brand.slug}`} className="group block py-8">
              <span className="flex flex-wrap items-baseline justify-between gap-x-8 px-5 sm:px-8 lg:px-12"><span className="display text-5xl group-hover:text-mark-yellow sm:text-6xl">{brand.name}</span><span className="text-on-film-soft group-hover:text-on-film">Open the account</span></span>
              <span className="mt-6 flex gap-3 overflow-hidden px-5 sm:px-8 lg:px-12">
                {brand.ads.map((ad) => (
                  <span key={ad.id} style={frameShape(ad.channel)} className={FRAME}>
                    <span className="relative block aspect-[var(--ratio)]">
                      <Image src={ad.imagePath} alt="" fill sizes="(min-width: 1024px) 20vw, 270px" className="object-cover" />
                      {ad.diagnosis && <PencilMark verdict={ad.diagnosis.content.verdict} className="absolute right-[6%] bottom-[10%] size-[30%]" weight={8} />}
                    </span>
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <footer className="border-t border-film-soft px-5 py-8 text-sm text-on-film-soft sm:px-8 lg:px-12">
        <p className="max-w-[80ch]">A software demo, not affiliated with or endorsed by the brands shown. Their products and store pages are real. The ads and results were made up for the demo.</p>
      </footer>
    </main>
  );
}
