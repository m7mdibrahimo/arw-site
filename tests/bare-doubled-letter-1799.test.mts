import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyCorrections, checkArticle, womensTitleFromSource } from '../scripts/news-qa.ts';

// INCIDENTS #1799: «قبل الدخول في ععداوة مع رومان رينز» went live — a doubled first letter with no prefix before it.
test('a bare word that starts with a doubled letter is blocked, real words pass (INCIDENTS #1799)', () => {
  const hit = (s: string) => checkArticle('عنوان الخبر عن النزال', s).some((i) => i.code === 'doubled_first_letter');
  for (const w of ['قبل الدخول في ععداوة مع رومان رينز', 'وقال إن سسيث رولينز عاد'])
    assert.ok(hit(w), w);
  for (const w of ['من الممكن أن يعود', 'ممكن جدا', 'تتويج البطل الجديد', 'ننتظر العرض', 'نتائج.. وأبرز اللحظات', 'يوم 11ديسمبر'])
    assert.ok(!hit(w), w);
});

// «ليف مورغان تدافع عن بطولة WWE للسيدات» for Fightful's "WWE Women's World Title".
test('«بطولة WWE للسيدات» becomes «بطولة العالم للسيدات» when the source names only the world title', () => {
  const src = "Liv Morgan To Defend WWE Women's World Title Against Bayley On 12/26";
  assert.equal(womensTitleFromSource('ليف مورغان تدافع عن بطولة WWE للسيدات ضد بايلي', src), 'ليف مورغان تدافع عن بطولة العالم للسيدات ضد بايلي');
  // A source that also names the other women's title is left alone.
  const both = "Women's World Champion Liv Morgan and Women's Champion Tiffany Stratton";
  assert.equal(womensTitleFromSource('بطولة WWE للسيدات', both), 'بطولة WWE للسيدات');
  assert.equal(womensTitleFromSource('بطولة WWE للسيدات', "cashed in on WWE Women's Champion Chelsea Green"), 'بطولة WWE للسيدات');
});

test('the round\'s slips are fixed by corrections, and Big Bill is in the glossary', () => {
  assert.equal(applyCorrections('ليقام في لليلة ثانية'), 'ليقام في ليلة ثانية');
  assert.equal(applyCorrections('الذين حجزوا تخصصات لقاء المصارع'), 'الذين حجزوا تذاكر لقاء المصارع');
  assert.equal(applyCorrections('تستعد بطولة العالم للسيدات ليف مورغان'), 'تستعد بطلة العالم للسيدات ليف مورغان');
  const names = JSON.parse(readFileSync('scripts/wrestler-names.json', 'utf8'));
  assert.equal(names['Big Bill'], 'بيغ بيل');
});

test('«هوليودية» gets its second waw too (INCIDENTS #1799)', () => {
  assert.equal(applyCorrections('فرصة تمثيل هوليودية ضخمة'), 'فرصة تمثيل هوليوودية ضخمة');
});
