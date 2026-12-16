import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections } from '../scripts/news-qa.ts';

test('INCIDENTS #1709: «أنقذا حياتي» is reworded without a dual', () => {
  assert.equal(applyCorrections('WWE والمصارعة أنقذا حياتي، وأنا ممتنة'), 'WWE والمصارعة سبب إنقاذ حياتي، وأنا ممتنة');
  assert.equal(applyCorrections('أنقذ حياتي'), 'أنقذ حياتي');
});

test('INCIDENTS #1709: «death threats and more» in a headline is only the threats', () => {
  assert.equal(applyCorrections('تكشف تلقيها تهديدات بالقتل وأمورا أخرى لإجبارها على سحب شكواها'), 'تكشف تلقيها تهديدات بالقتل لإجبارها على سحب شكواها');
  assert.equal(applyCorrections('تهديدات بالقتل مرتبطة بالمافيا، وأمورا أخرى.'), 'تهديدات بالقتل مرتبطة بالمافيا، وأمورا أخرى.');
});
