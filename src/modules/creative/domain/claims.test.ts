import { expect, test } from "vitest";
import { findClaimProblems, findSupport } from "./claims";

const evidence = new Map([
  ["E1", "AB-01 performance\nCTR 1.92%, purchases 1,204, spend $2,940, CTR -53.2%, ROAS 2.41x"],
  ["E2", "A review\n“They ran small on me”"],
]);
const problems = (text: string, refs: string[]) => findClaimProblems([{ text, evidence: refs }], evidence).map((p) => p.kind);

test("accepts a figure at the precision the claim uses", () => {
  expect(problems("CTR fell 53% to a ROAS of 2.4x on $2,940.", ["E1"])).toEqual([]);
});

test("rejects a figure the cited evidence does not show", () => {
  expect(problems("CTR fell 61%.", ["E1"])).toEqual(["unsupported_figures"]);
});

test("rejects a real figure cited to the wrong evidence", () => {
  expect(problems("1,204 people bought.", ["E2"])).toEqual(["unsupported_figures"]);
});

test("rejects evidence that was never collected", () => {
  expect(problems("Buyers say sizing is off.", ["E2", "E9"])).toEqual(["unknown_evidence"]);
});

test("does not treat ad codes, dates or years as figures", () => {
  expect(problems("AB-77 has slipped since 8 December 2026.", ["E2"])).toEqual([]);
});

test("does not accept the same number in a different unit", () => {
  expect(problems("They paid $2.41.", ["E1"])).toEqual(["unsupported_figures"]);
});

test("points at the figures and words a claim repeats, and at nothing else", () => {
  const marked = (claim: string, text: string) => findSupport(claim, text).map(({ start, end }) => text.slice(start, end));
  expect(marked("CTR fell to 1.92% on $2,940.", evidence.get("E1")!)).toEqual(["1.92%", "$2,940"]);
  expect(marked("Frequency was 1.7.", "CTR 1.70%, frequency 1.7")).toEqual(["1.7"]);
  expect(marked('One buyer said "they ran small on me".', evidence.get("E2")!)).toEqual(["They ran small on me"]);
});
