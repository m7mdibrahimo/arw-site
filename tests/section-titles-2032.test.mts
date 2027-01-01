// INCIDENTS #2032: /library/aew-special-events/ read «عروض ايه اي مترجمة» — its two headlines spelled «دبليو» differently
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { sectionTitle } = createRequire(import.meta.url)('../lib/section-titles.cjs');

test('a section of special events is named after its federation, never cut short (#2032)', () => {
  assert.equal(sectionTitle('aew-special-events', 'AEW Special Events'), 'عروض ايه اي دبليو الخاصة');
  assert.equal(sectionTitle('tna-special-events', 'TNA Special Events'), 'عروض تي ان ايه الخاصة');
  assert.notEqual(sectionTitle('mlp-mayhem', 'MLP Mayhem'), sectionTitle('mlp-special', 'MLP Special'));
  for (const [slug, name] of [['aew-dynamite', 'AEW Dynamite'], ['wwe-raw', 'WWE RAW'], ['roh-specials', 'ROH Specials'], ['x', '']]) assert.equal(sectionTitle(slug, name), '');
});

test('the heading, the latest row and the sibling links use the section name (#2032)', () => {
  const cfg = fs.readFileSync(new URL('../eleventy.config.js', import.meta.url), 'utf8');
  assert.match(cfg, /const arLibTitle = sectionTitle \? sectionTitle \+ libWord/);
  assert.match(cfg, /arName: p\.sectionTitle \|\| p\.arName, href: "\/library\/"/);
  const tpl = fs.readFileSync(new URL('../pages/library-program.njk', import.meta.url), 'utf8');
  assert.match(tpl, /\{% if lp\.prog\.sectionTitle and lp\.pageNumber == 1 %\}أحدث \{\{ lp\.prog\.arLibTitle \}\}/);
});

test('the panel saves one spelling of «دبليو» in a show name (#2032)', async () => {
  const { cleanNameFields } = await import('../worker/src/studio');
  const out = cleanNameFields('---\nheadline: عرض ايه اي دابيلو هاف تايم هافوك 31.12.2026 مترجم\n---\nدابيلو in the body stays\n');
  assert.equal(out, '---\nheadline: عرض ايه اي دبليو هاف تايم هافوك 31.12.2026 مترجم\n---\nدابيلو in the body stays\n');
});
