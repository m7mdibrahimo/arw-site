// INCIDENTS #1770: a finished broadcast's page moves to its show's own page; the live lists are out of the slash rule's way
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { handle, liveShowOf } from '../site-worker/fast.js';

const LIST = [
  { u: '/shows/wwe-raw-john-cena-classic-2026/', n: 'WWE RAW John Cena Classic 14.12.2026 | WWE RAW', d: '2026-12-14' },
  { u: '/shows/wwe-raw-14-12-2026-تعليق-عربي/', n: 'WWE RAW 14.12.2026 | WWE RAW', d: '2026-12-14' },
  { u: '/shows/wwe-raw-14-12-2026/', n: 'WWE RAW 14.12.2026 | WWE RAW', d: '2026-12-14' },
  { u: '/shows/wwe-survivor-series-war-games-2026/', n: 'WWE Survivor Series War Games 2026 | WWE Survivor Series', d: '2026-11-28' },
  { u: '/shows/mlw-brawl-28-11-2026/', n: 'MLW Brawl 28.11.2026 | MLW', d: '2026-11-28' },
];

test('#1770: the show of a broadcast: same day, whole words, not the dubbed copy', () => {
  assert.equal(liveShowOf(LIST, 'raw', '2026-12-14'), '/shows/wwe-raw-14-12-2026/');
  assert.equal(liveShowOf(LIST, 'raw-john-cena-classic', '2026-12-14'), '/shows/wwe-raw-john-cena-classic-2026/');
  assert.equal(liveShowOf(LIST, 'survivor-series', '2026-11-28'), '/shows/wwe-survivor-series-war-games-2026/');
  assert.equal(liveShowOf(LIST, 'raw', '2026-11-28'), null);
  assert.equal(liveShowOf(null, 'raw', '2026-12-14'), null);
});

test('#1770: /live/<show>-<date>/ three days on: 301 to the show, or to the program while there is none', async () => {
  const site = (list: any) => ({ ASSETS: { fetch: async (r: any) => /full\.json$/.test(String(r.url || r)) && list ? new Response(JSON.stringify(list)) : new Response('', { status: 404 }) } });
  const at = async (p: string, list: any) => { const r: any = await handle(new Request('https://arab-wrestling.com' + p), site(list), { waitUntil() {} }); return [r.status, r.headers.get('Location')]; };
  const old = [{ u: '/shows/wwe-raw-01-12-2025/', n: 'WWE RAW 01.12.2025 | WWE RAW', d: '2025-12-01' }];
  assert.deepEqual(await at('/live/raw-01-12-2025/', old), [301, '/shows/wwe-raw-01-12-2025/']);
  assert.deepEqual(await at('/live/raw-01-12-2025/', null), [301, '/live/raw/']);
  assert.deepEqual(await at('/live/some-indie-01-12-2025/', old), [301, '/live/']);
});

test('#1770: no data file sits where the slash rule takes it for a page', () => {
  for (const f of fs.readdirSync('pages').filter((f) => f.endsWith('.njk'))) {
    const p = (fs.readFileSync('pages/' + f, 'utf8').match(/^permalink: "?([^"\n]+)/m) || [])[1] || '';
    assert.doesNotMatch(p, /^\/(shows|news|library|nostalgia|live|federation|tag)\/[^/{]+\.(?!html)[a-z]+$/, f);
  }
  assert.match(fs.readFileSync('index.njk', 'utf8'), /class="spotlight-card-link"[^\n]*<span>\{\{ item\.title \}\}<\/span><\/a>/, 'the slider names its show inside the link');
});
