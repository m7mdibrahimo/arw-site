import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { showSeoText } = require('../lib/show-seo.cjs');
const nost = require('../content/nostalgia/nostalgia.11tydata.js');

// INCIDENTS #1712: what Google shows for the nostalgia and tag pages
test('an old episode is «مترجمة كاملة», its date never runs into the episode number', () => {
  const te = showSeoText({ headline: 'دبليو دبليو اف تف انف الموسم 1 الحلقة 1 مترجمة', title: 'WWF Tough Enough S01E01', programName: 'WWF Tough Enough S01E01', eventDate: '2001-06-21', day: '21 يونيو 2001', isLatest: false });
  assert.equal(te.title, 'دبليو دبليو اف تف انف الموسم 1 الحلقة 1 مترجمة كاملة — WWF Tough Enough S01E01');
  const lfg = showSeoText({ headline: 'برنامج دبليو دبليو اي ال اف جي الموسم 3 الحلقة 19 مترجمة', title: 'WWE LFG S03E19 23.08.2026', programName: 'WWE LFG', eventDate: '2026-08-23', day: '23 أغسطس 2026', isLatest: false });
  assert.match(lfg.title, /الحلقة 19 مترجمة كاملة 23\.08\.2026 — WWE LFG/);
});
test('a yearly event of the 1990s is named with its year', () => {
  const b = showSeoText({ headline: 'عرض باد بلود 05.10.1997 مترجم', title: 'WWF Badd Blood: In Your House (1997)', programName: 'WWF Badd Blood: In Your House', eventDate: '1997-10-05', day: '5 أكتوبر 1997', isLatest: false });
  assert.match(b.title, /^عرض باد بلود 1997 كامل مترجم 05\.10\.1997/);
});
test("the date in an old show's title wins over the day it was uploaded", () => {
  const f = nost.eleventyComputed.event_date;
  assert.equal(f({ title: 'WWE RAW 09.12.2013', event_date: new Date('2026-09-17') }).toISOString().slice(0, 10), '2013-12-09');
  const d = new Date('2013-12-02');
  assert.equal(f({ title: 'WWE RAW 02.12.2013', event_date: d }), d);
  assert.equal(f({ title: 'WWE TLC (2013)', event_date: d }), d);
});
test('a tag with no story never promises news, and a series page says what it is', () => {
  const tag = fs.readFileSync('pages/tag.njk', 'utf8');
  assert.match(tag, /"أرشيف العروض القديمة" if tagObj\.oldOnly else \("أرشيف العروض" if tagObj\.showsOnly else "آخر الأخبار والعروض والنتائج"\)/);
  const s = fs.readFileSync('pages/nostalgia-series.njk', 'utf8');
  assert.match(s, /"سلسلة " \+ series\.title \+ " مترجمة كاملة بالترتيب \| نوستالجيا"/);
  assert.match(s, /property="og:title" content="\{\{ seriesHead \}\}/);
});
