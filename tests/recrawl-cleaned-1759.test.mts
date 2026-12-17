// INCIDENTS #1759: every show page Google last read before the 16 December head cleaning is asked to be read again, newest first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { recrawlPages } from '../scripts/seo-new-shows';

const O = 'https://arab-wrestling.com';
const now = Date.parse('2026-12-18T00:00:00Z');
const page = (firstSeen: string, more: Record<string, string> = {}) => ({ firstSeen, lastmod: '2026-12-16', ...more });

test('#1759: old reads first by newest show; pages read or told after the cleaning, stories and library pages left out', () => {
  const pages: Record<string, any> = {
    [O + '/shows/old-a/']: page('2026-10-01T00:00:00Z', { crawledAt: '2026-11-01T00:00:00Z' }),
    [O + '/shows/old-b/']: page('2026-12-01T00:00:00Z', { crawledAt: '2026-12-02T00:00:00Z' }),
    [O + '/shows/never-read/']: page('2026-11-15T00:00:00Z'),
    [O + '/shows/read-again/']: page('2026-12-05T00:00:00Z', { crawledAt: '2026-12-17T10:00:00Z' }),
    [O + '/shows/told-again/']: page('2026-12-06T00:00:00Z', { crawledAt: '2026-12-07T00:00:00Z', directAt: '2026-12-17T10:00:00Z' }),
    [O + '/shows/done/']: page('2026-12-07T00:00:00Z', { crawledAt: '2026-12-08T00:00:00Z', recrawlAt: '2026-12-17T01:00:00Z' }),
    [O + '/shows/gone/']: page('2026-12-08T00:00:00Z', { crawledAt: '2026-12-09T00:00:00Z' }),
    [O + '/news/x/']: page('2026-12-09T00:00:00Z'),
    [O + '/library/wwe-raw/']: page('2026-12-09T00:00:00Z'),
  };
  const listed = (u: string) => !u.endsWith('/gone/');
  assert.deepEqual(recrawlPages(pages, now, listed), [O + '/shows/old-b/', O + '/shows/never-read/', O + '/shows/old-a/']);
  assert.deepEqual(recrawlPages(pages, now, listed, 2), [O + '/shows/old-b/', O + '/shows/never-read/']);
});

test('#1759: a day holds at most its share, so new shows keep their room in Google\'s allowance', () => {
  const pages: Record<string, any> = {};
  for (let i = 0; i < 20; i++) pages[`${O}/shows/s${i}/`] = page(`2026-11-${String(i + 1).padStart(2, '0')}T00:00:00Z`, { crawledAt: '2026-12-01T00:00:00Z' });
  for (let i = 0; i < 4; i++) pages[`${O}/shows/sent${i}/`] = page('2026-10-01T00:00:00Z', { recrawlAt: '2026-12-17T12:00:00Z' });
  assert.equal(recrawlPages(pages, now, undefined, 10, 6).length, 2);
  assert.equal(recrawlPages(pages, now, undefined, 10, 4).length, 0);
  assert.equal(recrawlPages(pages, now + 13 * 3600e3, undefined, 10, 4).length, 4);
});
