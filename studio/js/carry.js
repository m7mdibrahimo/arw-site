// Carry a row of a list to its new place with the mouse or a finger, the way «المثبت في الرئيسية» does it
// (views/tools.js): a copy of the card follows the pointer over the whole page, the other rows slide aside to show
// where it will land, the page scrolls on its own near the top/bottom edge, and on release the card glides into place.
// Mouse: press and move. Finger: press and hold a moment, then move (a quick swipe scrolls).
// Each row is a `.pin-row` with `data-row` = its place before the move; onDrop gets the new order of those places.
import { $$ } from './ui.js';

export function carryRows(box, onDrop) {
  $$('.pin-row', box).forEach(row => row.onpointerdown = (e) => {
    if (e.button > 0 || e.target.closest('button, input, a, label')) return;
    const startX = e.clientX, startY = e.clientY;
    let px = startX, py = startY, dragging = false, ghost = null, offX = 0, offY = 0, raf = 0, holdTimer = 0;
    const touch = e.pointerType === 'touch';
    const cleanup = () => {
      clearTimeout(holdTimer); cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.removeEventListener('touchmove', blockScroll);
    };
    const blockScroll = (ev) => { if (dragging) ev.preventDefault(); };
    // Slide the rows between their old and new places (FLIP)
    const slide = (change) => {
      const rows = $$('.pin-row', box).filter(r => r !== row);
      const before = new Map(rows.map(r => [r, r.getBoundingClientRect().top]));
      change();
      for (const r of rows) {
        const dy = before.get(r) - r.getBoundingClientRect().top;
        if (!dy) continue;
        r.style.transition = 'none'; r.style.transform = `translateY(${dy}px)`;
        requestAnimationFrame(() => { r.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)'; r.style.transform = ''; });
      }
    };
    const start = () => {
      dragging = true;
      const r = row.getBoundingClientRect();
      offX = px - r.left; offY = py - r.top;
      ghost = row.cloneNode(true);
      ghost.classList.add('pin-ghost');
      Object.assign(ghost.style, { width: `${r.width}px`, left: `${r.left}px`, top: `${r.top}px` });
      document.body.appendChild(ghost);
      row.classList.add('pin-slot');
      document.body.classList.add('pin-carrying');
      if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
      const tick = () => {
        ghost.style.left = `${px - offX}px`; ghost.style.top = `${py - offY}px`;
        // Where would it land? Between the rows whose middles the pointer lies between.
        const others = $$('.pin-row', box).filter(x => x !== row);
        const after = others.find(x => { const b = x.getBoundingClientRect(); return py < b.top + b.height / 2; });
        if ((after || null) !== row.nextElementSibling || (!after && box.lastElementChild !== row)) {
          slide(() => (after ? box.insertBefore(row, after) : box.appendChild(row)));
        }
        // Near the edge of the window: scroll along
        const edge = 80, vh = window.innerHeight;
        if (py < edge) window.scrollBy(0, -Math.ceil((edge - py) / 6));
        else if (py > vh - edge) window.scrollBy(0, Math.ceil((py - (vh - edge)) / 6));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const onMove = (ev) => {
      px = ev.clientX; py = ev.clientY;
      if (dragging) return;
      const far = Math.hypot(px - startX, py - startY) > 6;
      if (touch) { if (far) cleanup(); } // moved before the hold: the finger wants to scroll
      else if (far) start();
    };
    const onUp = () => {
      cleanup();
      if (!dragging) return;
      dragging = false;
      document.body.classList.remove('pin-carrying');
      // Glide the card into its new slot, then hand over the new order
      const target = row.getBoundingClientRect();
      ghost.style.transition = 'left .2s ease, top .2s ease, transform .2s ease, box-shadow .2s ease';
      ghost.classList.add('landing');
      ghost.style.left = `${target.left}px`; ghost.style.top = `${target.top}px`;
      setTimeout(() => {
        ghost.remove();
        row.classList.remove('pin-slot');
        onDrop($$('.pin-row', box).map(r => +r.dataset.row));
      }, 210);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.addEventListener('touchmove', blockScroll, { passive: false });
    if (touch) holdTimer = setTimeout(start, 280);
  });
}
