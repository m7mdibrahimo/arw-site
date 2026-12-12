// Not only WWE (owner 2026-12-12: «انا مش موقع wwe … عندي كل الاتحادات التانية وعندي ماتشات mma والبوكس … عايز امسك
// جوجل في كل ال بقدمه»): fights, live fights and the independents carry the names people type. Head only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const seo = require('../lib/show-seo.cjs');

test('a live fight page is searched by its sport and league too', () => {
  const ufc = seo.liveNameForms({ name: 'عرض يو إف سي 335', en: 'UFC 335: Oliveira vs. Lopes', eventDate: '2026-12-12', arDay: '12 ديسمبر 2026', federation: 'UFC' });
  for (const n of ['بث مباشر UFC', 'بث مباشر يو اف سي', 'بث مباشر يو اف سي 335', 'عرض يو إف سي 335']) assert.ok(ufc.includes(n), n);
  const box = seo.liveNameForms({ name: 'عرض تايسون فيوري ضد أنتوني جوشوا', en: 'Tyson Fury vs Anthony Joshua', eventDate: '2026-12-11', arDay: '11 ديسمبر 2026', federation: 'BOXING' });
  for (const n of ['بث مباشر ملاكمة', 'بث مباشر نزال تايسون فيوري ضد أنتوني جوشوا', 'مباراة تايسون فيوري وأنتوني جوشوا']) assert.ok(box.includes(n), n);
  const raw = seo.liveNameForms({ name: 'عرض الرو', en: 'WWE Raw', eventDate: '2026-12-08', arDay: '8 ديسمبر 2026', federation: 'WWE' });
  assert.ok(!raw.some((n: string) => /UFC|ملاكمة/.test(n)), 'a wrestling page gets none of them');
  assert.ok(ufc.length <= 16 && box.length <= 16);
});

test('a fight page promises no translated replay; the hub names the fights', () => {
  const l = fs.readFileSync(path.join(root, '_includes/live-layout.njk'), 'utf8');
  assert.match(l, /\{%- set lvFight = federation in \["UFC", "PFL", "BOXING"/);
  assert.match(l, /شاهد كل النزالات مباشرة على عرب راسلنج بسيرفرات تعمل داخل الصفحة، مع عدّاد دقيق حتى لحظة البداية بتوقيت بلدك\."/);
  assert.match(l, /وداينامايت ويو إف سي والملاكمة مباشر"/);
});

test('the MMA and independents pages say UFC and each federation by name', () => {
  const f = fs.readFileSync(path.join(root, 'pages/federation.njk'), 'utf8');
  assert.match(f, /<title>يو إف سي بالعربي: عروض UFC مترجمة كاملة/);
  assert.match(f, /<title>مصارعة CMLL وAAA وMLW وGCW وNWA بالعربي/);
  assert.match(f, /"يو اف سي مترجم", "يو إف سي مترجم", "UFC مترجم"/);
  const h = fs.readFileSync(path.join(root, 'index.njk'), 'utf8');
  assert.match(h, /"يو اف سي مترجم", "UFC مترجم", "بث مباشر UFC"/);
});
