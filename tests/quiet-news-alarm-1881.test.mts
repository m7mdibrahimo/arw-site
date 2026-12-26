// INCIDENTS #1881: only important news is published, so a quiet night (up to ~11 hours) is not a fault; 12 hours is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newsQuiet } from '../worker/src/health.ts';

const now = Date.parse('2026-12-26T12:00:00Z');
const hoursAgo = (h: number) => now - h * 3600_000;

test('INCIDENTS #1881: a quiet night does not raise the «no new story» alarm', () => {
  assert.equal(newsQuiet(hoursAgo(6.1), now), false);
  assert.equal(newsQuiet(hoursAgo(10.7), now), false);
});

test('INCIDENTS #1881: more than 12 hours without a story still does', () => {
  assert.equal(newsQuiet(hoursAgo(12.1), now), true);
  assert.equal(newsQuiet(0, now), false);
});
