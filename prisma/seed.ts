import "dotenv/config";
import type { Prisma } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";
import { fetchShopifyCatalogue } from "../src/modules/creative/sources/shopify";
import type { CatalogProduct } from "../src/modules/creative/sources/types";
import { BRANDS, type BrandFixture } from "./ad-sets";
import { readFile, writeFile } from "node:fs/promises";
import { loadRecording } from "./recording";
import { simulateDays } from "./simulate";

interface CatalogueSnapshot {
  fetchedAt: string;
  products: CatalogProduct[];
}

/** The committed snapshot keeps the demo stable and offline. `--refresh` reads the live stores again. */
async function loadCatalogue(brand: BrandFixture, refresh: boolean): Promise<CatalogueSnapshot> {
  const file = `prisma/fixtures/${brand.slug}.json`;
  if (!refresh) return JSON.parse(await readFile(file, "utf8")) as CatalogueSnapshot;
  const catalogue = await fetchShopifyCatalogue(brand.storeUrl, { hasOwnerPermission: false });
  // The photographs belong to the brands, so the public demo neither copies nor links to them.
  const products = catalogue.map((product) => ({ ...product, imageUrl: null }));
  const snapshot = { fetchedAt: new Date().toISOString(), products };
  await writeFile(file, `${JSON.stringify(snapshot, null, 1)}\n`);
  return snapshot;
}

async function seedBrand(brand: BrandFixture, { fetchedAt, products }: CatalogueSnapshot) {
  const asOf = new Date(brand.asOf);
  const ads = brand.ads.map(({ scenario, handle, launchedOn, ...ad }) => {
    const product = products.find((candidate) => candidate.handle === handle);
    if (!product) throw new Error(`${ad.code} points at ${handle}, which is not in the ${brand.name} catalogue.`);
    const launch = new Date(launchedOn);
    return {
      ...ad,
      launchedOn: launch,
      productUrl: product.url,
      imagePath: `/ads/${brand.slug}/${ad.code}.jpg`,
      days: { createMany: { data: simulateDays(ad.code, launch, asOf, product.priceCents, scenario) } },
    } satisfies Prisma.AdCreateWithoutWorkspaceInput;
  });

  await db.workspace.create({
    data: {
      slug: brand.slug,
      name: brand.name,
      storeUrl: brand.storeUrl,
      positioning: brand.positioning,
      guardrails: brand.guardrails,
      asOf,
      importedAt: new Date(fetchedAt),
      products: { createMany: { data: products } },
      events: { createMany: { data: brand.events.map((event) => ({ ...event, date: new Date(event.date) })) } },
      ads: { create: ads },
    },
  });
  console.log(`Seeded ${brand.name}: ${products.length} products, ${ads.length} ads`);
  await loadRecording(brand.slug);
}

const flags = new Set(process.argv.slice(2));
const existing = new Set((await db.workspace.findMany({ select: { slug: true } })).map((workspace) => workspace.slug));
for (const brand of BRANDS) {
  if (existing.has(brand.slug)) {
    if (!flags.has("--if-empty")) console.log(`${brand.name} is already there. Delete the workspace to seed it again.`);
    continue;
  }
  await seedBrand(brand, await loadCatalogue(brand, flags.has("--refresh")));
}
await db.$disconnect();
