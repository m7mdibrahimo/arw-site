// INCIDENTS 2026-12-14: Raw came live from Perth at 6 AM ET, and the same day «WWE Raw John Cena Classic» at Raw's 8 PM ET.
// The Classic's post had a mistyped short date (12/14/16) and was dropped; and two posts of one program's day would have
// been one show. The owner: «المبارتين دول ليه مش معمولين … وده لسه ما انعرض ومش منضاف».
import test from 'node:test';
import assert from 'node:assert/strict';
import { identify, postKeys, specialOf, titleDate } from '../worker/src/live.ts';

const perth = 'Watch WWE Raw Live Adfree 12/14/26 December 14th 2026 Online Full Show Free';
const cena = 'Watch WWE Raw John Cena Classic 2026 Live Adfree 12/14/16 December 14th 2026 Online Full Show Free';

test('the written-out date wins over a mistyped short one', () => {
  assert.equal(titleDate(cena), '2026-12-14');
  // 1max's list gives the title alone, without the date written out
  assert.equal(titleDate('WWE Raw John Cena Classic 2026 Live Adfree 12/14/16'), '2026-12-14');
  assert.deepEqual(postKeys([{ title: 'WWE Raw Live Adfree 12/14/26' }, { title: 'WWE Raw John Cena Classic 2026 Live Adfree 12/14/16' }]), ['raw-2026-12-14', 'raw-john-cena-classic-2026-12-14']);
  assert.equal(titleDate('WWE Wrestlepalooza 2026 PPV Live 12/12/26'), '2026-12-12');
  assert.equal(titleDate('WWE Raw Live 12/14/26'), '2026-12-14');
  assert.equal(titleDate('November 27th 2026 – NJPW World Tag League 2026'), '2026-11-27');
});

test('a second show of a program\'s day gets its own key, the regular one keeps the program\'s', () => {
  assert.deepEqual(postKeys([{ title: perth }, { title: cena }]), ['raw-2026-12-14', 'raw-john-cena-classic-2026-12-14']);
  const sp = specialOf(identify(cena)!);
  assert.equal(sp.program.key, 'raw-john-cena-classic');
  assert.equal(sp.program.ar, '', 'named by its own English words until the owner names it');
  // once split, it stays so even when the regular post is gone from the list
  assert.deepEqual(postKeys([{ title: cena, was: 'raw-john-cena-classic-2026-12-14' }]), ['raw-john-cena-classic-2026-12-14']);
});

test('a themed episode alone, and the source\'s own words, are still the program', () => {
  assert.deepEqual(postKeys([{ title: 'AEW Dynamite Winter Is Coming Live 12/09/26 December 9th 2026' }]), ['dynamite-2026-12-09']);
  assert.deepEqual(postKeys([{ title: '6AM EarlyAir WWE Smackdown Live Australia Adfree 12/11/26' }, { title: 'WWE Smackdown Live 12/11/26' }]), ['smackdown-2026-12-11', 'smackdown-2026-12-11']);
  assert.deepEqual(postKeys([{ title: 'WWE Monday Night Raw Live 12/14/26' }, { title: 'WWE Raw Netflix Live 12/14/26' }]), ['raw-2026-12-14', 'raw-2026-12-14']);
});
