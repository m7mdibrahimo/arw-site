import test from 'node:test';
import assert from 'node:assert/strict';
import { tonightInTitle, applyCorrections } from '../scripts/news-qa.ts';

const us = Date.parse('2026-12-15T13:02:00Z');

test('INCIDENTS #1677: a title that already says «الليلة» loses the date instead of saying it twice', () => {
  assert.equal(tonightInTitle('دليل مشاهدة عرض WWE NXT الليلة: الموعد، القنوات، والموقع (15 ديسمبر)', us), 'دليل مشاهدة عرض WWE NXT الليلة: الموعد، القنوات، والموقع');
  assert.equal(tonightInTitle('موعد عرض WWE NXT يوم 15 ديسمبر: نزالات 15 ديسمبر', us), 'موعد عرض WWE NXT الليلة: نزالات');
  assert.equal(tonightInTitle('موعد عرض WWE NXT يوم 15 ديسمبر', us), 'موعد عرض WWE NXT الليلة');
  assert.equal(tonightInTitle('خطط عرض WWE NXT الليلة وعرض 22 ديسمبر', us), 'خطط عرض WWE NXT الليلة وعرض 22 ديسمبر');
});

test('INCIDENTS #1677: the card of a show is «بطاقة العرض»', () => {
  assert.equal(applyCorrections('تشهد بطاقة النزال الليلة مواجهة'), 'تشهد بطاقة العرض الليلة مواجهة');
});
