// INCIDENTS #1686: after Google's December 2026 spam update the show pages fell from ~847 to ~141 views a day. Their
// structured data carried 60–200 search forms per page as «names». The finished page now carries real names only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { plainHead, plainNames, plainKeywords, plainDescription } = createRequire(import.meta.url)('../lib/plain-head.cjs');

test('#1686: search phrases, dates and misspellings are not names', () => {
  assert.deepEqual(plainNames(['عرض سماك داون', 'دبليو دبليو إي سماك داون', 'سماكداون', 'سماك دون', 'عرض سماك داون الاخير مترجم', 'تحميل عرض سماك داون', 'WWE SmackDown', 'wwe smackdown', 'WWE SmackDown December 11 2026', 'عرض سماك داون 11.12.2026', 'Friday Night SmackDown']),
    ['عرض سماك داون', 'WWE SmackDown', 'Friday Night SmackDown']);
  assert.deepEqual(plainNames(['WWE RAW'], 'WWE Raw'), [], 'its own name is not another name');
  assert.ok(plainKeywords('WWE, RAW, عرض الرو, عرض الرو الاخير, تحميل عرض الرو, a, b, c, d, e').split(', ').length <= 6);
  assert.doesNotMatch(plainKeywords('WWE, عرض الرو الاخير, تحميل عرض الرو, عرض الرو 14/12/2026'), /الاخير|تحميل|2026/);
});

test('#1686: the description says the show once', () => {
  assert.equal(plainDescription('مشاهدة وتحميل عرض الرو 14.12.2026 مترجم بالعربي كامل أونلاين، موعد العرض 14 ديسمبر 2026 (دبليو دبليو إي راو 14 ديسمبر 2026، WWE RAW December 14, 2026)، من عروض المصارعة الحرة المترجمة وعروض WWE.'),
    'مشاهدة وتحميل عرض الرو 14.12.2026 مترجم بالعربي كامل أونلاين على عرب راسلنج (WWE RAW December 14, 2026).');
  assert.equal(plainDescription('كل عروض الرو على عرب راسلنج. يكتبه البعض: راو، رو.'), 'كل عروض الرو على عرب راسلنج.');
  const news = 'كشف سي إم بانك عن خططه لعام 2027.';
  assert.equal(plainDescription(news), news);
});

test('#1686: the whole head is cleaned, the title and the rest stay, and the JSON stays valid', () => {
  const ld = { '@graph': [{ '@type': 'VideoObject', name: 'عرض الرو 14.12.2026', embedUrl: 'https://x/', keywords: 'عرض الرو, راو', alternateName: Array.from({ length: 60 }, (_, i) => `عرض الرو الاخير ${i}`).concat('عرض الرو', 'WWE RAW') }, { '@type': 'Person', name: 'سي إم بانك', alternateName: 'CM Punk' }] };
  const html = `<head><title>عرض الرو الأخير كامل مترجم</title><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body>عرض الرو الاخير</body>`;
  const out = plainHead(html);
  const d = JSON.parse(out.match(/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(d['@graph'][0].alternateName, ['عرض الرو', 'WWE RAW']);
  assert.equal(d['@graph'][0].keywords, undefined);
  assert.equal(d['@graph'][0].embedUrl, 'https://x/');
  assert.equal(d['@graph'][1].alternateName, 'CM Punk');
  assert.ok(out.includes('<title>عرض الرو الأخير كامل مترجم</title>') && out.includes('<body>عرض الرو الاخير</body>'));
});

test('#1686: it runs on every page but the home page, after the commentary words', () => {
  const cfg = fs.readFileSync('eleventy.config.js', 'utf8');
  assert.ok(cfg.indexOf('addTransform("plainHead"') > cfg.indexOf('addTransform("arabicCommentary"'));
});
