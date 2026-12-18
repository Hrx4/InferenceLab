"use client";
import { useState, useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { scaleLinear } from "d3-scale";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ReferenceDot,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { attention, allocate, roof, memory, generation } from "../lib/models";
const defaults = [
  [6, 4],
  [1, 1],
  [4096, 32, 8, 128, 2, 1],
  [11, 4],
  [60, 2, 300],
];
import { Scheduling } from "./scheduling";
import { MemoryLab } from "./memory";
import { Fundamentals } from "./fundamentals";
export default function Lab({ i }: { i: number }) {
  if (i >= 19) return <Scheduling i={i} />;
  if (i >= 11) return <MemoryLab i={i} />;
  return i >= 5 ? <Fundamentals i={i} /> : <Core i={i} />;
}
function Core({ i }: { i: number }) {
  const reduced = useReducedMotion();
  const [values, set] = useState(defaults[i]),
    [a, b, c, d, e, f] = values,
    [t, step] = useState(0),
    [playing, play] = useState(false),
    [speed, rate] = useState(1),
    [cell, pick] = useState(14);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      step(t + 1);
      if (t + 1 >= b) play(false);
    }, 900 / speed);
    return () => clearTimeout(timer);
  }, [t, playing, b, speed]);
  function range(k: number, label: string, min: number, max: number, by = 1) {
    return (
      <label>
        {label} <strong>{values[k]}</strong>
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={by}
          value={values[k]}
          onChange={(ev) => {
            const v = [...values];
            v[k] = +ev.target.value;
            if (i === 3) v[0] = Math.min(v[0], 8 * v[1]);
            set(v);
            step(0);
            play(false);
          }}
        />
      </label>
    );
  }
  const seq = generation(a, b, t),
    matrix = attention(!!b, a),
    bytes = memory(a, b, c, d, e, f),
    blocks = allocate(a, b),
    r = roof(a, b, c),
    color = scaleLinear([0, 1], ["#172436", "#63ebc0"]);
  return (
    <section className="lab">
      <div className="row">
        <small>INTERACTIVE MODEL</small>
        <button
          onClick={() => {
            play(false);
            step(0);
            set(defaults[i]);
            rate(1);
            pick(14);
          }}
        >
          ↺ Reset
        </button>
      </div>
      {i === 0 ? (
        <>
          <div className="params">
            {range(0, "Prompt tokens", 1, 16)}
            {range(1, "Output tokens", 1, 12)}
          </div>
          <p>Prompt → generated tokens</p>
          <div className="blocks">
            {Array.from({ length: a + b }, (_, j) => (
              <motion.span
                transition={{ duration: reduced ? 0 : 0.18 }}
                key={j}
                animate={{ opacity: j < a || j < a + t ? 1 : 0.28 }}
                className={j < a ? "cache" : j < a + t ? "hot" : ""}
              >
                {j < a ? "P" + (j + 1) : "Y" + (j - a + 1)}
              </motion.span>
            ))}
          </div>
          <output>
            {!t ? "Ready" : t === 1 ? "Prefill" : "Decode " + seq.rounds} ·{" "}
            {seq.cached} cached · {seq.generated} generated
          </output>
          <div className="flex flex-wrap gap-2">
            <button
              disabled={!t}
              onClick={() => {
                play(false);
                step(t - 1);
              }}
            >
              Back
            </button>
            <button
              onClick={() => {
                if (t === b) step(0);
                play(!playing);
              }}
            >
              {playing ? "Pause" : t === b ? "Replay" : "Play"}
            </button>
            <button
              disabled={t === b}
              onClick={() => {
                play(false);
                step(t + 1);
              }}
            >
              Step
            </button>
            <select
              aria-label="Speed"
              value={speed}
              onChange={(ev) => rate(+ev.target.value)}
            >
              {[0.5, 1, 2].map((x) => (
                <option value={x} key={x}>
                  {x}×
                </option>
              ))}
            </select>
          </div>
          <p>
            One sequence, no speculative decoding. Steps represent forward
            passes, independent of wall time.
          </p>
        </>
      ) : i === 1 ? (
        <>
          {range(0, "Score temperature", 0.1, 3, 0.1)}
          <label>
            <input
              type="checkbox"
              checked={!!b}
              onChange={() => set([a, 1 - b])}
            />{" "}
            Causal mask
          </label>
          <p>Queries ↓ · Keys → · Select a weight (%)</p>
          <div className="matrix">
            {matrix.flat().map((v, j) => (
              <button
                key={j}
                aria-pressed={cell === j}
                style={{
                  background: color(v),
                  color: v > 0.48 ? "#071514" : "white",
                }}
                onClick={() => pick(j)}
              >
                {b && j % 6 > Math.floor(j / 6) ? "×" : (v * 100).toFixed(0)}
              </button>
            ))}
          </div>
          <output>
            Q{Math.floor(cell / 6) + 1} → K{(cell % 6) + 1} ·{" "}
            {(matrix.flat()[cell] * 100).toFixed(3)}%
          </output>
          <p>
            Fixed synthetic scores. × indicates a forbidden key. Rounded zeros
            can be small positive probabilities.
          </p>
        </>
      ) : i === 2 ? (
        <>
          <div className="params">
            {range(0, "Tokens per sequence", 256, 32768, 256)}
            {range(1, "Layers", 1, 96)}
            {range(2, "KV heads", 1, 64)}
            {range(3, "Head width", 32, 256, 32)}
            {range(4, "Bytes per value", 1, 4)}
            {range(5, "Batch size", 1, 32)}
          </div>
          <output>
            {(bytes / 2 ** 30).toPrecision(4)} GiB ·{" "}
            {(bytes / 1e9).toPrecision(4)} GB
          </output>
          <progress value={Math.min(80, bytes / 2 ** 30)} max="80" />
          <p>
            {((100 * bytes) / 2 ** 30 / 80).toPrecision(3)}% of an illustrative
            80 GiB budget. Equal lengths, no sharing, weights, allocator
            overhead or quantization metadata.
          </p>
        </>
      ) : i === 3 ? (
        <>
          <div className="params">
            {range(0, "Tokens", 1, b * 8)}
            {range(1, "Block size", 1, 8)}
          </div>
          <p>Logical → physical block IDs</p>
          <div className="blocks">
            {blocks.map((v, j) => (
              <span key={j} className="cache">
                L{j} → P{v.id}
              </span>
            ))}
          </div>
          <p>Physical pool · filled slots / capacity</p>
          <div className="blocks">
            {Array.from({ length: 8 }, (_, j) => {
              const v = blocks.find((x) => x.id === j);
              return (
                <span className={v ? "mem" : ""} key={j}>
                  P{j} · {v?.used || 0}/{b}
                </span>
              );
            })}
          </div>
          <output>
            {8 - blocks.length} free blocks · {blocks.length * b - a} unused
            allocated slots
          </output>
          <p>
            One sequence with a fixed free-list order. Reducing length releases
            trailing blocks.
          </p>
        </>
      ) : (
        <>
          <div className="params">
            {range(0, "Intensity (FLOP/B)", 1, 600)}
            {range(1, "Bandwidth (TB/s)", 1, 5)}
            {range(2, "Peak (TFLOP/s)", 50, 600, 10)}
          </div>
          <p>TFLOP/s ↑ · FLOP/byte →</p>
          <ResponsiveContainer width="100%" height={240} minWidth={0}>
            <LineChart
              data={[
                { x: 0, y: 0 },
                { x: c / b, y: c },
                { x: 600, y: c },
              ]}
              margin={{ top: 14, right: 20 }}
            >
              <CartesianGrid stroke="var(--border)" />
              <XAxis
                stroke="var(--sub)"
                type="number"
                dataKey="x"
                domain={[0, 600]}
              />
              <YAxis stroke="var(--sub)" domain={[0, 600]} />
              <Line
                dataKey="y"
                isAnimationActive={false}
                stroke="var(--mint)"
                strokeWidth={3}
                dot={false}
              />
              <ReferenceDot x={a} y={r} r={6} fill="#a68aff" />
            </LineChart>
          </ResponsiveContainer>
          <output>
            {r} TFLOP/s ·{" "}
            {a * b === c
              ? "Balanced"
              : a * b < c
                ? "Memory bound"
                : "Compute bound"}
          </output>
          <p>
            Ridge at {(c / b).toFixed(1)} FLOP/B. Ideal peak rates using decimal
            units, no measured timings.
          </p>
        </>
      )}
    </section>
  );
}
