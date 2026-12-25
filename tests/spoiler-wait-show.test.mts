// A result stays off social until the show is on the site translated (owner 2026-12-12: two Wrestlepalooza results went
// to Telegram six hours after the show, before its translation: «دي هتحرق اكيد … مش عايز المشكلة دي تتكرر تاني»).
import test from 'node:test';
import assert from 'node:assert/strict';
import { waitsForShow, holdUntil, holdOver, showUpAt } from '../worker/src/index.ts';

const T = (s: string) => Date.parse(s);
const hold = { at: T('2026-12-12T12:41Z'), reason: 'result', title: 'سامي زين يحتفظ ببطولة WWE بلا منازع بعد نهاية مثيرة للجدل في عرض WWE Wrestlepalooza', lead: 'حافظ سامي زين على لقب بطولة WWE بلا منازع في عرض WWE Wrestlepalooza' };
const live = [{ name: 'WWE Wrestlepalooza 2026', ar: 'عرض راسلبالوزا 2026', prog: 'wrestlepalooza', start: T('2026-12-12T12:00Z'), end: T('2026-12-12T16:30Z') },
  { name: 'WWE SmackDown', ar: 'عرض سماك داون', prog: 'smackdown', start: T('2026-12-11T11:00Z'), end: T('2026-12-11T14:00Z') }];
const news = [{ kind: 'news', title: 'تشاد غيبل يهزم إيثان بايج', date: '2026-12-12T12:57:00Z' }];
const showPage = { kind: 'show', title: 'WWE Wrestlepalooza 2026 12.12.2026', headline: 'عرض راسلبالوزا 2026 مترجم', date: '2026-12-12T22:10:00Z' };

test('Wrestlepalooza (no results report): six hours on, the translation not up — still held', () => {
  const now = T('2026-12-12T18:48Z');
  assert.ok(now >= holdUntil(hold), 'the six hours have passed');
  assert.equal(waitsForShow(hold, news, now, live), true);
});

test('the translated show is on the site — it goes three hours later, not before', () => {
  assert.equal(waitsForShow(hold, [...news, showPage], T('2026-12-12T22:20Z'), live), true, 'ten minutes after the show page');
  assert.equal(waitsForShow(hold, [...news, showPage], T('2026-12-13T01:05Z'), live), true, 'two hours 55 after');
  assert.equal(waitsForShow(hold, [...news, showPage], T('2026-12-13T01:10Z'), live), false, 'three hours after');
});

test('last week\'s show page doesn\'t count', () => {
  const old = { kind: 'show', title: 'WWE Wrestlepalooza 2025', headline: 'عرض راسلبالوزا 2025 مترجم', date: '2025-09-21T10:00:00Z' };
  assert.equal(waitsForShow(hold, [...news, old], T('2026-12-12T22:20Z'), live), true);
});

test('a story named only in Arabic is matched too', () => {
  const ar = { ...hold, title: 'سامي زين يحتفظ باللقب في راسلبالوزا', lead: '' };
  assert.equal(waitsForShow(ar, news, T('2026-12-12T19:00Z'), live), true);
});

test('a return keeps its own 18 hours; a story naming no show keeps the six', () => {
  assert.equal(waitsForShow({ ...hold, reason: 'return' }, news, T('2026-12-13T08:00Z'), live), false);
  assert.equal(waitsForShow({ ...hold, title: 'مصارع يفوز بنزال', lead: '' }, news, T('2026-12-12T19:00Z'), live), false);
});

test('a results report names the show when the live section doesn\'t carry it', () => {
  const rep = { kind: 'news', title: 'نتائج عرض WWE Saturday Night\'s Main Event 12 ديسمبر 2026', date: '2026-12-12T05:00:00Z' };
  const h = { at: T('2026-12-12T05:30Z'), reason: 'result', title: 'فوز مفاجئ في عرض Saturday Night\'s Main Event', lead: '' };
  assert.equal(waitsForShow(h, [rep], T('2026-12-12T12:00Z'), []), true);
  const page = { kind: 'show', title: 'WWE Saturday Nights Main Event 12.12.2026', headline: '', date: '2026-12-12T11:00:00Z' };
  assert.equal(waitsForShow(h, [rep, page], T('2026-12-12T12:00Z'), []), true);
  assert.equal(waitsForShow(h, [rep, page], T('2026-12-12T15:00Z'), []), false);
});

test('three hours after the show at the latest: a debut, and a show put up right after it ended (owner 2026-12-25)', () => {
  const up = T('2026-12-12T22:10Z');
  // a debut held at 21:00 would wait 18 hours by itself
  const debut = { ...hold, at: T('2026-12-12T21:00Z'), reason: 'return' };
  assert.equal(holdOver(debut, [...news, showPage], up + 2.9 * 3600_000, live), false);
  assert.equal(holdOver(debut, [...news, showPage], up + 3 * 3600_000, live), true);
  assert.equal(holdOver(debut, news, T('2026-12-13T14:00Z'), live), false, 'the show is not up: its own 18 hours');
  // put up an hour after the show ended: not the six hours from its end
  const fast = { ...showPage, date: '2026-12-12T17:30:00Z' }, h = { ...hold, endAt: T('2026-12-12T16:30Z') };
  assert.equal(holdOver(h, [...news, fast], T('2026-12-12T20:25Z'), live), false);
  assert.equal(holdOver(h, [...news, fast], T('2026-12-12T20:30Z'), live), true);
  assert.ok(T('2026-12-12T20:30Z') < holdUntil(h));
});

test('a story about two shows waits for both; last week\'s page is never the one', () => {
  const two = { ...hold, title: 'سامي زين يحتفظ باللقب في Wrestlepalooza وكودي رودز يرد في SmackDown', lead: '' };
  const sd = { kind: 'show', title: 'WWE SmackDown 11.12.2026', headline: 'عرض سماك داون 11.12.2026 مترجم', date: '2026-12-11T19:00:00Z' };
  assert.equal(showUpAt(two, [...news, sd], T('2026-12-12T17:00Z'), live), 0);
  assert.equal(showUpAt(two, [...news, sd, showPage], T('2026-12-12T23:00Z'), live), T('2026-12-12T22:10Z'));
  const lastWeek = { ...sd, date: '2026-12-05T19:00:00Z' };
  assert.equal(showUpAt({ ...hold, title: 'نتيجة في SmackDown', lead: '' }, [lastWeek], T('2026-12-12T01:00Z'), live), 0);
  // the show without its translation yet is still waited for, as before
  assert.equal(holdOver(hold, news, T('2026-12-12T23:59Z'), live), false);
});
