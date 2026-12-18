"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Layers,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Sun,
  Moon,
  Search,
  FlaskConical,
  Check,
  X,
} from "lucide-react";
import katex from "katex";
import { order, lessons, modules, topics, title, url } from "../lib/course";
import { Button } from "./ui/button";
import Intro from "./intro.mdx";
import { Stack, Mini } from "./art";
import Lab from "./lab";
import { Visual } from "./visual";
import { guides } from "../lib/explanations";
type Data = { done: number[]; saved: number[]; light: boolean };
const useData = create<Data>()(
  persist(() => ({ done: [], saved: [], light: false }) as Data, {
    name: "inference-lab-v1",
    skipHydration: true,
  }),
);
function toggle(k: "done" | "saved", i: number) {
  const a = useData.getState()[k];
  useData.setState({
    [k]: a.includes(i) ? a.filter((v) => v !== i) : [...a, i],
  });
}
export function Header() {
  const path = usePathname(),
    light = useData((s) => s.light),
    d = useRef<HTMLDialogElement>(null),
    [q, set] = useState("");
  useEffect(() => {
    void useData.persist.rehydrate();
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        d.current?.showModal();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("light", light);
  }, [light]);
  return (
    <header>
      <div className="wrap flex items-center justify-between">
        <Link href="/" className="brand flex items-center gap-2">
          <Layers size={27} color="var(--mint)" />
          InferenceLab
        </Link>
        <nav className="flex gap-6">
          {["Home", "Learn", "Playground", "Progress"].map((x, i) => (
            <Link
              key={x}
              className={
                (i ? path.startsWith("/" + x.toLowerCase()) : path === "/")
                  ? "active"
                  : ""
              }
              href={["/", url(order[0]), "/playground", "/progress"][i]}
            >
              {x}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <button
            aria-label="Search lessons"
            className="search flex items-center gap-2"
            onClick={() => d.current?.showModal()}
          >
            <Search size={16} />
            <span>Search lessons</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            aria-label="Toggle theme"
            onClick={() => useData.setState({ light: !light })}
          >
            {light ? <Moon /> : <Sun />}
          </button>
        </div>
      </div>
      <dialog ref={d}>
        <div className="flex gap-3">
          <input
            placeholder="Search lessons…"
            aria-label="Lesson query"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          <button aria-label="Close search" onClick={() => d.current?.close()}>
            <X />
          </button>
        </div>
        {lessons.map(
          (l, i) =>
            [title(i), ...l, ...Object.values(guides[l[0]])]
              .join(" ")
              .toLowerCase()
              .includes(q.toLowerCase()) && (
              <Link key={i} href={url(i)} onClick={() => d.current?.close()}>
                {title(i)}
              </Link>
            ),
        )}
        <small>Showing matches from {lessons.length} published lessons</small>
      </dialog>
    </header>
  );
}
function Cards({ ids }: { ids: number[] }) {
  return (
    <div className="cards">
      {ids.map((i) => (
        <Link key={i} href={url(i)} className={"card tone" + i}>
          <div className="preview">
            <Mini i={i} />
          </div>
          <div className="p-5">
            <small>
              MODULE 0{lessons[i][1] + 1} · LESSON{" "}
              {String(lessons[i][2] + 1).padStart(2, "0")}
            </small>
            <h3>
              {title(i)} <ArrowUpRight size={18} />
            </h3>
            <p>{lessons[i][3]}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function Home() {
  const done = useData((s) => s.done);
  return (
    <main className="wrap">
      <div className="hero">
        <div>
          <small>
            <b>●</b> INTERACTIVE LEARNING PLATFORM
          </small>
          <h1>
            LLM inference,
            <br />
            <em>visualized.</em>
          </h1>
          <Intro />
          <div className="flex gap-3 flex-wrap">
            <Button asChild>
              <Link
                href={url(order.find((i) => !done.includes(i)) ?? order[0])}
              >
                {done.length ? "Continue learning" : "Start learning"}
                <ArrowRight size={18} />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/playground">
                <FlaskConical size={17} />
                Playground
              </Link>
            </Button>
          </div>
        </div>
        <Stack />
      </div>
      <div className="row">
        <h2>Interactive lessons</h2>
        <Link href={url(order[0])}>
          View curriculum <ArrowRight size={16} />
        </Link>
      </div>
      <Cards ids={order} />
    </main>
  );
}
export function Reader({ i }: { i: number }) {
  const [expanded, expand] = useState(false);
  const { saved, done } = useData(),
    [a, set] = useState(""),
    l = lessons[i],
    pos = order.indexOf(i),
    guide = guides[l[0]];
  return (
    <main className="wrap reader">
      <aside className={expanded ? "expanded" : ""}>
        <button
          className="mobileNav"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          Curriculum · {done.length}/{lessons.length} {expanded ? "−" : "+"}
        </button>
        <h3>
          Curriculum · {done.length}/{lessons.length}
        </h3>
        {topics.map((ts, m) => (
          <details key={m} open={l[1] === m}>
            <summary>
              0{m + 1} · {modules[m]}
            </summary>
            {ts.map((t, j) => {
              const k = lessons.findIndex((x) => x[1] === m && x[2] === j);
              return k < 0 ? (
                <div key={j}>{t} · Planned</div>
              ) : (
                <Link
                  key={j}
                  className={i === k ? "selected" : ""}
                  href={url(k)}
                >
                  {done.includes(k) ? "✓ " : ""}
                  {t}
                </Link>
              );
            })}
          </details>
        ))}
      </aside>
      <article>
        <div className="row">
          <small>
            MODULE 0{l[1] + 1} / LESSON {l[2] + 1}
          </small>
          <button
            aria-label="Bookmark"
            aria-pressed={saved.includes(i)}
            onClick={() => toggle("saved", i)}
          >
            <Bookmark fill={saved.includes(i) ? "currentColor" : "none"} />
          </button>
        </div>
        <h1>{title(i)}</h1>
        <div className="jump">
          <a href="#explanation">Explanation</a>
          <a href="#visual">Visual</a>
          <a href="#experiment">Try it</a>
          <a href="#math">Math</a>
          <a href="#quiz">Quiz</a>
        </div>
        <div className="guide" id="explanation">
          <h2>{guide.question}</h2>
          <p>{guide.story}</p>
          <Visual key={l[0]} slug={l[0]} />
          <p>{guide.idea}</p>
          <h3>{guide.why}</h3>
          <p>{guide.reason}</p>
        </div>
        <div id="experiment" className="experiment">
          <small>TRY IT YOURSELF</small>
          <p>{guide.experiment}</p>
        </div>
        <Lab key={i} i={i} />
        <div className="guide">
          <h3>Guided experiment explained</h3>
          <p>{guide.result}</p>
        </div>
        <h2 id="math">How the calculation works</h2>
        <ol>
          {l[5].split("|").map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
        <div
          className="math"
          dangerouslySetInnerHTML={{ __html: katex.renderToString(l[6]) }}
        />
        <div className="guide">
          <h3>Reading the equation</h3>
          <p>{guide.formula}</p>
        </div>
        <h3>Worked example</h3>
        <p>{l[7]}</p>
        <h3>Performance and trade-offs</h3>
        <p>{l[8]}</p>
        <h3>Common misconception</h3>
        <p>
          {[
            "Processing a prompt in parallel does not mean generating all future tokens at once. Each new sample depends on the preceding output.",
            "A zero score still contributes exp(0) = 1. Use negative infinity to exclude a key.",
            "A 16-bit value occupies two bytes. Count keys and values separately even when they use the same precision.",
            "A block table changes storage addresses, not the order in which tokens attend to one another.",
            "Peak TFLOP/s alone cannot predict generation speed. Different kernels move different numbers of bytes per operation.",
          ][i] ?? l.at(13)}
        </p>
        <section id="quiz">
          <small>CHECK YOUR UNDERSTANDING</small>
          <h3>{l[9]}</h3>
          {["Yes", "No"].map((x) => (
            <Button
              key={x}
              className="mr-2"
              variant={a === x ? "default" : "outline"}
              onClick={() => set(x)}
            >
              {x}
            </Button>
          ))}
          <p aria-live="polite">
            {a && (a === l[10] ? "Correct. " : "Try again. ") + l[11]}
          </p>
        </section>
        <h3>Takeaway</h3>
        <p>{l[12]}</p>
        <Button onClick={() => toggle("done", i)}>
          <Check size={18} />
          {done.includes(i) ? "Completed · Undo" : "Mark complete"}
        </Button>
        <div className="row">
          {pos > 0 && <Link href={url(order[pos - 1])}>← Previous</Link>}
          <Link
            href={pos === order.length - 1 ? "/progress" : url(order[pos + 1])}
          >
            {pos === order.length - 1 ? "View progress" : "Next lesson"} →
          </Link>
        </div>
      </article>
    </main>
  );
}
export function Playground() {
  const [i, set] = useState<number>(order[0]);
  const guide = guides[lessons[i][0]];
  return (
    <main className="narrow">
      <h1>Playground</h1>
      <select
        aria-label="Simulation"
        value={i}
        onChange={(e) => set(+e.target.value)}
      >
        {order.map((j) => (
          <option key={j} value={j}>
            {title(j)}
          </option>
        ))}
      </select>
      <div className="guide quick">
        <h3>{guide.question}</h3>
        <p>{guide.story}</p>
        <Link href={url(i)}>Read the full explanation →</Link>
      </div>
      <div className="experiment">
        <small>TRY IT YOURSELF</small>
        <p>{guide.experiment}</p>
      </div>
      <Lab key={i} i={i} />
      <div className="guide">
        <h3>Guided experiment explained</h3>
        <p>{guide.result}</p>
      </div>
      <Link href={url(i)}>Read lesson →</Link>
    </main>
  );
}
export function Progress() {
  const { done, saved } = useData();
  return (
    <main className="wrap pt-12">
      <h1>Learning progress</h1>
      <p>
        {done.length} of {lessons.length} published lessons completed ·{" "}
        {Math.round((done.length * 100) / lessons.length)}%
      </p>
      <progress value={done.length} max={lessons.length} />
      <h2>Bookmarks</h2>
      {saved.length ? (
        <Cards ids={saved} />
      ) : (
        <p>Use the bookmark icon inside a lesson to save it here.</p>
      )}
      <h2>Completed</h2>
      <Cards ids={done} />
      <Link href={url(order[0])}>Open curriculum →</Link>
    </main>
  );
}
