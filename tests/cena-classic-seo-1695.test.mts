import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { showSeoText } = require('../lib/show-seo.cjs');
const { newestShow } = require('../lib/newest-show.cjs');
const { liveFullShow } = require('../lib/live-full.cjs');

test('an event leads the Google title with its own name (#1695)', () => {
  const head = (headline: string, title: string) => showSeoText({ headline, title, programName: 'WWE RAW', eventDate: '2026-12-14', day: '14 ديسمبر 2026', isLatest: false }).title;
  assert.match(head('عرض الرو بطولة جون سينا كلاسيك 14.12.2026 مترجم', 'WWE RAW John Cena Classic (2026)'), /^عرض جون سينا كلاسيك 2026 كامل مترجم 14\.12\.2026/);
  assert.match(head('عرض الرو 14.12.2026 مترجم', 'WWE RAW 14.12.2026'), /^عرض الرو 14\.12\.2026 كامل مترجم/);
});

test('the weekly episode keeps «الأخير» next to a special of the same day (#1695)', () => {
  const ev = { url: '/cena/', title: 'WWE RAW John Cena Classic (2026)', eventDate: '2026-12-14', timestamp: 2 }, ep = { url: '/raw/', title: 'WWE RAW 14.12.2026', eventDate: '2026-12-14', timestamp: 1 };
  assert.equal(newestShow([ev, ep]).url, '/raw/');
  assert.equal(newestShow([ep, ev]).url, '/raw/');
  assert.equal(newestShow([{ ...ev, eventDate: '2026-12-15' }, ep]).url, '/cena/');
});

const show = (url: string, title: string, program_name: string, headline = '') => ({ url, data: { title, program_name, headline, event_date: new Date('2026-12-14') } });
const shows = [
  show('/cena-ar/', 'WWE RAW John Cena Classic (2026) تعليق عربي', 'WWE RAW (تعليق للعربي)'), show('/raw-ar/', 'WWE RAW 14.12.2026 (تعليق عربي)', 'WWE RAW (تعليق للعربي)'),
  show('/cena/', 'WWE RAW John Cena Classic (2026)', 'WWE RAW'), show('/raw/', 'WWE RAW 14.12.2026', 'WWE RAW'),
];
test('a finished broadcast leads to its own show, not another of the same program (#1695)', () => {
  assert.equal(liveFullShow(shows, 'WWE Raw', '2026-12-14').url, '/raw/');
  assert.equal(liveFullShow(shows, 'WWE Raw John Cena Classic', new Date('2026-12-14')).url, '/cena/');
  assert.equal(liveFullShow(shows, 'WWE Raw', '2026-12-21'), null);
  assert.equal(liveFullShow(shows, 'AEW Dynamite', '2026-12-14'), null);
  // the script in the page: same order
  const js = fs.readFileSync('assets/live.js', 'utf8');
  const src = js.slice(js.indexOf('  var pageVod ='), js.indexOf('  // ── cards (the section'));
  const recent = shows.map((s) => ({ u: s.url, e: s.data.title, p: s.data.program_name, t: s.url.includes('-ar') ? '(تعليق عربي)' : 'مترجم', d: '2026-12-14' }));
  const vodOf = new Function('recent', src + ';return vodOf;')(recent);
  assert.equal(vodOf({ p: 'raw', d: '2026-12-14', en: 'WWE Raw' }).u, '/raw/');
  assert.equal(vodOf({ p: 'raw', d: '2026-12-14', en: 'WWE Raw John Cena Classic' }).u, '/cena/');
  assert.equal(vodOf({ p: 'raw', d: '2026-12-14' }).u, '/cena/', 'no English name: never the commentary one first');
  assert.equal(vodOf({ p: 'nxt', d: '2026-12-14', en: 'WWE NXT' }), null);
  // the broadcast is gone from the worker's list: the link written in the page stays
  const attrs: Record<string, string> = { 'data-k': 'raw-14-12-2026', href: '/raw/', 'data-t': 'عرض الرو', 'data-img': '/i.jpg' };
  const document = { querySelector: () => ({ getAttribute: (n: string) => attrs[n] }) };
  const own = new Function('recent', 'document', src + ';return vodOf;')(null, document);
  assert.equal(own({ t: 'عرض الرو' }).u, '/raw/');
  assert.equal(own({ k: 'nxt-15-12-2026', p: 'nxt', d: '2026-12-15' }), null, 'never on another show\'s card');
});
