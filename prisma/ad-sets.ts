import type { Scenario } from "./simulate";

export interface SimulatedAd {
  code: string;
  channel: "meta_feed" | "meta_story";
  headline: string;
  primaryText: string;
  angle: string;
  handle: string;
  launchedOn: string;
  scenario: Scenario;
}

export interface BrandFixture {
  slug: string;
  name: string;
  storeUrl: string;
  positioning: string;
  guardrails: string[];
  asOf: string;
  events: { date: string; note: string }[];
  ads: SimulatedAd[];
}

/**
 * Real brands and real products. The ads, their copy, their results and the account notes
 * are written for this demo and were never run by the brands.
 */
export const BRANDS: BrandFixture[] = [
  {
    slug: "allbirds",
    name: "Allbirds",
    storeUrl: "https://www.allbirds.com",
    positioning: "Everyday shoes and apparel made with natural materials such as merino wool, tree fibre and sugarcane, sold on comfort first.",
    guardrails: [
      "Make no environmental claim unless the product page states it.",
      "Do not name or picture a competitor.",
      "Comfort is shown, not shouted: no superlatives.",
    ],
    asOf: "2026-12-20",
    events: [
      { date: "2026-12-08", note: "Wool Runner Mizzle, Light Grey: most sizes sold out. The ad still points at it." },
      { date: "2026-12-01", note: "Holiday sale started on selected styles. Wool Runner NZ was not included." },
      { date: "2026-12-14", note: "Last order date for delivery before Christmas passed for standard shipping." },
    ],
    ads: [
      { code: "AB-01", channel: "meta_feed", headline: "The original, rethought", primaryText: "Same wool comfort you know, with a more refined shape. Meet the Wool Runner NZ.", angle: "Icon, improved", handle: "womens-wool-runner-nz-shadow-blue-natural-white-sole", launchedOn: "2026-10-05",
        scenario: { dailySpend: 420, hookRate: [0.31, 0.15], ctr: [0.0192, 0.0084], conversionRate: [0.031, 0.029], frequency: [1.4, 4.8], conversionBreak: "gradual" } },
      { code: "AB-02", channel: "meta_feed", headline: "Rain? Walk anyway", primaryText: "Merino wool with a water repellent shield, and grip for slippery streets.", angle: "Bad weather, no fuss", handle: "womens-wool-runner-mizzles-light-grey-natural-white", launchedOn: "2026-10-26",
        scenario: { dailySpend: 310, hookRate: [0.28, 0.27], ctr: [0.0175, 0.0171], conversionRate: [0.034, 0.009], frequency: [1.3, 2.2], conversionBreak: { daysBeforeEnd: 13 } } },
      { code: "AB-03", channel: "meta_feed", headline: "Pack one pair", primaryText: "Tree Runner NZ was designed for all-day wear. Leave the second pair at home.", angle: "Travel light", handle: "womens-tree-runner-nz-blizzard-soft-eucalyptus-blizzard-sole", launchedOn: "2026-11-02",
        scenario: { dailySpend: 260, hookRate: [0.26, 0.255], ctr: [0.0163, 0.0166], conversionRate: [0.029, 0.031], frequency: [1.2, 1.9], conversionBreak: "gradual" } },
      { code: "AB-04", channel: "meta_story", headline: "Court style, commute pace", primaryText: "The Cruiser: a classic court shape, light enough for the whole day.", angle: "Smart enough for work", handle: "mens-cruiser-rugged-beige", launchedOn: "2026-11-05",
        scenario: { dailySpend: 240, hookRate: [0.29, 0.225], ctr: [0.0158, 0.0121], conversionRate: [0.026, 0.026], frequency: [1.3, 3.2], conversionBreak: "gradual" } },
      { code: "AB-05", channel: "meta_feed", headline: "No laces. No plans", primaryText: "Slip on, head out. Light hemp canvas made for warm days on repeat.", angle: "Lazy summer", handle: "mens-cruiser-canvas-slip-on-sea-spray-natural-white-sole", launchedOn: "2026-09-21",
        scenario: { dailySpend: 90, hookRate: [0.27, 0.2], ctr: [0.0181, 0.0092], conversionRate: [0.028, 0.012], frequency: [1.3, 1.6], conversionBreak: "gradual" } },
      { code: "AB-06", channel: "meta_story", headline: "For days that change their mind", primaryText: "Dasher NZ. Fast when you want. Comfortable always.", angle: "Spontaneous days", handle: "mens-dasher-nz-light-burnt-olive", launchedOn: "2026-12-12",
        scenario: { dailySpend: 180, hookRate: [0.33, 0.33], ctr: [0.0202, 0.0202], conversionRate: [0.024, 0.024], frequency: [1.1, 1.4], conversionBreak: "gradual" } },
    ],
  },
  {
    slug: "fellow",
    name: "Fellow",
    storeUrl: "https://fellowproducts.com",
    positioning: "Design-led coffee gear for people who want better coffee at home: kettles, grinders, brewers and an espresso machine.",
    guardrails: [
      "Do not promise café quality without saying how the product gets there.",
      "Refurbished products are always called Rebrew and never passed off as new.",
      "Never mock beginners or instant coffee drinkers.",
    ],
    asOf: "2026-12-20",
    events: [
      { date: "2026-12-10", note: "Holiday Scene Carter mug sold out. The ad is still live." },
      { date: "2026-12-14", note: "Last order date for delivery before Christmas passed for standard shipping." },
    ],
    ads: [
      { code: "FE-01", channel: "meta_feed", headline: "A slower pour, on purpose", primaryText: "Stagg EKG, now as a Rebrew: refurbished, tested, ready to pour.", angle: "Ritual and calm", handle: "refurbished-stagg-ekg-electric-kettle", launchedOn: "2026-09-28",
        scenario: { dailySpend: 380, hookRate: [0.34, 0.17], ctr: [0.0184, 0.0079], conversionRate: [0.022, 0.0205], frequency: [1.4, 5.1], conversionBreak: "gradual" } },
      { code: "FE-02", channel: "meta_feed", headline: "Good coffee, minus the homework", primaryText: "Aiden brews a single cup or a full carafe. This Rebrew is refurbished and backed for a year.", angle: "Automatic, still good", handle: "rebrew-aiden-precision-coffee-maker", launchedOn: "2026-10-30",
        scenario: { dailySpend: 340, hookRate: [0.27, 0.27], ctr: [0.0149, 0.0152], conversionRate: [0.013, 0.0138], frequency: [1.2, 2.0], conversionBreak: "gradual" } },
      { code: "FE-03", channel: "meta_story", headline: "Espresso without the nerves", primaryText: "Series 1 guides you from the first shot, then gets out of the way.", angle: "Confidence for beginners", handle: "espresso-series-1", launchedOn: "2026-10-18",
        scenario: { dailySpend: 520, hookRate: [0.36, 0.27], ctr: [0.0171, 0.0128], conversionRate: [0.0042, 0.0041], frequency: [1.3, 3.4], conversionBreak: "gradual" } },
      { code: "FE-04", channel: "meta_feed", headline: "One grinder, everyone's coffee", primaryText: "Cappuccino at eight, pour-over at three. Opus 2 has a setting for both.", angle: "A house of different tastes", handle: "opus-2-conical-burr-grinder", launchedOn: "2026-11-09",
        scenario: { dailySpend: 290, hookRate: [0.25, 0.26], ctr: [0.0138, 0.0144], conversionRate: [0.017, 0.018], frequency: [1.2, 1.8], conversionBreak: "gradual" } },
      { code: "FE-05", channel: "meta_feed", headline: "A small holiday, 16 oz at a time", primaryText: "The Holiday Scene Carter. A limited run of our travel mug.", angle: "Gift for the commuter", handle: "holiday-scene-carter", launchedOn: "2026-11-16",
        scenario: { dailySpend: 160, hookRate: [0.3, 0.3], ctr: [0.0211, 0.0205], conversionRate: [0.041, 0.004], frequency: [1.2, 2.1], conversionBreak: { daysBeforeEnd: 11 } } },
    ],
  },
];
