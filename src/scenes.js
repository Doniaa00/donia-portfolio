// The 3D stage: one instanced mesh of metal bars that re-forms into each section's scene.
// Loaded on demand by site.js; the page is complete without it.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedBufferGeometry,
  BufferAttribute, InstancedBufferAttribute, DataTexture, ShaderMaterial, SphereGeometry,
  RGBAFormat, FloatType, UnsignedByteType, NearestFilter, LinearFilter, RepeatWrapping,
  ClampToEdgeWrapping, Vector2, Vector3, Vector4, Color,
} from 'three';
import { buildFormations, FORMATIONS, nodes, hubs } from './formations.js';
import { buildSpectrogram, SPEC_W, SPEC_H } from './spectrogram.js';

// Unit bar with a bevelled cap, so each tip catches its own highlight. No base: never visible.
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

const LIGHTING = /* glsl */ `
  // A procedural photo studio: one cool key, one ice strip, one violet rim, dark floor.
  vec3 studio(vec3 d){
    vec3 c = mix(vec3(.012,.014,.022), vec3(.07,.08,.115), smoothstep(-.6,1.,d.y));
    float key = smoothstep(.52,.93, dot(d, normalize(vec3(-.55,.72,.55))));
    float strip = smoothstep(.10,.0,abs(d.y-.18-.25*d.x)) * smoothstep(-.1,.7,d.z);
    float rim = smoothstep(.55,.98, dot(d, normalize(vec3(.92,-.12,-.02))));
    float low = smoothstep(.72,.99, dot(d, normalize(vec3(-.55,-.75,.35))));
    c += key*vec3(1.05,1.12,1.25) + strip*vec3(.30,.38,.52);
    c += rim*vec3(.46,.27,1.05) + low*vec3(.05,.17,.24);
    return c;
  }
  vec3 film(float ndv){
    // Thin-film interference, held inside the violet-to-ice range.
    float k = .5+.5*cos(6.2832*(ndv*1.35+.12));
    return mix(vec3(.56,.40,1.), vec3(.62,.90,1.), k);
  }
  vec3 metal(vec3 n, vec3 v){
    float ndv = clamp(dot(n,v),0.,1.);
    float f = pow(1.-ndv,3.);
    vec3 e = studio(reflect(-v,n));
    return e*mix(vec3(.60,.63,.72), film(ndv), .30+.55*f)*(1.+.8*f);
  }
`;

const VERT = /* glsl */ `
  precision highp float; precision highp sampler2D;
  attribute float aId; attribute vec4 aRand;
  uniform sampler2D uPos, uAxis, uSpecTex;
  uniform float uWidth, uRows, uA, uB, uT, uTime, uOff, uAspect, uLevel, uFocus, uReveal, uFraud, uScan;
  uniform vec2 uPtr; uniform float uPtrOn;
  uniform vec4 uMix;
  uniform float uThick[7];
  varying vec3 vN, vV; varying float vY, vLit, vDepth, vHot;
  vec4 fetch(sampler2D t, float f){
    float r = floor(aId/uWidth);
    return texelFetch(t, ivec2(int(aId-r*uWidth), int(f*uRows+r)), 0);
  }
  float energy(vec2 uv){ return dot(texture2D(uSpecTex, uv), uMix); }
  // Resolve one formation to position, height, axis and light.
  void form(float f, out vec4 P, out vec4 X, out float hot){
    P = fetch(uPos,f); X = fetch(uAxis,f); hot = 0.;
    if(f<.5){
      float e = energy(vec2(atan(X.z,X.x)/6.2832+uOff, .5+asin(clamp(X.y,-1.,1.))/3.1416));
      hot = e; if(P.w>0.) P.w += (.27+.5*uLevel)*e;
    } else if(f>1.5 && f<2.5){
      float e = energy(vec2(P.x/3.2*.42+uOff, clamp(.5-P.z/1.8,.01,.99)));
      hot = e; if(P.w>0.) P.w += .62*e;
    } else if(f>2.5 && f<3.5){
      P.w = mix(P.w, mix(P.w,.05,X.w), 1.-uFraud); X.w *= uFraud;
    } else if(f>3.5 && f<4.5){
      P.w += step(.03,P.w)*.03*sin(uTime*.9+P.x*2.4+P.y);
    } else if(f>4.5 && f<5.5){
      float s = exp(-pow((P.y-uScan)*9.,2.));
      hot = s; P.w += .05*s;
    } else if(f>5.5){
      float id = floor(X.w*10.+.5)-1.;
      float on = uFocus<0. ? .35 : (abs(id-uFocus)<.5 ? 1. : 0.);
      X.w = id<0. ? 0. : on;
    } else {
      P.w = .02+.16*pow(.5+.5*sin(P.x*1.5+uTime*.3+1.2*sin(P.z*1.1-uTime*.2)),2.)*(.6+.4*sin(P.z*2.3+P.x*.6));
    }
  }
  void main(){
    vec4 PA,XA,PB,XB; float hA,hB;
    form(uA,PA,XA,hA); form(uB,PB,XB,hB);
    float t = smoothstep(0.,1., clamp((uT*1.45 - aRand.w*.45),0.,1.));
    float arc = sin(t*3.14159);
    vec3 pos = mix(PA.xyz,PB.xyz,t);
    pos += arc*(aRand.xyz-.5)*vec3(.9,.7,1.1);
    float an = arc*(aRand.x-.5)*1.6;
    pos.xz = mat2(cos(an),-sin(an),sin(an),cos(an))*pos.xz;
    vec3 ax = normalize(mix(XA.xyz,XB.xyz,t)+arc*(aRand.zxy-.5)+1e-4);
    float h = mix(PA.w,PB.w,t);
    float lit = mix(XA.w,XB.w,t);
    vHot = mix(hA,hB,t);
    float th = mix(uThick[int(uA)],uThick[int(uB)],t)*step(.0005,h);
    // Pointer: bars rise toward the cursor, in screen space, whatever the scene.
    vec4 c0 = projectionMatrix*modelViewMatrix*vec4(pos,1.);
    vec2 dp = (c0.xy/c0.w-uPtr)*vec2(uAspect,1.);
    float near = exp(-dot(dp,dp)*22.)*uPtrOn;
    h *= 1.+near*.9; h += near*.05*step(.0005,h);
    h *= uReveal; pos *= mix(.82,1.,uReveal);
    vec3 up = abs(ax.y)>.95 ? vec3(1.,0.,0.) : vec3(0.,1.,0.);
    vec3 bx = normalize(cross(up,ax)), bz = cross(ax,bx);
    vec3 local = bx*position.x*th + ax*position.y*h + bz*position.z*th;
    vec3 nn = bx*normal.x/max(th,1e-4) + ax*normal.y/max(h,1e-3) + bz*normal.z/max(th,1e-4);
    vec4 mv = modelViewMatrix*vec4(pos+local,1.);
    vN = normalize(normalMatrix*nn); vV = normalize(-mv.xyz);
    vY = position.y; vLit = lit; vDepth = -mv.z;
    gl_Position = projectionMatrix*mv;
  }
`;
const FRAG = /* glsl */ `
  precision highp float;
  uniform float uDim, uFar, uFloor; uniform vec3 uBg;
  varying vec3 vN, vV; varying float vY, vLit, vDepth, vHot;
  ${LIGHTING}
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    vec3 col = metal(n,v)*mix(.14,1.,smoothstep(0.,.95,vY))*mix(uFloor,1.,smoothstep(.05,.5,vHot+vLit));
    vec3 ramp = mix(vec3(.30,.17,.85), vec3(.60,.88,1.), smoothstep(.25,.85,vHot));
    col += ramp*smoothstep(.12,.9,vHot)*(.18+.62*vY*vY);
    vec3 lamp = mix(vec3(.42,.25,1.),vec3(.78,.72,1.),vY);
    col = mix(col, lamp*(.55+.6*vY)+col*.4, vLit*.9);
    float fog = smoothstep(uFar-1.6,uFar+2.4,vDepth);
    col = col/(1.+.35*col);
    gl_FragColor = vec4(pow(mix(col,uBg,fog),vec3(.4545)), 1.);
    gl_FragColor.rgb = mix(pow(uBg,vec3(.4545)), gl_FragColor.rgb, uDim);
  }
`;
const CORE_VERT = /* glsl */ `
  varying vec3 vN, vV;
  void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }
`;
const CORE_FRAG = /* glsl */ `
  varying vec3 vN, vV; uniform vec3 uBg;
  ${LIGHTING}
  void main(){ vec3 c = metal(normalize(vN),normalize(vV))*.16; gl_FragColor=vec4(pow(uBg*.5+c,vec3(.4545)),1.); }
`;

// Where each scene sits. x and y are fractions of the visible half-width and half-height.
const POSE = {
  sphere: { d: [0.47, -0.02, 1.5, 0.16, 0], m: [0, 0.5, 0.8, 0.16, 0], spin: 0.11, far: 13, floor: 0.42 },
  calm: { d: [0, 0, 1, 0.1, 0], m: [0, 0, 0.9, 0.1, 0], spin: 0, far: 11.2, dim: 0.42 },
  terrain: { d: [0.46, -0.08, 1.16, 0.6, -0.42], m: [0, 0.46, 0.62, 0.62, -0.4], spin: 0, far: 13, floor: 0.32 },
  customers: { d: [-0.46, -0.12, 1.12, 0.6, 0.3], m: [0, 0.44, 0.66, 0.62, 0.3], spin: 0.05, far: 13 },
  shelves: { d: [0.47, 0, 1.12, 0.06, 0.34], m: [0, 0.46, 0.66, 0.06, 0.28], spin: 0, far: 13, floor: 0.85 },
  face: { d: [-0.46, 0, 1.32, 0.02, 0.42], m: [0, 0.47, 0.76, 0.02, 0.35], spin: 0, far: 13 },
  network: { d: [0.44, 0, 1.3, 0, 0], m: [0, 0.47, 0.72, 0, 0], spin: 0, far: 11.5 },
};
const THICK = [0.021, 0.026, 0.017, 0.02, 0.02, 0.017, 0.012];

function start(canvas, opts) {
  const { reduced = false, labels = null } = opts;
  const small = Math.min(innerWidth, innerHeight) < 700 || innerWidth < 900;
  const COUNT = opts.count || (small ? 5200 : 12000);

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const bg = new Color('#0f1118');
  renderer.setClearColor(bg, 1);
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.z = 10;
  const group = new Group();
  scene.add(group);

  const table = buildFormations(COUNT);
  const tex = (data) => {
    const t = new DataTexture(data, table.width, table.rows * FORMATIONS.length, RGBAFormat, FloatType);
    t.minFilter = t.magFilter = NearestFilter;
    t.needsUpdate = true;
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
    uPos: { value: tex(table.pos) }, uAxis: { value: tex(table.axis) }, uSpecTex: { value: spec },
    uWidth: { value: table.width }, uRows: { value: table.rows },
    uA: { value: 0 }, uB: { value: 0 }, uT: { value: 0 }, uTime: { value: 0 }, uOff: { value: 0 },
    uAspect: { value: 1 }, uLevel: { value: 0 }, uFocus: { value: 0 }, uFraud: { value: 1 }, uScan: { value: 0 },
    uReveal: { value: reduced ? 1 : 0 },
    uPtr: { value: new Vector2(9, 9) }, uPtrOn: { value: 0 }, uMix: { value: new Vector4(1, 0, 0, 0) },
    uThick: { value: THICK.map((t) => t * Math.sqrt(12000 / COUNT)) },
    uDim: { value: 1 }, uFloor: { value: 1 }, uFar: { value: 13 }, uBg: { value: bg },
  };
  const bars = new Mesh(geo, new ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG }));
  bars.frustumCulled = false;
  const core = new Mesh(
    new SphereGeometry(0.985, 64, 40),
    new ShaderMaterial({ uniforms: { uBg: U.uBg }, vertexShader: CORE_VERT, fragmentShader: CORE_FRAG }),
  );
  group.add(bars, core);

  const S = {
    route: ['sphere'], pos: 0, time: 0, spin: 0,
    ptr: new Vector2(), ptrEase: new Vector2(), over: 0,
    mix: new Vector4(1, 0, 0, 0), focus: 0, fraud: 1, mic: null, live: true, on: true,
    yaw: 0, pitch: 0, halfW: 1, halfH: 1,
  };

  function resize() {
    const w = innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    S.halfH = Math.tan((camera.fov * Math.PI) / 360) * 10;
    S.halfW = S.halfH * camera.aspect;
    U.uAspect.value = camera.aspect;
    S.portrait = w < 900;
    S.w = w; S.h = h;
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  function pose(dt) {
    const n = S.route.length - 1;
    const p = Math.min(n, Math.max(0, S.pos));
    const i = Math.min(Math.floor(p), Math.max(0, n - 1));
    let t = n ? p - i : 0;
    if (reduced) t = Math.round(t);
    const a = S.route[i], b = S.route[Math.min(n, i + 1)];
    U.uA.value = FORMATIONS.indexOf(a); U.uB.value = FORMATIONS.indexOf(b); U.uT.value = t;
    const e = smooth(t), A = POSE[a], B = POSE[b];
    const pa = S.portrait ? A.m : A.d, pb = S.portrait ? B.m : B.d;
    // Wide poses assume a 16:10 window; narrower ones shrink to fit their half.
    const fit = S.portrait ? Math.min(1.25, S.halfW / 1.15) : Math.min(1, S.halfW / 3.9);
    group.position.set(lerp(pa[0], pb[0], e) * S.halfW, lerp(pa[1], pb[1], e) * S.halfH, 0);
    group.scale.setScalar(lerp(pa[2], pb[2], e) * fit);
    const wNet = (a === 'network' ? 1 - e : 0) + (b === 'network' ? e : 0);
    const wSphere = (a === 'sphere' ? 1 - t : 0) + (b === 'sphere' ? t : 0);
    S.spin += dt * lerp(A.spin, B.spin, e);
    if (hubs[S.focus]) {
      const target = -hubs[S.focus].az;
      let d = (target - S.yaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
      const k = reduced ? 1 : 1 - Math.exp(-dt * 4);
      S.yaw += d * k; S.pitch += (hubs[S.focus].el - S.pitch) * k;
    }
    // Spin fades out for scenes that need to be read from one angle.
    const spinW = lerp(A.spin ? 1 : 0, B.spin ? 1 : 0, e);
    const sway = reduced ? 0 : Math.sin(S.time * 0.35) * 0.06;
    const wrapped = Math.atan2(Math.sin(S.spin), Math.cos(S.spin));
    group.rotation.set(
      lerp(pa[3], pb[3], e) - S.ptrEase.y * 0.12 + S.pitch * wNet,
      lerp(pa[4], pb[4], e) + (spinW > 0.999 ? S.spin : wrapped * spinW) + S.ptrEase.x * 0.2 + sway * (1 - spinW) + S.yaw * wNet,
      0,
    );
    const cs = Math.max(0, wSphere * 2.2 - 1.2) * U.uReveal.value;
    core.visible = cs > 0.02; core.scale.setScalar(Math.max(cs, 0.001));
    U.uDim.value = lerp(A.dim || 1, B.dim || 1, e);
    U.uFar.value = lerp(A.far, B.far, e);
    U.uFloor.value = lerp(A.floor || 1, B.floor || 1, e);
    return wNet;
  }

  // Live microphone: write the newest spectrum column where the sphere faces the visitor.
  let writeCol = -1;
  function listen() {
    const { analyser, bins, rate } = S.mic;
    analyser.getByteFrequencyData(bins);
    const lon = (Math.PI / 2 + group.rotation.y) / (Math.PI * 2);
    const u = lon + 0.16 + U.uOff.value;
    const col = Math.floor((((u % 1) + 1) % 1) * SPEC_W);
    let steps = writeCol < 0 ? 1 : (col - writeCol + SPEC_W) % SPEC_W;
    if (steps > 40) steps = 1;
    let sum = 0;
    const mel = (f) => 2595 * Math.log10(1 + f / 700);
    const lo = mel(80), hi = mel(7600);
    for (let y = 0; y < SPEC_H; y++) {
      const f = 700 * (10 ** ((lo + ((hi - lo) * y) / (SPEC_H - 1)) / 2595) - 1);
      const v = bins[Math.min(bins.length - 1, Math.round((f / (rate / 2)) * bins.length))];
      sum += v;
      for (let s = 0; s < steps; s++) specData[(y * SPEC_W + ((col - s + SPEC_W) % SPEC_W)) * 4 + 3] = v;
    }
    writeCol = col;
    spec.needsUpdate = true;
    return sum / SPEC_H / 255;
  }

  const v3 = new Vector3();
  function placeLabels(w) {
    if (!labels) return;
    const show = w > 0.93;
    labels.style.opacity = show ? 1 : 0;
    if (!show) return;
    group.updateMatrixWorld();
    const mine = nodes.filter((n) => n.cluster === S.focus);
    while (labels.children.length < mine.length) labels.append(document.createElement('span'));
    [...labels.children].forEach((el, i) => {
      const n = mine[i];
      el.hidden = !n;
      if (!n) return;
      if (el.textContent !== n.name) el.textContent = n.name;
      v3.set(...n.p).applyMatrix4(group.matrixWorld).project(camera);
      const x = (v3.x * 0.5 + 0.5) * S.w, y = (0.5 - v3.y * 0.5) * S.h;
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${n.side > 0 ? '16px' : 'calc(-100% - 16px)'},-50%)`;
    });
  }

  function frame(dt) {
    S.time += dt;
    const k = 1 - Math.exp(-dt * 5);
    S.ptrEase.lerp(S.ptr, reduced ? 0 : k);
    U.uTime.value = S.time;
    if (!reduced) U.uOff.value += dt * (S.mic ? 0.09 : 0.022);
    U.uPtr.value.lerp(S.ptr, Math.min(1, k * 2));
    U.uPtrOn.value += ((reduced ? 0 : S.over) - U.uPtrOn.value) * k;
    U.uMix.value.lerp(S.mix, reduced ? 1 : k * 0.7);
    U.uFraud.value += (S.fraud - U.uFraud.value) * (reduced ? 1 : k);
    U.uFocus.value = S.focus;
    U.uScan.value = reduced ? 0.17 : Math.sin(S.time * 0.8) * 1.15;
    U.uReveal.value += (1 - U.uReveal.value) * (reduced ? 1 : 1 - Math.exp(-dt * 2.6));
    const w = pose(dt);
    U.uLevel.value = S.mic ? listen() : U.uLevel.value * (1 - k);
    renderer.render(scene, camera);
    placeLabels(w);
  }

  // Loop with adaptive quality: lower resolution first, then draw only when something changes.
  let raf = 0, last = 0, slow = 0, seen = 0, calm = false;
  const wake = () => { if (!raf && S.on && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
  let calmUntil = 0;
  function loop(now) {
    raf = 0;
    const ms = last ? now - last : 16;
    last = now;
    frame(Math.min(ms, 60) / 1000);
    if (S.live && !reduced && !calm && ++seen > 20) {
      slow = slow * 0.94 + (ms > 34 ? 1 : 0) * 0.06;
      if (slow > 0.75) {
        slow = 0; seen = 0;
        if (dpr > 1) { dpr = 1; resize(); }
        else if (dpr > 0.7) { dpr = 0.7; resize(); }
        else calm = true;
      }
    }
    if ((!reduced && !calm) || S.mic || now < calmUntil) raf = requestAnimationFrame(loop);
  }
  const touch = () => { calmUntil = performance.now() + (reduced ? 50 : 900); wake(); };

  resize();
  addEventListener('resize', () => { resize(); touch(); });
  document.addEventListener('visibilitychange', () => (document.hidden ? (cancelAnimationFrame(raf), (raf = 0)) : wake()));
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.on = false; opts.onLost?.(); });
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      S.ptr.set((e.clientX / S.w) * 2 - 1, 1 - (e.clientY / S.h) * 2); S.over = 1;
      if (calm) touch();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { S.over = 0; });
  }
  if (!opts.manual) wake();

  return {
    setRoute(r) { S.route = r; touch(); },
    setPos(p) { if (p !== S.pos) { S.pos = p; touch(); } },
    setClip(i) { S.mix.set(+(i === 0), +(i === 1), +(i === 2), 0); touch(); },
    setFraud(v) { S.fraud = v; touch(); },
    setFocus(i) { S.focus = i; touch(); },
    setMic(m) {
      S.mic = m; writeCol = -1;
      for (let i = 3; i < specData.length; i += 4) specData[i] = 0;
      S.mix.set(m ? 0 : 1, 0, 0, m ? 1 : 0); touch();
    },
    // Used by tools/capture.py to render exact frames.
    renderAt(pos, seconds) {
      S.live = false; S.on = false; cancelAnimationFrame(raf); raf = 0;
      S.pos = pos; U.uReveal.value = 1;
      for (let i = 0; i < 12; i++) { const r = renderer.render; if (i < 11) renderer.render = () => {}; frame(seconds / 12); renderer.render = r; }
    },
  };
}

window.DoniaScenes = { start };
