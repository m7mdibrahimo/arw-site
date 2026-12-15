import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections } from '../scripts/news-qa.ts';

test('INCIDENTS #1676: «القصيري» is a typo for «القصير»', () => {
  assert.equal(applyCorrections('الجواب السريع والبسيط والقصيري'), 'الجواب السريع والبسيط والقصير');
});
