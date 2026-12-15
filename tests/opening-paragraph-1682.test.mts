import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, claimNotInSource } from '../scripts/news-qa.ts';

const source = "WWE's press release didn't exactly hide the location either, naming Riyadh, Saudi Arabia right in the opening paragraph. When John Cena originally announced the WrestleMania dates during the John Cena Classic, WWE gave fans the dates while leaving the location completely out.";

test('INCIDENTS #1682: «in the opening paragraph» is not «from the start»', () => {
  const bad = 'إلا أن البيان الرسمي لاتحاد WWE حسم الأمر وذكر الرياض صراحة منذ البداية، ليتزامن توقيت التغريدة';
  assert.equal(claimNotInSource(bad, source).length, 1);
  assert.equal(claimNotInSource(bad, source + ' The statement said so from the start.').length, 0);
  assert.equal(claimNotInSource('البيان الرسمي ذكر الرياض في أول فقرة منه', source).length, 0);
  assert.equal(claimNotInSource('كانت المشكلة واضحة منذ البداية', source).length, 0);
  assert.equal(claimNotInSource('The press release named Riyadh from the start.', source, 'en').length, 1);
});

test('INCIDENTS #1682: a contract that should already be finished', () => {
  assert.equal(applyCorrections('كان من المفترض أن ينتهي مسبقا، لكن'), 'كان من المفترض أن ينتهي قبل ذلك، لكن');
});
