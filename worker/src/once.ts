// Table setup, run once per isolate and remembered only after it worked (2026-10-15). A promise shared between requests
// stays pending for ever when the request that started it is cut off (a visitor leaving the page): the Workers runtime
// never settles one request's I/O inside another. Every later request then waited on it, so the community stayed on
// «جار الاتصال…» and the panel's «الأعضاء» kept spinning. Now each request that finds it not done runs it itself (every
// step is «IF NOT EXISTS», or an ALTER whose failure is fine), and the first one that finishes marks it done.
const done = new WeakMap<object, Set<string>>();
export async function once(db: object, key: string, run: () => Promise<unknown>): Promise<void> {
  if (done.get(db)?.has(key)) return;
  await run();
  let s = done.get(db);
  if (!s) done.set(db, (s = new Set()));
  s.add(key);
}

// ── the same, remembered by the database itself ─────────────────────────────
// The worker runs as many copies as the visitors need, and each new copy used to set every table up again: ~13,000 times
// a week, ~20 statements one after the other before the visitor's own query, and 54 million rows read in a month for
// one check of the members' addresses (INCIDENTS #1868). What was done is now written in D1 (schema_marks), so a new copy
// reads one small table and goes on. The mark carries the setup's own code: change it, and it runs once more, once.
export type Alter = (sql: string) => Promise<void>;
const marks = new WeakMap<object, Map<string, string>>();
export function fingerprint(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return `${(h >>> 0).toString(16)}-${s.length}`;
}
/** `alter` runs one «ALTER TABLE … ADD COLUMN»: a column already there is fine; any other failure leaves the setup
 *  unmarked, so the next copy tries again */
export async function schemaOnce(db: D1Database, key: string, run: (alter: Alter) => Promise<unknown>): Promise<void> {
  if (done.get(db)?.has(key)) return;
  let known = marks.get(db);
  if (!known) {
    known = new Map();
    try { for (const r of (await db.prepare("SELECT k, v FROM schema_marks").all<{ k: string; v: string }>()).results || []) known.set(r.k, r.v); }
    catch { /* no marks yet: everything below is «IF NOT EXISTS» */ }
    marks.set(db, known);
  }
  const v = fingerprint(run.toString());
  if (known.get(key) !== v) {
    let whole = true;
    await run(async (sql) => {
      try { await db.prepare(sql).run(); }
      catch (e: any) { if (!/duplicate column/i.test(String(e?.message || e))) { whole = false; console.log(`[schema] ${key}: ${e?.message || e}`); } }
    });
    if (whole) {
      known.set(key, v);
      await db.batch([
        db.prepare("CREATE TABLE IF NOT EXISTS schema_marks (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)"),
        db.prepare("INSERT INTO schema_marks (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at").bind(key, v, Date.now()),
      ]).catch(() => null);
    }
  }
  let s = done.get(db);
  if (!s) done.set(db, (s = new Set()));
  s.add(key);
}
