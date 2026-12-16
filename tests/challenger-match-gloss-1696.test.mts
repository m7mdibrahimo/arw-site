import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, challengerSwapped, independentNotInSource, inventedMatchGloss } from '../scripts/news-qa.ts';

const names = { 'Izzi Dame': 'إيزي دايم', 'Niko Vance': 'نيكو فانس', 'Shiloh Hill': 'شايلو هيل', 'Lizzy Rain': 'ليزي رين' };
const src = "Izzi Dame and Niko Vance interrupt Shiloh Hill and Lizzy Rain backstage. Izzi says Lizzy doesn't deserve a shot. Shiloh and Lizzy challenge Izzi and Niko to a Christmas Chaos match next week.";

test('INCIDENTS #1696: the challenged side is never written as the challenger', () => {
  assert.match(challengerSwapped('وأكدت إيزي أن ليزي لا تستحق الفرصة. وتحدت إيزي ونيكو لخوض نزال في العرض القادم.', src, names), /تحدت إيزي/);
  assert.equal(challengerSwapped('تحدى شايلو وليزي كلا من إيزي ونيكو في نزال.', src, names), '');
  assert.equal(challengerSwapped('وتحدت إيزي ونيكو لخوض نزال.', 'Izzi Dame and Niko Vance challenge Shiloh Hill to a match.', names), '');
});

test('INCIDENTS #1696: a named match gets no invented description', () => {
  assert.equal(inventedMatchGloss('لخوض نزال أسلحة وعشوائية (Christmas Chaos) في العرض القادم', src), 'لخوض نزال Christmas Chaos في العرض القادم');
  assert.equal(inventedMatchGloss('نزال أسلحة (Christmas Chaos)', src + ' Weapons are legal.'), 'نزال أسلحة (Christmas Chaos)');
  assert.equal(inventedMatchGloss('نزال جحيم في الزنزانة (Hell in a Cell)', 'a Hell in a Cell match'), 'نزال جحيم في الزنزانة (Hell in a Cell)');
});

test('INCIDENTS #1696: «كمصارع مستقل» only when the source speaks of the independents', () => {
  assert.equal(independentNotInSource('لمعرفة هويته الخاصة كمصارع مستقل.', "he's trying to figure out who he is"), 'لمعرفة هويته الخاصة كمصارع.');
  assert.equal(independentNotInSource('عمل كمصارع مستقل.', 'He worked the independents for years.'), 'عمل كمصارع مستقل.');
});

test('INCIDENTS #1696: «يقطعه» and «أولترانويفا» are fixed on their own', () => {
  assert.equal(applyCorrections('قبل أن يقطعه غرايسون والر'), 'قبل أن يقاطعه غرايسون والر');
  assert.equal(applyCorrections('فريق أولترانويفا'), 'فريق ألترانويفا');
});
