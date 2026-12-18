// The site's ads, on every page (owner 2026-12-09: «خلي في اعلانات في الرئيسية واعلانات في كل مكان في الموقع»,
// «فعل كله … المهم انا عايز فلوس», and «مش عايز اعلانات اباحية خالص» — the units have adult ads off at the network).
// _includes/theme-init.njk loads this file only when window.arwShowAds() is true: never for «العضوية المميزة».
// No ad network's script ever runs in the site's own pages (INCIDENTS #48: a network ad in the page sent phones to a
// betting site): every ad is a frame on ads.arab-wrestling.com (ads-frame/), and the pop is a plain new tab of the
// network's link, opened by this file, which can't touch this page. INCIDENTS #1578.
(function () {
  var C = window.arwAdsCfg;
  if (!C || !C.frame || !window.arwShowAds || !window.arwShowAds()) return;
  var F = C.frame, S = C.slots || {}, n = 0;

  function css() {
    var s = document.createElement('style');
    s.textContent = '.arw-ad{margin:20px auto;padding:0 12px;text-align:center;overflow:hidden;clear:both;box-sizing:border-box}' +
      '.grid-12>.arw-ad,.lib-grid>.arw-ad{grid-column:1/-1!important;width:100%!important;max-width:none!important;margin:8px 0}' +
      '.arw-ad:empty{display:none}.arw-ad-tag{display:block;font-size:11px;line-height:1.4;margin:0 0 6px;color:var(--muted,#6b7280)}' +
      '.arw-ad-tag a{color:#b7790f;font-weight:800;text-decoration:none}html.arw-dark .arw-ad-tag a{color:#ffd25a}' +
      '.arw-sb{position:fixed;left:0;bottom:0;z-index:900;border:0;width:400px;max-width:100vw;height:200px;' +
      'pointer-events:none;background:transparent;color-scheme:light}' +
      '.arw-anchor{position:fixed;left:0;right:0;bottom:0;z-index:905;background:rgba(255,255,255,.96);box-shadow:0 -1px 6px rgba(0,0,0,.12);padding:3px 0}' +
      'html.arw-dark .arw-anchor{background:rgba(20,20,24,.96)}' +
      '.arw-anchor-x{position:absolute;top:50%;left:1px;transform:translateY(-50%);width:24px;height:28px;border:0;background:transparent;color:#777;font-size:20px;line-height:28px;padding:0;cursor:pointer}' +
      '.arw-adn{position:fixed;left:8px;right:8px;bottom:0;z-index:906;display:flex;align-items:center;gap:12px;margin:0 auto 6px;max-width:560px;padding:10px 12px;border-radius:12px;background:#1e2530;color:#fff;font-family:Cairo,Tajawal,sans-serif;font-size:12.5px;line-height:1.6;direction:rtl}' +
      '.arw-adn-n{flex:none;min-width:44px;text-align:center;font-size:26px;font-weight:900;line-height:1.2;color:#f4b352}.arw-adn-t{flex:1;min-width:0}.arw-adn-t b{display:block;font-size:13.5px}' +
      '.arw-adn-go{flex:none;background:#f2a53c;color:#1e2530;font-size:13px;font-weight:800;border-radius:8px;padding:6px 12px;text-decoration:none;white-space:nowrap}' +
      '.arw-adn-x{flex:none;border:0;background:transparent;color:#cbd5e1;font-size:20px;line-height:1;padding:6px 4px;cursor:pointer}' +
      'html.arw-is-prem .arw-sb,html.arw-is-prem .arw-rail,html.arw-is-prem .arw-anchor,html.arw-is-prem .arw-adn{display:none!important}';
    document.head.appendChild(s);
  }

  function spot(name) { var d = document.createElement('div'); d.className = 'arw-ad'; d.setAttribute('data-arw-ad', name); return d; }

  // a page without its own spots (the home page, the lists, the live page…): one under the page's title, one between
  // every two sections, and one at the end — always between whole sections, never inside one
  function place() {
    if (document.querySelector('[data-arw-ad]')) return;
    var box = document.querySelector('main') || document.body;
    var kids = [].filter.call(box.children, function (e) {
      if (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|HEADER|FOOTER|NAV|LINK)$/.test(e.tagName)) return false;
      if (e.hasAttribute('hidden') || e.getAttribute('role') === 'dialog') return false;
      var p = getComputedStyle(e).position;
      return p !== 'fixed' && p !== 'absolute' && e.offsetHeight > 40;
    });
    var body = kids.filter(function (e) { return !/(^|\s)(hero|page-head|lv-head)(\s|$)/.test(e.className || ''); });
    if (!body.length) return;
    body[0].parentNode.insertBefore(spot('top'), body[0]);
    // between every two sections (owner 2026-12-09: «لو عايز تزود بنرات زود عادي … وصناديق عادي»)
    for (var i = 1; i < body.length; i++) body[i].parentNode.insertBefore(spot(['strip', 'native', 'inline'][(i - 1) % 3]), body[i]);
    var last = body[body.length - 1];
    last.parentNode.insertBefore(spot(body.length > 1 ? 'inline' : 'native'), last.nextSibling);
  }

  // a story's own page: more spots inside its text — after the second paragraph, then every third, always between whole blocks (never
  // inside a quote, an embed or a list), and one more after the related stories at the end (owner 2026-12-09: «لو عايز
  // تزود بنرات زود عادي … وصناديق عادي»)
  function story() {
    var pb = document.querySelector('.post-body');
    if (!pb || pb.getAttribute('data-arw-more')) return;
    pb.setAttribute('data-arw-more', '1');
    var kids = [].filter.call(pb.children, function (e) { return /^(P|H2|H3|H4|UL|OL|BLOCKQUOTE|FIGURE|DIV|TABLE|IMG)$/.test(e.tagName) && e.offsetHeight > 0 && !/arw-ad/.test(e.className || ''); });
    var names = ['strip', 'native', 'inline'], k = 0;
    for (var i = 2; i < kids.length; i += 3) { // the site's stories are short: the first after the second paragraph
      var prev = kids[i - 1];
      if (/^H[234]$/.test(prev.tagName)) continue; // never right under a heading
      kids[i].parentNode.insertBefore(spot(names[k++ % 3]), kids[i]);
    }
    var rel = document.querySelector('.related-posts-section');
    if (rel && !(rel.nextElementSibling && rel.nextElementSibling.hasAttribute('data-arw-ad'))) rel.parentNode.insertBefore(spot('strip'), rel.nextSibling);
  }

  // a show's page: spots around the player and the download links too (owner 2026-12-10: «حط فوق المشغلات حط في صفحة
  // التحميل حط في كل حتة»): above the player, under it, before and after the downloads, after the other episodes, and
  // after the share buttons — always between whole sections, never inside the player
  function watch() {
    var w = document.querySelector('.post-wrap.is-watch');
    if (!w || w.getAttribute('data-arw-more')) return;
    w.setAttribute('data-arw-more', '1');
    var ad = function (e) { return e && e.hasAttribute && e.hasAttribute('data-arw-ad'); };
    var before = function (el, name) { if (el && el.parentNode && !ad(el.previousElementSibling)) el.parentNode.insertBefore(spot(name), el); };
    var after = function (el, name) { if (el && el.parentNode && !ad(el.nextElementSibling)) el.parentNode.insertBefore(spot(name), el.nextSibling); };
    var deck = w.querySelector('#watchDeck'), dl = w.querySelector('#downloads');
    before(deck, 'top');
    after(deck, 'inline');
    before(dl, 'strip');
    after(dl, 'native');
    after(w.querySelector('.episodes-nav'), 'strip');
    after(w.querySelector('.arw-share'), 'inline');
  }

  // the long card grids (the news, the shows, the library…): an ad box across the whole row after every sixth card
  function grids() {
    var gs = document.querySelectorAll('.grid-12,.lib-grid');
    for (var g = 0; g < gs.length; g++) {
      var box = gs[g];
      if (box.getAttribute('data-arw-more') || box.closest('.post-body,.related-posts-section,[role="dialog"]')) continue;
      var cards = [].filter.call(box.children, function (e) { return !e.hasAttribute('data-arw-ad'); });
      if (cards.length < 8) continue;
      box.setAttribute('data-arw-more', '1');
      for (var i = 6, k = 0; i < cards.length; i += 6) {
        var d = spot(['native', 'strip', 'inline'][k++ % 3]);
        box.insertBefore(d, cards[i]);
      }
    }
  }

  // the page a visitor lands on from Google or any other site: three banners at most and none above the content (a show
  // page had nine). Google's rules on pages with more ads than content; the owner, 2026-12-16: «شيل اي حاجة تخليني مش
  // متصدر», «ايا كانت الخساير» (INCIDENTS #1690). From the visit's second page on, every spot as before.
  var LANDING_ADS = 3, shown = 0;
  function fill() {
    var els = document.querySelectorAll('[data-arw-ad]'), landing = !fromSite();
    for (var i = 0; i < els.length; i++) (function (el) {
      if (el.firstChild) return;
      var name = el.getAttribute('data-arw-ad'), s = S[name];
      if (!s) return;
      if (landing && (name === 'top' || shown >= LANDING_ADS)) return;
      // the biggest of the slot's sizes that fits the room it really has, so a banner is never squeezed and cut on a
      // phone (owner 2026-12-09: «الاعلانات … مش مظبوطة علي الموبيل خالص»)
      if (s.desktop || s.mobile) {
        var room = Math.min(el.clientWidth ? el.clientWidth - 24 : 1e4, document.documentElement.clientWidth || 1e4, window.innerWidth || 1e4);
        var all = [s.desktop, s.tablet, s.mobile].filter(Boolean).sort(function (a, b) { return (b.w || 0) - (a.w || 0); });
        s = all.filter(function (u) { return !u.w || u.w <= room; })[0] || all[all.length - 1];
      }
      if (!s || !s.k) return;
      var id = name + '-' + (n++);
      var f = document.createElement('iframe');
      f.src = F + '/f?t=' + (s.t || 'b') + '&k=' + s.k + (s.w ? '&w=' + s.w + '&h=' + s.h : '') + '&id=' + id;
      f.title = 'إعلان'; f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0');
      if (name !== 'top') f.loading = 'lazy';
      f.setAttribute('data-id', id);
      f.style.cssText = 'border:0;display:block;margin:0 auto;max-width:100%;' + (s.w ? 'width:' + s.w + 'px;height:' + s.h + 'px' : 'width:100%;height:0');
      // the word «إعلان» and, beside it, the way to have none (owner 2026-12-09: «ادعو دايما الزائر للاشتراك»)
      var tag = document.createElement('span'); tag.className = 'arw-ad-tag'; tag.innerHTML = 'إعلان · <a href="/premium/">أزل الإعلانات</a>';
      el.appendChild(tag); el.appendChild(f); shown++;
    })(els[i]);
  }

  // the social bar: the network's corner box, in a frame pinned to the screen's corner; it lets clicks through to the
  // page until the box is there, then takes only the box's height
  // a 320×50 strip pinned to the bottom of a phone's screen, above the site's menu (owner 2026-12-12: the safe ideas,
  // «أيوه اعملهم»). Small — the strip plus the menu stay far under the 30% of the screen Google's ad rules allow — with
  // its own × that opens nothing; gone for the visit once closed. Phones only (a desktop has the side rails).
  var an = null;
  function anchor() {
    var A = S.anchor;
    if (!A || !A.k || !fromSite() || (window.innerWidth || 1e4) >= 760) return; // not on a landing page either (#1690)
    if (/^\/(premium|account|go|login|signup)(\/|$)/.test(location.pathname)) return;
    try { if (sessionStorage.getItem('arw-anchor-x')) return; } catch (x) {}
    an = document.createElement('div');
    an.className = 'arw-anchor';
    var f = document.createElement('iframe');
    f.src = F + '/f?t=b&k=' + A.k + '&w=' + A.w + '&h=' + A.h + '&id=anchor';
    f.title = 'إعلان'; f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0');
    f.style.cssText = 'border:0;display:block;margin:0 auto;width:' + A.w + 'px;height:' + A.h + 'px;max-width:100%';
    var x = document.createElement('button'); x.type = 'button'; x.className = 'arw-anchor-x'; x.setAttribute('aria-label', 'إغلاق'); x.textContent = '×';
    x.addEventListener('click', function () { try { sessionStorage.setItem('arw-anchor-x', '1'); } catch (e) {} if (an && an.parentNode) an.parentNode.removeChild(an); an = null; lift(); });
    an.appendChild(f); an.appendChild(x);
    document.body.appendChild(an);
    lift();
  }

  var sb = null;
  function social() {
    if (!C.social || !/^[a-f0-9]{32}$/.test(C.social)) return;
    // not on the page a visitor lands on from Google or any other site (INCIDENTS 2026-12-14: from 2026-12-09, the day
    // the social bar, the lock and the pop came, the show pages lost some 85% of their Google views; the bar's own ads
    // dress up as the phone's warnings — «You will be protected: Android settings…» — and a visitor from search who
    // meets one goes back; the owner: «لو في اي حاجة ممكن جوجل بسببها يخلي موقعي يضيع من خانات البحث … شيلها»):
    // from the second page of a visit on, like the page gate
    if (!fromSite()) return;
    sb = document.createElement('iframe');
    sb.className = 'arw-sb'; sb.title = 'إعلان'; sb.setAttribute('scrolling', 'no'); sb.setAttribute('frameborder', '0');
    sb.src = F + '/s?k=' + C.social;
    document.body.appendChild(sb);
    lift(); window.addEventListener('resize', lift); setTimeout(lift, 1500);
  }
  // on a phone the site's menu sits at the bottom of the screen: the box goes just above it, not behind it
  function lift() {
    var nav = document.querySelector('.arw-bottom-nav'), b = 0;
    if (nav && getComputedStyle(nav).display !== 'none') b = Math.max(0, Math.round(window.innerHeight - nav.getBoundingClientRect().top));
    if (an) { an.style.bottom = b + 'px'; b += an.offsetHeight; }
    if (nb) { nb.style.bottom = b + 'px'; b += nb.offsetHeight; }
    if (sb) sb.style.bottom = b + 'px';
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== F || !e.data) return;
    if (e.data.arwSb && sb) {
      var h = Math.min(Number(e.data.h) || 0, 420);
      if (h > 0) { sb.style.height = h + 'px'; sb.style.pointerEvents = 'auto'; }
      else { sb.style.height = '200px'; sb.style.pointerEvents = 'none'; }
      return;
    }
    if (!e.data.arwAd) return;
    var f = document.querySelector('iframe[data-id="' + e.data.arwAd + '"]');
    var hh = Number(e.data.h) || 0;
    if (f && hh > 0 && hh < 1500) f.style.height = hh + 'px';
  });

  // the pop, everywhere, counted in clicks (owner 2026-12-09: «عايز الاعلانات المنبثقة علي الموقع كله في اي مكان بس
  // مش عايزها بشكل اوفر … اتعامل معاها بذكاء», then «ضغط في مكان عشوائي مفتحش اي اعلان … ظهر مرة واحدة وبس»: a wait
  // in minutes felt like none at all). The first click of a visit opens the network's link in a new tab, then every
  // C.pop.every-th click after it, and every press of a server — never two within C.pop.seconds of each other. One
  // count for the whole site, kept across its pages. Never from a form field, an ad (the box before the show included),
  // a close button, or a download link (that one goes through the waiting page, which has its own).
  var mem = null;
  // a close button, ours or a network's in the page: «×», «Close», «إغلاق», «لاحقًا», or a button named or classed so
  function closeLike(t) {
    var b = t && t.closest && t.closest('button,a,[role="button"],[aria-label],[title],[class*="close" i],[class*="dismiss" i]');
    if (!b) return false;
    var words = [b.getAttribute('aria-label'), b.getAttribute('title'), (b.textContent || '').trim().slice(0, 30), String(b.className && b.className.baseVal != null ? b.className.baseVal : b.className || '')].join(' ');
    return /(^|[^a-z])(close|dismiss|skip)([^a-z]|$)|إغلاق|اغلاق|أغلق|اقفل|لاحق|تخطي|[×✕✖]/i.test(words);
  }
  function popNow(server, force) {
    var P = C.pop;
    if (!window.arwShowAds()) return false; // the membership began during this visit: no more pops, from this moment
    // none at all on the page a visitor lands on from Google or any other site — not on a server or play either; only a
    // press of a download («force», window.arwPop) still opens one: that visitor is staying (#1691) (owner 2026-12-16, after the show pages fell out of Google: «شيل اي حاجة تخليني مش متصدر», «ايا كانت
    // الخساير»; INCIDENTS #1686). From the visit's second page on, as before.
    if (!force && !fromSite()) return false;
    var U = (P && P.urls && P.urls.length ? P.urls : [P && P.url]).filter(function (u) { return /^https:\/\//.test(u || ''); });
    if (!U.length) return false;
    var now = Date.now(), every = Math.max(1, Number(P.every) || 3), gap = Math.max(0, Number(P.seconds) || 0) * 1e3;
    var st = mem || { t: 0, c: 0, r: 0 };
    try { var o = JSON.parse(localStorage.getItem('arw-pop-st') || 'null'); if (o && o.c != null) st = { t: Math.max(Number(o.t) || 0, st.t), c: Math.max(Number(o.c) || 0, st.c), r: Math.max(Number(o.r) || 0, st.r || 0) }; } catch (x) {}
    var fresh;
    try { fresh = !sessionStorage.getItem('arw-pop-v'); } catch (x) { fresh = !mem; }
    st.c++;
    var due = (server || fresh || st.c >= every) && (force || now - st.t >= gap);
    if (due) { st.t = now; st.c = 0; try { sessionStorage.setItem('arw-pop-v', '1'); } catch (x) {} }
    // the network that earns more in this visitor's country (C.pop.by, the country from where()); elsewhere, or while the
    // country isn't known, the networks take turns, one pop each
    var cc = '', best = '';
    try { cc = (JSON.parse(localStorage.getItem('arw-cc') || 'null') || {}).c || ''; } catch (x) {}
    if (/^[A-Z]{2}$/.test(cc)) (P.by || []).forEach(function (b) { if (!best && b && /^https:\/\//.test(b.url || '') && (' ' + b.cc + ' ').indexOf(' ' + cc + ' ') > -1) best = b.url; });
    var url = best || U[(st.r || 0) % U.length];
    if (due && !best) st.r = (st.r || 0) + 1;
    mem = st;
    try { localStorage.setItem('arw-pop-st', JSON.stringify(st)); } catch (x) {}
    if (due) { window.open(url, '_blank', 'noopener'); nudge(countAd()); }
    return due;
  }

  // the visitor's country, two letters, for the pop's network: from Cloudflare's own page on this address, which costs
  // nothing and runs no Worker. Kept on this device for a day, sent nowhere.
  function where() {
    if (!C.pop || !(C.pop.by || []).length || !window.fetch) return;
    try { var o = JSON.parse(localStorage.getItem('arw-cc') || 'null'); if (o && o.c && Date.now() - o.t < 864e5) return; } catch (x) {}
    fetch('/cdn-cgi/trace', { credentials: 'omit' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (s) {
      var m = /^loc=([A-Z]{2})$/m.exec(s);
      if (m) localStorage.setItem('arw-cc', JSON.stringify({ c: m[1], t: Date.now() }));
    }).catch(function () {});
  }

  // how many pops opened for this visitor this month, on this device only: a true number, never a made-up one
  // (owner 2026-12-18, from a picture: «نفذ»)
  var adsM = null;
  function countAd() {
    var d = new Date(), m = d.getFullYear() + '-' + (d.getMonth() + 1), s = adsM;
    try { s = JSON.parse(localStorage.getItem('arw-ads-m') || 'null') || s; } catch (x) {}
    adsM = { m: m, n: (s && s.m === m ? Number(s.n) || 0 : 0) + 1 };
    try { localStorage.setItem('arw-ads-m', JSON.stringify(adsM)); } catch (x) {}
    return adsM.n;
  }
  // after every C.nudge.every-th pop, a small bar at the bottom: the ads that opened for this visitor this month, and that
  // a member gets none. At most once in C.nudge.minutes, with a close button that opens nothing — the kind Google leaves
  // alone. Its class is its own: as «arw-nudge» it took assets/features.css's opacity 0 and nobody ever saw it (#1768).
  var nb = null;
  function nudge(n) {
    var N = C.nudge;
    if (!N || !n || n % Math.max(1, Number(N.every) || 5) || nb) return;
    var last = 0; try { last = Number(localStorage.getItem('arw-nudge-t')) || 0; } catch (x) {}
    if (Date.now() - last < (Number(N.minutes) || 30) * 6e4) return;
    if (/^\/(premium|account)(\/|$)/.test(location.pathname)) return;
    try { localStorage.setItem('arw-nudge-t', String(Date.now())); } catch (x) {}
    var inv = document.querySelector('.arw-inv-bar'); // one membership bar at a time (assets/invite.js)
    if (inv && inv.parentNode) { inv.parentNode.removeChild(inv); document.documentElement.classList.remove('arw-inv-bar-on'); }
    nb = document.createElement('div');
    nb.className = 'arw-adn'; nb.setAttribute('role', 'status');
    nb.innerHTML = '<span class="arw-adn-n">' + n + '</span><span class="arw-adn-t"><b>إعلانات فُتحت لك هذا الشهر</b>والمشترك لا يُفتح له أي إعلان</span>' +
      '<a class="arw-adn-go" href="/premium/">اشترك</a><button type="button" class="arw-adn-x" aria-label="إغلاق">×</button>';
    nb.querySelector('.arw-adn-x').addEventListener('click', function () { if (nb && nb.parentNode) nb.parentNode.removeChild(nb); nb = null; lift(); });
    document.body.appendChild(nb);
    lift();
  }
  // a download (owner 2026-12-12: «زود الاعلانات المنبثقة عند صفحة التحميل وعن التحميل كتير اوي … لان اغلب الناس عندي
  // بتحمل»): a download card and the waiting page's two buttons each open one, the turns as everywhere. A press of its
  // own, so not held back by the gap after the press that opened the download list (assets/post-player.js, pages/go.njk)
  window.arwPop = function () { return popNow(true, true); };
  var PLAYER = '#wdPoster,#lvPoster,.srv-row:not(.is-locked):not(.is-prem),.lv-srv[data-play]';
  function pop() {
    var P = C.pop;
    if (!P) return;
    window.addEventListener('click', function (e) {
      var t = e.target;
      // every click, any button, any corner (owner 2026-12-10: «في كل مكان وفي اي حتة في الموقع وفي اي خرم وعلي اي زرار
      // واي حاجة», asked twice, told that Chrome may count a pop on a close button as abusive and then block every pop
      // on the site — watch the pop's numbers at both networks; if they fall to near zero, put the close buttons back
      // in this list). The ad spots too, their labels and the networks' own boxes in the page (owner 2026-12-12: «لو ضغط
      // علي اي حاجة في الاطارات او الاعلانات سواء علامة اكس او كلوز او اي حاجة تفتح صفحة منبثقة علطول»). Left out only
      // what opens its own pop already: the box before a show or page, the waiting page's button, a download card, and
      // the players (below). On the window, before anything in the page can stop the click.
      if (t && t.closest && t.closest('.arw-pr,.arw-go,.arw-adn,.dl-site-card,' + PLAYER)) return;
      // never a close button, ours or a network's (owner 2026-12-12, later: «لو في اي حاجة ممكن جوجل بسببها يخلي موقعي
      // يضيع من خانات البحث … شيلها»): an ad opening from «×» or «Close» is the «misleading» element Chrome's review
      // names, and a site found doing it loses its pops and may be marked in Google — the close buttons of 12-10 are out
      if (closeLike(t)) return;
      // not on the page a visitor lands on from Google or any other site (owner 2026-12-15: «أيوه أوقفه», asked
      // whether to stop the pop on the first click of a visitor from Google): a new tab on the first tap is what sends
      // a searcher straight back to Google, and the show pages lost some 85% of their Google views after 12-09 (see
      // social()). From the visit's second page every click counts again.
      if (!fromSite()) return;
      popNow(false);
    }, true);
    // a click inside a player (owner 2026-12-12: «ده غير المشغلات نفسها يكون فيها صفحات منبثقة»): the player is another
    // site's frame, so its clicks never reach the page, but the click takes the focus into that frame and the browser
    // counts it for the page too (tried in Chrome: three clicks in a frame, three pops); so the pop opens then, and the
    // focus comes back to the page so that the next click in the player counts again. Only the players: an ad frame's
    // «×» or «Close» opening an ad is what Google calls misleading (owner: Google first). Nothing when the player's own
    // ad already took the click's one tab (the browser then says the click is used up).
    var sink = null;
    window.addEventListener('blur', function () {
      setTimeout(function () {
        var f = document.activeElement;
        if (!f || f.tagName !== 'IFRAME' || !(f.closest && f.closest('#videoEmbedBox,#lvScreen'))) return;
        var ua = navigator.userActivation;
        if (ua && !ua.isActive) return;
        popNow(false);
        setTimeout(function () {
          if (document.activeElement !== f) return;
          if (!sink) { sink = document.createElement('span'); sink.tabIndex = -1; sink.setAttribute('aria-hidden', 'true'); sink.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none'; document.body.appendChild(sink); }
          try { sink.focus({ preventScroll: true }); } catch (x) {}
        }, 300);
      }, 0);
    });
  }

  // the players (owner 2026-12-09: «حتي في المشغلات نفسها اعلانات بوب اب»): pressing play or a server opens the pop
  // (every press, unless one came in the last C.pop.seconds), and every play or server shows an ad first (owner 2026-12-09: «لما يضغط
  // الزائر علي اي سيرفر مشاهدة مش بس اول واحدة يظهر نفس ال بيظهر في السيرفر الاول») — a box in front of the page with a
  // banner and a few seconds' count, then «شاهد العرض الآن», whose press starts the very play that was asked (that press
  // is the page's own click, not the visitor's, so it never opens the box again)
  var gate = null;
  function preroll(target) {
    var secs = Math.max(3, Number(C.player && C.player.wait) || 5);
    var s = S.inline || {};
    gate = document.createElement('div');
    gate.className = 'arw-pr'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-label', 'إعلان قبل العرض');
    gate.innerHTML = '<div class="arw-pr-in"><span class="arw-pr-k">إعلان</span><div class="arw-pr-ad"></div>' +
      '<p class="arw-pr-t">يبدأ العرض بعد <b>' + secs + '</b> ثوانٍ</p><button type="button" class="arw-pr-go" hidden>شاهد العرض الآن</button>' +
      '<a class="arw-pr-pm" href="/premium/">شاهد بدون إعلانات مع العضوية المميزة</a></div>';
    if (s.k) {
      var f = document.createElement('iframe');
      f.src = F + '/f?t=b&k=' + s.k + '&w=' + s.w + '&h=' + s.h + '&id=preroll';
      f.title = 'إعلان'; f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0');
      f.style.cssText = 'border:0;display:block;margin:0 auto;max-width:100%;width:' + s.w + 'px;height:' + s.h + 'px';
      gate.querySelector('.arw-pr-ad').appendChild(f);
    }
    document.body.appendChild(gate);
    var b = gate.querySelector('.arw-pr-t b'), go = gate.querySelector('.arw-pr-go'), left = secs;
    if (!secs) { gate.querySelector('.arw-pr-t').hidden = true; go.hidden = false; }
    var tick = secs && setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      left--; b.textContent = left;
      if (left <= 0) { clearInterval(tick); gate.querySelector('.arw-pr-t').hidden = true; go.hidden = false; go.focus(); }
    }, 1000);
    go.addEventListener('click', function () {
      // «شاهد العرض الآن» opens a pop too (owner 2026-12-10: «حط اعلانات منبثقه … في كل حتة»), the gap still kept
      popNow(true);
      if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
      gate = null;
      target.click();
    });
  }
  // a banner on the player while the show plays (owner 2026-12-10: «متنساش تحط اعلانات فوق المشغلات لما تشتغل»): 20 s
  // after a server starts, a strip at the bottom of the picture, above the player's own controls; its × hides it (and opens a
  // pop, like every button), and it comes back 5 minutes later while the show still plays. A new server starts it over.
  function overlay() {
    var boxes = ['videoEmbedBox', 'lvScreen'];
    var st = document.createElement('style');
    st.textContent = '.arw-ov{position:absolute;left:50%;bottom:52px;transform:translateX(-50%);z-index:30;max-width:calc(100% - 16px);' +
      'background:rgba(0,0,0,.55);border-radius:8px;padding:4px 4px 4px;line-height:0;box-sizing:border-box}' +
      '.arw-ov iframe{display:block;border:0}' + // no max-width in %: in a box sized by its content it shrank to nothing

      '.arw-ov-x{position:absolute;top:-10px;right:-10px;width:24px;height:24px;border-radius:50%;border:0;background:#111;color:#fff;' +
      'font:700 15px/24px system-ui,sans-serif;cursor:pointer;padding:0;box-shadow:0 0 0 2px rgba(255,255,255,.85)}' +
      '.arw-ov-k{position:absolute;top:-9px;left:6px;font:600 10px/16px system-ui,sans-serif;color:#fff;background:#111;padding:0 6px;border-radius:4px}';
    document.head.appendChild(st);
    boxes.forEach(function (id) {
      var box = document.getElementById(id);
      if (!box) return;
      var timer = 0, src = '';
      function clear() { clearTimeout(timer); timer = 0; var o = box.querySelector('.arw-ov'); if (o) o.parentNode.removeChild(o); }
      function show() {
        timer = 0;
        if (!window.arwShowAds() || box.querySelector('.arw-ov') || !box.querySelector('iframe:not(.arw-ov iframe),video')) return;
        var room = Math.min(box.clientWidth - 16, window.innerWidth || 1e4);
        var all = [S.strip && S.strip.desktop, S.strip && S.strip.mobile].filter(Boolean);
        var u = all.filter(function (x) { return x.w <= room; })[0];
        if (!u || !u.k) return;
        if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
        var o = document.createElement('div'); o.className = 'arw-ov'; o.style.width = (u.w + 8) + 'px';
        o.innerHTML = '<span class="arw-ov-k">إعلان</span><button type="button" class="arw-ov-x" aria-label="إغلاق">×</button>';
        var f = document.createElement('iframe');
        f.src = F + '/f?t=b&k=' + u.k + '&w=' + u.w + '&h=' + u.h + '&id=ov-' + (n++);
        f.title = 'إعلان'; f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0');
        f.style.width = u.w + 'px'; f.style.height = u.h + 'px';
        o.appendChild(f);
        o.querySelector('.arw-ov-x').addEventListener('click', function (e) {
          e.stopPropagation();
          clear();
          timer = setTimeout(show, 5 * 60e3);
        });
        box.appendChild(o);
      }
      function check() {
        var v = box.querySelector('iframe:not(.arw-ov iframe),video');
        var now = v ? (v.getAttribute('src') || v.currentSrc || 'on') : '';
        if (now === src) return;
        src = now; clear();
        if (now) timer = setTimeout(show, 20e3);
      }
      new MutationObserver(check).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
      check();
    });
  }

  function players() {
    var Q = C.player || {};
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest && e.target.closest(PLAYER);
      if (!t || !e.isTrusted) return;
      popNow(true);
      if (gate || Q.preroll === false || !fromSite() || !window.arwShowAds()) return; // never before the first page's show (#1686)
      e.preventDefault(); e.stopImmediatePropagation();
      preroll(t);
    }, true);
    var st = document.createElement('style');
    st.textContent = '.arw-pr{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,12,16,.82)}' +
      '.arw-pr-in{width:100%;max-width:380px;background:var(--card,#fff);color:var(--ink,#16181d);border-radius:16px;padding:16px;text-align:center;box-sizing:border-box}' +
      'html.arw-dark .arw-pr-in{background:#141922;color:#eef1f5}' +
      '.arw-pr-k{display:block;font-size:12px;opacity:.6;margin:0 0 8px}.arw-pr-ad{min-height:250px}' +
      '.arw-pr-t{margin:12px 0 0;font-size:15px}.arw-pr-go{display:block;width:100%;margin:12px 0 0;padding:13px;border:0;border-radius:12px;background:#0d9488;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer}' +
      '.arw-pr-go[hidden],.arw-pr-t[hidden]{display:none}.arw-pr-pm{display:inline-block;margin-top:12px;font-size:13px;color:#0d9488;font-weight:700}';
    document.head.appendChild(st);
  }

  // an ad before every page (owner 2026-12-12: «عايز ارباح وارباح كتير باي شكل واي طريقة … زحمة وقرف في الموقع لدرجة
  // الناس اجربها تشترك عشان ميكنش عندها اي اعلان», «لو عندك افكار تانية … اعملها»): the box the shows already have
  // before a server, now on every page a visitor opens — a banner, a short count, then «أكمل إلى الصفحة», whose press is
  // a fresh click and so opens one more pop (a click can open one tab only, the browser blocks the rest: tried 2026-12-12,
  // eight asked, one opened). Never for «العضوية المميزة», never on the membership, account or waiting pages.
  /** Whether this page was opened from another page of this site (not landed on from Google or another site) */
  // (the waiting page before a download, /go/, always is: the download card opens it with «noreferrer», so it looked like a
  // landing page and lost its ads — INCIDENTS #1691; it's noindex, Google never sends anyone to it)
  function fromSite() { if (/^\/go(\/|$)/.test(location.pathname)) return true; var ref = ''; try { ref = document.referrer ? new URL(document.referrer).host : ''; } catch (x) {} return !!ref && ref === location.host; }
  function pageGate() {
    var G = C.pageGate;
    if (!G || gate || !window.arwShowAds()) return;
    if (/^\/(premium|account|go|login|signup|support|about|privacy|terms)(\/|$)/.test(location.pathname)) return;
    // Google-safe (owner 2026-12-12: «اقرفهم بالاعلانات لدرجة انهم يشتركو وفي نفس الوقت عايز الموقع امن»): only between
    // two pages of this site, never on the page a visitor lands on from Google or any other site (Google lowers pages
    // whose landing view a box covers — «intrusive interstitials»), and its button is there at once, no countdown
    // (a countdown before the page is a «prestitial» under the Better Ads rules Chrome enforces) — like AdSense's own
    // vignette between pages.
    var ref = ''; try { ref = document.referrer ? new URL(document.referrer).host : ''; } catch (x) {}
    if (!ref || ref !== location.host) return;
    var secs = Math.max(0, Number(G.wait) || 0);
    var s = S.inline || {};
    gate = document.createElement('div');
    gate.className = 'arw-pr'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-label', 'إعلان');
    gate.innerHTML = '<div class="arw-pr-in"><span class="arw-pr-k">إعلان</span><div class="arw-pr-ad"></div>' +
      '<p class="arw-pr-t">تفتح الصفحة بعد <b>' + secs + '</b> ثوانٍ</p><button type="button" class="arw-pr-go" hidden>أكمل إلى الصفحة</button>' +
      '<a class="arw-pr-pm" href="/premium/">تصفّح بدون إعلانات مع العضوية المميزة</a></div>';
    if (s.k) {
      var f = document.createElement('iframe');
      f.src = F + '/f?t=b&k=' + s.k + '&w=' + s.w + '&h=' + s.h + '&id=gate';
      f.title = 'إعلان'; f.setAttribute('scrolling', 'no'); f.setAttribute('frameborder', '0');
      f.style.cssText = 'border:0;display:block;margin:0 auto;max-width:100%;width:' + s.w + 'px;height:' + s.h + 'px';
      gate.querySelector('.arw-pr-ad').appendChild(f);
    }
    document.body.appendChild(gate);
    var b = gate.querySelector('.arw-pr-t b'), go = gate.querySelector('.arw-pr-go'), left = secs;
    var tick = setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      left--; b.textContent = left;
      if (left <= 0) { clearInterval(tick); gate.querySelector('.arw-pr-t').hidden = true; go.hidden = false; go.focus(); }
    }, 1000);
    go.addEventListener('click', function () {
      popNow(true);
      if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
      gate = null;
    });
  }

  // the side banners (C.rails): pinned beside the page on a wide screen, each shown only while nothing of the page's
  // own is under it — looked at again on every scroll and resize, as the page moves under them
  function rails() {
    if (!fromSite()) return; // the landing page has its three banners only (#1690)
    var R = C.rails;
    if (!R || !R.tall || !R.short || !document.elementsFromPoint) return;
    var box = {}, busy = false;
    function make(side) {
      var d = document.createElement('div');
      d.className = 'arw-rail'; d.style.cssText = 'position:fixed;top:50%;' + side + ':10px;z-index:800;display:none;transform:translateY(-45%)';
      document.body.appendChild(d);
      return d;
    }
    function free(x, top, h) {
      for (var y = top; y <= top + h; y += 40) {
        var at = document.elementsFromPoint(x, y);
        for (var i = 0; i < at.length; i++) {
          var e = at[i];
          if (e.closest('.arw-rail')) continue;
          if (e === document.documentElement || e === document.body || e.tagName === 'MAIN') break;
          var r = e.getBoundingClientRect();
          if (r.width >= document.documentElement.clientWidth - 4 && !/^(IMG|VIDEO|IFRAME|A|BUTTON|P|H[1-6]|SPAN|LI)$/.test(e.tagName)) continue;
          return false;
        }
      }
      return true;
    }
    function lay() {
      busy = false;
      var W = document.documentElement.clientWidth, H = window.innerHeight, u = H >= 720 ? R.tall : R.short;
      ['left', 'right'].forEach(function (side) {
        var d = box[side] || (box[side] = make(side));
        if (W < 1200) { d.style.display = 'none'; return; }
        var top = Math.round(H / 2 - u.h * 0.45), x = side === 'left' ? 10 + u.w / 2 : W - 10 - u.w / 2;
        d.style.display = 'none';
        var ok = free(x - u.w / 2 + 2, top, u.h) && free(x + u.w / 2 - 2, top, u.h);
        if (!ok) return;
        if (d.getAttribute('data-k') !== u.k) {
          d.setAttribute('data-k', u.k);
          d.innerHTML = '<iframe title="إعلان" scrolling="no" frameborder="0" style="border:0;display:block;width:' + u.w + 'px;height:' + u.h + 'px" src="' + F + '/f?t=b&k=' + u.k + '&w=' + u.w + '&h=' + u.h + '&id=rail-' + side + '"></iframe>';
        }
        d.style.display = 'block';
      });
    }
    function soon() { if (!busy) { busy = true; setTimeout(lay, 250); } }
    window.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', soon);
    setTimeout(lay, 600);
  }

  function go() { css(); where(); place(); story(); watch(); grids(); fill(); anchor(); social(); rails(); pop(); players(); overlay(); pageGate(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
