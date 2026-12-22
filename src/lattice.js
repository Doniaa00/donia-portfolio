// Hero object: a geodesic network of rods and pearls around a folded, iridescent core.
import {
  Group, Mesh, InstancedMesh, IcosahedronGeometry, SphereGeometry, CylinderGeometry,
  ShaderMaterial, Object3D, Vector3, InstancedBufferAttribute,
} from 'three';
import { LIGHTING } from './lighting.js';

const SOLID_VERT = /* glsl */ `
  attribute float aGlow; varying vec3 vN, vV; varying float vGlow;
  void main(){
    vec4 mv = modelViewMatrix*instanceMatrix*vec4(position,1.);
    vN = normalize(normalMatrix*mat3(instanceMatrix)*normal); vV = normalize(-mv.xyz); vGlow = aGlow;
    gl_Position = projectionMatrix*mv;
  }`;
const SOLID_FRAG = /* glsl */ `
  varying vec3 vN, vV; varying float vGlow;
  ${LIGHTING}
  void main(){
    vec3 c = shade(normalize(vN), normalize(vV), 1.);
    vec3 g = mix(vec3(.10,.13,.62), vec3(.42,.46,1.), uDark);
    gl_FragColor = vec4(finish(mix(c, g+.35*c, vGlow)), 1.);
  }`;
const CORE_VERT = /* glsl */ `
  uniform float uTime, uGrow; varying vec3 vN, vV; varying float vFold;
  float folds(vec3 p){
    float t = uTime*.16;
    vec3 q = p + .55*sin(p.yzx*1.7+t) + .28*sin(p.zxy*3.1-t*1.3);
    float r = sin(q.x*3.2+q.y*1.6)*.5+.5;
    return .15*r*r + .07*sin(q.y*4.-q.z*2.2+t);
  }
  vec3 at(vec3 d){ return d*(.72+folds(d))*mix(.7,1.,uGrow); }
  void main(){
    vec3 d = normalize(position);
    vec3 a = normalize(cross(d, abs(d.y)>.9 ? vec3(1.,0.,0.) : vec3(0.,1.,0.))), b = cross(d,a);
    float e = .012;
    vec3 p = at(d), pa = at(normalize(d+a*e)), pb = at(normalize(d+b*e));
    vec3 n = normalize(cross(pa-p,pb-p)); if(dot(n,d)<0.) n = -n;
    vFold = folds(d);
    vec4 mv = modelViewMatrix*vec4(p,1.);
    vN = normalize(normalMatrix*n); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix*mv;
  }`;
const CORE_FRAG = /* glsl */ `
  varying vec3 vN, vV; varying float vFold;
  ${LIGHTING}
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    vec3 c = shade(n, v, 1.);
    c = mix(c*mix(vec3(.62,.66,.98),vec3(.55,.55,.9),uDark), c, smoothstep(-.02,.14,vFold));
    gl_FragColor = vec4(finish(c), 1.);
  }`;

export function buildLattice(U, { small }) {
  const group = new Group();
  const core = new Mesh(new IcosahedronGeometry(1, small ? 28 : 56), new ShaderMaterial({ uniforms: U, vertexShader: CORE_VERT, fragmentShader: CORE_FRAG }));
  group.add(core);

  // Unique vertices and edges of a subdivided icosahedron.
  const src = new IcosahedronGeometry(1, 2).getAttribute('position');
  const verts = [], key = new Map(), index = [];
  for (let i = 0; i < src.count; i++) {
    const p = new Vector3().fromBufferAttribute(src, i);
    const k = [p.x, p.y, p.z].map((v) => Math.round(v * 1e3)).join();
    if (!key.has(k)) { key.set(k, verts.length); verts.push(p); }
    index.push(key.get(k));
  }
  const edges = new Map();
  for (let i = 0; i < index.length; i += 3)
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const p = index[i + a], q = index[i + b];
      edges.set(`${Math.min(p, q)}-${Math.max(p, q)}`, [p, q]);
    }
  const E = [...edges.values()];
  const hash = (i) => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
  const size = verts.map((_, i) => (hash(i) > 0.86 ? 0.085 : 0.026 + 0.024 * hash(i + 40)));
  const near = verts.map((_, i) => E.map((e, j) => (e.includes(i) ? j : -1)).filter((j) => j >= 0));

  const DUST = small ? 14 : 34, SIGNALS = small ? 8 : 16;
  const mat = new ShaderMaterial({ uniforms: U, vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG });
  const make = (geo, n) => {
    const m = new InstancedMesh(geo, mat, n);
    m.geometry.setAttribute('aGlow', new InstancedBufferAttribute(new Float32Array(n), 1));
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const balls = make(new SphereGeometry(1, small ? 14 : 22, small ? 10 : 16), verts.length + SIGNALS + DUST);
  const rods = make(new CylinderGeometry(1, 1, 1, 8, 1, true), E.length);

  const glow = new Float32Array(verts.length);
  const pos = verts.map((v) => v.clone());
  const sig = Array.from({ length: SIGNALS }, (_, i) => ({ e: Math.floor(hash(i + 7) * E.length), t: hash(i + 90), dir: 1, s: 0.35 + 0.35 * hash(i + 31) }));
  const dust = Array.from({ length: DUST }, (_, i) => {
    const a = hash(i + 200) * 6.283, y = hash(i + 260) * 2 - 1, r = 1.75 + 0.55 * hash(i + 300), q = Math.sqrt(1 - y * y);
    return { p: new Vector3(q * Math.cos(a) * r, y * r * 0.95, q * Math.sin(a) * r), s: 0.008 + 0.017 * hash(i + 340), k: hash(i + 380) * 6 };
  });
  const o = new Object3D(), up = new Vector3(0, 1, 0), d = new Vector3(), v = new Vector3();

  function update(time, dt, pointer, camera, grow) {
    group.updateWorldMatrix(true, false);
    const bg = balls.geometry.getAttribute('aGlow'), rg = rods.geometry.getAttribute('aGlow');
    verts.forEach((base, i) => {
      const wave = 0.035 * Math.sin(time * 0.7 + base.x * 2.2 + base.y * 3.1);
      v.copy(base).applyMatrix4(group.matrixWorld);
      const front = v.z > 0;
      v.project(camera);
      const dist = Math.hypot((v.x - pointer.x) * camera.aspect, v.y - pointer.y);
      const hit = pointer.on && front ? Math.exp(-dist * dist * 16) : 0;
      glow[i] += (hit - glow[i]) * Math.min(1, dt * 7);
      const r = (1.33 + wave + glow[i] * 0.16) * (0.75 + 0.25 * grow);
      pos[i].copy(base).multiplyScalar(r);
      o.position.copy(pos[i]); o.quaternion.identity();
      o.scale.setScalar(size[i] * (1 + glow[i] * 0.7) * grow);
      o.updateMatrix(); balls.setMatrixAt(i, o.matrix); bg.array[i] = glow[i] * 0.85;
    });
    E.forEach(([a, b], j) => {
      d.subVectors(pos[b], pos[a]);
      const L = d.length();
      o.position.addVectors(pos[a], pos[b]).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(up, d.divideScalar(L));
      const w = 0.0062 * grow * (1 + 0.6 * Math.max(glow[a], glow[b]));
      o.scale.set(w, L, w);
      o.updateMatrix(); rods.setMatrixAt(j, o.matrix);
      rg.array[j] = Math.min(glow[a], glow[b]);
    });
    sig.forEach((s, i) => {
      s.t += dt * s.s;
      if (s.t >= 1) {
        const end = E[s.e][s.dir > 0 ? 1 : 0];
        const opts = near[end].filter((j) => j !== s.e);
        s.e = opts[Math.floor(Math.random() * opts.length)];
        s.dir = E[s.e][0] === end ? 1 : -1; s.t = 0;
      }
      const [a, b] = E[s.e];
      o.position.lerpVectors(pos[a], pos[b], s.dir > 0 ? s.t : 1 - s.t);
      o.quaternion.identity(); o.scale.setScalar(0.02 * grow); o.updateMatrix();
      const k = verts.length + i;
      balls.setMatrixAt(k, o.matrix); bg.array[k] = 1;
    });
    dust.forEach((p, i) => {
      o.position.copy(p.p); o.position.y += 0.07 * Math.sin(time * 0.5 + p.k);
      o.quaternion.identity(); o.scale.setScalar(p.s * grow); o.updateMatrix();
      const k = verts.length + SIGNALS + i;
      balls.setMatrixAt(k, o.matrix); bg.array[k] = i % 5 === 0 ? 0.7 : 0;
    });
    balls.instanceMatrix.needsUpdate = rods.instanceMatrix.needsUpdate = true;
    bg.needsUpdate = rg.needsUpdate = true;
  }
  return { group, core, balls, rods, update };
}
