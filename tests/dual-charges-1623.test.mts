// INCIDENTS #1623: «تواجه تهمتي جنحة» (Sky Daily story) passed every dual check; «يظهر الشركة بصورة الضعيف»
// (WrestleMania date story) and «دون كافيس» / «كليروتر» reached the site too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkArticle, applyCorrections } from '../scripts/news-qa.ts';

const pad = ' وهذا نص إضافي عادي لملء الخبر.'.repeat(30);
const duals = (b: string) => checkArticle('عنوان عربي كامل للخبر هنا', b + pad, []).filter((i: { code: string }) => i.code === 'dual_noun').length;

test('dual charges and cases block publishing', () => {
  for (const b of ['تواجه دايلي تهمتي جنحة.', 'وجهت لها تهمتين.', 'تواجه اتهامين جديدين.', 'خسر قضيتين أمام المحكمة.', 'وجهت لها جنحتين.'])
    assert.ok(duals(b) > 0, b);
});

test('plural forms pass', () => {
  for (const b of ['تواجه دايلي تهما من نوع الجنحة، أولاها تقديم الكحول.', 'خسر عدة قضايا.', 'وجهت لها تهمة واحدة.'])
    assert.equal(duals(b), 0, b);
});

test('names and the indefinite adjective are corrected', () => {
  assert.equal(applyCorrections('سخر منه دون كافيس'), 'سخر منه دون كاليس');
  assert.equal(applyCorrections('شرطة كليروتر'), 'شرطة كليرووتر');
  assert.equal(applyCorrections('يظهر الشركة بصورة الضعيف'), 'يظهر الشركة بصورة ضعيفة');
});
