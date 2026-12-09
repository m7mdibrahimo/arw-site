// No ads for a member with «العضوية المميزة», ever (owner 2026-10-15): the site has none yet; when it does, every ad
// script is loaded only when window.arwShowAds() says so, and every ad spot is hidden for those members from the first paint.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
const __dirname = path.dirname(new URL(import.meta.url).pathname);
const require = createRequire(import.meta.url);
const nunjucks = require('nunjucks');

const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(new URL('../_includes', import.meta.url).pathname));
function run(member: any) {
  const html = env.render('theme-init.njk', { ads: { scripts: [{ src: 'https://ads.example/net.js', attrs: { 'data-zone': '7' } }] } });
  const added: any[] = [];
  const classes = new Set<string>();
  const store: Record<string, string> = member ? { 'arw-member': JSON.stringify({ token: 't', member }) } : {};
  const el = () => ({ attrs: {} as any, setAttribute(k: string, v: string) { this.attrs[k] = v; } });
  const ctx: any = {
    localStorage: { getItem: (k: string) => store[k] ?? null },
    document: { cookie: '', documentElement: { classList: { add: (c: string) => classes.add(c), contains: (c: string) => classes.has(c) } }, createElement: () => el(), head: { appendChild: (x: any) => added.push(x) } },
    Date,
  };
  ctx.window = ctx;
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInNewContext(m[1], ctx);
  return { html, added, classes, show: ctx.window.arwShowAds() };
}

test('a member with the membership gets no ad scripts and no ad spots; everyone else does; it ends with the membership', () => {
  const prem = run({ username: 'a', premium: Date.now() + 86400e3 });
  assert.equal(prem.show, false);
  assert.equal(prem.added.length, 0);
  const free = run({ username: 'b', premium: 0 });
  assert.equal(free.show, true);
  assert.deepEqual(free.added.map((x) => [x.src, x.attrs['data-zone']]), [['https://ads.example/net.js', '7']]);
  assert.equal(run(null).added.length, 1);
  assert.equal(run({ username: 'c', premium: Date.now() - 1000 }).added.length, 1);
  assert.equal(run({ username: 'site', official: true }).added.length, 0);
  // the spots, hidden for them from the first paint: the site's own and the usual networks'
  for (const sel of ['html.arw-is-prem .arw-ad', 'html.arw-is-prem [data-arw-ad]', 'html.arw-is-prem ins.adsbygoogle', 'html.arw-is-prem [id^="div-gpt-ad"]']) assert.ok(prem.html.includes(sel), sel);
  const none = env.render('theme-init.njk', { ads: { scripts: [] } });
  assert.doesNotMatch(none, /arwShowAds\(\)\)\{\[/);
});


test('the ad spots: frames on ads.arab-wrestling.com, never for «العضوية المميزة», never an ad script in the page (owner 2026-12-09)', () => {
  // INCIDENTS #48: an Adsterra ad in the page itself sent phones to a betting site; in a frame on another address it can't
  const ads = require('../_data/ads.js');
  assert.equal(ads.frame, 'https://ads.arab-wrestling.com');
  assert.deepEqual(ads.scripts, [], 'no ad network script runs in the site\'s own pages');
  const spots: any[] = [];
  for (const s of Object.values(ads.slots) as any[]) for (const x of (s.desktop || s.mobile) ? [s.desktop, s.mobile] : [s]) spots.push(x);
  for (const x of spots) { assert.match(x.k, /^[a-f0-9]{32}$/); assert.ok(x.t === 'n' || (x.w > 0 && x.h > 0)); }
  const sx = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  assert.match(sx, /if \(!C \|\| !C\.frame \|\| !window\.arwShowAds \|\| !window\.arwShowAds\(\)\) return;/, 'members with the membership get nothing');
  assert.match(sx, /createElement\('iframe'\)/);
  assert.doesNotMatch(sx, /czernik|adsterra|capitalhospitals|budgetezy|createElement\('script'\)/i, 'the network is only ever inside a frame, or a plain new tab');
  assert.match(sx, /window\.open\(P\.url, '_blank', 'noopener'\)/, 'the pop can\'t reach back into the page');
  const frame = fs.readFileSync(path.join(__dirname, '../ads-frame/public/f.html'), 'utf8');
  assert.match(frame, /\/\^\[a-f0-9\]\{32\}\$\//, 'the frame takes only a key');
  assert.match(fs.readFileSync(path.join(__dirname, '../ads-frame/public/s.html'), 'utf8'), /\/\^\[a-f0-9\]\{32\}\$\//);
  assert.match(fs.readFileSync(path.join(__dirname, '../ads-frame/public/_headers'), 'utf8'), /frame-ancestors https:\/\/arab-wrestling\.com/);
  const layout = fs.readFileSync(path.join(__dirname, '../_includes/post-layout.njk'), 'utf8');
  for (const name of ['top', 'inline', 'native']) assert.ok(layout.includes(`data-arw-ad="${name}"`), name);
  // the pop, the social bar and the waiting page are set, with an address on the network or the frame host only
  assert.match(ads.pop.url, /^https:\/\//); assert.ok(ads.pop.minutes >= 5);
  assert.match(ads.social, /^[a-f0-9]{32}$/);
  assert.equal(ads.go, 'https://ads.arab-wrestling.com/go');
  // the players: a pop on play, and a page's first play waits behind an ad it can always get past
  assert.ok(ads.player.pop >= 1 && ads.player.wait >= 3 && ads.player.wait <= 10);
  assert.match(sx, /if \(!t \|\| !e\.isTrusted\) return;/, 'the play it starts afterwards isn\'t stopped again');
  assert.match(sx, /target\.click\(\)/);
  // the page loads it only for those who see ads, and not on the membership's own pages
  const init = env.render('theme-init.njk', { ads });
  assert.match(init, /window\.arwAdsCfg=\{/);
  assert.match(init, /if\(window\.arwShowAds\(\)&&typeof location!=='undefined'&&!\/\^\\\/\(premium\|account\|studio\)/);
  assert.ok(init.includes("/assets/sx.js?v="));
  assert.doesNotMatch(init, /ads-site|\/ads\.js/, 'a file called «ads» is the first thing a blocker drops');
});

function goPage(hash: string) {
  // the waiting page's own lines, run on a page that has only what they use
  const html = fs.readFileSync(path.join(__dirname, '../ads-frame/public/go.html'), 'utf8');
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  const els: Record<string, any> = {};
  const el = (id: string) => (els[id] ||= { id, textContent: '', innerHTML: '', href: '#', style: {}, classList: { add(c: string) { (this as any).list = [...((this as any).list || []), c]; } }, querySelector: () => el(id + '>bdi'), appendChild() {}, setAttribute() {} });
  const timers: Function[] = [];
  const ctx: any = {
    location: { hash, origin: 'https://ads.arab-wrestling.com' }, URLSearchParams, URL, atob: (x: string) => Buffer.from(x, 'base64').toString('binary'),
    document: { body: el('body'), title: '', visibilityState: 'visible', getElementById: el, querySelector: (q: string) => el(q), querySelectorAll: () => [], createElement: () => el('x' + Math.random()) },
    window: { innerWidth: 1200, addEventListener() {} }, setInterval: (f: Function) => { timers.push(f); return 1; }, clearInterval() {}, Math,
  };
  vm.runInNewContext(code, ctx);
  return { els, ctx, tick: () => timers.forEach((f) => f()) };
}
const enc = (u: string) => Buffer.from(u, 'binary').toString('base64').split('').reverse().join('');

test('the waiting page: the link shows only after the wait, and only a web address ever becomes the button (owner 2026-12-09)', () => {
  const g = goPage('#d=' + encodeURIComponent(enc('https://example-host.com/file/abc')) + '&t=' + encodeURIComponent('عرض رو') + '&b=' + encodeURIComponent('/shows/raw/'));
  assert.equal(g.els.title.textContent, 'عرض رو');
  assert.equal(g.els['#host bdi'].textContent, 'example-host.com');
  assert.equal(g.els.back.href, 'https://arab-wrestling.com/shows/raw/');
  assert.equal((g.els.go?.href ?? '#'), '#', 'no link before the wait');
  for (let i = 0; i < 9; i++) g.tick();
  assert.equal((g.els.go?.href ?? '#'), '#');
  g.tick();
  assert.equal((g.els.go?.href ?? '#'), 'https://example-host.com/file/abc');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', '//evil.com/x', '']) {
    const b = goPage('#d=' + encodeURIComponent(enc(bad)));
    assert.deepEqual(b.els.body.classList.list, ['is-bad'], bad);
    for (let i = 0; i < 12; i++) b.tick();
    assert.equal((b.els.go?.href ?? '#'), '#', bad);
  }
  // «back» only ever leads into the site itself
  const o = goPage('#d=' + encodeURIComponent(enc('https://h.com/f')) + '&b=' + encodeURIComponent('//evil.com'));
  assert.equal(o.els.back?.href ?? '#', '#');
});

test('the ad-blocker lock: never for «العضوية المميزة», crawlers, or the pages that sell the membership (owner 2026-12-09)', () => {
  const ads = require('../_data/ads.js');
  const init = env.render('theme-init.njk', { ads });
  const lockJs = [...init.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((c) => c.includes('arw-blk'))!;
  assert.ok(lockJs, 'the lock is inline in the page, where a blocker can\'t drop it by a file name');
  assert.match(lockJs, /!W\.arwShowAds\|\|!W\.arwShowAds\(\)\)return;/);
  assert.match(lockJs, /premium\|account\|studio\|privacy\|terms/);
  assert.match(lockJs, /bot\|crawl\|spider/);
  assert.match(lockJs, /\/premium\//, 'the lock offers the membership');
  assert.match(lockJs, /setInterval\(function\(\)\{if\(on&&!ok\(\)\)lock\(\);\},1000\)/, 'hidden or removed, it comes back');
  // what it does on a visitor's page: a blocked address locks; an address that only times out never does
  const run = (path: string, ua: string, blocked: boolean, baitHidden: boolean) => new Promise<boolean>((resolve) => {
    let locked = false;
    const docEl = { classList: { add: (c: string) => { if (c === 'arw-blk') locked = true; }, contains: () => locked }, appendChild() {} };
    const mk = () => ({ style: {}, setAttribute() {}, className: '', isConnected: true, offsetHeight: baitHidden ? 0 : 24, offsetParent: baitHidden ? null : {}, parentNode: { removeChild() {} }, querySelector: () => ({}), getBoundingClientRect: () => ({ width: 2000, height: 2000 }) });
    const ctx: any = {
      document: { readyState: 'complete', addEventListener() {}, documentElement: docEl, head: { appendChild() {} }, body: { appendChild() {} }, createElement: mk },
      navigator: { userAgent: ua, onLine: true }, location: { pathname: path },
      fetch: () => (blocked ? Promise.reject(new TypeError('blocked')) : Promise.resolve({})),
      getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
      setTimeout: (f: Function, ms: number) => { setImmediate(f as any); return 1; }, clearTimeout() {}, setInterval: () => 1, Promise, Math, Number,
    };
    ctx.window = ctx; ctx.arwShowAds = () => true; ctx.arwAdsCfg = { frame: ads.frame, social: ads.social };
    vm.runInNewContext(lockJs, ctx);
    setTimeout(() => resolve(locked), 50);
  });
  const chrome = 'Mozilla/5.0 (Windows NT 10.0) Chrome/131 Safari/537.36';
  return Promise.all([
    run('/news/x/', chrome, true, false), run('/news/x/', chrome, false, true), run('/news/x/', chrome, false, false),
    run('/premium/', chrome, true, true), run('/news/x/', 'Mozilla/5.0 (compatible; Googlebot/2.1)', true, true),
  ]).then(([netBlocked, baitHidden, clean, premiumPage, googlebot]) => {
    assert.equal(netBlocked, true, 'the ad addresses blocked: locked');
    assert.equal(baitHidden, true, 'the bait hidden: locked');
    assert.equal(clean, false, 'no blocker: nothing');
    assert.equal(premiumPage, false, 'the membership page stays open');
    assert.equal(googlebot, false, 'search engines read the page');
  });
});
