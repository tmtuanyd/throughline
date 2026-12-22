import type { AdDayMetrics } from "../domain/performance";

/**
 * Everything the agent can look at comes through these ports. To connect a real account,
 * implement a port and swap it in `sources/index.ts`; no agent or UI code changes.
 */
export interface AdAccountSource {
  listAds(): Promise<AdRecord[]>;
  listEvents(): Promise<{ id: string; date: Date; note: string }[]>;
}

export interface AdRecord {
  id: string;
  code: string;
  channel: string;
  headline: string;
  primaryText: string;
  angle: string;
  productUrl: string;
  imagePath: string;
  launchedOn: Date;
  days: AdDayMetrics[];
}

export interface CatalogSource {
  search(query: string, limit: number): Promise<CatalogProduct[]>;
}

export interface CatalogProduct {
  handle: string;
  title: string;
  type: string;
  priceCents: number;
  compareAtCents: number | null;
  available: boolean;
  description: string;
  imageUrl: string | null;
  url: string;
}

export interface VisualReferenceSource {
  search(query: string, limit: number): Promise<VisualReference[]>;
  load(imageUrl: string): Promise<Buffer>;
}

export interface VisualReference {
  id: string;
  title: string;
  creator: string;
  licence: string;
  licenceUrl: string | null;
  pageUrl: string;
  imageUrl: string;
}

export interface QuoteCheckSource {
  check(url: string, quote: string): Promise<QuoteCheck>;
}

export type QuoteCheck =
  | { status: "found"; pageTitle: string }
  | { status: "not_found"; pageTitle: string }
  | { status: "unreachable"; reason: string };
