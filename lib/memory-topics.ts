export const memoryTopics = [
  [
    "cache-basics",
    1,
    0,
    "Count the work a decoder avoids by saving earlier keys and values.",
    "Why read the same six words four times?",
    "Project the prompt once.|Save each layer’s keys and values.|Append one new pair per head on each subsequent pass.",
    "W_{full}=NP+N(N-1)/2,\\quad W_{cache}=P+N-1",
    "Six plus seven plus eight plus nine gives 30 position projections per layer. Caching needs 6 + 1 + 1 + 1 = 9.",
    "Caching avoids repeated computation but requires GPU storage and continuing memory reads.",
    "Can dense attention ignore older cached keys?",
    "No",
    "Every visible key can still affect the new query.",
    "Reuse old projections while computing new attention.",
    "A 70% drop in projected positions does not imply 70% lower latency.",
  ],
  [
    "fragmentation",
    1,
    3,
    "See how partly filled blocks strand capacity across active requests.",
    "Why can 21 tokens take up 28 slots?",
    "Split each sequence into blocks.|Reserve the final partial block.|Add unused slots across requests.",
    "W=\\sum_i(s\\lceil n_i/s\\rceil-n_i)",
    "Five tokens in four-slot blocks leave three unused. Seven leave one and nine leave three. Total waste is 7/28 = 25%.",
    "Small blocks save space at the cost of metadata and less contiguous access.",
    "Can two independent requests normally fill the same private tail?",
    "No",
    "Each tail belongs to one sequence in this allocator.",
    "Round each allocation before adding them.",
    "External fragmentation means free space is scattered. Internal fragmentation means capacity is unused within an allocation.",
  ],
  [
    "prefix",
    1,
    4,
    "Edit two prompts and trace exactly which GPU blocks they can share.",
    "What if a thousand conversations start with the same instructions?",
    "Compare tokens from the start.|Keep completed blocks with a matching history.|Allocate private blocks for the suffix.",
    "B_{shared}=\\lfloor L/s\\rfloor",
    "Five matching tokens with two slots per block reuse four positions. The fifth token is recomputed here.",
    "Hits save prefill work and storage. Retaining inactive blocks competes with fresh allocations.",
    "Does an identical final sentence guarantee a cache hit?",
    "No",
    "Earlier context also affects its keys and values.",
    "Share identical histories, not arbitrary matching text.",
    "A prefix hit still leaves output generation and possibly a final logits calculation.",
  ],
  [
    "copy-on-write",
    1,
    5,
    "Fork a sequence, append a token and release shared GPU blocks.",
    "What happens when two answers share a half-written page?",
    "Increment counts when forking.|Copy a shared tail before mutation.|Drop references on release and recycle unowned blocks.",
    "r_b=\\sum_i \\mathbf{1}[b\\in T_i]",
    "Two six-token branches initially need two physical blocks. After one divergent append they use three instead of four.",
    "Sharing saves capacity until divergence. Copying costs bandwidth and requires synchronized ownership updates.",
    "Must a shared full block be copied to append beyond it?",
    "No",
    "The append starts a new block without modifying the full one.",
    "Copy only what a writer must change.",
    "A reference count tracks owners, not the number of tokens stored.",
  ],
  [
    "mha",
    1,
    6,
    "Trace the query-to-cache mapping for Multi-Head Attention.",
    "How many histories does one layer keep?",
    "Project the query heads.|Map each query to its KV group.|Compute attention separately for each query, then combine the results.",
    "g=Q/K,\\quad M=2SKDb",
    "With 8 queries and 8 KV heads, 1 queries use each pair. At 4,096 positions, width 128 and two bytes per number, one layer uses 16 MiB.",
    "Independent projections offer flexibility but require the most KV storage of these three layouts at fixed query count and width.",
    "Do two heads have to produce identical attention weights?",
    "No",
    "Each has its own learned projections.",
    "Count the stored KV heads to predict memory.",
    "Attention heads are learned features. There is no guaranteed head dedicated to any specific grammatical task.",
  ],
  [
    "gqa",
    1,
    7,
    "Trace the query-to-cache mapping for Grouped-Query Attention.",
    "Can four queries share one history?",
    "Project the query heads.|Map each query to its KV group.|Compute attention separately for each query, then combine the results.",
    "g=Q/K,\\quad M=2SKDb",
    "With 8 queries and 2 KV heads, 4 queries use each pair. At 4,096 positions, width 128 and two bytes per number, one layer uses 4 MiB.",
    "Intermediate sharing balances cache size against independent representation capacity.",
    "Does sharing keys force identical outputs?",
    "No",
    "Different queries can attend to different positions using the same keys.",
    "Count the stored KV heads to predict memory.",
    "Grouped-query attention groups heads within a layer, not users in a batch.",
  ],
  [
    "mqa",
    1,
    8,
    "Trace the query-to-cache mapping for Multi-Query Attention.",
    "What if every query reads the same keys?",
    "Project the query heads.|Map each query to its KV group.|Compute attention separately for each query, then combine the results.",
    "g=Q/K,\\quad M=2SKDb",
    "With 8 queries and 1 KV heads, 8 queries use each pair. At 4,096 positions, width 128 and two bytes per number, one layer uses 2 MiB.",
    "Maximum KV sharing can reduce memory traffic but limits independent KV features and can complicate multi-device partitioning.",
    "Is there only one query head in MQA?",
    "No",
    "Many query heads share one KV pair.",
    "Count the stored KV heads to predict memory.",
    "A single KV head still stores separate vectors for every retained position.",
  ],
  [
    "kv-quantization",
    1,
    9,
    "Round a vector to low-bit codes and measure reconstruction error.",
    "How much precision can a cache afford to lose?",
    "Choose a scale for the group.|Round each scaled number to a signed code.|Reconstruct and measure absolute errors.",
    "s=\\frac{\\max |x|}{2^{b-1}-1},\\quad \\hat x=s\\,\\mathrm{round}(x/s)",
    "With a maximum of 7 and four bits, the scale is 1. The value 1.2 becomes code 1 and reconstructs as 1, an absolute error of 0.2.",
    "Smaller codes reduce storage. Scale metadata, conversion work and attention quality determine whether this helps in practice.",
    "Does halving the bit width always halve total memory?",
    "No",
    "A fixed scale still occupies space.",
    "Measure both packing cost and reconstruction error.",
    "A small vector error is not a direct measure of model accuracy.",
  ],
] as const;
export const memoryGuides = {
  "cache-basics": {
    question: "Why read the same six words four times?",
    story:
      "Imagine a translator who starts each sentence again every time you add a word. A naive decoder behaves a little like that. To predict one more token it feeds the entire conversation through the model again.",
    idea: "In causal attention, an earlier position can only see itself and its predecessors. Appending text leaves that position’s representation unchanged. At each layer we can keep its key and value vectors and compute only the new ones.",
    why: "Does the next token become free?",
    reason:
      "The new query still needs to match the stored keys and combine their values. As the conversation grows, those reads can dominate the time spent decoding. The bars below count positions that need projections, so they isolate the work caching actually removes.",
    experiment:
      "Keep six input tokens and four outputs. Compare the two bars for the last pass. Then increase the input length.",
    result:
      "The first pass costs six positions either way. By pass four a full replay projects nine positions, while the cached path projects one. A longer prompt makes each replay more expensive even though the new input is still one token.",
    formula:
      "P counts prompt tokens and N counts predictions. Summing the growing input lengths gives the replay total. The cached path adds one position for every prediction after the first.",
  },
  fragmentation: {
    question: "Why can 21 tokens take up 28 slots?",
    story:
      "Imagine booking train compartments in groups of four seats. A party of five needs two compartments if unrelated groups cannot share. The three empty seats are real capacity, but another party cannot book them.",
    idea: "A paged allocator faces the same issue. Each request owns whole blocks. The unused end of its final block is called internal fragmentation. The request can grow into those slots later.",
    why: "Would smaller blocks solve everything?",
    reason:
      "Smaller blocks reduce the maximum tail waste per request. They also mean more addresses to track and potentially more lookups inside attention. A serving engine has to balance those costs against the lengths it actually sees.",
    experiment:
      "Compare sizes four and two for requests of lengths five, seven and nine. Count the empty outlined slots.",
    result:
      "At four slots per block the requests reserve 8, 8 and 12. At two they reserve 6, 8 and 10. Waste falls from seven slots to three, but the table grows from seven blocks to twelve.",
    formula:
      "Round each length up to a whole number of blocks separately. Multiply by block size s, subtract the used length, then sum the unused tails.",
  },
  prefix: {
    question:
      "What if a thousand conversations start with the same instructions?",
    story:
      "A support assistant may prepend the same policy document to every question. Recomputing the policy for every visitor wastes work. With prefix caching, a later request can find keys and values from a previous pass.",
    idea: "The important word is prefix. A token’s state depends on what came before it. If a visitor changes the very first word, even an identical paragraph later in the prompt may have different representations.",
    why: "Why does reuse stop at a block boundary?",
    reason:
      "This lab publishes only full blocks. A lookup identifies a block by its tokens and the identity of its predecessor. That chain prevents an identical suffix from being mistaken for identical context. Real deployments also separate incompatible model settings and cache domains.",
    experiment:
      "Change “red” to “blue” in the second prompt. Now change its first word. Compare the number of shared blocks.",
    result:
      "Matching the color makes the first six tokens identical, so three two-token blocks can be shared. Changing the first word invalidates all three even when later words still match.",
    formula:
      "L is the number of leading tokens that match exactly. Integer division by block size s counts complete reusable blocks.",
  },
  "copy-on-write": {
    question: "What happens when two answers share a half-written page?",
    story:
      "Suppose a decoder explores two possible endings. Both start with ABCDEF. Duplicating that entire history immediately would consume memory before either branch has produced a different token.",
    idea: "Instead both block tables point to the same physical storage. A reference count records how many live tables use each block. Reading is safe. A write into a shared partial block would be visible to both branches, which would corrupt the other continuation.",
    why: "Which data needs copying?",
    reason:
      "Only the block about to change. If its count exceeds one, allocate a private block, copy the occupied prefix, redirect the writer and append there. A full block can stay shared because the new token goes into a fresh block.",
    experiment:
      "Fork A, append to B, then release A. Watch the two counters on the original blocks.",
    result:
      "After the fork both counts are two. Writing X creates EFX for B while A still sees EF. Releasing A frees EF, but ABCD remains allocated because B still reads it.",
    formula:
      "For physical block b count one for every live table T containing that block. Zero means this pool can reuse the slot.",
  },
  mha: {
    question: "How many histories does one layer keep?",
    story:
      "Imagine eight readers studying the same sentence. One may focus on nearby words while another draws on distant references. Each reader can ask a different question and use a different set of clues.",
    idea: "In standard multi-head attention each query head has its own key and value projections. The heads see the same token positions but can assign different weights. Their outputs are concatenated and projected back into the model state.",
    why: "What changes in GPU memory?",
    reason:
      "Every head stores its own keys and values. That gives the model flexibility, but doubling the number of heads at fixed head width doubles the cache. Holding total model width fixed would lead to a different calculation.",
    experiment:
      "Set the query count to four and then eight. Follow the KV labels under each query.",
    result:
      "Each new query gets its own KV pair. At 4,096 positions the one-layer payload rises from 8 to 16 MiB.",
    formula:
      "Let Q count query heads and K count KV heads. Each of K groups serves Q/K queries. The factor two counts keys and values, S counts positions, D is head width and b is bytes per number.",
  },
  gqa: {
    question: "Can four queries share one history?",
    story:
      "Picture eight analysts working from two shared notebooks. Four read one notebook and four read the other. Each analyst can still ask a different question about the same evidence.",
    idea: "Grouped-query attention keeps multiple query projections while reducing the number of key and value projections. Each group of queries reads the same stored KV pair. A different query can produce a different weighting even inside the same group.",
    why: "What changes in GPU memory?",
    reason:
      "A kernel can reuse one set of keys and values across several query heads. The storage reduction is predictable. The bandwidth benefit depends on whether the implementation actually reuses those loads.",
    experiment:
      "With eight query heads, change the KV count from two to four. Compare the group sizes and payload.",
    result:
      "Each group shrinks from four queries to two. The cache doubles from 4 to 8 MiB per layer while the query count stays fixed.",
    formula:
      "Let Q count query heads and K count KV heads. Each of K groups serves Q/K queries. The factor two counts keys and values, S counts positions, D is head width and b is bytes per number.",
  },
  mqa: {
    question: "What if every query reads the same keys?",
    story:
      "Imagine every researcher searching a single index. They share the entries, but each search can rank the entries differently. This is the most aggressive head sharing in the comparison.",
    idea: "Multi-query attention projects one key and one value per token in a layer. Every query head reads that pair. Each query still produces its own scores and output.",
    why: "What changes in GPU memory?",
    reason:
      "On long sequences a decoder repeatedly reads past keys and values. Sharing one pair shrinks that history. It does not eliminate the per-query dot products or the need to process every visible position.",
    experiment:
      "Double the query count from eight to sixteen. Watch the KV labels and the byte count.",
    result:
      "The single KV head still costs 2 MiB per layer. Relative to independent KV heads, the storage reduction grows from eightfold to sixteenfold.",
    formula:
      "Let Q count query heads and K count KV heads. Each of K groups serves Q/K queries. The factor two counts keys and values, S counts positions, D is head width and b is bytes per number.",
  },
  "kv-quantization": {
    question: "How much precision can a cache afford to lose?",
    story:
      "Imagine recording distances with a ruler that has only fifteen tick marks. You can cover a wider range by spreading the marks farther apart, but nearby distances become harder to distinguish.",
    idea: "A symmetric quantizer chooses a scale from the largest absolute value in a group. Each number is divided by the scale and rounded to a signed integer. Multiplying by the scale reconstructs an approximation for attention.",
    why: "Why can one outlier affect every other value?",
    reason:
      "All entries here share a scale. One extreme value increases the spacing between adjacent representable numbers. Small entries may round to zero. Finer groups can help, but each group then needs its own metadata.",
    experiment:
      "Use four bits and increase the last value to 14. Watch what happens to the first few reconstructed values. Then try eight bits.",
    result:
      "With the last value at 14 and four bits selected, the positive limit is seven, so the spacing becomes two. Every magnitude below one rounds to zero. Eight bits provide 127 positive levels and much finer spacing.",
    formula:
      "For four bits, one bit represents the sign. The remaining three give a positive limit of 2³ − 1 = 7. For eight bits the limit is 127. Divide the largest absolute value by that limit to get scale s. Multiply each rounded code by s to reconstruct it.",
  },
};
