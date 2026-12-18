export const schedulingTopics = [
  [
    "bottlenecks",
    2,
    0,
    "Compare the time needed to move data with the time needed to compute.",
    "Which part of a GPU is waiting?",
    "Count operations and bytes.|Divide each by its peak rate.|Compare the two time floors.",
    "t\\geq\\max(F/P,D/B)",
    "300 GFLOP divided by 300 TFLOP/s gives 0.001 seconds. 4 GB divided by 2 TB/s gives 0.002 seconds.",
    "Batching can reuse weights across requests but may increase wait time.",
    "Can halving arithmetic always halve latency?",
    "No",
    "Unchanged memory traffic may still set the lower bound.",
    "Optimize the resource limiting the kernel.",
    "A memory-bound kernel can still do substantial arithmetic.",
  ],
  [
    "static-batching",
    2,
    2,
    "Watch short responses leave empty slots beside a longer response.",
    "Why does a free slot stay empty?",
    "Admit a group together.|Generate one output per active request per round.|Start another group when all members finish.",
    "U=\\frac{\\sum_i n_i}{B R}",
    "The four requests need 13 positions. Two lanes over nine rounds offer 18 slots, giving 72.2% occupancy.",
    "Stable shapes simplify execution. Uneven lengths reduce useful occupancy.",
    "Does B finishing automatically admit C?",
    "No",
    "This fixed cohort must drain before admission.",
    "One long response can delay the next group.",
    "Empty schedule cells do not necessarily mean a physically idle GPU.",
  ],
  [
    "continuous-batching",
    2,
    3,
    "Refill a free decode slot when another request arrives.",
    "What if passengers could board between turns?",
    "Release finished slots.|Select waiting requests in arrival order.|Run one decode step per resident sequence.",
    "G=\\frac{\\sum_i n_i}{R}",
    "The default continuous run produces 13 tokens in 7 rounds, or 1.86 aggregate tokens per round. A produces one per active round.",
    "Frequent admissions reduce gaps but require bookkeeping and sufficient cache capacity.",
    "Does doubling aggregate throughput guarantee twice the per-user speed?",
    "No",
    "More streams can progress together at the same individual rate.",
    "Refill slots at iteration boundaries.",
    "The scheduler cannot interrupt a running kernel in this model.",
  ],
  [
    "chunked-prefill",
    2,
    4,
    "Interleave a long prompt with two streams already generating.",
    "How do you read a long document without pausing every chat?",
    "Reserve decode positions.|Schedule the next contiguous prompt slice.|Retain its KV state for the next slice.",
    "R=\\lceil P/\\min(C,B-D)\\rceil",
    "With four available positions, 12 divided by 4 takes three rounds. This formula assumes a positive constant capacity.",
    "Chunking can smooth decode latency but introduces overhead and may delay the new request.",
    "Can each chunk forget the earlier prompt?",
    "No",
    "Later positions still need earlier keys and values.",
    "Split computation while preserving context.",
    "Chunks are parts of one causal sequence, not independent prompts.",
  ],
  [
    "token-budgets",
    2,
    5,
    "Allocate each round’s token allowance between prefill and decode.",
    "Why count positions instead of just requests?",
    "Count active streams.|Subtract their work from the budget.|Limit the prompt slice to the remaining space.",
    "p=\\min(P,C,B-D)",
    "A six-token budget with two decode positions leaves four prompt slots. A cap of three admits only three, leaving one idle.",
    "Larger budgets can improve packing but may extend iteration time and increase memory demand.",
    "Does a six-token budget guarantee six outputs?",
    "No",
    "Some positions may process prompt tokens or stay unused.",
    "A budget bounds scheduled input positions.",
    "Equal token counts can still have different attention costs.",
  ],
  [
    "disaggregation",
    2,
    6,
    "Measure how much time moving the prompt cache adds between workers.",
    "What has to travel when two GPUs split a conversation?",
    "Compute the prompt KV payload.|Divide by effective link throughput.|Add nonoverlapping setup delay.",
    "t=L+M/B",
    "512 MiB equals 536,870,912 bytes. At 25 billion bytes per second the wire portion takes about 21.47 ms.",
    "Specialized pools can reduce interference. Network contention and cache layout conversion add costs.",
    "Is GB/s the same as Gb/s?",
    "No",
    "A byte contains eight bits. The lab takes gigabytes per second.",
    "Account for the cache handoff before splitting workers.",
    "Transfer cost may affect the gap before the second token if the prefill worker already emitted the first.",
  ],
  [
    "prefix-routing",
    2,
    7,
    "Balance a warm cache against the cost of a longer queue.",
    "Should a request always go to the worker that remembers it?",
    "Estimate reusable prefix length.|Estimate each queue and remaining prompt time.|Select the smaller total.",
    "T_i=Q_i+(P-H_i)/r",
    "A waits 12 ms and processes 256 positions at 32 per ms, totaling 20 ms. B waits 4 ms and processes 1,024, totaling 36 ms.",
    "Locality reduces repeated work. Sending every similar prompt to one worker may create a hotspot.",
    "Is the longest cache match always fastest?",
    "No",
    "Queueing can exceed the time saved.",
    "Compare saved work with extra waiting.",
    "The estimate excludes network time, decode and final sampling.",
  ],
] as const;
export const schedulingGuides = {
  bottlenecks: {
    question: "Which part of a GPU is waiting?",
    story:
      "Imagine a restaurant where the chefs can cook an order in one minute, but fetching ingredients takes three. Hiring more chefs won’t increase the steady flow of meals. Speeding up delivery might.",
    idea: "A kernel has a similar pair of constraints. It needs arithmetic operations and transfers between device memory and the processor. Divide the work by the peak rate of each resource to find the shortest time each could take.",
    why: "Why take the longer time?",
    reason:
      "Even with perfect overlap the kernel cannot finish before both kinds of work are done. These bars show optimistic lower bounds. Real kernels also pay for synchronization, latency and incomplete overlap.",
    experiment:
      "Keep 300 GFLOP and change traffic from 4 GB to 2 GB, then 1 GB. Where does further traffic reduction stop helping the ideal bound?",
    result:
      "Reading 4 GB takes at least 2 ms. At 2 GB the two floors meet at 1 ms. Reducing traffic again leaves arithmetic as the limiting resource.",
    formula:
      "F is floating-point work, P is peak arithmetic rate, D is bytes moved and B is bandwidth. Both ratios are durations.",
  },
  "static-batching": {
    question: "Why does a free slot stay empty?",
    story:
      "Imagine a two-seat ride. A finishes after six turns and B after two. The ride operator only boards new passengers when the entire ride stops. Even if C is waiting, B’s empty seat cannot be reused yet.",
    idea: "A fixed batch follows that rule. Its membership is chosen once. The kernel can use a predictable shape, but a long sequence determines when the next group may start.",
    why: "How do we measure the gap?",
    reason:
      "Count the available lane positions at every step and compare them with the positions doing useful work. Empty cells are lost opportunities in this schedule. They do not measure actual GPU utilization.",
    experiment:
      "Step to tick 2. Look at the queue. Compare with continuous mode at the same arrival settings.",
    result:
      "C is ready at tick 2 but must wait until tick 6 in static mode. The first batch leaves four unused positions beside A. The second leaves one more.",
    formula:
      "Sum useful decode positions across requests. Divide by the number of lanes B times the elapsed number of rounds R.",
  },
  "continuous-batching": {
    question: "What if passengers could board between turns?",
    story:
      "Two requests are generating together. One needs a long explanation and the other only a short answer. A third request is ready just as the short answer finishes. Can it join the long answer without restarting it?",
    idea: "An iteration-level scheduler makes decisions between model passes. It retires completed sequences, admits ready work and carries the remaining histories forward through their cache mappings.",
    why: "What changes for the individual user?",
    reason:
      "A can still advance by only one token per round. Filling B’s old slot increases the total useful work per round. A server may finish more requests without increasing the generation rate of any one stream.",
    experiment:
      "Compare the two policies. Then move C’s arrival to tick 5 and check who takes the free slot first.",
    result:
      "With default arrivals C starts at tick 2. Delaying C allows D to enter at tick 3. The scheduler cannot use a slot for a request that has not arrived.",
    formula:
      "The numerator counts every generated token across requests. Divide by elapsed rounds for aggregate work per round. Wall-clock throughput also needs measured round durations.",
  },
  "chunked-prefill": {
    question: "How do you read a long document without pausing every chat?",
    story:
      "Imagine two users watching answers appear when a third submits a report. Processing the entire report in one pass could make the other users wait a long time for their next tokens.",
    idea: "Chunking splits the report into consecutive groups of positions. Each group can attend to cached earlier groups. The scheduler can place decode work alongside each chunk instead of committing to a single large prompt pass.",
    why: "Why not use one-token chunks?",
    reason:
      "Very small chunks require many scheduling decisions and kernel launches. They may also delay the report’s first output. Larger chunks expose more parallel work but can stretch the time between decode steps.",
    experiment:
      "Start with 12 prompt tokens, two streams and a six-token budget. Lower the chunk cap from four to two.",
    result:
      "Four prompt positions fit beside two decode positions. The prompt finishes in three rounds. A cap of two doubles the prompt rounds to six even after the streams finish.",
    formula:
      "P is the prompt length. With constant available space, divide by the smaller of chunk cap C and remaining budget B minus decode work D, then round up.",
  },
  "token-budgets": {
    question: "Why count positions instead of just requests?",
    story:
      "One request might need the next generated token. Another might bring a 12-token prompt. Counting both as one request hides a large difference in work. A token budget puts a ceiling on positions scheduled in one round.",
    idea: "This scheduler serves one position per active decode stream before admitting prompt work. It can schedule several prompt positions together because the input is known.",
    why: "What if the budget is exhausted?",
    reason:
      "A waiting prompt gets no work until space becomes available. This toy workload has finite streams. A steady supply of higher-priority decodes could starve a prompt without fairness rules.",
    experiment:
      "Set the budget to two with two decode streams. Step through four rounds, then advance once more.",
    result:
      "Both slots go to decoding for four rounds. After those streams finish the prompt finally receives two slots per round. It completes after ten rounds total.",
    formula:
      "B is the total allowance, D the decode allocation, C the chunk cap and P the remaining prompt. Take the smallest available allowance each round.",
  },
  disaggregation: {
    question: "What has to travel when two GPUs split a conversation?",
    story:
      "One worker processes a long prompt and a second continues the answer. Sending only the first generated token leaves the second worker without the prompt history. Rebuilding that history would repeat the prefill work.",
    idea: "A serving system can transfer the saved keys and values instead. This lets operators scale prefill and decode separately, but now the connection between workers is on the critical path for continuing generation.",
    why: "When is the split worth it?",
    reason:
      "Compare the exposed transfer cost with the queueing or execution time saved. Some transfers can overlap computation. The calculator assumes a serialized copy with a fixed startup delay and one effective link rate.",
    experiment:
      "At 4,096 positions, double the link rate from 25 to 50 GB/s. Does the total delay halve?",
    result:
      "Wire time falls from 21.47 to 10.74 ms. A fixed 1 ms setup remains, so total handoff time changes from 22.47 to 11.74 ms.",
    formula:
      "M is cache bytes, B is effective bytes per second and L is fixed setup time in seconds. Multiply the result by 1,000 to display milliseconds.",
  },
  "prefix-routing": {
    question: "Should a request always go to the worker that remembers it?",
    story:
      "Two workers can serve a 1,024-token prompt. A remembers most of the introduction but has a queue. B has to read the whole prompt but is available sooner. The best choice depends on how much work the hit actually saves.",
    idea: "A router can estimate the wait plus the cost of processing uncached positions. This is a simplified comparison with equal processing rates. The matching prefix must be valid for the same model and context.",
    why: "Where does the decision flip?",
    reason:
      "The extra queue time on A can grow until it equals the prefill time saved. Beyond that point the colder worker wins. A production router must also consider stale load reports, eviction and the cost of decoding.",
    experiment:
      "Keep 768 matching tokens. Move A’s queue to 28 ms and then 29 ms.",
    result:
      "A saves 24 ms of prompt work. B waits 4 ms, so a 28 ms queue on A exactly cancels the advantage. One more millisecond favors B.",
    formula:
      "For each worker add queue delay Q to the uncached prompt length P minus H, divided by the assumed rate r in positions per millisecond.",
  },
};
