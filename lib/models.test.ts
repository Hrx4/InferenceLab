import { test, expect } from "vitest";
import {
  memory,
  allocate,
  softmax,
  attention,
  generation,
  roof,
} from "./models";
test("binary memory", () =>
  expect(memory(4096, 32, 8, 128, 2, 1)).toBe(2 ** 29));
test("tail allocation", () => {
  expect(allocate(4, 4)).toHaveLength(1);
  expect(allocate(5, 4)[1]).toEqual({ id: 2, used: 1 });
});
test("stable probability", () => {
  expect(softmax([900, 900])).toEqual([0.5, 0.5]);
  expect(attention(true, 1)[0]).toEqual([1, 0, 0, 0, 0, 0]);
});
test("first sample", () => expect(generation(6, 4, 1).cached).toBe(6));
test("ceilings", () =>
  expect([roof(60, 2, 300), roof(200, 2, 300)]).toEqual([120, 300]));
