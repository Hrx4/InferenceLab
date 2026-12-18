import { schedulingTopics } from "./scheduling-topics";
import { memoryTopics } from "./memory-topics";
export const modules = [
  "LLM Inference Fundamentals",
  "Memory Management",
  "Scheduling and Throughput",
  "Inference Optimizations",
  "Distributed Inference",
  "Inference System Design",
];
export const topics = [
  "Tokenization and embeddings|Transformer forward pass|Autoregressive generation|Prefill and Decode|Query, Key and Value|Causal Self-Attention|Logits and softmax|Greedy, temperature, Top-K and Top-P sampling",
  "KV cache fundamentals|KV Cache Memory|PagedAttention|Memory fragmentation|Prefix caching|Reference counting and copy-on-write|Multi-Head Attention|Grouped-Query Attention|Multi-Query Attention|KV cache quantization",
  "Memory vs compute bound|Roofline Model|Static batching|Continuous batching|Chunked prefill|Token budgets|Prefill-decode disaggregation|Prefix-aware request routing",
  "Speculative decoding|Draft and target verification|Acceptance rate|Weight quantization|FlashAttention|Online Softmax|CUDA Graphs|Kernel Fusion",
  "Tensor Parallelism|Matrix partitioning|All-Reduce|Pipeline Parallelism|Pipeline bubbles and microbatches|Data Parallelism|Hybrid Parallelism|Mixture of Experts|Expert Parallelism|All-to-All|Expert imbalance and replication",
  "Request lifecycle|Scheduler architecture|KV manager architecture|TTFT, ITL, TPOT, throughput and goodput|GPU capacity planning|Cluster design",
].map((s) => s.split("|"));
import { fundamentals } from "./topics";
export const lessons = [
  [
    "prefill",
    0,
    3,
    "Trace a prompt from parallel processing to one-token-at-a-time generation.",
    "Why does a long prompt delay the first word? A decoder has to build context before it can sample anything.",
    "Process all prompt positions together within each layer, masking future positions.|Save keys and values. Sample the first output from the final prompt position.|Feed that output back, append its keys and values, and sample again.",
    "F=1+(N-1),\\quad C=P+N-1",
    "With 6 prompt tokens and 4 outputs, one prefill and three decode passes leave 9 cached positions. The last output has yet to enter the model.",
    "Parallel prefill reuses weights across positions. Single-stream decode often waits on memory reads. Caching saves recomputation but consumes memory.",
    "Does the first output require a separate decode pass?",
    "No",
    "The prefill already produces its logits.",
    "Prefill builds context. Decode extends it serially.",
  ],
  [
    "attention",
    0,
    5,
    "Explore how causal masking shapes the attention matrix.",
    "During parallel training or prefill, later words are already in memory. Letting earlier positions read them would leak the answer.",
    "Score each key against a query with a scaled dot product.|Set future scores to negative infinity before normalizing each row.|Mix value vectors using the resulting probabilities.",
    "A=\\mathrm{softmax}((QK^T/\\sqrt{d_k}+M)/T)",
    "For scores [0, ln 2, masked] at T = 1, exponentials are [1, 2, 0]. Dividing by 3 gives [⅓, ⅔, 0].",
    "Masking permits parallel teacher forcing. Dense attention still scales quadratically in prompt length. The temperature here is an experimental score multiplier via 1/T, independent of output sampling.",
    "Can a masked position gain weight at high temperature?",
    "No",
    "Its score stays at negative infinity for any finite positive temperature.",
    "Each query distributes one unit of weight over allowed keys.",
  ],
  [
    "kv-cache",
    1,
    1,
    "Calculate GPU memory usage as context and batch size grow.",
    "Each new query needs earlier keys and values. Keeping them on the GPU saves work but limits how many sequences fit.",
    "Count retained positions across independent sequences.|Multiply by KV heads, head width and layer count.|Count both K and V and multiply by bytes per element.",
    "M=2BSLH_{kv}Db",
    "One sequence × 4096 positions × 32 layers × 8 KV heads × 128 elements × 2 bytes × 2 tensors = 536,870,912 bytes, or 0.5 GiB.",
    "More cache enables longer conversations but leaves less memory for weights and temporary buffers. Grouped queries can share KV heads.",
    "Should you count query heads when computing KV storage?",
    "No",
    "Only the stored key and value heads contribute here.",
    "Cache payload scales linearly with retained tokens and KV heads.",
  ],
  [
    "paged",
    1,
    2,
    "Map logical token blocks to scattered GPU memory.",
    "Reserving a maximum-length contiguous region for every request strands unused space. Paging lets a sequence grow on demand.",
    "Divide token index by block size and take the floor.|Look up the physical block ID in the sequence table.|Use the remainder as the offset within that block.",
    "a(t)=s\\cdot table[\\lfloor t/s\\rfloor]+(t\\bmod s)",
    "With four slots per block, token index 6 uses logical block 1. It maps to physical block 2, so slot 2 × 4 + 2 = 10.",
    "Fixed blocks can reuse scattered space. Smaller blocks reduce tail waste but increase metadata and address lookups.",
    "Can a partially filled last block still waste space?",
    "Yes",
    "Paging limits internal fragmentation to less than a block per unshared sequence.",
    "Logical order survives even when physical blocks are scattered.",
  ],
  [
    "roofline",
    2,
    1,
    "Find the boundary between bandwidth and compute limits.",
    "A GPU can offer abundant arithmetic yet stall waiting for data. Compare work per byte against the hardware balance point.",
    "Divide FLOPs by bytes moved from device memory.|Multiply intensity by bandwidth to get the memory ceiling.|Take the lower of this rate and peak arithmetic throughput.",
    "R=\\min(P,I\\times BW)",
    "At 2 TB/s and 60 FLOP/byte, the memory ceiling is 120 TFLOP/s. With a 300 TFLOP/s peak the ridge is 150 FLOP/byte.",
    "Batching can improve weight reuse and intensity but adds queueing latency. Beyond the ridge extra bandwidth alone cannot raise this bound.",
    "Is the roof an upper bound?",
    "Yes",
    "Launch overhead, occupancy and imperfect reuse can keep real kernels well below it.",
    "Optimize data reuse left of the ridge and arithmetic efficiency to its right.",
  ],
  ...fundamentals,
  ...memoryTopics,
  ...schedulingTopics,
] as const;
export const title = (i: number) => topics[lessons[i][1]][lessons[i][2]];
export const url = (i: number) => "/learn/" + lessons[i][0];

export const order = lessons
  .map((_, i) => i)
  .sort(
    (a, b) => lessons[a][1] - lessons[b][1] || lessons[a][2] - lessons[b][2],
  );
