// Amazon Egypt (owner 2026-12-09: «امازون مصر» and «كل الأشكال»), four places, each with Amazon's own line under it
// («بصفتنا شريكًا في أمازون نربح من عمليات الشراء المؤهلة»):
//   أ. a card «متجر المصارعة» among the shows (the home page and the show lists);
//   ب. a row of three things to buy under the player (a show page and the live page);
//   ج. a line at the end of a story: that story's wrestler on Amazon Egypt, or wrestling things in general;
//   د. «المتجر» in the menu, to the store page (/store/, pages/store.njk, _data/amazon.js).
// _includes/theme-init.njk loads this file only when window.arwShowAds() is true — never for «العضوية المميزة» — and
// never on the membership's, the account's, the studio's or the store's own pages. Egypt only (amazon.eg delivers inside
// Egypt): the visitor's country is the worker's /premium/where, the same answer that gives Egypt its prices in pounds,
// kept a day in the browser. Every link is an Amazon Egypt search with the site's tag, never a product's picture or
// price (Amazon allows those only from its own tools), and rel="sponsored": search engines don't follow it.
(function () {
  'use strict';
  var D = document, W = window;
  if (!W.arwShowAds || !W.arwShowAds()) return;
  var API = 'https://arw-site-bot.m7mdibrahimpc.workers.dev', TAG = 'arabwrestling-21', DAY = 864e5;
  var NOTE = 'بصفتنا شريكًا في أمازون نربح من عمليات الشراء المؤهلة';
  var STARS = [[["رومان رينز"],"Roman Reigns"],[["كودي رودز"],"Cody Rhodes"],[["سي إم بانك","سي ام بانك"],"CM Punk"],[["جون سينا"],"John Cena"],[["راندي أورتن","راندي اورتن"],"Randy Orton"],[["ذا روك"],"The Rock"],[["بروك ليسنر"],"Brock Lesnar"],[["أندرتيكر","اندرتيكر"],"The Undertaker"],[["سيث رولينز"],"Seth Rollins"],[["سامي زين"],"Sami Zayn"],[["كيفين أوينز","كيفن اوينز"],"Kevin Owens"],[["غونتر"],"Gunther"],[["درو ماكنتاير"],"Drew McIntyre"],[["إل إيه نايت","ال ايه نايت"],"LA Knight"],[["ري ميستيريو","ري ميستريو"],"Rey Mysterio"],[["دومينيك ميستيريو","دومينيك ميستريو"],"Dominik Mysterio"],[["سولو سيكوا"],"Solo Sikoa"],[["جاكوب فاتو"],"Jacob Fatu"],[["جون موكسلي"],"Jon Moxley"],[["ويل أوسبري","ويل اوسبري"],"Will Ospreay"],[["ريا ريبلي"],"Rhea Ripley"],[["بيكي لينش"],"Becky Lynch"],[["شارلوت فلير"],"Charlotte Flair"],[["بايلي"],"Bayley"],[["ليف مورغان","ليف مورجان"],"Liv Morgan"],[["تيفاني ستراتون"],"Tiffany Stratton"],[["إيو سكاي","ايو سكاي"],"IYO SKY"],[["بيانكا بيلير"],"Bianca Belair"],[["جايد كارجيل"],"Jade Cargill"],[["توني خان"],"Tony Khan"],[["تريبل إتش","تربل اتش"],"Triple H"],[["فين بالور"],"Finn Balor"],[["ديميان بريست"],"Damian Priest"],[["داربي ألين","داربي الين"],"Darby Allin"],[["سويرف ستريكلاند"],"Swerve Strickland"],[["كيني أوميغا","كيني اوميغا"],"Kenny Omega"],[["كازوتشيكا أوكادا"],"Kazuchika Okada"],[["آدم كول","ادم كول"],"Adam Cole"],[["إم جيه إف","ام جيه اف"],"MJF"]];
  // the row under the player: three of these a day, a different three the next day
  var ROW = [
    ['لعبة المصارعة WWE 2K', 'WWE 2K', 'game'], ['مجسمات المصارعين', 'WWE action figure', 'belt'], ['ذراع تحكم بلايستيشن', 'DualSense controller', 'game'],
    ['قمصان المصارعة', 'WWE t-shirt', 'shirt'], ['أحزمة البطولة', 'WWE championship belt', 'belt'], ['أجهزة البث للتلفزيون', 'Android TV box', 'tv'],
    ['جهاز بلايستيشن 5', 'PlayStation 5', 'game'], ['بروتين واي', 'whey protein', 'fit'], ['شاشات تلفزيون ذكية', 'smart TV', 'tv']
  ];
  var ICON = {
    game: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><rect x="2" y="6" width="20" height="12" rx="6"/>',
    belt: '<path d="M2 10h4M18 10h4M2 14h4M18 14h4"/><circle cx="12" cy="12" r="5"/><path d="M12 9.5l.8 1.7 1.8.2-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.2z"/>',
    shirt: '<path d="M8 3 4 5 2 9l3 2 1-1v11h12V10l1 1 3-2-2-4-4-2c0 1.7-1.8 3-4 3S8 4.7 8 3z"/>',
    tv: '<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/>',
    fit: '<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
    bag: '<path d="M6 7h12l1 14H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>'
  };
  function svg(k, n) { return '<svg viewBox="0 0 24 24" width="' + (n || 22) + '" height="' + (n || 22) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[k] || ICON.bag) + '</svg>'; }
  function url(q) { return 'https://www.amazon.eg/s?k=' + encodeURIComponent(q) + '&language=ar_AE&tag=' + TAG; }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function out(a, q) { a.href = url(q); a.target = '_blank'; a.rel = 'sponsored nofollow noopener'; return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Egypt or not: the worker's answer, kept a day
  function inEgypt(yes) {
    try { var c = JSON.parse(get('arw-amz-eg') || 'null'); if (c && c.t > Date.now() - DAY) { if (c.eg) yes(); return; } } catch (e) {}
    if (!W.fetch) return;
    fetch(API + '/premium/where', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.currency) return;
      var eg = d.currency === 'EGP'; put('arw-amz-eg', JSON.stringify({ t: Date.now(), eg: eg }));
      if (eg) yes();
    }).catch(function () {});
  }

  function css() {
    var s = D.createElement('style');
    s.textContent =
      '.arw-amz{--a:#e47911;--ai:#8a4a00;--as:color-mix(in srgb,#ff9900 12%,var(--card,#fff));font-family:Cairo,Tajawal,system-ui,sans-serif;direction:rtl;color:var(--ink,#16181d)}' +
      'html.arw-dark .arw-amz{--ai:#ffb547;--as:color-mix(in srgb,#ff9900 9%,var(--card,#141922))}' +
      '.arw-amz a,a.arw-amz{text-decoration:none!important;color:inherit}' +
      '.arw-amz-note{display:block;margin-top:6px;color:var(--muted,#6b7280);font:500 11.5px/1.6 Cairo,sans-serif}' +
      '.arw-amz-go{display:inline-flex;align-items:center;justify-content:center;padding:6px 14px;border-radius:999px;background:var(--a);color:#fff!important;font:800 13px Cairo,sans-serif;white-space:nowrap}' +
      // أ. the card
      '.arw-amz-card{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:20px 14px;border-radius:16px;background:var(--as);border:1px solid color-mix(in srgb,var(--a) 40%,var(--line,#e6e0d4));text-align:center;min-height:220px;box-sizing:border-box}' +
      '.arw-amz-card .arw-amz-ic{display:inline-grid;place-items:center;width:52px;height:52px;border-radius:16px;background:var(--card,#fff);color:var(--a)}' +
      '.arw-amz-card b{font:900 17px/1.5 Cairo,sans-serif;color:var(--ai)}.arw-amz-card small{color:var(--muted,#6b7280);font-size:13px;line-height:1.7}' +
      // ب. the row
      '.arw-amz-row{margin:16px 0;padding:14px 16px;border-radius:16px;background:var(--card,#fff);border:1px solid var(--line,#e6e0d4)}' +
      '.arw-amz-row h3{display:flex;align-items:center;gap:8px;margin:0 0 10px;font:900 15.5px Cairo,sans-serif;color:var(--ai)}' +
      '.arw-amz-row ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
      '.arw-amz-row li a{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 6px;border-radius:12px;background:var(--as);text-align:center;height:100%;box-sizing:border-box}' +
      '.arw-amz-row li .arw-amz-ic{color:var(--a)}.arw-amz-row li span{font:700 13px/1.5 Cairo,sans-serif}' +
      '.arw-amz-row li em{font-style:normal;color:var(--a);font:800 12.5px Cairo,sans-serif}' +
      // ج. the line in a story
      '.arw-amz-line{margin:18px 0}.arw-amz-line a{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:var(--as);border:1px solid color-mix(in srgb,var(--a) 30%,var(--line,#e6e0d4));font:700 15px/1.6 Cairo,sans-serif}' +
      '.arw-amz-line a .arw-amz-ic{color:var(--a);flex:none;display:inline-flex}.arw-amz-line a b{color:var(--ai);font-weight:900}.arw-amz-line a i{margin-inline-start:auto;font-style:normal;color:var(--a);font-weight:900}' +
      'html.arw-is-prem .arw-amz{display:none!important}';
    D.head.appendChild(s);
  }

  // أ. the card: the fourth place in a list of six shows or more that has no invitation card (assets/invite.js takes the
  // first such list), or the eighth place in a list of ten or more that has one
  function card() {
    var grids = D.querySelectorAll('.grid-12'), g = null, at = 3;
    for (var i = 0; i < grids.length && !g; i++) {
      var n = grids[i].querySelectorAll('.show-card').length, inv = grids[i].querySelector('.arw-inv-card');
      if (grids[i].querySelector('.arw-amz-card')) return;
      if (n >= 6 && !inv && i > 0) g = grids[i];
      else if (n >= 10 && inv) { g = grids[i]; at = 7; }
    }
    if (!g) for (var k = 0; k < grids.length && !g; k++) if (grids[k].querySelectorAll('.show-card').length >= 6 && !grids[k].querySelector('.arw-inv-card')) g = grids[k];
    if (g) {
      var c = out(el('a', 'arw-amz arw-amz-card'), 'WWE');
      c.innerHTML = '<span class="arw-amz-ic">' + svg('bag', 26) + '</span><b>متجر المصارعة</b><small>ألعاب ومجسمات وقمصان المصارعين<br>من أمازون مصر</small><span class="arw-amz-go">تسوّق الآن</span><span class="arw-amz-note">' + NOTE + '</span>';
      g.insertBefore(c, g.children[at] || null);
      // the row stays full: the list's last show still showing steps aside for the card
      var cards = g.querySelectorAll('.show-card');
      for (var j = cards.length - 1; j >= 0; j--) if (cards[j].style.display !== 'none') { cards[j].style.display = 'none'; break; }
    }
  }

  // ب. the row under the player (under the membership's perks when they are there)
  function row() {
    var deck = D.getElementById('watchDeck'), lv = D.getElementById('lvPoster');
    var at = deck || (lv && (lv.closest('section') || lv.parentNode));
    if (!at || !at.parentNode || D.querySelector('.arw-amz-row')) return;
    var inv = at.parentNode.querySelector('.arw-inv-pl'); if (inv && inv.parentNode === at.parentNode) at = inv;
    var day = Math.floor(Date.now() / DAY), pick = [];
    for (var i = 0; i < 3; i++) pick.push(ROW[(day * 3 + i) % ROW.length]);
    var r = el('aside', 'arw-amz arw-amz-row');
    r.setAttribute('aria-label', 'من أمازون مصر');
    r.innerHTML = '<h3>' + svg('bag', 20) + 'من أمازون مصر</h3><ul></ul><span class="arw-amz-note">' + NOTE + '</span>';
    var ul = r.querySelector('ul');
    pick.forEach(function (p) {
      var li = el('li'), a = out(el('a'), p[1]);
      a.innerHTML = '<span class="arw-amz-ic">' + svg(p[2], 26) + '</span><span>' + esc(p[0]) + '</span><em>اشترِ الآن</em>';
      li.appendChild(a); ul.appendChild(li);
    });
    at.parentNode.insertBefore(r, at.nextSibling);
  }

  // ج. the line at the end of a story: the first of its wrestlers the site knows, or wrestling things in general
  function line() {
    if (!/^\/news\//.test(location.pathname) || D.querySelector('.arw-amz-line')) return;
    var body = D.querySelector('.post-body');
    if (!body) return;
    var pills = D.querySelectorAll('.post-tags .tag-pill'), who = null;
    for (var i = 0; i < pills.length && !who; i++) {
      var t = pills[i].textContent.replace(/^#/, '').trim();
      for (var j = 0; j < STARS.length; j++) if (STARS[j][0].indexOf(t) >= 0) { who = [t, STARS[j][1]]; break; }
    }
    var p = el('div', 'arw-amz arw-amz-line'), a = out(el('a'), who ? 'WWE ' + who[1] : 'WWE');
    a.innerHTML = '<span class="arw-amz-ic">' + svg('bag', 22) + '</span><span>' + (who ? 'منتجات <b>' + esc(who[0]) + '</b> على أمازون مصر' : 'منتجات المصارعة على <b>أمازون مصر</b>') + '</span><i>←</i>';
    p.appendChild(a); p.appendChild(el('span', 'arw-amz-note', NOTE));
    var src = D.querySelector('.post-source') || D.querySelector('.post-tags');
    if (src && src.parentNode) src.parentNode.insertBefore(p, src); else body.parentNode.insertBefore(p, body.nextSibling);
  }

  // د. «المتجر» in the menu, after «تطبيقات الموقع»
  function menu() {
    var m = D.getElementById('navMenu');
    if (!m || m.querySelector('a[href="/store/"]')) return;
    var apps = m.querySelector('a[href="/apps/"]'), li = el('li', 'arw-amz-nav', '<a class="navlink" href="/store/">المتجر</a>');
    var at = apps && apps.closest('li');
    if (at) at.parentNode.insertBefore(li, at.nextSibling);
  }

  function go() { inEgypt(function () { css(); menu(); row(); line(); card(); }); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', go); else go();
})();
