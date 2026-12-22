import type { AdDayMetrics } from "../src/modules/creative/domain/performance";

/** What happens to a simulated ad over its life. Each number is the value at launch and today. */
export interface Scenario {
  dailySpend: number;
  hookRate: [number, number];
  ctr: [number, number];
  conversionRate: [number, number];
  frequency: [number, number];
  /** When the conversion rate changes: gradually, or on one day. */
  conversionBreak: "gradual" | { daysBeforeEnd: number };
}

function seededRandom(seed: string) {
  let state = [...seed].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY_MS = 86_400_000;
const CPM_DOLLARS = 13;

/** Same seed, same numbers, so the demo account never changes between machines. */
export function simulateDays(seed: string, launchedOn: Date, asOf: Date, orderValueCents: number, scenario: Scenario): AdDayMetrics[] {
  const random = seededRandom(seed);
  const wobble = (size: number) => 1 + (random() - 0.5) * 2 * size;
  const total = Math.round((asOf.getTime() - launchedOn.getTime()) / DAY_MS) + 1;

  return Array.from({ length: total }, (_, index) => {
    const age = total === 1 ? 0 : index / (total - 1);
    // Creatives hold for a while and then slide, so the curve is S-shaped rather than straight.
    const wear = 1 / (1 + Math.exp(-9 * (age - 0.55)));
    const at = ([start, end]: [number, number], progress: number) => start + (end - start) * progress;
    const isBroken = scenario.conversionBreak !== "gradual" && index >= total - scenario.conversionBreak.daysBeforeEnd;
    const conversionProgress = scenario.conversionBreak === "gradual" ? wear : Number(isBroken);

    const spendCents = Math.round(scenario.dailySpend * 100 * wobble(0.12));
    const impressions = Math.round((spendCents / 100 / (CPM_DOLLARS * wobble(0.08))) * 1000);
    const clicks = Math.round(impressions * at(scenario.ctr, wear) * wobble(0.07));
    const expected = clicks * at(scenario.conversionRate, conversionProgress) * wobble(0.15);
    const purchases = Math.floor(expected) + Number(random() < expected % 1);
    return {
      date: new Date(launchedOn.getTime() + index * DAY_MS),
      spendCents,
      impressions,
      hooks: Math.round(impressions * at(scenario.hookRate, wear) * wobble(0.05)),
      clicks,
      purchases,
      revenueCents: Math.round(purchases * orderValueCents * wobble(0.06)),
      frequency: Number((at(scenario.frequency, age) * wobble(0.03)).toFixed(2)),
    };
  });
}
