import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, closedWrittenAsOpened, conditionLeftVague } from '../scripts/news-qa.ts';

test('INCIDENTS #1694: the one who closed the show did not open it', () => {
  const src = 'Grey closed out Tuesday\'s episode of "WWE NXT" with a promo. That\'s why she opened the floor for someone.';
  assert.equal(closedWrittenAsOpened('وكانت غراي قد افتتحت عرض الثلاثاء بخطاب', src), 'وكانت غراي قد اختتمت عرض الثلاثاء بخطاب');
  assert.equal(closedWrittenAsOpened('افتتح عرض الثلاثاء', 'Punk opened the show. Grey closed out the show.'), 'افتتح عرض الثلاثاء');
  assert.equal(closedWrittenAsOpened('افتتح عرض الثلاثاء', 'Punk kicked off Raw.'), 'افتتح عرض الثلاثاء');
  assert.equal(closedWrittenAsOpened('افتتح متجره الجديد', src), 'افتتح متجره الجديد');
});

test('INCIDENTS #1694: a stipulation is told, not hinted at', () => {
  const src = 'He added that, should Baylor, Smokes or Myka Lockwood get involved in the match, they will forfeit their contractual rematch.';
  assert.match(conditionLeftVague('مع فرض شروط صارمة تحذر الآخرين من التدخل.', src), /شروط صارمة/);
  assert.equal(conditionLeftVague('مع شروط صارمة: إذا تدخل بايلور، فسيخسر الفريق حقه.', src), '');
  assert.equal(conditionLeftVague('مع فرض شروط صارمة.', 'The match has strict rules.'), '');
});

test('INCIDENTS #1694: «إداعته» and «ليززي» are fixed on their own', () => {
  assert.equal(applyCorrections('الذي ستتم إداعته يوم 22 ديسمبر'), 'الذي ستتم إذاعته يوم 22 ديسمبر');
  assert.equal(applyCorrections('شايلو هيل وليززي رين'), 'شايلو هيل وليزي رين');
});
