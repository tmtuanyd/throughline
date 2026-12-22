import { expect, test } from "vitest";
import { type AdDayMetrics, readPerformance } from "./performance";

const days = (length: number, clicksOn: (index: number) => number) =>
  Array.from({ length }, (_, index): AdDayMetrics => ({
    date: new Date(Date.UTC(2026, 9, 1 + index)),
    spendCents: 1000, impressions: 1000, hooks: 300, clicks: clicksOn(index), purchases: 0, revenueCents: 0, frequency: 1,
  })) as [AdDayMetrics, ...AdDayMetrics[]];

test("compares the first settled week with the latest week, leaving out the learning days", () => {
  const reading = readPerformance(days(20, (index) => (index < 3 ? 500 : index < 10 ? 20 : index < 13 ? 700 : 10)));
  if (reading.status !== "comparable") throw new Error("expected a comparison");
  expect(reading.baseline.ctr).toBe(0.02);
  expect(reading.recent.ctr).toBe(0.01);
});

test("needs 17 days before it will compare", () => {
  expect(readPerformance(days(16, () => 10)).status).toBe("too_early");
  expect(readPerformance(days(17, () => 10)).status).toBe("comparable");
});

test("a rate with nothing to divide by is unknown, not zero", () => {
  const reading = readPerformance(days(17, () => 0));
  if (reading.status !== "comparable") throw new Error("expected a comparison");
  expect(reading.recent.ctr).toBe(0);
  expect(reading.recent.conversionRate).toBeNull();
  expect(reading.recent.costPerPurchaseCents).toBeNull();
});
