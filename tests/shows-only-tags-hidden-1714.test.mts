// INCIDENTS #1714: tag pages that hold shows only repeat the library — hidden from Google (owner 2026-12-16: «أيوه أخفيها»),
// open on the site and in the other engines as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const nunjucks = createRequire(import.meta.url)('nunjucks');
const env = new nunjucks.Environment(null, { autoescape: false });
const tpl = fs.readFileSync('pages/tag.njk', 'utf8');
const head = (ctx: object) => env.renderString(tpl.match(/\{% if not newsInGoogle[\s\S]*?\{% endif %\}/)![0], ctx);
const HIDDEN = /<meta name="googlebot" content="noindex, follow">/;

test('#1714: a shows-only tag says noindex to Google only, whatever the news switch says', () => {
  for (const newsInGoogle of [true, false]) {
    assert.match(head({ newsInGoogle, tagObj: { showsOnly: true, newsOnly: false } }), HIDDEN);
    assert.doesNotMatch(head({ newsInGoogle, tagObj: { showsOnly: false, newsOnly: false } }), HIDDEN, 'stories and shows together stay');
  }
  assert.doesNotMatch(head({ newsInGoogle: true, tagObj: { showsOnly: false, newsOnly: true } }), HIDDEN, 'the news switch still works');
  assert.match(tpl, /<meta name="robots" content="index, follow/, 'the other engines keep them');
});

test('#1714: no tag page is offered in the sitemap', () => {
  assert.doesNotMatch(fs.readFileSync('pages/sitemap.njk', 'utf8'), /\/tag\/|tagPaginated|tagList/);
});
