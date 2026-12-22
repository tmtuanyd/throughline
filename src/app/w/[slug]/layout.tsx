import Link from "next/link";
import { notFound } from "next/navigation";
import { day } from "@/modules/creative/domain/format";
import { findWorkspace, listWorkspaces } from "@/modules/creative/store";

export default async function WorkspaceLayout({ children, params }: LayoutProps<"/w/[slug]">) {
  const { slug } = await params;
  const [workspace, all] = await Promise.all([findWorkspace(slug), listWorkspaces()]);
  if (!workspace) notFound();
  return (
    <>
      <header className="bg-film text-on-film">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 px-5 py-4 sm:px-8 lg:px-12">
          <Link href="/" className="font-display text-xl font-extrabold tracking-tight">Throughline</Link>
          <nav aria-label="Brands" className="flex gap-1">
            {all.map((brand) => (
              <Link key={brand.slug} href={`/w/${brand.slug}`} aria-current={brand.slug === slug ? "page" : undefined}
                className="rounded px-3 py-2 text-on-film-soft hover:text-white aria-[current]:bg-film-soft aria-[current]:font-semibold aria-[current]:text-white">
                {brand.name}
              </Link>
            ))}
          </nav>
          <p className="text-sm text-on-film-soft sm:ml-auto">Simulated ads and results. Real products and sources.</p>
        </div>
      </header>
      {children}
      <footer className="mt-24 border-t border-rule px-5 py-8 text-sm text-ink-soft sm:px-8 lg:px-12">
        <p className="max-w-[80ch]">
          A software demo, not affiliated with or endorsed by {workspace.name}. The ads, their results and the account notes were made up for it.
          Product names, prices and photos come from <a className="link" href={workspace.storeUrl}>the public store</a> as of {day(workspace.importedAt)} {workspace.importedAt.getUTCFullYear()} and belong to their owners.
        </p>
      </footer>
    </>
  );
}
