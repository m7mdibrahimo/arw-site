// Three cards that tell a visitor what members have (owner 2026-12-18, from three pictures: «نفّذ التلاتة»):
//   poll    «تصويت المشتركين»     everyone sees the result, members choose (worker/src/club.ts)
//   missed  «فاتك هذا الأسبوع»    the week's shows members had first, and by how long (pages/premium-missed.njk)
//   honor   «لوحة الشرف»          the members who put their own name there
// Slots: <div data-club="poll"> draws that card; data-club="one" (the home page) one of them, another each visit. A slot asks
// only when it comes near the screen, and stays empty when there is nothing true to show: every number here is counted.
(function () {
  'use strict';
  var API = 'https://arw-site-bot.m7mdibrahimpc.workers.dev', DAY = 864e5;
  var slots = [].slice.call(document.querySelectorAll('[data-club]'));
  // a link to the board, shown once there is a board to see: names on it, or a member who may add theirs
  var link = document.querySelector('[data-club-link]');
  if (!slots.length && !link) return;
  var session = null;
  try { session = JSON.parse(localStorage.getItem('arw-member') || 'null'); } catch (e) {}
  if (!session || !session.token) session = null;
  var mem = session && session.member, premium = !!mem && (!!mem.official || Number(mem.premium) > Date.now());
  var CROWN = '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M3 8.5 7.5 12 12 5l4.5 7L21 8.5 19 18H5z"/><rect x="5" y="19.5" width="14" height="2" rx="1"/></svg>';
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function count(n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : n <= 10 ? n + ' ' + few : n + ' ' + many; }
  function ahead(ms) { // never more than it was
    var m = Math.floor(ms / 6e4), h = Math.floor(m / 60);
    return h >= 1 ? count(h, 'بساعة', 'بساعتين', 'ساعات', 'ساعة').replace(/^(\d)/, 'بـ$1') : 'بـ' + count(m, '1 دقيقة', '2 دقيقة', 'دقائق', 'دقيقة');
  }
  function since(ms) {
    var m = Math.floor((Date.now() - ms) / (30.44 * DAY)), y = Math.floor(m / 12);
    if (!ms || m < 1) return 'عضو مميز جديد';
    return 'عضو مميز منذ ' + (y ? count(y, 'سنة', 'سنتين', 'سنوات', 'سنة') : count(m, 'شهر', 'شهرين', 'شهور', 'شهرًا'));
  }
  function ending(ms) {
    var d = Math.ceil((ms - Date.now()) / DAY);
    return d <= 1 ? 'ينتهي التصويت خلال ساعات' : 'ينتهي التصويت بعد ' + count(d, 'يوم', 'يومين', 'أيام', 'يومًا');
  }
  function tag(t) { return '<span class="clb-tag">' + CROWN + t + '</span>'; }
  function go(t) { return '<a class="clb-btn" href="/premium/#subscribe">' + t + '</a>'; }

  var css = '.clb{max-width:560px;margin:0 auto;padding:20px 18px;border-radius:18px;background:var(--card);border:1px solid var(--line);color:var(--ink);text-align:right;--ci:#8a5200}' +
    'html.arw-dark .clb{--ci:#f4b352}[data-club]{min-width:0}[data-club=one]:not(:empty){padding:0 20px;margin:0 0 56px}.pm-club:not(:empty){margin-top:46px}' +
    '.clb h2{margin:0;font:900 20px/1.5 Cairo,sans-serif;color:var(--ink)}.clb p{margin:2px 0 0;color:var(--muted);font-size:14.5px;line-height:1.7}' +
    '.clb-tag{display:inline-flex;align-items:center;gap:6px;margin-bottom:8px;padding:4px 12px;border-radius:99px;background:var(--gold-soft);color:var(--ci);font:800 12.5px/1.7 Cairo,sans-serif}' +
    '.clb-btn{display:block;width:100%;margin-top:14px;padding:11px;border:0;border-radius:12px;background:#f2a53c;color:#1e2530;font:800 16px/1.6 Cairo,sans-serif;text-align:center;text-decoration:none;cursor:pointer}' +
    '.clb-btn.is-soft{background:transparent;border:1px solid var(--line);color:var(--ink)}.clb .clb-foot{margin-top:10px;font-size:13px;text-align:center}.clb .clb-foot.is-me{color:var(--ci);font-weight:700}' +
    '.clb-op{position:relative;display:flex;justify-content:space-between;gap:12px;width:100%;margin-top:10px;padding:11px 14px;overflow:hidden;border:1px solid var(--line);border-radius:12px;background:transparent;color:var(--ink);font:800 15px/1.6 Cairo,sans-serif;text-align:right}' +
    'button.clb-op{cursor:pointer}button.clb-op:hover{border-color:#f2a53c}.clb-op:focus-visible,.clb-btn:focus-visible{outline:3px solid var(--teal);outline-offset:2px}.clb-op i{position:absolute;top:0;bottom:0;right:0;background:var(--teal-soft)}.clb-op b,.clb-op span{position:relative}.clb-op b{min-width:0;overflow-wrap:anywhere}' +
    '.clb-op.is-me{border:2px solid #f2a53c}.clb-op.is-me i,.clb-op.is-top i{background:var(--gold-soft)}' +
    '.clb-sh{display:flex;align-items:center;gap:12px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line);color:var(--ink);text-decoration:none}.clb-sh img{flex:none;width:118px;height:68px;object-fit:cover;border-radius:10px;background:#0d1015}.clb-sh b{display:block;font:800 15px/1.6 Cairo,sans-serif}.clb-sh small{color:var(--ci);font-size:13.5px;font-weight:700}' +
    '.clb-mem{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line)}.clb-list{margin-top:10px}.clb-av{flex:none;width:42px;height:42px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:var(--teal-soft);color:var(--teal);font:900 17px Cairo,sans-serif}.clb-av img{width:100%;height:100%;object-fit:cover}' +
    '.clb-mem b{display:flex;align-items:center;gap:6px;color:var(--ci);font:800 16px/1.6 Cairo,sans-serif;overflow-wrap:anywhere}.clb-mem small{color:var(--muted);font-size:13px}.clb-mem.is-you{padding:11px;border:2px dashed #f2a53c;border-radius:12px}.clb-mem.is-you b{color:var(--ink)}.clb-mem.is-you .clb-av{background:var(--gold-soft);color:var(--ci)}' +
    '@media(max-width:360px){.clb-sh img{width:96px;height:56px}}';

  function poll(s) {
    var p = s.poll;
    if (!p) return '';
    var can = premium && !p.closed, win = p.options.filter(function (o) { return o.top; });
    return tag('تصويت المشتركين') + '<h2>' + esc(p.q) + '</h2><p>' + (p.closed ? (win.length > 1 ? 'انتهى التصويت بالتعادل.' : 'انتهى التصويت، وفاز ' + esc(win[0].t) + '.') : 'العرض الأعلى أصواتًا نترجمه أولًا. ' + ending(p.ends) + '.') + '</p>' +
      p.options.map(function (o, i) {
        var me = p.mine === i, cls = 'clb-op' + (me ? ' is-me' : '') + (p.closed && o.top ? ' is-top' : '');
        var inn = '<i style="width:' + o.p + '%"></i><b>' + esc(o.t) + (me ? ' ✓' : '') + '</b><span>' + o.p + '%</span>';
        return can ? '<button type="button" class="' + cls + '" data-vote="' + i + '" aria-pressed="' + me + '">' + inn + '</button>' : '<div class="' + cls + '">' + inn + '</div>';
      }).join('') +
      (p.closed ? '' : can ? '<p class="clb-foot is-me" role="status">' + (p.mine == null ? 'اضغط على العرض الذي تريده' : 'سُجّل صوتك، ويمكنك تغييره حتى نهاية التصويت') + '</p>'
        : go('اشترك وصوّت') + '<p class="clb-foot">النتيجة يراها الجميع، والتصويت للمشتركين</p>');
  }
  function missed(s) {
    if (premium || !s.missed || !s.missed.length) return '';
    return tag('فاتك هذا الأسبوع') + '<h2>شاهدها المشتركون قبلك</h2>' + s.missed.slice(0, 3).map(function (x) {
      return '<a class="clb-sh" href="' + esc(x.u) + '"><img src="' + esc(x.img) + '" alt="" loading="lazy" width="118" height="68"><span><b>' + esc(x.t) + '</b><small>سبقوك إليه ' + ahead(x.pub - x.at) + '</small></span></a>';
    }).join('') + go('اشترك وشاهد العرض القادم أولًا') + '<p class="clb-foot">كل العروض تبقى مجانية للجميع بعد انتهاء العدّاد</p>';
  }
  function pic(m) {
    var p = String(m.pic || ''), src = /^w:[a-z0-9-]+$/.test(p) ? '/avatars/' + p.slice(2) + '.webp' : /^https:\/\//.test(p) ? p : '';
    return '<span class="clb-av" aria-hidden="true">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy">' : esc((String(m.n).trim().match(/\S/) || ['؟'])[0].toUpperCase())) + '</span>';
  }
  function honor(s, home) {
    var list = s.honor || [], me = s.me, can = premium && !(mem && mem.official);
    // a visitor sees the board once there are names on it; a member always, to add theirs
    if (home ? list.length < 3 : !list.length && !can) return '';
    return tag('لوحة الشرف') + '<h2>أعضاؤنا المميزون</h2><p>شكرًا لمن يدعمون الموقع ويبقونه مجانيًا للجميع.</p><div class="clb-list">' +
      list.slice(0, home ? 3 : 12).map(function (m) { return '<div class="clb-mem">' + pic(m) + '<div><b>' + esc(m.n) + ' ' + CROWN + '</b><small>' + since(m.since) + '</small></div></div>'; }).join('') + '</div>' +
      (premium ? '' : '<div class="clb-mem is-you"><span class="clb-av" aria-hidden="true">؟</span><div><b>مكانك هنا</b><small>يظهر اسمك باللون الذهبي بعد تفعيل عضويتك</small></div></div>' + go('اشترك وأضف اسمك')) +
      (can && me ? '<button type="button" class="clb-btn' + (me.honor ? ' is-soft' : '') + '" data-honor="' + (me.honor ? 0 : 1) + '">' + (me.honor ? 'أخفِ اسمي من اللوحة' : 'أضف اسمي إلى اللوحة') + '</button><p class="clb-foot" role="status">' + (me.honor ? 'اسمك ظاهر للجميع في لوحة الشرف' : 'لا يظهر اسمك إلا بموافقتك، ويمكنك إخفاؤه في أي وقت') + '</p>' : '');
  }

  function json(path, body) {
    var h = {};
    if (session) h.Authorization = 'Bearer ' + session.token;
    if (body) h['Content-Type'] = 'application/json';
    return fetch(API + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, credentials: 'omit' }).then(function (r) { return r.json(); });
  }
  var state = null, wait = null;
  function load() {
    if (wait) return wait;
    var club = null;
    // a visitor's answer is the same on every page: kept five minutes in the tab
    if (!session) try { club = JSON.parse(sessionStorage.getItem('arw-club') || 'null'); if (club && Date.now() - club.at > 3e5) club = null; } catch (e) {}
    var a = club ? Promise.resolve(club.d) : json('/premium/club').then(function (d) {
      if (d && d.ok && !session) try { sessionStorage.setItem('arw-club', JSON.stringify({ at: Date.now(), d: d })); } catch (e) {}
      return d && d.ok ? d : {};
    }).catch(function () { return {}; });
    var b = premium ? Promise.resolve([]) : fetch('/premium/missed.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
    wait = Promise.all([a, b]).then(function (r) {
      var now = Date.now();
      state = r[0];
      // the worker knows the membership now; what the browser kept may be old
      if (state.me) premium = state.me.premium;
      state.missed = (r[1] || []).filter(function (x) { return x.pub <= now && x.pub > now - 7 * DAY && x.pub - x.at >= 18e5; });
      return state;
    });
    return wait;
  }
  var CARDS = { poll: poll, missed: missed, honor: honor };
  function draw(slot) {
    var kind = slot.getAttribute('data-club'), out = '';
    if (kind === 'one') {
      var pick = slot._kind ? [slot._kind] : ['missed', 'poll', 'honor'].filter(function (k) { return (k !== 'honor' || !premium) && CARDS[k](state, true); });
      if (!pick.length) return;
      if (!slot._kind) {
        var n = 0; try { n = Number(localStorage.getItem('arw-club-n')) || 0; localStorage.setItem('arw-club-n', String((n + 1) % 60)); } catch (e) {}
        slot._kind = pick[n % pick.length];
      }
      out = CARDS[slot._kind](state, true);
    } else out = CARDS[kind] ? CARDS[kind](state) : '';
    slot.innerHTML = out ? '<section class="clb" aria-label="العضوية المميزة">' + out + '</section>' : '';
  }
  function send(path, body, box) {
    var keep = state.missed;
    [].forEach.call(box.querySelectorAll('button'), function (b) { b.disabled = true; });
    json(path, body).then(function (d) {
      if (d && d.ok) { state = d; state.missed = keep; if (d.me) premium = d.me.premium; slots.forEach(function (s) { if (s.innerHTML) draw(s); }); return; }
      fail(box, (d && d.error) || 'تعذر الإرسال، حاول مرة أخرى.');
    }).catch(function () { fail(box, 'تعذر الاتصال، حاول مرة أخرى.'); });
  }
  function fail(box, text) {
    [].forEach.call(box.querySelectorAll('button'), function (b) { b.disabled = false; });
    var f = box.querySelector('.clb-foot'); if (f) f.textContent = text;
  }
  function open(slot) {
    if (slot._on) return; slot._on = true;
    load().then(function () {
      if (!document.getElementById('clb-css')) { var st = document.createElement('style'); st.id = 'clb-css'; st.textContent = css; document.head.appendChild(st); }
      draw(slot);
      if (location.hash === '#' + slot.id && slot.innerHTML) slot.scrollIntoView({ block: 'center' });
    });
    slot.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-vote],[data-honor]');
      if (!b || b.disabled) return;
      if (b.hasAttribute('data-vote')) { var c = Number(b.getAttribute('data-vote')); if (state.poll && c !== state.poll.mine) send('/premium/vote', { poll: state.poll.id, choice: c }, slot); }
      else send('/premium/honor', { on: b.getAttribute('data-honor') === '1' }, slot);
    });
  }
  if (link) load().then(function () { if ((state.honor || []).length || (premium && !(mem && mem.official))) link.hidden = false; });
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); open(x.target); } }); }, { rootMargin: '700px 0px' }) : null;
  slots.forEach(function (s) { if (!io || location.hash === '#' + s.id) open(s); else io.observe(s); });
})();
