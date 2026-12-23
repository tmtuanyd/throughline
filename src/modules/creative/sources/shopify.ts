import { z } from "zod";
import type { CatalogProduct } from "./types";

const price = z.string().transform((value) => Math.round(Number(value) * 100));
const pageSchema = z.object({
  products: z.array(
    z.object({
      handle: z.string(),
      title: z.string(),
      product_type: z.string(),
      body_html: z.string().nullable(),
      variants: z.array(z.object({ price, compare_at_price: price.nullable(), available: z.boolean() })).min(1),
      images: z.array(z.object({ src: z.string().url() })),
    }),
  ),
});

/** Stock and price depend on the visitor's country, so ask for one market instead of wherever this machine is. Prices are shown in US dollars. */
const MARKET = "US";
const HEADERS = { "User-Agent": "Throughline/0.1 (catalogue import)" };

/** True when robots.txt lets anyone read the catalogue and sets no separate terms for agents. */
export function allowsCatalogueImport(robots: string): boolean {
  if (/^#\s*agents must:/im.test(robots)) return false;
  let appliesToUs = false;
  for (const line of robots.split("\n")) {
    const [, field = "", value = ""] = /^\s*([\w-]+)\s*:\s*(\S*)/.exec(line) ?? [];
    if (field.toLowerCase() === "user-agent") appliesToUs = value === "*";
    if (appliesToUs && field.toLowerCase() === "disallow" && (value === "/" || value.startsWith("/products"))) return false;
  }
  return true;
}

const plainText = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

/** Reads the public product list that every Shopify store publishes. */
export async function fetchShopifyCatalogue(storeUrl: string, { hasOwnerPermission }: { hasOwnerPermission: boolean }): Promise<CatalogProduct[]> {
  const { origin } = new URL(storeUrl);
  if (!hasOwnerPermission) {
    const robots = await fetch(`${origin}/robots.txt`, { headers: HEADERS });
    if (robots.ok && !allowsCatalogueImport(await robots.text())) {
      throw new Error(`${origin} sets its own terms for automated access. Import it only with the owner's permission, using --owner-approved.`);
    }
  }
  const response = await fetch(`${origin}/products.json?limit=250&country=${MARKET}`, { headers: HEADERS });
  if (!response.ok) throw new Error(`${origin} did not return a product list (${response.status}). Is it a Shopify store?`);

  return pageSchema.parse(await response.json()).products.map(({ variants, images, ...product }) => ({
    handle: product.handle,
    title: product.title,
    type: product.product_type,
    priceCents: variants[0]!.price,
    compareAtCents: variants[0]!.compare_at_price,
    available: variants.some((variant) => variant.available),
    description: plainText(product.body_html ?? "").slice(0, 700),
    imageUrl: images[0]?.src ?? null,
    url: `${origin}/products/${product.handle}`,
  }));
}
