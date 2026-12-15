import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, claimNotInSource } from '../scripts/news-qa.ts';

const source = "While there's no evidence WWE messed with the actual vote totals, trying to influence who fans voted for is another story entirely. WWE managed to protect its biggest stars, hand championship gold to its younger talent and get the audience to do the crowning for them.";

test('INCIDENTS #1679: questioning the integrity of a show needs a source that does', () => {
  const closing = 'وهو ما يثير التساؤلات حول نزاهة العرض الذي كان من المفترض أن تكون قراراته بأيدي الجماهير فقط.';
  assert.equal(claimNotInSource(closing, source).length, 1);
  assert.equal(claimNotInSource(closing, source + ' Fans now question the integrity of the vote.').length, 0);
  assert.equal(claimNotInSource('تفتقر إلى الشدة والنزاهة والذكاء', source).length, 0);
});

test('INCIDENTS #1679: one name for the John Cena Classic and for the main roster', () => {
  assert.equal(applyCorrections('نجاح عرض جون سينا الكلاسيكي أصبح'), 'نجاح عرض جون سينا الكلاسيكية أصبح');
  assert.equal(applyCorrections('بطولة جون سينا الكلاسيكية'), 'بطولة جون سينا الكلاسيكية');
  assert.equal(applyCorrections('أسلوب جون سينا الكلاسيكي'), 'أسلوب جون سينا الكلاسيكي');
  assert.equal(applyCorrections('انتقلت إلى القسم الرئيسي'), 'انتقلت إلى القائمة الرئيسية');
  assert.equal(applyCorrections('مواجهات بين نجوم NXT والنجوم الرئيسيين'), 'مواجهات بين نجوم NXT ونجوم القائمة الرئيسية');
});
