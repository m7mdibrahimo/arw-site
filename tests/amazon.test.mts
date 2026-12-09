// Amazon Egypt (owner 2026-12-09: «امازون مصر», «كل الأشكال»): the four places, the site's tag, Amazon's own line,
// never for «العضوية المميزة», Egypt only, and the store page off the search index.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const require = createRequire(import.meta.url);
const nunjucks = require('nunjucks');
const amazon = require('../_data/amazon.js');
const js = fs.readFileSync(path.join(__dirname, '../assets/amazon.js'), 'utf8');

test('Amazon Egypt: the site\'s tag on every link, searches only, Amazon\'s line under each place', () => {
  assert.equal(amazon.tag, 'arabwrestling-21');
  for (const s of amazon.shelves) for (const i of s.items) {
    assert.match(i.url, /^https:\/\/www\.amazon\.eg\/s\?k=[^&]+&language=ar_AE&tag=arabwrestling-21$/, i.url);
    assert.ok(amazon.icons[s.icon], s.icon);
  }
  // the script's own row: searches the store page has too
  const qs = new Set(amazon.shelves.flatMap((s: any) => s.items.map((i: any) => i.q)));
  const row = js.slice(js.indexOf('var ROW = ['), js.indexOf('];', js.indexOf('var ROW = [')));
  for (const m of row.matchAll(/\['[^']+', '([^']+)', '[a-z]+'\]/g)) assert.ok(qs.has(m[1]), m[1]);
  assert.ok(js.includes("var NOTE = '" + amazon.note + "'"));
  assert.equal((js.match(/arw-amz-note/g) || []).length >= 4, true, 'the line under each place');
  assert.match(js, /a\.rel = 'sponsored nofollow noopener'/);
  assert.match(js, /TAG = 'arabwrestling-21'/);
  // Egypt only: the worker's answer in pounds
  assert.match(js, /var eg = d\.currency === 'EGP'/);
});

test('Amazon Egypt: never for «العضوية المميزة», never on the membership, account, studio or store pages', () => {
  const page = new Proxy({}, { get() { throw new Error('touched the page'); } });
  vm.runInNewContext(js, { window: { arwShowAds: () => false }, document: page });
  vm.runInNewContext(js, { window: {}, document: page });
  const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(new URL('../_includes', import.meta.url).pathname));
  const init = env.render('theme-init.njk', { ads: require('../_data/ads.js') });
  assert.ok(init.includes("if(window.arwShowAds()&&typeof location!=='undefined'&&!/^\\/(premium|account|studio|store)(\\/|$)/.test(location.pathname)){var z=document.createElement('script');z.async=true;z.src='/assets/amazon.js?v="));
  assert.match(js, /html\.arw-is-prem \.arw-amz\{display:none!important\}/);
});

test('Amazon Egypt: a story\'s line names its wrestler when the site knows them, wrestling in general when not', () => {
  const stars = JSON.parse(js.match(/var STARS = (\[.*?\]\]);/)![1]);
  const find = (t: string) => { for (const s of stars) if (s[0].indexOf(t) >= 0) return s[1]; return null; };
  assert.equal(find('كودي رودز'), 'Cody Rhodes');
  assert.equal(find('سي ام بانك'), 'CM Punk');
  assert.equal(find('عرض رو'), null);
});

test('the store page: off the search index and the sitemap, Amazon\'s line on it', () => {
  const page = fs.readFileSync(path.join(__dirname, '../pages/store.njk'), 'utf8');
  assert.match(page, /permalink: "\/store\/index\.html"/);
  assert.match(page, /eleventyExcludeFromCollections: true/);
  assert.match(page, /<meta name="robots" content="noindex, follow">/);
  assert.match(page, /<link rel="canonical" href="https:\/\/arab-wrestling\.com\/store\/">/);
  assert.match(page, /rel="sponsored nofollow noopener"/);
  assert.match(page, /\{\{ amazon\.note \}\}/);
  assert.ok(!fs.readFileSync(path.join(__dirname, '../pages/sitemap.njk'), 'utf8').includes('/store/'));
});
