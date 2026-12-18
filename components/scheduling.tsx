import { useState, useEffect, useRef } from "react";
import { batch, chunks, limits, route, transfer } from "../lib/scheduling";
const configs = [
  [
    ["Work (GFLOP)", 300, 60, 1200, 60],
    ["Traffic (GB)", 4, 1, 12, 1],
  ],
  [
    ["C arrival tick", 2, 0, 8, 1],
    ["A length", 6, 2, 8, 1],
  ],
  [
    ["C arrival tick", 2, 0, 8, 1],
    ["A length", 6, 2, 8, 1],
  ],
  [
    ["Prompt tokens", 12, 4, 24, 1],
    ["Chunk cap", 4, 1, 12, 1],
    ["Budget", 6, 2, 12, 1],
  ],
  [
    ["Prompt tokens", 12, 4, 24, 1],
    ["Budget", 6, 2, 12, 1],
    ["Chunk cap", 4, 1, 12, 1],
  ],
  [
    ["Positions", 4096, 512, 16384, 512],
    ["Link (GB/s)", 25, 5, 100, 5],
    ["Setup (ms)", 1, 0, 10, 1],
  ],
  [
    ["A prefix tokens", 768, 0, 960, 64],
    ["A queue (ms)", 12, 0, 48, 1],
  ],
] as const;
function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(...rows.map((r) => r[1]));
  return (
    <>
      {rows.map(([name, n]) => (
        <div className="timebar" key={name}>
          {name}
          <b>{n.toFixed(2)} ms</b>
          <progress aria-label={name} max={max} value={n} />
        </div>
      ))}
    </>
  );
}
export function Scheduling({ i }: { i: number }) {
  const config = configs[i - 19],
    defaults = config.map((x) => Number(x[1]));
  const [values, set] = useState(defaults),
    [live, policy] = useState(i === 21),
    [tick, seek] = useState(0),
    [play, start] = useState(false),
    [speed, rate] = useState(1);
  const [a, b, c] = values,
    isBatch = i === 20 || i === 21,
    isChunk = i === 22 || i === 23;
  const run = isBatch ? batch(live, a, b) : null,
    budget = i === 22 ? c : b,
    cap = i === 22 ? b : c,
    work = isChunk ? chunks(a, budget, cap, 2) : null;
  const timeline = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = timeline.current;
    const item = el?.children[tick] as HTMLElement | undefined;
    if (el && item)
      el.scrollLeft = item.offsetLeft - (el.clientWidth - item.offsetWidth) / 2;
  }, [tick]);
  const count = run?.frames.length ?? work?.frames.length ?? 1;
  const stop = (v = 0) => {
    seek(v);
    start(false);
  };
  useEffect(() => {
    if (!play) return;
    const timer = setTimeout(() => {
      seek(tick + 1);
      if (tick + 2 >= count) start(false);
    }, 850 / speed);
    return () => clearTimeout(timer);
  }, [play, count, tick, speed]);
  const l = limits(a, b),
    x = transfer(a, b, c ?? 0),
    r = route(a, b);
  return (
    <section className="lab plan">
      <div className="row">
        <small>SYSTEMS LAB</small>
        <button
          onClick={() => {
            stop();
            set(defaults);
            policy(i === 21);
            rate(1);
          }}
        >
          ↺ Reset
        </button>
      </div>
      {run && (
        <div className="flex gap-2 mt-4">
          {["Static", "Continuous"].map((s, j) => (
            <button
              key={s}
              aria-pressed={live === !!j}
              onClick={() => {
                policy(!!j);
                stop();
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="params">
        {config.map(([name, , min, max, step], j) => (
          <label key={name}>
            {name}
            <strong>{values[j]}</strong>
            <input
              aria-label={name}
              type="range"
              min={min}
              max={max}
              step={step}
              value={values[j]}
              onChange={(e) => {
                stop();
                set(values.map((v, k) => (k === j ? +e.target.value : v)));
              }}
            />
          </label>
        ))}
      </div>
      {run && (
        <>
          <p>
            Decode only · A and B arrive at 0, D at 3. B and D need two rounds
            each, C needs three. Ties use alphabetical order.
          </p>
          <div ref={timeline} className="timeline">
            {run.frames.map(({ slots }, j) => (
              <button
                key={j}
                aria-label={
                  "Tick " +
                  j +
                  " lanes " +
                  slots.map((s) => s || "idle").join(" and ")
                }
                aria-pressed={tick === j}
                onClick={() => stop(j)}
              >
                {j}
                {slots.map((s, k) => (
                  <span key={k} data-job={s}>
                    {s || "–"}
                  </span>
                ))}
              </button>
            ))}
          </div>
          <output>
            Tick {tick} · Waiting: {run.frames[tick].queue.join(", ") || "none"}
          </output>
          <p>
            Top and bottom rows are decode slots. A dash marks an idle slot.
            Select a tick to inspect its queue.
          </p>
        </>
      )}
      {work && (
        <>
          <p>
            Two decode streams run for four rounds. Each consumes one slot
            before the prompt is scheduled.
          </p>
          <div ref={timeline} className="timeline">
            {work.frames.map((frame, j) => (
              <button
                key={j}
                aria-pressed={tick === j}
                aria-label={
                  "Round " +
                  (j + 1) +
                  " with " +
                  frame.prefill +
                  " prompt positions"
                }
                onClick={() => stop(j)}
              >
                {j + 1}
                {Array.from({ length: budget }, (_, k) => (
                  <span
                    className="unit"
                    key={k}
                    data-job={
                      k < frame.decode
                        ? "B"
                        : k < frame.decode + frame.prefill
                          ? "A"
                          : ""
                    }
                  />
                ))}
              </button>
            ))}
          </div>
          <output>
            Round {tick + 1} · {work.frames[tick].decode} decode +{" "}
            {work.frames[tick].prefill} prefill · {work.frames[tick].left}{" "}
            prompt left
          </output>
          <p>
            Blue = decode · Mint = prefill · Gray = unused. Each column is one
            round. Select it to inspect.
          </p>
        </>
      )}
      {(run || work) && (
        <>
          <div className="flex gap-2 flex-wrap">
            <button disabled={!tick} onClick={() => stop(tick - 1)}>
              Back
            </button>
            <button
              onClick={() => {
                if (tick === count - 1) seek(0);
                start(!play);
              }}
            >
              {play ? "Pause" : tick === count - 1 ? "Replay" : "Play"}
            </button>
            <button
              disabled={tick === count - 1}
              onClick={() => stop(tick + 1)}
            >
              Step
            </button>
            <select
              aria-label="Speed"
              value={speed}
              onChange={(e) => rate(+e.target.value)}
            >
              {[0.5, 1, 2].map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
            </select>
          </div>
          <div className="summaryline">
            {run ? (
              <>
                Full run · {count} rounds · {(run.util * 100).toFixed(1)}% slot
                occupancy · {(run.tokens / count).toFixed(2)} aggregate
                tokens/round
              </>
            ) : (
              <>
                Prompt ready after {work?.ready} rounds · {count} rounds overall
              </>
            )}
          </div>
          <p>
            Illustrative schedule. Rounds have no fixed wall-clock duration.
            Cache capacity is assumed sufficient.
          </p>
        </>
      )}
      {i === 19 && (
        <>
          <Bars
            rows={[
              ["Arithmetic", l.math],
              ["Memory reads", l.read],
            ]}
          />
          <output>
            {l.bound} · at least {l.ms.toFixed(2)} ms
          </output>
          <p>Ideal overlap at 300 TFLOP/s and 2 TB/s. Decimal units.</p>
        </>
      )}
      {i === 24 && (
        <>
          <Bars
            rows={[
              ["Wire time", x.wire],
              ["Setup", c],
            ]}
          />
          <output>
            {x.bytes / 2 ** 20} MiB · {x.total.toFixed(2)} ms handoff
          </output>
          <p>
            32 layers × 8 KV heads × 128 features × FP16, keys and values. No
            overlap or compression.
          </p>
        </>
      )}
      {i === 25 && (
        <>
          <Bars
            rows={[
              ["A · queue + warm prefill", r.a],
              ["B · queue + cold prefill", r.b],
            ]}
          />
          <output>
            {r.choice} · {Math.abs(r.a - r.b).toFixed(2)} ms difference
          </output>
          <p>
            A waits {b} ms and processes {1024 - a} positions. B waits 4 ms and
            processes 1,024. Both process 32 positions/ms in this example.
          </p>
        </>
      )}
    </section>
  );
}
