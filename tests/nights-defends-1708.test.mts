import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, checkArticle, fixPlainDuals } from '../scripts/news-qa.ts';

test('INCIDENTS #1708: «عبر ليلتين» is reworded, not refused', () => {
  const t = 'أعلن الاتحاد عن النزالات على اللقب عبر ليلتين ضمن المحطات الأخيرة.';
  assert.equal(fixPlainDuals(t), 'أعلن الاتحاد عن النزالات على اللقب على مدار أكثر من ليلة ضمن المحطات الأخيرة.');
  assert.ok(!checkArticle('عنوان', applyCorrections(t)).some(i => i.code === 'dual_noun'));
});

test('INCIDENTS #1708: «will defend» is «سيدافع», a sit-down is «لقاء»', () => {
  assert.equal(applyCorrections('سيخوض داربي ألين دفاعا عن بطولة TNT'), 'سيدافع داربي ألين عن بطولة TNT');
  assert.equal(applyCorrections('وتخوض إيزي دايم دفاعا عن بطولة أمريكا'), 'وتدافع إيزي دايم عن بطولة أمريكا');
  assert.equal(applyCorrections('سيخوض داربي ألين نزالا'), 'سيخوض داربي ألين نزالا');
  assert.equal(applyCorrections('جلوس آدم كوبلاند مع ميك فولي'), 'لقاء آدم كوبلاند مع ميك فولي');
  assert.equal(applyCorrections('جلوس المصارع مع الجمهور'), 'جلوس المصارع مع الجمهور');
});
