// Turns any Shopify store into a demo account: npm run import-store -- https://example.com ["Brand name"] [--owner-approved]
// Products, prices and photos are real. The six ads and their results are simulated from them.
import "dotenv/config";
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { type Scenario, simulateDays } from "../prisma/simulate";
import { db } from "../src/lib/db";
import { fetchShopifyCatalogue } from "../src/modules/creative/sources/shopify";

const DAY_MS = 86_400_000;
const STORIES: { daysLive: number; scenario: Scenario }[] = [
  { daysLive: 75, scenario: { dailySpend: 380, hookRate: [0.32, 0.16], ctr: [0.019, 0.0085], conversionRate: [0.028, 0.027], frequency: [1.4, 4.7], conversionBreak: "gradual" } },
  { daysLive: 50, scenario: { dailySpend: 260, hookRate: [0.27, 0.27], ctr: [0.0162, 0.0165], conversionRate: [0.027, 0.028], frequency: [1.2, 1.9], conversionBreak: "gradual" } },
  { daysLive: 45, scenario: { dailySpend: 240, hookRate: [0.29, 0.23], ctr: [0.0155, 0.012], conversionRate: [0.025, 0.025], frequency: [1.3, 3.2], conversionBreak: "gradual" } },
  { daysLive: 38, scenario: { dailySpend: 210, hookRate: [0.28, 0.28], ctr: [0.0172, 0.017], conversionRate: [0.031, 0.008], frequency: [1.2, 2.1], conversionBreak: { daysBeforeEnd: 9 } } },
  { daysLive: 9, scenario: { dailySpend: 160, hookRate: [0.33, 0.33], ctr: [0.02, 0.02], conversionRate: [0.024, 0.024], frequency: [1.1, 1.4], conversionBreak: "gradual" } },
];
const BACKGROUNDS = ["#d6dde0", "#e7d9c4", "#cdd8c6", "#e3cfc8", "#d3d3e4"];

const args = process.argv.slice(2);
const [address, givenName] = args.filter((arg) => !arg.startsWith("--"));
if (!address) throw new Error("Usage: npm run import-store -- https://store.example [\"Brand name\"] [--owner-approved]");
const { origin, hostname } = new URL(address);
const slug = hostname.replace(/^www\./, "").split(".")[0]!;
const name = givenName ?? slug[0]!.toUpperCase() + slug.slice(1);
if (await db.workspace.findUnique({ where: { slug } })) throw new Error(`${slug} is already imported.`);

const products = await fetchShopifyCatalogue(origin, { hasOwnerPermission: args.includes("--owner-approved") });
const seen = new Set<string>();
const featured = products
  .filter((product) => {
    // Colour variants are separate products in many stores; one ad per product line is enough.
    const line = product.title.split(" - ")[0]!;
    if (!product.imageUrl || !product.available || product.priceCents < 1000 || seen.has(line)) return false;
    seen.add(line);
    return true;
  })
  .slice(0, STORIES.length);
if (featured.length < STORIES.length) throw new Error(`Only ${featured.length} products have a photo, stock and a price. The demo needs ${STORIES.length}.`);

const asOf = new Date(new Date().toISOString().slice(0, 10));
const prefix = slug.replace(/[^a-z]/g, "").slice(0, 2).toUpperCase().padEnd(2, "X");
await mkdir(`public/ads/${slug}`, { recursive: true });
const ads = await Promise.all(
  STORIES.map(async ({ daysLive, scenario }, index) => {
    const product = featured[index]!;
    const code = `${prefix}-0${index + 1}`;
    const response = await fetch(product.imageUrl!);
    if (!response.ok) throw new Error(`The photo of ${product.title} could not be loaded (${response.status}).`);
    const photo = await sharp(Buffer.from(await response.arrayBuffer())).resize(864, 1080, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toBuffer();
    await sharp({ create: { width: 864, height: 1080, channels: 3, background: BACKGROUNDS[index]! } }).composite([{ input: photo, blend: "multiply" }]).jpeg({ quality: 86 }).toFile(`public/ads/${slug}/${code}.jpg`);
    const launchedOn = new Date(asOf.getTime() - (daysLive - 1) * DAY_MS);
    return {
      code, channel: "meta_feed", headline: product.title.split(" - ")[0]!, primaryText: product.description.split(/(?<=[.!?])\s/)[0]?.slice(0, 125) ?? "",
      angle: "Product photo", productUrl: product.url, imagePath: `/ads/${slug}/${code}.jpg`, launchedOn,
      days: { createMany: { data: simulateDays(code, launchedOn, asOf, product.priceCents, scenario) } },
    };
  }),
);

await db.workspace.create({
  data: {
    slug, name, storeUrl: origin, asOf, importedAt: new Date(),
    positioning: `Sells ${[...new Set(products.map((product) => product.type).filter(Boolean))].slice(0, 6).join(", ").toLowerCase() || "its own products"}. Read the catalogue before assuming more.`,
    guardrails: ["Make no claim the store does not make.", "Do not name or picture a competitor."],
    products: { createMany: { data: products } },
    events: { create: { date: new Date(asOf.getTime() - 9 * DAY_MS), note: `${featured[3]!.title}: checkout errors reported since this day. The ad is still live.` } },
    ads: { create: ads },
  },
});
console.log(`Imported ${name}: ${products.length} products. Open /w/${slug}`);
await db.$disconnect();
