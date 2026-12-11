// INCIDENTS #1626: «لا يستطيع الإجابة عليها» reached the site — the right preposition is «عن».
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections } from '../scripts/news-qa.ts';

test('#1626: «الإجابة عليها» becomes «الإجابة عنها»', () => {
  assert.equal(applyCorrections('قائلا إنه لا يستطيع الإجابة عليها، ملمحا'), 'قائلا إنه لا يستطيع الإجابة عنها، ملمحا');
  assert.equal(applyCorrections('رفض الإجابة عليه.'), 'رفض الإجابة عنه.');
  assert.equal(applyCorrections('وبالإجابة عليهم'), 'وبالإجابة عنهم');
});

test('#1626: «الرد على» stays as it is', () => {
  assert.equal(applyCorrections('قرر الرد عليها بقوة'), 'قرر الرد عليها بقوة');
});
