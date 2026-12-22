export interface AdDayMetrics {
  date: Date;
  spendCents: number;
  impressions: number;
  /** People who watched or paused for 3 seconds. */
  hooks: number;
  clicks: number;
  purchases: number;
  revenueCents: number;
  frequency: number;
}

/** Rates are null when their denominator is zero: "no clicks yet" is not a 0% conversion rate. */
export interface WindowMetrics {
  from: Date;
  to: Date;
  spendCents: number;
  impressions: number;
  clicks: number;
  purchases: number;
  hookRate: number | null;
  ctr: number | null;
  conversionRate: number | null;
  costPerPurchaseCents: number | null;
  roas: number | null;
  frequency: number;
}

export type PerformanceReading =
  | { status: "too_early"; daysLive: number; daysNeeded: number; soFar: WindowMetrics }
  | { status: "comparable"; daysLive: number; baseline: WindowMetrics; recent: WindowMetrics };

/** Ad platforms are still finding an audience in the first days, so they are left out of the baseline. */
const LEARNING_DAYS = 3;
const WINDOW_DAYS = 7;
const DAYS_NEEDED = LEARNING_DAYS + WINDOW_DAYS * 2;

const ratio = (part: number, whole: number) => (whole === 0 ? null : part / whole);

export function summarise(days: readonly [AdDayMetrics, ...AdDayMetrics[]]): WindowMetrics {
  const sum = (key: Exclude<keyof AdDayMetrics, "date">) => days.reduce((total, day) => total + day[key], 0);
  const impressions = sum("impressions");
  const clicks = sum("clicks");
  const purchases = sum("purchases");
  const spendCents = sum("spendCents");
  return {
    from: days[0].date,
    to: days[days.length - 1]!.date,
    spendCents,
    impressions,
    clicks,
    purchases,
    hookRate: ratio(sum("hooks"), impressions),
    ctr: ratio(clicks, impressions),
    conversionRate: ratio(purchases, clicks),
    costPerPurchaseCents: ratio(spendCents, purchases),
    roas: ratio(sum("revenueCents"), spendCents),
    frequency: sum("frequency") / days.length,
  };
}

/** Compares the ad's first settled week with its latest week. It reports numbers; the agent decides what they mean. */
export function readPerformance(days: readonly [AdDayMetrics, ...AdDayMetrics[]]): PerformanceReading {
  const daysLive = days.length;
  if (daysLive < DAYS_NEEDED) {
    return { status: "too_early", daysLive, daysNeeded: DAYS_NEEDED, soFar: summarise(days) };
  }
  const baseline = days.slice(LEARNING_DAYS, LEARNING_DAYS + WINDOW_DAYS) as [AdDayMetrics, ...AdDayMetrics[]];
  const recent = days.slice(-WINDOW_DAYS) as [AdDayMetrics, ...AdDayMetrics[]];
  return { status: "comparable", daysLive, baseline: summarise(baseline), recent: summarise(recent) };
}

/** Relative change, or null when there is nothing to compare. */
export function change(from: number | null, to: number | null): number | null {
  return from === null || to === null || from === 0 ? null : to / from - 1;
}
