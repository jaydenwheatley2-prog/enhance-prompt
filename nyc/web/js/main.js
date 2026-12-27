// New York City: streamed five-borough map with a custom WebGL2 renderer.
import * as THREE from '../lib/three.module.min.js';
import * as S from './shaders.js';
import * as G from './props.js';
import { initUI } from './ui.js';

const X0 = -22500, Y0 = -25500, TS = 500, NT = 102, PT = 6, NP = 17, $ = id => document.getElementById(id);
const touch = matchMedia('(pointer:coarse)').matches, small = Math.min(screen.width, screen.height) < 820;
const TIERS = {
  low: { view: 1300, detail: 170, samples: 0, px: 1, refl: .3, steps: 10, cars: 50, rain: 2500, signs: 40 },
  medium: { view: 2000, detail: 240, samples: 2, px: 1.35, refl: .4, steps: 14, cars: 90, rain: 5000, signs: 64 },
  high: { view: 3000, detail: 330, samples: 4, px: 1.6, refl: .5, steps: 20, cars: 160, rain: 9000, signs: 96 },
  ultra: { view: 4600, detail: 450, samples: 4, px: 2, refl: .75, steps: 30, cars: 220, rain: 13000, signs: 96 }
};
export const opt = { tier: touch && small ? 'medium' : 'high', hour: 20.4, rain: .8, fog: .5, bloom: .6, refl: true, grade: 'Natural', drops: true, mode: 'fly', traffic: true };
try { Object.assign(opt, JSON.parse(localStorage.getItem('nyc-look') || '{}')); } catch { }
if (!TIERS[opt.tier]) opt.tier = 'high';
let Q = TIERS[opt.tier];

const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: false });
renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
const gl = renderer.getContext(); const cam = new THREE.PerspectiveCamera(62, 1, .3, 45000), mir = new THREE.PerspectiveCamera(); mir.layers.set(1); cam.layers.enableAll();
export const eye = { x: 190, y: 9, z: 745, yaw: 2.12, pitch: .13, vx: 0, vy: 0, vz: 0 };   // yaw: 0 east, counter-clockwise

// ---------- shared uniforms ----------
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), u = v => ({ value: v });
const U = { uTime: u(0), uWet: u(1), uNight: u(1), uRefl: u(0), uLit: u(1), uSkyT: u(V3()), uSkyH: u(V3()), uSunDir: u(V3(0, 1, 0)), uSunC: u(V3()), uAmbS: u(V3()), uAmbG: u(V3()), uCloud: u(V3()), uLMc: u(V3(0, 0, 640)), tLM: u(null), tNoise: u(null), tAlb: u(null), tNrm: u(null), uPx: u(1), uCamW: u(V3()) };
const mk = (vs, fs, ex = {}, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.COMMON + vs, fragmentShader: S.COMMON + fs, uniforms: { ...U, ...ex }, ...o });
const raw = (fs, ex, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;' + S.fsVert, fragmentShader: fs, uniforms: ex, depthTest: false, depthWrite: false, ...o });
{ // seamless value noise
  const n = 256, d = new Uint8Array(n * n * 4); let s = 77; const r = () => (s = s * 48271 % 2147483647) / 2147483647;
  for (let c = 0; c < 4; c++) { const acc = new Float32Array(n * n); let amp = 1, tot = 0; for (const g of [8, 16, 32, 64]) { const a = Float32Array.from({ length: g * g }, r), st = n / g; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / st, Y = y / st, i = X | 0, j = Y | 0; let f = X - i, h = Y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const q = (i, j) => a[(j % g) * g + i % g]; acc[y * n + x] += amp * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h); } tot += amp; amp *= .55; } for (let i = 0; i < n * n; i++) d[i * 4 + c] = Math.max(0, Math.min(255, ((acc[i] / tot - .5) * 1.75 + .5) * 255)); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.tNoise.value = t;
}

// ---------- scenes and materials ----------
const scene = new THREE.Scene(), groundScene = new THREE.Scene(), lmScene = new THREE.Scene(), fsScene = new THREE.Scene(), fsCam = new THREE.Camera(); scene.matrixAutoUpdate = groundScene.matrixAutoUpdate = false;
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const fsMesh = new THREE.Mesh(tri); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
const mask = new THREE.DataTexture(new Uint8Array(NT * NT), NT, NT, THREE.RedFormat); mask.unpackAlignment = 1; mask.needsUpdate = true;
const mat = {
  solid: mk(S.solidVert, S.solidFrag), id: mk(S.idVert, S.idFrag, {}, { depthTest: false, depthWrite: false, side: THREE.DoubleSide }),
  detail: mk(S.solidVert, S.solidFrag, {}, { side: THREE.DoubleSide }),
  ground: mk(S.groundVert, S.groundFrag, { tW: u(null), tP: u(null), tRef: u(null), tFar: u(null), uRes: u(new THREE.Vector2()), uTM: u(new THREE.Matrix4()), uRefOn: u(1) }, { side: THREE.DoubleSide }),
  sky: mk(S.skyVert, S.skyFrag, {}, { depthWrite: false, depthFunc: THREE.LessEqualDepth }),
  prop: mk(S.propVert, S.propFrag, { uOn: u(1) }), car: mk('#define CAR\n' + S.propVert, '#define CAR\n' + S.propFrag, { uOn: u(1) }), parked: mk('#define CAR\n' + S.propVert, '#define CAR\n' + S.propFrag, { uOn: u(0) }), signal: mk('#define SIGNAL\n' + S.propVert, '#define SIGNAL\n' + S.propFrag),
  tree: mk(S.treeVert, S.treeFrag, { tLeaf: u(G.leafTexture()) }, { side: THREE.DoubleSide }),
  sign: mk(S.signVert, S.signFrag, { tAtlas: u(null) }, { side: THREE.DoubleSide }),
  pts: mk(S.ptsVert, S.ptsFrag, {}, { transparent: true, premultipliedAlpha: true, blending: THREE.AdditiveBlending, depthWrite: false }), str: mk(S.strVert, S.strFrag, {}, { transparent: true, premultipliedAlpha: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  rain: mk(S.rainVert, S.rainFrag, { uVel: u(V3()), uRain: u(1) }, { transparent: true, premultipliedAlpha: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  lm: new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;' + S.lmVert, fragmentShader: S.lmFrag, uniforms: { uC: U.uLMc }, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide })
};
const add = (m, order = 0, mirror = false) => { m.frustumCulled = m.frustumCulled && !!m.geometry.boundingSphere; m.renderOrder = order; if (mirror) m.layers.enable(1); m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
const plane = new THREE.PlaneGeometry(90000, 90000, 60, 60); plane.boundingSphere = null; const gm = new THREE.Mesh(plane, mat.ground); gm.frustumCulled = false; add(gm, 5);
const sm = new THREE.Mesh(tri, mat.sky); sm.frustumCulled = false; add(sm, 6, true);

// ---------- render targets ----------
const HF = THREE.HalfFloatType; let rtMain, rtId, rtRef, rtFog, chain = [], up = [], W = 1, H = 1, scale = 1;
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { depthBuffer: false, type: HF, generateMipmaps: false, ...o });
const rtLM = rt(512, 512); U.tLM.value = rtLM.texture;
function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, Q.px) * scale; renderer.setPixelRatio(1); renderer.setSize(Math.round(w * pr), Math.round(h * pr), false); W = canvas.width; H = canvas.height; cam.aspect = w / h; cam.fov = w < h ? 74 : 60; cam.updateProjectionMatrix();
  for (const r of [rtMain, rtId, rtRef, rtFog, ...chain, ...up]) r?.dispose();
  rtMain = rt(W, H, { depthBuffer: true, samples: Q.samples }); rtMain.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  rtId = new THREE.WebGLRenderTarget(W, H, { count: 2, depthBuffer: false, samples: Q.samples, generateMipmaps: false });
  rtRef = rt(W * Q.refl, H * Q.refl, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); rtFog = rt(W / 2, H / 2); chain = []; up = []; for (let i = 1; i <= 6; i++) { chain.push(rt(W >> i, H >> i)); if (i < 6) up.push(rt(W >> i, H >> i)); }
  mat.ground.uniforms.tW.value = rtId.textures[0]; mat.ground.uniforms.tP.value = rtId.textures[1]; mat.ground.uniforms.tRef.value = rtRef.texture; mat.ground.uniforms.uRes.value.set(W, H); U.uPx.value = H / (2 * Math.tan(cam.fov * .00872665));
}

// ---------- lighting by hour ----------
const KEY = [
  [0, [.005, .008, .020], [.027, .024, .032], [.35, .62, -.7], [.010, .014, .024], [.036, .043, .062], [.044, .033, .023], [.034, .028, .032], 1, .55],
  [5, [.014, .020, .042], [.080, .064, .072], [.35, .62, -.7], [.010, .014, .024], [.028, .034, .052], [.026, .020, .016], [.060, .050, .055], 1, .35],
  [6.8, [.13, .19, .33], [.62, .40, .30], [.92, .12, -.3], [.55, .30, .16], [.19, .22, .30], [.10, .085, .075], [.42, .30, .28], .45, .7],
  [9, [.34, .43, .54], [.70, .73, .75], [.7, .5, -.5], [.55, .50, .42], [.50, .56, .63], [.20, .19, .175], [.66, .68, .72], 0, .35],
  [16, [.35, .43, .53], [.72, .72, .70], [-.6, .5, .6], [.55, .49, .38], [.50, .55, .61], [.20, .19, .17], [.68, .68, .69], 0, .4],
  [18.6, [.10, .15, .30], [.50, .31, .25], [-.95, .10, .2], [.62, .27, .11], [.20, .21, .30], [.13, .10, .085], [.32, .21, .22], .5, .95],
  [20, [.010, .024, .070], [.066, .056, .080], [-.8, .3, .4], [.020, .020, .034], [.062, .073, .112], [.056, .042, .032], [.055, .045, .062], .95, 1],
  [22, [.006, .010, .026], [.032, .028, .038], [.35, .62, -.7], [.010, .014, .024], [.040, .047, .068], [.046, .034, .024], [.036, .030, .036], 1, .85],
  [24, [.005, .008, .020], [.027, .024, .032], [.35, .62, -.7], [.010, .014, .024], [.036, .043, .062], [.044, .033, .023], [.050, .040, .040], 1, .55]];
const EXPO = h => 1 + .75 * U.uNight.value;
function setHour(h) { let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] < h) i++; const a = KEY[i], b = KEY[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))), m = (n, k) => U[n].value.set(...a[k].map((v, j) => v + (b[k][j] - v) * t)); m('uSkyT', 1); m('uSkyH', 2); m('uSunDir', 3); U.uSunDir.value.normalize(); m('uSunC', 4); m('uAmbS', 5); m('uAmbG', 6); m('uCloud', 7); U.uNight.value = a[8] + (b[8] - a[8]) * t; U.uLit.value = a[9] + (b[9] - a[9]) * t; }
export const GRADES = {
  Natural: { sat: 1.05, con: 1.04, lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], sh: [.48, .5, .54], hi: [.52, .5, .47], vig: .35, grain: .035 },
  'Neon noir': { sat: 1.28, con: 1.14, lift: [.008, 0, .022], gamma: [.97, .95, 1.04], gain: [1.05, .98, 1.08], sh: [.5, .43, .64], hi: [.56, .48, .52], vig: .55, grain: .05 },
  'Gotham teal': { sat: .82, con: 1.16, lift: [0, .004, .008], gamma: [.95, 1, 1.03], gain: [1.04, 1, .94], sh: [.40, .53, .60], hi: [.57, .5, .41], vig: .55, grain: .055 },
  '1970s print': { sat: .88, con: .96, lift: [.03, .02, .012], gamma: [1.05, 1, .93], gain: [1.05, .99, .86], sh: [.54, .5, .45], hi: [.55, .51, .42], vig: .45, grain: .09 },
  'Black and white': { sat: 0, con: 1.18, lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], sh: [.5, .5, .5], hi: [.5, .5, .5], vig: .55, grain: .09 }
};

// ---------- tiles ----------
const tiles = new Map(), packs = new Map(), workers = []; let city = null, inflight = 0; export let near = [];
const NW = touch ? 1 : 2; for (let i = 0; i < NW; i++) { const w = new Worker(new URL('./worker.js', import.meta.url)); w.onmessage = onWork; w.onerror = e => fail('The map worker could not start. ' + (e.message || '')); workers.push(w); }
export function fail(m) { const e = $('loadmsg'); if (e) e.textContent = m; console.error(m); }
const abs = p => new URL(p, document.baseURI).href;
function geo(g) { const b = new THREE.BufferGeometry(), a = (n, k, nm) => b.setAttribute(n, new THREE.BufferAttribute(g[k], 4, nm)); a('aP', 'P', false); a('aU', 'U', false); a('aN', 'N', true); a('aC', 'C', true); a('aS', 'S', false); b.setIndex(new THREE.BufferAttribute(g.I, 1)); const [x0, y0, z0, x1, y1, z1] = g.box; b.boundingSphere = new THREE.Sphere(V3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2); return b; }
const lampG = G.lampGeo(), parkG = G.parkLampGeo(), sigG = G.signalGeo(), carG = G.carGeo(), miscG = [0, 1, 2, 3, 4, 5].map(G.miscGeo), [treeN, treeF] = G.treeGeos();
function inst(base, n, attrs) { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.instanceCount = n; for (const [k, a, m] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, m)); g.boundingSphere = new THREE.Sphere(V3(250, 20, -250), 400); return g; }
const PAINT = [[.55, .55, .56], [.03, .03, .034], [.18, .19, .2], [.66, .66, .64], [.05, .09, .2], [.3, .03, .03], [.34, .35, .36], [.07, .12, .09], [.32, .28, .2]];

function onWork({ data: m }) {
  if (m.type === 'pack') { const p = packs.get(m.id); if (p) p.ok = true; loaded.bytes += m.bytes; loaded.n++; }
  else if (m.type === 'tile') { inflight--; const T = tiles.get(m.t); if (T && m.g) mount(T, m.g); else if (T) T.state = 3; }
  else if (m.type === 'sky') {
    for (const { k, g } of m.g) { const px = k % NP, py = k / NP | 0, me = new THREE.Mesh(geo(g), mk('#define SKYLINE\n' + S.solidVert, S.solidFrag, { tMask: u(mask), uPack: u(new THREE.Vector2(px * PT, py * PT)) })); me.position.set(X0 + px * PT * TS, 0, -(Y0 + py * PT * TS)); add(me, 1, true); }
    for (const b of [...m.bridges, m.liberty]) { const me = new THREE.Mesh(geo(b.g), mat.detail); me.position.set(b.x, 0, -b.y); add(me, 0, true); if (b.lamp?.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.lamp, 3)); g.computeBoundingSphere(); const q = new THREE.Points(g, mat.str); q.position.copy(me.position); add(q, 8, true); } }
    loaded.sky = true;
  } else if (m.type === 'error') { console.warn('map data', m.of, m.id, m.msg); if (m.of === 'tile') { inflight--; const T = tiles.get(m.id); if (T) T.state = 3; } else if (m.of === 'pack') { const p = packs.get(m.id); if (p) { p.err = (p.err || 0) + 1; p.retry = performance.now() + 2500 * p.err; } } else fail('The skyline did not load. Check your connection and reload.'); }
}
export const loaded = { bytes: 0, n: 0, sky: false, tex: 0, ready: 0 };
function mount(T, g) {
  T.g = g; T.state = 2; T.m = []; const px = X0 + T.tx * TS, pz = -(Y0 + T.ty * TS), put = (me, max, order, mirror, sc = scene) => { me.position.set(px, 0, pz); me.matrixAutoUpdate = false; me.updateMatrix(); me.updateMatrixWorld(true); me.renderOrder = order; if (mirror) me.layers.enable(1); me.userData.max = max; me.visible = false; sc.add(me); T.m.push(me); return me; };
  if (g.solid) put(new THREE.Mesh(geo(g.solid), mat.solid), 1e9, 0, true); if (g.detail) put(new THREE.Mesh(geo(g.detail), mat.detail), 'detail', 0, false);
  const q = g.ground, P = new THREE.BufferAttribute(q.P, 2), A = new THREE.BufferAttribute(q.Q, 4), K = new THREE.BufferAttribute(q.K, 4), bs = new THREE.Sphere(V3(250, 0, -250), 640);
  q.L.forEach((ix, i) => { if (!ix.length) return; const b = new THREE.BufferGeometry(); b.setAttribute('aP', P); b.setAttribute('aQ', A); b.setAttribute('aK', K); b.setIndex(new THREE.BufferAttribute(ix, 1)); b.boundingSphere = bs; put(new THREE.Mesh(b, mat.id), 1e9, i, false, groundScene); });
  const split = (a, n, f) => { const o = []; for (let i = 0; i < a.length; i += n) if (f(a, i)) for (let j = 0; j < n; j++) o.push(a[i + j]); return o; };
  const lamps = (f, base) => { const a = split(g.lamps, 5, f), n = a.length / 5; if (!n) return; const A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set([a[i * 5], a[i * 5 + 1], a[i * 5 + 2], a[i * 5 + 3]], i * 4); put(new THREE.Mesh(inst(base, n, [['iA', A, 4], ['iB', new Float32Array(n * 4), 4]]), mat.prop), 700, 0, true); }; lamps((a, i) => a[i + 4] < 2, lampG); lamps((a, i) => a[i + 4] === 2, parkG);
  if (g.sig.length) { const n = g.sig.length / 4, A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [x, z, yaw, w] = g.sig.subarray(i * 4, i * 4 + 4); A.set([x, 0, z, yaw], i * 4); B.set([w, yaw, 0, 0], i * 4); } put(new THREE.Mesh(inst(sigG, n, [['iA', A, 4], ['iB', B, 4]]), mat.signal), 480, 0, true); }
  if (g.trees.length) { const n = g.trees.length / 4; T.tn = put(new THREE.Mesh(inst(treeN, n, [['iA', g.trees, 4]]), mat.tree), 'tree', 0, false); T.tf = put(new THREE.Mesh(inst(treeF, n, [['iA', g.trees, 4]]), mat.tree), 'treefar', 0, true); }
  if (g.cars.length) { const n = g.cars.length / 4, A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [x, z, yaw, r] = g.cars.subarray(i * 4, i * 4 + 4); A.set([x, 0, z, yaw], i * 4); B.set([...PAINT[r * 97 % PAINT.length | 0], r > .55 ? 3 : 1], i * 4); } put(new THREE.Mesh(inst(carG, n, [['iA', A, 4], ['iB', B, 4]]), mat.parked), 'cars', 0, false); }
  for (let id = 0; id < 6; id++) { const a = split(g.misc, 4, (a, i) => a[i + 2] === id), n = a.length / 4; if (!n) continue; const A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set([a[i * 4], 0, a[i * 4 + 1], a[i * 4 + 3]], i * 4); put(new THREE.Mesh(inst(miscG[id], n, [['iA', A, 4], ['iB', new Float32Array(n * 4), 4]]), mat.prop), id > 3 ? 320 : 170, 0, false); }
  mask.image.data[T.t] = 255; mask.needsUpdate = true; dirty = true;
}
let dirty = true;
function unmount(T) { for (const m of T.m || []) { m.parent.remove(m); m.geometry.dispose(); } mask.image.data[T.t] = 0; mask.needsUpdate = true; tiles.delete(T.t); dirty = true; }
function stream() {
  const R = Math.min(Q.view, Q.view * (.75 + Math.min(1, eye.y / 500))), cx = (eye.x - X0) / TS, cy = (-eye.z - Y0) / TS, n = Math.ceil(R / TS) + 1, want = [];
  for (let y = Math.floor(cy) - n; y <= cy + n; y++) for (let x = Math.floor(cx) - n; x <= cx + n; x++) { if (x < 0 || y < 0 || x >= NT || y >= NT) continue; const d = Math.hypot(Math.max(x - cx, 0, cx - x - 1), Math.max(y - cy, 0, cy - y - 1)) * TS; if (d < R) { const id = (y / PT | 0) * NP + (x / PT | 0); if (city.has.has(id)) want.push([d + (-Math.cos(eye.yaw) * (x + .5 - cx) - Math.sin(eye.yaw) * (y + .5 - cy)) * 90, d, y * NT + x, id, x, y]); } }
  want.sort((a, b) => a[0] - b[0]); const keep = new Set(); let pend = 0, close = 0, closeAll = 0;
  for (const [, d, t, id, x, y] of want) {
    keep.add(id); let T = tiles.get(t); if (d < 900) { closeAll++; if (!T || T.state < 2) close++; } if (T) { T.d = d; if (T.state < 2) pend++; if (T.state) continue; } else pend++;
    let p = packs.get(id); if (!p) packs.set(id, p = { ok: false, w: ((id % NP >> 1) + ((id / NP | 0) >> 1)) % NW, retry: 0 }), ask(p, id); else if (!p.ok && p.retry && performance.now() > p.retry) { p.retry = 0; ask(p, id); }
    if (p.ok && inflight < NW * 2) { inflight++; tiles.set(t, { t, tx: x, ty: y, d, state: 1, m: [] }); workers[p.w].postMessage({ type: 'tile', t }); }
  }
  loaded.pend = pend; loaded.close = close; loaded.closeAll = closeAll; for (const T of [...tiles.values()]) { const d = Math.hypot(Math.max(T.tx - cx, 0, cx - T.tx - 1), Math.max(T.ty - cy, 0, cy - T.ty - 1)) * TS; T.d = d; if (d > R * 1.2 + 250 && T.state >= 2) unmount(T); }
  for (const [id, p] of packs) if (p.ok && !keep.has(id)) { const x = (id % NP + .5) * PT, y = ((id / NP | 0) + .5) * PT; if (Math.hypot(x - cx, y - cy) * TS > R + 5500) { workers[p.w].postMessage({ type: 'drop', id }); packs.delete(id); } }
}
const ask = (p, id) => { const [f, off, len] = city.files[id]; workers[p.w].postMessage({ type: 'pack', id, url: abs(`data/${f}.bin`), off, len }); };
function visibility() {
  const hi = Math.max(0, eye.y - 60) * .8; for (const T of tiles.values()) for (const m of T.m) { const x = m.userData.max, d = T.d + hi; m.visible = typeof x === 'number' ? d < x : x === 'detail' ? d < Q.detail : x === 'cars' ? d < Q.detail * 1.1 : x === 'tree' ? d < Q.detail * .45 : d >= Q.detail * .45 && d < Q.view * .55; }
}

// ---------- nearby data: light map, signs, traffic network ----------
const quadG = new THREE.BufferGeometry(); quadG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); quadG.setIndex([0, 1, 2, 0, 2, 3]);
const lightBuf = n => { const g = new THREE.InstancedBufferGeometry(); g.index = quadG.index; g.setAttribute('position', quadG.attributes.position); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; const m = new THREE.Mesh(g, mat.lm); m.frustumCulled = false; lmScene.add(m); return g; };
const lmStatic = lightBuf(9000), lmCars = lightBuf(700); let lastSet = [1e9, 1e9], net = { e: [], n: new Map() };
const nk = (x, z) => Math.round(x / 3) * 100003 + Math.round(z / 3);
function rebuild() {
  if (!dirty && Math.hypot(eye.x - lastSet[0], eye.z - lastSet[1]) < 22) return; dirty = false; lastSet = [eye.x, eye.z]; near = [...tiles.values()].filter(T => T.state === 2 && T.d < 420);
  let k = 0; const P = lmStatic.attributes.iP, C = lmStatic.attributes.iC; for (const T of near) { const l = T.g.lights, ox = X0 + T.tx * TS, oz = -(Y0 + T.ty * TS); for (let i = 0; i < l.length && k < 9000; i += 6) { const x = l[i] + ox, z = l[i + 1] + oz; if (Math.abs(x - eye.x) > 350 || Math.abs(z - eye.z) > 350) continue; P.setXYZ(k, x, z, l[i + 2]); C.setXYZ(k++, l[i + 3], l[i + 4], l[i + 5]); } } lmStatic.instanceCount = k; P.needsUpdate = C.needsUpdate = true; signs();
  net = { e: [], n: new Map() }; for (const T of near) { const { np, ne } = T.g, ox = X0 + T.tx * TS, oz = -(Y0 + T.ty * TS); for (let i = 0, j = 0; i < ne.length; i += 8, j++) { let e = (T.edges ||= [])[j]; if (!e) { const a = ne[i], c = ne[i + 1], p = []; let len = 0; const cu = [0]; for (let q = 0; q < c; q++) { p.push([np[(a + q) * 3] + ox, np[(a + q) * 3 + 1], np[(a + q) * 3 + 2] + oz]); if (q) cu.push(len += Math.hypot(p[q][0] - p[q - 1][0], p[q][2] - p[q - 1][2])); } e = T.edges[j] = { p, cu, len, k: ne[i + 2], f: ne[i + 3], hw: ne[i + 4], ta: ne[i + 5], tb: ne[i + 6], ln: ne[i + 7], nm: T.g.names[j] }; } if (e.len < 3) continue; net.e.push(e); for (const [q, d] of [[e.p[0], 1], [e.p[e.p.length - 1], -1]]) { const h = nk(q[0], q[2]); let l = net.n.get(h); if (!l) net.n.set(h, l = []); l.push([e, d]); } } }
}
const atlas = document.createElement('canvas'); atlas.width = 2048; atlas.height = 1536; const ax = atlas.getContext('2d'), aT = new THREE.CanvasTexture(atlas); aT.anisotropy = 8; aT.colorSpace = THREE.NoColorSpace; mat.sign.uniforms.tAtlas.value = aT; const slots = new Map(), free = Array.from({ length: 96 }, (_, i) => i), signG = new THREE.BufferGeometry(), signM = new THREE.Mesh(signG, mat.sign); signM.frustumCulled = false; signM.visible = false; add(signM, 1, true);
const FONTS = ['700 44px "Helvetica Neue",Arial,sans-serif', '800 42px "Arial Narrow","Helvetica Neue",Arial,sans-serif', '700 44px Georgia,serif', 'italic 700 44px Georgia,serif', '600 42px "Trebuchet MS",Verdana,sans-serif', '700 40px "Courier New",monospace'], NEON = [[1, .16, .2], [1, .45, .12], [.2, .75, 1], [1, .25, .62], [.35, 1, .55], [1, .86, .55], [.95, .95, 1], [.7, .4, 1]], hash = s => { let h = 7; for (const c of s) h = h * 31 + c.charCodeAt(0) >>> 0; return h; };
function signs() {
  const l = []; for (const T of near) if (T.d < 160) for (const s of T.g.signs) { const x = s.x + X0 + T.tx * TS, z = s.z - (Y0 + T.ty * TS), d = Math.hypot(x - eye.x, z - eye.z, eye.y * 1.5); if (d < 170) l.push([d, x, z, s, `${T.t}:${s.s}:${s.x | 0}`]); } l.sort((a, b) => a[0] - b[0]); l.length = Math.min(l.length, Q.signs);
  const use = new Set(l.map(q => q[4])); for (const [k, i] of slots) if (!use.has(k)) { slots.delete(k); free.push(i.i); } const P = [], UV = [], C = [], I = []; let up_ = false;
  for (const [, x, z, s, k] of l) {
    const h = hash(s.s); let sl = slots.get(k); if (!sl) { const i = free.pop(); if (i === undefined) continue; const cx = i % 4 * 512, cy = (i >> 2) * 64; ax.fillStyle = '#000'; ax.fillRect(cx, cy, 512, 64); ax.fillStyle = '#fff'; ax.font = FONTS[h % FONTS.length]; ax.textBaseline = 'middle'; const t = h % 5 < 2 ? s.s.toUpperCase() : s.s, w = Math.min(488, ax.measureText(t).width); ax.fillText(t, cx + 12, cy + 34, 488); slots.set(k, sl = { i, w: (w + 24) / 512 }); up_ = true; }
    const u0 = sl.i % 4 / 4, v1 = 1 - (sl.i >> 2) / 24, u1 = u0 + sl.w / 4, v0 = v1 - 1 / 24, W_ = Math.min(s.w, sl.w * 512 / 64 * .72), Hh = W_ / (sl.w * 8), nx = -s.dz, nz = s.dx, box = h % 3 === 0, col = [...NEON[h % 8], box ? 1 : 0], y = 3.72, a = (u, v, o = .14) => [x + s.dx * u + nx * o, y + v, z + s.dz * u + nz * o], q = (p, uv) => { const b = P.length / 3; for (let i = 0; i < 4; i++) { P.push(...p[i]); UV.push(...uv[i]); C.push(...col); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }, uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    q([a(-W_ / 2, -Hh / 2), a(W_ / 2, -Hh / 2), a(W_ / 2, Hh / 2), a(-W_ / 2, Hh / 2)], uv);
    if (h % 4 === 1) { const e = 1.5, r = e / (sl.w * 8), b = (o, v) => [x + nx * o, 4.75 + v, z + nz * o]; q([b(.25, -r), b(.25 + e, -r), b(.25 + e, r), b(.25, r)], uv); q([b(.25 + e, -r), b(.25, -r), b(.25, r), b(.25 + e, r)], uv); }
  }
  if (up_) aT.needsUpdate = true; signM.visible = I.length > 0; for (const [n, a, m] of [['position', P, 3], ['uv', UV, 2], ['aCol', C, 4]]) signG.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), m)); signG.setIndex(I);
}

// ---------- traffic ----------
const cars = [], carIA = new THREE.InstancedBufferAttribute(new Float32Array(240 * 4), 4).setUsage(THREE.DynamicDrawUsage), carIB = new THREE.InstancedBufferAttribute(new Float32Array(240 * 4), 4).setUsage(THREE.DynamicDrawUsage), carM = (() => { const g = new THREE.InstancedBufferGeometry(); for (const k in carG.attributes) g.setAttribute(k, carG.attributes[k]); g.setAttribute('iA', carIA); g.setAttribute('iB', carIB); g.instanceCount = 0; const m = new THREE.Mesh(g, mat.car); m.frustumCulled = false; return add(m, 0, true); })();
const laneX = c => { const e = c.e, park = e.k >= 3 && e.k <= 6 && !(e.f & 8) ? .72 : .95, L = e.ln, w = e.hw * park; return e.f & 3 ? (c.lane % L + .5) / L * 2 * w - w : (c.lane % L + .5) / L * w; };
function place(e, d, s, off) { const S_ = d > 0 ? s : e.len - s, cu = e.cu; let i = 0; while (i < cu.length - 2 && cu[i + 1] < S_) i++; const a = e.p[i], b = e.p[i + 1], l = cu[i + 1] - cu[i] || 1, t = Math.max(0, Math.min(1, (S_ - cu[i]) / l)), dx = (b[0] - a[0]) / l * d, dz = (b[2] - a[2]) / l * d; return [a[0] + (b[0] - a[0]) * t - dz * off, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + dx * off, dx, dz]; }
function traffic(dt, time) {
  const N = opt.traffic && eye.y < 700 ? Q.cars : 0; while (cars.length > N) cars.pop();
  if (net.e.length) for (let k = 0; k < 6 && cars.length < N; k++) spawn({}, true);
  const P = lmCars.attributes.iP, C = lmCars.attributes.iC; let q = 0;
  cars.forEach((c, i) => {
    if (!c.e || Math.hypot(c.x - eye.x, c.z - eye.z) > 560) { if (net.e.length) spawn(c, false); if (!c.e) return; }
    const e = c.e, end = c.d > 0 ? e.tb : e.ta, rem = e.len - c.s; let v = (e.k <= 1 ? 23 : e.k <= 4 ? 11.5 : 7.5) * c.sp;
    if (end > 0 && e.k <= 5 && rem > end - 1 && rem < end + 26) { const yaw = Math.atan2(-c.hz, c.hx), ph = (time / 36 + (Math.abs(Math.sin(yaw)) > .7 ? 0 : .5)) % 1; if (ph > .45) v = Math.min(v, Math.max(0, (rem - end - 2.4) * .8)); }
    for (const o of cars) if (o !== c && o.e === e && o.d === c.d && o.lane === c.lane && o.s > c.s && o.s - c.s < 16) v = Math.min(v, Math.max(0, (o.s - c.s - 6.2) * 1.3));
    c.v += Math.max(-9 * dt, Math.min(3 * dt, v - c.v)); c.s += c.v * dt;
    if (c.s >= e.len) { const pe = c.d > 0 ? e.p[e.p.length - 1] : e.p[0], opts = (net.n.get(nk(pe[0], pe[2])) || []).filter(([x, d]) => x !== e && !(d > 0 ? (x.f & 3) === 2 : (x.f & 3) === 1) && (x.k < 7 || Math.random() < .05)); if (!opts.length) { spawn(c, false); return; } let best = opts[Math.random() * opts.length | 0]; if (Math.random() < .72) { let m = -2; for (const o of opts) { const w = place(o[0], o[1], 1, 0), g = w[3] * c.hx + w[4] * c.hz; if (g > m) { m = g; best = o; } } } c.s -= e.len; c.e = best[0]; c.d = best[1]; }
    const w = place(c.e, c.d, Math.min(c.s, c.e.len), laneX(c)), f = Math.min(1, dt * 5), ox = c.x, oz = c.z; c.x += (w[0] - c.x) * f + c.hx * c.v * dt * (1 - f); c.z += (w[2] - c.z) * f + c.hz * c.v * dt * (1 - f); c.y += (w[1] - c.y) * f; if (c.v > .4) { const mx = c.x - ox, mz = c.z - oz, l = Math.hypot(mx, mz); if (l > .004) { const g = Math.min(1, dt * 9); c.hx += (mx / l - c.hx) * g; c.hz += (mz / l - c.hz) * g; const n = Math.hypot(c.hx, c.hz) || 1; c.hx /= n; c.hz /= n; } }
    carIA.setXYZW(i, c.x, c.y, c.z, Math.atan2(-c.hz, c.hx)); carIB.setXYZW(i, ...c.col, c.t); if (c.y < 3) { for (const [o, r, a, b, d] of [[8, 7.5, .55, .5, .42], [15, 9, .3, .28, .24], [-3.6, 4, .34, .015, .01]]) { P.setXYZ(q, c.x + c.hx * o, c.z + c.hz * o, r); C.setXYZ(q++, a * U.uNight.value, b * U.uNight.value, d * U.uNight.value); } }
  });
  carM.geometry.instanceCount = cars.length; carIA.needsUpdate = carIB.needsUpdate = true; lmCars.instanceCount = q; P.needsUpdate = C.needsUpdate = true;
}
function spawn(c, fresh) { for (let k = 0; k < 14; k++) { const e = net.e[Math.random() * net.e.length | 0]; if (!e || (e.k === 7 || e.k >= 5 && Math.random() < .6)) continue; const d = (e.f & 3) === 1 ? 1 : (e.f & 3) === 2 ? -1 : Math.random() < .5 ? 1 : -1, s = Math.random() * e.len; c.e = e; c.d = d; c.s = s; c.lane = Math.random() * 4 | 0; const w = place(e, d, s, laneX(c)), dd = Math.hypot(w[0] - eye.x, w[2] - eye.z); if (dd > 520 || (!fresh && dd < 170)) continue; const man = Math.abs(eye.x - 1500) < 4500 && -eye.z > -1200, cab = Math.random() < (man ? .42 : .07); Object.assign(c, { x: w[0], y: w[1], z: w[2], hx: w[3], hz: w[4], v: 5, sp: .8 + Math.random() * .4, t: cab ? 2 : Math.random() < .4 ? 3 : 1, col: cab ? [.78, .42, .015] : PAINT[Math.random() * PAINT.length | 0] }); if (fresh) cars.push(c); return; } if (!fresh) c.e = null; }

// ---------- movement ----------
export const input = { f: 0, s: 0, u: 0, fast: false };
function cell(x, z) { const lx = x - X0, ly = -z - Y0, t = Math.floor(ly / TS) * NT + Math.floor(lx / TS), T = tiles.get(t); if (!T?.g) return [0, 0]; const i = Math.floor(ly % TS / 2) * 250 + Math.floor(lx % TS / 2); return [T.g.grid[i], T.g.deckH ? T.g.deckH[i] / 3 : 0]; }
function floorAt(x, z, feet) { const h = cell(x, z)[1]; return h > .2 && feet > h - 1.6 ? h : 0; }
function move(dt) {
  const w = opt.mode === 'walk', c = Math.cos(eye.yaw), s = Math.sin(eye.yaw), sp = w ? (input.fast ? 9 : 3.4) : Math.max(9, Math.min(420, eye.y * 1.05)) * (input.fast ? 3.2 : 1), cp = w ? 1 : Math.cos(eye.pitch);
  let gx = (c * cp * input.f + s * input.s) * sp, gz = (-s * cp * input.f + c * input.s) * sp, gy = w ? 0 : (Math.sin(eye.pitch) * input.f + input.u) * sp; const k = 1 - Math.exp(-dt * (w ? 10 : 3.2)); eye.vx += (gx - eye.vx) * k; eye.vz += (gz - eye.vz) * k; eye.vy += (gy - eye.vy) * k;
  if (w) {
    if (settle && tiles.get(Math.floor((-eye.z - Y0) / TS) * NT + Math.floor((eye.x - X0) / TS))?.g) { settle = false; setMode('walk'); }
    const feet = eye.y - 1.72, ok = (x, z) => { const [g] = cell(x, z), f = floorAt(x, z, feet); return f > .2 || g === 0 || cell(eye.x, eye.z)[0] !== 0 && f === floorAt(eye.x, eye.z, feet); }, r = .5; const nx = eye.x + eye.vx * dt, nz = eye.z + eye.vz * dt; if (ok(nx + Math.sign(eye.vx) * r, eye.z)) eye.x = nx; else eye.vx = 0; if (ok(eye.x, nz + Math.sign(eye.vz) * r)) eye.z = nz; else eye.vz = 0;
    const g = floorAt(eye.x, eye.z, feet) + 1.72, d = g - eye.y; eye.y += d * Math.min(1, dt * (d > 0 ? 12 : Math.min(8, 2 + Math.abs(d)))); const v = Math.hypot(eye.vx, eye.vz); eye.bob = (eye.bob || 0) + v * dt * 1.9; eye.by = Math.sin(eye.bob * 2) * .025 * Math.min(1, v / 3);
  } else { eye.x += eye.vx * dt; eye.z += eye.vz * dt; eye.y = Math.max(1.4, Math.min(6000, eye.y + eye.vy * dt)); eye.by = 0; }
  eye.x = Math.max(X0 + 50, Math.min(X0 + NT * TS - 50, eye.x)); eye.z = Math.max(-(Y0 + NT * TS) + 50, Math.min(-Y0 - 50, eye.z)); eye.pitch = Math.max(-1.5, Math.min(1.45, eye.pitch));
}
let settle = false;   // arrived on foot: once the block loads, step out of any building
export function goTo(x, n, y, yaw, pitch, mode) { settle = mode === 'walk'; eye.x = x; eye.z = -n; if (y !== undefined) eye.y = y; if (yaw !== undefined) eye.yaw = yaw; if (pitch !== undefined) eye.pitch = pitch; if (mode) opt.mode = mode; eye.vx = eye.vy = eye.vz = 0; dirty = true; cars.length = 0; stream(); }
export function setMode(m) { opt.mode = m; if (m === 'walk') { const [g, d] = cell(eye.x, eye.z); if (g && d < .3) for (let r = 4; r < 260; r += 4) { let hit = false; for (let a = 0; a < 6.28; a += .5) { const x = eye.x + Math.cos(a) * r, z = eye.z + Math.sin(a) * r; if (cell(x, z)[0] === 0) { eye.x = x; eye.z = z; hit = true; break; } } if (hit) break; } eye.pitch = Math.max(-.25, Math.min(.3, eye.pitch)); if (eye.y > 40) eye.y = Math.min(eye.y, 60); } }

// ---------- rain, city lights ----------
const rainG = new THREE.InstancedBufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -.5, 0, 1, -.5, 0, 1, .5, 0, -1, .5, 0]), 3)); rainG.setIndex([0, 1, 2, 0, 2, 3]); rainG.setAttribute('iS', new THREE.InstancedBufferAttribute(Float32Array.from({ length: 13000 * 4 }, Math.random), 4)); const rainM = new THREE.Mesh(rainG, mat.rain); rainM.frustumCulled = false; add(rainM, 10);
function cityLights(buf) { const v = new DataView(buf), n = buf.byteLength / 6, st = touch ? 2 : 1, m = new Map(); for (let i = 0; i < n; i += st) { const x = v.getUint16(i * 6, true), y = v.getUint16(i * 6 + 2, true), k = (y / 3000 | 0) * 17 + (x / 3000 | 0); let l = m.get(k); if (!l) m.set(k, l = []); l.push(x, y, v.getUint8(i * 6 + 4), v.getUint8(i * 6 + 5)); } for (const [k, l] of m) { const c = l.length / 4, A = new Uint16Array(c * 2), B = new Uint8Array(c * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < c; i++) { A[i * 2] = l[i * 4]; A[i * 2 + 1] = l[i * 4 + 1]; B[i * 2] = l[i * 4 + 2]; B[i * 2 + 1] = l[i * 4 + 3]; } g.setAttribute('aXY', new THREE.BufferAttribute(A, 2)); g.setAttribute('aZK', new THREE.BufferAttribute(B, 2)); g.setDrawRange(0, c); g.boundingSphere = new THREE.Sphere(V3(X0 + (k % 17 + .5) * 3000, 0, -(Y0 + ((k / 17 | 0) + .5) * 3000)), 2300); add(new THREE.Points(g, mat.pts), 8, true); } }

// ---------- post ----------
const fogM = new Map(), fogMat = () => { let m = fogM.get(Q.steps); if (!m) fogM.set(Q.steps, m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;' + S.fsVert, fragmentShader: `#define STEPS ${Q.steps}\n` + S.COMMON.replace('uniform vec3 cameraPosition;', '#define cameraPosition uCamW\nuniform vec3 uCamW;') + S.fogFrag.replace('uniform vec3 uCamW;', ''), uniforms: { ...U, tDepth: u(null), uIVP: u(new THREE.Matrix4()), uFog: u(0), uFrame: u(0) }, depthTest: false, depthWrite: false })); return m; };
const down = raw(S.downFrag, { t: u(null), px: u(new THREE.Vector2()), uT: u(0), tF: u(null), uF: u(0) }), upM = raw(S.upFrag, { t: u(null), px: u(new THREE.Vector2()), uK: u(1) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
const fin = raw(S.finalFrag, { t: u(null), tF: u(null), tB: u(null), tNoise: U.tNoise, uTime: U.uTime, uExp: u(1), uBloom: u(.1), uFogOn: u(1), uDrops: u(0), uSat: u(1), uCon: u(1), uVig: u(.4), uGrain: u(.03), uAsp: u(1), uLift: u(V3()), uGamma: u(V3(1, 1, 1)), uGain: u(V3(1, 1, 1)), uShad: u(V3()), uHigh: u(V3()), px: u(new THREE.Vector2()) });
const pass = (m, t) => { fsMesh.material = m; renderer.setRenderTarget(t); renderer.render(fsScene, fsCam); };
const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), dir = V3(), up3 = V3(), tgt = V3();

export function render(time) {
  U.uTime.value = time; U.uWet.value = opt.rain > .01 ? Math.min(1, .55 + opt.rain * .5) : 0; setHour(opt.hour); renderer.info.reset();
  const cp = Math.cos(eye.pitch); dir.set(Math.cos(eye.yaw) * cp, Math.sin(eye.pitch), -Math.sin(eye.yaw) * cp); cam.position.set(eye.x, eye.y + (eye.by || 0), eye.z); cam.up.set(0, 1, 0); cam.lookAt(tgt.copy(cam.position).add(dir)); cam.near = Math.max(.25, Math.min(6, eye.y * .03)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uCamW.value.copy(cam.position);
  U.uLMc.value.set(Math.round((eye.x + dir.x * 150) / 1.25) * 1.25, Math.round((eye.z + dir.z * 150) / 1.25) * 1.25, 640); mat.lm.opacity = 1;
  gm.position.set(0, 0, 0); mat.rain.uniforms.uVel.value.set(eye.vx, eye.vy, eye.vz); mat.rain.uniforms.uRain.value = opt.rain; rainM.visible = opt.rain > .01 && eye.y < 500; rainG.instanceCount = Q.rain * opt.rain | 0;
  renderer.setClearColor(0, 0); renderer.setRenderTarget(rtLM); renderer.clear(); if (U.uNight.value > .02) renderer.render(lmScene, fsCam); lmStatic.instanceCount = lmStatic.instanceCount;
  mat.ground.uniforms.uRefOn.value = opt.refl ? 1 : 0;
  if (opt.refl) { mir.copy(cam, false); mir.layers.set(1); mir.position.y = -cam.position.y; up3.set(0, 1, 0).applyQuaternion(cam.quaternion); mir.up.set(up3.x, -up3.y, up3.z); mir.lookAt(tgt.set(cam.position.x + dir.x, -cam.position.y - dir.y, cam.position.z + dir.z)); mir.updateMatrixWorld(); mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse); U.uRefl.value = 1; renderer.setRenderTarget(rtRef); renderer.clear(); renderer.render(scene, mir); U.uRefl.value = 0; mat.ground.uniforms.uTM.value.multiplyMatrices(bias, mir.projectionMatrix).multiply(mir.matrixWorldInverse); }
  renderer.setRenderTarget(rtId); renderer.clear(); renderer.render(groundScene, cam);
  renderer.setRenderTarget(rtMain); renderer.clear(); renderer.render(scene, cam);
  const fogOn = opt.fog > .01; if (fogOn) { const f = fogMat(); f.uniforms.tDepth.value = rtMain.depthTexture; f.uniforms.uIVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); f.uniforms.uFog.value = .0040 * opt.fog ** 1.6 * (1 + opt.rain * .4); pass(f, rtFog); }
  if (opt.bloom > .01) { let s = rtMain; chain.forEach((c, i) => { down.uniforms.t.value = s.texture; down.uniforms.px.value.set(1 / s.width, 1 / s.height); down.uniforms.uT.value = i ? 0 : .75; down.uniforms.uF.value = !i && fogOn ? 1 : 0; down.uniforms.tF.value = rtFog.texture; pass(down, c); s = c; }); renderer.autoClear = false; for (let i = chain.length - 1; i > 0; i--) { const a = chain[i], b = chain[i - 1]; upM.uniforms.t.value = a.texture; upM.uniforms.px.value.set(1 / a.width, 1 / a.height); upM.uniforms.uK.value = 1.05; pass(upM, b); } }
  const g = GRADES[opt.grade] || GRADES.Natural, F = fin.uniforms; F.t.value = rtMain.texture; F.tF.value = rtFog.texture; F.tB.value = chain[0].texture; F.uFogOn.value = fogOn ? 1 : 0; F.uBloom.value = opt.bloom > .01 ? opt.bloom * .20 : 0; F.uExp.value = EXPO(); F.uDrops.value = opt.drops && opt.rain > .3 ? .8 : 0; F.uAsp.value = W / H; F.px.value.set(1 / rtFog.width, 1 / rtFog.height); F.uSat.value = g.sat; F.uCon.value = g.con; F.uVig.value = g.vig; F.uGrain.value = g.grain; F.uLift.value.set(...g.lift); F.uGamma.value.set(...g.gamma); F.uGain.value.set(...g.gain); F.uShad.value.set(...g.sh); F.uHigh.value.set(...g.hi); pass(fin, null);
}

// ---------- quality, main loop ----------
export function setTier(t) { opt.tier = t; Q = TIERS[t]; scale = 1; resize(); dirty = true; }
const LOWER = { ultra: 'high', high: 'medium', medium: 'low' };
let warm = false, last = 0, acc = 0, slow = 0, fast = 0, ema = 16, run = 0; const manual = new URLSearchParams(location.search).has('still');
function frame(now) {
  if (!manual) requestAnimationFrame(frame); const dt = Math.min(.08, (now - last) / 1000 || .016), real = now - last; last = now; run += dt; step(dt); acc += dt;
  ema += (Math.min(real, 200) - ema) * .05; if (loaded.ready && document.visibilityState === 'visible') { if (ema > 34) slow += Math.min(1, real / 1000); else slow = Math.max(0, slow - dt); if (ema < 17.5) fast += dt; else fast = 0; if (slow > 4 && scale <= .5 && LOWER[opt.tier]) { slow = 0; ema = 16; setTier(LOWER[opt.tier]); ui.sync(); } else if (slow > 2.5 && scale > .5) { scale = Math.max(.5, scale - .15); slow = 0; resize(); } else if (fast > 12 && scale < 1) { scale = Math.min(1, scale + .1); fast = 0; resize(); } }
  // behind the loading screen, draw once to build the shaders and leave the rest of the time to loading
  if (!loaded.ready) { if (warm || !loaded.sky) return; warm = true; }
  render(run);
}
export function step(dt) { move(dt); acc += 0; tickStream += dt; if (tickStream > .12) { tickStream = 0; stream(); visibility(); rebuild(); } traffic(dt, run); ui.tick(dt); }
let tickStream = 1, ui = null;

async function img(url, size) { const r = await fetch(abs(url)); if (!r.ok) throw Error(url + ' ' + r.status); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(size ? { resizeWidth: size, resizeHeight: size, resizeQuality: 'medium' } : {}) }); loaded.tex++; return b; }
async function arr(url, srgb) { const b = await img(url), n = b.height / 512, c = document.createElement('canvas'); c.width = 512; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); const d = new Uint8Array(x.getImageData(0, 0, 512, b.height).data.buffer), t = new THREE.DataArrayTexture(d, 512, 512, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = touch ? 2 : 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; }
async function boot() {
  if (!gl) return fail('This page needs WebGL 2, which this browser has turned off.');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return fail('This device cannot draw HDR images, which this map needs.');
  resize(); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));
  const [c, a, n, f, l] = await Promise.all([fetch(abs('data/city.json')).then(r => r.json()), arr('tex/albedo.jpg'), arr('tex/normal.jpg'), img('tex/city.webp', touch ? 2048 : 0), fetch(abs('data/lights.bin')).then(r => { if (!r.ok) throw Error('this link does not give access to the map files (' + r.status + ')'); return r.arrayBuffer(); })]);
  city = c; c.has = new Set(c.packs); U.tAlb.value = a; U.tNrm.value = n; { const t = new THREE.Texture(f); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; mat.ground.uniforms.tFar.value = t; } cityLights(l); workers[0].postMessage({ type: 'sky', url: abs('data/sky.bin') });
  ui = initUI({ city, eye, opt, input, loaded, goTo, setMode, setTier, GRADES, canvas, edges: () => net.e, touch }); const hot = window.claude?.hot; const start = d => { if (d?.eye) { Object.assign(eye, d.eye); Object.assign(opt, d.opt); ui.sync(); } }; hot?.snapshot?.(() => ({ eye: { x: eye.x, y: eye.y, z: eye.z, yaw: eye.yaw, pitch: eye.pitch }, opt })); if (hot?.ready) hot.ready(start); else start(hot?.data);
  window.NYC = { eye, opt, loaded, goTo, setMode, setTier, render, step, renderer, tiles, input, cars, near: () => near, get inflight() { return inflight; } }; if (manual) { stream(); } else requestAnimationFrame(t => { last = t; frame(t); });
}
boot().catch(e => fail('The map did not load: ' + e.message + '. Reload to try again.'));
