import test from 'node:test';
import assert from 'node:assert/strict';
import { applyNamesGlossary, sanitizeWrestlingTerms } from '../scripts/fightful-watcher';

test("INCIDENTS #1669: a wrestler's name inside an English show name stays English", () => {
  for (const q of ["'", '’']) {
    const out = sanitizeWrestlingTerms(applyNamesGlossary(`GCW تعلن نفاد تذاكر عرض Joey Janela${q}s Spring Break 11`));
    assert.match(out, /Joey Janela['’]s Spring Break 11/);
  }
  assert.match(applyNamesGlossary('فاز Joey Janela بالنزال'), /جوي جانيلا/);
});
