import { expect, test } from "vitest";
import { allowsCatalogueImport } from "./shopify";

test("allows a store that only blocks its cart", () => {
  expect(allowsCatalogueImport("User-agent: *\nDisallow: /cart\nDisallow: /recommendations/products")).toBe(true);
});

test("refuses a store that blocks its products, or everything", () => {
  expect(allowsCatalogueImport("User-agent: *\nDisallow: /products.json")).toBe(false);
  expect(allowsCatalogueImport("User-agent: *\nDisallow: /")).toBe(false);
});

test("ignores rules written for another crawler", () => {
  expect(allowsCatalogueImport("User-agent: badbot\nDisallow: /\n\nUser-agent: *\nDisallow: /cart")).toBe(true);
});

test("refuses a store that sets its own terms for agents", () => {
  expect(allowsCatalogueImport("# Agents must:\n# - Identify themselves\nUser-agent: *\nDisallow: /cart")).toBe(false);
});
