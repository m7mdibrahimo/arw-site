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
function run(member: any, search = '', view?: string) {
  const html = env.render('theme-init.njk', { ads: { scripts: [{ src: 'https://ads.example/net.js', attrs: { 'data-zone': '7' } }] } });
  const added: any[] = [];
  const classes = new Set<string>();
  const store: Record<string, string> = member ? { 'arw-member': JSON.stringify({ token: 't', member }) } : {};
  if (view) store['arw-ads-view'] = view;
  const el = () => ({ attrs: {} as any, setAttribute(k: string, v: string) { this.attrs[k] = v; } });
  const ctx: any = {
    localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } },
    URL, location: { search, host: 'arab-wrestling.com' }, // the visit's second page: a landing page gets none of these (INCIDENTS #1686)
    document: { referrer: 'https://arab-wrestling.com/', cookie: '', documentElement: { classList: { add: (c: string) => classes.add(c), contains: (c: string) => classes.has(c) } }, createElement: () => el(), head: { appendChild: (x: any) => { if (!String(x.src || '').startsWith('/assets/')) added.push(x); } } }, // the network scripts only (the site's own files — the snow, the frames' loader — are counted elsewhere)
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
  // «?ads=on»: the site's own account sees that one page as a visitor does; the next page is its own again
  assert.equal(run({ username: 'site', official: true }, '?ads=on').show, true);
  assert.equal(run({ username: 'site', official: true }, '', String(Date.now() + 864e5)).show, false, 'an old 24-hour switch counts for nothing');
  // a member with «العضوية المميزة» never: not from a shared link with ?ads=on, not from a stored switch
  assert.equal(run({ username: 'p', premium: Date.now() + 86400e3 }, '?ads=on').show, false);

  // and if it begins mid-visit, the pop and the box before the show stop at once
  const sxjs = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  assert.ok(sxjs.includes("if (!window.arwShowAds()) return false; // the membership began"));
  assert.ok(sxjs.includes("if (gate || Q.preroll === false || !fromSite() || !window.arwShowAds()) return;"));
  // the spots, hidden for them from the first paint: the site's own and the usual networks'
  for (const sel of ['html.arw-is-prem .arw-ad', 'html.arw-is-prem [data-arw-ad]', 'html.arw-is-prem ins.adsbygoogle', 'html.arw-is-prem [id^="div-gpt-ad"]']) assert.ok(prem.html.includes(sel), sel);
  const none = env.render('theme-init.njk', { ads: { scripts: [] } });
  assert.doesNotMatch(none, /arwShowAds\(\)\)\{\[/);
});


test('the ad spots: frames on ads.arab-wrestling.com, never for «العضوية المميزة», never an ad script in the page (owner 2026-12-09)', () => {
  // INCIDENTS #48: an Adsterra ad in the page itself sent phones to a betting site; in a frame on another address it can't
  const ads = require('../_data/ads.js');
  assert.equal(ads.frame, 'https://ads.arab-wrestling.com');
  // the exceptions the owner chose: Monetag's in-page push and vignette (2026-12-10), nothing else (Ezoic's scripts went
  // out on 2026-12-12 when Ezoic refused the site: «أيوه شيلها»)
  for (const s of ads.scripts) assert.match(s.src, /^https:\/\/(nap5k\.com|n6wxm\.com)\//, s.src);
  assert.equal(ads.ezoic, false);
  const spots: any[] = [];
  for (const s of Object.values(ads.slots) as any[]) for (const x of (s.desktop || s.mobile) ? [s.desktop, s.mobile] : [s]) spots.push(x);
  for (const x of spots) { assert.match(x.k, /^[a-f0-9]{32}$/); assert.ok(x.t === 'n' || (x.w > 0 && x.h > 0)); }
  const sx = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  assert.match(sx, /if \(!C \|\| !C\.frame \|\| !window\.arwShowAds \|\| !window\.arwShowAds\(\)\) return;/, 'members with the membership get nothing');
  assert.match(sx, /createElement\('iframe'\)/);
  assert.doesNotMatch(sx, /czernik|adsterra|capitalhospitals|budgetezy|createElement\('script'\)/i, 'the network is only ever inside a frame, or a plain new tab');
  assert.match(sx, /window\.open\(url, '_blank', 'noopener'\)/, 'the pop can\'t reach back into the page');
  const frame = fs.readFileSync(path.join(__dirname, '../ads-frame/public/f.html'), 'utf8');
  assert.match(frame, /\/\^\[a-f0-9\]\{32\}\$\//, 'the frame takes only a key');
  assert.match(fs.readFileSync(path.join(__dirname, '../ads-frame/public/s.html'), 'utf8'), /\/\^\[a-f0-9\]\{32\}\$\//);
  assert.match(fs.readFileSync(path.join(__dirname, '../ads-frame/public/_headers'), 'utf8'), /frame-ancestors https:\/\/arab-wrestling\.com/);
  const layout = fs.readFileSync(path.join(__dirname, '../_includes/post-layout.njk'), 'utf8');
  for (const name of ['top', 'inline', 'native']) assert.ok(layout.includes(`data-arw-ad="${name}"`), name);
  // the pop, the social bar and the waiting page are set, with an address on the network or the frame host only
  // the 468×60, 160×300 and 160×600 units (owner 2026-12-09: «فعلهم»): a strip between sections, the top spot on a
  // tablet, and the side banners on a wide screen — frames on the ads host like every other ad
  assert.equal(ads.slots.strip.desktop.w, 468); assert.equal(ads.slots.top.tablet.w, 468);
  assert.deepEqual([ads.rails.tall.h, ads.rails.short.h], [600, 300]);
  for (const u of [ads.rails.tall, ads.rails.short, ads.slots.strip.desktop]) assert.match(u.k, /^[a-f0-9]{32}$/);
  assert.match(ads.pop.url, /^https:\/\//); for (const u of ads.pop.urls) assert.match(u, /^https:\/\//); assert.ok(ads.pop.urls.length >= 1); assert.ok(ads.pop.every >= 1 && ads.pop.every <= 5 && ads.pop.seconds <= 60);
  assert.match(ads.social, /^[a-f0-9]{32}$/);
  assert.equal(ads.go, '/go/');
  // the players: a pop on play, and every play or server waits behind an ad it can always get past (owner 2026-12-09)
  assert.ok(ads.player.wait >= 3 && ads.player.wait <= 10);
  assert.match(sx, /if \(!t \|\| !e\.isTrusted\) return;/, 'the play it starts afterwards isn\'t stopped again');
  assert.match(sx, /target\.click\(\)/);
  assert.match(sx, /if \(gate \|\| Q\.preroll === false \|\| !fromSite\(\) \|\| !window\.arwShowAds\(\)\) return;/, 'every server, one box at a time');
  assert.ok(!/shown = true/.test(sx), 'not only the first play');
  // the page loads it only for those who see ads, and not on the membership's own pages
  const init = env.render('theme-init.njk', { ads });
  assert.match(init, /window\.arwAdsCfg=\{/);
  assert.match(init, /if\(window\.arwShowAds\(\)&&typeof location!=='undefined'&&!\/\^\\\/\(premium\|account\|studio\)/);
  assert.ok(init.includes("/assets/sx.js?v="));
  assert.doesNotMatch(init, /ads-site|\/ads\.js/, 'a file called «ads» is the first thing a blocker drops');
});

function goPage(hash: string) {
  // the waiting page's own lines, run on a page that has only what they use
  const html = fs.readFileSync(path.join(__dirname, '../pages/go.njk'), 'utf8');
  const code = html.match(/<script id="arw-go-js">([\s\S]*?)<\/script>/)![1];
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  const els: Record<string, any> = {};
  const el = (id: string) => (els[id] ||= { id, textContent: '', innerHTML: '', href: '#', style: {}, on: {} as Record<string, Function>, classList: { add(c: string) { (this as any).list = [...((this as any).list || []), c]; }, remove(c: string) { (this as any).list = ((this as any).list || []).filter((x: string) => x !== c); } }, querySelector: () => el(id + '>bdi'), appendChild() {}, setAttribute() {}, addEventListener(t: string, f: Function) { (this as any).on[t] = f; }, getAttribute() { return (this as any).href; } });
  const timers: Function[] = [];
  const ctx: any = {
    location: { hash, origin: 'https://arab-wrestling.com' }, URLSearchParams, URL, atob: (x: string) => Buffer.from(x, 'base64').toString('binary'),
    document: { body: el('body'), title: '', visibilityState: 'visible', getElementById: el, querySelector: (q: string) => el(q), querySelectorAll: () => [], createElement: () => el('x' + Math.random()) },
    window: { innerWidth: 1200, addEventListener() {} }, setInterval: (f: Function) => timers.push(f) - 1, clearInterval: (i: number) => { timers[i] = () => {}; }, Math,
  };
  vm.runInNewContext(code, ctx);
  return { els, ctx, tick: () => timers.forEach((f) => f()) };
}
const enc = (u: string) => Buffer.from(u, 'binary').toString('base64').split('').reverse().join('');

test('the pop: the first click of a visit, then every third click and every server, never two within 30 seconds (owner 2026-12-09)', () => {
  const sx = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  const src = sx.slice(sx.indexOf('  var mem = null;'), sx.indexOf('  var PLAYER ='));
  const store: Record<string, string> = {}, sess: Record<string, string> = {};
  let now = Date.parse('2026-12-10T18:00:00');
  const opened: number[] = [];
  const mk = (S: Record<string, string>) => ({ getItem: (k: string) => S[k] ?? null, setItem: (k: string, v: string) => { S[k] = v; } });
  const load = () => new Function('C', 'window', 'localStorage', 'sessionStorage', 'Date', 'var fromSite = function () { return true; };' + src + 'return popNow;')(
    { pop: { url: 'https://ad.example/x', every: 3, seconds: 30 } }, { open: () => opened.push(now), arwShowAds: () => true }, mk(store), mk(sess), Object.assign(function () { return new Date(now); }, { now: () => now }));
  let popNow = load();
  const click = (server = false) => { now += 15e3; return popNow(server); };
  assert.equal(click(), true, 'the very first click');
  assert.deepEqual([click(), click(), click()], [false, false, true], 'then every third');
  assert.equal(click(true), false, 'a server right after one waits out the 30 seconds');
  now += 30e3; assert.equal(click(true), true, 'a server after that: always');
  assert.deepEqual([click(), click(), click()], [false, false, true]);
  // the next page of the same visit keeps counting
  popNow = load();
  assert.deepEqual([click(), click(), click()], [false, false, true], 'the count runs across pages');
  // a new visit (a new tab, sessionStorage empty): its first click opens one again
  for (const k of Object.keys(sess)) delete sess[k];
  popNow = load(); now += 60e3;
  assert.equal(click(), true, 'a new visit starts with one');
  assert.equal(opened.length, 6);
  // two networks take turns, one pop each
  { const urls: string[] = []; const S2: Record<string, string> = {}, T2: Record<string, string> = {}; let t2 = Date.parse('2026-12-12T18:00:00');
    const pn = new Function('C', 'window', 'localStorage', 'sessionStorage', 'Date', 'var fromSite = function () { return true; };' + src + 'return popNow;')(
      { pop: { urls: ['https://a.example/1', 'https://b.example/2'], every: 1, seconds: 5 } }, { open: (u: string) => urls.push(u), arwShowAds: () => true }, mk(S2), mk(T2), Object.assign(function () { return new Date(t2); }, { now: () => t2 }));
    for (let i = 0; i < 4; i++) { t2 += 6000; pn(false); }
    assert.deepEqual(urls, ['https://a.example/1', 'https://b.example/2', 'https://a.example/1', 'https://b.example/2']); }
  assert.ok(sx.includes('.arw-pr,'), 'never from the box before the show (its own button opens one)'); // close buttons do since 2026-12-10 (owner)
});

test('on a phone: banners fit the room, the native ad two by two, the corner box above the menu (owner 2026-12-09)', () => {
  const sx = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  assert.match(sx, /return !u\.w \|\| u\.w <= room;/);
  assert.match(sx, /sb\.style\.bottom = b \+ 'px';/);
  const f = fs.readFileSync(path.join(__dirname, '../ads-frame/public/f.html'), 'utf8');
  assert.match(f, /@media \(max-width:600px\)\{\[class\$="__stand"\]\{display:grid!important;grid-template-columns:1fr 1fr/);
  // every slot that has sizes has one a 360px phone can hold
  const ads = require('../_data/ads.js');
  for (const [name, s] of Object.entries<any>(ads.slots)) if (s.desktop || s.mobile) assert.ok([s.desktop, s.tablet, s.mobile].some((u: any) => u && u.w <= 336), name);
});

test('the winter snow: on every page in its season, light, never taking a tap (owner 2026-12-09)', () => {
  const snow = fs.readFileSync(path.join(__dirname, '../assets/snow.js'), 'utf8');
  assert.match(snow, /pointer-events:none/);
  assert.match(snow, /prefers-reduced-motion: reduce/);
  assert.match(snow, /if \(!\(m === 11 \|\| \(m === 0 && d <= 20\)\)\) return;/);
  assert.match(snow, /Math\.min\(42,/, 'a few dozen flakes at most');
  const init = env.render('theme-init.njk', { ads: require('../_data/ads.js') });
  assert.ok(init.includes("s.src='/assets/snow.js?v="));
});

test('the waiting page: the link shows only after the wait, and only a web address ever becomes the button (owner 2026-12-09)', () => {
  const g = goPage('#d=' + encodeURIComponent(enc('https://example-host.com/file/abc')) + '&t=' + encodeURIComponent('عرض رو') + '&b=' + encodeURIComponent('/shows/raw/'));
  assert.equal(g.els.goTitle.textContent, 'عرض رو');
  assert.equal(g.els['#goHost bdi'].textContent, 'example-host.com');
  assert.equal((g.els.goBtn?.href ?? '#'), '#', 'no link before the wait');
  for (let i = 0; i < 10; i++) g.tick();
  assert.equal((g.els.goBtn?.href ?? '#'), '#', 'after the first wait: step one, not the link yet');
  assert.deepEqual(g.els.goCard.classList.list, ['go-prep-on']);
  // step one opens one ad and starts the second, shorter wait (owner 2026-12-12: «زود الاعلانات المنبثقة … في التحميل»)
  let ads = 0; g.ctx.window.arwShowAds = () => true; g.ctx.window.arwPop = () => { ads++; return true; };
  g.els.goPrep.on.click(); g.els.goPrep.on.click();
  assert.equal(ads, 1, 'one ad for step one, a second press opens nothing');
  assert.equal(g.els.goStep.textContent, 'الخطوة ٢ من ٣');
  for (let i = 0; i < 5; i++) g.tick();
  // step two (owner 2026-12-13: «زود كمان منبثق في التحميل بدل ما هي 2 خليها 3»)
  assert.equal((g.els.goBtn?.href ?? '#'), '#', 'not the link yet: a second step');
  assert.equal(g.els.goPrepTx.textContent, 'أكّد طلب الرابط');
  assert.ok(g.els.goCard.classList.list.includes('go-prep-on'));
  g.els.goPrep.on.click(); g.els.goPrep.on.click();
  assert.equal(ads, 2);
  assert.equal(g.els.goStep.textContent, 'الخطوة ٣ من ٣');
  for (let i = 0; i < 4; i++) g.tick();
  assert.equal((g.els.goBtn?.href ?? '#'), '#');
  g.tick();
  assert.equal((g.els.goBtn?.href ?? '#'), 'https://example-host.com/file/abc');
  assert.deepEqual([...new Set(g.els.goCard.classList.list)], ['go-s2', 'go-ready']);
  g.els.goBtn.on.click();
  assert.equal(ads, 3, 'the link\'s own press opens one more');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', '//evil.com/x', '']) {
    const b = goPage('#d=' + encodeURIComponent(enc(bad)));
    assert.deepEqual(b.els.goRoot.classList.list, ['go-is-bad'], bad);
    for (let i = 0; i < 12; i++) b.tick();
    assert.equal((b.els.goBtn?.href ?? '#'), '#', bad);
  }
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
  // it says which it found: a blocker in the browser (often built in, a shield by the address bar), or the phone or network
  assert.match(lockJs, /if\(a\[0\]\)return 'b';/);
  assert.match(lockJs, /R==='n'\?'<p>جهازك أو شبكتك يمنع/);
  assert.ok(lockJs.includes('أيقونة الدرع'));
  assert.match(lockJs, /setInterval\(function\(\)\{if\(on&&!W\.arwShowAds\(\)\)\{free\(\);return;\}if\(on&&!ok\(\)\)lock\(\);\},1000\)/, 'hidden or removed, it comes back — unless the membership began meanwhile');
  // what it does on a visitor's page: a blocked address locks; an address that only times out never does
  const run = (path: string, ua: string, blocked: boolean | 'network-only', baitHidden: boolean, open: Function = Function.prototype.bind.call(Math.max, null), referrer = 'https://arab-wrestling.com/news/') => new Promise<boolean>((resolve) => {
    let locked = false;
    const docEl = { classList: { add: (c: string) => { if (c === 'arw-blk') locked = true; }, contains: () => locked }, appendChild() {} };
    const mk = () => ({ style: {}, setAttribute() {}, className: '', isConnected: true, offsetHeight: baitHidden ? 0 : 24, offsetParent: baitHidden ? null : {}, parentNode: { removeChild() {} }, querySelector: () => ({}), getBoundingClientRect: () => ({ width: 2000, height: 2000 }) });
    const ctx: any = {
      document: { referrer, readyState: 'complete', addEventListener() {}, documentElement: docEl, head: { appendChild() {} }, body: { appendChild() {} }, createElement: mk },
      navigator: { userAgent: ua, onLine: true }, location: { pathname: path, host: 'arab-wrestling.com' }, URL,
      fetch: (u: string) => (blocked === true || (blocked === 'network-only' && !u.startsWith(ads.frame)) ? Promise.reject(new TypeError('blocked')) : Promise.resolve({})),
      getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
      setTimeout: (f: Function, ms: number) => { setImmediate(f as any); return 1; }, clearTimeout() {}, setInterval: () => 1, Promise, Math, Number,
    };
    ctx.window = ctx; ctx.open = open; ctx.arwShowAds = () => true; ctx.arwAdsCfg = { frame: ads.frame, social: ads.social };
    vm.runInNewContext(lockJs, ctx);
    setTimeout(() => resolve(locked), 400); // room for the retry under a busy test run
  });
  const chrome = 'Mozilla/5.0 (Windows NT 10.0) Chrome/131 Safari/537.36';
  return Promise.all([
    run('/news/x/', chrome, true, false), run('/news/x/', chrome, false, true), run('/news/x/', chrome, false, false),
    run('/premium/', chrome, true, true), run('/news/x/', 'Mozilla/5.0 (compatible; Googlebot/2.1)', true, true),
    run('/news/x/', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', 'network-only', false),
    // a pop-up blocker extension (Poper Blocker: «newWindowOpenFn» in place of window.open), and an app's own browser
    run('/news/x/', chrome, false, false, function newWindowOpenFn() { return null; }),
    run('/news/x/', 'Mozilla/5.0 (Linux; Android 14; wv) Chrome/131 Mobile Safari/537.36 [FBAN/EMA;FBAV/450.0]', false, false, function wrapped() { return null; }),
    // the page a visitor lands on from Google, another site, or typed in: never locked; from the next page of the visit on, it is
    run('/shows/x/', chrome, true, true, undefined, 'https://www.google.com/'), run('/shows/x/', chrome, true, true, undefined, ''),
    // the waiting page before a download opens without a referrer, and is no landing page (#1692)
    run('/go/', chrome, true, true, undefined, ''), run('/go/', chrome, false, false, undefined, ''),
  ]).then(([netBlocked, baitHidden, clean, premiumPage, googlebot, phoneFilter, popBlocker, inApp, fromGoogle, typedIn, goBlocked, goClean]) => {
    assert.equal(goBlocked, true, 'the waiting page before a download keeps the lock');
    assert.equal(goClean, false);
    assert.equal(fromGoogle, false, 'landed from Google: the page opens (INCIDENTS 2026-12-14)');
    assert.equal(typedIn, false, 'no referrer: the page opens');
    assert.equal(popBlocker, true, 'a pop-up blocker extension: locked');
    assert.equal(inApp, false, 'an app\'s own browser that wraps window.open: nothing');
    assert.equal(netBlocked, true, 'the ad addresses blocked: locked');
    assert.equal(baitHidden, true, 'the bait hidden: locked');
    assert.equal(clean, false, 'no blocker: nothing');
    assert.equal(premiumPage, false, 'the membership page stays open');
    assert.equal(googlebot, false, 'search engines read the page');
    assert.equal(phoneFilter, false, 'only the network\'s address out of reach (a carrier, a private DNS) and no blocker: nothing');
  });
});

test('the invitations to the membership: only for those who see ads, the price from the worker, never pushy (owner 2026-12-09)', async () => {
  const js = fs.readFileSync(path.join(__dirname, '../assets/invite.js'), 'utf8');
  // a member who has it: the file stops before it touches the page
  const page = new Proxy({}, { get() { throw new Error('touched the page'); } });
  vm.runInNewContext(js, { window: { arwShowAds: () => false }, document: page });
  vm.runInNewContext(js, { window: {}, document: page });
  // the lowest price a month, in the visitor's own currency
  const src = js.slice(js.indexOf('  function priceText('), js.indexOf('  function withPrice('));
  const priceText = new Function(src + 'return priceText;')();
  assert.equal(priceText({ unit: 'جنيه', offers: { m12: { price: 700 } } }), 'ابتداءً من 58 جنيه في الشهر');
  assert.equal(priceText({ unit: 'دولار', offers: { m12: { price: 28 } } }), 'ابتداءً من 2.33 دولار في الشهر');
  assert.equal(priceText({}), '');
  // the bar closes for two days, the welcome box once a week from the third page and never over another box or the lock
  assert.match(js, /Number\(get\('arw-inv-bar'\)\) > Date\.now\(\) - 2 \* DAY/);
  assert.match(js, /if \(n < 3 \|\| Number\(get\('arw-inv-box'\)\) > Date\.now\(\) - 7 \* DAY\) return;/);
  assert.match(js, /classList\.contains\('arw-blk'\)/);
  assert.match(js, /ليس الآن/);
  // loaded on the same terms as the ads, and «أزل الإعلانات» over each ad
  const ads = require('../_data/ads.js');
  const init = env.render('theme-init.njk', { ads });
  assert.match(init, /if\(window\.arwShowAds\(\)&&typeof location!=='undefined'&&!\/\^\\\/\(premium\|account\|studio\)\(\\\/\|\$\)\/\.test\(location\.pathname\)\)\{var y=document\.createElement\('script'\);y\.async=true;y\.src='\/assets\/invite\.js\?v=/);
  const sx = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  assert.ok(sx.includes('إعلان · <a href="/premium/">أزل الإعلانات</a>'));
});

test('Google first: no pop from a close button, a 3 s gap, no ad box over the page, frame clicks only in players (owner 2026-12-12)', async () => {
  const sx = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  const src = sx.slice(sx.indexOf('  function closeLike('), sx.indexOf('  function popNow('));
  const closeLike = new Function(src + 'return closeLike;')();
  const el = (attrs: Record<string, string>, text = '', cls = '') => ({ closest: () => ({ getAttribute: (k: string) => attrs[k] ?? null, textContent: text, className: cls }) });
  for (const [a, t, c] of [[{}, '×', ''], [{ 'aria-label': 'Close' }, '', ''], [{}, 'Close', ''], [{}, '', 'ad-close-btn'], [{ title: 'إغلاق' }, '', ''], [{}, 'Skip', '']] as const)
    assert.equal(closeLike(el(a as any, t, c)), true, JSON.stringify([a, t, c]));
  for (const [a, t, c] of [[{}, 'عرض الرو', 'card'], [{}, 'Continue', ''], [{}, 'أكمل', ''], [{ 'aria-label': 'بحث' }, '', 'search'], [{}, 'Closer look', 'closeup']] as const)
    assert.equal(closeLike(el(a as any, t, c)), false, JSON.stringify([a, t, c]));
  assert.equal(closeLike({ closest: () => null }), false);
  assert.match(sx, /if \(closeLike\(t\)\) return;/);
  assert.match(sx, /f\.closest\('#videoEmbedBox,#lvScreen'\)/, 'a click in a frame counts only inside a player');
  const ads = (await import('../_data/ads.js')).default as any;
  assert.equal(ads.pop.seconds, 3);
  assert.deepEqual(ads.pageGate, { wait: 0 }, 'the box between pages: no countdown');
  assert.match(sx, /if \(!ref \|\| ref !== location\.host\) return;/, 'never on a page reached from Google or another site');
  // the pop on a click: never on the page a visitor lands on from outside (owner 2026-12-15: «أيوه أوقفه»)
  assert.match(sx, /if \(closeLike\(t\)\) return;\n(?:\s*\/\/[^\n]*\n)*\s*if \(!fromSite\(\)\) return;\n\s*popNow\(false\);/, 'no pop on a click on the landing page');
  assert.match(sx, /function popNow\(server, force\) \{[\s\S]{0,700}?if \(!force && !fromSite\(\)\) return false;/, 'no pop on the landing page, not on a server either (#1686); a download press still opens one (#1691)');
  // the waiting page before a download opens without a referrer: never taken for a landing page (#1691)
  const from = (pathname: string, referrer: string) => new Function('location', 'document', sx.match(/  (function fromSite\(\) \{.*\})/)![1] + ';return fromSite();')({ pathname, host: 'arab-wrestling.com' }, { referrer });
  assert.equal(from('/go/', ''), true);
  assert.equal(from('/shows/x/', ''), false);
  assert.equal(from('/shows/x/', 'https://www.google.com/'), false);
  assert.equal(from('/shows/x/', 'https://arab-wrestling.com/'), true);
});

test('the safe extras: a pinned phone strip and a «tired of ads?» note every 5th pop (owner 2026-12-12)', async () => {
  const sx = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  const ads = (await import('../_data/ads.js')).default as any;
  assert.deepEqual(ads.slots.anchor, { t: 'b', k: 'dda1cc4188deb500aa99df5341c8d852', w: 320, h: 50 });
  assert.deepEqual(ads.nudge, { every: 5, minutes: 30 });
  const ti = fs.readFileSync(path.join(__dirname, '../_includes/theme-init.njk'), 'utf8');
  assert.match(ti, /"nudge": ads\.nudge/);
  assert.match(sx, /anchor\(\); social\(\);/);
  assert.match(sx, /\.arw-pr,\.arw-go,\.arw-adn,/, 'the note\'s own link opens no pop');
  assert.match(sx, /html\.arw-is-prem \.arw-anchor,html\.arw-is-prem \.arw-adn\{display:none!important\}/);
  assert.match(sx, /if \(nb\) \{ nb\.style\.bottom/);
  assert.doesNotMatch(sx, /className = 'arw-nudge'/, 'that class belongs to assets/features.css, which draws it at opacity 0 (#1768)');
  // the counter: this month's pops on this device, starting again with a new month (owner 2026-12-18)
  const src = sx.slice(sx.indexOf('  var adsM = null;'), sx.indexOf('  // after every C.nudge.every-th pop'));
  const box: any = { v: null };
  const at = (iso: string) => new Function('localStorage', 'Date', src + 'return countAd;')({ getItem: () => box.v, setItem: (_: string, v: string) => { box.v = v; } }, class { getFullYear() { return Number(iso.slice(0, 4)); } getMonth() { return Number(iso.slice(5, 7)) - 1; } });
  assert.deepEqual([at('2026-12')(), at('2026-12')(), at('2026-12')()], [1, 2, 3]);
  assert.equal(at('2027-01')(), 1);
});

test('INCIDENTS #1686: the second network\'s over-the-page ads never load on the page a visitor lands on', () => {
  const njk = fs.readFileSync(path.join(__dirname, '../_includes/theme-init.njk'), 'utf8');
  const cond = njk.match(/<script>if\((window\.arwShowAds\(\)&&\(function\(\)\{.*?\}\)\(\))\)\{ /)![1];
  const run = (referrer: string, ads = true, pathname = '/shows/x/') => new Function('window', 'document', 'location', 'return ' + cond)({ arwShowAds: () => ads }, { referrer }, { host: 'arab-wrestling.com', pathname });
  assert.equal(run('https://www.google.com/'), false);
  assert.equal(run(''), false);
  assert.equal(run('https://arab-wrestling.com/shows/'), true);
  assert.equal(run('https://arab-wrestling.com/shows/', false), false, 'never for the membership');
  assert.equal(run('', true, '/go/'), true, 'the waiting page before a download (#1691)');
  assert.equal(run('', false, '/go/'), false);
});

test('INCIDENTS #1690: the page a visitor lands on has three banners at most, none above the content, no strip, no side rails', () => {
  const sx = fs.readFileSync(path.join(__dirname, '../assets/sx.js'), 'utf8');
  const src = sx.slice(sx.indexOf('  var LANDING_ADS'), sx.indexOf('  // the social bar: the network'));
  const run = (inSite: boolean) => {
    const el = (name: string) => ({ name, kids: [] as any[], clientWidth: 360, get firstChild() { return this.kids[0]; }, getAttribute: () => name, appendChild(k: any) { this.kids.push(k); } });
    const spots = ['top', 'top', 'inline', 'strip', 'native', 'strip', 'inline', 'native'].map(el);
    const doc = { querySelectorAll: () => spots, documentElement: { clientWidth: 390 }, createElement: () => ({ style: {}, setAttribute() {} }) };
    const S = Object.fromEntries(['top', 'inline', 'strip', 'native'].map((k) => [k, { t: 'b', k: 'x', w: 300, h: 250 }]));
    const fill = new Function('document', 'window', 'S', 'F', 'fromSite', 'var n = 0;' + src + ';return fill;')(doc, { innerWidth: 390 }, S, 'https://f', () => inSite);
    fill(); fill();
    return spots.filter((s) => s.kids.length).map((s) => s.name);
  };
  assert.deepEqual(run(false), ['inline', 'strip', 'native']);
  assert.equal(run(true).length, 8, 'every spot from the second page on');
  assert.match(sx, /if \(!A \|\| !A\.k \|\| !fromSite\(\)/);
  assert.match(sx, /function rails\(\) \{\n\s*if \(!fromSite\(\)\) return;/);
});

test('the pop goes to the network that earns more in the visitor\'s country; elsewhere they take turns (#1772)', async () => {
  const ads = require('../_data/ads.js');
  const sx = fs.readFileSync('assets/sx.js', 'utf8');
  const P = ads.pop, src = sx.slice(sx.indexOf('  function popNow('), sx.indexOf("  // the visitor's country, two letters"));
  assert.ok(src.length > 500);
  const seen = new Set();
  for (const b of P.by) { assert.ok(P.urls.includes(b.url), 'one of the pop\'s own links'); for (const c of b.cc.split(' ')) { assert.match(c, /^[A-Z]{2}$/); assert.ok(!seen.has(c), c + ' is in one list only'); seen.add(c); } }
  const pops = (cc: string | null, n = 6) => {
    const store: any = cc == null ? {} : { 'arw-cc': cc }, sess: any = {}, out: string[] = []; let now = 1e12;
    const mk = (o: any) => ({ getItem: (k: string) => o[k] ?? null, setItem: (k: string, v: string) => { o[k] = v; } });
    const f = new Function('C', 'window', 'localStorage', 'sessionStorage', 'Date', 'var mem = null; function fromSite() { return true; } function nudge() {} function countAd() {}' + src + 'return popNow;')(
      { pop: P }, { open: (u: string) => out.push(u), arwShowAds: () => true }, mk(store), mk(sess), { now: () => now });
    for (let i = 0; i < n; i++) { now += 5e3; f(false); }
    return out;
  };
  const is = (c: string) => JSON.stringify({ c, t: 1e12 });
  const [A, M] = [P.by[0].url, P.by[1].url];
  assert.deepEqual(pops(is('EG')), Array(6).fill(A)); assert.deepEqual(pops(is('AE')), Array(6).fill(M));
  for (const c of [is('SA'), null, 'broken{', is('E'), is('')]) assert.deepEqual(pops(c), [...P.urls, ...P.urls], String(c));
  // where(): the country's two letters kept, a fresh one not asked again, a failure leaves nothing
  const wsrc = sx.slice(sx.indexOf('  function where() {'), sx.indexOf('  // how many pops opened for this visitor'));
  const ask = async (body: string | null, store: any = {}) => {
    let n = 0; const fetch = () => { n++; return body == null ? Promise.reject(new Error('x')) : Promise.resolve({ ok: true, text: () => Promise.resolve(body) }); };
    new Function('C', 'window', 'fetch', 'localStorage', wsrc + 'where();')({ pop: P }, { fetch }, fetch, { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } });
    await new Promise((r) => setTimeout(r, 5)); return [n, store['arw-cc'] ? JSON.parse(store['arw-cc']).c : ''];
  };
  assert.deepEqual(await ask('h=x\nloc=EG\ntls=1\n'), [1, 'EG']);
  assert.deepEqual(await ask('loc=T1\n'), [1, '']); assert.deepEqual(await ask(null), [1, '']);
  assert.deepEqual(await ask('loc=EG\n', { 'arw-cc': JSON.stringify({ c: 'AE', t: Date.now() }) }), [0, 'AE']);
  assert.deepEqual(await ask('loc=EG\n', { 'arw-cc': JSON.stringify({ c: 'AE', t: Date.now() - 9e7 }) }), [1, 'EG']);
});
