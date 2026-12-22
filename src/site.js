import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initWave } from './wave.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
let stage = null;

/* Smooth scrolling (skipped for reduced motion and touch, where native is better) */
let lenis = null;
if (!reduced && matchMedia('(hover: hover)').matches) {
  lenis = new Lenis({ lerp: 0.12 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const HEADER = 84;
function goTo(el, focus = true) {
  // Project scenes read best with the panel centred, so aim for the panel, not the section edge.
  const panel = innerWidth >= 900 && el.classList.contains('stage') ? $('.panel', el) : null;
  let offset = -HEADER;
  if (el.id === 'home') offset = 0;
  if (panel) offset = -Math.max(HEADER, (innerHeight - panel.offsetHeight) / 2);
  const target = panel || el;
  if (lenis) lenis.scrollTo(target, { offset, duration: 1.3, force: true });
  else scrollTo({ top: target.getBoundingClientRect().top + scrollY + offset, behavior: reduced ? 'auto' : 'smooth' });
  if (focus) {
    if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey) return;
  const el = document.getElementById(a.hash.slice(1));
  if (!el) return;
  e.preventDefault();
  if (el.closest('[data-kind][hidden]') || el.hidden) setFilter('all');
  closeMenu();
  history.pushState(null, '', a.hash);
  goTo(el);
});
addEventListener('popstate', () => { const el = location.hash && $(location.hash); goTo(el || $('#home'), false); });

/* Menu */
const menu = $('.menu'), nav = $('#nav');
function closeMenu() {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  $('use', menu).setAttribute('href', '#i-menu');
}
menu.addEventListener('click', () => {
  if (nav.classList.contains('open')) return closeMenu();
  nav.classList.add('open');
  menu.setAttribute('aria-expanded', 'true');
  $('use', menu).setAttribute('href', '#i-x');
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); }
});
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.top')) closeMenu(); });

/* Scroll position drives the 3D scene, the header and the current nav item */
let triggers = [];
function currentScenes() {
  // On narrow screens a scene shows through its window, so it is the section itself that matters.
  return $$('[data-scene]').filter((el) => !el.hidden);
}
function buildRoute() {
  triggers.forEach((t) => t.kill());
  const els = currentScenes();
  const parts = els.map(() => 0);
  const push = () => stage && stage.setPos(parts.reduce((a, b) => a + b, 0) - 1);
  parts[0] = 1;
  triggers = els.slice(1).map((el, i) =>
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', end: 'top 28%',
      onUpdate: (s) => { parts[i + 1] = s.progress; push(); },
      onRefresh: (s) => { parts[i + 1] = s.progress; push(); },
    }),
  );
  if (stage) stage.setRoute(els.map((el) => el.dataset.scene));
  push();
}
const top = $('.top'), links = $$('#nav a');
const sections = links.map((a) => $(a.hash));
function onScroll() {
  top.classList.toggle('solid', scrollY > 40);
  let current = -1;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) current = i; });
  if (scrollY + innerHeight >= root.scrollHeight - 4) current = links.length - 1;
  links.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
}
addEventListener('scroll', onScroll, { passive: true });

/* Project filter */
function setFilter(kind) {
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === kind)));
  let shown = 0;
  $$('.stage[data-kind]').forEach((el) => {
    el.hidden = kind !== 'all' && !el.dataset.kind.split(' ').includes(kind);
    if (!el.hidden) shown++;
  });
  $('#filter-status').textContent = `${shown} project${shown === 1 ? '' : 's'} shown`;
  buildRoute();
  ScrollTrigger.refresh();
  onScroll();
}
$$('[data-filter]').forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.filter)));

/* Segmented controls that talk to the 3D scene */
const press = (sel, btn) => $$(sel).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
const VERDICT = [
  ['17%', 'Authentic: the harmonics drift like a real voice.'],
  ['84%', 'Synthetic: harmonics and timing are too regular.'],
  ['50%', 'Uncertain: too close to call, so it abstains.'],
];
const wave = initWave($('#wave'), reduced);
$$('[data-clip]').forEach((b) => b.addEventListener('click', () => {
  const i = +b.dataset.clip;
  press('[data-clip]', b);
  $('#band-mark').style.left = VERDICT[i][0];
  $('#verdict').textContent = VERDICT[i][1];
  wave.set(i);
  stage?.setClip(i);
}));
$$('[data-fraud]').forEach((b) => b.addEventListener('click', () => {
  press('[data-fraud]', b);
  stage?.setFraud(+b.dataset.fraud);
}));
$$('[data-cluster]').forEach((d) => d.addEventListener('toggle', () => {
  if (d.open) {
    // Browsers without exclusive <details name> need the others closed by hand.
    $$('[data-cluster]').forEach((o) => { if (o !== d) o.open = false; });
    stage?.setFocus(+d.dataset.cluster);
  }
  ScrollTrigger.refresh();
}));

/* Project details */
$$('[data-open]').forEach((b) => b.addEventListener('click', () => {
  const d = document.getElementById(b.dataset.open);
  d.showModal();
  d.scrollTop = 0;
  lenis?.stop();
  if (!reduced) gsap.fromTo(d, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.32, ease: 'power3.out', clearProps: 'all' });
}));
$$('dialog').forEach((d) => {
  d.setAttribute('data-lenis-prevent', '');
  d.addEventListener('close', () => lenis?.start());
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
});

/* Tilt */
if (!reduced && matchMedia('(hover: hover) and (min-width: 900px)').matches) {
  $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 5).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 4).toFixed(2)}deg`);
    });
    el.addEventListener('pointerleave', () => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
  });
  gsap.from('.tl-track i', {
    scaleX: 0, duration: 0.9, ease: 'power3.out', stagger: 0.05,
    scrollTrigger: { trigger: '.timeline', start: 'top 75%', once: true },
  });
}

/* Contact */
$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('donia.mabrouk@outlook.com');
    $('#copy-note').textContent = 'Copied';
  } catch { $('#copy-note').textContent = 'Select the address to copy it'; }
  setTimeout(() => { $('#copy-note').textContent = ''; }, 2500);
});
const form = $('#compose');
const RULES = { name: 'Enter your name.', message: 'Write a short message first.' };
form.addEventListener('submit', (e) => {
  e.preventDefault();
  let first = null;
  for (const [k, text] of Object.entries(RULES)) {
    const f = form.elements[k], bad = !f.value.trim();
    f.setAttribute('aria-invalid', String(bad));
    document.getElementById(f.getAttribute('aria-describedby')).textContent = bad ? text : '';
    if (bad && !first) first = f;
  }
  if (first) return first.focus();
  const v = (k) => form.elements[k].value.trim();
  const org = v('company');
  const url = `mailto:donia.mabrouk@outlook.com?subject=${encodeURIComponent(`Message from ${v('name')}${org ? `, ${org}` : ''}`)}&body=${encodeURIComponent(`${v('message')}\n\n${v('name')}${org ? `\n${org}` : ''}`)}`;
  $('#compose-note').textContent = 'Your email app should now show the draft. If nothing opened, write to donia.mabrouk@outlook.com.';
  location.href = url;
});
form.addEventListener('input', (e) => {
  if (!RULES[e.target.name] || !e.target.value.trim()) return;
  e.target.setAttribute('aria-invalid', 'false');
  document.getElementById(e.target.getAttribute('aria-describedby')).textContent = '';
});

/* Microphone: only after a click, never recorded, never sent */
const mic = $('#mic'), note = $('#mic-note');
const NOTE = note.textContent;
let session = null;
function stopMic() {
  if (!session) return;
  session.stream.getTracks().forEach((t) => t.stop());
  session.ctx.close();
  session = null;
  stage?.setMic(null);
  mic.setAttribute('aria-pressed', 'false');
  $('span', mic).textContent = 'Speak to the sphere';
  $('use', mic).setAttribute('href', '#i-mic');
  note.textContent = NOTE;
}
mic.addEventListener('click', async () => {
  if (session) return stopMic();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.55;
    ctx.createMediaStreamSource(stream).connect(analyser);
    session = { stream, ctx };
    stage.setMic({ analyser, bins: new Uint8Array(analyser.frequencyBinCount), rate: ctx.sampleRate });
    mic.setAttribute('aria-pressed', 'true');
    $('span', mic).textContent = 'Stop listening';
    $('use', mic).setAttribute('href', '#i-mic-off');
    note.textContent = 'Listening. Say something and watch your voice travel around the sphere.';
  } catch {
    note.textContent = 'The microphone is blocked. Allow it in your browser’s site settings, then try again.';
  }
});
ScrollTrigger.create({ trigger: '#home', start: 'top top', end: 'bottom 30%', onLeave: stopMic });

/* 3D stage, loaded after the page is readable. Still images take over without WebGL. */
const STILLS = ['sphere', 'terrain', 'customers', 'shelves', 'face', 'network'];
function fallback() {
  stopMic();
  stage = null;
  root.classList.add('no-3d');
  $('.listen').hidden = true;
  $$('[data-scene]').forEach((el) => {
    if (!STILLS.includes(el.dataset.scene)) return;
    el.dataset.still = '';
    // Absolute, because a url() held in a custom property would resolve against the stylesheet.
    el.style.setProperty('--still', `url("${new URL(`assets/stills/${el.dataset.scene}.webp`, document.baseURI)}")`);
  });
}
function hasWebGL() {
  if (params.has('no3d')) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
function load3D() {
  if (!hasWebGL()) return fallback();
  const s = document.createElement('script');
  s.src = 'js/scenes.js';
  s.onerror = fallback;
  s.onload = () => {
    try {
      const canvas = $('#stage');
      stage = window.DoniaScenes.start(canvas, { reduced, labels: $('#labels'), onLost: fallback });
      canvas.classList.add('on');
      const open = $('[data-cluster][open]');
      if (open) stage.setFocus(+open.dataset.cluster);
      if (navigator.mediaDevices?.getUserMedia && !reduced) $('.listen').hidden = false;
      buildRoute();
      ScrollTrigger.refresh();
      window.__stage = stage;
    } catch (err) { console.warn('3D scene unavailable, showing stills.', err); fallback(); }
  };
  document.head.append(s);
}

buildRoute();
onScroll();
load3D();
document.fonts?.ready.then(() => ScrollTrigger.refresh());
