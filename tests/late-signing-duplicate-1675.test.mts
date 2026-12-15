import test from 'node:test';
import assert from 'node:assert/strict';
import { findDuplicateCandidates } from '../scripts/editorial';

const at = Date.parse('2026-12-12T08:06:28Z');
const old: any = { file: 'old.md', date: at, title: 'AEW تضم مانس وارنر وزوجته ستيف دي لاندر رسميا بعد رحيلهم عن TNA', body: 'ضم الاتحاد مصارعين', tags: ['مانس وارنر', 'ستيف دي لاندر', 'AEW'] };
const draft = (title: string) => ({ title, body: 'نص الخبر', tags: ['AEW', 'ستيف دي لاندر', 'مانس وارنر', 'توني خان'] });

test('INCIDENTS #1675: a signing told again days later is compared with the published story', () => {
  const later = at + 76 * 3600_000;
  assert.deepEqual(findDuplicateCandidates(draft('اتحاد AEW يتعاقد مع الثنائي البارز في المصارعة المستقلة'), [old], later).map((n) => n.file), ['old.md']);
  assert.equal(findDuplicateCandidates(draft('مانس وارنر يهزم لي موريارتي في عرض ROH'), [old], later).length, 0);
  assert.equal(findDuplicateCandidates(draft('AEW يتعاقد مع مانس وارنر'), [old], at + 9 * 86400_000).length, 0);
});
