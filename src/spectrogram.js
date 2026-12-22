// Procedural, speech-like log-mel texture. It is an illustration, not project data.
// Channels: R = natural voice, G = synthetic voice, B = ambiguous clip, A = live microphone.
export const SPEC_W = 512;
export const SPEC_H = 64;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bump = (x, c, w) => Math.exp(-((x - c) ** 2) / (2 * w * w));

function voice({ seed, wobble, regular, breath }) {
  const r = rng(seed);
  const out = new Float32Array(SPEC_W * SPEC_H);
  const count = 21;
  const syllables = [];
  for (let i = 0; i < count; i++) {
    syllables.push({
      c: ((i + 0.5 + (r() - 0.5) * 0.7 * (1 - regular)) / count) * SPEC_W,
      w: 6 + r() * 6 * (1 - regular) + regular * 3,
      gain: 0.7 + 0.3 * r(),
      silent: r() < 0.1 * (1 - regular),
      f: [0.2 + r() * 0.12, 0.42 + r() * 0.16, 0.68 + r() * 0.1],
      hiss: r() < 0.4,
      pitch: 0.078 + (r() - 0.5) * 0.02 * wobble,
    });
  }
  for (let x = 0; x < SPEC_W; x++) {
    for (const s of syllables) {
      if (s.silent) continue;
      let dx = Math.abs(x - s.c);
      dx = Math.min(dx, SPEC_W - dx);
      const env = Math.exp(-((dx / s.w) ** 2) * 0.8) * s.gain;
      if (env < 0.01) continue;
      const glide = Math.sin(x * 0.07 + s.c) * 0.007 * wobble;
      for (let y = 0; y < SPEC_H; y++) {
        const v = y / (SPEC_H - 1);
        const harmonic = 0.5 + 0.5 * Math.cos((v / (s.pitch + glide)) * Math.PI * 2);
        const formant =
          bump(v, s.f[0], 0.075) + 0.8 * bump(v, s.f[1], 0.075) + 0.65 * bump(v, s.f[2], 0.06);
        let e = env * (0.14 + 1.2 * formant) * (0.1 + 0.9 * harmonic ** 1.5) * (1.05 - 0.45 * v);
        if (s.hiss) e += breath * bump(x, s.c + s.w * 1.7, 5) * bump(v, 0.86, 0.12) * (0.4 + 0.6 * r());
        out[y * SPEC_W + x] = Math.max(out[y * SPEC_W + x], e);
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.min(1, out[i] + r() * 0.035 * breath);
  return out;
}

export function buildSpectrogram() {
  const a = voice({ seed: 7, wobble: 1, regular: 0, breath: 1 });
  const b = voice({ seed: 21, wobble: 0, regular: 1, breath: 0.1 });
  const c = voice({ seed: 33, wobble: 0.4, regular: 0.55, breath: 0.6 });
  const data = new Uint8Array(SPEC_W * SPEC_H * 4);
  for (let i = 0; i < a.length; i++) {
    data[i * 4] = a[i] * 255;
    data[i * 4 + 1] = b[i] * 255;
    data[i * 4 + 2] = c[i] * 255;
  }
  return data;
}
