import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('the home page links to the main programs above the show cards, never in the footer (owner 2026-12-16)', () => {
  const s = fs.readFileSync('index.njk', 'utf8');
  const row = s.indexOf('<nav class="home-progs"'), section = s.indexOf('id="full-shows"'), cards = s.indexOf('<div class="grid-12">', section);
  assert.ok(section > 0 && row > section && row < cards);
  assert.equal(s.split('<nav class="home-progs"').length, 2);
  for (const slug of ['wwe-raw', 'wwe-smackdown', 'wwe-nxt', 'aew-dynamite', 'aew-collision', 'tna-impact', 'roh-on-honorclub', 'ufc']) assert.ok(s.slice(row, cards).includes(`"${slug}"`), slug);
  assert.doesNotMatch(s.slice(s.indexOf('<footer')), /home-progs|\/library\/wwe-/);
});
