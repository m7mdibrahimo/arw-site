import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withWaiting, waitingAfter } from '../scripts/waiting-stories';

const now = Date.parse('2026-12-15T06:00:00Z');
const item = (guid: string, hoursAgo: number) => ({ guid, link: guid, title: guid, thumbnail: '', contentHtml: 'x', pubDate: new Date(now - hoursAgo * 3600000).toUTCString() });
const idOf = (guid: string) => Number(guid.slice(1));

test('INCIDENTS #1673: an unfinished story that left the feed is still tried', () => {
  const state: any = { processedIds: [2] };
  state.waiting = waitingAfter([item('s1', 14), item('s2', 13), item('s3', 30)], state, idOf, now);
  assert.deepEqual(state.waiting.map((w: any) => w.guid), ['s1']); // done and too old are dropped
  assert.equal('contentHtml' in state.waiting[0], false);
  assert.deepEqual(withWaiting([item('s9', 1), item('s8', 2)], state, idOf, now).map((i) => i.guid), ['s9', 's8', 's1']);
});

test('INCIDENTS #1673: no doubles from the feed, none once done or 24 hours old', () => {
  const state: any = { processedIds: [], waiting: waitingAfter([item('s1', 14)], { processedIds: [] }, idOf, now) };
  assert.equal(withWaiting([item('s1', 14)], state, idOf, now).length, 1);
  assert.equal(withWaiting([], { ...state, processedIds: [1] }, idOf, now).length, 0);
  assert.equal(withWaiting([], state, idOf, now + 11 * 3600000).length, 0);
});

test('INCIDENTS #1673: the Fightful batch covers a busy day', () => {
  const src = fs.readFileSync(new URL('../scripts/fightful-watcher.ts', import.meta.url), 'utf-8');
  assert.ok(Number(src.match(/batchLimit = options\.maxCount \|\| (\d+)/)?.[1]) >= 60);
});
