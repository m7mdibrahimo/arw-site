import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, checkArticle, dropLinkPointerSentences } from '../scripts/news-qa.ts';

const link = 'يمكنكم متابعة أحداث العرض الأخيرة عبر الموقع الرسمي لاتحاد WWE.';

test('INCIDENTS #1678: «catch up by clicking here» never reaches the story', () => {
  const before = 'يخوض ال ايه نايت حاليا عداوة مع فريق ذا جادجمنت داي في عرض WWE RAW.';
  assert.equal(dropLinkPointerSentences(`${before} ${link}`), before);
  assert.ok(checkArticle('جون سينا يشيد بالمصارع ال ايه نايت', `${before} ${link}`).some((i) => i.code === 'reader_link_claim'));
});

test('INCIDENTS #1678: a live broadcast on the official site is viewing information and stays', () => {
  const live = 'يمكن للجماهير متابعة أحداث العرض مباشرة عبر الموقع الرسمي لاتحاد NJPW.';
  assert.equal(dropLinkPointerSentences(live), live);
  assert.ok(!checkArticle('دليل مشاهدة العرض', live).some((i) => i.code === 'reader_link_claim'));
});

test('INCIDENTS #1678: wording fixes', () => {
  assert.equal(applyCorrections('واحدا تلو الآخر على طريق عرض WrestleMania.'), 'واحدا تلو الآخر في الطريق إلى عرض WrestleMania.');
  assert.equal(applyCorrections('اتجاه العروض الحالية في الوقت الحالي.'), 'اتجاه العروض الحالية.');
  assert.equal(applyCorrections('تحدث عن عادته لتقبيل الحلبة'), 'تحدث عن عادته في تقبيل الحلبة');
});
