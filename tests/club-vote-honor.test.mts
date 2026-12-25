// «تصويت المشتركين»، «فاتك هذا الأسبوع» و«لوحة الشرف» (owner 2026-12-18): worker/src/club.ts, assets/club.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { handleMembers } from '../worker/src/members';
import { handlePremium, studioPremium } from '../worker/src/premium';
import { shares, studioPoll } from '../worker/src/club';

const DAY = 864e5;
function d1() {
  const db = new DatabaseSync(':memory:');
  const stmt = (sql: string, args: unknown[] = []): any => ({
    sql, args, bind: (...a: unknown[]) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...(args as any[])) }),
    first: async () => db.prepare(sql).get(...(args as any[])) ?? null,
    run: async () => { const r = db.prepare(sql).run(...(args as any[])); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: (sql: string) => stmt(sql), batch: async (l: any[]) => { const o = []; for (const s of l) o.push(/^\s*select/i.test(s.sql) ? await s.all() : await s.run()); return o; } };
}
const kv = () => { const m = new Map<string, string>(); return { m, get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => { m.set(k, v); }, delete: async (k: string) => { m.delete(k); } }; };
const env = (): any => ({ ANALYTICS: d1(), PUSH_KV: kv() });
async function member(e: any, username: string, days = 0) {
  const cap: any = await (await handleMembers(new Request('https://w/members/captcha'), e, new URL('https://w/members/captcha'))).json();
  const r: any = await (await handleMembers(new Request('https://w/members/signup', { method: 'POST', body: JSON.stringify({ username, email: `${username}@example.com`, password: 'raw2026night', first_name: 'كريم', last_name: 'سعيد', captcha: { id: cap.id, answer: e.PUSH_KV.m.get(`members:cap:${cap.id}`) } }), headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `1.2.4.${username.length}` } }), e, new URL('https://w/members/signup'))).json();
  assert.ok(r.token, JSON.stringify(r));
  if (days) await e.ANALYTICS.prepare('UPDATE members SET premium_until = ?1, premium_since = ?2 WHERE id = ?3').bind(Date.now() + days * DAY, Date.now() - 40 * DAY, r.member.id).run();
  return r as { token: string; member: any };
}
const call = async (e: any, path: string, body?: any, token = '', now?: number) => {
  const r = await handlePremium(new Request(`https://w${path}`, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers: token ? { Authorization: `Bearer ${token}` } : {} }), e, new URL(`https://w${path}`), now);
  return { status: r.status, cache: r.headers.get('Cache-Control'), body: await r.json() as any };
};

test('percentages are whole and add up to 100; no votes is 0, never a made-up share', () => {
  assert.deepEqual(shares([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(shares([2, 1]), [67, 33]);
  assert.deepEqual(shares([0, 0]), [0, 0]);
});

test('the poll: everyone sees it, only a premium member votes, once, and may change it', async () => {
  const e = env(), v = await member(e, 'visitor_1'), p = await member(e, 'premium_1', 20), q = await member(e, 'premium_2', 20);
  assert.equal((await call(e, '/premium/club')).body.poll, null);
  assert.equal((await studioPoll(e.ANALYTICS, { action: 'create', options: ['سمرسلام 2002'], days: 7 }, undefined, e.PUSH_KV)).success, false, 'two shows at least');
  assert.equal((await studioPoll(e.ANALYTICS, { action: 'create', options: ['أ', ' أ '], days: 7 }, undefined, e.PUSH_KV)).success, false, 'the same show twice is one');
  const made = await studioPoll(e.ANALYTICS, { action: 'create', options: ['رويال رامبل 2001', 'سمرسلام 2002', ''], days: 7 }, undefined, e.PUSH_KV);
  assert.equal(made.success, true);
  assert.equal((await studioPoll(e.ANALYTICS, { action: 'create', options: ['أ', 'ب'], days: 7 }, undefined, e.PUSH_KV)).success, false, 'one at a time');
  const anon = await call(e, '/premium/club');
  assert.deepEqual([anon.body.poll.options.map((o: any) => o.p), anon.body.poll.none, anon.body.me], [[0, 0], true, undefined]);
  assert.match(anon.cache || '', /public, max-age=60/);
  const vote = { poll: made.id, choice: 1 };
  assert.equal((await call(e, '/premium/vote', vote)).status, 401);
  assert.equal((await call(e, '/premium/vote', vote, v.token)).status, 403);
  assert.equal((await call(e, '/premium/vote', { poll: made.id, choice: 5 }, p.token)).status, 400);
  const mine = await call(e, '/premium/vote', vote, p.token);
  assert.equal(mine.body.poll.mine, 1);
  assert.match(mine.cache || '', /no-store/);
  await call(e, '/premium/vote', { poll: made.id, choice: 0 }, p.token);
  await call(e, '/premium/vote', vote, q.token);
  const after = (await call(e, '/premium/club')).body.poll;
  assert.deepEqual(after.options.map((o: any) => o.p), [50, 50]);
  assert.equal('votes' in after, false, 'how many voted stays in the panel');
  assert.deepEqual((await studioPremium(e)).polls[0].votes, [1, 1]);
  // ended: the result for a week, no more votes, then gone
  assert.equal((await call(e, '/premium/vote', vote, p.token, Date.now() + 8 * DAY)).status, 409);
  assert.equal((await call(e, '/premium/club', undefined, '', Date.now() + 8 * DAY)).body.poll.closed, true);
  assert.equal((await call(e, '/premium/club', undefined, '', Date.now() + 15 * DAY)).body.poll, null);
  assert.equal((await studioPoll(e.ANALYTICS, { action: 'close', id: made.id }, Date.now() + 1000, e.PUSH_KV)).success, true);
  assert.equal((await studioPoll(e.ANALYTICS, { action: 'delete', id: made.id }, undefined, e.PUSH_KV)).success, true);
  assert.equal((await call(e, '/premium/club')).body.poll, null);
});

test('the board: a name only by its member\'s choice, and only while the membership runs', async () => {
  const e = env(), v = await member(e, 'visitor_1'), p = await member(e, 'premium_1', 20);
  assert.deepEqual((await call(e, '/premium/club')).body.honor, [], 'nobody is put there for being a member');
  assert.equal((await call(e, '/premium/honor', { on: true }, v.token)).status, 403);
  const on = await call(e, '/premium/honor', { on: true }, p.token);
  assert.equal(on.body.me.honor, true);
  const seen = (await call(e, '/premium/club')).body;
  assert.equal(seen.honor.length, 1);
  assert.deepEqual(Object.keys(seen.honor[0]).sort(), ['n', 'pic', 'since'], 'no e-mail, no id');
  assert.deepEqual((await call(e, '/premium/club', undefined, '', Date.now() + 21 * DAY)).body.honor, [], 'the membership ended');
  assert.equal((await call(e, '/premium/honor', { on: false }, p.token)).body.me.honor, false);
  assert.deepEqual((await call(e, '/premium/club')).body.honor, []);
});

test('the pages: the slots and the script, never the class that features.css hides', () => {
  const prem = fs.readFileSync('pages/premium.njk', 'utf8'), home = fs.readFileSync('index.njk', 'utf8'), js = fs.readFileSync('assets/club.js', 'utf8');
  for (const k of ['missed', 'poll', 'honor']) assert.ok(prem.includes(`data-club="${k}"`), k);
  assert.ok(home.indexOf('data-club="one"') > home.indexOf('id="full-shows"'), 'under the shows, never over them');
  assert.match(fs.readFileSync('pages/community.njk', 'utf8'), /href="\/premium\/#honor" data-club-link hidden>/, 'no link to an empty board');
  assert.match(js, /x\.pub <= now && x\.pub > now - 7 \* DAY/, 'only a show that has opened to everyone, this week');
  assert.doesNotMatch(js, /تخفيض|خصم/, 'no discounts, ever (owner 2026-12-18)');
  const ahead = new Function(js.slice(js.indexOf('  function count('), js.indexOf('  function since(')) + 'return ahead;')();
  assert.deepEqual([45 * 6e4, 36e5, 2.9 * 36e5, 5 * 36e5, 12 * 36e5].map(ahead), ['بـ45 دقيقة', 'بساعة', 'بساعتين', 'بـ5 ساعات', 'بـ12 ساعة']);
});
