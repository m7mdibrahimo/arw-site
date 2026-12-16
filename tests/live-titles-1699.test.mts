import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { liveHeadAr, liveHeadEn, liveEventYear } = require('../lib/show-seo.cjs');
const { liveFullShow } = require('../lib/live-full.cjs');
const programs = require('../_data/livePrograms.js') as { key: string; when: string; yearly?: boolean; month?: number }[];

test('a live page names the show as its own page does (#1699)', () => {
  assert.equal(liveHeadAr('عرض الرو: جون سينا كلاسيك 2026', 'WWE RAW John Cena Classic'), 'عرض جون سينا كلاسيك 2026');
  assert.equal(liveHeadAr('عرض ان جيه بي دبليو', 'NJPW World Tag League 2026'), 'عرض ان جيه بي دبليو وورلد تاج ليج');
  assert.equal(liveHeadAr('عرض تي إل سي 2026', 'WWE NXT TLC Tables Ladders & Chairs 2026'), 'عرض ان اكس تي تي إل سي 2026');
  assert.equal(liveHeadAr('عرض تي ان ايه', 'TNA Wrestling'), 'عرض تي ان ايه امباكت');
  assert.equal(liveHeadAr('تي ان ايه', 'TNA iMPACT'), 'تي ان ايه امباكت');
  for (const [a, e] of [['عرض الرو', 'WWE RAW'], ['عرض ان اكس تي', 'WWE NXT'], ['عرض يو إف سي 335', 'UFC 335: Oliveira vs. Lopes'], ['عرض ان جيه بي دبليو', 'NJPW Wrestle Kingdom'], ['عرض تي ان ايه', 'TNA Genesis']]) assert.equal(liveHeadAr(a, e), a);
  assert.equal(liveHeadEn('TNA Wrestling'), 'TNA iMPACT');
  assert.equal(liveHeadEn('NJPW World Tag League 2026'), 'NJPW World Tag League');
  assert.equal(liveFullShow([{ url: '/tna/', data: { title: 'TNA iMPACT 03.12.2026', program_name: 'TNA iMPACT', event_date: '2026-12-03' } }], 'TNA Wrestling', '2026-12-03').url, '/tna/');
});

test('a yearly event has its year, never «اليوم» (#1699)', () => {
  const on = (d: string) => new Date(d);
  assert.equal(liveEventYear(11, on('2026-12-16')), '2026');
  assert.equal(liveEventYear(11, on('2027-01-05')), '2027');
  assert.equal(liveEventYear(4, on('2026-12-16')), '2027');
  assert.equal(liveEventYear(1, on('2026-12-16')), '2027');
  assert.equal(liveEventYear(12, on('2026-12-31')), '2026');
  assert.equal(liveEventYear(undefined), '');
  for (const p of programs) assert.equal(!!p.yearly, !p.when && p.key !== 'roh', p.key);
  const s = fs.readFileSync('_includes/live-layout.njk', 'utf8');
  const yearly = s.slice(s.indexOf('liveProg and liveProg.yearly'), s.indexOf('{%- elif liveProg -%}')).replace(/\{#-[\s\S]*?-#\}/g, '');
  assert.ok(yearly.length > 100);
  assert.doesNotMatch(yearly, /اليوم|كل حلقة/);
});

test("the script leaves a written page's title alone (#1699)", () => {
  assert.match(fs.readFileSync('assets/live.js', 'utf8'), /key && !root\.getAttribute\('data-start'\) && document\.title/);
});
