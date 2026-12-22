// Waveform drawn from the same generated signals as the 3D spectrogram.
export function initWave(canvas, reduced) {
  const g = canvas.getContext('2d');
  const N = 160;
  const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const shape = [
    (x) => (0.12 + 0.88 * Math.abs(Math.sin(x * 0.11 + 1.3 * Math.sin(x * 0.043)))) * (0.45 + 0.55 * hash(x, 1)) * (Math.sin(x * 0.05 + 1) > -0.72 ? 1 : 0.12),
    (x) => 0.16 + 0.66 * Math.abs(Math.sin(x * 0.18)) ** 0.8,
    (x) => (0.14 + 0.72 * Math.abs(Math.sin(x * 0.15 + 0.5 * Math.sin(x * 0.05)))) * (0.72 + 0.28 * hash(x, 3)),
  ];
  const color = ['#8bdbe8', '#a5b4fc', '#c3cae3', '#eef1ff'];
  const cur = Array.from({ length: N }, (_, i) => shape[0](i));
  let clip = 0, raf = 0, mic = null;
  const buf = new Uint8Array(2048);
  function draw() {
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = color[clip];
    const step = canvas.width / N, mid = canvas.height / 2;
    let moving = !!mic;
    if (mic) mic.getByteTimeDomainData(buf);
    for (let i = 0; i < N; i++) {
      const target = mic ? Math.min(1, Math.abs(buf[i * 12] - 128) / 40) : shape[clip](i);
      cur[i] += (target - cur[i]) * (reduced ? 1 : mic ? 0.4 : 0.14);
      if (Math.abs(target - cur[i]) > 0.004) moving = true;
      const h = Math.max(3, cur[i] * canvas.height * 0.94);
      g.fillRect(i * step, mid - h / 2, step * 0.55, h);
    }
    raf = moving ? requestAnimationFrame(draw) : 0;
  }
  draw();
  return {
    set(i) { clip = i; mic = null; if (!raf) draw(); },
    live(analyser) { clip = 3; mic = analyser; if (!raf) draw(); },
  };
}
