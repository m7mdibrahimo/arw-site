// INCIDENTS #1936: WWE Raw of 28 December 2026 began at 7 PM ET (2 AM in Cairo); 1max's page said its usual «8PM ET», so the
// live section said 3. The owner: «عرض الرو بادئ من الساعة 2 ليه لسه بادئ حالا في الايف 3».
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIXED_TIMES, aewTimes, announced, identify, listedTimes, mergeShows, tnaTimes, wweTimes, type PostState } from '../worker/src/live.ts';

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

test("#1938: a corrected time wins over every reading, and every correction in the list is a real show and hour", () => {
  const now = at("2026-12-28T20:00Z"), k = "raw-2026-12-28";
  const early = post("6PM ET EarlyStart – WWE Raw Live Adfree 12/28/26", { at: at("2026-12-29T01:00Z"), how: "text" });
  const s = mergeShows([early], {}, now, { [k]: at("2026-12-29T01:00Z") }, { [k]: "2026-12-29T00:00:00Z" })[k];
  assert.equal(s.start, at("2026-12-29T00:00Z"));
  assert.equal(s.how, "fixed");
  for (const [key, v] of Object.entries(FIXED_TIMES)) {
    const d = (key.match(/-(\d{4}-\d{2}-\d{2})$/) || [])[1];
    assert.ok(d && /Z$/.test(v) && Math.abs(Date.parse(v) - Date.parse(d)) < 36 * 3_600_000, key);
  }
});

test("#1938: SmackDown is three hours from January 2027: still on at its main event", () => {
  const p = post("Watch WWE Smackdown Live 1/1/27 January 1st 2027 Online Full Show Free", { at: at("2027-01-02T01:00Z"), how: "text" });
  assert.equal(mergeShows([p], {}, at("2027-01-01T20:00Z"))["smackdown-2027-01-01"].end, at("2027-01-02T04:30Z"));
});

test("#1938: the federations' own pages say the hour (the owner: «ممكن تعرف المواعيد من الموقع نفسه»)", () => {
  const wwe = (path: string, dt: string) => `<div class="views-field-field-primary-date">\n<a href="/shows/${path}">\nRaw Preview  for <time datetime="${dt}" class="datetime">12/28</time>\n</a></div>`;
  assert.deepEqual(wweTimes(wwe("raw/2026-12-28", "2026-12-29T00:00:00+00:00")), { "raw-2026-12-28": at("2026-12-29T00:00Z") });
  assert.deepEqual(wweTimes(wwe("wwenxt/2026-12-22", "2026-12-23T01:00:00+00:00")), { "nxt-2026-12-22": at("2026-12-23T01:00Z") });
  assert.deepEqual(wweTimes('<a href="/shows/raw/2026-12-28">Raw: Dec. 28, 2026</a>'), {});
  const aew = "<style>.a{}</style><p>January 1, 2027</p> <p>3:30pm ET</p><h3>AEW Dynamite: New Year&#39;s Smash</h3><p>January 6, 2027</p><p>6:30pm CT</p><h3>AEW Dynamite: Cedar Park</h3><p>January 27, 2027 5:30pm MST AEW Dynamite: Tucson</p><p>April 10, 2027 4:00pm PT AEW Revolution</p>";
  assert.deepEqual(aewTimes(aew), { "dynamite-2027-01-01": at("2027-01-01T21:00Z"), "dynamite-2027-01-06": at("2027-01-07T01:00Z"), "dynamite-2027-01-27": at("2027-01-28T01:00Z") });
  assert.deepEqual(tnaTimes("<b>NEW EPISODES OF iMPACT!</b> <i>USA</i> Thursdays 9pm ET <i>Canada</i> Thursdays 8pm ET", ["2026-12-31", "2027-01-08"]), { "tna-2026-12-31": at("2027-01-01T02:00Z") });
  for (const f of [wweTimes, aewTimes, (h: string) => tnaTimes(h, ["2026-12-31"])]) assert.deepEqual(f("<p>Access denied</p>"), {});
});

test("#1938: of two announced times the live broadcast's wins; AEW's arena hour only fills a gap", () => {
  const six = at("2026-12-14T11:00Z"), wrong = at("2026-12-14T23:00Z");
  assert.equal(announced({ t: { "raw-2026-12-14": six }, wwe: { "raw-2026-12-14": wrong } })["raw-2026-12-14"], six);
  assert.equal(announced({ t: { "raw-2026-12-28": at("2026-12-29T01:00Z") }, wwe: { "raw-2026-12-28": at("2026-12-29T00:00Z") } })["raw-2026-12-28"], at("2026-12-29T00:00Z"));
  assert.equal(announced({ wwe: { "raw-2026-12-28": six } })["raw-2026-12-28"], six);
  assert.equal(announced({ t: { a: 2 }, site: { a: 1, b: 3 } }).a, 2);
  assert.equal(announced({ t: { a: 2 }, site: { a: 1, b: 3 } }).b, 3);
  assert.deepEqual(announced(undefined), {});
});

test("#1939: a federation or Fightful page that does not answer is asked a second time", async () => {
  const { readTwice } = await import("../worker/src/live.ts");
  let n = 0;
  assert.equal(await readTwice(async () => (++n === 1 ? "" : "page")), "page");
  assert.equal(n, 2);
  assert.equal(await readTwice(async () => { n++; return "ok"; }), "ok");
  assert.equal(n, 3, "an answer is not asked for again");
});
