// INCIDENTS #1718: old shows are followed in Google too, not only the first ten days, and each keeps a link from its library page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { coverageQueue, applyInspection, stuckShowPages, COVERAGE_EVERY_MS } from '../scripts/seo-new-shows.ts';

const H = 3600_000, D = 24 * H, now = Date.parse('2026-12-16T18:00:00Z');
const ago = (ms: number) => new Date(now - ms).toISOString();
const u = (s: string) => `https://arab-wrestling.com/${s}/`;

test('#1718: every page is asked about weekly — never asked first, stories never', () => {
  const pages: any = { [u('shows/fresh')]: { inspected: ago(D), indexedAt: ago(D) }, [u('shows/old')]: { inspected: ago(COVERAGE_EVERY_MS + H), indexedAt: ago(60 * D) }, [u('shows/never')]: { pinged: 'before tracking' } };
  const listed = [u('shows/fresh'), u('shows/old'), u('shows/never'), u('news/a-story'), 'https://arab-wrestling.com/news/', u('library/federation/wwe')];
  assert.deepEqual(coverageQueue(listed, pages, now), [u('shows/never'), 'https://arab-wrestling.com/news/', u('library/federation/wwe'), u('shows/old')]);
  assert.equal(coverageQueue(listed, pages, now, 1).length, 1);
});

test('#1718: a page that fell out of Google is marked lost, and found again when it is back', () => {
  const p: any = { firstSeen: ago(60 * D), lastmod: '', indexedAt: ago(50 * D) };
  applyInspection(p, { verdict: 'NEUTRAL', coverageState: 'x' }, u('shows/a'), now);
  assert.ok(p.lostAt && !p.indexedAt);
  applyInspection(p, { verdict: 'PASS', lastCrawlTime: ago(H) }, u('shows/a'), now);
  assert.ok(p.indexedAt && !p.lostAt && p.crawledAt);
  applyInspection(p, {}, u('shows/a'), now);
  assert.ok(p.indexedAt, 'an empty answer is not «out of Google»');
});

test('#1718: an old show Google never came to gets a notice a week', () => {
  const base = { firstSeen: ago(60 * D), inspected: ago(D) };
  const pages: any = { [u('shows/none')]: base, [u('shows/week-ago')]: { ...base, directAt: ago(8 * D) }, [u('shows/yesterday')]: { ...base, directAt: ago(D) },
    [u('shows/in')]: { ...base, indexedAt: ago(D) }, [u('library/x')]: base };
  assert.deepEqual(stuckShowPages(pages, now), [u('shows/none'), u('shows/week-ago')]);
});

test('#1718: a library page holds a year of a weekly show', () => {
  const size = Number(fs.readFileSync('eleventy.config.js', 'utf8').match(/LIBRARY_PAGE_SIZE = (\d+)/)![1]);
  assert.ok(size >= 53, String(size));
});

// INCIDENTS #1722: 11 shows Google lacked got their notice at 18:12, and the next question about them was a week away
test('#1722: a page Google lacks is asked about after its notice and every six hours, before everything else', () => {
  const pages: any = {
    [u('shows/noticed')]: { inspected: ago(2 * H), directAt: ago(H) },
    [u('shows/just-noticed')]: { inspected: ago(2 * H), directAt: ago(H / 4) },
    [u('shows/asked-since')]: { inspected: ago(H), directAt: ago(2 * H) },
    [u('shows/six-hours')]: { inspected: ago(6 * H) },
    [u('shows/in')]: { inspected: ago(2 * D), indexedAt: ago(9 * D) },
    [u('shows/in-old')]: { inspected: ago(8 * D), indexedAt: ago(9 * D) },
  };
  assert.deepEqual(coverageQueue(Object.keys(pages), pages, now), [u('shows/six-hours'), u('shows/noticed'), u('shows/in-old')]);
});
