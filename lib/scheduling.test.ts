import { it, expect } from "vitest";
import { batch, chunks, route, transfer, limits } from "./scheduling";
it("holds static lanes until the slowest finishes", () => {
  const s = batch(false);
  expect(s.frames).toHaveLength(9);
  expect(s.frames[2]).toEqual({ slots: ["A", ""], queue: ["C"] });
});
it("admits work at boundaries without changing the token count", () => {
  const s = batch(true);
  expect(s.frames).toHaveLength(7);
  expect(s.frames[2].slots).toEqual(["A", "C"]);
  expect(s.frames.flatMap((x) => x.slots).filter(Boolean)).toHaveLength(13);
});
it("respects arrival and FIFO order", () => {
  const s = batch(true, 5);
  expect(s.frames[2].slots[1]).toBe("");
  expect(s.frames[3].slots[1]).toBe("D");
  expect(s.frames[5].slots[1]).toBe("C");
});
it("conserves both work types under budget", () => {
  for (let b = 2; b <= 12; b++) {
    const s = chunks(12, b, 4, 2);
    expect(s.frames.every((x) => x.decode + x.prefill <= b)).toBe(true);
    expect(s.frames.reduce((n, x) => n + x.prefill + x.decode, 0)).toBe(20);
  }
  expect(chunks(12, 2, 4, 2).ready).toBe(10);
});
it("converts binary payload to decimal bandwidth", () =>
  expect(transfer(4096, 25, 1).total).toBeCloseTo(22.47484));
it("trades locality for queueing", () => {
  expect(route(768, 28).choice).toBe("Tie");
  expect(route(768, 29).choice).toBe("Worker B");
});
it("compares time floors", () => expect(limits(300, 2).bound).toBe("Balanced"));
