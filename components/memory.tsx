import { useState } from "react";
import {
  append,
  release,
  refs,
  initial,
  fork,
  prefix,
  packing,
  reuse,
  quantize,
  mapping,
} from "../lib/cache";
function Slider({
  name,
  value,
  set,
  min = 1,
  max = 16,
}: {
  name: string;
  value: number;
  set: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label>
      {name}
      <strong>{value}</strong>
      <input
        type="range"
        aria-label={name}
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
function Choice({
  name,
  items,
  value,
  set,
}: {
  name: string;
  items: number[];
  value: number;
  set: (v: number) => void;
}) {
  return (
    <label>
      {name}{" "}
      <select
        aria-label={name}
        value={value}
        onChange={(e) => set(+e.target.value)}
      >
        {items.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </label>
  );
}
function Replay() {
  const [p, promptSize] = useState(6),
    [n, count] = useState(4),
    m = reuse(p, n);
  return (
    <>
      <div className="params">
        <Slider name="Input tokens" value={p} set={promptSize} />
        <Slider name="Outputs" value={n} set={count} max={8} />
      </div>
      <p>Positions projected per pass · replay above, cached below</p>
      {m.passes.map((v, i) => (
        <div key={i} className="trace">
          <span>#{i + 1}</span>
          <div>
            <progress aria-label="Replay" max={p + n - 1} value={v.full} />
            <progress aria-label="Cached" max={p + n - 1} value={v.cached} />
          </div>
          {v.full} / {v.cached}
        </div>
      ))}
      <output>
        {m.full} → {m.cached} projections · {m.full - m.cached} saved
      </output>
      <p>
        One layer, ordinary decoding. Counts exclude attention reads and are not
        timings.
      </p>
    </>
  );
}
function Fragment() {
  const [lens, lengths] = useState([5, 7, 9]),
    [size, resize] = useState(4),
    m = packing(lens, size);
  return (
    <>
      <Choice
        name="Block size"
        items={[1, 2, 4, 8]}
        value={size}
        set={resize}
      />
      {m.rows.map(({ n, slots }, i) => (
        <div key={i}>
          <Slider
            name={"Request " + (i + 1)}
            value={n}
            set={(v) => lengths(lens.map((x, j) => (i === j ? v : x)))}
          />
          <div className="blocks">
            {Array.from({ length: slots / size }, (_, j) => (
              <span className="slots" key={j}>
                {Array.from({ length: size }, (_, k) => (
                  <i key={k} className={j * size + k < n ? "filled" : ""} />
                ))}
              </span>
            ))}
          </div>
        </div>
      ))}
      <output>
        {m.waste} unused slots · {m.blocks} blocks ·{" "}
        {((m.waste * 100) / m.slots).toFixed(1)}% waste
      </output>
      <p>
        Each outline groups a private block. Filled squares represent occupied
        positions.
      </p>
    </>
  );
}
function Prefix() {
  const [texts, edit] = useState([
      "find the item in blue box now",
      "find the item in red box please",
    ]),
    [s, size] = useState(2),
    m = prefix(texts[0], texts[1], s);
  return (
    <>
      <Choice name="Block size" value={s} set={size} items={[1, 2, 3, 4]} />
      {m.rows.map((row, j) => (
        <div key={j}>
          <label>
            Prompt {j ? "B" : "A"}
            <input
              className="prompt"
              maxLength={90}
              value={texts[j]}
              onChange={(e) =>
                edit(texts.map((x, i) => (i === j ? e.target.value : x)))
              }
            />
          </label>
          <div className="blocks">
            {row.map((b) => (
              <span key={b.id} className={b.refs === 2 ? "cache" : "mem"}>
                P{b.id} · {b.tokens.join(" ")} · ×{b.refs}
              </span>
            ))}
          </div>
        </div>
      ))}
      <output>
        {m.shared} shared blocks · {m.skipped} reusable positions · {m.physical}{" "}
        physical blocks
      </output>
      <p>
        Whitespace separates toy tokens. Blue ×2 means two owners. Only full
        blocks with identical histories are shared.
      </p>
    </>
  );
}
function Copy() {
  const [state, update] = useState(initial);
  return (
    <>
      <p>Logical tables · four slots per block</p>
      {Object.entries(state.tables).map(([key, ids]) => (
        <div className="branch" key={key}>
          <b>
            {key} → {ids.map((x) => "P" + x).join(" · ")}
          </b>
          <div className="flex gap-2 flex-wrap">
            <button
              disabled={
                ids.length >= 4 && state.pool[ids[ids.length - 1]].length === 4
              }
              onClick={() =>
                update(append(state, key, key === "A" ? "Y" : "X"))
              }
            >
              Append to {key}
            </button>
            <button onClick={() => update(release(state, key))}>
              Release {key}
            </button>
          </div>
        </div>
      ))}
      {state.tables.A && !state.tables.B && (
        <button onClick={() => update(fork(state))}>Fork A into B</button>
      )}
      <p>Physical pool · owner counts</p>
      <div className="blocks">
        {state.pool.map((x, id) => {
          const n = refs(state, id);
          return (
            <span className={n > 1 ? "cache" : n ? "mem" : ""} key={id}>
              P{id} · {n ? x.padEnd(4, "_") : "free"} · ×{n}
            </span>
          );
        })}
      </div>
      <output>
        {state.pool.filter((_, i) => refs(state, i) > 0).length} live blocks ·{" "}
        {Object.keys(state.tables).length} branches
      </output>
      <p>
        Append Y to A or X to B. Each branch holds at most 16 tokens. Reset
        restores A after release.
      </p>
    </>
  );
}
function Heads({ i }: { i: number }) {
  const [q, queries] = useState(8),
    [groups, group] = useState(2),
    [tokens, count] = useState(4096),
    k = i === 15 ? q : i === 17 ? 1 : groups,
    m = mapping(q, k, tokens);
  return (
    <>
      <div className="params">
        <Choice
          name="Queries"
          items={[4, 8, 16]}
          value={q}
          set={(v) => {
            queries(v);
            group(Math.min(groups, v / 2));
          }}
        />
        {i === 16 && (
          <Choice
            name="KV heads"
            items={[2, 4, 8].filter((x) => x < q)}
            value={groups}
            set={group}
          />
        )}
        <Choice
          name="Positions"
          items={[1024, 2048, 4096, 8192]}
          value={tokens}
          set={count}
        />
      </div>
      <p>Query heads → stored key and value pairs</p>
      {Array.from({ length: k }, (_, j) => (
        <div key={j} className="headrow">
          <div className="blocks">
            {m.ids.map((x, h) =>
              x === j ? (
                <span className="cache" key={h}>
                  Q{h}
                </span>
              ) : null,
            )}
          </div>
          <span>→ KV{j}</span>
        </div>
      ))}
      <output>
        {m.bytes / 2 ** 20} MiB · {m.ratio} queries per KV head
      </output>
      <p>
        One layer, 128 features per head, two bytes per feature. Independent
        heads would use {(m.bytes * m.ratio) / 2 ** 20} MiB.
      </p>
    </>
  );
}
function Precision() {
  const [bits, set] = useState(4),
    [peak, change] = useState(7),
    m = quantize([0.2, -0.4, 0.7, 1.2, -1.8, 2.4, -3, peak], bits);
  return (
    <>
      <div className="params">
        <Choice name="Bits" items={[4, 8]} value={bits} set={set} />
        <Slider name="Last value" min={3} max={14} value={peak} set={change} />
      </div>
      <div className="qtable">
        <b>Input</b>
        <b>Code</b>
        <b>Restored</b>
        <b>Error</b>
      </div>
      {m.values.map((v, j) => (
        <div className="qtable" key={j}>
          <span>{v.x}</span>
          <span>{v.code}</span>
          <span>{v.restored.toFixed(3)}</span>
          <span
            style={{
              background:
                "linear-gradient(90deg, #d28b3444 " +
                v.error * 100 +
                "%,transparent 0)",
            }}
          >
            {v.error.toFixed(3)}
          </span>
        </div>
      ))}
      <output>
        {m.bytes} bytes · scale {m.scale.toFixed(4)} · mean absolute error{" "}
        {m.mae.toFixed(3)}
      </output>
      <p>
        Eight codes plus one four-byte scale versus 16 bytes for FP16 payload.
        Ideal packing and full-precision scale arithmetic. Shading shows
        absolute error up to one unit.
      </p>
    </>
  );
}
export function MemoryLab({ i }: { i: number }) {
  const [key, reset] = useState(0);
  return (
    <section className="lab">
      <div className="row">
        <small>MEMORY LAB</small>
        <button onClick={() => reset(key + 1)}>↺ Reset</button>
      </div>
      <div key={key}>
        {i === 11 ? (
          <Replay />
        ) : i === 12 ? (
          <Fragment />
        ) : i === 13 ? (
          <Prefix />
        ) : i === 14 ? (
          <Copy />
        ) : i === 18 ? (
          <Precision />
        ) : (
          <Heads i={i} />
        )}
      </div>
    </section>
  );
}
