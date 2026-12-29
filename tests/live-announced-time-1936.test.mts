// INCIDENTS #1936: WWE Raw of 28 December 2026 began at 7 PM ET (2 AM in Cairo); 1max's page said its usual «8PM ET», so the
// live section said 3. The owner: «عرض الرو بادئ من الساعة 2 ليه لسه بادئ حالا في الايف 3».
import test from 'node:test';
import assert from 'node:assert/strict';
import { identify, listedTimes, mergeShows, type PostState } from '../worker/src/live.ts';

const say = (title: string, time: string, date_gmt: string) => listedTimes({ title, date_gmt, content: `<p><strong>City:</strong> Tampa, FL</p><p><strong>Time:</strong> ${time}</p><p>How To Watch: Netflix</p>` });
const at = (iso: string) => Date.parse(iso);
const post = (title: string, start: PostState['start']): PostState => ({ src: '1max', id: 1, url: 'https://1max.top/x/', title, mod: '', key: identify(title)!.key, date: identify(title)!.date, seenAt: 0, start });

test('the announced time of a show is read from its preview post', () => {
  assert.deepEqual(say('WWE Raw Preview, Start Time, How To Watch, Location (12/28)', '7 pm ET', '2026-12-28T13:00:00'), { 'raw-2026-12-28': at('2026-12-29T00:00Z') });
  assert.deepEqual(say('WWE Raw Preview, Start Time, How To Watch, Location (12/14)', '6 am ET', '2026-12-13T23:00:00'), { 'raw-2026-12-14': at('2026-12-14T11:00Z') });
  assert.deepEqual(say('TNA iMPACT! Preview, Start Time, How To Watch, Location (12/24)', '9 pm ET', '2026-12-24T13:00:00'), { 'tna-2026-12-24': at('2026-12-25T02:00Z') });
  // the show, not its pre-show; the live broadcast, not the taped American one
  assert.deepEqual(say('AEW Worlds End 2026 Preview, Start Time, How To Watch, Location (12/19)', '8 pm ET, Buy In at 6:30 PM ET', '2026-12-19T13:00:00'), { 'worlds-end-2026-12-19': at('2026-12-20T01:00Z') });
  assert.deepEqual(say('WWE SmackDown Preview, Start Time, How To Watch, Location (12/11)', '8 pm ET (US), 6 am ET (International)', '2026-12-11T04:00:00'), { 'smackdown-2026-12-11': at('2026-12-11T11:00Z') });
  // a January show posted in December
  assert.deepEqual(say('WWE SmackDown Preview, Start Time, How To Watch, Location (1/1)', '8 pm ET (US)', '2026-12-31T23:00:00'), { 'smackdown-2027-01-01': at('2027-01-02T01:00Z') });
});

test('a post that does not say it clearly gives nothing', () => {
  assert.deepEqual(say('AEW Full Gear Tailgate Brawl Preview, Start Time, How To Watch (11/14)', '7 pm ET', '2026-11-14T12:00:00'), {});
  assert.deepEqual(say('WWE Raw Preview, Start Time, How To Watch, Location', '7 pm ET', '2026-12-28T13:00:00'), {});
  assert.deepEqual(say('WWE Raw Preview, Start Time, How To Watch, Location (12/28)', 'TBA', '2026-12-28T13:00:00'), {});
  assert.deepEqual(say('WWE Raw Results (12/28)', '7 pm ET', '2026-12-28T13:00:00'), {});
  assert.deepEqual(say('WWE Raw Preview, Start Time, How To Watch, Location (6/28)', '7 pm ET', '2026-12-28T13:00:00'), {});
});

test('the announced time beats the source\'s weekly line, and the hour in the source\'s own title beats both', () => {
  const now = at('2026-12-28T20:00Z'), eight = at('2026-12-29T01:00Z'), seven = at('2026-12-29T00:00Z');
  const raw = post('Watch WWE Raw Live Adfree 28/12/26 December 28th 2026 Online Full Show Free', { at: eight, how: 'text' });
  const before = mergeShows([raw], {}, now)['raw-2026-12-28'];
  assert.equal(before.start, eight);
  const s = mergeShows([raw], { 'raw-2026-12-28': before }, now, { 'raw-2026-12-28': seven })['raw-2026-12-28'];
  assert.equal(s.start, seven);
  assert.equal(s.how, 'listed');
  assert.equal(before.end - s.end, 3_600_000, 'its end moves with it');
  // another show's time is not this one's
  assert.equal(mergeShows([raw], {}, now, { 'raw-2026-12-21': seven })['raw-2026-12-28'].start, eight);
  const early = post('6PM ET EarlyStart – WWE Raw Live Adfree 12/28/26', { at: eight, how: 'text' });
  assert.equal(mergeShows([early], {}, now, { 'raw-2026-12-28': seven })['raw-2026-12-28'].start, at('2026-12-28T23:00Z'));
});
