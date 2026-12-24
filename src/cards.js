// Model card, project deck and skill filter.
export function initCards() {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Model card: follows the cursor a little, turns over on press */
  const mc = $('#mc');
  mc.addEventListener('click', () => mc.setAttribute('aria-pressed', String(mc.getAttribute('aria-pressed') !== 'true')));
  const back = $('.mc-back'), front = $('.mc-front');
  const sync = () => { const on = mc.getAttribute('aria-pressed') === 'true'; back.setAttribute('aria-hidden', String(!on)); front.setAttribute('aria-hidden', String(on)); };
  sync(); mc.addEventListener('click', sync);
  if (!calm && matchMedia('(hover:hover)').matches) {
    const zone = $('.mc-stage'), inner = $('.mc-in');
    zone.addEventListener('pointermove', (e) => {
      const r = zone.getBoundingClientRect();
      inner.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 22}deg`);
      inner.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 14}deg`);
    });
    zone.addEventListener('pointerleave', () => { inner.style.removeProperty('--ry'); inner.style.removeProperty('--rx'); });
  }

  /* Project deck */
  const deck = $('#deck'), items = $$('li', deck), dots = $$('[data-dot]', deck);
  let at = 0;
  function show(i) {
    const n = items.length; at = (i + n) % n;
    items.forEach((li, k) => {
      let o = k - at; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
      li.style.setProperty('--o', o); li.style.setProperty('--a', Math.abs(o));
      $('a', li).tabIndex = o ? -1 : 0; li.setAttribute('aria-hidden', String(!!o));
    });
    dots.forEach((d, k) => (k === at ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
  }
  show(0);
  $$('[data-go]', deck).forEach((b) => b.addEventListener('click', () => show(at + +b.dataset.go)));
  dots.forEach((d) => d.addEventListener('click', () => show(+d.dataset.dot)));
  deck.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
  let x0 = null, moved = false;
  const list = $('ul', deck);
  list.addEventListener('pointerdown', (e) => { x0 = e.clientX; moved = false; });
  addEventListener('pointerup', (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 40) { moved = true; show(at + (d < 0 ? 1 : -1)); } });
  list.addEventListener('dragstart', (e) => e.preventDefault());
  list.addEventListener('click', (e) => {
    const li = e.target.closest('li'); if (!li) return;
    const k = items.indexOf(li);
    if (moved || k !== at) { e.preventDefault(); e.stopPropagation(); if (!moved) show(k); moved = false; }
  });

  /* Skill filter */
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('.tiles li').forEach((li) => { li.hidden = b.dataset.filter !== 'all' && li.dataset.g !== b.dataset.filter; });
  }));
}
