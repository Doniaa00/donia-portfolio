// Bar layouts for the project and skill scenes. Every layout is built square to the page: x runs
// along the text grid, so the edges of a scene meet the edges of its frame and labels line up.
// Each bar fills two RGBA texels: [x, y, z, height] and [axis x, y, z, tag].
import { CLUSTERS } from './skills.js';
import { PAPER_CHUNKS, METERS } from './project-data.js';

const TAU = Math.PI * 2;
export const WIDTH = 3.2; // world width of every full-frame scene

let seed = 7;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const EMPTY = [0, 0, 0, 0, 0, 1, 0, 0];
const pad = (pts, n) => { while (pts.length < n) pts.push(EMPTY); return pts.slice(0, n); };

function terrain(n) {
  const cols = Math.round(Math.sqrt(n * 1.95)), rows = Math.floor(n / cols), pts = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    pts.push([((c + 0.5) / cols - 0.5) * WIDTH, 0, (0.5 - (r + 0.5) / rows) * 1.7, 0.01, 0, 1, 0, 0]);
  return pad(pts, n);
}

// Two blocks sized by number of clients, each lit at its real fraud rate.
export const METER_GAP = 0.07;
function meters(n) {
  const depth = 1.5, total = METERS[0].clients + METERS[1].clients, usable = WIDTH - METER_GAP;
  const s = Math.sqrt((usable * depth) / n) * 1.012;
  const rows = Math.floor(depth / s), pts = [];
  let x0 = -WIDTH / 2;
  for (const m of METERS) {
    const w = (usable * m.clients) / total, cols = Math.round(w / s);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const hit = rand() < m.rate;
      pts.push([x0 + ((c + 0.5) / cols) * w, 0, ((r + 0.5) / rows - 0.5) * depth, hit ? 0.26 + 0.08 * rand() : 0.03, 0, 1, 0, hit ? 1 : 0]);
    }
    x0 += w + METER_GAP;
  }
  return pad(pts, n);
}

// One tower per paper, one tile per chunk, three tiles to a layer.
function papers(n) {
  const pts = [], step = WIDTH / PAPER_CHUNKS.length;
  PAPER_CHUNKS.forEach((count, p) => {
    for (let i = 0; i < count; i++)
      pts.push([(p + 0.5) * step - WIDTH / 2, Math.floor(i / 3) * 0.036, (1 - (i % 3)) * step * 0.98, 0.031, 0, 1, 0, p + 1]);
  });
  return pad(pts, n);
}

function shelves(n) {
  const levels = 6, cols = Math.round(Math.sqrt(n * 1.55)), rows = Math.floor(n / cols), per = Math.floor(rows / levels), pts = [];
  const H = 1.9, gap = 0.075, step = (H - gap * (levels - 1)) / (levels * per);
  for (let l = 0; l < levels; l++) for (let r = 0; r < per; r++) for (let c = 0; c < cols; c++) {
    const u = (c + 0.5) / cols;
    const stock = 0.42 + 0.3 * Math.sin(u * 7 + l * 2.1) + 0.2 * Math.sin(u * 15 + l * 4.4);
    if ((r + 0.5) / per > stock + 0.12) continue;
    const risk = rand() < 0.04;
    pts.push([(u - 0.5) * WIDTH, l * (per * step + gap) + (r + 0.5) * step - H / 2, 0, risk ? 0.24 : 0.07, 0, 0, 1, risk ? 1 : 0]);
  }
  return pad(pts, n);
}

function face(n) {
  // Abstract head relief sampled on a grid, as a depth sensor would see it.
  const g = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
  const depth = (x, y) => {
    const jaw = y < 0 ? 1 - 0.3 * Math.min(1, -y / 1.15) ** 1.6 : 1;
    const e = (x / (0.86 * jaw)) ** 2 + (y / 1.18) ** 2;
    if (e > 1) return null;
    let z = 0.82 * Math.sqrt(1 - e);
    z += 0.07 * g(x, y, 0, 0.36, 0.5, 0.1);
    z += 0.13 * g(x, y, 0, 0.1, 0.075, 0.3) + 0.17 * g(x, y, 0, -0.13, 0.12, 0.11);
    for (const s of [-1, 1]) {
      z -= 0.17 * g(x, y, s * 0.31, 0.17, 0.19, 0.105);
      z += 0.075 * g(x, y, s * 0.31, 0.155, 0.1, 0.06);
      z += 0.06 * g(x, y, s * 0.42, -0.12, 0.17, 0.15);
      z += 0.05 * g(x, y, s * 0.095, -0.14, 0.05, 0.06);
    }
    const m = y - 0.75 * x * x; // mouth corners turn up slightly
    z += 0.085 * g(x, m, 0, -0.43, 0.21, 0.045) + 0.085 * g(x, m, 0, -0.54, 0.18, 0.055);
    z -= 0.06 * g(x, m, 0, -0.485, 0.27, 0.018) + 0.05 * g(x, y, 0, -0.66, 0.2, 0.05);
    z += 0.09 * g(x, y, 0, -0.84, 0.2, 0.13);
    return z;
  };
  const pts = [], step = Math.sqrt((Math.PI * 0.8 * 1.18) / n) * 1.02;
  for (let y = -1.18; y <= 1.18 && pts.length < n; y += step)
    for (let x = -0.9; x <= 0.9 && pts.length < n; x += step) {
      const z = depth(x, y);
      if (z === null) continue;
      const k = 0.02;
      const dx = ((depth(x + k, y) ?? z) - (depth(x - k, y) ?? z)) / (2 * k);
      const dy = ((depth(x, y + k) ?? z) - (depth(x, y - k) ?? z)) / (2 * k);
      pts.push([x, y, z - 0.35, 0.03, ...norm([-dx, -dy, 1]), 0]);
    }
  return pad(pts, n);
}

// Five clusters on one line, each centred over its own column of text. One node per skill.
function skills(n) {
  const K = CLUSTERS.length, s = n / 12000, pts = [], col = WIDTH / K;
  const ball = (c, r, count, id, len) => {
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count, q = Math.sqrt(1 - y * y), a = i * 2.39996;
      const d = [q * Math.cos(a), y, q * Math.sin(a)];
      pts.push([...c.map((v, j) => v + d[j] * r), len, ...d, id]);
    }
  };
  const line = (a, b, count, id) => {
    const v = b.map((q, j) => q - a[j]), L = Math.hypot(...v), ax = norm(v);
    for (let i = 0; i < count; i++) pts.push([...a.map((q, j) => q + v[j] * ((i + 0.2) / count)), (L / count) * 0.6, ...ax, id]);
  };
  CLUSTERS.forEach((cl, k) => {
    const hub = [(k + 0.5) * col - WIDTH / 2, 0, 0];
    ball(hub, 0.05, Math.round(420 * s), k + 1, 0.012);
    cl.tech.forEach((_, i) => {
      const a = (i / cl.tech.length) * TAU, p = [hub[0] + Math.cos(a) * 0.2, (i % 2 ? 0.075 : -0.075), Math.sin(a) * 0.2];
      ball(p, 0.014, Math.round(80 * s), k + 1, 0.007);
      line(hub, p, Math.round(26 * s), k + 1);
    });
    if (k) line([hub[0] - col + 0.24, 0, 0], [hub[0] - 0.24, 0, 0], 22, 0);
  });
  return pad(pts, n);
}

const MAKERS = { terrain, meters, papers, shelves, face, skills };
export const FORMATIONS = Object.keys(MAKERS);

export function buildFormations(n) {
  const width = 128, rows = Math.ceil(n / width), F = FORMATIONS.length;
  const pos = new Float32Array(width * rows * F * 4), axis = new Float32Array(width * rows * F * 4);
  FORMATIONS.forEach((name, f) => {
    MAKERS[name](n).forEach((p, i) => {
      const o = (f * rows * width + i) * 4;
      pos.set(p.slice(0, 4), o); axis.set(p.slice(4), o);
    });
  });
  return { pos, axis, width, rows };
}
