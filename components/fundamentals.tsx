import { useState, useEffect } from "react";
import {
  encode,
  distribution,
  generate,
  head,
  scores,
  words,
  sample,
} from "../lib/fundamentals";
function Bars({
  names,
  prob,
  chosen,
}: {
  names: string[];
  prob: number[];
  chosen?: number;
}) {
  return (
    <div className="prob">
      {names.map((name, j) => (
        <div key={j}>
          <span>{name}</span>
          <progress max={1} value={prob[j]} aria-label={name} />
          <strong>
            {(prob[j] * 100).toFixed(1)}%{chosen === j ? " ✓" : ""}
          </strong>
        </div>
      ))}
    </div>
  );
}
function Tokens() {
  const [text, set] = useState("the cat sat on the mat"),
    [merge, toggle] = useState(true),
    [idx, select] = useState(0);
  const tokens = encode(text, merge),
    current = tokens[idx];
  return (
    <>
      <label>
        Prompt
        <input
          className="prompt"
          maxLength={80}
          value={text}
          onChange={(e) => {
            set(e.target.value);
            select(0);
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={merge}
          onChange={() => {
            toggle(!merge);
            select(0);
          }}
        />{" "}
        Merge vocabulary pieces
      </label>
      <div className="blocks">
        {tokens.map(({ piece, id }, i) => (
          <button aria-pressed={idx === i} key={i} onClick={() => select(i)}>
            {piece === " " ? "␣" : piece} · {id}
          </button>
        ))}
      </div>
      <output>
        {tokens.length} tokens × 4 features = {tokens.length * 4} values
      </output>
      {current && (
        <>
          <p>Embedding row {current.id} · select any token above</p>
          <div className="blocks">
            {current.vector.map((v, j) => (
              <span className={v < 0 ? "mem" : "cache"} key={j}>
                {v.toFixed(3)}
              </span>
            ))}
          </div>
        </>
      )}
      <p>
        Small teaching vocabulary with Unicode fallback and synthetic vectors.
        Real models use trained tables and their own tokenizers. ␣ marks a
        space.
      </p>
    </>
  );
}
function Range({
  name,
  v,
  set,
  min,
  max,
  step = 1,
}: {
  name: string;
  v: number;
  set: (n: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <label>
      {name}
      <strong>{v}</strong>
      <input
        type="range"
        aria-label={name}
        value={v}
        min={min}
        max={max}
        step={step}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
function Forward({ full }: { full: boolean }) {
  const [q, set] = useState(0),
    [k, key] = useState(0),
    h = head(q, k);
  return (
    <>
      <div className="params">
        <Range
          name={full ? "Input x = query" : "Query"}
          min={-3}
          max={3}
          step={0.1}
          v={q}
          set={set}
        />
        <Range name="Second key" min={-3} max={3} step={0.1} v={k} set={key} />
      </div>
      <p>Attention weights · one scalar head</p>
      <Bars
        names={h.keys.map((x, j) => "K " + x + " / V " + h.values[j])}
        prob={h.weights}
      />
      <output>Value mix = {h.mixed.toFixed(3)}</output>
      {full && (
        <>
          <div className="blocks">
            <span className="cache">Residual {h.residual.toFixed(2)}</span> →{" "}
            <span className="hot">After FFN {h.hidden.toFixed(2)}</span>
          </div>
          <p>Two output logits</p>
          <output>[{h.logits.map((x) => x.toFixed(3)).join(", ")}]</output>
        </>
      )}
      <p>
        Keys and values are supplied directly.{" "}
        {full
          ? "The FFN computes 0.5 × ReLU(r) before residual addition."
          : "Move the query through zero to reverse the ranking of distinct keys."}
      </p>
    </>
  );
}
function Sequence() {
  const [seed, set] = useState(42),
    [n, step] = useState(0),
    [play, start] = useState(false),
    [speed, rate] = useState(1);
  const { history, likelihood } = generate(0, n, seed),
    end = history.at(-1) === 4 || n >= 10;
  useEffect(() => {
    if (!play || end) return;
    const timer = setTimeout(() => step(n + 1), 900 / speed);
    return () => clearTimeout(timer);
  }, [play, n, end, speed]);
  return (
    <>
      <Range
        name="Random seed"
        min={1}
        max={9999}
        v={seed}
        set={(x) => {
          set(x);
          step(0);
          start(false);
        }}
      />
      <div className="blocks">
        {history.map((j, t) => (
          <span key={t} className={t ? "hot" : "cache"}>
            {words[j]}
          </span>
        ))}
      </div>
      <output>
        {n} generated · P(path) = {likelihood.toPrecision(4)}{" "}
        {end ? "· Stopped" : ""}
      </output>
      <div className="flex gap-2 flex-wrap">
        <button
          disabled={!n}
          onClick={() => {
            start(false);
            step(n - 1);
          }}
        >
          Back
        </button>
        <button
          onClick={() => {
            if (end) step(0);
            start(end || !play);
          }}
        >
          {end ? "Replay" : play ? "Pause" : "Play"}
        </button>
        <button
          disabled={end}
          onClick={() => {
            start(false);
            step(n + 1);
          }}
        >
          Step
        </button>
        <select
          aria-label="Speed"
          value={speed}
          onChange={(e) => rate(+e.target.value)}
        >
          {[0.5, 1, 2].map((x) => (
            <option key={x} value={x}>
              {x}×
            </option>
          ))}
        </select>
      </div>
      <p>
        Blue marks the prompt. This toy decoder uses only the last token. It
        favors the next entry in cat → sat → on → mat → end with logit 2. Other
        scores are 0, except an unfavored end scores −1. Limit 10 draws.
      </p>
    </>
  );
}
function Sampling({ raw }: { raw: boolean }) {
  const [t, temp] = useState(1),
    [k, top] = useState(5),
    [p, mass] = useState(0.9),
    [u, draw] = useState(0.55),
    [greedy, toggle] = useState(false),
    [offset, shift] = useState(0),
    [first, change] = useState(2);
  const z = scores.map((x, i) => (i ? x : first) + offset);
  const prob = distribution(z, t, greedy ? 1 : k, raw ? 1 : p),
    chosen = sample(prob, u);
  return (
    <>
      {raw ? (
        <div className="params">
          <Range
            name="First logit"
            v={first}
            set={change}
            min={-3}
            max={4}
            step={0.1}
          />
          <Range
            name="Common offset"
            v={offset}
            set={shift}
            min={-1000}
            max={1000}
            step={10}
          />
        </div>
      ) : (
        <>
          <label>
            <input
              type="checkbox"
              checked={greedy}
              onChange={() => toggle(!greedy)}
            />{" "}
            Greedy decoding
          </label>
          {!greedy && (
            <div className="params">
              <Range
                name="Temperature"
                v={t}
                min={0.1}
                max={3}
                step={0.1}
                set={temp}
              />
              <Range name="Top-K" v={k} min={1} max={5} set={top} />
              <Range
                name="Top-P"
                v={p}
                min={0.05}
                max={1}
                step={0.05}
                set={mass}
              />
              <Range
                name="Draw u"
                v={u}
                min={0}
                max={0.999}
                step={0.001}
                set={draw}
              />
            </div>
          )}
        </>
      )}
      <p>Token / logit · normalized probability</p>
      <Bars
        names={words.map((x, i) => x + " / " + z[i].toFixed(1))}
        prob={prob}
        chosen={raw ? undefined : chosen}
      />
      <output>
        {raw
          ? "Sum = " + prob.reduce((s, v) => s + v, 0).toFixed(4)
          : "Selected “" +
            words[chosen] +
            "” · " +
            prob.filter((x) => x > 0).length +
            " eligible"}
      </output>
      <p>
        {raw
          ? "Synthetic scores. Shift every score by 1000 and compare the bars."
          : "Fixed logits. Set the draw to replay a uniform sample between 0 inclusive and 1 exclusive. The check marks the selected interval."}
      </p>
    </>
  );
}
export function Fundamentals({ i }: { i: number }) {
  const [rev, reset] = useState(0);
  return (
    <section className="lab">
      <div className="row">
        <small>INTERACTIVE MODEL</small>
        <button onClick={() => reset(rev + 1)}>↺ Reset</button>
      </div>
      <div key={rev}>
        {i === 5 ? (
          <Tokens />
        ) : i === 7 ? (
          <Sequence />
        ) : i === 6 || i === 8 ? (
          <Forward full={i === 6} />
        ) : (
          <Sampling raw={i === 9} />
        )}
      </div>
    </section>
  );
}
