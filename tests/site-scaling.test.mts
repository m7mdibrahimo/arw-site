// The site under a crowd (INCIDENTS #1868): any number of copies of the worker, a database read through its indexes and
// its read replicas, a shared cache, and mails and invoice notices done in the background.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { schemaOnce } from '../worker/src/once';
import { readDb } from '../worker/src/db';
import { cached } from '../worker/src/cache';
import { runJobs, enqueue, jobProblems, waitFor, MAX_RETRIES, FAILED_KEY } from '../worker/src/jobs';
import { sendMail, deliverMail, ensureMembers } from '../worker/src/members';
import { ensurePremium, runInvoice } from '../worker/src/premium';
import { ensureFollows } from '../worker/src/follows';
import { ensureEarly } from '../worker/src/early';
import { ensureOk } from '../worker/src/okru';
import { ensureReports } from '../worker/src/chat';
import { ensureTable as ensureComments } from '../worker/src/comments';
import { ensureClub } from '../worker/src/club';

/** D1's interface over one SQLite database; each call to it is a new copy of the worker looking at the same database */
function copyOf(raw: DatabaseSync, log: string[] = []) {
  const stmt = (sql: string, args: unknown[] = []): any => ({
    sql, bind: (...a: unknown[]) => stmt(sql, a),
    all: async () => { log.push(sql); return { results: raw.prepare(sql).all(...(args as any[])) }; },
    first: async () => { log.push(sql); return raw.prepare(sql).get(...(args as any[])) ?? null; },
    run: async () => { log.push(sql); const r = raw.prepare(sql).run(...(args as any[])); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: (sql: string) => stmt(sql), batch: async (l: any[]) => { const out = []; for (const s of l) out.push(await (/^\s*select/i.test(s.sql) ? s.all() : s.run())); return out; } } as any;
}
const kv = (m = new Map<string, string>()) => ({ m, get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => { m.set(k, v); }, delete: async (k: string) => { m.delete(k); } }) as any;
const everything = async (db: any) => { for (const f of [ensureMembers, ensureComments, ensurePremium, ensureFollows, ensureEarly, ensureOk, ensureReports, ensureClub]) await f(db); };

test('the tables are set up once for all the copies, not once a copy', async () => {
  const raw = new DatabaseSync(':memory:');
  await everything(copyOf(raw));
  const log: string[] = [];
  await everything(copyOf(raw, log));
  assert.deepEqual(log, ['SELECT k, v FROM schema_marks']);
});

test('a setup that changed runs again, and one that failed is not marked done', async () => {
  const raw = new DatabaseSync(':memory:');
  let n = 0;
  await schemaOnce(copyOf(raw), 'x', async () => { n++; });
  await schemaOnce(copyOf(raw), 'x', async () => { n++; });
  assert.equal(n, 1);
  await schemaOnce(copyOf(raw), 'x', async () => { n += 10; });
  assert.equal(n, 11);
  // a column that couldn't be added (not because it's there): the next copy tries again
  const bad = async (alter: any) => { n += 100; await alter('ALTER TABLE nowhere ADD COLUMN a INTEGER'); };
  await schemaOnce(copyOf(raw), 'y', bad); await schemaOnce(copyOf(raw), 'y', bad);
  assert.equal(n, 211);
  await assert.rejects(schemaOnce(copyOf(raw), 'z', async () => { throw new Error('cut off'); }));
  assert.equal(raw.prepare("SELECT COUNT(*) AS n FROM schema_marks WHERE k IN ('y', 'z')").get()!.n, 0);
});

test('the queries that read whole tables go through an index', async () => {
  const raw = new DatabaseSync(':memory:');
  await everything(copyOf(raw));
  for (const sql of [
    'SELECT id, premium_until FROM members WHERE premium_until > 1 AND premium_until <= 2 ORDER BY premium_until LIMIT 5',
    'SELECT COUNT(*) FROM members WHERE last_seen > 1', 'SELECT COUNT(*) FROM members WHERE created > 1',
    'SELECT * FROM members WHERE official = 1 ORDER BY id LIMIT 1', 'SELECT id FROM members WHERE chat_mute > 1 ORDER BY chat_mute DESC',
    'SELECT COUNT(*) FROM member_inbox WHERE member = 1 AND read = 0', 'UPDATE member_inbox SET pushed = 1 WHERE member = 1 AND pushed = 0',
    "DELETE FROM member_tokens WHERE member = 1 AND kind = 'verify'", "SELECT id FROM premium_payments WHERE status = 'paid' AND paid_at > 1 ORDER BY paid_at DESC",
    'SELECT id FROM premium_requests WHERE member = 1 ORDER BY id DESC', 'SELECT id FROM premium_requests WHERE created > 1 ORDER BY created DESC',
    'SELECT k, vault FROM early_media WHERE until <= 1 ORDER BY until LIMIT 5', "SELECT vid FROM early_ok WHERE k = 'a'", 'SELECT * FROM chat_reports WHERE done = 0 ORDER BY at DESC',
  ]) {
    const plan = raw.prepare(`EXPLAIN QUERY PLAN ${sql}`).all().map((r: any) => r.detail).join(' ; ');
    assert.doesNotMatch(plan, /TEMP B-TREE/, `${sql} → ${plan}`);
    assert.match(plan, /SEARCH|USING (COVERING )?INDEX/, `${sql} → ${plan}`);
  }
  // the member's own index for their unread count and for «pushed», not the one of the whole site's
  assert.match((raw.prepare('EXPLAIN QUERY PLAN UPDATE member_inbox SET pushed = 1 WHERE member = 1 AND pushed = 0').all()[0] as any).detail, /member_inbox_topush/);
});

test('a public read goes to a replica, and works where there are none', () => {
  const asked: string[] = [], session = {};
  assert.equal(readDb({ withSession: (c: string) => { asked.push(c); return session; } } as any), session);
  assert.deepEqual(asked, ['first-unconstrained']);
  const plain: any = {};
  assert.equal(readDb(plain), plain);
});

test('the shared cache: one read of the database for every copy, again when it is old, the last answer when the database fails', async () => {
  const shared = new Map<string, string>();
  let n = 0;
  const load = async () => ({ n: ++n });
  assert.deepEqual(await cached(kv(shared), 'a', 60_000, load, 1000), { n: 1 });
  assert.deepEqual(await cached(kv(shared), 'a', 60_000, load, 2000), { n: 1 }); // another copy
  assert.deepEqual(await cached(kv(shared), 'a', 60_000, load, 70_000), { n: 2 });
  const down = async () => { throw new Error('D1 down'); };
  assert.deepEqual(await cached(kv(shared), 'a', 60_000, down as any, 200_000), { n: 2 });
  await assert.rejects(cached(kv(), 'a', 60_000, down as any));
  // KV down: the answer still comes
  const broken: any = { get: async () => { throw new Error('KV'); }, put: async () => { throw new Error('KV'); } };
  assert.deepEqual(await cached(broken, 'a', 60_000, async () => 5), 5);
});

test('a mail goes in the queue; without one, or when it refuses, it is sent at once', async () => {
  const sent: any[] = [], queued: any[] = [];
  const f: any = async (_u: string, i: any) => { sent.push(i); return new Response('{}'); };
  const env: any = { RESEND_API_KEY: 'k', PUSH_KV: kv(), JOBS: { send: async (j: any) => { queued.push(j); } } };
  assert.equal(await sendMail(env, 'a@example.com', 's', '<p>h</p>', f), true);
  assert.equal(sent.length, 0); assert.equal(queued[0].t, 'mail');
  assert.equal(await sendMail({ ...env, JOBS: { send: async () => { throw new Error('full'); } } }, 'a@example.com', 's', 'h', f), true);
  assert.equal(await sendMail({ ...env, JOBS: undefined }, 'a@example.com', 's', 'h', f), true);
  assert.equal(sent.length, 2);
  assert.equal(await sendMail({ ...env, RESEND_API_KEY: '' }, 'a@example.com', 's', 'h', f), false);
  assert.equal(await enqueue({}, queued[0]), false);
  // the same mail tried twice carries the same id, so it arrives once
  await deliverMail(env, queued[0], f); await deliverMail(env, queued[0], f);
  assert.equal(sent[2].headers['Idempotency-Key'], queued[0].id); assert.equal(sent[3].headers['Idempotency-Key'], queued[0].id);
  for (const [status, out] of [[200, 'done'], [422, 'drop'], [429, 'retry'], [500, 'retry'], [401, 'retry']] as const)
    assert.equal(await deliverMail(env, queued[0], (async () => new Response('', { status })) as any), out);
});

test('the queue tries again later, and says so when it gives up', async () => {
  const env: any = { PUSH_KV: kv() };
  const msg = (body: any, attempts = 1) => { const m: any = { body, attempts, did: '', ack() { m.did += 'ack'; }, retry(o: any) { m.did += `retry${o.delaySeconds}`; } }; return m; };
  const run = (out: any) => ({ mail: async () => { if (out === 'throw') throw new Error('x'); return out; }, invoice: async () => out });
  const go = async (out: any, attempts = 1, body: any = { t: 'mail' }) => { const m = msg(body, attempts); await runJobs({ messages: [m] }, env, run(out)); return m.did; };
  assert.equal(await go('done'), 'ack'); assert.equal(await go('none', 1, { t: 'invoice' }), 'ack');
  assert.equal(await go('retry'), `retry${waitFor(1)}`); assert.equal(await go('throw', 3), `retry${waitFor(3)}`);
  assert.equal(env.PUSH_KV.m.size, 0);
  assert.equal(await go('retry', MAX_RETRIES + 1), 'ack');
  const lost = JSON.parse(env.PUSH_KV.m.get(FAILED_KEY));
  assert.equal(jobProblems(lost, lost.at + 1000)[0].code, 'jobs_failed'); assert.deepEqual(jobProblems(lost, lost.at + 2 * 86_400_000), []);
  assert.match(readFileSync('worker/wrangler.toml', 'utf8'), new RegExp(`max_retries = ${MAX_RETRIES}\\b`));
});

test('an invoice notice does nothing while the owner turns memberships on by hand', async () => {
  assert.equal(await runInvoice({ ANALYTICS: copyOf(new DatabaseSync(':memory:')), PUSH_KV: kv(), FAWATERK_API_KEY: 'k' } as any, { t: 'invoice', invoice: '1' }), 'none');
});
