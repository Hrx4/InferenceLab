export function reuse(prompt: number, outputs: number) {
  const passes = Array.from({ length: outputs }, (_, j) => ({
    full: prompt + j,
    cached: j ? 1 : prompt,
  }));
  return {
    passes,
    full: passes.reduce((s, p) => s + p.full, 0),
    cached: prompt + outputs - 1,
  };
}
export function packing(lengths: number[], size: number) {
  const rows = lengths.map((n) => ({ n, slots: Math.ceil(n / size) * size }));
  const slots = rows.reduce((s, r) => s + r.slots, 0),
    used = lengths.reduce((a, b) => a + b, 0);
  return { rows, slots, used, waste: slots - used, blocks: slots / size };
}
export function prefix(a: string, b: string, size: number) {
  const left = a.trim().split(/\s+/).filter(Boolean),
    right = b.trim().split(/\s+/).filter(Boolean);
  let same = 0;
  while (
    same < Math.min(left.length, right.length) &&
    left[same] === right[same]
  )
    same++;
  const shared = Math.floor(same / size);
  const rows = [left, right].map((tokens, row) =>
    Array.from({ length: Math.ceil(tokens.length / size) }, (_, i) => ({
      id: row && i >= shared ? Math.ceil(left.length / size) + i - shared : i,
      tokens: tokens.slice(i * size, (i + 1) * size),
      refs: i < shared ? 2 : 1,
    })),
  );
  return {
    rows,
    same,
    shared,
    skipped: shared * size,
    physical: rows[0].length + rows[1].length - shared,
  };
}
export type Branch = { pool: string[]; tables: Record<string, number[]> };
export const initial: Branch = { pool: ["ABCD", "EF"], tables: { A: [0, 1] } };
export function refs(state: Branch, id: number) {
  return Object.values(state.tables).filter((row) => row.includes(id)).length;
}
export function fork(state: Branch): Branch {
  return { ...state, tables: { ...state.tables, B: [...state.tables.A] } };
}
export function release(state: Branch, key: string): Branch {
  const tables = { ...state.tables };
  delete tables[key];
  return { ...state, tables };
}
export function append(state: Branch, key: string, token: string): Branch {
  const ids = [...state.tables[key]],
    pool = [...state.pool];
  let tail = ids[ids.length - 1];
  const full = pool[tail].length === 4;
  if (full || refs(state, tail) > 1) {
    const free = pool.findIndex((_, i) => refs(state, i) === 0);
    const next = free < 0 ? pool.length : free;
    pool[next] = full ? "" : pool[tail];
    if (full) ids.push(next);
    else ids[ids.length - 1] = next;
    tail = next;
  }
  pool[tail] += token;
  return { pool, tables: { ...state.tables, [key]: ids } };
}
export function mapping(q: number, kv: number, tokens: number) {
  if (q % kv || kv > q) throw Error("Uneven groups");
  return {
    ids: Array.from({ length: q }, (_, i) => Math.floor((i * kv) / q)),
    bytes: 2 * kv * 128 * 2 * tokens,
    ratio: q / kv,
  };
}
export function quantize(data: number[], bits: number) {
  const limit = 2 ** (bits - 1) - 1,
    scale = Math.max(...data.map(Math.abs)) / limit || 1;
  const values = data.map((x) => {
    const code = Math.round(x / scale),
      restored = code * scale;
    return { x, code, restored, error: Math.abs(x - restored) };
  });
  return {
    scale,
    values,
    mae: values.reduce((s, v) => s + v.error, 0) / data.length,
    bytes: Math.ceil((data.length * bits) / 8) + 4,
  };
}
