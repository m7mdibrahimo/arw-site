// The show's start is the main card's, never the pre-show's (owner 2026-12-12: «العرض لسه بادئ الساعة 2 بالظبط ليه باين
// انه شغال بقالوا ساعتين … متتكررش تاني»): Wrestlepalooza's page gave «KickOff Live @5AM ET. Maincard Live @7AM ET.» and
// two countdowns, and the site took the KickOff's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { findStart, fightShows } from '../worker/src/live.ts';

const page = `<p># KickOff Live @5AM ET.<br># Maincard Live @7AM ET.<br># Dailymotion FHD 15 Parts Live every 15 Minutes during live.</p>
<a href="https://www.timeanddate.com/countdown/generic?iso=20261212T05&#038;p0=179&#038;msg=Countdown+To+KickOff+">Countdown To KickOff</a>
<a href="https://www.timeanddate.com/countdown/generic?iso=20261212T07&#038;p0=179&#038;msg=Countdown+To+Maincard+">Countdown To MainCard</a>
<iframe src="https://habman.com/mfl/countdown.php?m=12&#038;d=12&#038;y=2026&#038;h=05&#038;min=00&#038;timezon e=eastern&#038;title=WWE Wrestlepalooza 2026 PPV KickOff Starts In "></iframe>`;

test('Wrestlepalooza: the main card at 7 AM ET (12:00 UTC), not the KickOff at 5', () => {
  const g = findStart(page, '2026-12-12');
  assert.equal(new Date(g!.at).toISOString(), '2026-12-12T12:00:00.000Z');
});

test('two countdowns and no words: the main card\'s countdown', () => {
  const two = `<iframe src="https://habman.com/mfl/countdown.php?m=12&d=12&y=2026&h=05&min=00&timezon e=eastern&title=KickOff Starts In"></iframe>
<iframe src="https://habman.com/mfl/countdown.php?m=12&d=12&y=2026&h=07&min=00&timezon e=eastern&title=MainCard Starts In"></iframe>`;
  assert.equal(new Date(findStart(two, '2026-12-12')!.at).toISOString(), '2026-12-12T12:00:00.000Z');
  const one = `<iframe src="https://habman.com/mfl/countdown.php?m=11&d=25&y=2026&h=20&min=00&timezon e=eastern&title=Raw Starts In"></iframe>`;
  assert.equal(new Date(findStart(one, '2026-11-25')!.at).toISOString(), '2026-11-26T01:00:00.000Z', 'a single countdown as before');
});

test('a fight card starts at its main card; the servers are there from the day before all the same', () => {
  const t = (s: string) => Date.parse(s);
  const ev = { id: 'ufc-1', lg: 'ufc', name: 'UFC 335: Oliveira vs. Lopes', date: '2026-12-12', start: t('2026-12-12T22:00Z'), last: t('2026-12-13T02:00Z') };
  const out = fightShows([ev as any], {}, t('2026-12-12T12:00Z'));
  const s = Object.values(out)[0] as any;
  assert.equal(new Date(s.start).toISOString(), '2026-12-13T02:00:00.000Z');
  assert.equal(s.slug, 'ufc-335-12-12-2026', 'the page keeps its address');
  assert.ok(s.links.length > 0);
});
