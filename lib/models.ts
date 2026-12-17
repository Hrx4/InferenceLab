export const memory = (
  tokens: number,
  layers: number,
  heads: number,
  width: number,
  bytes: number,
  batch: number,
) => 2 * tokens * layers * heads * width * bytes * batch;
export function softmax(a: number[]) {
  const m = Math.max(...a),
    e = a.map((v) => Math.exp(v - m)),
    s = e.reduce((x, y) => x + y, 0);
  return e.map((x) => x / s);
}
export function attention(mask: boolean, temp: number) {
  return Array.from({ length: 6 }, (_, i) =>
    softmax(
      Array.from({ length: 6 }, (_, j) =>
        mask && j > i ? -Infinity : (Math.cos(i * 3 + j * 5) * 2) / temp,
      ),
    ),
  );
}
export function allocate(n: number, size: number) {
  return [5, 2, 7, 0, 4, 1, 6, 3]
    .slice(0, Math.ceil(n / size))
    .map((id, i) => ({ id, used: Math.min(size, n - i * size) }));
}
export function roof(x: number, b: number, p: number) {
  return Math.min(x * b, p);
}
export function generation(prompt: number, out: number, step: number) {
  return {
    cached: step ? prompt + step - 1 : 0,
    generated: Math.min(step, out),
    rounds: step ? step - 1 : 0,
  };
}
