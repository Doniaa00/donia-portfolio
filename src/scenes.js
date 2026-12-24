// One WebGL renderer draws every 3D view on the page, then copies each frame into that view's own
// 2D canvas. Views therefore scroll, clip and layer like normal elements, and only visible ones cost anything.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedBufferGeometry,
  BufferAttribute, InstancedBufferAttribute, DataTexture, ShaderMaterial,
  RGBAFormat, FloatType, UnsignedByteType, NearestFilter, LinearFilter, RepeatWrapping,
  ClampToEdgeWrapping, Vector2, Vector3, Vector4,
} from 'three';
import { buildFormations, FORMATIONS, WIDTH } from './formations.js';
import { CLUSTERS } from './skills.js';
import { EVIDENCE } from './project-data.js';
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
  uniform vec2 uPtr; uniform float uPtrOn; uniform vec4 uMix; uniform float uPick[5];
  varying vec3 vN, vV; varying float vY, vLit, vHot;
  vec4 fetch(sampler2D t){
    float r = floor(aId/uWidth);
    return texelFetch(t, ivec2(int(aId-r*uWidth), int(uForm*uRows+r)), 0);
  }
  void main(){
    vec4 P = fetch(uPos), X = fetch(uAxis); float hot = 0.;
    float order = aRand.w;
    if(uForm<.5){                               // spectrogram: time runs left to right
      float e = dot(texture2D(uSpecTex, vec2(P.x/3.2*.42+uOff, clamp(.5-P.z/1.7,.01,.99))), uMix);
      hot = e; if(P.w>0.) P.w += .6*e; order = .5+P.x/3.2;
    } else if(uForm<1.5){                       // clients by meter history
      P.w = mix(mix(P.w,.03,X.w), P.w, uFraud); X.w *= uFraud; order = .5+P.x/3.2;
    } else if(uForm<2.5){                       // papers: the evidence for one question lights up
      float on = 0.;
      for(int i=0;i<5;i++) on = max(on, 1.-step(.5,abs(X.w-uPick[i])));
      X.w = on; order = P.y/1.45;
    } else if(uForm<3.5){                       // stock shelves
      order = .5+P.x/3.2;
    } else if(uForm<4.5){                       // face, with a scan line
      hot = exp(-pow((P.y-uScan)*9.,2.)); P.w += .05*hot; order = .5-P.y/2.6;
    } else {                                    // skills: each cluster turns on its own axis
      float id = X.w-1., col = 3.2/5.;
      float cx = (id+.5)*col-1.6;
      if(id>=0.){
        float on = 1.-step(.5,abs(id-uFocus));
        float an = uTime*(.16+.22*on)+id*.9, c = cos(an), s = sin(an);
        vec3 q = P.xyz-vec3(cx,0.,0.);
        P.xyz = vec3(cx,0.,0.)+vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z)*(1.+.12*on);
        X.xz = vec2(c*X.x-s*X.z,s*X.x+c*X.z);
        X.w = on;
      }
      order = .5+P.x/3.2;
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

// Bar scenes use one-point perspective: the camera faces the page squarely and the front edge of
// the scene (at depth `front`) spans exactly the full width of its frame, so labels underneath line up.
// y lifts the scene in world units; tilt looks down from above.
const VIEWS = {
  hero: { scale: 0.7, tilt: 0.16, spin: 0.1 },
  terrain: { front: 0.85, tilt: 0.6, y: -0.2, thick: 0.0172, floor: 0.26, dark: true },
  meters: { front: 0.75, tilt: 0.62, y: -0.13, thick: 0.0168 },
  papers: { front: 0.09, tilt: 0.24, y: -0.76, thick: 0.05, solid: true },
  shelves: { front: 0.2, tilt: 0.1, y: 0, thick: 0.0215, floor: 0.9 },
  face: { front: 0, w: 4.2, tilt: 0.02, yaw: 0.34, y: 0, thick: 0.0172 },
  skills: { front: 0, tilt: 0.26, y: 0, thick: 0.0052 },
};
const FOV = 28, DIST = 10, DIST_FLAT = 5;
const HALF = Math.tan((FOV * Math.PI) / 360) * DIST;

function start(elements, opts = {}) {
  const { reduced = false } = opts;
  const small = innerWidth < 900;
  const COUNT = small ? 5200 : 12000;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  const gl = renderer.domElement;
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);

  const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.z = DIST;
  const flat = new PerspectiveCamera(30, 1, 0.1, 40);
  flat.position.z = DIST_FLAT;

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
    uPtr: { value: new Vector2(9, 9) }, uPtrOn: { value: 0 }, uMix: { value: new Vector4(1, 0, 0, 0) }, uPick: { value: EVIDENCE[0].map((p) => p + 1) },
    uLamp: { value: new Vector3(0.1, 0.13, 0.66) }, uDark: { value: 0 },
  };
  const barScene = new Scene(), barGroup = new Group();
  const bars = new Mesh(geo, new ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG }));
  bars.frustumCulled = false; barGroup.add(bars); barScene.add(barGroup);
  const lattice = buildLattice(U, { small });
  const latScene = new Scene(); latScene.add(lattice.group); lattice.core.visible = false;

  const S = { time: 0, dark: opts.dark ? 1 : 0, darkTo: opts.dark ? 1 : 0, mix: new Vector4(1, 0, 0, 0), fraud: 1, focus: 0, mic: null, on: true, manual: false };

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
    const u = 0.208 + U.uOff.value;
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

  const zero = new Vector2();

  function draw(v, dt) {
    if (!v.pw || !v.ph) return;
    const c = v.cfg, k = 1 - Math.exp(-dt * 6);
    v.grow = Math.min(1, v.grow + dt / 1.5);
    v.on += (v.over - v.on) * k;
    v.ptr.lerp(v.to, Math.min(1, k * 1.6));
    v.lean.lerp(v.over ? v.to : zero, k * 0.5);
    if (!reduced) v.spin += dt * (c.spin || 0);
    const aspect = v.w / v.h;
    U.uGrow.value = v.grow < 1 ? 1 - (1 - v.grow) ** 3 : 1;
    U.uDark.value = c.dark ? 1 : S.dark;
    U.uPtr.value.copy(v.ptr); U.uPtrOn.value = v.on; U.uAspect.value = aspect;
    renderer.setViewport(0, 0, v.pw, v.ph); renderer.setScissor(0, 0, v.pw, v.ph); renderer.setScissorTest(true);
    renderer.clear();
    if (v.kind === 'hero') {
      camera.aspect = aspect; camera.updateProjectionMatrix();
      const g = lattice.group;
      g.scale.setScalar(Math.min(HALF, HALF * aspect) * c.scale);
      g.rotation.set(c.tilt - v.lean.y * 0.14, v.spin + v.lean.x * 0.24, 0);
      lattice.update(S.time, dt, { x: v.ptr.x, y: v.ptr.y, on: v.over }, camera, U.uGrow.value);
      renderer.render(latScene, camera);
    } else {
      U.uForm.value = FORMATIONS.indexOf(v.kind);
      U.uThick.value = c.thick * (c.solid ? 1 : Math.sqrt(12000 / COUNT));
      U.uFloor.value = c.floor || 1;
      const reach = DIST_FLAT - c.front * Math.cos(c.tilt);
      flat.fov = (Math.atan(((c.w || WIDTH * 1.012) / 2 / reach) / aspect) * 360) / Math.PI;
      flat.aspect = aspect; flat.updateProjectionMatrix();
      barGroup.position.set(0, c.y, 0);
      // Only the face turns with the cursor; the charts stay square to the page.
      const turn = v.kind === 'face' ? 1 : 0;
      barGroup.rotation.set(c.tilt - turn * v.lean.y * 0.12, (c.yaw || 0) + turn * v.lean.x * 0.3, 0);
      renderer.render(barScene, flat);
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
    setFocus(i) { S.focus = Math.min(i, CLUSTERS.length - 1); touch(); },
    setQuestion(i) { U.uPick.value = [0, 1, 2, 3, 4].map((k) => (EVIDENCE[i][k] ?? -9) + 1); touch(); },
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
      views.forEach((v) => { v.grow = 1; });
      resize(); frame(seconds, kinds);
    },
  };
}
window.DoniaScenes = { start };
