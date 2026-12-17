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
