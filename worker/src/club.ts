// «تصويت المشتركين» and «لوحة الشرف» (owner 2026-12-18, from three pictures: «نفّذ التلاتة»).
//   GET  /premium/club           anyone: the open poll (or the last one's result, for a week), and the board's names.
//                                With a member's session: their own vote, and whether their name is on the board
//   POST /premium/vote           {poll, choice}  a premium member's one vote, changed as they like until it ends
//   POST /premium/honor          {on}            a premium member puts their name on the board, or takes it off
//   POST /api/studio/premium/poll the panel: {action: create | close | delete}
// Every number is counted from the votes; a name is on the board only by its member's own choice, and only while their
// membership runs. Nothing here turns a membership on (that stays by hand). The page: assets/club.js.
import { schemaOnce } from "./once";
import { readDb } from "./db";
import { cached, forget } from "./cache";

const DAY = 86_400_000;
const RESULT_DAYS = 7;
export const BOARD = 12;

export async function ensureClub(db: D1Database): Promise<void> {
  await schemaOnce(db, "club", () => db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS premium_polls (id INTEGER PRIMARY KEY AUTOINCREMENT, q TEXT NOT NULL, options TEXT NOT NULL, created INTEGER NOT NULL, ends INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS premium_votes (poll INTEGER NOT NULL, member INTEGER NOT NULL, choice INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (poll, member))"),
    db.prepare("CREATE TABLE IF NOT EXISTS premium_honor (member INTEGER PRIMARY KEY, at INTEGER NOT NULL)"),
  ]));
}

/** Whole percentages that add up to 100 (the largest remainders get what rounding down left) */
export function shares(counts: number[]): number[] {
  const all = counts.reduce((a, b) => a + b, 0);
  if (!all) return counts.map(() => 0);
  const exact = counts.map(n => (n * 100) / all), out = exact.map(Math.floor);
  const order = exact.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let left = 100 - out.reduce((a, b) => a + b, 0), k = 0; left > 0; left--, k++) out[order[k][1]]++;
  return out;
}
async function countsOf(db: D1Database, poll: number, n: number): Promise<number[]> {
  const rows = (await db.prepare("SELECT choice, COUNT(*) AS n FROM premium_votes WHERE poll = ?1 GROUP BY choice").bind(poll).all<any>()).results || [];
  const out = new Array(n).fill(0);
  for (const r of rows) if (r.choice >= 0 && r.choice < n) out[r.choice] = Number(r.n);
  return out;
}

/** What the page draws. `premium`: the session's membership is on */
export async function clubState(db: D1Database, me: any, premium: boolean, now = Date.now(), ready = false) {
  if (!ready) await ensureClub(db);
  const p: any = await db.prepare("SELECT * FROM premium_polls WHERE ends > ?1 ORDER BY id DESC LIMIT 1").bind(now - RESULT_DAYS * DAY).first();
  let poll: any = null;
  if (p) {
    const options: string[] = JSON.parse(p.options), counts = await countsOf(db, p.id, options.length), closed = p.ends <= now;
    const top = Math.max(...counts), pct = shares(counts);
    // a poll that ended with no vote has no result to show
    if (!closed || top > 0) {
      const mine: any = me ? await db.prepare("SELECT choice FROM premium_votes WHERE poll = ?1 AND member = ?2").bind(p.id, me.id).first() : null;
      poll = { id: p.id, q: p.q, ends: p.ends, closed, none: top === 0, options: options.map((t, i) => ({ t, p: pct[i], top: top > 0 && counts[i] === top })), mine: mine ? mine.choice : null };
    }
  }
  const on = "FROM premium_honor h JOIN members m ON m.id = h.member WHERE m.premium_until > ?1 AND m.banned = 0 AND m.official = 0";
  const names = (await db.prepare(`SELECT m.username, m.display, m.pic, m.premium_since ${on} ORDER BY m.premium_since ASC, h.at ASC LIMIT ${BOARD}`).bind(now).all<any>()).results || [];
  const total = names.length < BOARD ? names.length : Number((await db.prepare(`SELECT COUNT(*) AS n ${on}`).bind(now).first<any>())?.n) || 0;
  const out: any = { ok: true, poll, honor: names.map((m: any) => ({ n: m.display || m.username, pic: m.pic || "", since: Number(m.premium_since) || 0 })), honorTotal: total };
  if (me) out.me = { premium, official: !!me.official, honor: !!(await db.prepare("SELECT member FROM premium_honor WHERE member = ?1").bind(me.id).first()) };
  return out;
}

/** /premium/club, /premium/vote and /premium/honor; null for any other address. `me`: the session's member, or null */
export async function handleClub(path: string, request: Request, db: D1Database, me: any, premium: boolean, body: any, reply: (b: unknown, s?: number) => Response, now = Date.now(), kv?: KVNamespace): Promise<Response | null> {
  if (path === "/premium/club" && request.method === "GET") {
    // everyone signed out sees the same board and vote: made once a minute for all of them, from a read replica
    const state = () => ensureClub(db).then(() => clubState(me ? db : readDb(db), me, premium, now, true));
    const r = reply(me || !kv ? await state() : await cached(kv, "club", 60_000, state, now));
    if (!me) r.headers.set("Cache-Control", "public, max-age=60");
    return r;
  }
  const vote = path === "/premium/vote", honor = path === "/premium/honor";
  if ((!vote && !honor) || request.method !== "POST") return null;
  if (!me) return reply({ ok: false, signedOut: true, error: "سجل دخولك أولا." }, 401);
  await ensureClub(db);
  if (honor) {
    if (!body.on) { await db.prepare("DELETE FROM premium_honor WHERE member = ?1").bind(me.id).run(); await forget(kv, "club"); return reply(await clubState(db, me, premium, now)); }
    if (!premium || me.official) return reply({ ok: false, error: "لوحة الشرف للأعضاء المميزين." }, 403);
    await db.prepare("INSERT INTO premium_honor (member, at) VALUES (?1, ?2) ON CONFLICT(member) DO NOTHING").bind(me.id, now).run();
    await forget(kv, "club");
    return reply(await clubState(db, me, premium, now));
  }
  if (!premium) return reply({ ok: false, error: "التصويت للأعضاء المميزين." }, 403);
  const p: any = await db.prepare("SELECT * FROM premium_polls WHERE id = ?1").bind(Number(body.poll) || 0).first();
  if (!p) return reply({ ok: false, error: "هذا التصويت غير موجود." }, 404);
  if (p.ends <= now) return reply({ ok: false, error: "انتهى هذا التصويت." }, 409);
  const choice = Number(body.choice);
  if (!Number.isInteger(choice) || choice < 0 || choice >= JSON.parse(p.options).length) return reply({ ok: false, error: "اختر عرضا من القائمة." }, 400);
  await db.prepare("INSERT INTO premium_votes (poll, member, choice, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(poll, member) DO UPDATE SET choice = ?3, at = ?4").bind(p.id, me.id, choice, now).run();
  await forget(kv, "club");
  return reply(await clubState(db, me, premium, now));
}

// ── the panel ────────────────────────────────────────────────────────────────
export async function studioPolls(db: D1Database, now = Date.now()) {
  await ensureClub(db);
  const rows = (await db.prepare("SELECT * FROM premium_polls ORDER BY id DESC LIMIT 20").all<any>()).results || [];
  const polls = [];
  for (const p of rows) { const options = JSON.parse(p.options); polls.push({ id: p.id, q: p.q, created: p.created, ends: p.ends, closed: p.ends <= now, options, votes: await countsOf(db, p.id, options.length) }); }
  return polls;
}
const clean = (x: unknown, n: number) => String(x || "").replace(/\s+/g, " ").trim().slice(0, n);
/** The owner's vote: made, closed or deleted; what everyone sees is made again (./cache) */
export async function studioPoll(db: D1Database | undefined, b: any, now = Date.now(), kv?: KVNamespace): Promise<any> {
  const r = await pollAction(db, b, now);
  if (r.success) await forget(kv, "club");
  return r;
}
async function pollAction(db: D1Database | undefined, b: any, now: number): Promise<any> {
  if (!db) return { success: false, error: "مش متاح دلوقتي." };
  await ensureClub(db);
  const id = Number(b.id) || 0;
  if (b.action === "close") {
    const r = await db.prepare("UPDATE premium_polls SET ends = ?1 WHERE id = ?2 AND ends > ?1").bind(now, id).run();
    return r.meta?.changes ? { success: true } : { success: false, error: "التصويت ده خلصان أو مش موجود." };
  }
  if (b.action === "delete") {
    const r = await db.prepare("DELETE FROM premium_polls WHERE id = ?1").bind(id).run();
    await db.prepare("DELETE FROM premium_votes WHERE poll = ?1").bind(id).run();
    return r.meta?.changes ? { success: true } : { success: false, error: "التصويت ده مش موجود." };
  }
  if (b.action !== "create") return { success: false, error: "طلب مش مفهوم." };
  const options = [...new Set((Array.isArray(b.options) ? b.options : []).map((x: unknown) => clean(x, 80)).filter(Boolean))];
  if (options.length < 2 || options.length > 5) return { success: false, error: "اكتب من عرضين لخمسة، من غير تكرار." };
  const days = Math.round(Number(b.days));
  if (!(days >= 1 && days <= 30)) return { success: false, error: "مدة التصويت من يوم لـ30 يوم." };
  // one at a time: a running poll is closed by hand first, its votes are never dropped by mistake
  if (await db.prepare("SELECT id FROM premium_polls WHERE ends > ?1").bind(now).first()) return { success: false, error: "فيه تصويت شغال. اقفله الأول وبعدها اعمل واحد جديد." };
  const r: any = await db.prepare("INSERT INTO premium_polls (q, options, created, ends) VALUES (?1, ?2, ?3, ?4) RETURNING id").bind(clean(b.q, 120) || "أي عرض نترجمه لكم بعد ذلك؟", JSON.stringify(options), now, now + days * DAY).first();
  return { success: true, id: r?.id || 0 };
}
