import { batch, chunks, transfer, limits, route } from "../lib/scheduling";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { encode, head, distribution, sample } from "../lib/fundamentals";
import { allocate, attention, memory, roof } from "../lib/models";
import {
  prefix,
  packing,
  quantize,
  initial,
  fork,
  append,
  refs,
  mapping,
} from "../lib/cache";
import type { lessons } from "../lib/course";
type Slug = (typeof lessons)[number][0];
const green = "var(--mint)",
  blue = "var(--cache)",
  purple = "var(--mem)",
  gray = "var(--sub)",
  ink = "var(--text)";
function label(
  x: number,
  y: number,
  text: string | number,
  c = gray,
  size = 15,
) {
  return (
    <text
      x={x}
      y={y}
      fill={c}
      fontSize={size}
      textAnchor="middle"
      dominantBaseline="middle"
    >
      {text}
    </text>
  );
}
function box(
  x: number,
  y: number,
  w: number,
  text: string | number,
  c = green,
) {
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - 17}
        width={w}
        height={34}
        rx={7}
        fill="var(--panel)"
      />
      <rect
        x={x - w / 2}
        y={y - 17}
        width={w}
        height={34}
        rx={7}
        fill={c}
        fillOpacity=".1"
        stroke={c}
      />
      {label(x, y + 1, text, c, 16)}
    </g>
  );
}
function link(x: number, y: number, u: number, v: number, c = blue, width = 2) {
  return (
    <path
      d={`M${x} ${y} C${x} ${(y + v) / 2} ${u} ${(y + v) / 2} ${u} ${v}`}
      stroke={c}
      fill="none"
      strokeWidth={width}
      strokeOpacity=".78"
    />
  );
}
function many(n: number, draw: (i: number) => React.ReactNode) {
  return Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);
}
function scene(slug: Slug, t: number) {
  switch (slug) {
    case "static-batching":
    case "continuous-batching": {
      const live = slug === "continuous-batching",
        m = batch(live),
        tick = [0, 2, 6][t];
      return {
        tabs: ["Start", "Tick 2", "Tick 6"],
        caption:
          "At tick " +
          tick +
          " the queue contains " +
          (m.frames[tick].queue.join(", ") || "no waiting requests") +
          ". " +
          (live
            ? "New arrivals can take the next free slot."
            : "A new group can start only after the previous group finishes."),
        drawing: (
          <>
            {label(230, 20, live ? "Continuous admission" : "Fixed cohorts")}
            {many(m.frames.length, (j) => {
              const x = 230 + (j - (m.frames.length - 1) / 2) * 48;
              return (
                <g opacity={j === tick ? 1 : 0.64}>
                  {j === tick && (
                    <rect
                      x={x - 23}
                      y="39"
                      width="46"
                      height="146"
                      rx="8"
                      fill={green}
                      fillOpacity=".14"
                      stroke={green}
                    />
                  )}
                  {label(x, 59, j, ink)}
                  {many(2, (k) => {
                    const s = m.frames[j].slots[k];
                    return box(
                      x,
                      97 + 46 * k,
                      38,
                      s || "–",
                      s === "A"
                        ? green
                        : s === "B"
                          ? blue
                          : s === "C"
                            ? purple
                            : s === "D"
                              ? ink
                              : gray,
                    );
                  })}
                </g>
              );
            })}
          </>
        ),
      };
    }
    case "token-budgets":
    case "chunked-prefill": {
      const budget = slug === "token-budgets",
        b = budget ? [2, 4, 6][t] : 6,
        cap = budget ? 4 : [2, 4, 6][t],
        m = chunks(12, b, cap, 2);
      return {
        tabs: budget
          ? ["Budget 2", "Budget 4", "Budget 6"]
          : ["Cap 2", "Cap 4", "Cap 6"],
        caption:
          "The prompt finishes in round " +
          m.ready +
          ". Blue slots serve existing streams. Mint slots process the incoming prompt. Empty slots remain unused.",
        drawing: (
          <>
            {label(230, 18, "Rounds →")}
            {many(m.frames.length, (j) => {
              const x = 230 + (j - (m.frames.length - 1) / 2) * 42,
                f = m.frames[j];
              return (
                <>
                  {label(x, 48, j + 1)}
                  {many(b, (k) => (
                    <rect
                      x={x - 17}
                      y={63 + k * 22}
                      width="34"
                      height="18"
                      rx="4"
                      fill={
                        k < f.decode
                          ? blue
                          : k < f.decode + f.prefill
                            ? green
                            : gray
                      }
                      opacity={k < f.decode + f.prefill ? 1 : 0.18}
                    />
                  ))}
                </>
              );
            })}
          </>
        ),
      };
    }
    case "disaggregation": {
      const speed = [10, 25, 50][t],
        m = transfer(4096, speed, 1);
      return {
        tabs: ["10 GB/s", "25 GB/s", "50 GB/s"],
        caption:
          "Moving 512 MiB takes " +
          m.wire.toFixed(2) +
          " ms on the link. With setup, the handoff takes " +
          m.total.toFixed(2) +
          " ms.",
        drawing: (
          <>
            {box(74, 55, 120, "Prefill", blue)}
            {box(386, 55, 120, "Decode", green)}
            {label(230, 50, "→ KV cache →", purple)}
            {label(230, 107, "Transfer time · ms")}
            {many(3, (j) => (
              <rect
                key={j}
                x={32 + j * 194}
                y="134"
                width="1"
                height="26"
                fill={gray}
              />
            ))}
            <rect
              x="32"
              y="139"
              width={(m.wire * 388) / 60}
              height="16"
              fill={purple}
            />
            {many(3, (j) => label(32 + j * 194, 180, j * 30))}
          </>
        ),
      };
    }
    case "prefix-routing":
    case "bottlenecks": {
      const routing = slug === "prefix-routing",
        queue = [12, 28, 40][t],
        r = route(768, queue),
        m = limits(300, [4, 2, 1][t]),
        v = routing ? [r.a, r.b] : [m.read, m.math],
        scale = routing ? 6 : 144;
      return {
        tabs: routing
          ? ["12 ms wait", "28 ms wait", "40 ms wait"]
          : ["4 GB", "2 GB", "1 GB"],
        caption: routing
          ? "Worker A has 768 cached positions. " +
            (r.a === r.b
              ? "The two paths take equal time."
              : r.choice + " has the shorter estimated wait plus prefill.")
          : "The longer bar sets the ideal time floor of " +
            m.ms +
            " ms. " +
            m.bound +
            ".",
        drawing: (
          <>
            {many(2, (j) => (
              <>
                {label(
                  230,
                  29 + j * 91,
                  (routing ? ["Warm A", "Cold B"] : ["Memory", "Compute"])[j] +
                    " · " +
                    v[j] +
                    " ms",
                  ink,
                )}
                <rect
                  x="50"
                  y={52 + j * 91}
                  width="360"
                  height="29"
                  rx="5"
                  fill={gray}
                  opacity=".15"
                />
                <rect
                  x="50"
                  y={52 + j * 91}
                  width={v[j] * scale}
                  height="29"
                  rx="5"
                  fill={j ? green : blue}
                />
                {routing && (
                  <rect
                    x="50"
                    y={52 + j * 91}
                    width={(j ? 4 : queue) * scale}
                    height="29"
                    rx="4"
                    fill={purple}
                  />
                )}
              </>
            ))}
            {routing && label(230, 191, "Purple = queue time", purple, 14)}
          </>
        ),
      };
    }
    case "tokens": {
      const parts = encode("cat cats", true),
        k = [0, 2, 3][t],
        token = parts[k];
      return {
        tabs: ["First cat", "Second cat", "Suffix s"],
        caption:
          k === 3
            ? "The suffix has its own ID and embedding. It adds another position to the sequence."
            : "Both occurrences of “cat” point to row 1. Compare their values before attention adds context.",
        drawing: (
          <>
            {many(4, (j) =>
              box(
                80 + j * 100,
                32,
                82,
                parts[j].piece === " " ? "space" : parts[j].piece,
                j === k ? green : gray,
              ),
            )}
            {link(80 + k * 100, 49, 230, 84, green)}
            {box(230, 101, 126, "ID " + token.id, blue)}
            {many(4, (j) => (
              <>
                {link(230, 118, 68 + j * 108, 155, purple)}
                {box(68 + j * 108, 172, 94, token.vector[j].toFixed(2), purple)}
              </>
            ))}
          </>
        ),
      };
    }
    case "forward": {
      const m = head(0, 0);
      return {
        tabs: ["Mix values", "Add update", "Project"],
        caption: [
          "Equal attention weights average 2, −1 and 1. Their mean is 0.67.",
          "The residual carries 0.67 forward. Adding half its positive value gives 1.",
          "The same hidden state is multiplied by +1 and −1 to produce two competing scores.",
        ][t],
        drawing: (
          <>
            {many(3, (j) => (
              <>
                {box(92 + 138 * j, 30, 90, m.values[j], blue)}
                {link(92 + j * 138, 47, 230, 84)}
              </>
            ))}
            {box(230, 101, 150, "Mix " + m.mixed.toFixed(2))}
            {t > 0 && (
              <>
                {link(155, 101, 64, 153, green)}
                {box(64, 170, 100, "FFN +⅓")}
                {link(114, 170, 174, 170, green)}
                {box(230, 170, 112, "State " + m.hidden, green)}
              </>
            )}
            {t === 2 &&
              many(2, (j) => (
                <>
                  {link(286, 170, 354, 117 + 58 * j, purple)}
                  {box(396, 117 + 58 * j, 84, j ? "−1" : "+1", purple)}
                </>
              ))}
          </>
        ),
      };
    }
    case "generation":
    case "prefill":
    case "cache-basics": {
      const words = ["the", "cat", "sat", "on", "the", "mat"],
        n = 3 + t;
      return {
        tabs: ["Prefill", "Decode 1", "Decode 2"],
        caption:
          slug === "cache-basics"
            ? [
                "Both paths project all three prompt positions once.",
                "The cache supplies three positions. Only “on” needs fresh projections.",
                "Five positions contribute to attention, but just one needs new keys and values.",
              ][t]
            : [
                "Process all three prompt positions together. The final position predicts “on”.",
                "Feed “on” back as input. The model can now predict “the”.",
                "“mat” is visible as a prediction. It has yet to enter the cache.",
              ][t],
        drawing: (
          <>
            {label(230, 20, "Input positions")}
            {many(n, (j) => (
              <>
                {box(
                  46 + j * 73,
                  56,
                  65,
                  words[j],
                  t && j < n - 1 ? blue : green,
                )}
                {link(
                  46 + j * 73,
                  73,
                  46 + j * 73,
                  104,
                  t && j < n - 1 ? blue : green,
                )}
                {box(
                  46 + j * 73,
                  121,
                  65,
                  t && j < n - 1 ? "reuse" : "new",
                  t && j < n - 1 ? blue : green,
                )}
              </>
            ))}
            {link(46 + (n - 1) * 73, 138, 46 + n * 73, 152, purple)}
            {box(46 + n * 73, 169, 65, words[n], purple)}
            {label(110, 178, "Next prediction →", purple)}
          </>
        ),
      };
    }
    case "qkv":
    case "attention": {
      const a = slug === "attention",
        n = a ? 6 : 3,
        q = [0, 2, -2][t],
        m = head(q, 0),
        row = [0, 2, 5][t],
        weights = a ? attention(true, 1)[row] : m.weights;
      return {
        tabs: a
          ? ["Query 1", "Query 3", "Query 6"]
          : ["Query 0", "Query +2", "Query −2"],
        caption: a
          ? "Query " +
            (row + 1) +
            " can read " +
            (row + 1) +
            " positions. Crosses mark future tokens. Thicker lines carry more attention."
          : "Each key receives a weight. Multiplying those weights by the values 2, −1 and 1 gives " +
            m.mixed.toFixed(2) +
            ".",
        drawing: (
          <>
            {box(230, 29, 135, a ? "Q" + (row + 1) : "q = " + q)}
            {many(n, (j) => {
              const x = 230 + (j - (n - 1) / 2) * (a ? 74 : 140),
                w = weights[j],
                off = a && j > row;
              return (
                <>
                  {!off && link(230, 46, x, 116, blue, 1 + w * 12)}
                  {box(
                    x,
                    133,
                    a ? 62 : 108,
                    a ? "K" + (j + 1) : "Key " + m.keys[j],
                    off ? gray : blue,
                  )}
                  {label(
                    x,
                    174,
                    off ? "×" : (w * 100).toFixed(1) + "%",
                    off ? gray : green,
                  )}
                </>
              );
            })}
          </>
        ),
      };
    }
    case "logits":
    case "sampling": {
      const raw = slug === "logits",
        z = raw
          ? [
              [2, 1, 0],
              [102, 101, 100],
              [1, 1, 0],
            ][t]
          : [2, 1, 0],
        p = distribution(z, 1, raw ? 3 : [3, 2, 1][t], 1),
        u = 0.7,
        k = sample(p, u);
      return {
        tabs: raw
          ? ["Original", "Shift +100", "Tie leaders"]
          : ["All tokens", "Top 2", "Greedy"],
        caption: raw
          ? [
              "The score gaps determine each token’s share of the strip.",
              "All scores went up by 100. The relative shares stayed exactly the same.",
              "Equal scores give the first two choices equal probability.",
            ][t]
          : "The marker stays at 70%. It lands on “" +
            ["cat", "sat", "on"][k] +
            "” after the remaining choices are normalized.",
        drawing: (
          <>
            {many(3, (j) => {
              const c = [green, blue, purple][j],
                x = 20 + p.slice(0, j).reduce((s, v) => s + 420 * v, 0),
                w = p[j] * 420;
              return (
                <>
                  {box(
                    90 + j * 140,
                    35,
                    122,
                    ["cat", "sat", "on"][j] + " · " + z[j],
                    p[j] ? c : gray,
                  )}
                  {label(90 + j * 140, 78, (100 * p[j]).toFixed(1) + "%", c)}
                  {w > 0 && (
                    <>
                      <path
                        d={`M${90 + j * 140} 92 L${x} 123 h${w} Z`}
                        fill={c}
                        opacity=".2"
                      />
                      <rect x={x} y={123} height={31} width={w} fill={c} />
                    </>
                  )}
                </>
              );
            })}
            {!raw && (
              <>
                <path d="M314 110v54" stroke={ink} strokeWidth="3" />
                {label(314, 182, "u = 0.70", ink)}
              </>
            )}
          </>
        ),
      };
    }

    case "paged": {
      const blocks = allocate(11, 4),
        id = blocks[t].id;
      return {
        tabs: ["Token 2", "Token 6", "Token 10"],
        caption:
          "Logical block " +
          t +
          " maps to physical block " +
          id +
          ". Offset 2 lands in slot " +
          (id * 4 + 2) +
          ". The token order stays intact even when memory is scattered.",
        drawing: (
          <>
            {label(230, 17, "Logical sequence")}
            {many(3, (j) => (
              <>
                {box(
                  92 + j * 138,
                  53,
                  118,
                  "L" + j + " · " + 4 * j + "–" + Math.min(10, 4 * j + 3),
                  j === t ? green : gray,
                )}
                {link(
                  92 + j * 138,
                  70,
                  41 + 54 * blocks[j].id,
                  130,
                  j === t ? green : gray,
                  j === t ? 5 : 1,
                )}
              </>
            ))}
            {many(8, (j) =>
              box(
                41 + j * 54,
                147,
                46,
                "P" + j,
                id === j
                  ? green
                  : blocks.some((b) => b.id === j)
                    ? purple
                    : gray,
              ),
            )}
            {label(230, 187, "Physical GPU blocks")}
          </>
        ),
      };
    }
    case "prefix": {
      const m = prefix(
        "A B C D E F",
        ["A B C D G H", "A B C D E F", "X B C D E F"][t],
        2,
      );
      return {
        tabs: ["Shared start", "Exact match", "New start"],
        caption:
          m.shared +
          " shared blocks · " +
          m.physical +
          " physical blocks. " +
          (t === 2
            ? "A change at the start invalidates every later match."
            : "Lines that meet at the same block represent shared storage."),
        drawing: (
          <>
            {many(2, (r) =>
              many(3, (j) => {
                const b = m.rows[r][j],
                  x = 35 + 78 * (r * 3 + j);
                return (
                  <>
                    {link(
                      x,
                      60,
                      230 + (b.id - (m.physical - 1) / 2) * 74,
                      133,
                      b.refs === 2 ? blue : purple,
                    )}
                    {box(x, 43, 62, b.tokens.join(""), r ? green : blue)}
                  </>
                );
              }),
            )}
            {label(122, 13, "Request A")}
            {label(359, 13, "Request B")}
            {many(m.physical, (j) =>
              box(
                230 + (j - (m.physical - 1) / 2) * 74,
                150,
                60,
                "P" + j,
                j < m.shared ? blue : purple,
              ),
            )}
            {label(230, 188, "Physical storage")}
          </>
        ),
      };
    }
    case "copy-on-write": {
      const both = fork(initial),
        s = [initial, both, append(both, "B", "X")][t];
      return {
        tabs: ["Original", "Fork", "Write X"],
        caption: [
          "A owns two blocks. The second still has room for two tokens.",
          "Both tables reference the same blocks. No token data was copied.",
          "Only B’s tail is copied. A keeps EF while B gets EFX. The full ABCD block remains shared.",
        ][t],
        drawing: (
          <>
            {many(Object.keys(s.tables).length, (j) => {
              const key = j ? "B" : "A";
              return (
                <>
                  {box(
                    130 + j * 200,
                    33,
                    135,
                    "Branch " + key,
                    j ? green : blue,
                  )}
                  {s.tables[key].map((id) => (
                    <g key={id}>
                      {link(
                        130 + j * 200,
                        50,
                        90 + 140 * id,
                        126,
                        j ? green : blue,
                        3,
                      )}
                    </g>
                  ))}
                </>
              );
            })}
            {many(s.pool.length, (j) => (
              <>
                {box(90 + 140 * j, 143, 119, s.pool[j].padEnd(4, "_"), purple)}
                {label(90 + 140 * j, 181, "refs " + refs(s, j))}
              </>
            ))}
          </>
        ),
      };
    }
    case "mha":
    case "gqa":
    case "mqa": {
      const k = [8, 2, 1][t],
        m = mapping(8, k, 4096);
      return {
        tabs: ["MHA", "GQA", "MQA"],
        caption:
          "Eight query heads read " +
          k +
          " KV " +
          (k === 1 ? "pair" : "pairs") +
          ". At 4,096 positions, width 128 and two bytes per value, this layer uses " +
          m.bytes / 2 ** 20 +
          " MiB.",
        drawing: (
          <>
            {label(230, 16, "Query heads")}
            {many(8, (j) => (
              <>
                {box(41 + 54 * j, 51, 45, "Q" + j, blue)}
                {link(
                  41 + 54 * j,
                  68,
                  230 + (m.ids[j] - (k - 1) / 2) * (k === 8 ? 54 : 200),
                  130,
                  purple,
                  2.5,
                )}
              </>
            ))}
            {many(k, (j) =>
              box(
                230 + (j - (k - 1) / 2) * (k === 8 ? 54 : 200),
                147,
                k === 8 ? 48 : 115,
                "KV" + j,
                purple,
              ),
            )}
            {label(230, 187, "Stored keys and values")}
          </>
        ),
      };
    }
    case "fragmentation":
    case "kv-cache": {
      const frag = slug === "fragmentation",
        size = [4, 2, 8][t],
        m = packing([5, 7, 9], size),
        n = [4, 8, 8][t],
        batch = t === 2 ? 2 : 1;
      return {
        tabs: frag
          ? ["4 slots", "2 slots", "8 slots"]
          : ["2K tokens", "4K tokens", "2 × 4K"],
        caption: frag
          ? m.waste +
            " empty slots across " +
            m.blocks +
            " blocks. Each outlined group is allocated as a unit."
          : "Each square represents 512 positions. Keys and values together occupy " +
            memory(n * 512, 32, 8, 128, 2, batch) / 2 ** 30 +
            " GiB across 32 layers with eight KV heads of width 128 in FP16.",
        drawing: frag ? (
          <>
            {many(3, (j) => {
              const row = m.rows[j],
                y = 43 + 57 * j;
              return (
                <>
                  {label(29, y, "R" + (j + 1))}
                  {many(row.slots / size, (b) => (
                    <rect
                      x={57 + b * size * 24}
                      y={y - 21}
                      width={size * 24 - 2}
                      height="42"
                      rx="5"
                      stroke={purple}
                      fill="none"
                    />
                  ))}
                  {many(row.slots, (k) => (
                    <rect
                      x={61 + k * 24}
                      y={y - 14}
                      width={14}
                      height={28}
                      fill={k < row.n ? blue : gray}
                      opacity={k < row.n ? 0.85 : 0.2}
                    />
                  ))}
                </>
              );
            })}
          </>
        ) : (
          <>
            {many(batch, (j) => (
              <>
                {label(55, 53 + j * 94, "Seq " + (j + 1))}
                {many(8, (k) => (
                  <>
                    {many(2, (r) => (
                      <rect
                        x={103 + k * 42}
                        y={19 + j * 94 + r * 37}
                        width={36}
                        height={31}
                        rx="5"
                        fill={k < n ? (r ? purple : blue) : gray}
                        opacity={k < n ? 0.8 : 0.15}
                      />
                    ))}
                    {label(89, 35 + j * 94, "K", blue)}
                    {label(89, 72 + j * 94, "V", purple)}
                  </>
                ))}
              </>
            ))}
          </>
        ),
      };
    }
    case "kv-quantization": {
      const bits = t === 2 ? 8 : 4,
        m = quantize([0.2, -0.4, 0.7, 1.2, -1.8, 2.4, -3, t ? 14 : 7], bits);
      return {
        tabs: ["4-bit", "Outlier", "8-bit"],
        caption:
          "Step size " +
          m.scale.toFixed(3) +
          ". " +
          [
            "A value of 1.2 rounds to 1.",
            "A larger maximum doubles the spacing. Small values collapse to zero.",
            "More levels bring the reconstructed values closer to the originals.",
          ][t],
        drawing: (
          <>
            {label(230, 18, "Original", blue)}
            {label(230, 184, "Reconstructed", purple)}
            {many(6, (j) => {
              const v = m.values[j],
                x = 40 + 76 * j;
              return (
                <>
                  {box(x, 55, 69, v.x, blue)}
                  {link(x, 72, x, 128, gray, 1)}
                  {box(x, 145, 69, v.restored.toFixed(2), purple)}
                </>
              );
            })}
            <rect x="137" y="85" width="186" height="30" fill="var(--bg)" />
            {label(
              230,
              100,
              "Max " + (t ? 14 : 7) + " · " + bits + " bits",
              ink,
            )}
          </>
        ),
      };
    }
    case "roofline": {
      const i = [60, 150, 240][t],
        r = roof(i, 2, 300);
      return {
        tabs: ["60 FLOP/B", "150 FLOP/B", "240 FLOP/B"],
        caption:
          "At 2 TB/s and " +
          i +
          " FLOP per byte, the bandwidth limit is " +
          2 * i +
          " TFLOP/s. The lower of the two ceilings is " +
          r +
          " TFLOP/s.",
        drawing: (
          <>
            {many(2, (j) => (
              <>
                {label(
                  230,
                  23 + 91 * j,
                  (j
                    ? "Arithmetic peak · 300"
                    : "Bandwidth ceiling · " + i * 2) + " TFLOP/s",
                )}
                {
                  <rect
                    x={30}
                    y={43 + j * 91}
                    width={(j ? 300 : 2 * i) * 0.8}
                    height={30}
                    rx={5}
                    fill={j ? green : blue}
                  />
                }
              </>
            ))}
            <path
              d={`M${30 + r * 0.8} 37v138`}
              stroke={ink}
              strokeDasharray="4 3"
              strokeWidth="2"
            />
          </>
        ),
      };
    }
  }
}
export function Visual({ slug }: { slug: Slug }) {
  const [t, set] = useState(slug === "gqa" ? 1 : slug === "mqa" ? 2 : 0),
    reduce = useReducedMotion(),
    { tabs, caption, drawing } = scene(slug, t);
  return (
    <figure className="concept" id="visual">
      <div className="vbar">
        <small>VISUAL WALKTHROUGH</small>
        <div>
          {tabs.map((name, j) => (
            <button key={j} aria-pressed={j === t} onClick={() => set(j)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <motion.svg
        key={t}
        viewBox="0 0 460 204"
        role="img"
        aria-label={tabs[t] + ". " + caption}
        initial={reduce ? false : { opacity: 0.6 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
      >
        {drawing}
      </motion.svg>
      <figcaption aria-live="polite">{caption}</figcaption>
    </figure>
  );
}
