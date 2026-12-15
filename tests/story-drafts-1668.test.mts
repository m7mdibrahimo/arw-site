import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repo = process.cwd();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arw-1668-'));
process.chdir(dir);
process.env.GEMINI_API_KEYS = 'test-key';
const { processPost } = await import('../scripts/fightful-watcher');
const { saveDraft, loadDraft, dropDraft } = await import('../scripts/story-drafts');

const now = new Date().toISOString().slice(0, 19);
const link = 'https://www.fightful.com/wrestling/bob-example-talks/';
const post = { id: 222, date: now, date_gmt: now, modified_gmt: now, slug: 'bob-example-talks', link,
  title: { rendered: 'Bob Example Talks About A Match' },
  content: { rendered: '<p>Bob Example talked about a match on a podcast this week and said he enjoyed it.</p>' }, excerpt: { rendered: '' } };
const written = JSON.stringify({ title: 'بوب إكزامبل يتحدث عن نزاله الأخير في برنامج صوتي', federation: 'WWE', tags: ['WWE'],
  body_markdown: 'تحدث المصارع بوب إكزامبل عن نزاله الأخير في برنامج صوتي هذا الأسبوع، وقال إنه استمتع به.' });

/** Answers `allowed` requests of the main model, then only «the day's quota is gone». Returns the log and the prompts sent. */
async function run(allowed: number) {
  const real = globalThis.fetch, saved = { log: console.log, warn: console.warn, error: console.error }, lines: string[] = [], prompts: string[] = [];
  globalThis.fetch = (async (url: any, init: any) => {
    if (!String(url).includes('generativelanguage')) return new Response('', { status: 404 });
    if (prompts.length >= allowed) return new Response('{"quotaId":"PerDay"}', { status: 429 });
    prompts.push(String(init?.body || ''));
    return Response.json({ candidates: [{ content: { parts: [{ text: written }] } }] });
  }) as any;
  console.log = console.warn = console.error = (...a: any[]) => { lines.push(a.join(' ')); };
  try { await processPost(structuredClone(post) as any); } finally { globalThis.fetch = real; Object.assign(console, saved); }
  return { out: lines.join('\n'), prompts };
}

test('INCIDENTS #1668: a story whose copy editor had no quota is kept, and the next run does not write it again', async () => {
  fs.mkdirSync('content/news', { recursive: true });
  fs.mkdirSync('content/images', { recursive: true });
  fs.writeFileSync('content/images/wwe_perth_official.jpg', 'x');
  post.date = post.date_gmt = new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 19); // past the wait for a picture
  const first = await run(1);
  assert.match(first.out, /Calling Gemini for Arabic rewriting/);
  assert.match(first.out, /Copy editor unavailable/);
  assert.equal(fs.readdirSync('editorial/drafts').length, 1);
  const second = await run(0);
  assert.match(second.out, /going straight to the copy editor/);
  assert.doesNotMatch(second.out, /Calling Gemini for Arabic rewriting|next try in/);
  assert.equal(fs.readdirSync('editorial/drafts').length, 1, 'still waiting for its editor');
});

test('a draft is for the same source text, twelve hours at most, and goes away once used', () => {
  const t = Date.now(), h = 3600_000;
  saveDraft('https://x.com/a/', 'text', { title: 'أ' }, ['1-x.md'], t);
  assert.deepEqual(loadDraft<any>('https://x.com/a', 'text', t + h)?.checkedAgainst, ['1-x.md']);
  assert.equal(loadDraft('https://x.com/a', 'text with more results', t + h), null);
  assert.equal(loadDraft('https://x.com/a', 'text', t + 13 * h), null);
  saveDraft('https://x.com/a', 'text', { title: 'أ' }, [], t + 11 * h);
  assert.equal(loadDraft('https://x.com/a', 'text', t + 13 * h), null, 'saving again does not renew it');
  dropDraft('https://x.com/a/');
  assert.equal(loadDraft('https://x.com/a', 'text', t), null);
});

test('drafts are bookkeeping: pushing them does not rebuild the site', () => {
  const sh = fs.readFileSync(path.join(repo, 'scripts/cf-pages-skip.sh'), 'utf8');
  const re = new RegExp(sh.match(/BOOKKEEPING='([^']+)'/)![1]);
  assert.match('editorial/drafts/0123456789abcdef.json', re);
});
