const NOT_AVAILABLE = "n/a";

export const percent = (value: number | null, digits = 1) =>
  value === null ? NOT_AVAILABLE : `${(value * 100).toFixed(digits)}%`;

export const signedPercent = (value: number | null) =>
  value === null ? NOT_AVAILABLE : `${value > 0 ? "+" : ""}${Math.round(value * 100)}%`;

export const money = (cents: number | null) =>
  cents === null
    ? NOT_AVAILABLE
    : (cents / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: cents >= 100_000 ? 0 : 2,
      });

export const count = (value: number) => value.toLocaleString("en-US");

export const day = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
