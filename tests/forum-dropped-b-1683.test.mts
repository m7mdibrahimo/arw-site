import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCorrections, forumIsAVenue } from '../scripts/news-qa.ts';

test('INCIDENTS #1683: «علاقته» before a name that starts with «ب» keeps its preposition', () => {
  assert.equal(applyCorrections('أن علاقته برونسون ريد كانت مهنية'), 'أن علاقته ببرونسون ريد كانت مهنية');
  for (const ok of ['علاقته ببرونسون ريد', 'علاقتها بريا ريبلي', 'علاقته برودز', 'علاقته برئيس الاتحاد', 'وفاة برونسون ريد']) assert.equal(applyCorrections(ok), ok);
});

test('INCIDENTS #1683: "the Forum" is a venue name, not «the arena»', () => {
  const src = "we've had incredible crowds at the Forum and great support at Revolution at the Crypto.com Arena";
  assert.equal(forumIsAVenue('الحضور القوي في الصالة والفعاليات السابقة', src), 'الحضور القوي في صالة The Forum والفعاليات السابقة');
  assert.equal(forumIsAVenue('الحضور في صالة The Forum، ثم في الصالة.', src), 'الحضور في صالة The Forum، ثم في الصالة.');
  assert.equal(forumIsAVenue('الحضور القوي في الصالة والفعاليات', 'a strong crowd in the arena'), 'الحضور القوي في الصالة والفعاليات');
});

test('INCIDENTS #1683: HBO Max is a platform, and Ariel Helwani has one spelling', () => {
  assert.equal(applyCorrections('مع شبكة TNT وشبكة HBO Max'), 'مع شبكة TNT ومنصة HBO Max');
  assert.equal(applyCorrections('مع إريل هيلواني'), 'مع أرييل هيلواني');
  assert.equal(applyCorrections('مع أرييل هيلواني'), 'مع أرييل هيلواني');
});
