import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import type { Workspace } from "@/generated/prisma/client";
import { type Claim, describeProblem, findClaimProblems } from "../domain/claims";
import { VERDICT_LABEL, diagnosisSchema } from "../domain/diagnosis";
import { dossierSchema } from "../domain/dossier";
import { count, day, money, percent, signedPercent } from "../domain/format";
import { type WindowMetrics, change, readPerformance, summarise } from "../domain/performance";
import { RIGHTS_LABEL, usageRights } from "../domain/rights";
import type { Sources } from "../sources";
import type { AdRecord } from "../sources/types";
import type { WorkspaceStore } from "../store";
import type { EvidenceLog } from "./evidence-log";
import { type AgentTool, type ToolImage, ToolProblem, defineTool } from "./tool";

interface ToolkitContext {
  runId: string;
  workspace: Workspace;
  sources: Sources;
  evidence: EvidenceLog;
  store: WorkspaceStore;
  /** Set when a person asked for changes to an existing dossier. */
  revisesDossierId: string | null;
}

const VISION_EDGE = 768;

async function forVision(image: Buffer): Promise<ToolImage> {
  const resized = await sharp(image).resize(VISION_EDGE, VISION_EDGE, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  return { base64: resized.toString("base64"), mimeType: "image/jpeg" };
}

const daysOf = (ad: AdRecord) => {
  const [first, ...rest] = ad.days;
  if (!first) throw new ToolProblem(`${ad.code} has no delivery data yet.`);
  return [first, ...rest] as const;
};

const describeWindow = (w: WindowMetrics) =>
  [
    `${day(w.from)} to ${day(w.to)}`,
    `spend ${money(w.spendCents)}`,
    `impressions ${count(w.impressions)}`,
    `3-second hook rate ${percent(w.hookRate)}`,
    `CTR ${percent(w.ctr, 2)}`,
    `clicks ${count(w.clicks)}`,
    `conversion rate ${percent(w.conversionRate, 2)}`,
    `purchases ${count(w.purchases)}`,
    `cost per purchase ${money(w.costPerPurchaseCents)}`,
    `ROAS ${w.roas === null ? "n/a" : `${w.roas.toFixed(2)}x`}`,
    `frequency ${w.frequency.toFixed(1)}`,
  ].join(", ");

const describeChange = (from: WindowMetrics, to: WindowMetrics) =>
  [
    `hook rate ${signedPercent(change(from.hookRate, to.hookRate))}`,
    `CTR ${signedPercent(change(from.ctr, to.ctr))}`,
    `conversion rate ${signedPercent(change(from.conversionRate, to.conversionRate))}`,
    `cost per purchase ${signedPercent(change(from.costPerPurchaseCents, to.costPerPurchaseCents))}`,
    `ROAS ${signedPercent(change(from.roas, to.roas))}`,
    `frequency ${signedPercent(change(from.frequency, to.frequency))}`,
  ].join(", ");

function describePerformance(ad: AdRecord): string {
  const reading = readPerformance(daysOf(ad));
  switch (reading.status) {
    case "too_early":
      return `Live for ${reading.daysLive} days. A before-and-after comparison needs ${reading.daysNeeded}. So far: ${describeWindow(reading.soFar)}.`;
    case "comparable":
      return [
        `Live for ${reading.daysLive} days.`,
        `First settled week: ${describeWindow(reading.baseline)}.`,
        `Latest week: ${describeWindow(reading.recent)}.`,
        `Change: ${describeChange(reading.baseline, reading.recent)}.`,
      ].join("\n");
    default:
      return reading satisfies never;
  }
}

export function buildToolkit({ runId, workspace, sources, evidence, store, revisesDossierId }: ToolkitContext): AgentTool[] {
  const findAd = async (code: string) => {
    const ads = await sources.ads.listAds();
    const ad = ads.find((candidate) => candidate.code === code.toUpperCase());
    if (!ad) throw new ToolProblem(`There is no ad ${code}. The ads are ${ads.map((a) => a.code).join(", ")}.`);
    return ad;
  };

  const requireSoundClaims = (claims: Claim[]) => {
    const problems = findClaimProblems(claims, evidence.texts);
    if (problems.length > 0) {
      throw new ToolProblem(`Not saved. Fix these claims and save again:\n${problems.map((p) => `- ${describeProblem(p)}`).join("\n")}`);
    }
  };

  const listAds = defineTool({
    name: "list_ads",
    label: () => "Reading the ad account",
    description:
      "Lists every ad with its latest week of results, the account as a whole, and dated account events such as stock-outs and price changes. Start here. The ad set and its numbers are simulated for this demo; the products are real.",
    input: z.object({}),
    isReadOnly: true,
    run: async () => {
      const [ads, events] = await Promise.all([sources.ads.listAds(), sources.ads.listEvents()]);
      const rows = ads.map((ad) => {
        const latest = summarise(ad.days.slice(-7) as [AdRecord["days"][number]]);
        return `${ad.code} | ${ad.channel} | live since ${day(ad.launchedOn)} | "${ad.headline}" | angle: ${ad.angle} | CTR ${percent(latest.ctr, 2)}, conversion rate ${percent(latest.conversionRate, 2)}, ROAS ${latest.roas?.toFixed(2) ?? "n/a"}x, spend ${money(latest.spendCents)}, frequency ${latest.frequency.toFixed(1)}`;
      });
      const detail = `Latest 7 days to ${day(workspace.asOf)}:\n${rows.join("\n")}`;
      const account = await evidence.add({
        kind: "account", sourceKey: "account", title: "All ads, latest week", detail, url: null, imageUrl: null, data: null,
      });
      const eventLines: string[] = [];
      const eventRefs: string[] = [];
      for (const event of events) {
        const ref = await evidence.add({
          kind: "event", sourceKey: `event:${event.id}`, title: `Account note, ${day(event.date)}`, detail: event.note, url: null, imageUrl: null, data: null,
        });
        eventRefs.push(ref);
        eventLines.push(`[${ref}] ${day(event.date)}: ${event.note}`);
      }
      return {
        text: `[${account}] ${detail}\n\nAccount events:\n${eventLines.join("\n") || "None recorded."}`,
        images: [],
        outcome: `${ads.length} ads, ${events.length} account notes`,
        refs: [account, ...eventRefs],
      };
    },
  });

  const readAdPerformance = defineTool({
    name: "read_ad_performance",
    label: ({ ad }) => `Comparing ${ad} then and now`,
    description:
      "Compares one ad's first settled week with its latest week, and lists weekly figures in between. Falling hook rate and CTR with rising frequency suggest a tired creative. A steady CTR with falling conversion points past the click, to stock, price or the page.",
    input: z.object({ ad: z.string().describe('Ad code, for example "AB-01"') }),
    isReadOnly: true,
    run: async ({ ad: code }) => {
      const ad = await findAd(code);
      const days = daysOf(ad);
      const weeks: string[] = [];
      for (let start = 0; start < days.length; start += 7) {
        const week = summarise(days.slice(start, start + 7) as [AdRecord["days"][number]]);
        weeks.push(`week from ${day(week.from)}: CTR ${percent(week.ctr, 2)}, conversion rate ${percent(week.conversionRate, 2)}, frequency ${week.frequency.toFixed(1)}`);
      }
      const detail = `${describePerformance(ad)}\nWeek by week:\n${weeks.join("\n")}`;
      const ref = await evidence.add({
        kind: "performance", sourceKey: `performance:${ad.code}`, title: `${ad.code} performance`, detail, url: null, imageUrl: null,
        data: { ad: ad.code, ctr: days.map((d) => (d.impressions === 0 ? null : d.clicks / d.impressions)), frequency: days.map((d) => d.frequency) },
      });
      return { text: `[${ref}] ${ad.code}\n${detail}`, images: [], outcome: describePerformance(ad).split("\n").at(-1)!, refs: [ref] };
    },
  });

  const lookAtAd = defineTool({
    name: "look_at_ad",
    label: ({ ad }) => `Looking at ${ad}`,
    description: "Shows you the ad image itself with its copy. Look before judging or replacing any creative.",
    input: z.object({ ad: z.string() }),
    isReadOnly: true,
    run: async ({ ad: code }) => {
      const ad = await findAd(code);
      const image = await readFile(path.join(process.cwd(), "public", ad.imagePath));
      const detail = `Headline: "${ad.headline}". Primary text: "${ad.primaryText}". Angle: ${ad.angle}. Product page: ${ad.productUrl}`;
      const ref = await evidence.add({
        kind: "ad_image", sourceKey: `ad_image:${ad.code}`, title: `${ad.code} as people see it`, detail, url: null, imageUrl: ad.imagePath, data: null,
      });
      return { text: `[${ref}] ${ad.code}. ${detail}`, images: [await forVision(image)], outcome: `“${ad.headline}”`, refs: [ref] };
    },
  });

  const findProducts = defineTool({
    name: "find_products",
    label: ({ query }) => `Searching the store for “${query}”`,
    description: `Searches ${workspace.name}'s real store catalogue: names, prices, stock and descriptions as published on ${day(workspace.importedAt)}. All words must match, so keep queries to one or two words. Any product fact in an ad must come from here.`,
    input: z.object({ query: z.string() }),
    isReadOnly: true,
    run: async ({ query }) => {
      const products = await sources.catalog.search(query, 6);
      const lines: string[] = [];
      const refs: string[] = [];
      for (const product of products) {
        const was = product.compareAtCents && product.compareAtCents > product.priceCents ? ` (was ${money(product.compareAtCents)})` : "";
        const detail = `${money(product.priceCents)}${was}. ${product.available ? "In stock" : "Sold out"}. ${product.description}`;
        const ref = await evidence.add({
          kind: "product", sourceKey: `product:${product.handle}`, title: product.title, detail, url: product.url, imageUrl: product.imageUrl, data: null,
        });
        refs.push(ref);
        lines.push(`[${ref}] ${product.title}. ${detail} ${product.url}`);
      }
      return { text: lines.join("\n") || "No product matches all of those words. Try fewer.", images: [], outcome: `${products.length} products`, refs };
    },
  });

  const saveWebSource = defineTool({
    name: "save_web_source",
    label: ({ url }) => `Checking a quote on ${URL.canParse(url) ? new URL(url).hostname : url}`,
    description:
      "Saves something you found with web search so you can cite it. Give a short passage copied word for word from the page, never a paraphrase and never a search-result summary. The page is opened and the passage is looked for; you are told whether it was there. Prefer what real customers say and what competitors actually publish.",
    input: z.object({
      url: z.string().url(),
      quote: z.string().min(12).max(300).describe("Copied word for word from the page"),
      about: z.string().max(140).describe("Who is speaking and why it matters here"),
    }),
    isReadOnly: true,
    run: async ({ url, quote, about }) => {
      const check = await sources.pages.check(url, quote);
      switch (check.status) {
        case "not_found":
          throw new ToolProblem(`Not saved. The page opened, but that passage is not on it. Copy the words exactly, or use another source.`);
        case "found":
        case "unreachable": {
          const isVerified = check.status === "found";
          const title = isVerified ? check.pageTitle : new URL(url).hostname;
          const ref = await evidence.add({
            kind: "web", sourceKey: `web:${url}#${quote.slice(0, 80)}`, title, detail: `“${quote}” ${about}`, url, imageUrl: null, data: { isVerified },
          });
          return {
            text: isVerified
              ? `[${ref}] Saved. The passage is on the page.`
              : `[${ref}] Saved as unverified: ${check.reason} Readers will see that nobody could confirm it, so do not rest the thesis on it alone.`,
            images: [],
            outcome: isVerified ? `Found on the page: “${quote}”` : `Saved, but the page could not be opened`,
            refs: [ref],
          };
        }
        default:
          return check satisfies never;
      }
    },
  });

  const searchReferences = defineTool({
    name: "search_references",
    label: ({ query }) => `Looking for pictures of “${query}”`,
    description:
      "Finds real photographs on Wikimedia Commons and shows them to you with creator and licence. Search for a scene, a light or a gesture in two to four plain words. Look at each picture critically: most will not fit.",
    input: z.object({ query: z.string().max(80) }),
    isReadOnly: true,
    run: async ({ query }) => {
      const found = await sources.references.search(query, 4);
      const lines: string[] = [];
      const refs: string[] = [];
      const images: ToolImage[] = [];
      for (const reference of found) {
        const response = await fetch(reference.imageUrl, { headers: { "User-Agent": "Throughline/0.1 (visual reference search)" }, signal: AbortSignal.timeout(15_000) });
        if (!response.ok) continue;
        images.push(await forVision(Buffer.from(await response.arrayBuffer())));
        const rights = usageRights(reference.licence);
        const ref = await evidence.add({
          kind: "reference", sourceKey: `reference:${reference.id}`, title: reference.title,
          detail: `Photo by ${reference.creator}. ${reference.licence}: ${RIGHTS_LABEL[rights].meaning}`,
          url: reference.pageUrl, imageUrl: reference.imageUrl,
          data: { creator: reference.creator, licence: reference.licence, licenceUrl: reference.licenceUrl, rights },
        });
        refs.push(ref);
        lines.push(`Picture ${images.length} is [${ref}] ${reference.title}. ${reference.licence}, ${RIGHTS_LABEL[rights].label.toLowerCase()}.`);
      }
      return { text: lines.join("\n") || "Nothing found. Try plainer words.", images, outcome: `${images.length} photographs`, refs };
    },
  });

  const readPastDecisions = defineTool({
    name: "read_past_decisions",
    label: () => "Reading what the team decided before",
    description: "Lists earlier dossiers with what a person approved, sent back or rejected, and their reason. Read it before proposing anything, and do not repeat an idea that was turned down.",
    input: z.object({}),
    isReadOnly: true,
    run: async () => {
      const decisions = await store.listDecisions();
      const lines: string[] = [];
      const refs: string[] = [];
      for (const decision of decisions) {
        const detail = `${decision.kind.replace("_", " ")}: ${decision.note || "no reason given"}`;
        const ref = await evidence.add({
          kind: "decision", sourceKey: `decision:${decision.id}`, title: `Team decision on “${decision.title}”`, detail, url: null, imageUrl: null, data: null,
        });
        refs.push(ref);
        lines.push(`[${ref}] ${day(decision.at)}, “${decision.title}”, thesis: ${decision.thesis}\n  ${detail}`);
      }
      return { text: lines.join("\n") || "No decisions yet. This is the first work for this brand.", images: [], outcome: `${decisions.length} earlier decisions`, refs };
    },
  });

  const saveDiagnosis = defineTool({
    name: "save_diagnosis",
    label: ({ ad }) => `Writing up ${ad}`,
    description: "Records your reading of one ad. Every sentence of reasoning cites evidence, and every figure must appear in what it cites.",
    input: diagnosisSchema,
    isReadOnly: false,
    run: async (diagnosis) => {
      const ad = await findAd(diagnosis.ad);
      requireSoundClaims(diagnosis.reasoning);
      const isTooEarly = readPerformance(daysOf(ad)).status === "too_early";
      if (isTooEarly && diagnosis.verdict !== "too_early") {
        throw new ToolProblem(`${ad.code} has not run long enough to compare. The only honest verdict is too_early.`);
      }
      await store.saveDiagnosis(runId, ad.id, diagnosis);
      return { text: `Saved ${ad.code}.`, images: [], outcome: `${VERDICT_LABEL[diagnosis.verdict]}: ${diagnosis.headline}`, refs: [] };
    },
  });

  const saveDossier = defineTool({
    name: "save_dossier",
    label: ({ title }) => (revisesDossierId ? `Rewriting “${title}”` : `Building the case for “${title}”`),
    description: "Submits one creative idea for a person to review. It is a proposal: nothing is published. Save one dossier per idea.",
    input: dossierSchema,
    isReadOnly: false,
    run: async (dossier) => {
      requireSoundClaims(dossier.proof);
      if (dossier.replacesAd !== null) await findAd(dossier.replacesAd);
      const notPictures = dossier.territory.references.filter((r) => !evidence.isKind(r.evidence, "reference")).map((r) => r.evidence);
      if (notPictures.length > 0) throw new ToolProblem(`Not saved. ${notPictures.join(", ")} did not come from search_references.`);
      const saved = await store.saveDossier(runId, dossier, revisesDossierId);
      return { text: `Submitted as dossier ${saved.number}, version ${saved.version}.`, images: [], outcome: dossier.thesis, refs: [] };
    },
  });

  return [listAds, readAdPerformance, lookAtAd, findProducts, saveWebSource, searchReferences, readPastDecisions, saveDiagnosis, saveDossier];
}
