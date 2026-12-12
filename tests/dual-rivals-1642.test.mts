// INCIDENTS #1642: «طالبت الغريمين السابقين بالتقبيل» (AJ Lee story) and «وتبادل الغريمان القديمان النظرات»
// passed the dual check: «غريم/خصم» were not in the dual_noun list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkArticle } from '../scripts/news-qa.ts';

const pad = ' وهذا نص إضافي عادي لملء الخبر.'.repeat(30);
const duals = (b: string) => checkArticle('عنوان عربي كامل للخبر هنا', b + pad, []).filter((i: { code: string }) => i.code === 'dual_noun').length;

test('dual rivals block publishing', () => {
  for (const b of ['الجماهير طالبت الغريمين السابقين بالتقبيل.', 'وتبادل الغريمان القديمان النظرات.', 'وقف الخصمان في الحلبة.', 'هاجم الخصمين معا.'])
    assert.ok(duals(b) > 0, b);
});

test('singular and plural rivals pass', () => {
  for (const b of ['طالبت الجماهير الغريمين بالتقبيل'.replace('الغريمين', 'بانك ورولينز') + '.', 'واجه غريمه القديم.', 'تبادل الخصوم النظرات.', 'هزم خصمه.'])
    assert.equal(duals(b), 0, b);
});
