// Every scene is a different arrangement of the same metal bars.
// Each formation fills two RGBA rows per bar: [x, y, z, height] and [axis x, y, z, light].
import { CLUSTERS } from './skills.js';

const TAU = Math.PI * 2;
let seed = 1;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const norm = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};

function sphere(n) {
  const pts = [];
  // Rings of latitude, one per mel band; spacing stays even toward the poles.
  let rings = Math.round(Math.sqrt((n * Math.PI) / 4));
  let per = [];
  for (; rings > 4; rings--) {
    per = [];
    let sum = 0;
    for (let i = 0; i < rings; i++) {
      const lat = ((i + 0.5) / rings - 0.5) * Math.PI;
      const c = Math.max(4, Math.round(Math.cos(lat) * rings * 2));
      per.push([lat, c]);
      sum += c;
    }
    if (sum <= n) break;
  }
  for (const [lat, c] of per)
    for (let j = 0; j < c; j++) {
      const lon = (j / c) * TAU;
      const d = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
      pts.push([...d, 0.012, ...d, 0]);
    }
  while (pts.length < n) pts.push([0, 0, 0, 0, 0, 1, 0, 0]);
  return pts;
}

function calm(n) {
  // A low, quiet surface behind the text-heavy sections.
  const cols = Math.round(Math.sqrt(n * 2.4)), rows = Math.floor(n / cols);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    if (r >= rows) { pts.push([0, -2, 0, 0, 0, 1, 0, 0]); continue; }
    pts.push([(c / (cols - 1) - 0.5) * 11, -1.95, 1.2 - (r / (rows - 1)) * 5.2, 0.02, 0, 1, 0, 0]);
  }
  return pts;
}

function terrain(n) {
  const cols = Math.round(Math.sqrt(n * 1.95));
  const rows = Math.floor(n / cols);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    if (r >= rows) { pts.push([0, 0, 0, 0, 0, 1, 0, 0]); continue; }
    pts.push([(c / (cols - 1) - 0.5) * 3.2, 0, (0.5 - r / (rows - 1)) * 1.8, 0.01, 0, 1, 0, 0]);
  }
  return pts;
}

function customers(n) {
  // 6% lit: the minority share implied by the CV's 94% naive baseline.
  const pts = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const r = 1.62 * Math.sqrt((i + 0.5) / n);
    const a = i * golden;
    const fraud = rand() < 0.06;
    const h = fraud ? 0.12 + 0.3 * rand() : 0.015 + 0.075 * rand() ** 2;
    pts.push([r * Math.cos(a), 0, r * Math.sin(a), h, 0, 1, 0, fraud ? 1 : 0]);
  }
  return pts;
}

function shelves(n) {
  // A curved wall of stock: gaps mark shelves, lit packs stand for expiry risk.
  const rows = Math.round(Math.sqrt(n / 1.75));
  const cols = Math.floor(n / rows);
  const pts = [];
  const per = Math.max(4, Math.round(rows / 6));
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    if (r >= rows) { pts.push([0, 0, 0, 0, 0, 0, 1, 0]); continue; }
    const a = (c / (cols - 1) - 0.5) * 1.9;
    const y = ((r + Math.floor(r / per) * 1.9) / (rows + 5 * 1.9) - 0.5) * 2.15;
    const ax = [-Math.sin(a), 0, Math.cos(a)];
    const x = Math.sin(a) * 1.75, z = 1.1 - Math.cos(a) * 1.75;
    const demand = 0.5 + 0.5 * Math.sin(c * 0.16 + Math.floor(r / per) * 1.7);
    const level = (r % per) / per;
    const present = level < 0.25 + 0.75 * demand;
    const risk = present && rand() < 0.035;
    pts.push([x, y, z, present ? (risk ? 0.3 : 0.05 + 0.05 * rand()) : 0.004, ...ax, risk ? 1 : 0]);
  }
  return pts;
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
  const pts = [];
  const step = Math.sqrt((Math.PI * 0.8 * 1.18) / n) * 1.02;
  for (let y = -1.18; y <= 1.18 && pts.length < n; y += step)
    for (let x = -0.9; x <= 0.9 && pts.length < n; x += step) {
      const z = depth(x, y);
      if (z === null) continue;
      const k = 0.02;
      const dx = ((depth(x + k, y) ?? z) - (depth(x - k, y) ?? z)) / (2 * k);
      const dy = ((depth(x, y + k) ?? z) - (depth(x, y - k) ?? z)) / (2 * k);
      pts.push([x, y, z - 0.35, 0.03, ...norm([-dx, -dy, 1]), 0]);
    }
  while (pts.length < n) pts.push([0, 0, -0.4, 0, 0, 0, 1, 0]);
  return pts;
}

export const nodes = []; // { cluster, name, p:[x,y,z], side }
export const hubs = [];

function network(n) {
  nodes.length = 0; hubs.length = 0;
  const K = CLUSTERS.length;
  CLUSTERS.forEach((cl, k) => {
    const az = (k / K) * TAU, el = k % 2 ? -0.32 : 0.3;
    const d = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
    const right = [Math.cos(az), 0, -Math.sin(az)];
    const up = [-Math.sin(el) * Math.sin(az), Math.cos(el), -Math.sin(el) * Math.cos(az)];
    const h = d.map((v) => v * 1.25);
    hubs.push({ p: h, az, el });
    const m = cl.tech.length;
    cl.tech.forEach((name, i) => {
      const a = ((i + 0.5) / m) * TAU;
      const r = 0.62 + (i % 2 ? 0.13 : -0.1);
      const x = Math.sin(a) * r * 1.02, y = Math.cos(a) * r * 0.98;
      const lift = 0.1 * (i % 3);
      nodes.push({
        cluster: k, name, side: x >= 0 ? 1 : -1,
        p: h.map((v, j) => v + right[j] * x + up[j] * y + d[j] * lift),
      });
    });
  });
  const pts = [];
  const ball = (c, r, count, id, len) => {
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count, q = Math.sqrt(1 - y * y), a = i * 2.39996;
      const d = [q * Math.cos(a), y, q * Math.sin(a)];
      pts.push([...c.map((v, j) => v + d[j] * r), len, ...d, id]);
    }
  };
  const line = (a, b, count, id) => {
    const ax = norm(b.map((v, j) => v - a[j]));
    const L = Math.hypot(...b.map((v, j) => v - a[j]));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.15) / count;
      pts.push([...a.map((v, j) => v + (b[j] - v) * t), (L / count) * 0.6, ...ax, id]);
    }
  };
  const s = n / 12000;
  hubs.forEach((h, k) => ball(h.p, 0.12, Math.round(420 * s), (k + 1) / 10, 0.03));
  nodes.forEach((o) => {
    ball(o.p, 0.03, Math.round(70 * s), (o.cluster + 1) / 10, 0.012);
    line(hubs[o.cluster].p, o.p, Math.round(34 * s), (o.cluster + 1) / 10);
  });
  for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) line(hubs[i].p, hubs[j].p, Math.round(110 * s), 0);
  while (pts.length < n) pts.push([0, 0, 0, 0, 0, 1, 0, 0]);
  return pts.slice(0, n);
}

export const FORMATIONS = ['sphere', 'calm', 'terrain', 'customers', 'shelves', 'face', 'network'];

export function buildFormations(n) {
  const makers = { sphere, calm, terrain, customers, shelves, face, network };
  const width = 128;
  const rows = Math.ceil(n / width);
  const F = FORMATIONS.length;
  const pos = new Float32Array(width * rows * F * 4);
  const axis = new Float32Array(width * rows * F * 4);
  FORMATIONS.forEach((name, f) => {
    const pts = makers[name](n);
    for (let i = 0; i < n; i++) {
      const o = (f * rows * width + i) * 4;
      pos.set(pts[i].slice(0, 4), o);
      axis.set(pts[i].slice(4), o);
    }
  });
  return { pos, axis, width, rows };
}
