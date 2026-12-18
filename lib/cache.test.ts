import { it, expect } from "vitest";
import {
  append,
  fork,
  initial,
  refs,
  release,
  packing,
  mapping,
  quantize,
  reuse,
  prefix,
} from "./cache";
it("counts projected positions", () => {
  expect(reuse(6, 4)).toMatchObject({ full: 30, cached: 9 });
});
it("rounds independent tails", () =>
  expect(packing([5, 7, 9], 4)).toMatchObject({ waste: 7, blocks: 7 }));
it("does not reuse matching suffixes", () =>
  expect(prefix("a b c d e f", "a b x d e f", 2)).toMatchObject({
    shared: 1,
    physical: 5,
  }));
it("isolates writes and reuses released slots", () => {
  const both = fork(initial);
  expect(refs(both, 1)).toBe(2);
  const split = append(both, "B", "X");
  expect(split.pool).toEqual(["ABCD", "EF", "EFX"]);
  expect(refs(split, 0)).toBe(2);
  const one = release(split, "A");
  expect(refs(one, 1)).toBe(0);
  expect(append(append(one, "B", "Y"), "B", "Z").tables.B).toEqual([0, 2, 1]);
  expect(initial.pool[1]).toBe("EF");
});
it("shares grouped heads", () => {
  expect(mapping(8, 2, 4096)).toEqual({
    ids: [0, 0, 0, 0, 1, 1, 1, 1],
    bytes: 4194304,
    ratio: 4,
  });
  expect(() => mapping(8, 3, 1)).toThrow();
});
it("handles zeros and rounding", () => {
  expect(quantize([0, 0], 4).mae).toBe(0);
  expect(quantize([-7, 1.2, 7], 4).mae).toBeCloseTo(0.2 / 3);
});
