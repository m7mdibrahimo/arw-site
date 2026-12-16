// INCIDENTS #1715: the pages outside the sections — a description on each, share tags, and no two episodes with one description.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { showSeoText } = require('../lib/show-seo.cjs');
const read = (f: string) => fs.readFileSync(f, 'utf8');

test('#1715: every standing page Google may show has a description, and the sections have share tags', () => {
  for (const f of ['index.njk', ...['shows', 'contact', 'tags', 'dmca', 'privacy', 'terms', 'nostalgia', 'library', 'community', 'premium', 'news', 'federation'].map((p) => `pages/${p}.njk`)])
    assert.match(read(f), /<meta name="description" content="(?:\{\{ pageDesc \}\}|[^"]{20,})/, f);
  for (const f of ['nostalgia', 'federation']) assert.match(read(`pages/${f}.njk`), /property="og:title"[\s\S]*property="og:image"/, f);
});

test('#1715: two episodes of a program never share a description', () => {
  const ep = (n: number, eventDate: string, day: string) => showSeoText({ headline: `برنامج دبليو دبليو اي ال اف جي الموسم 3 الحلقة ${n} مترجمة`, title: `WWE LFG S03E${n} 23.08.2026`,
    programName: 'WWE LFG', eventDate, day, isLatest: false, description: 'برنامج دبليو دبليو اي ال اف جي الموسم الثالث مترجم بالكامل مع جميع الأحداث والمواقف.' }).description;
  const a = ep(19, '2026-08-23', '23 أغسطس 2026'), b = ep(20, '2026-08-23', '23 أغسطس 2026');
  assert.notEqual(a, b);
  assert.equal(a, 'برنامج دبليو دبليو اي ال اف جي الموسم 3 الحلقة 19 مترجمة كاملة بالعربي على عرب راسلنج، عُرضت يوم 23 أغسطس 2026.');
});

test('#1715: the live hub says «مباشر» once in its title', () => {
  const t = read('_includes/live-layout.njk').match(/lvTitle = "(بث مباشر مصارعة حرة اليوم[^"]*)"/)![1];
  assert.equal(t.match(/مباشر/g)!.length, 1);
});
