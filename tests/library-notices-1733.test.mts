// INCIDENTS #1733: library pages get Google's notice on their first day, and the guides are not left out.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newLibraryPages, stuckLibraryPages } from '../scripts/seo-new-shows';

const u = (s: string) => `https://arab-wrestling.com/${s}/`;

test('#1733: a new program, federation or guide page gets its notice at once', () => {
  const lib = [u('library/boxing'), u('library/federation/wow'), u('library/federation/wow/guide'), u('library/wwe-nxt-تعليق-عربي')];
  assert.deepEqual(newLibraryPages([...lib, u('library'), u('shows/x'), u('news/x'), u('library/federation/wow/guide/more')]), lib);
  // only pages new to the state, or still waiting for their first notice: a new show touches its program's page every week
  assert.ok(fs.readFileSync('scripts/seo-new-shows.ts', 'utf8').includes('...newLibraryPages([...new Set([...ready.filter(u => !state.pages[u]), ...waiting])])'));
});

test('#1733: a guide Google never came to gets the weekly notice too', () => {
  const now = Date.parse('2026-12-25T00:00:00Z');
  const pages: any = { [u('library/federation/revpro/guide')]: { firstSeen: '2026-12-16T17:18:00Z', inspected: '2026-12-24T20:00:00Z', directAt: '2026-12-17T03:00:00Z' } };
  assert.deepEqual(stuckLibraryPages(pages, now), [u('library/federation/revpro/guide')]);
  assert.deepEqual(stuckLibraryPages(pages, Date.parse('2026-12-20T00:00:00Z')), []);
});
