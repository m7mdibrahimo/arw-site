// INCIDENTS #1688: the news out of Google for now (owner 2026-12-16: «أيوه أخفيها»), on the site and in the other engines
// as before. One switch: _data/newsInGoogle.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const nunjucks = createRequire(import.meta.url)('nunjucks');
const env = new nunjucks.Environment(null, { autoescape: false });
// the template's own condition and the line it guards, rendered for one context
const head = (file: string, ctx: object) => env.renderString(fs.readFileSync(file, 'utf8').match(/\{% if not newsInGoogle[\s\S]*?\{% endif %\}/)![0], ctx);
const HIDDEN = /<meta name="googlebot" content="noindex, follow">/;

test('#1688: stories say noindex to Google only; shows, /news-like addresses and other engines are untouched', () => {
  const f = '_includes/post-layout.njk';
  assert.match(head(f, { newsInGoogle: false, page: { url: '/news/x/' } }), HIDDEN);
  for (const url of ['/shows/x/', '/nostalgia/x/']) assert.doesNotMatch(head(f, { newsInGoogle: false, page: { url } }), HIDDEN);
  assert.doesNotMatch(head(f, { newsInGoogle: true, page: { url: '/news/x/' } }), HIDDEN, 'the switch brings them back');
  assert.match(fs.readFileSync(f, 'utf8'), /<meta name="robots" content="index, follow/);
  assert.doesNotMatch(fs.readFileSync('pages/news.njk', 'utf8'), /googlebot/, 'the news page itself stays in Google');
});

test('#1688: a tag of stories only goes with them, a tag with a show stays', () => {
  const f = 'pages/tag.njk';
  assert.match(head(f, { newsInGoogle: false, tagObj: { newsOnly: true } }), HIDDEN);
  assert.doesNotMatch(head(f, { newsInGoogle: false, tagObj: { newsOnly: false } }), HIDDEN);
  assert.match(fs.readFileSync('eleventy.config.js', 'utf8'), /newsOnly: tagItems\.every/);
});

test('#1688: no news sitemap offered, and the daily report never calls a hidden story a problem', () => {
  assert.doesNotMatch(fs.readFileSync('robots.txt', 'utf8'), /news-sitemap/);
  assert.match(fs.readFileSync('scripts/search-console-report.ts', 'utf8'), /newsInGoogle\.js"\)\) === false\) return \[\];/);
});
