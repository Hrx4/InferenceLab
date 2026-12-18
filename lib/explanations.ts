import { schedulingGuides } from "./scheduling-topics";
import { memoryGuides } from "./memory-topics";
import type { lessons } from "./course";
type Guide = {
  question: string;
  story: string;
  idea: string;
  why: string;
  reason: string;
  experiment: string;
  result: string;
  formula: string;
};
export const guides: Record<(typeof lessons)[number][0], Guide> = {
  ...memoryGuides,
  ...schedulingGuides,
  tokens: {
    question: "How does “the cat” become numbers?",
    story:
      "Imagine you’re building a model that reads one English word at a time. It works until someone types “cats”, a new username, or a line of Python. You could keep adding words, but you’d never finish. A tokenizer solves this by giving the model a reusable set of pieces called a vocabulary.",
    idea: "In the example below, “cat” is a single piece and “s” is another. That means the model can read “cats” using two entries it already has. Even the space between words matters. Different tokenizers might instead store “ cats” as one piece, including its leading space.",
    why: "What does the number 1 tell the model about a cat?",
    reason:
      "By itself, nothing. Think of 1 as a row number in a spreadsheet. The model looks up row 1 and gets a list of numbers called an embedding. During training, the model adjusts those numbers to help predict text. Two occurrences of “cat” start with the same token embedding. Later layers use context to distinguish a pet from the Unix command.",
    experiment:
      "Enter “cat cats” without the quotes. How many pieces will the model read? Turn off merging and compare.",
    result:
      "With merging on, you get four pieces — cat, a space, cat, and s. Click either cat and compare its four numbers. With merging off you get eight positions. The text stayed the same, but the engine now needs twice as many positions in its cache.",
    formula:
      "Read E as the embedding table. At position t, use the token ID as a row index. The colon means take every feature in that row. The toy vectors are generated for inspection. A trained model learns them.",
  },
  forward: {
    question: "What happens after the model reads “the cat sat”?",
    story:
      "Suppose the next word might be “on” or “under”. The model needs a way for information about the cat to influence the prediction at “sat”. A forward pass is the calculation that takes the prompt’s numbers and produces a score for each possible continuation.",
    idea: "Picture a row of workspaces, one per token. Attention lets the last workspace collect information from earlier ones. A feed-forward network then transforms the information inside each workspace independently. The same network is applied at every position in that layer.",
    why: "Why keep adding the old input back?",
    reason:
      "Imagine attention discovers one useful fact about the subject. Replacing the entire state with that fact could lose information about the verb. A residual connection lets a layer add an update while keeping a direct path for the previous state. A stack of layers can refine the representation many times before a final projection scores the vocabulary.",
    experiment:
      "Start at zero. Follow the value mix through the two residual additions. Then change the input to −2. What happens when the first sum is negative?",
    result:
      "At zero, the attention update is about 0.67. The feed-forward network adds half of that, bringing the state to 1. At −2 the first sum is negative. The toy ReLU clips the update to zero, so the two residual readouts agree. A negative state can still pass through.",
    formula:
      "Here x is the incoming state, A is the attention update, and r is their sum. The feed-forward network computes a second update from r. The final state h feeds the next layer or the output projection.",
  },
  generation: {
    question: "Why does an answer arrive one token at a time?",
    story:
      "Try finishing “Pour the”. If you choose “milk”, the next word might be “into”. If you choose “concrete”, a different continuation becomes plausible. Your first choice changes the question you need to answer next.",
    idea: "Autoregressive generation follows that pattern. The model produces a distribution over possible next tokens. A decoder selects one, appends it to the text, and asks for another distribution. The growing text is the prefix. This feedback loop is why you can watch an answer appear while the rest is still undecided.",
    why: "How likely is the whole answer?",
    reason:
      "Imagine 100 runs. If 60 choose “milk” and half of those choose “into”, about 30 runs produce both. Multiplication captures that narrowing set of possibilities. Even when every step is individually likely, a particular long sequence can have a tiny probability.",
    experiment:
      "Press Step twice. Go back one step and advance again. Then change the seed and replay. Does the same starting word guarantee the same ending?",
    result:
      "Going back replays the same random draws for a fixed seed. Changing the seed changes the draws, though some choices can still match. The displayed path probability measures the model’s conditional choices. It decreases with each uncertain step, even when the words look sensible.",
    formula:
      "P(y given x) is the probability of a specific output sequence y following prompt x. The product sign tells you to multiply one probability per step. Each factor conditions on the prompt and all earlier outputs. Include the end token when scoring an exact termination.",
  },
  prefill: {
    question: "Why is there a pause before the first token?",
    story:
      "Imagine sending a 2,000-token document and asking for a one-word summary. The answer is short, but the model still has to read the document. That initial processing is called prefill. The delay you experience can also include time waiting in the server’s queue.",
    idea: "All prompt tokens are already known. Within each transformer layer the GPU can process many prompt positions together. A causal mask keeps a position from looking ahead. The engine saves each position’s keys and values so later steps can reuse them.",
    why: "Where does the first output come from?",
    reason:
      "The final prompt position already produces scores for the next token. Once the engine selects that token, you can see it. But the model hasn’t processed the selected token as an input yet. That happens on the next pass, called a decode step. The distinction between selecting and processing a token explains the counter below.",
    experiment:
      "Keep six prompt tokens and four outputs. Press Step once. Before pressing it again, predict whether the cache will contain six, seven, or eight positions.",
    result:
      "The first pass caches six prompt positions and selects Y1. The next pass processes Y1, so seven positions are cached while Y2 becomes visible. At the end you see ten tokens in total but only nine cached positions. There’s no reason to process Y4 unless another prediction is needed.",
    formula:
      "P is the prompt length and N is the number of output tokens, at least one. F counts model passes. C counts cached positions immediately after the final sample. This assumes a single unchunked prefill and ordinary one-token decoding.",
  },
  qkv: {
    question: "How does a token find information it needs?",
    story:
      "Read “The trophy didn’t fit in the suitcase because it was too large.” When you reach “it”, both the trophy and the suitcase are possible references. A model needs a way to bring information from earlier positions into the current one. Attention gives it a learned way to do that.",
    idea: "Think of a search engine. The query describes what the current position is looking for. Each visible position supplies a key that the query can match against. Each also supplies a value, the information to bring back. A search engine might return one document. An attention head can blend information from many positions.",
    why: "Why have separate keys and values?",
    reason:
      "What makes something relevant can differ from what you want to retrieve. You might find a contact by name but want the phone number. Learned projections let the model use different features for matching and retrieval. The weights show how a head mixes information, not a definitive explanation of grammar.",
    experiment:
      "Leave the second key at zero. Move the query from +3 to −3. Watch the first and third bars trade places. Which value dominates each time?",
    result:
      "A positive query rewards the key +1 and pulls the result toward its value 2. A negative query rewards the key −1 and pulls the result toward its value 1. Both results can be positive because the sign of a key says nothing about the sign of its value.",
    formula:
      "Multiply q by each key to obtain match scores. Divide by the square root of the key width to control scale. Softmax makes the weights sum to one. Multiply each value by its weight and add the contributions to get the head output.",
  },
  attention: {
    question: "How can a model read a whole prompt without peeking ahead?",
    story:
      "Consider “the cat sat”. During training the model at “cat” is supposed to predict “sat”. If that position could simply read the next token, it could learn to copy an answer that won’t exist at generation time. The same visibility rule must hold when processing a prompt.",
    idea: "Draw a square grid. Each row is a position asking for information. Each column is a position it might read. Row one can read only itself. Row two can read columns one and two. Continue this pattern and the allowed cells form a triangle.",
    why: "Why mask before normalizing?",
    reason:
      "Suppose two allowed keys and one forbidden key all score zero. Softmax would give each one third. Erasing the forbidden weight afterward leaves only two thirds. Excluding that key before normalization gives the allowed pair one half each. This keeps each row a complete distribution.",
    experiment:
      "Select the first row’s last cell. Switch the causal mask off, then back on. Raise the score temperature. Can that last cell receive any weight while masked?",
    result:
      "Without the mask, the first row can share weight across the entire sequence. With it, only the diagonal entry survives, so that entry must be 100%. Temperature redistributes weight among eligible keys. It cannot restore a forbidden connection.",
    formula:
      "Q times the transpose of K produces one score per query–key pair. M adds zero to allowed entries and negative infinity to forbidden ones. T is an experimental positive temperature. Normalize each row separately to get the attention matrix A.",
  },
  logits: {
    question: "What does a score of 2 actually mean?",
    story:
      "Suppose the model gives “cat” a score of 2. Is that a confident prediction? You can’t tell yet. If the next best score is 1.99, the race is close. If every other score is −10, “cat” is overwhelmingly favored. These raw scores are called logits.",
    idea: "Softmax turns the differences into probabilities. First exponentiate each score so even negative scores get positive weight. Then divide each weight by their total. That last step turns an arbitrary collection of weights into shares of a single whole.",
    why: "Why subtract the largest score?",
    reason:
      "Exponentiating 1,000 can overflow ordinary floating-point arithmetic. Subtracting the same number from every score divides all exponential weights by the same factor. That factor cancels when you normalize. Subtract the maximum and the largest exponential becomes exactly one.",
    experiment:
      "Move the common offset to 1,000. Watch the probabilities. Now lower the first logit from 2 to 1.5. Which two tokens tie?",
    result:
      "Moving every logit together leaves the bars unchanged. Changing just the first makes “cat” and “sat” equally likely at 1.5. The other three choices still have some weight, so neither leader gets half the distribution.",
    formula:
      "The numerator is the shifted weight for candidate i. The denominator adds the shifted weights of every candidate j. The maximum m keeps the calculation stable. Dividing converts each weight into a probability between zero and one.",
  },
  sampling: {
    question: "How does a model pick one word from a distribution?",
    story:
      "Imagine a strip of paper divided into colored intervals. A token with 40% probability owns 40% of the strip. Pick a point uniformly along it and return the token underneath. That’s sampling. Greedy decoding skips the draw and always takes a highest-scoring token.",
    idea: "Temperature changes the interval lengths. Lowering it magnifies score differences, giving leaders more of the strip. Raising it makes the shares more even. With positive temperature the ordering stays the same, even as the probabilities change.",
    why: "Why offer both Top-K and Top-P?",
    reason:
      "Top-K gives you a head count. Keep three candidates even if the first one already has 99% of the weight. Top-P gives you a coverage target. With a target of 90%, that first candidate alone would be enough. A less certain prediction may need many more candidates to reach the same target.",
    experiment:
      "Set Top-P to 1 and Top-K to 2. Move the draw from 0.55 to 0.70. Then enable greedy decoding. Does the ranking need to change for the selected token to change?",
    result:
      "At temperature 1 the top two logits differ by 0.5. Their normalized shares are about 62% and 38%. A draw of 0.55 lands on “cat” and 0.70 lands on “sat”. Greedy decoding picks “cat” regardless of the draw.",
    formula:
      "Divide each score z by temperature T. The indicator keeps only candidates in the selected set S. The proportionality sign means the remaining exponential weights must be divided by their sum before drawing.",
  },
  "kv-cache": {
    question: "Why can a long conversation exhaust GPU memory?",
    story:
      "Suppose you ask a follow-up question about a long document. The new token needs to attend to earlier positions. Because the model is causal, appending text doesn’t change what those earlier positions could see. Their keys and values are still valid for the same prefix and model.",
    idea: "The engine keeps these vectors in GPU memory. Every attention layer has its own projections, so it needs its own stored vectors. A new token adds a small amount at every layer. Multiply that by thousands of positions and many simultaneous users, and the cache can rival the model weights.",
    why: "How much does one more token cost?",
    reason:
      "At the defaults, one layer stores eight key heads and eight value heads. Each holds 128 numbers of two bytes each. That is 4,096 bytes per layer. Across 32 layers a single position costs 131,072 bytes, or 128 KiB. Now you can estimate memory by counting positions.",
    experiment:
      "Start with 4,096 tokens. Double the batch to two. Then reduce the KV head count from eight to four. Predict whether the final memory use is above or below the original.",
    result:
      "Two independent sequences double the payload from 0.5 to 1 GiB. Halving KV heads brings it back to 0.5 GiB. Changing head count represents a different model configuration. A serving engine cannot freely discard half of a trained model’s heads.",
    formula:
      "Multiply batch B by sequence length S to count positions. Each of L layers stores two tensors with H KV heads of width D at b bytes per element. Divide the resulting bytes by 2³⁰ for GiB or 10⁹ for GB.",
  },
  paged: {
    question: "What if the next memory slot already belongs to another user?",
    story:
      "Imagine two requests growing side by side in GPU memory. The first needs another token, but the next address belongs to the second. There may be plenty of free memory elsewhere. Requiring one contiguous region would force the engine to move data or reserve extra space in advance.",
    idea: "PagedAttention divides the cache into fixed-size blocks. A sequence sees logical blocks in order, starting at zero. The GPU stores each one wherever a free physical block is available. A small table records the correspondence. The attention kernel consults that table when reading earlier keys and values.",
    why: "How does the kernel find a specific token?",
    reason:
      "Think of a book whose pages are stored in different drawers. The page number tells you which drawer to open. The line number tells you where to read inside it. With four tokens per block, indices 0 through 3 share a block. Index 4 starts the next one.",
    experiment:
      "Start at 11 tokens with four slots per block. Increase to 12, then 13. Which change costs another physical block?",
    result:
      "Token 12 fills the last slot of logical block 2. Token 13 starts logical block 3, mapped here to physical block 0. Three slots in that block are now unused. The first three blocks haven’t moved, even though the new physical address is lower.",
    formula:
      "For zero-based token index t and block size s, integer division gives the logical block. The table returns its physical ID. Multiply by s to get the block’s starting slot, then add the remainder. This counts slots, not byte addresses.",
  },
  roofline: {
    question: "Why can a faster GPU leave a kernel just as slow?",
    story:
      "Imagine a kitchen that can cook 300 meals an hour. If deliveries supply ingredients for only 120 meals an hour, adding a second stove won’t help. A GPU has a similar pair of limits. It must move data to its compute units and perform arithmetic on that data.",
    idea: "Arithmetic intensity tells you how much computation you get from each byte moved. If one byte supports 60 floating-point operations, a bandwidth of two trillion bytes per second can feed at most 120 trillion operations per second. The arithmetic units might support 300 trillion, but the data can’t arrive fast enough.",
    why: "Where does the sloping line turn flat?",
    reason:
      "On the left, each increase in work per byte raises the bandwidth ceiling. Eventually it reaches the arithmetic peak. That crossing is the ridge point. To its right, reusing data even more can’t raise the peak arithmetic rate. Real kernels can fall below either ceiling.",
    experiment:
      "Keep intensity at 60 and bandwidth at 2. Raise peak throughput from 300 to 500. Then restore the defaults and raise bandwidth to 4. Which change moves the point upward?",
    result:
      "A higher arithmetic peak leaves the bound at 120 TFLOP/s. Doubling bandwidth raises it to 240. This is why reusing model weights across several requests can help a bandwidth-limited decode kernel. The graph predicts a ceiling for a kernel, not a user’s tokens per second.",
    formula:
      "I is operations per byte and BW is bytes per second. Their product is operations per second. Compare it with peak P in the same units and take the smaller value. The ridge occurs at I = P / BW.",
  },
};
