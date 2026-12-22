import { z } from "zod";
import type { VisualReferenceSource } from "./types";

const metadataValue = z.object({ value: z.coerce.string() }).optional();
const responseSchema = z.object({
  query: z
    .object({
      pages: z.record(
        z.string(),
        z.object({
          pageid: z.number(),
          title: z.string(),
          index: z.number(),
          imageinfo: z.tuple([
            z.object({
              thumburl: z.string().url(),
              descriptionurl: z.string().url(),
              mime: z.string(),
              width: z.number(),
              extmetadata: z.object({ Artist: metadataValue, LicenseShortName: metadataValue, LicenseUrl: metadataValue }),
            }),
          ]),
        }),
      ),
    })
    .optional(),
});

const plainText = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/** Wikimedia Commons: real photographs, each with a creator and an explicit licence. No key needed. */
export const commonsReferences: VisualReferenceSource = {
  async search(query, limit) {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrnamespace: "6",
      gsrsearch: `${query} filetype:bitmap filew:>1200`,
      gsrlimit: String(limit * 2),
      prop: "imageinfo",
      iiprop: "url|extmetadata|size|mime",
      iiurlwidth: "960",
    });
    const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { "User-Agent": "Throughline/0.1 (visual reference search)" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Wikimedia Commons answered ${response.status}. Wait a moment, then try again.`);

    const { query: result } = responseSchema.parse(await response.json());
    return Object.values(result?.pages ?? {})
      .filter((page) => page.imageinfo[0].mime === "image/jpeg")
      .sort((a, b) => a.index - b.index)
      .slice(0, limit)
      .map((page) => {
        const { extmetadata: meta, ...image } = page.imageinfo[0];
        return {
          id: String(page.pageid),
          title: page.title.replace(/^File:/, "").replace(/\.\w+$/, ""),
          creator: plainText(meta.Artist?.value ?? "") || "Unknown creator",
          licence: meta.LicenseShortName?.value ?? "No licence stated",
          licenceUrl: meta.LicenseUrl?.value ?? null,
          pageUrl: image.descriptionurl,
          imageUrl: image.thumburl,
        };
      });
  },
};
