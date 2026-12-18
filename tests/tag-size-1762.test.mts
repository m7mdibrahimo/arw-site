import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, fixTrioLabelOfFour } from '../scripts/news-qa.ts';

test('INCIDENTS #1762: four-a-side written as a plain list is «نزال فرق ثماني», not «سداسي»', () => {
  const block = '**المواجهة السادسة: نزال فرق سداسي**\n\nهزم فريق شين تايلور بروموشنز المكون من شين تايلور ولي موريارتي والكابتن شون دين وكارلي برافو كلا من توم فيليب وموفي مايك وإل في جيه وسي دي بينيت.\n';
  assert.match(fixTrioLabelOfFour(block), /نزال فرق ثماني/);
});

test('INCIDENTS #1762: three-a-side stays «سداسي» (a surname starting with «و» is not a new name)', () => {
  const block = '**المواجهة الأولى: نزال فرق سداسي**\n\nهزم فريق ذا هاوس كلا من مانس وارنر وجوني تي في وسي دي بينيت.\n';
  assert.equal(fixTrioLabelOfFour(block), block);
});

test('INCIDENTS #1762: «حفظ … لقبهم» becomes «احتفظ … بلقبهم»', () => {
  assert.equal(applyCorrections('حفظ الثنائي رايان نيميث ونيك نيميث لقبهم بعد الفوز'), 'احتفظ الثنائي رايان نيميث ونيك نيميث بلقبهم بعد الفوز');
});

test('INCIDENTS #1762: a list that runs into «في مواجهة …» is not a side of four', () => {
  const block = '**الحدث الرئيسي (Main Event): نزال فرق سداسي**\n\nتحالف داستن والر مع فريق ذا فيرديكت المكون من برايس دونوفان وفيني سكاليس في مواجهة بوبي أورلاندو وفريق ستارستراك المكون من أنتوني غرين وتشانينج توماس.\n';
  assert.equal(fixTrioLabelOfFour(block), block);
});
