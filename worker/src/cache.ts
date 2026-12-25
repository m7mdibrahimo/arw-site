// The site's shared fast cache (INCIDENTS #1868), what Redis does elsewhere: an answer that costs the database something and
// is the same for everyone is made once and kept for a short while. Two steps: this copy of the worker's own memory, then
// KV, which every copy in every city reads. Nothing is only here: a copy that goes, or a KV that fails, costs one more
// read of the database. For public answers only, never a member's.
const memory = new WeakMap<object, Map<string, { at: number; v: string }>>();
const MAX = 200;
export async function cached<T>(kv: KVNamespace, key: string, ttlMs: number, load: () => Promise<T>, now = Date.now()): Promise<T> {
  let mem = memory.get(kv);
  if (!mem) memory.set(kv, (mem = new Map()));
  const fresh = (e: { at: number } | null | undefined) => !!e && now - e.at >= 0 && now - e.at < ttlMs;
  const here = mem.get(key);
  if (fresh(here)) return JSON.parse(here!.v);
  const k = `cache:${key}`;
  let kept: { at: number; v: string } | null = null;
  try { kept = JSON.parse((await kv.get(k)) || "null"); } catch { kept = null; }
  const keep = (e: { at: number; v: string }) => { if (mem!.size >= MAX) mem!.clear(); mem!.set(key, e); };
  if (fresh(kept) && typeof kept!.v === "string") { keep(kept!); return JSON.parse(kept!.v); }
  let value: T;
  // the database didn't answer: the last answer, however old, rather than nothing
  try { value = await load(); } catch (e) { if (typeof kept?.v === "string") return JSON.parse(kept.v); throw e; }
  const e = { at: now, v: JSON.stringify(value) };
  keep(e);
  await kv.put(k, JSON.stringify(e), { expirationTtl: Math.max(300, Math.ceil(ttlMs / 1000) * 5) }).catch(() => {});
  return value;
}
/** What's behind it changed: made again at the next call (a copy that kept it in its own memory follows within its time) */
export async function forget(kv: KVNamespace | undefined, key: string): Promise<void> {
  if (!kv) return;
  memory.get(kv)?.delete(key);
  await kv.delete(`cache:${key}`).catch(() => {});
}
