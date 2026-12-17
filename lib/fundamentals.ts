import { softmax } from "./models";
const vocab = ["the", "cat", "sat", "on", "mat", "at", "s", " "];
export function encode(text: string, merge: boolean) {
  const result: { piece: string; id: number; vector: number[] }[] = [];
  while (text) {
    const piece =
      (merge && vocab.find((x) => text.startsWith(x))) || Array.from(text)[0];
    const id = vocab.includes(piece)
      ? vocab.indexOf(piece)
      : 8 + piece.codePointAt(0)!;
    result.push({
      piece,
      id,
      vector: [Math.sin(id), Math.cos(id), Math.sin(id + 2), Math.cos(id + 2)],
    });
    text = text.slice(piece.length);
  }
  return result;
}
export const words = ["cat", "sat", "on", "mat", "end"];
export const scores = [2, 1.5, 1, 0, -1];
export function distribution(
  z: number[],
  temperature: number,
  k: number,
  p: number,
) {
  const order = z.map((_, i) => i).sort((i, j) => z[j] - z[i] || i - j);
  const top = order.slice(0, k);
  const prob = softmax(top.map((i) => z[i] / temperature));
  let sum = 0;
  const keep = top.filter((_, i) => {
    const take = p === 1 || sum < p;
    sum += prob[i];
    return take;
  });
  return softmax(
    z.map((v, i) => (keep.includes(i) ? v / temperature : -Infinity)),
  );
}
export function sample(prob: number[], u: number) {
  let s = 0;
  for (let i = 0; i < prob.length; i++) {
    s += prob[i];
    if (u < s) return i;
  }
  return prob.reduce((last, x, i) => (x > 0 ? i : last), 0);
}
export function generate(start: number, count: number, seed: number) {
  const history = [start];
  let likelihood = 1;
  for (let t = 0; t < count; t++) {
    const prev = history[history.length - 1];
    if (prev === 4) break;
    const z = words.map((_, i) => (i === prev + 1 ? 2 : i === 4 ? -1 : 0));
    const prob = softmax(z);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const next = sample(prob, seed / 2 ** 32);
    history.push(next);
    likelihood *= prob[next];
  }
  return { history, likelihood };
}
export function head(q: number, key: number) {
  const keys = [1, key, -1],
    values = [2, -1, 1];
  const weights = softmax(keys.map((x) => x * q));
  const mixed = weights.reduce((sum, w, i) => sum + w * values[i], 0);
  const residual = q + mixed,
    hidden = residual + Math.max(0, residual) * 0.5;
  return {
    keys,
    values,
    weights,
    mixed,
    residual,
    hidden,
    logits: [hidden, -hidden],
  };
}
