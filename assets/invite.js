// The site's invitations to «العضوية المميزة» (owner 2026-12-09: «ادعو دايما الزائر للاشتراك عشان ميكنش في اعلانات
// ويتفرج براحته … احلي الاشتراك في عين المشترك … بشكل مميز واحترافي», and «تعمل كل الاشكال … التنوع»). Five places:
//   1. a slim bar at the bottom of the screen, which the visitor closes for two days;
//   2. the membership's perks under the player on a show page and the live page;
//   3. «أزل الإعلانات» beside the word «إعلان» over each ad (assets/sx.js draws it);
//   4. a welcome box once a week, from the visitor's third page;
//   5. a card among the shows on the home page and the show lists.
// _includes/theme-init.njk loads this file only when window.arwShowAds() is true — never for a member who has the
// membership — and never on the membership's own pages. The price is the lowest price a month, from the worker in the
// visitor's own currency (the same /premium/where the membership page uses), kept a day in the browser.
(function () {
  'use strict';
  var D = document, W = window;
  if (!W.arwShowAds || !W.arwShowAds()) return;
  var API = 'https://arw-site-bot.m7mdibrahimpc.workers.dev';
  var DAY = 864e5;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var CROWN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3 8.5 7.5 12 12 5l4.5 7L21 8.5 19 18H5z"/><rect x="5" y="19.5" width="14" height="2" rx="1"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  var CLOSE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  // the lowest price a month («ابتداءً من 58 جنيه في الشهر»), or nothing while it isn't known
  var from = '';
  function priceText(d) {
    var y = d && d.offers && d.offers.m12;
    if (!y || !(y.price > 0)) return '';
    var v = y.price / 12; v = v >= 10 ? Math.round(v) : Math.round(v * 100) / 100;
    return 'ابتداءً من ' + v + ' ' + (d.unit || '') + ' في الشهر';
  }
  function withPrice(done) {
    try { var c = JSON.parse(get('arw-inv-price') || 'null'); if (c && c.t > Date.now() - DAY && c.s) { from = c.s; return done(); } } catch (e) {}
    done();
    if (!W.fetch) return;
    fetch(API + '/premium/where', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (d) {
      var s = priceText(d);
      if (!s) return;
      from = s; put('arw-inv-price', JSON.stringify({ t: Date.now(), s: s }));
      var els = D.querySelectorAll('[data-arw-from]');
      for (var i = 0; i < els.length; i++) els[i].textContent = els[i].getAttribute('data-arw-from') === 'btn' ? 'اشترك ' + s : s;
    }).catch(function () {});
  }
  function fromSpan(kind, fallback) {
    return '<span data-arw-from="' + kind + '">' + (from ? (kind === 'btn' ? 'اشترك ' + from : from) : fallback) + '</span>';
  }

  function css() {
    var s = D.createElement('style');
    s.textContent =
      '.arw-inv{--g:#e09a12;--g2:#ffd25a;--gi:#7a4d00;--gs:color-mix(in srgb,#ffd25a 16%,var(--card,#fff));font-family:Cairo,Tajawal,system-ui,sans-serif;direction:rtl;color:var(--ink,#16181d)}' +
      'html.arw-dark .arw-inv{--gi:#ffd25a;--gs:color-mix(in srgb,#ffd25a 10%,var(--card,#141922))}' +
      '.arw-inv a,a.arw-inv{text-decoration:none!important}' +
      '.arw-inv-go{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 18px;border-radius:999px;background:var(--g);color:#2b1b00!important;font:800 14px Cairo,sans-serif;white-space:nowrap;border:0;cursor:pointer}' +
      '.arw-inv-go:hover{filter:brightness(.95)}' +
      '.arw-inv-crown{color:var(--g);flex:none;display:inline-flex}' +
      // 1. the bar
      '.arw-inv-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--arw-inv-b,0px) + 10px);z-index:9980;width:calc(100% - 20px);max-width:560px;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;background:var(--card,#fff);border:1px solid color-mix(in srgb,var(--g) 40%,var(--line,#e6e0d4));box-shadow:0 10px 30px -12px rgba(0,0,0,.35);box-sizing:border-box}' +
      '.arw-inv-bar b{display:block;font:800 14.5px/1.5 Cairo,sans-serif}.arw-inv-bar small{display:block;color:var(--muted,#6b7280);font-size:12.5px;line-height:1.5}' +
      '.arw-inv-bar .arw-inv-tx{flex:1;min-width:0}' +
      '.arw-inv-x{flex:none;display:inline-flex;padding:6px;border:0;background:none;color:var(--muted,#6b7280);cursor:pointer;border-radius:50%}' +
      'html.arw-inv-bar-on .xp-top{bottom:calc(78px + 74px)!important}' +
      // 2. under the player
      '.arw-inv-pl{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;margin:16px 0;padding:14px 16px;border-radius:16px;background:var(--gs);border:1px solid color-mix(in srgb,var(--g) 35%,var(--line,#e6e0d4))}' +
      '.arw-inv-pl ul{list-style:none;margin:0;padding:0;flex:1 1 260px;display:grid;gap:4px}' +
      '.arw-inv-pl li{display:flex;align-items:center;gap:7px;font:700 14px/1.6 Cairo,sans-serif}.arw-inv-pl li svg{color:#2f9e5b;flex:none}' +
      '.arw-inv-pl .arw-inv-side{display:flex;flex-direction:column;align-items:center;gap:4px;margin-inline-start:auto}' +
      '.arw-inv-pl .arw-inv-side small{color:var(--muted,#6b7280);font-size:12px}' +
      '.arw-inv-pl h3{flex-basis:100%;display:flex;align-items:center;gap:8px;margin:0;font:900 16px Cairo,sans-serif;color:var(--gi)}' +
      // 4. the welcome box
      '.arw-inv-bg{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,12,16,.6)}' +
      '.arw-inv-box{position:relative;width:100%;max-width:380px;padding:22px 18px 16px;border-radius:20px;background:var(--card,#fff);text-align:center;box-sizing:border-box}' +
      'html.arw-dark .arw-inv-box{background:#141922;color:#eef1f5}' +
      '.arw-inv-box .arw-inv-x{position:absolute;top:8px;left:8px}' +
      '.arw-inv-box .arw-inv-crown{display:inline-grid;place-items:center;width:48px;height:48px;border-radius:14px;background:var(--gs)}' +
      '.arw-inv-box h2{margin:10px 0 4px;font:900 19px/1.5 Cairo,sans-serif}.arw-inv-box p{margin:0 0 12px;color:var(--muted,#6b7280);font-size:14px;line-height:1.7}' +
      '.arw-inv-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 14px}' +
      '.arw-inv-grid span{padding:8px 6px;border-radius:10px;background:var(--gs);color:var(--gi);font:800 12.5px/1.5 Cairo,sans-serif}' +
      '.arw-inv-box .arw-inv-go{width:100%;padding:12px}' +
      '.arw-inv-later{display:block;width:100%;margin-top:8px;padding:6px;border:0;background:none;color:var(--muted,#6b7280);font:700 13px Cairo,sans-serif;cursor:pointer}' +
      // 5. the card among the shows
      '.arw-inv-card{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:20px 14px;border-radius:16px;background:var(--gs);border:1px solid color-mix(in srgb,var(--g) 40%,var(--line,#e6e0d4));text-align:center;min-height:220px;box-sizing:border-box;color:var(--ink,#16181d)}' +
      '.arw-inv-card .arw-inv-crown{display:inline-grid;place-items:center;width:52px;height:52px;border-radius:16px;background:var(--card,#fff)}' +
      '.arw-inv-card b{font:900 17px/1.5 Cairo,sans-serif;color:var(--gi)}.arw-inv-card small{color:var(--muted,#6b7280);font-size:13px;line-height:1.7}' +
      'html.arw-is-prem .arw-inv{display:none!important}';
    D.head.appendChild(s);
  }

  // 1. the bar: from the visitor's first scroll, not again for two days once closed
  function bar() {
    if (Number(get('arw-inv-bar')) > Date.now() - 2 * DAY) return;
    var shown = false;
    function show() {
      if (shown || D.querySelector('.arw-inv-bg,.arw-adn') || D.documentElement.classList.contains('arw-blk')) return;
      shown = true; W.removeEventListener('scroll', onScroll);
      var nav = D.querySelector('.arw-bottom-nav');
      var nb = nav && getComputedStyle(nav).display !== 'none' ? nav.offsetHeight : 0;
      var b = el('div', 'arw-inv arw-inv-bar');
      b.setAttribute('role', 'complementary'); b.setAttribute('aria-label', 'العضوية المميزة');
      b.style.setProperty('--arw-inv-b', nb + 'px');
      b.innerHTML = '<span class="arw-inv-crown">' + CROWN + '</span><span class="arw-inv-tx"><b>شاهد بدون إعلانات وقبل الجميع</b><small>' + fromSpan('txt', 'مع العضوية المميزة') + '</small></span>' +
        '<a class="arw-inv-go" href="/premium/">اشترك</a><button type="button" class="arw-inv-x" aria-label="إغلاق">' + CLOSE + '</button>';
      b.querySelector('.arw-inv-x').addEventListener('click', function () {
        put('arw-inv-bar', Date.now()); b.parentNode.removeChild(b); D.documentElement.classList.remove('arw-inv-bar-on');
      });
      D.body.appendChild(b); D.documentElement.classList.add('arw-inv-bar-on');
    }
    function onScroll() { if ((W.scrollY || 0) > 300) show(); }
    W.addEventListener('scroll', onScroll, { passive: true });
  }

  // 2. under the player: the show page's watch box, or the live page's
  function player() {
    var deck = D.getElementById('watchDeck'), lv = D.getElementById('lvPoster');
    var at = deck || (lv && (lv.closest('section') || lv.parentNode));
    if (!at || !at.parentNode || D.querySelector('.arw-inv-pl')) return;
    var p = el('aside', 'arw-inv arw-inv-pl');
    p.setAttribute('aria-label', 'العضوية المميزة');
    p.innerHTML = '<h3><span class="arw-inv-crown">' + CROWN + '</span>شاهد براحتك مع العضوية المميزة</h3>' +
      '<ul><li>' + CHECK + 'بدون إعلانات ولا انتظار قبل العرض</li><li>' + CHECK + 'العروض قبل الجميع على سيرفر خاص بكل الجودات</li><li>' + CHECK + 'تحميل مباشر بدون صفحة انتظار</li></ul>' +
      '<span class="arw-inv-side"><a class="arw-inv-go" href="/premium/">جرب العضوية المميزة</a><small>' + fromSpan('txt', '') + '</small></span>';
    at.parentNode.insertBefore(p, at.nextSibling);
  }

  // 4. the welcome box: once a week, from the visitor's third page, a few seconds in; never over the ad before a show,
  // the ad-blocker lock, or a page the visitor has left in the background
  function welcome() {
    var n = (Number(get('arw-inv-n')) || 0) + 1; put('arw-inv-n', n);
    if (n < 3 || Number(get('arw-inv-box')) > Date.now() - 7 * DAY) return;
    setTimeout(function () {
      var H = D.documentElement;
      if (D.visibilityState === 'hidden' || H.classList.contains('arw-blk') || D.querySelector('.arw-pr,[aria-modal="true"]:not(.arw-inv-bg)')) return;
      put('arw-inv-box', Date.now());
      var bg = el('div', 'arw-inv arw-inv-bg');
      bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-labelledby', 'arwInvT');
      bg.innerHTML = '<div class="arw-inv-box"><button type="button" class="arw-inv-x" aria-label="إغلاق">' + CLOSE + '</button>' +
        '<span class="arw-inv-crown">' + CROWN + '</span><h2 id="arwInvT">استمتع بالموقع كاملًا</h2>' +
        '<p>مع العضوية المميزة تشاهد كل العروض بدون إعلانات، وتصلك قبل الجميع.</p>' +
        '<div class="arw-inv-grid"><span>بدون إعلانات</span><span>العروض قبل الجميع</span><span>اسمك باللون الذهبي</span><span>اطلب أي عرض نترجمه</span></div>' +
        '<a class="arw-inv-go" href="/premium/">' + fromSpan('btn', 'اشترك الآن') + '</a>' +
        '<button type="button" class="arw-inv-later">ليس الآن</button></div>';
      function close() { if (bg.parentNode) bg.parentNode.removeChild(bg); D.removeEventListener('keydown', esc); }
      function esc(e) { if (e.key === 'Escape') close(); }
      bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
      bg.querySelector('.arw-inv-x').addEventListener('click', close);
      bg.querySelector('.arw-inv-later').addEventListener('click', close);
      D.addEventListener('keydown', esc);
      var b = D.querySelector('.arw-inv-bar'); if (b) b.style.display = 'none';
      D.body.appendChild(bg);
      bg.querySelector('.arw-inv-go').focus();
    }, 6000);
  }

  // 5. the card: the fourth place in the page's first list of shows (six or more)
  function card() {
    var grids = D.querySelectorAll('.grid-12');
    for (var i = 0; i < grids.length; i++) {
      var g = grids[i];
      if (g.querySelector('.arw-inv-card') || g.querySelectorAll('.show-card').length < 6) continue;
      var c = el('a', 'arw-inv arw-inv-card');
      c.href = '/premium/';
      c.innerHTML = '<span class="arw-inv-crown">' + CROWN + '</span><b>العروض قبل الجميع</b><small>وبدون إعلانات، مع العضوية المميزة<br>' + fromSpan('txt', '') + '</small><span class="arw-inv-go">اشترك</span>';
      g.insertBefore(c, g.children[3] || null);
      // the row stays full: the list's last show steps aside for the card (it stays one click away, in the shows' own list)
      var cards = g.querySelectorAll('.show-card'); cards[cards.length - 1].style.display = 'none';
      return;
    }
  }

  function go() { css(); withPrice(function () { player(); card(); bar(); welcome(); }); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', go); else go();
})();
