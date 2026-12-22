import { z } from "zod";
import type { VisualReferenceSource } from "./types";

const metadataValue = z.object({ value: z.coerce.string() }).optional();
const responseSchema = z.object({
  error: z.object({ code: z.string(), info: z.string() }).optional(),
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

const MIN_WIDTH = 1200;
const WAITS_SECONDS = [1, 2, 4, 8, 15];
let line: Promise<unknown> = Promise.resolve();

/** Commons limits bursts, so requests go one at a time. `read` returns null when Commons says it is too busy. */
function politely<T>(url: string, read: (response: Response) => Promise<T | null>): Promise<T> {
  const request = line.then(async () => {
    for (const wait of [...WAITS_SECONDS, null]) {
      const response = await fetch(url, {
        headers: { "User-Agent": "Throughline/0.1 (visual reference search)" },
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok && response.status !== 429) throw new Error(`Wikimedia Commons answered ${response.status}.`);
      const result = response.ok ? await read(response) : null;
      if (result !== null) return result;
      if (wait === null) break;
      await new Promise((resolve) => setTimeout(resolve, Math.max(wait, Number(response.headers.get("retry-after")) || 0) * 1000));
    }
    throw new Error("Wikimedia Commons is too busy right now. Do something else first, then search again.");
  });
  line = request.catch(() => undefined);
  return request;
}

/** Commons reports failures with status 200, so an error body must not be read as "no pictures". */
async function readPages(response: Response) {
  const body = responseSchema.parse(await response.json());
  if (!body.error) return Object.values(body.query?.pages ?? {});
  if (/busy|ratelimited|maxlag/.test(body.error.code)) return null;
  throw new Error(`Wikimedia Commons refused the search: ${body.error.info}`);
}

/** Wikimedia Commons: real photographs, each with a creator and an explicit licence. No key needed. */
export const commonsReferences: VisualReferenceSource = {
  async search(query, limit) {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      generator: "search",
      gsrnamespace: "6",
      gsrsearch: `${query} filetype:bitmap`,
      gsrlimit: String(limit * 3),
      prop: "imageinfo",
      iiprop: "url|extmetadata|size|mime",
      iiurlwidth: "960",
    });
    const pages = await politely(`https://commons.wikimedia.org/w/api.php?${params}`, readPages);
    return pages
      .filter((page) => page.imageinfo[0].mime === "image/jpeg" && page.imageinfo[0].width >= MIN_WIDTH)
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

  load(imageUrl) {
    return politely(imageUrl, async (response) => Buffer.from(await response.arrayBuffer()));
  },
};
