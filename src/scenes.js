// One WebGL renderer draws every 3D view on the page, then copies each frame into that view's own
// 2D canvas. Views therefore scroll, clip and layer like normal elements, and only visible ones cost anything.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedBufferGeometry,
  BufferAttribute, InstancedBufferAttribute, DataTexture, ShaderMaterial,
  RGBAFormat, FloatType, UnsignedByteType, NearestFilter, LinearFilter, RepeatWrapping,
  ClampToEdgeWrapping, Vector2, Vector3, Vector4,
} from 'three';
import { buildFormations, FORMATIONS, nodes, hubs } from './formations.js';
import { buildSpectrogram, SPEC_W, SPEC_H } from './spectrogram.js';
import { buildLattice } from './lattice.js';
import { LIGHTING } from './lighting.js';

// Unit bar with a bevelled cap, so each tip catches its own highlight. The base is never visible.
function barGeometry() {
  const b = 0.5, t = 0.34, y = 0.86;
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const p = [], nrm = [];
  const quad = (A, B, C, D) => {
    const u = new Vector3().subVectors(B, A), v = new Vector3().subVectors(D, A);
    const k = u.cross(v).normalize();
    for (const q of [A, B, C, A, C, D]) { p.push(q.x, q.y, q.z); nrm.push(k.x, k.y, k.z); }
  };
  const at = (i, r, h) => new Vector3(ring[i % 4][0] * r, h, ring[i % 4][1] * r);
  for (let i = 0; i < 4; i++) {
    quad(at(i + 1, b, 0), at(i, b, 0), at(i, b, y), at(i + 1, b, y));
    quad(at(i + 1, b, y), at(i, b, y), at(i, t, 1), at(i + 1, t, 1));
  }
  quad(at(3, t, 1), at(2, t, 1), at(1, t, 1), at(0, t, 1));
  return { p: new Float32Array(p), n: new Float32Array(nrm) };
}

const VERT = /* glsl */ `
  precision highp float; precision highp sampler2D;
  attribute float aId; attribute vec4 aRand;
  uniform sampler2D uPos, uAxis, uSpecTex;
  uniform float uWidth, uRows, uForm, uTime, uOff, uAspect, uFocus, uGrow, uFraud, uScan, uThick;
  uniform vec2 uPtr; uniform float uPtrOn; uniform vec4 uMix;
  varying vec3 vN, vV; varying float vY, vLit, vHot;
  vec4 fetch(sampler2D t){
    float r = floor(aId/uWidth);
    return texelFetch(t, ivec2(int(aId-r*uWidth), int(uForm*uRows+r)), 0);
  }
  void main(){
    vec4 P = fetch(uPos), X = fetch(uAxis); float hot = 0.;
    float order = aRand.w;
    if(uForm<.5){                               // spectrogram
      float e = dot(texture2D(uSpecTex, vec2(P.x/3.2*.42+uOff, clamp(.5-P.z/1.8,.01,.99))), uMix);
      hot = e; if(P.w>0.) P.w += .62*e; order = .5+P.x/3.6;
    } else if(uForm<1.5){                       // customers
      P.w = mix(mix(P.w,.05,X.w), P.w, uFraud); X.w *= uFraud; order = length(P.xz)/1.7;
    } else if(uForm<2.5){                       // shelves
      P.w += step(.03,P.w)*.03*sin(uTime*.9+P.x*2.4+P.y); order = .5+P.x/3.6;
    } else if(uForm<3.5){                       // face, with a scan line
      hot = exp(-pow((P.y-uScan)*9.,2.)); P.w += .05*hot; order = .5-P.y/2.6;
    } else {                                    // skill network
      float id = floor(X.w*10.+.5)-1.;
      X.w = id<0. ? 0. : (abs(id-uFocus)<.5 ? 1. : 0.);
    }
    float g = smoothstep(0.,1., clamp(uGrow*1.6-clamp(order,0.,1.)*.6,0.,1.));
    vec3 pos = P.xyz, ax = normalize(X.xyz+1e-5);
    float h = P.w, th = uThick*step(.0005,h)*step(.001,g);
    vec4 c0 = projectionMatrix*modelViewMatrix*vec4(pos,1.);
    vec2 dp = (c0.xy/c0.w-uPtr)*vec2(uAspect,1.);
    float near = exp(-dot(dp,dp)*20.)*uPtrOn;
    h = (h*(1.+near*.9) + near*.05*step(.0005,h))*g;
    vec3 up = abs(ax.y)>.95 ? vec3(1.,0.,0.) : vec3(0.,1.,0.);
    vec3 bx = normalize(cross(up,ax)), bz = cross(ax,bx);
    vec3 local = bx*position.x*th + ax*position.y*h + bz*position.z*th;
    vec3 nn = bx*normal.x/max(th,1e-4) + ax*normal.y/max(h,1e-3) + bz*normal.z/max(th,1e-4);
    vec4 mv = modelViewMatrix*vec4(pos+local,1.);
    vN = normalize(normalMatrix*nn); vV = normalize(-mv.xyz);
    vY = position.y; vLit = X.w; vHot = hot;
    gl_Position = projectionMatrix*mv;
  }`;
const FRAG = /* glsl */ `
  precision highp float;
  uniform float uFloor; uniform vec3 uLamp;
  varying vec3 vN, vV; varying float vY, vLit, vHot;
  ${LIGHTING}
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    vec3 c = shade(n,v,1.);
    // Daylight: pale bars, colour carries the data.
    vec3 L = mix(c*vec3(.50,.55,.86), mix(c,vec3(.86,.89,1.),.45), smoothstep(0.,.8,vY));
    vec3 rampL = mix(vec3(.38,.46,.95), vec3(.07,.10,.55), smoothstep(.2,.8,vHot));
    L = mix(L, rampL*(.55+.6*vY)+.18*c, smoothstep(.10,.55,vHot)*.92);
    L = mix(L, uLamp*(.45+.65*vY)+.16*c, vLit*.95);
    // Navy: metal bars, energy reads as light.
    vec3 D = c*mix(.16,1.,smoothstep(0.,.95,vY))*mix(uFloor,1.,smoothstep(.05,.5,vHot+vLit));
    vec3 rampD = mix(vec3(.16,.20,.85), vec3(.62,.86,1.), smoothstep(.25,.85,vHot));
    D += rampD*smoothstep(.12,.9,vHot)*(.18+.62*vY*vY);
    D = mix(D, mix(vec3(.26,.32,1.),vec3(.72,.80,1.),vY)*(.55+.6*vY)+D*.35, vLit*.9);
    D = D/(1.+.35*D);
    gl_FragColor = vec4(finish(mix(L,D,uDark)),1.);
  }`;

// scale and x/y are in view units: 1 = half the smaller side of the view.
const VIEWS = {
  hero: { scale: 0.6, y: -0.1, tilt: 0.2, yaw: 0, spin: 0.1 },
  accent: { scale: 0.92, tilt: 0.2, yaw: 1, spin: 0.14 },
  terrain: { fit: [3.75, 2.25], tilt: 0.56, yaw: -0.36, y: -0.06, thick: 0.0175, floor: 0.26, dark: true },
  customers: { fit: [3.6, 3.0], tilt: 0.88, yaw: 0.3, y: -0.04, thick: 0.0205, spin: 0.05 },
  shelves: { fit: [3.1, 2.4], tilt: 0.05, yaw: 0.3, thick: 0.021, floor: 0.9 },
  face: { fit: [2.0, 2.6], tilt: 0.02, yaw: 0.42, thick: 0.0175 },
  network: { fit: [4.1, 2.6], tilt: 0, yaw: 0, thick: 0.013 },
};
const FOV = 28, DIST = 10;
const HALF = Math.tan((FOV * Math.PI) / 360) * DIST;

function start(elements, opts = {}) {
  const { reduced = false, labels = null } = opts;
  const small = innerWidth < 900;
  const COUNT = small ? 5200 : 12000;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  const gl = renderer.domElement;
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = DIST;

  const table = buildFormations(COUNT);
  const dataTex = (data) => {
    const t = new DataTexture(data, table.width, table.rows * FORMATIONS.length, RGBAFormat, FloatType);
    t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true;
    return t;
  };
  const specData = buildSpectrogram();
  const spec = new DataTexture(specData, SPEC_W, SPEC_H, RGBAFormat, UnsignedByteType);
  spec.wrapS = RepeatWrapping; spec.wrapT = ClampToEdgeWrapping;
  spec.minFilter = spec.magFilter = LinearFilter; spec.needsUpdate = true;

  const bar = barGeometry();
  const geo = new InstancedBufferGeometry();
  geo.instanceCount = COUNT;
  geo.setAttribute('position', new BufferAttribute(bar.p, 3));
  geo.setAttribute('normal', new BufferAttribute(bar.n, 3));
  const ids = new Float32Array(COUNT), rnd = new Float32Array(COUNT * 4);
  for (let i = 0; i < COUNT; i++) { ids[i] = i; for (let j = 0; j < 4; j++) rnd[i * 4 + j] = Math.random(); }
  geo.setAttribute('aId', new InstancedBufferAttribute(ids, 1));
  geo.setAttribute('aRand', new InstancedBufferAttribute(rnd, 4));

  const U = {
    uPos: { value: dataTex(table.pos) }, uAxis: { value: dataTex(table.axis) }, uSpecTex: { value: spec },
    uWidth: { value: table.width }, uRows: { value: table.rows }, uForm: { value: 0 },
    uTime: { value: 0 }, uOff: { value: 0 }, uAspect: { value: 1 }, uFocus: { value: 0 }, uGrow: { value: 1 },
    uFraud: { value: 1 }, uScan: { value: 0 }, uThick: { value: 0.02 }, uFloor: { value: 1 },
    uPtr: { value: new Vector2(9, 9) }, uPtrOn: { value: 0 }, uMix: { value: new Vector4(1, 0, 0, 0) },
    uLamp: { value: new Vector3(0.1, 0.13, 0.66) }, uDark: { value: 0 },
  };
  const barScene = new Scene(), barGroup = new Group();
  const bars = new Mesh(geo, new ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG }));
  bars.frustumCulled = false; barGroup.add(bars); barScene.add(barGroup);
  const lattice = buildLattice(U, { small });
  const latScene = new Scene(); latScene.add(lattice.group);

  const S = { time: 0, dark: opts.dark ? 1 : 0, darkTo: opts.dark ? 1 : 0, mix: new Vector4(1, 0, 0, 0), fraud: 1, focus: 0, mic: null, yaw: 0, pitch: 0, on: true, manual: false };

  const views = elements.map((el) => {
    const v = { el, ctx: el.getContext('2d'), kind: el.dataset.view, cfg: VIEWS[el.dataset.view], seen: false, grow: reduced ? 1 : 0, spin: 0, ptr: new Vector2(9, 9), to: new Vector2(), over: 0, on: 0, lean: new Vector2() };
    if (!reduced && matchMedia('(hover: hover)').matches) {
      const zone = el.closest('[data-zone]') || el;
      zone.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        v.to.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
        if (!v.over) v.ptr.copy(v.to);
        v.over = 1; touch();
      }, { passive: true });
      zone.addEventListener('pointerleave', () => { v.over = 0; touch(); });
    }
    return v;
  });
  const watch = new IntersectionObserver((list) => {
    for (const e of list) views.find((v) => v.el === e.target).seen = e.isIntersecting;
    touch();
  }, { rootMargin: '60px' });
  views.forEach((v) => watch.observe(v.el));

  function resize() {
    let W = 2, H = 2;
    for (const v of views) {
      v.w = v.el.clientWidth; v.h = v.el.clientHeight;
      const cap = Math.min(1, 1900 / Math.max(1, v.w * dpr));
      v.pw = Math.round(v.w * dpr * cap); v.ph = Math.round(v.h * dpr * cap);
      if (v.el.width !== v.pw || v.el.height !== v.ph) { v.el.width = v.pw; v.el.height = v.ph; }
      W = Math.max(W, v.pw); H = Math.max(H, v.ph);
    }
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
  }

  // Live microphone: the newest spectrum column enters at the right edge of the landscape.
  let writeCol = -1;
  function listen() {
    const { analyser, bins, rate } = S.mic;
    analyser.getByteFrequencyData(bins);
    const u = 0.205 + U.uOff.value;
    const col = Math.floor((((u % 1) + 1) % 1) * SPEC_W);
    let steps = writeCol < 0 ? 1 : (col - writeCol + SPEC_W) % SPEC_W;
    if (steps > 60) steps = 1;
    const mel = (f) => 2595 * Math.log10(1 + f / 700), lo = mel(80), hi = mel(7600);
    for (let y = 0; y < SPEC_H; y++) {
      const f = 700 * (10 ** ((lo + ((hi - lo) * y) / (SPEC_H - 1)) / 2595) - 1);
      const val = bins[Math.min(bins.length - 1, Math.round((f / (rate / 2)) * bins.length))];
      for (let s = 0; s < steps; s++) specData[(y * SPEC_W + ((col - s + SPEC_W) % SPEC_W)) * 4 + 3] = val;
    }
    writeCol = col; spec.needsUpdate = true;
  }

  const v3 = new Vector3();
  function placeLabels(v) {
    if (!labels) return;
    barGroup.updateMatrixWorld();
    const mine = nodes.filter((n) => n.cluster === S.focus);
    while (labels.children.length < mine.length) labels.append(document.createElement('span'));
    [...labels.children].forEach((el, i) => {
      const n = mine[i];
      el.hidden = !n;
      if (!n) return;
      if (el.textContent !== n.name) el.textContent = n.name;
      v3.set(...n.p).applyMatrix4(barGroup.matrixWorld).project(camera);
      el.style.transform = `translate(${((v3.x * 0.5 + 0.5) * v.w).toFixed(1)}px,${((0.5 - v3.y * 0.5) * v.h).toFixed(1)}px) translate(${n.side > 0 ? '14px' : 'calc(-100% - 14px)'},-50%)`;
    });
  }

  function draw(v, dt) {
    if (!v.pw || !v.ph) return;
    const c = v.cfg, k = 1 - Math.exp(-dt * 6);
    v.grow = Math.min(1, v.grow + dt / 1.5);
    v.on += (v.over - v.on) * k;
    v.ptr.lerp(v.to, Math.min(1, k * 1.6));
    v.lean.lerp(v.over ? v.to : v3.set(0, 0, 0), k * 0.5);
    if (!reduced) v.spin += dt * (c.spin || 0);
    camera.aspect = v.w / v.h; camera.updateProjectionMatrix();
    const halfW = HALF * camera.aspect;
    U.uGrow.value = v.grow < 1 ? 1 - (1 - v.grow) ** 3 : 1;
    U.uDark.value = c.dark ? 1 : S.dark;
    U.uPtr.value.copy(v.ptr); U.uPtrOn.value = v.on; U.uAspect.value = camera.aspect;
    renderer.setViewport(0, 0, v.pw, v.ph); renderer.setScissor(0, 0, v.pw, v.ph); renderer.setScissorTest(true);
    renderer.clear();
    const sway = reduced ? 0 : Math.sin(S.time * 0.35) * 0.07;
    if (v.kind === 'hero' || v.kind === 'accent') {
      const g = lattice.group;
      g.scale.setScalar((Math.min(HALF, halfW) / 1.0) * c.scale * (v.kind === 'accent' ? 1.0 : 1));
      g.position.set(0, (c.y || 0) * HALF, 0);
      g.rotation.set(c.tilt - v.lean.y * 0.16, c.yaw + v.spin + v.lean.x * 0.28, 0.12);
      lattice.balls.visible = lattice.rods.visible = v.kind === 'hero';
      if (v.kind === 'hero') lattice.update(S.time, dt, { x: v.ptr.x, y: v.ptr.y, on: v.over }, camera, U.uGrow.value);
      renderer.render(latScene, camera);
    } else {
      U.uForm.value = FORMATIONS.indexOf(v.kind);
      U.uThick.value = c.thick * Math.sqrt(12000 / COUNT);
      U.uFloor.value = c.floor || 1;
      const s = Math.min((halfW * 2) / c.fit[0], (HALF * 2) / c.fit[1]);
      barGroup.scale.setScalar(s);
      barGroup.position.set(0, (c.y || 0) * HALF, 0);
      let yaw = c.yaw + v.spin + sway * (c.spin ? 0 : 1), tilt = c.tilt;
      if (v.kind === 'network') {
        const hub = hubs[S.focus];
        let d = (-hub.az - S.yaw) % (Math.PI * 2);
        if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
        const q = reduced ? 1 : 1 - Math.exp(-dt * 4);
        S.yaw += d * q; S.pitch += (hub.el - S.pitch) * q;
        yaw += S.yaw; tilt += S.pitch;
      }
      barGroup.rotation.set(tilt - v.lean.y * 0.1, yaw + v.lean.x * 0.16, 0);
      renderer.render(barScene, camera);
      if (v.kind === 'network') placeLabels(v);
    }
    v.ctx.clearRect(0, 0, v.pw, v.ph);
    v.ctx.drawImage(gl, 0, gl.height - v.ph, v.pw, v.ph, 0, 0, v.pw, v.ph);
  }

  function frame(dt, only) {
    S.time += dt;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 5);
    U.uTime.value = S.time;
    if (!reduced) U.uOff.value += dt * (S.mic ? 0.09 : 0.02);
    S.dark += (S.darkTo - S.dark) * k;
    U.uMix.value.lerp(S.mix, k * (reduced ? 1 : 0.7));
    U.uFraud.value += (S.fraud - U.uFraud.value) * k;
    U.uFocus.value = S.focus;
    U.uScan.value = reduced ? 0.17 : Math.sin(S.time * 0.8) * 1.15;
    if (S.mic) listen();
    for (const v of views) if (only ? only.includes(v.kind) : v.seen) draw(v, dt);
  }

  // Adaptive loop: lower the resolution first, then draw only when something changes.
  let raf = 0, last = 0, slow = 0, count = 0, calm = false, until = 0;
  function loop(now) {
    raf = 0;
    const ms = last ? now - last : 16; last = now;
    frame(Math.min(ms, 60) / 1000);
    if (!reduced && !calm && ++count > 20) {
      slow = slow * 0.94 + (ms > 34 ? 0.06 : 0);
      if (slow > 0.75) {
        slow = 0; count = 0;
        if (dpr > 1) { dpr = 1; resize(); } else if (dpr > 0.7) { dpr = 0.7; resize(); } else calm = true;
      }
    }
    const busy = views.some((v) => v.seen && v.grow < 1);
    if (views.some((v) => v.seen) && ((!reduced && !calm) || S.mic || busy || now < until)) raf = requestAnimationFrame(loop);
    else last = 0;
  }
  function touch() {
    until = performance.now() + (reduced ? 60 : 900);
    if (!raf && S.on && !S.manual && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); }
  }
  resize();
  new ResizeObserver(() => { resize(); if (!S.manual) touch(); }).observe(document.body);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else touch(); });
  gl.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.on = false; opts.onLost?.(); });
  touch();

  return {
    setDark(d) { S.darkTo = d ? 1 : 0; touch(); },
    setClip(i) { S.mix.set(+(i === 0), +(i === 1), +(i === 2), 0); touch(); },
    setFraud(v) { S.fraud = v; touch(); },
    setFocus(i) { S.focus = i; touch(); },
    setMic(m) {
      S.mic = m; writeCol = -1;
      for (let i = 3; i < specData.length; i += 4) specData[i] = 0;
      if (m) S.mix.set(0, 0, 0, 1);
      touch();
    },
    // Exact frames for tools/: stops the loop and settles every animation.
    still(kinds, seconds = 2.4) {
      S.manual = true; cancelAnimationFrame(raf); raf = 0;
      S.dark = S.darkTo; U.uMix.value.copy(S.mix); U.uFraud.value = S.fraud;
      S.yaw = -hubs[S.focus].az; S.pitch = hubs[S.focus].el;
      views.forEach((v) => { v.grow = 1; });
      resize(); frame(seconds, kinds);
    },
  };
}
window.DoniaScenes = { start };
