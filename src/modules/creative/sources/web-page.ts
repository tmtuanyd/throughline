import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import type { QuoteCheckSource } from "./types";

const MAX_BYTES = 3_000_000;
const MAX_REDIRECTS = 4;

const privateRanges = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
] as const) privateRanges.addSubnet(network, prefix, "ipv4");
for (const [network, prefix] of [
  // IPv4-mapped addresses are not listed: BlockList already checks them against the IPv4 ranges above.
  ["::", 127], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
] as const) privateRanges.addSubnet(network, prefix, "ipv6");

/** The agent chooses these URLs, so they must not be able to reach this server's own network. */
export async function assertPublicUrl(url: URL): Promise<void> {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only web pages can be checked.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true });
  const isPrivate = addresses.some(({ address, family }) => privateRanges.check(address, family === 6 ? "ipv6" : "ipv4"));
  if (isPrivate) throw new Error("That address is not on the public web.");
}

async function fetchPage(address: string): Promise<string> {
  let url = new URL(address);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicUrl(url);
    const response = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": "Throughline/0.1 (source check)", Accept: "text/html" },
      signal: AbortSignal.timeout(12_000),
    });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    if (!response.ok) throw new Error(`The site answered ${response.status}.`);
    return readLimited(response);
  }
  throw new Error("Too many redirects.");
}

async function readLimited(response: Response): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = "";
  for (let size = 0; size < MAX_BYTES; ) {
    const { done, value } = await reader.read();
    if (done) return html;
    size += value.byteLength;
    html += decoder.decode(value, { stream: true });
  }
  await reader.cancel();
  return html;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', mdash: "-", ndash: "-", hellip: "..." };

function visibleText(html: string): string {
  return html
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex: string, code: string) => String.fromCodePoint(parseInt(code, hex ? 16 : 10) || 32))
    .replace(/&(\w+);/g, (whole, name: string) => ENTITIES[name] ?? whole);
}

/** Compares words only, so curly quotes, dashes and line breaks do not hide a real match. */
const wordsOf = (text: string) => ` ${text.toLowerCase().replace(/['’‘]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

export const containsQuote = (html: string, quote: string) => wordsOf(visibleText(html)).includes(wordsOf(quote));

export const webPages: QuoteCheckSource = {
  async check(url, quote) {
    try {
      const html = await fetchPage(url);
      const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? new URL(url).hostname;
      return {
        status: containsQuote(html, quote) ? "found" : "not_found",
        pageTitle: visibleText(title).replace(/\s+/g, " ").trim(),
      };
    } catch (error) {
      return { status: "unreachable", reason: error instanceof Error ? error.message : "The page could not be read." };
    }
  },
};
