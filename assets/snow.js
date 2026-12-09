// Falling snow for winter and the new year (owner 2026-12-09: «تاثير تلج متساقط انيشيمشن طريف خفيف لطيف ينفع في
// وضع الدارك والايت علي الموقع كله»). Light on purpose: a few dozen soft flakes on one canvas that never takes a tap,
// over the page's cards and pictures but under the header, the menus, the ads in the corner and every box; white,
// with a pale blue-grey edge on the light pages so they show on the cream as on a dark picture, followed as the
// visitor switches. Only between 1 December and 20 January, never for a visitor whose device asks for less
// motion, never in the studio, and still while the tab is in the background (the browser stops the frames).
(function () {
  'use strict';
  var D = document, W = window;
  if (!W.requestAnimationFrame || !D.createElement('canvas').getContext) return;
  var now = new Date(), m = now.getMonth(), d = now.getDate();
  if (!(m === 11 || (m === 0 && d <= 20))) return;
  if (/^\/studio(\/|$)/.test(location.pathname)) return;
  if (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var c = D.createElement('canvas'), x = c.getContext('2d');
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:850';
  var w = 0, h = 0, r = 1, flakes = [], dark = false, tick = 0, last = 0;

  function count() { return Math.max(16, Math.min(42, Math.round(w / 40))); }
  function flake(top) {
    var s = Math.random();
    return {
      x: Math.random() * w,
      y: top ? Math.random() * h : -10,
      r: 1.2 + s * 2.6,             // bigger flakes …
      v: 0.25 + s * 0.6,            // … fall a little faster, as if nearer
      a: Math.random() * 6.283,     // where in its sway it is
      s: 0.004 + Math.random() * 0.01,
      o: 0.35 + s * 0.45
    };
  }
  function size() {
    r = Math.min(W.devicePixelRatio || 1, 1.5);
    w = W.innerWidth; h = W.innerHeight;
    c.width = Math.round(w * r); c.height = Math.round(h * r);
    x.setTransform(r, 0, 0, r, 0, 0);
    var n = count();
    while (flakes.length < n) flakes.push(flake(true));
    flakes.length = n;
  }
  function frame(t) {
    var dt = last ? Math.min((t - last) / 16.7, 3) : 1; last = t;
    if (++tick % 30 === 1) dark = D.documentElement.classList.contains('arw-dark');
    x.clearRect(0, 0, w, h);
    x.lineWidth = 1;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.a += f.s * dt;
      f.y += f.v * dt;
      f.x += Math.sin(f.a) * 0.35 * dt;
      if (f.y > h + 10 || f.x < -10 || f.x > w + 10) { flakes[i] = flake(false); continue; }
      x.beginPath();
      x.arc(f.x, f.y, f.r, 0, 6.283);
      x.fillStyle = 'rgba(255,255,255,' + f.o + ')';
      x.fill();
      if (!dark) { x.strokeStyle = 'rgba(120,150,185,' + (f.o * 0.8) + ')'; x.stroke(); }
    }
    W.requestAnimationFrame(frame);
  }
  function go() {
    D.body.appendChild(c);
    size();
    W.addEventListener('resize', size);
    W.requestAnimationFrame(frame);
  }
  if (D.readyState === 'complete') setTimeout(go, 300); else W.addEventListener('load', function () { setTimeout(go, 300); });
})();
