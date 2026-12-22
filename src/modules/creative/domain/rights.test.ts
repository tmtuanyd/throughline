import { expect, test } from "vitest";
import { usageRights } from "./rights";

test.each([
  ["CC0", "free_to_use"],
  ["Public domain", "free_to_use"],
  ["CC BY 4.0", "credit_required"],
  ["CC BY-SA 3.0", "share_alike"],
  ["CC BY-NC 2.0", "reference_only"],
  ["CC BY-ND 4.0", "reference_only"],
  ["GFDL", "reference_only"],
  ["No licence stated", "reference_only"],
])("%s is %s", (licence, rights) => {
  expect(usageRights(licence)).toBe(rights);
});
