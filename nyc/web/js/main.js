// New York City: streamed five-borough map with a custom WebGL2 renderer.
import * as THREE from '../lib/three.module.min.js';
import './terrain.js';
import * as S from './shaders.js';
import * as G from './props.js';
import { initUI } from './ui.js';
import { loadLife, stepLife, lives } from './life.js';

const X0 = -22500,
  Y0 = -25500,
  TS = 500,
  NT = 102,
  PT = 6,
  NP = 17,
  $ = (id) => document.getElementById(id);
const touch = matchMedia('(pointer:coarse)').matches,
  small = Math.min(screen.width, screen.height) < 820;
const TIERS = {
  low: { view: 1300, detail: 170, samples: 0, px: 1, refl: 0.3, steps: 10, cars: 50, rain: 2500, signs: 40 },
  medium: { view: 2000, detail: 240, samples: 2, px: 1.35, refl: 0.4, steps: 14, cars: 90, rain: 5000, signs: 64 },
  high: { view: 3000, detail: 330, samples: 4, px: 1.6, refl: 0.5, steps: 20, cars: 160, rain: 9000, signs: 96 },
  ultra: { view: 4600, detail: 450, samples: 4, px: 2, refl: 0.75, steps: 30, cars: 220, rain: 13000, signs: 96 },
};
export const opt = {
  tier: touch && small ? 'medium' : 'high',
  hour: 20.4,
  rain: 0.8,
  fog: 0.5,
  bloom: 0.6,
  refl: true,
  grade: 'Natural',
  drops: true,
  mode: 'fly',
  traffic: true,
};
try {
  Object.assign(opt, JSON.parse(localStorage.getItem('nyc-look') || '{}'));
} catch {}
if (!TIERS[opt.tier]) opt.tier = 'high';
let Q = TIERS[opt.tier];

const only = new URLSearchParams(location.search).get('only'), // load just these add-on files
  solo = new URLSearchParams(location.search).has('solo'); // leave the city out
const manual = new URLSearchParams(location.search).has('still'); // tests step the page by hand
const canvas = $('view'),
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
    depth: false,
  });
renderer.autoClear = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.info.autoReset = false;
const gl = renderer.getContext();
const cam = new THREE.PerspectiveCamera(62, 1, 0.3, 45000),
  mir = new THREE.PerspectiveCamera();
mir.layers.set(1);
cam.layers.enableAll();
const Land = globalThis.Terrain,
  ground = (x, z) => Land.at(x, -z); // height of the land at a world position
export const eye = { x: 190, y: 9, z: 745, g: 0, yaw: 2.12, pitch: 0.13, vx: 0, vy: 0, vz: 0 }; // yaw: 0 east, counter-clockwise

// ---------- shared uniforms ----------
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  u = (v) => ({ value: v });
const U = {
  uTime: u(0),
  uWet: u(1),
  uNight: u(1),
  uRefl: u(0),
  uLit: u(1),
  uSkyT: u(V3()),
  uSkyH: u(V3()),
  uSunDir: u(V3(0, 1, 0)),
  uSunC: u(V3()),
  uAmbS: u(V3()),
  uAmbG: u(V3()),
  uCloud: u(V3()),
  uLMc: u(V3(0, 0, 640)),
  tLM: u(null),
  tNoise: u(null),
  tAlb: u(null),
  tNrm: u(null),
  uPx: u(1),
  uCamW: u(V3()),
  tHt: u(null),
  uPlane: u(0),
};
const mk = (vs, fs, ex = {}, o = {}) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: S.COMMON + vs,
    fragmentShader: S.COMMON + fs,
    uniforms: { ...U, ...ex },
    ...o,
  });
const raw = (fs, ex, o = {}) =>
  new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: 'precision highp float;' + S.fsVert,
    fragmentShader: fs,
    uniforms: ex,
    depthTest: false,
    depthWrite: false,
    ...o,
  });
{
  // seamless value noise
  const n = 256,
    d = new Uint8Array(n * n * 4);
  let s = 77;
  const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) {
    const acc = new Float32Array(n * n);
    let amp = 1,
      tot = 0;
    for (const g of [8, 16, 32, 64]) {
      const a = Float32Array.from({ length: g * g }, r),
        st = n / g;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const X = x / st,
            Y = y / st,
            i = X | 0,
            j = Y | 0;
          let f = X - i,
            h = Y - j;
          f = f * f * (3 - 2 * f);
          h = h * h * (3 - 2 * h);
          const q = (i, j) => a[(j % g) * g + (i % g)];
          acc[y * n + x] +=
            amp * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h);
        }
      tot += amp;
      amp *= 0.55;
    }
    for (let i = 0; i < n * n; i++) d[i * 4 + c] = Math.max(0, Math.min(255, ((acc[i] / tot - 0.5) * 1.75 + 0.5) * 255));
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  U.tNoise.value = t;
}

// ---------- scenes and materials ----------
const scene = new THREE.Scene(),
  groundScene = new THREE.Scene(),
  lmScene = new THREE.Scene(),
  fsScene = new THREE.Scene(),
  fsCam = new THREE.Camera();
scene.matrixAutoUpdate = groundScene.matrixAutoUpdate = false;
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const fsMesh = new THREE.Mesh(tri);
fsMesh.frustumCulled = false;
fsScene.add(fsMesh);
const mask = new THREE.DataTexture(new Uint8Array(NT * NT), NT, NT, THREE.RedFormat);
mask.unpackAlignment = 1;
mask.needsUpdate = true;
const mat = {
  solid: mk(S.solidVert, S.solidFrag),
  id: mk(S.idVert, S.idFrag, {}, { depthWrite: false, side: THREE.DoubleSide }),
  landMirror: mk(S.groundVert, S.landMirror, { uSnap: u(new THREE.Vector2()), tFar: u(null) }, { side: THREE.DoubleSide }),
  landDepth: mk(S.groundVert, 'void main(){}', { uSnap: u(new THREE.Vector2()) }, { colorWrite: false, side: THREE.DoubleSide }),
  detail: mk(S.solidVert, S.solidFrag, {}, { side: THREE.DoubleSide }),
  ground: mk(
    S.groundVert,
    S.groundFrag,
    {
      tW: u(null),
      tP: u(null),
      tRef: u(null),
      tFar: u(null),
      uRes: u(new THREE.Vector2()),
      uTM: u(new THREE.Matrix4()),
      uRefOn: u(1),
      uSnap: u(new THREE.Vector2()),
    },
    { side: THREE.DoubleSide },
  ),
  sky: mk(S.skyVert, S.skyFrag, {}, { depthWrite: false, depthFunc: THREE.LessEqualDepth }),
  prop: mk(S.propVert, S.propFrag, { uOn: u(1) }),
  car: mk('#define CAR\n' + S.propVert, '#define CAR\n' + S.propFrag, { uOn: u(1) }),
  parked: mk('#define CAR\n' + S.propVert, '#define CAR\n' + S.propFrag, { uOn: u(0) }),
  signal: mk('#define SIGNAL\n' + S.propVert, '#define SIGNAL\n' + S.propFrag),
  tree: mk(S.treeVert, S.treeFrag, { tLeaf: u(G.leafTexture()) }, { side: THREE.DoubleSide }),
  sign: mk(S.signVert, S.signFrag, { tAtlas: u(null) }, { side: THREE.DoubleSide }),
  pts: mk(
    S.ptsVert,
    S.ptsFrag,
    {},
    { transparent: true, premultipliedAlpha: true, blending: THREE.AdditiveBlending, depthWrite: false },
  ),
  str: mk(
    S.strVert,
    S.strFrag,
    {},
    { transparent: true, premultipliedAlpha: true, blending: THREE.AdditiveBlending, depthWrite: false },
  ),
  rain: mk(
    S.rainVert,
    S.rainFrag,
    { uVel: u(V3()), uRain: u(1) },
    { transparent: true, premultipliedAlpha: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide },
  ),
  lm: new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: 'precision highp float;' + S.lmVert,
    fragmentShader: S.lmFrag,
    uniforms: { uC: U.uLMc },
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    side: THREE.DoubleSide,
  }),
};
const add = (m, order = 0, mirror = false) => {
  m.frustumCulled = m.frustumCulled && !!m.geometry.boundingSphere;
  m.renderOrder = order;
  if (mirror) m.layers.enable(1);
  m.matrixAutoUpdate = false;
  m.updateMatrix();
  scene.add(m);
  return m;
};
// The land: one mesh of nested rings, 25 m triangles near the camera and doubling outwards. The shader sets the heights.
const landG = (() => {
  const P = [],
    I = [],
    K = 64,
    at = new Map();
  for (let l = 0; l < 6; l++) {
    const s = 1 << l,
      id = (i, j) => {
        const k = `${i * s},${j * s},${l}`;
        let v = at.get(k);
        if (v === undefined) {
          at.set(k, (v = P.length / 3));
          P.push(i * s, j * s, Math.max(Math.abs(i), Math.abs(j)) === K && l < 5 ? s : 0);
        }
        return v;
      };
    for (let j = -K; j < K; j++)
      for (let i = -K; i < K; i++) {
        if (l && i >= -K / 2 && i < K / 2 && j >= -K / 2 && j < K / 2) continue;
        const a = id(i, j),
          b = id(i + 1, j),
          c = id(i, j + 1),
          d = id(i + 1, j + 1);
        I.push(a, b, d, a, d, c);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(P), 3));
  g.setIndex(I);
  return g;
})();
const gm = new THREE.Mesh(landG, mat.ground);
gm.frustumCulled = false;
add(gm, 5, true);
const gd = new THREE.Mesh(landG, mat.landDepth); // hides streets that lie behind a hill
gd.frustumCulled = false;
gd.renderOrder = -1;
groundScene.add(gd);
const sm = new THREE.Mesh(tri, mat.sky);
sm.frustumCulled = false;
add(sm, 6, true);

// ---------- render targets ----------
const HF = THREE.HalfFloatType;
let rtMain,
  rtId,
  rtRef,
  rtFog,
  chain = [],
  up = [],
  W = 1,
  H = 1,
  scale = 1;
const rt = (w, h, o = {}) =>
  new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
    depthBuffer: false,
    type: HF,
    generateMipmaps: false,
    ...o,
  });
const rtLM = rt(512, 512);
U.tLM.value = rtLM.texture;
function resize() {
  const w = innerWidth,
    h = innerHeight,
    pr = Math.min(devicePixelRatio || 1, Q.px) * scale;
  renderer.setPixelRatio(1);
  renderer.setSize(Math.round(w * pr), Math.round(h * pr), false);
  W = canvas.width;
  H = canvas.height;
  cam.aspect = w / h;
  cam.fov = w < h ? 74 : 60;
  cam.updateProjectionMatrix();
  for (const r of [rtMain, rtId, rtRef, rtFog, ...chain, ...up]) r?.dispose();
  rtMain = rt(W, H, { depthBuffer: true, samples: Q.samples });
  rtMain.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  rtId = new THREE.WebGLRenderTarget(W, H, { count: 2, depthBuffer: true, samples: Q.samples, generateMipmaps: false });
  rtRef = rt(W * Q.refl, H * Q.refl, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  rtFog = rt(W / 2, H / 2);
  chain = [];
  up = [];
  for (let i = 1; i <= 6; i++) {
    chain.push(rt(W >> i, H >> i));
    if (i < 6) up.push(rt(W >> i, H >> i));
  }
  mat.ground.uniforms.tW.value = rtId.textures[0];
  mat.ground.uniforms.tP.value = rtId.textures[1];
  mat.ground.uniforms.tRef.value = rtRef.texture;
  mat.ground.uniforms.uRes.value.set(W, H);
  U.uPx.value = H / (2 * Math.tan(cam.fov * 0.00872665));
}

// ---------- lighting by hour ----------
const KEY = [
  [
    0,
    [0.005, 0.008, 0.02],
    [0.027, 0.024, 0.032],
    [0.35, 0.62, -0.7],
    [0.01, 0.014, 0.024],
    [0.036, 0.043, 0.062],
    [0.044, 0.033, 0.023],
    [0.034, 0.028, 0.032],
    1,
    0.55,
  ],
  [
    5,
    [0.014, 0.02, 0.042],
    [0.08, 0.064, 0.072],
    [0.35, 0.62, -0.7],
    [0.01, 0.014, 0.024],
    [0.028, 0.034, 0.052],
    [0.026, 0.02, 0.016],
    [0.06, 0.05, 0.055],
    1,
    0.35,
  ],
  [
    6.8,
    [0.13, 0.19, 0.33],
    [0.62, 0.4, 0.3],
    [0.92, 0.12, -0.3],
    [0.55, 0.3, 0.16],
    [0.19, 0.22, 0.3],
    [0.1, 0.085, 0.075],
    [0.42, 0.3, 0.28],
    0.45,
    0.7,
  ],
  [
    9,
    [0.34, 0.43, 0.54],
    [0.7, 0.73, 0.75],
    [0.7, 0.5, -0.5],
    [0.55, 0.5, 0.42],
    [0.5, 0.56, 0.63],
    [0.2, 0.19, 0.175],
    [0.66, 0.68, 0.72],
    0,
    0.35,
  ],
  [
    16,
    [0.35, 0.43, 0.53],
    [0.72, 0.72, 0.7],
    [-0.6, 0.5, 0.6],
    [0.55, 0.49, 0.38],
    [0.5, 0.55, 0.61],
    [0.2, 0.19, 0.17],
    [0.68, 0.68, 0.69],
    0,
    0.4,
  ],
  [
    18.6,
    [0.1, 0.15, 0.3],
    [0.5, 0.31, 0.25],
    [-0.95, 0.1, 0.2],
    [0.62, 0.27, 0.11],
    [0.2, 0.21, 0.3],
    [0.13, 0.1, 0.085],
    [0.32, 0.21, 0.22],
    0.5,
    0.95,
  ],
  [
    20,
    [0.01, 0.024, 0.07],
    [0.066, 0.056, 0.08],
    [-0.8, 0.3, 0.4],
    [0.02, 0.02, 0.034],
    [0.062, 0.073, 0.112],
    [0.056, 0.042, 0.032],
    [0.055, 0.045, 0.062],
    0.95,
    1,
  ],
  [
    22,
    [0.006, 0.01, 0.026],
    [0.032, 0.028, 0.038],
    [0.35, 0.62, -0.7],
    [0.01, 0.014, 0.024],
    [0.04, 0.047, 0.068],
    [0.046, 0.034, 0.024],
    [0.036, 0.03, 0.036],
    1,
    0.85,
  ],
  [
    24,
    [0.005, 0.008, 0.02],
    [0.027, 0.024, 0.032],
    [0.35, 0.62, -0.7],
    [0.01, 0.014, 0.024],
    [0.036, 0.043, 0.062],
    [0.044, 0.033, 0.023],
    [0.05, 0.04, 0.04],
    1,
    0.55,
  ],
];
const EXPO = (h) => 1 + 0.75 * U.uNight.value;
function setHour(h) {
  let i = 0;
  while (i < KEY.length - 2 && KEY[i + 1][0] < h) i++;
  const a = KEY[i],
    b = KEY[i + 1],
    t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))),
    m = (n, k) => U[n].value.set(...a[k].map((v, j) => v + (b[k][j] - v) * t));
  m('uSkyT', 1);
  m('uSkyH', 2);
  m('uSunDir', 3);
  U.uSunDir.value.normalize();
  m('uSunC', 4);
  m('uAmbS', 5);
  m('uAmbG', 6);
  m('uCloud', 7);
  U.uNight.value = a[8] + (b[8] - a[8]) * t;
  U.uLit.value = a[9] + (b[9] - a[9]) * t;
}
export const GRADES = {
  Natural: {
    sat: 1.05,
    con: 1.04,
    lift: [0, 0, 0],
    gamma: [1, 1, 1],
    gain: [1, 1, 1],
    sh: [0.48, 0.5, 0.54],
    hi: [0.52, 0.5, 0.47],
    vig: 0.35,
    grain: 0.035,
  },
  'Neon noir': {
    sat: 1.28,
    con: 1.14,
    lift: [0.008, 0, 0.022],
    gamma: [0.97, 0.95, 1.04],
    gain: [1.05, 0.98, 1.08],
    sh: [0.5, 0.43, 0.64],
    hi: [0.56, 0.48, 0.52],
    vig: 0.55,
    grain: 0.05,
  },
  'Gotham teal': {
    sat: 0.82,
    con: 1.16,
    lift: [0, 0.004, 0.008],
    gamma: [0.95, 1, 1.03],
    gain: [1.04, 1, 0.94],
    sh: [0.4, 0.53, 0.6],
    hi: [0.57, 0.5, 0.41],
    vig: 0.55,
    grain: 0.055,
  },
  '1970s print': {
    sat: 0.88,
    con: 0.96,
    lift: [0.03, 0.02, 0.012],
    gamma: [1.05, 1, 0.93],
    gain: [1.05, 0.99, 0.86],
    sh: [0.54, 0.5, 0.45],
    hi: [0.55, 0.51, 0.42],
    vig: 0.45,
    grain: 0.09,
  },
  'Black and white': {
    sat: 0,
    con: 1.18,
    lift: [0, 0, 0],
    gamma: [1, 1, 1],
    gain: [1, 1, 1],
    sh: [0.5, 0.5, 0.5],
    hi: [0.5, 0.5, 0.5],
    vig: 0.55,
    grain: 0.09,
  },
};

// ---------- tiles ----------
const tiles = new Map(),
  packs = new Map(),
  workers = [];
let city = null,
  inflight = 0;
export let near = [];
const NW = touch ? 1 : 2;
for (let i = 0; i < NW; i++) {
  const w = new Worker(new URL('./worker.js' + (only === null ? '' : '?only=' + only), import.meta.url));
  w.onmessage = onWork;
  w.onerror = (e) => fail('The map worker could not start. ' + (e.message || ''));
  workers.push(w);
}
export function fail(m) {
  const e = $('loadmsg');
  if (e) e.textContent = m;
  console.error(m);
}
const abs = (p) => new URL(p, document.baseURI).href;
function geo(g) {
  const b = new THREE.BufferGeometry(),
    a = (n, k, nm) => b.setAttribute(n, new THREE.BufferAttribute(g[k], 4, nm));
  a('aP', 'P', false);
  a('aU', 'U', false);
  a('aN', 'N', true);
  a('aC', 'C', true);
  a('aS', 'S', false);
  b.setIndex(new THREE.BufferAttribute(g.I, 1));
  const [x0, y0, z0, x1, y1, z1] = g.box;
  b.boundingSphere = new THREE.Sphere(V3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2);
  return b;
}
const lampG = G.lampGeo(),
  parkG = G.parkLampGeo(),
  sigG = G.signalGeo(),
  carG = G.carGeo(),
  miscG = [0, 1, 2, 3, 4, 5].map(G.miscGeo),
  [treeN, treeF] = G.treeGeos();
function inst(base, n, attrs) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  g.instanceCount = n;
  for (const [k, a, m] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, m));
  g.boundingSphere = new THREE.Sphere(V3(250, 20, -250), 400);
  return g;
}
const PAINT = [
  [0.55, 0.55, 0.56],
  [0.03, 0.03, 0.034],
  [0.18, 0.19, 0.2],
  [0.66, 0.66, 0.64],
  [0.05, 0.09, 0.2],
  [0.3, 0.03, 0.03],
  [0.34, 0.35, 0.36],
  [0.07, 0.12, 0.09],
  [0.32, 0.28, 0.2],
];

function onWork({ data: m }) {
  if (m.type === 'pack') {
    const p = packs.get(m.id);
    if (p) p.ok = true;
    loaded.bytes += m.bytes;
    loaded.n++;
  } else if (m.type === 'tile') {
    inflight--;
    const T = tiles.get(m.t);
    if (T && m.g) mount(T, m.g);
    else if (T) T.state = 3;
  } else if (m.type === 'marks') for (const L of m.list) marks.set(L.id, L);
  else if (m.type === 'mark') onMark(m);
  else if (m.type === 'sky') {
    for (const { k, g } of m.g) {
      const px = k % NP,
        py = (k / NP) | 0,
        me = new THREE.Mesh(
          geo(g),
          mk('#define SKYLINE\n' + S.solidVert, S.solidFrag, { tMask: u(mask), uPack: u(new THREE.Vector2(px * PT, py * PT)) }),
        );
      me.position.set(X0 + px * PT * TS, 0, -(Y0 + py * PT * TS));
      add(me, 1, true);
    }
    for (const b of m.bridges) {
      const me = new THREE.Mesh(geo(b.g), mat.detail);
      me.position.set(b.x, b.gy || 0, -b.y);
      add(me, 0, true);
      if (b.lamp?.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(b.lamp, 3));
        g.computeBoundingSphere();
        const q = new THREE.Points(g, mat.str);
        q.position.copy(me.position);
        add(q, 8, true);
      }
    }
    loaded.sky = true;
  } else if (m.type === 'error') {
    console.warn('map data', m.of, m.id, m.msg);
    if (m.of === 'tile') {
      inflight--;
      const T = tiles.get(m.id);
      if (T) T.state = 3;
    } else if (m.of === 'pack') {
      const p = packs.get(m.id);
      if (p) {
        p.err = (p.err || 0) + 1;
        p.retry = performance.now() + 2500 * p.err;
      }
    } else if (m.of === 'mark' || m.of === 'landmark') {
      const L = marks.get(m.id);
      if (L) L.none = !(L.busy = L.hasFar = false);
    } else fail('The skyline did not load. Check your connection and reload.');
  }
}
// ---------- hand-made landmarks: a cheap model from far away, the full one near it ----------
const marks = new Map();
function onMark(m) {
  const L = marks.get(m.id);
  L.busy = false;
  if (!m.g) return m.far ? (L.hasFar = false) : (L.none = true);
  const me = new THREE.Mesh(geo(m.g), mat.solid);
  me.position.set(m.x, 0, -m.n);
  me.scale.setScalar(m.k);
  add(me, 0, true);
  const o = { me, lights: m.lights };
  if (m.beads.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.beads, 3));
    g.computeBoundingSphere();
    o.beads = new THREE.Points(g, mat.str);
    o.beads.position.set(m.x, 0, -m.n);
    add(o.beads, 8, true);
  }
  L[m.far ? 'farM' : 'nearM'] = o;
  L[m.far ? 'farTris' : 'tris'] = m.g.I.length / 3;
  dirty = true;
}
function landmarks() {
  let busy = 0;
  const want = [];
  for (const L of marks.values()) {
    const d = Math.hypot(L.x - eye.x, L.n + eye.z);
    if (L.busy) busy++;
    if (L.nearM && d > L.range * 1.3 + 200) {
      for (const k of ['me', 'beads'])
        if (L.nearM[k]) {
          scene.remove(L.nearM[k]);
          L.nearM[k].geometry.dispose();
        }
      L.nearM = null;
    }
    if (!L.busy && !L.nearM && !L.none && d < L.range) want.push([d, L, false]);
    else if (!L.busy && L.hasFar && !L.farM) want.push([d + 1e5, L, true]);
    for (const k of ['me', 'beads']) if (L.farM?.[k]) L.farM[k].visible = !L.nearM;
  }
  want.sort((a, b) => a[0] - b[0]);
  for (const [, L, far] of want) {
    if (busy >= NW) break;
    busy++;
    L.busy = true;
    workers[busy % NW].postMessage({ type: 'mark', id: L.id, far });
  }
  loaded.marks = want.length + busy;
}
export const loaded = { bytes: 0, n: 0, sky: false, tex: 0, ready: 0 };
function mount(T, g) {
  T.g = g;
  T.state = 2;
  T.m = [];
  const px = X0 + T.tx * TS,
    pz = -(Y0 + T.ty * TS),
    put = (me, max, order, mirror, sc = scene) => {
      me.position.set(px, 0, pz);
      me.matrixAutoUpdate = false;
      me.updateMatrix();
      me.updateMatrixWorld(true);
      me.renderOrder = order;
      if (mirror) me.layers.enable(1);
      me.userData.max = max;
      me.visible = false;
      sc.add(me);
      T.m.push(me);
      return me;
    };
  if (g.solid) put(new THREE.Mesh(geo(g.solid), mat.solid), 1e9, 0, true);
  if (g.detail) put(new THREE.Mesh(geo(g.detail), mat.detail), 'detail', 0, false);
  for (const [k, sc, max] of [
    ['addN', 0.2, 'detail'],
    ['addF', 0.5, 1e9],
  ])
    if (g[k]) {
      const me = new THREE.Mesh(geo(g[k]), mat.solid);
      me.scale.setScalar(sc);
      put(me, max, 0, true);
    }
  const q = g.ground,
    P = new THREE.BufferAttribute(q.P, 4),
    A = new THREE.BufferAttribute(q.Q, 4),
    K = new THREE.BufferAttribute(q.K, 4),
    bs = new THREE.Sphere(V3(250, 0, -250), 640);
  q.L.forEach((ix, i) => {
    if (!ix.length) return;
    const b = new THREE.BufferGeometry();
    b.setAttribute('aP', P);
    b.setAttribute('aQ', A);
    b.setAttribute('aK', K);
    b.setIndex(new THREE.BufferAttribute(ix, 1));
    b.boundingSphere = bs;
    put(new THREE.Mesh(b, mat.id), 1e9, i, false, groundScene);
  });
  const split = (a, n, f) => {
    const o = [];
    for (let i = 0; i < a.length; i += n) if (f(a, i)) for (let j = 0; j < n; j++) o.push(a[i + j]);
    return o;
  };
  const lamps = (f, base) => {
    const a = split(g.lamps, 5, f),
      n = a.length / 5;
    if (!n) return;
    const A = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) A.set([a[i * 5], a[i * 5 + 1], a[i * 5 + 2], a[i * 5 + 3]], i * 4);
    put(
      new THREE.Mesh(
        inst(base, n, [
          ['iA', A, 4],
          ['iB', new Float32Array(n * 4), 4],
        ]),
        mat.prop,
      ),
      700,
      0,
      true,
    );
  };
  lamps((a, i) => a[i + 4] < 2, lampG);
  lamps((a, i) => a[i + 4] === 2, parkG);
  if (g.sig.length) {
    const n = g.sig.length / 5,
      A = new Float32Array(n * 4),
      B = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const [x, y, z, yaw, w] = g.sig.subarray(i * 5, i * 5 + 5);
      A.set([x, y, z, yaw], i * 4);
      B.set([w, yaw, 0, 0], i * 4);
    }
    put(
      new THREE.Mesh(
        inst(sigG, n, [
          ['iA', A, 4],
          ['iB', B, 4],
        ]),
        mat.signal,
      ),
      480,
      0,
      true,
    );
  }
  if (g.trees.length) {
    const n = g.trees.length / 4;
    T.tn = put(new THREE.Mesh(inst(treeN, n, [['iA', g.trees, 4]]), mat.tree), 'tree', 0, false);
    T.tf = put(new THREE.Mesh(inst(treeF, n, [['iA', g.trees, 4]]), mat.tree), 'treefar', 0, true);
  }
  if (g.cars.length) {
    const n = g.cars.length / 5,
      pk = kinds.filter((k) => k.parked > 0),
      tot = pk.reduce((a, k) => a + k.parked, 0),
      by = new Map(pk.map((k) => [k, []]));
    for (let i = 0; i < n; i++) {
      const c = g.cars.subarray(i * 5, i * 5 + 5);
      let r = ((c[4] * 7919) % 1) * tot,
        k = pk[0];
      for (const q of pk) if ((r -= q.parked) <= 0 && ((k = q), true)) break;
      by.get(k).push(c);
    }
    for (const [k, l] of by) {
      if (!l.length) continue;
      const A = new Float32Array(l.length * 4),
        B = new Float32Array(l.length * 4);
      l.forEach(([x, y, z, yaw, r], i) => {
        A.set([x, y, z, yaw], i * 4);
        B.set([...k.paint[((r * 97) % k.paint.length) | 0], r > 0.55 ? 3 : 1], i * 4);
      });
      put(
        new THREE.Mesh(
          inst(k.geo, l.length, [
            ['iA', A, 4],
            ['iB', B, 4],
          ]),
          mat.parked,
        ),
        'cars',
        0,
        false,
      );
    }
  }
  for (let id = 0; id < 6; id++) {
    const a = split(g.misc, 5, (a, i) => a[i + 3] === id),
      n = a.length / 5;
    if (!n) continue;
    const A = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) A.set([a[i * 5], a[i * 5 + 1], a[i * 5 + 2], a[i * 5 + 4]], i * 4);
    put(
      new THREE.Mesh(
        inst(miscG[id], n, [
          ['iA', A, 4],
          ['iB', new Float32Array(n * 4), 4],
        ]),
        mat.prop,
      ),
      id > 3 ? 320 : 170,
      0,
      false,
    );
  }
  mask.image.data[T.t] = 255;
  mask.needsUpdate = true;
  dirty = true;
}
let dirty = true;
function unmount(T) {
  for (const m of T.m || []) {
    m.parent.remove(m);
    m.geometry.dispose();
  }
  mask.image.data[T.t] = 0;
  mask.needsUpdate = true;
  tiles.delete(T.t);
  dirty = true;
}
function stream() {
  if (solo) return void (loaded.pend = 0);
  const R = Math.min(Q.view, Q.view * (0.75 + Math.min(1, (eye.y - eye.g) / 500))),
    cx = (eye.x - X0) / TS,
    cy = (-eye.z - Y0) / TS,
    n = Math.ceil(R / TS) + 1,
    want = [];
  for (let y = Math.floor(cy) - n; y <= cy + n; y++)
    for (let x = Math.floor(cx) - n; x <= cx + n; x++) {
      if (x < 0 || y < 0 || x >= NT || y >= NT) continue;
      const d = Math.hypot(Math.max(x - cx, 0, cx - x - 1), Math.max(y - cy, 0, cy - y - 1)) * TS;
      if (d < R) {
        const id = ((y / PT) | 0) * NP + ((x / PT) | 0);
        if (city.has.has(id))
          want.push([
            d + (-Math.cos(eye.yaw) * (x + 0.5 - cx) - Math.sin(eye.yaw) * (y + 0.5 - cy)) * 90,
            d,
            y * NT + x,
            id,
            x,
            y,
          ]);
      }
    }
  want.sort((a, b) => a[0] - b[0]);
  const keep = new Set();
  let pend = 0,
    close = 0,
    closeAll = 0;
  for (const [, d, t, id, x, y] of want) {
    keep.add(id);
    let T = tiles.get(t);
    if (d < 900) {
      closeAll++;
      if (!T || T.state < 2) close++;
    }
    if (T) {
      T.d = d;
      if (T.state < 2) pend++;
      if (T.state) continue;
    } else pend++;
    let p = packs.get(id);
    if (!p) (packs.set(id, (p = { ok: false, w: (((id % NP) >> 1) + (((id / NP) | 0) >> 1)) % NW, retry: 0 })), ask(p, id));
    else if (!p.ok && p.retry && performance.now() > p.retry) {
      p.retry = 0;
      ask(p, id);
    }
    if (p.ok && inflight < NW * 2) {
      inflight++;
      tiles.set(t, { t, tx: x, ty: y, d, state: 1, m: [] });
      workers[p.w].postMessage({ type: 'tile', t });
    }
  }
  loaded.pend = pend;
  loaded.close = close;
  loaded.closeAll = closeAll;
  for (const T of [...tiles.values()]) {
    const d = Math.hypot(Math.max(T.tx - cx, 0, cx - T.tx - 1), Math.max(T.ty - cy, 0, cy - T.ty - 1)) * TS;
    T.d = d;
    if (d > R * 1.2 + 250 && T.state >= 2) unmount(T);
  }
  for (const [id, p] of packs)
    if (p.ok && !keep.has(id)) {
      const x = ((id % NP) + 0.5) * PT,
        y = (((id / NP) | 0) + 0.5) * PT;
      if (Math.hypot(x - cx, y - cy) * TS > R + 5500) {
        workers[p.w].postMessage({ type: 'drop', id });
        packs.delete(id);
      }
    }
}
const ask = (p, id) => {
  const [f, off, len] = city.files[id];
  workers[p.w].postMessage({ type: 'pack', id, url: abs(`data/${f}.bin`), off, len });
};
function visibility() {
  const hi = Math.max(0, eye.y - eye.g - 60) * 0.8;
  for (const T of tiles.values())
    for (const m of T.m) {
      const x = m.userData.max,
        d = T.d + hi;
      m.visible =
        typeof x === 'number'
          ? d < x
          : x === 'detail'
            ? d < Q.detail
            : x === 'cars'
              ? d < Q.detail * 1.1
              : x === 'tree'
                ? d < Q.detail * 0.45
                : d >= Q.detail * 0.45 && d < Q.view * 0.55;
    }
}

// ---------- nearby data: light map, signs, traffic network ----------
const quadG = new THREE.BufferGeometry();
quadG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
quadG.setIndex([0, 1, 2, 0, 2, 3]);
const lightBuf = (n) => {
  const g = new THREE.InstancedBufferGeometry();
  g.index = quadG.index;
  g.setAttribute('position', quadG.attributes.position);
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.instanceCount = 0;
  const m = new THREE.Mesh(g, mat.lm);
  m.frustumCulled = false;
  lmScene.add(m);
  return g;
};
const lmStatic = lightBuf(9000),
  lmCars = lightBuf(700);
let lastSet = [1e9, 1e9],
  net = { e: [], n: new Map() };
const nk = (x, z) => Math.round(x / 3) * 100003 + Math.round(z / 3);
function rebuild() {
  if (!dirty && Math.hypot(eye.x - lastSet[0], eye.z - lastSet[1]) < 22) return;
  dirty = false;
  lastSet = [eye.x, eye.z];
  near = [...tiles.values()].filter((T) => T.state === 2 && T.d < 420);
  let k = 0;
  const P = lmStatic.attributes.iP,
    C = lmStatic.attributes.iC;
  for (const T of near) {
    const l = T.g.lights,
      ox = X0 + T.tx * TS,
      oz = -(Y0 + T.ty * TS);
    for (let i = 0; i < l.length && k < 9000; i += 6) {
      const x = l[i] + ox,
        z = l[i + 1] + oz;
      if (Math.abs(x - eye.x) > 350 || Math.abs(z - eye.z) > 350) continue;
      P.setXYZ(k, x, z, l[i + 2]);
      C.setXYZ(k++, l[i + 3], l[i + 4], l[i + 5]);
    }
  }
  for (const L of marks.values()) {
    const l = L.nearM?.lights;
    if (l && Math.hypot(L.x - eye.x, L.n + eye.z) < 1200)
      for (let i = 0; i < l.length && k < 9000; i += 6) {
        P.setXYZ(k, L.x + l[i], l[i + 1] - L.n, l[i + 2]);
        C.setXYZ(k++, l[i + 3], l[i + 4], l[i + 5]);
      }
  }
  lmStatic.instanceCount = k;
  P.needsUpdate = C.needsUpdate = true;
  signs();
  net = { e: [], n: new Map() };
  for (const T of near)
    for (const e of edgesOf(T, 'ne', 'np', 'edges')) {
      if (e.len < 3) continue;
      net.e.push(e);
      for (const [q, d] of [
        [e.p[0], 1],
        [e.p[e.p.length - 1], -1],
      ]) {
        const h = nk(q[0], q[2]);
        let l = net.n.get(h);
        if (!l) net.n.set(h, (l = []));
        l.push([e, d]);
      }
    }
}
// a tile's streets (or rails) as objects, made once and kept with the tile
function edgesOf(T, ek, pk, keep) {
  if (T[keep]) return T[keep];
  const np = T.g[pk],
    ne = T.g[ek],
    ox = X0 + T.tx * TS,
    oz = -(Y0 + T.ty * TS),
    out = [];
  for (let i = 0; i < ne.length; i += 10) {
    const a = ne[i],
      p = [],
      cu = [0];
    let len = 0;
    for (let q = 0; q < ne[i + 1]; q++) {
      p.push([np[(a + q) * 3] + ox, np[(a + q) * 3 + 1], np[(a + q) * 3 + 2] + oz]);
      if (q) cu.push((len += Math.hypot(p[q][0] - p[q - 1][0], p[q][2] - p[q - 1][2])));
    }
    out.push({
      p,
      cu,
      len,
      k: ne[i + 2],
      f: ne[i + 3],
      hw: ne[i + 4],
      ta: ne[i + 5],
      tb: ne[i + 6],
      ln: ne[i + 7],
      up: ne[i + 8] === 1,
      sw: ne[i + 9],
      nm: keep === 'edges' ? T.g.names[i / 10] : '',
    });
  }
  return (T[keep] = out);
}
const atlas = document.createElement('canvas');
atlas.width = 2048;
atlas.height = 1536;
const ax = atlas.getContext('2d'),
  aT = new THREE.CanvasTexture(atlas);
aT.anisotropy = 8;
aT.colorSpace = THREE.NoColorSpace;
mat.sign.uniforms.tAtlas.value = aT;
const slots = new Map(),
  free = Array.from({ length: 96 }, (_, i) => i),
  signG = new THREE.BufferGeometry(),
  signM = new THREE.Mesh(signG, mat.sign);
signM.frustumCulled = false;
signM.visible = false;
add(signM, 1, true);
const FONTS = [
    '700 44px "Helvetica Neue",Arial,sans-serif',
    '800 42px "Arial Narrow","Helvetica Neue",Arial,sans-serif',
    '700 44px Georgia,serif',
    'italic 700 44px Georgia,serif',
    '600 42px "Trebuchet MS",Verdana,sans-serif',
    '700 40px "Courier New",monospace',
  ],
  NEON = [
    [1, 0.16, 0.2],
    [1, 0.45, 0.12],
    [0.2, 0.75, 1],
    [1, 0.25, 0.62],
    [0.35, 1, 0.55],
    [1, 0.86, 0.55],
    [0.95, 0.95, 1],
    [0.7, 0.4, 1],
  ],
  hash = (s) => {
    let h = 7;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h;
  };
function signs() {
  const l = [];
  for (const T of near)
    if (T.d < 160)
      for (const s of T.g.signs) {
        const x = s.x + X0 + T.tx * TS,
          z = s.z - (Y0 + T.ty * TS),
          d = Math.hypot(x - eye.x, z - eye.z, (eye.y - eye.g) * 1.5);
        if (d < 170) l.push([d, x, z, s, `${T.t}:${s.s}:${s.x | 0}`]);
      }
  l.sort((a, b) => a[0] - b[0]);
  l.length = Math.min(l.length, Q.signs);
  const use = new Set(l.map((q) => q[4]));
  for (const [k, i] of slots)
    if (!use.has(k)) {
      slots.delete(k);
      free.push(i.i);
    }
  const P = [],
    UV = [],
    C = [],
    I = [];
  let up_ = false;
  for (const [, x, z, s, k] of l) {
    const h = hash(s.s);
    let sl = slots.get(k);
    if (!sl) {
      const i = free.pop();
      if (i === undefined) continue;
      const cx = (i % 4) * 512,
        cy = (i >> 2) * 64;
      ax.fillStyle = '#000';
      ax.fillRect(cx, cy, 512, 64);
      ax.fillStyle = '#fff';
      ax.font = FONTS[h % FONTS.length];
      ax.textBaseline = 'middle';
      const t = h % 5 < 2 ? s.s.toUpperCase() : s.s,
        w = Math.min(488, ax.measureText(t).width);
      ax.fillText(t, cx + 12, cy + 34, 488);
      slots.set(k, (sl = { i, w: (w + 24) / 512 }));
      up_ = true;
    }
    const u0 = (sl.i % 4) / 4,
      v1 = 1 - (sl.i >> 2) / 24,
      u1 = u0 + sl.w / 4,
      v0 = v1 - 1 / 24,
      W_ = Math.min(s.w, ((sl.w * 512) / 64) * 0.72),
      Hh = W_ / (sl.w * 8),
      nx = -s.dz,
      nz = s.dx,
      box = h % 3 === 0,
      col = [...NEON[h % 8], box ? 1 : 0],
      y = s.y + 3.72,
      a = (u, v, o = 0.14) => [x + s.dx * u + nx * o, y + v, z + s.dz * u + nz * o],
      q = (p, uv) => {
        const b = P.length / 3;
        for (let i = 0; i < 4; i++) {
          P.push(...p[i]);
          UV.push(...uv[i]);
          C.push(...col);
        }
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      },
      uv = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1],
      ];
    q([a(-W_ / 2, -Hh / 2), a(W_ / 2, -Hh / 2), a(W_ / 2, Hh / 2), a(-W_ / 2, Hh / 2)], uv);
    if (h % 4 === 1) {
      const e = 1.5,
        r = e / (sl.w * 8),
        b = (o, v) => [x + nx * o, s.y + 4.75 + v, z + nz * o];
      q([b(0.25, -r), b(0.25 + e, -r), b(0.25 + e, r), b(0.25, r)], uv);
      q([b(0.25 + e, -r), b(0.25, -r), b(0.25, r), b(0.25 + e, r)], uv);
    }
  }
  if (up_) aT.needsUpdate = true;
  signM.visible = I.length > 0;
  for (const [n, a, m] of [
    ['position', P, 3],
    ['uv', UV, 2],
    ['aCol', C, 4],
  ])
    signG.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), m));
  signG.setIndex(I);
}

// ---------- traffic ----------
const cars = [];
const glow = []; // moving pools of light asked for by street life this frame
// Every kind of road vehicle. Add-ons in js/life/ register more with api.vehicle({...}).
const kinds = [];
function vehicle(o) {
  const g = new THREE.InstancedBufferGeometry(),
    N = 240;
  for (const k in o.geo.attributes) g.setAttribute(k, o.geo.attributes[k]);
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));
  g.instanceCount = 0;
  const me = new THREE.Mesh(g, mat.car);
  me.frustumCulled = false;
  add(me, 0, true);
  const k = {
    length: 4.7,
    share: 1,
    city: 1,
    parked: 0,
    speed: 1,
    paint: PAINT,
    variant: () => 1,
    maxRoad: 6,
    ...o,
    me,
    A: g.attributes.iA,
    B: g.attributes.iB,
    n: 0,
  };
  const old = kinds.findIndex((q) => q.id === o.id);
  if (old >= 0) {
    scene.remove(kinds[old].me);
    kinds[old] = k;
  } else kinds.push(k);
  return k;
}
const cityAt = (x, z) => Math.abs(x - 1500) < 4500 && -z > -1200; // roughly Manhattan
vehicle({ id: 'car', geo: carG, share: 1, parked: 1, variant: () => (Math.random() < 0.4 ? 3 : 1) });
vehicle({ id: 'taxi', geo: carG, share: 0.07, city: 9, paint: [[0.78, 0.42, 0.015]], variant: () => 2 });
const pickKind = (x, z, road) => {
  const c = cityAt(x, z),
    w = kinds.map((k) => (road > k.maxRoad ? 0 : k.share * (c ? k.city : 1)));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return kinds[i];
  return kinds[0];
};
const laneX = (c) => {
  const e = c.e,
    park = e.k >= 3 && e.k <= 6 && !(e.f & 8) ? 0.72 : 0.95,
    L = e.ln,
    w = e.hw * park;
  return e.f & 3 ? (((c.lane % L) + 0.5) / L) * 2 * w - w : (((c.lane % L) + 0.5) / L) * w;
};
function place(e, d, s, off) {
  const S_ = d > 0 ? s : e.len - s,
    cu = e.cu;
  let i = 0;
  while (i < cu.length - 2 && cu[i + 1] < S_) i++;
  const a = e.p[i],
    b = e.p[i + 1],
    l = cu[i + 1] - cu[i] || 1,
    t = Math.max(0, Math.min(1, (S_ - cu[i]) / l)),
    dx = ((b[0] - a[0]) / l) * d,
    dz = ((b[2] - a[2]) / l) * d;
  const x = a[0] + (b[0] - a[0]) * t - dz * off,
    z = a[2] + (b[2] - a[2]) * t + dx * off,
    y = ground(x, z);
  return [x, e.up ? Math.max(y, a[1] + (b[1] - a[1]) * t) : y, z, dx, dz];
}
function traffic(dt, time) {
  const N = opt.traffic && eye.y - eye.g < 700 ? Q.cars : 0;
  while (cars.length > N) cars.pop();
  if (net.e.length) for (let k = 0; k < 6 && cars.length < N; k++) spawn({}, true);
  const P = lmCars.attributes.iP,
    C = lmCars.attributes.iC;
  let q = 0;
  for (const k of kinds) k.n = 0;
  cars.forEach((c) => {
    if (!c.e || Math.hypot(c.x - eye.x, c.z - eye.z) > 560) {
      if (net.e.length) spawn(c, false);
      if (!c.e) return;
    }
    const e = c.e,
      end = c.d > 0 ? e.tb : e.ta,
      rem = e.len - c.s;
    let v = (e.k <= 1 ? 23 : e.k <= 4 ? 11.5 : 7.5) * c.sp * c.kind.speed;
    if (end > 0 && e.k <= 5 && rem > end - 1 && rem < end + 26) {
      const yaw = Math.atan2(-c.hz, c.hx),
        ph = (time / 36 + (Math.abs(Math.sin(yaw)) > 0.7 ? 0 : 0.5)) % 1;
      if (ph > 0.45) v = Math.min(v, Math.max(0, (rem - end - 2.4) * 0.8));
    }
    for (const o of cars)
      if (
        o !== c &&
        o.e === e &&
        o.d === c.d &&
        o.lane === c.lane &&
        o.s > c.s &&
        o.s - c.s < 10 + (o.kind.length + c.kind.length) / 2
      )
        v = Math.min(v, Math.max(0, (o.s - c.s - (o.kind.length + c.kind.length) / 2 - 1.5) * 1.3));
    c.v += Math.max(-9 * dt, Math.min(3 * dt, v - c.v));
    c.s += c.v * dt;
    if (c.s >= e.len) {
      const pe = c.d > 0 ? e.p[e.p.length - 1] : e.p[0],
        opts = (net.n.get(nk(pe[0], pe[2])) || []).filter(
          ([x, d]) => x !== e && !(d > 0 ? (x.f & 3) === 2 : (x.f & 3) === 1) && (x.k < 7 || Math.random() < 0.05),
        );
      if (!opts.length) {
        spawn(c, false);
        return;
      }
      let best = opts[(Math.random() * opts.length) | 0];
      if (Math.random() < 0.72) {
        let m = -2;
        for (const o of opts) {
          const w = place(o[0], o[1], 1, 0),
            g = w[3] * c.hx + w[4] * c.hz;
          if (g > m) {
            m = g;
            best = o;
          }
        }
      }
      c.s -= e.len;
      c.e = best[0];
      c.d = best[1];
    }
    const w = place(c.e, c.d, Math.min(c.s, c.e.len), laneX(c)),
      f = Math.min(1, dt * 5),
      ox = c.x,
      oz = c.z;
    c.x += (w[0] - c.x) * f + c.hx * c.v * dt * (1 - f);
    c.z += (w[2] - c.z) * f + c.hz * c.v * dt * (1 - f);
    c.y += (w[1] - c.y) * f;
    if (c.v > 0.4) {
      const mx = c.x - ox,
        mz = c.z - oz,
        l = Math.hypot(mx, mz);
      if (l > 0.004) {
        const g = Math.min(1, dt * 9);
        c.hx += (mx / l - c.hx) * g;
        c.hz += (mz / l - c.hz) * g;
        const n = Math.hypot(c.hx, c.hz) || 1;
        c.hx /= n;
        c.hz /= n;
      }
    }
    const K = c.kind,
      i = K.n++;
    K.A.setXYZW(i, c.x, c.y, c.z, Math.atan2(-c.hz, c.hx));
    K.B.setXYZW(i, ...c.col, c.t);
    if (c.y - ground(c.x, c.z) < 3) {
      for (const [o, r, a, b, d] of [
        [8, 7.5, 0.55, 0.5, 0.42],
        [15, 9, 0.3, 0.28, 0.24],
        [-3.6, 4, 0.34, 0.015, 0.01],
      ]) {
        P.setXYZ(q, c.x + c.hx * o, c.z + c.hz * o, r);
        C.setXYZ(q++, a * U.uNight.value, b * U.uNight.value, d * U.uNight.value);
      }
    }
  });
  for (const k of kinds) {
    k.me.geometry.instanceCount = k.n;
    k.me.visible = k.n > 0;
    k.A.needsUpdate = k.B.needsUpdate = true;
  }
  for (const l of glow) {
    if (q >= 690) break;
    P.setXYZ(q, l[0], l[1], l[2]);
    C.setXYZ(q++, l[3], l[4], l[5]);
  }
  lmCars.instanceCount = q;
  P.needsUpdate = C.needsUpdate = true;
}
function spawn(c, fresh) {
  for (let k = 0; k < 14; k++) {
    const e = net.e[(Math.random() * net.e.length) | 0];
    if (!e || e.k === 7 || (e.k >= 5 && Math.random() < 0.6)) continue;
    const d = (e.f & 3) === 1 ? 1 : (e.f & 3) === 2 ? -1 : Math.random() < 0.5 ? 1 : -1,
      s = Math.random() * e.len;
    c.e = e;
    c.d = d;
    c.s = s;
    c.lane = (Math.random() * 4) | 0;
    const w = place(e, d, s, laneX(c)),
      dd = Math.hypot(w[0] - eye.x, w[2] - eye.z);
    if (dd > 520 || (!fresh && dd < 170)) continue;
    const kind = c.kind && !fresh && Math.random() < 0.5 && e.k <= c.kind.maxRoad ? c.kind : pickKind(w[0], w[2], e.k);
    Object.assign(c, {
      x: w[0],
      y: w[1],
      z: w[2],
      hx: w[3],
      hz: w[4],
      v: 5,
      sp: 0.8 + Math.random() * 0.4,
      kind,
      t: kind.variant(),
      col: kind.paint[(Math.random() * kind.paint.length) | 0],
    });
    if (fresh) cars.push(c);
    return;
  }
  if (!fresh) c.e = null;
}

// ---------- movement ----------
export const input = { f: 0, s: 0, u: 0, fast: false };
function cell(x, z) {
  const lx = x - X0,
    ly = -z - Y0,
    t = Math.floor(ly / TS) * NT + Math.floor(lx / TS),
    T = tiles.get(t);
  if (!T?.g) return [0, 0];
  const i = Math.floor((ly % TS) / 2) * 250 + Math.floor((lx % TS) / 2);
  return [T.g.grid[i], T.g.deckH ? T.g.deckH[i] / 3 : 0];
}
function floorAt(x, z, feet) {
  const h = cell(x, z)[1],
    g = ground(x, z);
  return h > 0.2 && feet > g + h - 1.6 ? g + h : g;
}
function move(dt) {
  const w = opt.mode === 'walk',
    c = Math.cos(eye.yaw),
    s = Math.sin(eye.yaw),
    sp = w ? (input.fast ? 9 : 3.4) : Math.max(9, Math.min(420, (eye.y - eye.g) * 1.05)) * (input.fast ? 3.2 : 1),
    cp = w ? 1 : Math.cos(eye.pitch);
  let gx = (c * cp * input.f + s * input.s) * sp,
    gz = (-s * cp * input.f + c * input.s) * sp,
    gy = w ? 0 : (Math.sin(eye.pitch) * input.f + input.u) * sp;
  const k = 1 - Math.exp(-dt * (w ? 10 : 3.2));
  eye.vx += (gx - eye.vx) * k;
  eye.vz += (gz - eye.vz) * k;
  eye.vy += (gy - eye.vy) * k;
  if (w) {
    if (settle && tiles.get(Math.floor((-eye.z - Y0) / TS) * NT + Math.floor((eye.x - X0) / TS))?.g) {
      settle = false;
      setMode('walk');
    }
    const feet = eye.y - 1.72,
      ok = (x, z) => {
        const [g] = cell(x, z),
          f = floorAt(x, z, feet);
        return f > ground(x, z) + 0.2 || g === 0 || (cell(eye.x, eye.z)[0] !== 0 && f === floorAt(eye.x, eye.z, feet));
      },
      r = 0.5;
    const nx = eye.x + eye.vx * dt,
      nz = eye.z + eye.vz * dt;
    if (ok(nx + Math.sign(eye.vx) * r, eye.z)) eye.x = nx;
    else eye.vx = 0;
    if (ok(eye.x, nz + Math.sign(eye.vz) * r)) eye.z = nz;
    else eye.vz = 0;
    const g = floorAt(eye.x, eye.z, feet) + 1.72,
      d = g - eye.y;
    eye.y += d * Math.min(1, dt * (d > 0 ? 12 : Math.min(8, 2 + Math.abs(d))));
    const v = Math.hypot(eye.vx, eye.vz);
    eye.bob = (eye.bob || 0) + v * dt * 1.9;
    eye.by = Math.sin(eye.bob * 2) * 0.025 * Math.min(1, v / 3);
  } else {
    eye.x += eye.vx * dt;
    eye.z += eye.vz * dt;
    eye.y = Math.max(ground(eye.x, eye.z) + 1.4, Math.min(6000, eye.y + eye.vy * dt));
    eye.by = 0;
  }
  eye.g = ground(eye.x, eye.z);
  eye.x = Math.max(X0 + 50, Math.min(X0 + NT * TS - 50, eye.x));
  eye.z = Math.max(-(Y0 + NT * TS) + 50, Math.min(-Y0 - 50, eye.z));
  eye.pitch = Math.max(-1.5, Math.min(1.45, eye.pitch));
}
// y is the height above the ground (or water) at that point
let settle = false; // arrived on foot: once the block loads, step out of any building
export function goTo(x, n, y, yaw, pitch, mode, still) {
  settle = mode === 'walk' && !still;
  eye.x = x;
  eye.z = -n;
  eye.g = ground(eye.x, eye.z);
  if (y !== undefined) eye.y = y + eye.g;
  if (yaw !== undefined) eye.yaw = yaw;
  if (pitch !== undefined) eye.pitch = pitch;
  if (mode) opt.mode = mode;
  eye.vx = eye.vy = eye.vz = 0;
  dirty = true;
  if (still) return; // same place: only put the camera back
  cars.length = 0;
  stream();
}
export function setMode(m) {
  opt.mode = m;
  if (m === 'walk') {
    const [g, d] = cell(eye.x, eye.z);
    if (g && d < 0.3)
      for (let r = 4; r < 260; r += 4) {
        let hit = false;
        for (let a = 0; a < 6.28; a += 0.5) {
          const x = eye.x + Math.cos(a) * r,
            z = eye.z + Math.sin(a) * r;
          if (cell(x, z)[0] === 0) {
            eye.x = x;
            eye.z = z;
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
    eye.pitch = Math.max(-0.25, Math.min(0.3, eye.pitch));
    eye.y = Math.min(eye.y, ground(eye.x, eye.z) + 60);
  }
}

// ---------- rain, city lights ----------
const rainG = new THREE.InstancedBufferGeometry();
rainG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -0.5, 0, 1, -0.5, 0, 1, 0.5, 0, -1, 0.5, 0]), 3));
rainG.setIndex([0, 1, 2, 0, 2, 3]);
rainG.setAttribute('iS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: 13000 * 4 }, Math.random), 4));
const rainM = new THREE.Mesh(rainG, mat.rain);
rainM.frustumCulled = false;
add(rainM, 10);
function cityLights(buf) {
  const v = new DataView(buf),
    n = buf.byteLength / 6,
    st = touch ? 2 : 1,
    m = new Map();
  for (let i = 0; i < n; i += st) {
    const x = v.getUint16(i * 6, true),
      y = v.getUint16(i * 6 + 2, true),
      k = ((y / 3000) | 0) * 17 + ((x / 3000) | 0);
    let l = m.get(k);
    if (!l) m.set(k, (l = []));
    l.push(x, y, v.getUint8(i * 6 + 4), v.getUint8(i * 6 + 5));
  }
  for (const [k, l] of m) {
    const c = l.length / 4,
      A = new Uint16Array(c * 2),
      B = new Uint8Array(c * 2),
      g = new THREE.BufferGeometry();
    for (let i = 0; i < c; i++) {
      A[i * 2] = l[i * 4];
      A[i * 2 + 1] = l[i * 4 + 1];
      B[i * 2] = l[i * 4 + 2];
      B[i * 2 + 1] = l[i * 4 + 3];
    }
    g.setAttribute('aXY', new THREE.BufferAttribute(A, 2));
    g.setAttribute('aZK', new THREE.BufferAttribute(B, 2));
    g.setDrawRange(0, c);
    g.boundingSphere = new THREE.Sphere(V3(X0 + ((k % 17) + 0.5) * 3000, 0, -(Y0 + (((k / 17) | 0) + 0.5) * 3000)), 2300);
    add(new THREE.Points(g, mat.pts), 8, true);
  }
}

// ---------- post ----------
const fogM = new Map(),
  fogMat = () => {
    let m = fogM.get(Q.steps);
    if (!m)
      fogM.set(
        Q.steps,
        (m = new THREE.RawShaderMaterial({
          glslVersion: THREE.GLSL3,
          vertexShader: 'precision highp float;' + S.fsVert,
          fragmentShader:
            `#define STEPS ${Q.steps}\n` +
            S.COMMON.replace('uniform vec3 cameraPosition;', '#define cameraPosition uCamW\nuniform vec3 uCamW;') +
            S.fogFrag.replace('uniform vec3 uCamW;', ''),
          uniforms: { ...U, tDepth: u(null), uIVP: u(new THREE.Matrix4()), uFog: u(0), uFrame: u(0) },
          depthTest: false,
          depthWrite: false,
        })),
      );
    return m;
  };
const down = raw(S.downFrag, { t: u(null), px: u(new THREE.Vector2()), uT: u(0), tF: u(null), uF: u(0) }),
  upM = raw(
    S.upFrag,
    { t: u(null), px: u(new THREE.Vector2()), uK: u(1) },
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true },
  );
const fin = raw(S.finalFrag, {
  t: u(null),
  tF: u(null),
  tB: u(null),
  tNoise: U.tNoise,
  uTime: U.uTime,
  uExp: u(1),
  uBloom: u(0.1),
  uFogOn: u(1),
  uDrops: u(0),
  uSat: u(1),
  uCon: u(1),
  uVig: u(0.4),
  uGrain: u(0.03),
  uAsp: u(1),
  uLift: u(V3()),
  uGamma: u(V3(1, 1, 1)),
  uGain: u(V3(1, 1, 1)),
  uShad: u(V3()),
  uHigh: u(V3()),
  px: u(new THREE.Vector2()),
});
const pass = (m, t) => {
  fsMesh.material = m;
  renderer.setRenderTarget(t);
  renderer.render(fsScene, fsCam);
};
const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1),
  dir = V3(),
  up3 = V3(),
  tgt = V3();

// The mirror lies at street level when you are near the street, and at the water line when you are high up or over water.
// When it has to jump, reflections fade out, the mirror moves, and they fade back in.
let mirrorFade = 1;
function mirrorHeight() {
  const want = eye.y - eye.g < 45 ? eye.g : 0,
    p = U.uPlane,
    F = mat.ground.uniforms.uRefOn;
  if (Math.abs(want - p.value) < 1.5 || manual || mirrorFade < 0.05) {
    p.value = want;
    mirrorFade = manual ? 1 : Math.min(1, mirrorFade + 0.06);
  } else mirrorFade -= 0.12;
  F.value = opt.refl ? Math.max(0, mirrorFade) : 0;
}
// tilt the near plane onto the mirror so nothing underground shows up in it
const cp4 = new THREE.Vector4(),
  cn = V3(),
  co = V3();
function clipBelow(c, y) {
  cn.set(0, 1, 0).transformDirection(c.matrixWorldInverse);
  co.set(c.position.x, y, c.position.z).applyMatrix4(c.matrixWorldInverse);
  const m = c.projectionMatrix.elements,
    d = -co.dot(cn);
  cp4.set((Math.sign(cn.x) + m[8]) / m[0], (Math.sign(cn.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]);
  const k = 2 / (cn.x * cp4.x + cn.y * cp4.y + cn.z * cp4.z + d * cp4.w);
  m[2] = cn.x * k;
  m[6] = cn.y * k;
  m[10] = cn.z * k + 1;
  m[14] = d * k;
}

export function render(time) {
  U.uTime.value = time;
  U.uWet.value = opt.rain > 0.01 ? Math.min(1, 0.55 + opt.rain * 0.5) : 0;
  setHour(opt.hour);
  renderer.info.reset();
  const cp = Math.cos(eye.pitch);
  dir.set(Math.cos(eye.yaw) * cp, Math.sin(eye.pitch), -Math.sin(eye.yaw) * cp);
  cam.position.set(eye.x, eye.y + (eye.by || 0), eye.z);
  cam.up.set(0, 1, 0);
  cam.lookAt(tgt.copy(cam.position).add(dir));
  cam.near = Math.max(0.25, Math.min(6, (eye.y - eye.g) * 0.03));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  U.uCamW.value.copy(cam.position);
  U.uLMc.value.set(Math.round((eye.x + dir.x * 150) / 1.25) * 1.25, Math.round((eye.z + dir.z * 150) / 1.25) * 1.25, 640);
  mat.lm.opacity = 1;
  for (const m of [mat.ground, mat.landDepth, mat.landMirror])
    m.uniforms.uSnap.value.set(Math.round((eye.x - X0) / 800) * 32, Math.round((-eye.z - Y0) / 800) * 32);
  mirrorHeight();
  mat.rain.uniforms.uVel.value.set(eye.vx, eye.vy, eye.vz);
  mat.rain.uniforms.uRain.value = opt.rain;
  rainM.visible = opt.rain > 0.01 && eye.y - eye.g < 500;
  rainG.instanceCount = (Q.rain * opt.rain) | 0;
  renderer.setClearColor(0, 0);
  renderer.setRenderTarget(rtLM);
  renderer.clear();
  if (U.uNight.value > 0.02) renderer.render(lmScene, fsCam);
  lmStatic.instanceCount = lmStatic.instanceCount;
  if (opt.refl) {
    mir.copy(cam, false);
    mir.layers.set(1);
    const pl = U.uPlane.value;
    mir.position.y = 2 * pl - cam.position.y;
    up3.set(0, 1, 0).applyQuaternion(cam.quaternion);
    mir.up.set(up3.x, -up3.y, up3.z);
    mir.lookAt(tgt.set(cam.position.x + dir.x, 2 * pl - cam.position.y - dir.y, cam.position.z + dir.z));
    mir.updateMatrixWorld();
    mir.projectionMatrix.copy(cam.projectionMatrix);
    mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    clipBelow(mir, pl - 0.15);
    U.uRefl.value = 1;
    renderer.setRenderTarget(rtRef);
    renderer.clear();
    gm.material = mat.landMirror;
    renderer.render(scene, mir);
    gm.material = mat.ground;
    U.uRefl.value = 0;
    mat.ground.uniforms.uTM.value.multiplyMatrices(bias, mir.projectionMatrix).multiply(mir.matrixWorldInverse);
  }
  renderer.setRenderTarget(rtId);
  renderer.clear();
  renderer.render(groundScene, cam);
  renderer.setRenderTarget(rtMain);
  renderer.clear();
  renderer.render(scene, cam);
  const fogOn = opt.fog > 0.01;
  if (fogOn) {
    const f = fogMat();
    f.uniforms.tDepth.value = rtMain.depthTexture;
    f.uniforms.uIVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    f.uniforms.uFog.value = 0.004 * opt.fog ** 1.6 * (1 + opt.rain * 0.4);
    pass(f, rtFog);
  }
  if (opt.bloom > 0.01) {
    let s = rtMain;
    chain.forEach((c, i) => {
      down.uniforms.t.value = s.texture;
      down.uniforms.px.value.set(1 / s.width, 1 / s.height);
      down.uniforms.uT.value = i ? 0 : 0.75;
      down.uniforms.uF.value = !i && fogOn ? 1 : 0;
      down.uniforms.tF.value = rtFog.texture;
      pass(down, c);
      s = c;
    });
    renderer.autoClear = false;
    for (let i = chain.length - 1; i > 0; i--) {
      const a = chain[i],
        b = chain[i - 1];
      upM.uniforms.t.value = a.texture;
      upM.uniforms.px.value.set(1 / a.width, 1 / a.height);
      upM.uniforms.uK.value = 1.05;
      pass(upM, b);
    }
  }
  const g = GRADES[opt.grade] || GRADES.Natural,
    F = fin.uniforms;
  F.t.value = rtMain.texture;
  F.tF.value = rtFog.texture;
  F.tB.value = chain[0].texture;
  F.uFogOn.value = fogOn ? 1 : 0;
  F.uBloom.value = opt.bloom > 0.01 ? opt.bloom * 0.2 : 0;
  F.uExp.value = EXPO();
  F.uDrops.value = opt.drops && opt.rain > 0.3 ? 0.8 : 0;
  F.uAsp.value = W / H;
  F.px.value.set(1 / rtFog.width, 1 / rtFog.height);
  F.uSat.value = g.sat;
  F.uCon.value = g.con;
  F.uVig.value = g.vig;
  F.uGrain.value = g.grain;
  F.uLift.value.set(...g.lift);
  F.uGamma.value.set(...g.gamma);
  F.uGain.value.set(...g.gain);
  F.uShad.value.set(...g.sh);
  F.uHigh.value.set(...g.hi);
  pass(fin, null);
}

// ---------- quality, main loop ----------
export function setTier(t) {
  opt.tier = t;
  Q = TIERS[t];
  scale = 1;
  resize();
  dirty = true;
}
const LOWER = { ultra: 'high', high: 'medium', medium: 'low' };
let warm = false,
  last = 0,
  acc = 0,
  slow = 0,
  fast = 0,
  ema = 16,
  run = 0;
function frame(now) {
  if (!manual) requestAnimationFrame(frame);
  const dt = Math.min(0.08, (now - last) / 1000 || 0.016),
    real = now - last;
  last = now;
  run += dt;
  step(dt);
  acc += dt;
  ema += (Math.min(real, 200) - ema) * 0.05;
  if (loaded.ready && document.visibilityState === 'visible') {
    if (ema > 34) slow += Math.min(1, real / 1000);
    else slow = Math.max(0, slow - dt);
    if (ema < 17.5) fast += dt;
    else fast = 0;
    if (slow > 4 && scale <= 0.5 && LOWER[opt.tier]) {
      slow = 0;
      ema = 16;
      setTier(LOWER[opt.tier]);
      ui.sync();
    } else if (slow > 2.5 && scale > 0.5) {
      scale = Math.max(0.5, scale - 0.15);
      slow = 0;
      resize();
    } else if (fast > 12 && scale < 1) {
      scale = Math.min(1, scale + 0.1);
      fast = 0;
      resize();
    }
  }
  // behind the loading screen, draw once to build the shaders and leave the rest of the time to loading
  if (!loaded.ready) {
    if (warm || !loaded.sky) return;
    warm = true;
  }
  render(run);
}
export function step(dt) {
  move(dt);
  acc += 0;
  tickStream += dt;
  if (tickStream > 0.12) {
    tickStream = 0;
    stream();
    landmarks();
    visibility();
    rebuild();
  }
  glow.length = 0;
  stepLife(dt);
  traffic(dt, run);
  ui.tick(dt);
}
let tickStream = 1,
  ui = null;

async function img(url, size) {
  const r = await fetch(abs(url));
  if (!r.ok) throw Error(url + ' ' + r.status);
  const b = await createImageBitmap(await r.blob(), {
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
    ...(size ? { resizeWidth: size, resizeHeight: size, resizeQuality: 'medium' } : {}),
  });
  loaded.tex++;
  return b;
}
async function arr(url, srgb) {
  const b = await img(url),
    n = b.height / 512,
    c = document.createElement('canvas');
  c.width = 512;
  c.height = b.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(b, 0, 0);
  const d = new Uint8Array(x.getImageData(0, 0, 512, b.height).data.buffer),
    t = new THREE.DataArrayTexture(d, 512, 512, n);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = touch ? 2 : 8;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}
async function boot() {
  if (!gl) return fail('This page needs WebGL 2, which this browser has turned off.');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
    return fail('This device cannot draw HDR images, which this map needs.');
  resize();
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 250));
  const [c, a, n, f, l, ht] = await Promise.all([
    fetch(abs('data/city.json')).then((r) => r.json()),
    arr('tex/albedo.jpg'),
    arr('tex/normal.jpg'),
    img('tex/city.webp', touch ? 2048 : 0),
    fetch(abs('data/lights.bin')).then((r) => {
      if (!r.ok) throw Error('this link does not give access to the map files (' + r.status + ')');
      return r.arrayBuffer();
    }),
    fetch(abs('data/height.bin')).then((r) => {
      if (!r.ok) throw Error('the ground heights did not arrive (' + r.status + ')');
      return r.arrayBuffer();
    }),
  ]);
  {
    const H = Land.unpack(ht),
      M = Land.M,
      F = new Uint16Array(M * M);
    for (let i = 0; i < F.length; i++) F[i] = THREE.DataUtils.toHalfFloat(H[i] / 16);
    const t = new THREE.DataTexture(F, M, M, THREE.RedFormat, HF);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.unpackAlignment = 2;
    t.needsUpdate = true;
    U.tHt.value = t;
    for (const w of workers) w.postMessage({ type: 'height', H, M });
    eye.g = ground(eye.x, eye.z);
  }
  city = c;
  c.has = new Set(c.packs);
  U.tAlb.value = a;
  U.tNrm.value = n;
  {
    const t = new THREE.Texture(f);
    t.flipY = false;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
    mat.ground.uniforms.tFar.value = mat.landMirror.uniforms.tFar.value = t;
  }
  cityLights(l);
  await loadLife(
    {
      eye,
      opt,
      U,
      S,
      mk,
      add,
      scene,
      Land,
      tiles,
      glow,
      cell,
      ground,
      vehicle,
      place,
      cars,
      edgesOf,
      tier: () => opt.tier,
      loadedAt: (x, z) => !!tiles.get(Math.floor((-z - Y0) / TS) * NT + Math.floor((x - X0) / TS))?.g,
      nodeEdges: (x, z) => net.n.get(nk(x, z)) || [],
    },
    only,
  );
  workers[0].postMessage({ type: 'marks' });
  workers[0].postMessage({ type: 'sky', url: abs('data/sky.bin') });
  ui = initUI({ city, eye, opt, input, loaded, goTo, setMode, setTier, GRADES, canvas, edges: () => net.e, touch });
  const hot = window.claude?.hot;
  const start = (d) => {
    if (d?.eye) {
      Object.assign(eye, d.eye);
      Object.assign(opt, d.opt);
      ui.sync();
    }
  };
  hot?.snapshot?.(() => ({ eye: { x: eye.x, y: eye.y, z: eye.z, yaw: eye.yaw, pitch: eye.pitch }, opt }));
  if (hot?.ready) hot.ready(start);
  else start(hot?.data);
  window.NYC = {
    eye,
    opt,
    loaded,
    goTo,
    setMode,
    setTier,
    render,
    step,
    renderer,
    tiles,
    input,
    cars,
    ground,
    landmarks: marks,
    settled: () => !loaded.marks,
    life: () => lives.map((l) => `${l.id}: ${l.ms.toFixed(2)} ms a step`),
    near: () => near,
    get inflight() {
      return inflight;
    },
  };
  if (manual) {
    stream();
  } else
    requestAnimationFrame((t) => {
      last = t;
      frame(t);
    });
}
boot().catch((e) => fail('The map did not load: ' + e.message + '. Reload to try again.'));
