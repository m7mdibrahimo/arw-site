import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arw-1666-'));
process.chdir(dir);
process.env.GEMINI_API_KEYS = 'test-key';
const { runWatcher } = await import('../scripts/fightful-watcher');

test('INCIDENTS #1666: a story recorded as done is not written again, a new one still is', async () => {
  fs.writeFileSync('watcher-state.json', JSON.stringify({ enabled: true, processedIds: [111] }));
  const now = new Date().toISOString().slice(0, 19);
  const post = (id: number, name: string) => ({ id, date: now, date_gmt: now, modified_gmt: now, slug: `s-${id}`,
    link: `https://www.fightful.com/wrestling/s-${id}/`, title: { rendered: `${name} Talks About A Match` },
    content: { rendered: `<p>${name} talked about a match on a podcast this week.</p>` }, excerpt: { rendered: '' } });
  const real = globalThis.fetch, log = console.log, lines: string[] = [];
  globalThis.fetch = (async (url: any) => String(url).includes('wp-json')
    ? Response.json([post(222, 'Bob Example'), post(111, 'Tom Sample')])
    : new Response('{"quotaId":"PerDay"}', { status: 429 })) as any;
  console.log = (...a: any[]) => { lines.push(a.join(' ')); };
  try { await runWatcher(); } finally { globalThis.fetch = real; console.log = log; }
  const out = lines.join('\n');
  assert.match(out, /Processing post #222/);
  assert.doesNotMatch(out, /Processing post #111/);
});
