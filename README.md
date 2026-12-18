# InferenceLab · Milestone 1

Run from C:\Users\dragk\InferenceLab using Node 24 and npm. Dependencies are already installed locally. On a fresh checkout run npm ci and npx playwright install chromium.

- npm run dev serves http://localhost:3000
- npm run lint, npm run typecheck and npm test check source and models
- npm run build creates production output. npm run start serves it.
- npm run e2e after building starts its own server on port 3127. Chromium captures desktop and mobile screenshots under test-results.

The landing page, curriculum, reader, playground, local progress, bookmarks, theme, search and five labs ship together. MDX provides introductory content. Typed records hold lesson text and KaTeX formulas. The shared button follows the shadcn/ui pattern with Radix Slot and local styles. Model logic lives in lib/models.ts. The npm override uses Rollup's WebAssembly distribution for Windows compatibility.

Educational models use synthetic attention scores, one sequence for paging and generation, uniform KV payloads, and theoretical roofline ceilings. No inference backend or measured benchmarks. Progress is per browser and origin. Browser checks cover Chromium at two viewport sizes, not physical devices.

Remaining work includes the 46 planned lessons, additional labs, and corresponding tests for scheduling, reference counts, quantization and parallelism. Only published lessons count toward completion.
## Milestone 2 · Fundamentals
All eight Module 1 lessons are published alongside the three existing memory and roofline lessons. The 40 remaining topics are planned. Lesson IDs are append-only to preserve local progress. The order array controls curriculum navigation. New records in lib/topics.ts include misconception text. Models in lib/fundamentals.ts use a toy vocabulary, scalar projections, synthetic scores and seeded draws. These illustrate calculations, not measured inference or trained predictions. Sampling applies Top-K before Top-P. Use the same setup and validation commands above. Next work covers KV cache foundations, fragmentation and prefix reuse.

## Lesson explanations
The reader presents an intuitive walkthrough, a guided experiment and interpretation, and a plain-language explanation of the equation for every published lesson. The playground includes a short introduction and experiment. Search includes guide text. Add an entry to lib/explanations.ts for each new slug. The walkthroughs assume the lab starts at its defaults.

## Milestone 3 · Memory management
All ten memory lessons are published. The eight new labs cover cache reuse, internal fragmentation, full-block prefix sharing, reference counting and copy-on-write, MHA/GQA/MQA and symmetric KV quantization. Models and tests live in lib/cache.ts and lib/cache.test.ts. Lesson data and guides are in lib/memory-topics.ts. Numeric IDs 11 through 18 are reserved for these labs. The playground uses the same controls as the reader.

These examples use token counts instead of timing, whitespace tokens for prefix matching, a single-threaded reference pool and ideal packed codes. They do not simulate GPU kernels, eviction, asynchronous writes or model quality. The 32 remaining lessons include scheduling, optimization, distributed serving and system design. Run the setup and test commands above.

## Visual walkthroughs
Every published lesson includes a three-view SVG figure before its lab. Use the Visual jump link to reach it. These are independent illustrative examples, not live measurements or controls for the lab below. See components/visual.tsx and tests/visual.spec.ts.

## Milestone 4 · Scheduling and throughput
Module 3 now covers eight lessons, including the earlier roofline lab. The seven additional lessons use lib/scheduling.ts, components/scheduling.tsx and lib/scheduling-topics.ts. Numeric IDs 19 to 25 preserve older saved progress. Compare decode-only two-slot FIFO schedules with configurable arrivals, or budget prompt chunks beside two active decoders. Playback uses deterministic ticks. Individual rounds can differ in real duration. Capacity and arrival assumptions are deliberately small and exclude preemption. Routing and transfer examples use hypothetical rates and omit overlap. The remaining 25 lessons cover inference optimizations, distributed inference and system design. Use the validation commands above and tests/scheduling.spec.ts for browser coverage.
