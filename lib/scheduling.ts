import { memory } from "./models";
export function batch(continuous: boolean, arrival = 2, long = 6) {
  const jobs = [
    { name: "A", at: 0, left: long },
    { name: "B", at: 0, left: 2 },
    { name: "C", at: arrival, left: 3 },
    { name: "D", at: 3, left: 2 },
  ].sort((a, b) => a.at - b.at);
  const lanes: ((typeof jobs)[number] | undefined)[] = [undefined, undefined];
  const frames: { slots: string[]; queue: string[] }[] = [];
  while (jobs.length || lanes.some(Boolean)) {
    const tick = frames.length;
    if (continuous || !lanes.some(Boolean)) {
      for (let j = 0; j < 2; j++)
        if (!lanes[j] && jobs.length && jobs[0].at <= tick)
          lanes[j] = jobs.shift();
    }
    frames.push({
      slots: lanes.map((x) => x?.name ?? ""),
      queue: jobs.filter((x) => x.at <= tick).map((x) => x.name),
    });
    lanes.forEach((x, j) => {
      if (x && --x.left === 0) lanes[j] = undefined;
    });
  }
  const tokens = long + 7;
  return { frames, tokens, util: tokens / (2 * frames.length) };
}
export function chunks(
  prompt: number,
  budget: number,
  cap: number,
  streams: number,
) {
  if (budget < streams || budget < 1 || cap < 1)
    throw Error("Insufficient capacity");
  const frames: { decode: number; prefill: number; left: number }[] = [];
  let left = prompt;
  while (left > 0 || frames.length < 4) {
    const decode = frames.length < 4 ? streams : 0,
      prefill = Math.min(left, cap, budget - decode);
    left -= prefill;
    frames.push({ decode, prefill, left });
  }
  return { frames, ready: frames.findIndex((f) => !f.left) + 1 };
}
export function transfer(tokens: number, gbps: number, overhead: number) {
  const bytes = memory(tokens, 32, 8, 128, 2, 1);
  const wire = bytes / 1e6 / gbps;
  return { bytes, wire, total: wire + overhead };
}
export function route(hit: number, queue: number) {
  const a = queue + (1024 - hit) / 32,
    b = 4 + 1024 / 32;
  return { a, b, choice: a === b ? "Tie" : a < b ? "Worker A" : "Worker B" };
}
export function limits(gflops: number, gb: number) {
  const math = gflops / 300,
    read = gb / 2;
  return {
    math,
    read,
    ms: Math.max(math, read),
    bound:
      math === read
        ? "Balanced"
        : math > read
          ? "Compute bound"
          : "Memory bound",
  };
}
