import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, checkArticle } from '../scripts/news-qa.ts';

const broken = (t: string) => checkArticle('أوبا فيمي يؤكد عودته إلى عروض WWE قريبا', t + ' ' + 'كلام '.repeat(80)).some(i => i.code === 'broken_word');

test('INCIDENTS #1681: a pronoun ending typed twice is corrected, or blocked', () => {
  assert.equal(applyCorrections('وانتهى الشجار بينهمامم بإلقاء هايلي'), 'وانتهى الشجار بينهما بإلقاء هايلي');
  assert.ok(broken('وانتهى الشجار بينهمامم بإلقاء هايلي'));
  assert.ok(broken('وقال لهم إن حقوقهامم محفوظة'));
  for (const ok of ['وانتهى الشجار بينهما بسرعة', 'أمام مقر الأمم المتحدة', 'فينس مكمان وتانكمان', 'وصل إلى القمم', 'كل ما يهمهم هو الفوز', 'حسب فهمهم للقصة', 'هذه مهمتهم']) {
    assert.equal(applyCorrections(ok), ok);
    assert.ok(!broken(ok), ok);
  }
});

test('INCIDENTS #1681: 10-man tag and «أول ظهور» wording', () => {
  assert.equal(applyCorrections('عقب مواجهة فرق عشرية'), 'عقب مواجهة فرق لعشرة مصارعين');
  assert.equal(applyCorrections('لتكون هذه أول ظهور له'), 'ليكون هذا أول ظهور له');
});
