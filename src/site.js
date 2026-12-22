import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initWave } from './wave.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hover = matchMedia('(hover: hover)').matches;
const params = new URLSearchParams(location.search);
const VERSION = new URL(document.currentScript.src).search; // same cache key as this file
let stage = null;

/* Smooth scrolling (native for touch and reduced motion) */
let lenis = null;
if (!reduced && hover) {
  lenis = new Lenis({ lerp: 0.12 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
function goTo(el, focus = true) {
  // Sections carry generous top padding; land on their content instead of the empty space.
  const pad = parseFloat(getComputedStyle(el.id === 'projects' ? $('.head', el) : el).paddingTop) || 0;
  const offset = el.id === 'home' ? 0 : el.closest('article') && pad < 60 ? -90 : pad - 110;
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.2, force: true });
  else scrollTo({ top: el.getBoundingClientRect().top + scrollY + offset, behavior: reduced ? 'auto' : 'smooth' });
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
  closeMenu();
  history.pushState(null, '', a.hash);
  goTo(el);
});
addEventListener('popstate', () => goTo((location.hash && document.getElementById(location.hash.slice(1))) || $('#home'), false));

/* Theme: light unless the visitor chose dark */
const themeBtn = $('#theme');
function applyTheme(t, save) {
  const dark = t === 'dark';
  root.dataset.theme = t;
  themeBtn.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
  $('use', themeBtn).setAttribute('href', dark ? '#i-sun' : '#i-moon');
  $('meta[name=theme-color]').content = dark ? '#171c30' : '#f7f8fc';
  stage?.setDark(dark);
  if (root.classList.contains('no-3d')) setStills();
  if (save) try { localStorage.setItem('theme', t); } catch { /* private mode: the choice lasts for this visit */ }
}
applyTheme(root.dataset.theme, false);
themeBtn.addEventListener('click', () => applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));

/* Menu */
const menu = $('#menu'), nav = $('#nav');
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
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menu.focus(); } });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.top')) closeMenu(); });

const links = $$('#nav a'), sections = links.map((a) => document.getElementById(a.hash.slice(1)));
function onScroll() {
  $('.top').classList.toggle('solid', scrollY > 30);
  let current = -1;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = i; });
  if (scrollY > 100 && scrollY + innerHeight >= root.scrollHeight - 4) current = links.length - 1;
  links.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* Audio lab */
const press = (sel, btn) => $$(sel).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
const VERDICT = [
  ['17%', 'Authentic, low risk. The harmonics drift like a real voice.'],
  ['84%', 'Synthetic, high risk. Harmonics and timing are too regular.'],
  ['50%', 'Uncertain. The signal falls inside the abstention band.'],
];
const mark = $('#band-mark'), verdict = $('#verdict'), note = $('#lab-note'), mic = $('#mic');
const NOTE = note.textContent;
const wave = initWave($('#wave'), reduced);
$$('[data-clip]').forEach((b) => b.addEventListener('click', () => {
  const i = +b.dataset.clip;
  stopMic();
  press('[data-clip],#mic', b);
  mark.style.opacity = 1; mark.style.left = VERDICT[i][0];
  verdict.textContent = VERDICT[i][1]; note.textContent = NOTE;
  wave.set(i);
  stage?.setClip(i);
}));

/* Microphone: only after a click, analysed locally, never recorded or sent */
let session = null;
function stopMic() {
  if (!session) return;
  session.stream.getTracks().forEach((t) => t.stop());
  session.ctx.close();
  session = null;
  stage?.setMic(null);
}
mic.addEventListener('click', async () => {
  if (session) return $('[data-clip="0"]').click();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.55;
    ctx.createMediaStreamSource(stream).connect(analyser);
    session = { stream, ctx };
    stage.setMic({ analyser, bins: new Uint8Array(analyser.frequencyBinCount), rate: ctx.sampleRate });
    wave.live(analyser);
    press('[data-clip],#mic', mic);
    mark.style.opacity = 0;
    verdict.textContent = 'Listening. Speak and watch your voice become a landscape.';
    note.textContent = 'Live spectrogram only, with no classification. Audio stays in your browser.';
  } catch {
    note.textContent = 'The microphone is blocked. Allow it in your browser’s site settings, then try again.';
  }
});
if (!reduced) ScrollTrigger.create({ trigger: '#audio figure', start: 'top bottom', end: 'bottom top', onLeave: () => session && $('[data-clip="0"]').click(), onLeaveBack: () => session && $('[data-clip="0"]').click() });

$$('[data-fraud]').forEach((b) => b.addEventListener('click', () => { press('[data-fraud]', b); stage?.setFraud(+b.dataset.fraud); }));
$$('[data-question]').forEach((b) => b.addEventListener('click', () => {
  press('[data-question]', b);
  stage?.setQuestion(+b.dataset.question);
  $('#rag-answer').textContent = b.dataset.answer;
}));
$$('[data-cluster]').forEach((b) => b.addEventListener('click', () => { press('[data-cluster]', b); stage?.setFocus(+b.dataset.cluster); }));

/* Project details */
const dialogs = $$('dialog');
let opener = null;
function openDialog(d, dir = 0) {
  d.showModal();
  d.scrollTop = 0;
  lenis?.stop();
  if (!reduced) gsap.fromTo(d, dir ? { x: 30 * dir, opacity: 0 } : { y: 26, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.32, ease: 'power3.out', clearProps: 'all' });
}
$$('[data-open]').forEach((b) => b.addEventListener('click', () => { opener = b; openDialog(document.getElementById(`d-${b.dataset.open}`)); }));
dialogs.forEach((d, i) => {
  d.setAttribute('data-lenis-prevent', '');
  d.addEventListener('close', () => { if (!dialogs.some((x) => x.open)) { lenis?.start(); opener?.focus({ preventScroll: true }); } });
  d.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (step) {
      const dir = +step.dataset.step, next = dialogs[(i + dir + dialogs.length) % dialogs.length];
      d.close(); openDialog(next, dir); $(`[data-step="${dir}"]`, next).focus({ preventScroll: true });
    } else if (e.target === d || e.target.closest('[data-close]')) d.close();
  });
});

/* Credly: only public pages count. See data/credly.js */
(function credly() {
  const { profileUrl = '', badges = [] } = window.CREDLY || {};
  const isPublic = (u) => /^https:\/\/www\.credly\.com\/(users|badges)\/[\w.-]+/.test(u || '');
  const real = badges.filter((b) => b.title && b.issuer && isPublic(b.url));
  if (isPublic(profileUrl)) for (const id of ['#credly-all', '#credly-link']) { $(id).href = profileUrl; $(id).hidden = false; }
  if (!real.length) return;
  $('#cred-t').textContent = 'Verified Credentials & Achievements';
  const list = $('.creds');
  const line = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  for (const b of real) {
    const li = document.createElement('li'), a = document.createElement('a');
    li.className = 'cred badge';
    a.href = b.url; a.target = '_blank'; a.rel = 'noopener';
    if (b.image) { const img = new Image(110, 110); img.src = b.image; img.alt = ''; img.loading = 'lazy'; img.onerror = () => { img.style.visibility = 'hidden'; }; a.append(img); }
    a.append(line('h3', b.title), line('span', b.issuer));
    const dates = [b.issued && `Issued ${b.issued}`, b.expires && `Expires ${b.expires}`].filter(Boolean).join('. ');
    if (dates) a.append(line('span', dates, 'fine'));
    if (b.skills?.length) a.append(line('span', b.skills.join(', '), 'fine'));
    a.append(line('span', 'Verify on Credly', 'verify'));
    li.append(a);
    const plain = b.replaces && $(`[data-cred="${b.replaces}"]`);
    if (plain) plain.replaceWith(li); else list.append(li);
  }
})();

/* Motion: one move per moment, all optional */
if (!reduced) {
  gsap.from('h1 span', { yPercent: 28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, clearProps: 'all' });
  const px = () => Math.max(18, innerWidth * 0.05);
  const audio = $('#audio');
  const inset = (p) => { audio.style.setProperty('--inset', `${(px() * (1 - p)).toFixed(1)}px`); audio.style.setProperty('--round', `${(36 * (1 - p)).toFixed(1)}px`); };
  ScrollTrigger.create({ trigger: audio, start: 'top 90%', end: 'top 15%', onUpdate: (s) => inset(s.progress), onRefresh: (s) => inset(s.progress) });
  const rail = $('.rail');
  ScrollTrigger.create({ trigger: '.line', start: 'top 60%', end: 'bottom 65%', onUpdate: (s) => rail.style.setProperty('--p', s.progress), onRefresh: (s) => rail.style.setProperty('--p', s.progress) });
  $$('.bar').forEach((b) => gsap.from($('i', b), { scaleX: 0, transformOrigin: 'left', duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 90%', once: true } }));
  gsap.from('.creds .cred', { y: 34, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, clearProps: 'all', scrollTrigger: { trigger: '.creds', start: 'top 82%', once: true } });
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

/* 3D, loaded after the page is readable. Still images take over without WebGL. */
const STILL_CHOICE = { terrain: 'clip', meters: 'fraud', papers: 'question', skills: 'cluster' };
function setStills() {
  const theme = root.dataset.theme;
  $$('.view').forEach((v) => {
    // Views with buttons have one still per choice, so the picture always matches the text.
    const kind = v.dataset.view, by = STILL_CHOICE[kind];
    const i = by ? +($(`[data-${by}][aria-pressed="true"]`)?.dataset[by] ?? 0) : 0;
    const name = `${kind}${i || ''}-${kind === 'terrain' ? 'dark' : theme}`;
    v.style.setProperty('--still', `url("${new URL(`assets/stills/${name}.webp`, document.baseURI)}")`);
  });
}
function fallback() {
  stopMic();
  stage = null;
  root.classList.add('no-3d');
  mic.hidden = true;
  setStills();
  document.addEventListener('click', (e) => { if (e.target.closest('[data-clip],[data-fraud],[data-question],[data-cluster]')) setStills(); });
}
function hasWebGL() {
  if (params.has('no3d')) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch { return false; }
}
function load3D() {
  if (!hasWebGL()) return fallback();
  const s = document.createElement('script');
  s.src = `js/scenes.js${VERSION}`;
  s.onerror = fallback;
  s.onload = () => {
    try {
      stage = window.DoniaScenes.start($$('.view'), { reduced, dark: root.dataset.theme === 'dark', onLost: fallback });
      if (navigator.mediaDevices?.getUserMedia && !reduced) mic.hidden = false;
      window.__stage = stage;
    } catch (err) { console.warn('3D unavailable, showing still images.', err); fallback(); }
  };
  document.head.append(s);
}
if (document.readyState === 'complete') load3D(); else addEventListener('load', load3D);
document.fonts?.ready.then(() => ScrollTrigger.refresh());
