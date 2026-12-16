import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, checkArticle, fixPlainDuals } from '../scripts/news-qa.ts';

test('INCIDENTS #1708: «عبر ليلتين» is reworded, not refused', () => {
  const t = 'أعلن الاتحاد عن النزالات على اللقب عبر ليلتين ضمن المحطات الأخيرة.';
  assert.equal(fixPlainDuals(t), 'أعلن الاتحاد عن النزالات على اللقب على مدار أكثر من ليلة ضمن المحطات الأخيرة.');
  assert.ok(!checkArticle('عنوان', applyCorrections(t)).some(i => i.code === 'dual_noun'));
});

test('INCIDENTS #1708: «will defend» is «سيدافع»', () => {
  assert.equal(applyCorrections('سيخوض داربي ألين دفاعا عن بطولة TNT'), 'سيدافع داربي ألين عن بطولة TNT');
  assert.equal(applyCorrections('وتخوض إيزي دايم دفاعا عن بطولة أمريكا'), 'وتدافع إيزي دايم عن بطولة أمريكا');
  assert.equal(applyCorrections('سيخوض داربي ألين نزالا'), 'سيخوض داربي ألين نزالا');
  assert.equal(applyCorrections('جلوس بالتزامن مع العرض'), 'جلوس بالتزامن مع العرض');
});

test('INCIDENTS #1708: «المصارعتين X وY» is the two names, and things never «تعكسان»', () => {
  assert.equal(applyCorrections('وجهت اتهامات إلى المصارعتين لاهيدرا وفلامر بدعم كواتريرو'), 'وجهت اتهامات إلى لاهيدرا وفلامر بدعم كواتريرو');
  assert.equal(applyCorrections('انتقدت دعم للمصارعتين لاهيدرا وفلامر'), 'انتقدت دعم للاهيدرا وفلامر');
  assert.equal(applyCorrections('الرسائل تعكسان موقفه'), 'الرسائل تعكس موقفه');
  assert.equal(applyCorrections('إلى المصارعتين السابقتين في الاتحاد'), 'إلى المصارعتين السابقتين في الاتحاد', 'no names: left to the check');
});
