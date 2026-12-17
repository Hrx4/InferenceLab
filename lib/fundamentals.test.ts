import { it, expect } from "vitest";
import {
  encode,
  distribution,
  sample,
  scores,
  generate,
  head,
} from "./fundamentals";
it("preserves spaces and Unicode", () => {
  const s = "cat sat🐈";
  expect(encode(s, true).map((t) => t.piece)).toEqual([
    "cat",
    " ",
    "sat",
    "🐈",
  ]);
  expect(encode(s, false)).toHaveLength(8);
});
it("filters before renormalizing", () => {
  expect(distribution(scores, 1, 1, 1)).toEqual([1, 0, 0, 0, 0]);
  expect(distribution([1, 1, 1], 1, 3, 0.6)).toEqual([0.5, 0.5, 0]);
  expect(sample([0.5, 0.5], 0.5)).toBe(1);
});
it("is invariant to common shifts", () =>
  expect(distribution([2, 1], 1, 2, 1)).toEqual(
    distribution([200, 199], 1, 2, 1),
  ));
it("replays the same prefix", () => {
  expect(generate(0, 8, 42).history.slice(0, 3)).toEqual(
    generate(0, 2, 42).history,
  );
  expect(generate(4, 2, 42).history).toEqual([4]);
});
it("uniform attention and residual", () => {
  expect(head(0, 1).mixed).toBeCloseTo(2 / 3);
  expect(head(0, 1).hidden).toBeCloseTo(1);
});
