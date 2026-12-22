import Image from "next/image";
import Link from "next/link";
import { listWorkspaces } from "@/modules/creative/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const brands = await listWorkspaces();
  return (
    <main className="min-h-screen bg-film text-on-film">
      <div className="px-5 pt-8 pb-14 sm:px-8 lg:px-12">
        <p className="font-display text-xl font-extrabold tracking-tight">Throughline</p>
        <h1 className="display mt-14 max-w-[13ch] text-7xl sm:text-8xl lg:text-[9.5rem]">Know why the next ad should work</h1>
        <p className="mt-8 max-w-[52ch] text-xl text-on-film-soft">
          An AI strategist reads the account, looks at the ads, listens to customers and argues for what to make next. Every claim leads back to its proof. You decide.
        </p>
      </div>
      <ul>
        {brands.map((brand) => (
          <li key={brand.id} className="border-t border-film-soft">
            <Link href={`/w/${brand.slug}`} className="group block px-5 py-8 sm:px-8 lg:px-12">
              <span className="flex flex-wrap items-baseline justify-between gap-x-8"><span className="display text-5xl group-hover:text-mark-yellow sm:text-6xl">{brand.name}</span><span className="text-on-film-soft group-hover:text-on-film">Open the account</span></span>
              <span className="mt-6 flex gap-3 overflow-hidden">
                {brand.ads.map((ad) => <Image key={ad.id} src={ad.imagePath} alt="" width={432} height={540} className="aspect-[4/5] w-40 shrink-0 object-cover object-top lg:w-auto lg:min-w-0 lg:flex-1" />)}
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
