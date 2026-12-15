import test from 'node:test';
import assert from 'node:assert/strict';
import { applyNamesGlossary, sanitizeWrestlingTerms } from '../scripts/fightful-watcher';

test("INCIDENTS #1674: a name after the colon of an English title stays English", () => {
  const name = 'Ringleader: Vince McMahon and the Dark World of Wrestling';
  assert.ok(sanitizeWrestlingTerms(applyNamesGlossary(`السلسلة الوثائقية «${name}» تنطلق في يناير`)).includes(name));
  assert.match(applyNamesGlossary('WWE: Vince McMahon يتحدث'), /فينس مكمان/);
  assert.match(applyNamesGlossary('قال Vince McMahon إنه سعيد'), /فينس مكمان/);
});

test('INCIDENTS #1674: Deonna Purrazzo has one Arabic spelling, the glossary\'s', () => {
  for (const s of ['Deonna Purrazzo', 'ديونا بوراكزو', 'ديونا بوراتزو', 'ديونا بورازو']) assert.equal(sanitizeWrestlingTerms(s), 'ديونا بورازو');
});
