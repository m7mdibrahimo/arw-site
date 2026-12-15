import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, currentWorkPromotion, nextMonthIsThisMonth, quoteSpeakerMissing } from '../scripts/news-qa.ts';

test('INCIDENTS #1685: "his current work in AEW" never becomes WWE', () => {
  const src = 'Tony went on to praise Ilja Dragunov for his current work in AEW.';
  const bad = 'أشاد خان بإيليا دراغونوف على أدائه الحالي في WWE، وتطرق';
  assert.equal(currentWorkPromotion(bad, src), 'أشاد خان بإيليا دراغونوف على أدائه الحالي في AEW، وتطرق');
  assert.equal(currentWorkPromotion(bad, 'He praised him.'), bad);
  assert.equal(currentWorkPromotion(bad, src + ' She loves her current run in WWE.'), bad);
  assert.equal(currentWorkPromotion('أدائه الحالي في WWE NXT', src), 'أدائه الحالي في WWE NXT');
});

test('INCIDENTS #1685: a day still ahead this month is «الجاري»', () => {
  const now = new Date('2026-12-15T20:00:00Z');
  assert.equal(nextMonthIsThisMonth('يوم 25 ديسمبر المقبل.', now), 'يوم 25 ديسمبر الجاري.');
  for (const ok of ['يوم 4 يناير المقبل', 'يوم 5 ديسمبر المقبل', 'يوم 25 ديسمبر المقبل 2027']) assert.equal(nextMonthIsThisMonth(ok, now), ok);
});

test('INCIDENTS #1685: two people quoted one after the other are both named', () => {
  const src = 'He signed an order.\nLevesque: “Without him we would not be here.”\nDeSantis: “I literally wrote an executive order.”';
  const bad = 'قال تريبل إتش:\n\n> "لولا وجوده، لما كنا هنا."\n\n> "لقد كتبت قرارا تنفيذيا."\n';
  assert.match(quoteSpeakerMissing(bad, src), /لقد كتبت/);
  assert.equal(quoteSpeakerMissing(bad.replace('\n\n> "لقد', '\n\nوقال ديسانتيس:\n\n> "لقد'), src), '');
  assert.equal(quoteSpeakerMissing(bad, 'Levesque: “Without him.” He added: “I wrote it.”'), '');
});

test('INCIDENTS #1685: «فريق العمل الذي دعمني»', () => {
  assert.equal(applyCorrections('وفريق العمل خلف الكواليس الذي دعموني باستمرار'), 'وفريق العمل خلف الكواليس الذي دعمني باستمرار');
});
