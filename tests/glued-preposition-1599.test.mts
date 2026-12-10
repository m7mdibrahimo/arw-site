import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, checkArticle } from '../scripts/news-qa';

// INCIDENTS #1599: «صارعت في السابق تحتاسم يوليسا ليون» went live in the Julissa Mexa story
test('a preposition glued to the next word is blocked and corrected', () => {
  assert.ok(checkArticle('عنوان', 'صارعت في السابق تحتاسم يوليسا ليون في WWE قبل رحيلها.').some(i => i.code === 'glued_arabic_words'));
  assert.ok(checkArticle('عنوان', 'فاز ضدالبطل في عرض WWE Raw الأخير.').some(i => i.code === 'glued_arabic_words'));
  assert.ok(!checkArticle('عنوان', 'صارعت في السابق تحت اسم يوليسا ليون وهي تحتاج إلى فرصة.').some(i => i.code === 'glued_arabic_words'));
  assert.match(applyCorrections('صارعت تحتاسم يوليسا ليون'), /تحت اسم يوليسا/);
  assert.match(applyCorrections('هي تحتاج إلى فرصة خلال العرض'), /تحتاج إلى فرصة خلال العرض/);
});
