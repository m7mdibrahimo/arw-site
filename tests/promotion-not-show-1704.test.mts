import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections } from '../scripts/news-qa.ts';

test('INCIDENTS #1704: a promotion somebody led is not a show', () => {
  assert.equal(applyCorrections('حيث قاد سينا عرض WWE بينما قاد تاناهاشي اتحاد NJPW.'), 'حيث قاد سينا اتحاد WWE بينما قاد تاناهاشي اتحاد NJPW.');
  assert.equal(applyCorrections('قاد سينا عرض WWE RAW.'), 'قاد سينا عرض WWE RAW.');
});

test('INCIDENTS #1704: «Me and X» is «أنا وX»', () => {
  assert.equal(applyCorrections('أنا ومثل جي أوسو نشاهد الكرتون'), 'أنا وجي أوسو نشاهد الكرتون');
  assert.equal(applyCorrections('أنا ومثل كل الناس أحب المصارعة'), 'أنا ومثل كل الناس أحب المصارعة');
});

test('INCIDENTS #1704: a plural noun never keeps a dual verb', () => {
  assert.equal(applyCorrections('يذكر أن النجوم اعتزلا المصارعة'), 'يذكر أن النجوم اعتزلوا المصارعة');
  assert.equal(applyCorrections('النجوم التقيا في طوكيو'), 'النجوم التقوا في طوكيو');
  assert.equal(applyCorrections('المصارعين أحيانا في الكواليس'), 'المصارعين أحيانا في الكواليس');
  assert.equal(applyCorrections('قادة اتحاديهم'), 'قادة اتحاداتهم');
});
