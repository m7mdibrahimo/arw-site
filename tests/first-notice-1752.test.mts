// INCIDENTS #1752: Google hears of a new show the moment its page opens, and of the old address it holds instead of a page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { freshShows, slashTwins } from '../scripts/seo-new-shows';
import { noticeOnly } from '../scripts/search-console-report';
import { showsToNotice } from '../worker/src/fast-lane';

const O = 'https://arab-wrestling.com';

test('#1752: only shows Google was never told of, Arabic addresses compared as text', () => {
  const index = ['/', '/shows/', '/news/x/', '/shows/new-1/', '/shows/old/', '/shows/wwe-raw-تعليق-عربي/', '/shows/wwe-nxt-تعليق-عربي/'].map((url) => ({ url }));
  assert.deepEqual(freshShows(index, [O + '/shows/old/', O + encodeURI('/shows/wwe-raw-تعليق-عربي/')]), [O + '/shows/new-1/', O + '/shows/wwe-nxt-تعليق-عربي/']);
  assert.deepEqual(freshShows([], []), []);
});

test('#1752: a run for a new show writes no second report; the daily one still does', () => {
  const now = Date.parse('2026-12-17T18:00:00Z');
  assert.equal(noticeOnly('workflow_dispatch', '2026-12-17T11:40:00Z', now), true);
  assert.equal(noticeOnly('workflow_dispatch', '2026-12-16T16:00:00Z', now), false);
  assert.equal(noticeOnly('workflow_dispatch', undefined, now), false);
  assert.equal(noticeOnly('schedule', '2026-12-17T11:40:00Z', now), false);
  assert.equal(noticeOnly('push', '2026-12-17T11:40:00Z', now), false);
});

test('#1752: the worker starts one run for a new show, none for its later edits, and tries again when GitHub refused', async () => {
  const m = new Map<string, string>();
  const kv = { get: async (k: string) => m.get(k) ?? null, put: async (k: string, v: string) => { m.set(k, v); } };
  const sent = ['/', '/shows/', '/news/x/', '/shows/new-1/', '/shows/wwe-nxt-تعليق-عربي/'];
  const a = await showsToNotice(kv, sent);
  assert.deepEqual(a.urls, ['/shows/new-1/', '/shows/wwe-nxt-تعليق-عربي/']);
  assert.equal((await showsToNotice(kv, sent)).urls.length, 2); // not started: still due
  await a.done();
  assert.equal((await showsToNotice(kv, sent)).urls.length, 0);
  assert.ok([...m.keys()].every((k) => Buffer.byteLength(k) < 100));
});

test('#1752: the address without its slash is the one Google is told about, once a week', () => {
  const now = Date.parse('2026-12-17T18:00:00Z'); const u = O + '/shows/tna-lockdown-2026/';
  const p = { firstSeen: '2026-10-01', lastmod: '', googleCanonical: u.slice(0, -1) };
  assert.deepEqual(slashTwins({ [u]: p, [O + '/shows/x/']: { ...p } } as any, now), [u.slice(0, -1)]);
  assert.deepEqual(slashTwins({ [u]: { ...p, twinAt: '2026-12-16T00:00:00Z' } } as any, now), []);
  assert.deepEqual(slashTwins({ [u]: { ...p, indexedAt: '2026-12-16T00:00:00Z' } } as any, now), []);
  const src = fs.readFileSync('scripts/seo-new-shows.ts', 'utf8');
  assert.ok(src.includes('...slashTwins(state.pages, now, u => lastmodOf.has(u))'));
});
