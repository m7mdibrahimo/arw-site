import test from 'node:test';
import assert from 'node:assert/strict';
import { autoFix, checkArticle, tapingResultsTitle } from '../scripts/news-qa.ts';
import { contentPages, pagesInWindow, RUN_LIMIT_MS } from '../scripts/check-playback.ts';

test('INCIDENTS #1700: the prompt\'s own rule never reaches the reader', () => {
  const leaked = 'مقدمة الخبر.\n\nدون تكرار أي نتيجة أو إضافات خارج المصدر، إليكم تفاصيل المواجهات التي شهدها التسجيل: ---\n\n**المواجهة الأولى: نزال ثلاثي**';
  const fixed = autoFix(leaked);
  assert.doesNotMatch(fixed, /خارج المصدر|: ---/);
  assert.match(fixed, /إليكم تفاصيل المواجهات التي شهدها التسجيل:/);
  assert.ok(checkArticle('عنوان', 'تفاصيل العرض دون أي إضافات خارج المصدر.', []).some((i) => i.code === 'editor_note'));
  assert.match(autoFix('فقرة أولى.\n\n---\n\nفقرة ثانية.'), /\n---\n/);
});

test('INCIDENTS #1700: a taped show that has not aired keeps its winners out of the title', () => {
  const src = 'WWE Worlds Collide: Doomsday Spoilers (12/15/26)';
  assert.equal(tapingResultsTitle('نتائج عرض WWE Worlds Collide (15 ديسمبر 2026): فوز كودي رودز في الحدث الرئيسي', src), 'نتائج تسجيلات عرض WWE Worlds Collide (15 ديسمبر 2026)');
  assert.equal(tapingResultsTitle('نتائج عرض WWE Worlds Collide: Doomsday (15 ديسمبر 2026): فوز كودي رودز في الحدث الرئيسي', src), 'نتائج تسجيلات عرض WWE Worlds Collide: Doomsday (15 ديسمبر 2026)');
  assert.equal(tapingResultsTitle('نتائج عرض ROH TV (5 ديسمبر 2026): كودي رودز في أبرز المواجهات', 'ROH TV Spoilers (Taped On 12/5)'), 'نتائج تسجيلات عرض ROH TV (5 ديسمبر 2026): كودي رودز في أبرز المواجهات');
  const aired = 'نتائج عرض MLW Fusion (10 ديسمبر 2026): فوز جوش بيشوب في الحدث الرئيسي';
  assert.equal(tapingResultsTitle(aired, 'MLW Fusion Results (12/10): Josh Bishop Faces Donovan Dijak'), aired);
});

test('INCIDENTS #1700: the playback check takes the pages by their own file\'s day, not the sitemap\'s', () => {
  const now = Date.parse('2026-12-16T06:00:00Z');
  const xml = '<url><loc>https://arab-wrestling.com/shows/new/</loc><lastmod>2026-12-16</lastmod></url><url><loc>https://arab-wrestling.com/shows/old/</loc><lastmod>2026-12-16</lastmod></url><url><loc>https://arab-wrestling.com/about/</loc><lastmod>2026-12-16</lastmod></url>';
  const changed = new Map([['/shows/new/', now - 3600_000], ['/shows/old/', now - 60 * 86400_000], ['/shows/not-live-yet/', now]]);
  assert.deepEqual(pagesInWindow(xml, changed, 7, now), ['https://arab-wrestling.com/shows/new/']);
  const all = contentPages();
  assert.ok(all.size > 100 && [...all.keys()].every((u) => /^\/(shows|nostalgia)\/.+\/$/.test(u)));
  assert.ok(RUN_LIMIT_MS <= 70 * 60_000);
});
