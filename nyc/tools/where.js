// What the map holds at a place: ground height, buildings with their real footprints, streets.
//   node tools/where.js 40.7484,-73.9857 [radius]        latitude,longitude
//   node tools/where.js xy:1206,4271 [radius]            map metres: x east, n north
//   node tools/where.js "Empire State Building" [radius] a name from the map data (needs out/names.json)
// --footprints adds every outline, ready to paste into `clear` or L.local()
const fs = require('fs'),
  vm = require('vm'),
  W = __dirname + '/../web/js/';
const args = process.argv.slice(2),
  full = args.includes('--footprints'),
  [q, rad] = args.filter((a) => !a.startsWith('--')),
  R = +(rad || 60);
function fromLL(lat, lon) {
  const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), d = Math.PI / 180, p = lat * d, l = (lon + 74) * d, c = Math.cos(p), s = Math.sin(p),
    N = a / Math.sqrt(1 - e2 * s * s), t = (s / c) ** 2, A = l * c, C = (e2 / (1 - e2)) * c * c;
  const M = (p) => a * ((1 - e2 / 4 - (3 * e2 ** 2) / 64) * p - ((3 * e2) / 8 + (3 * e2 ** 2) / 32) * Math.sin(2 * p) + ((15 * e2 ** 2) / 256) * Math.sin(4 * p));
  return [N * (A + ((1 - t + C) * A ** 3) / 6), M(p) - M(40.71 * d) + N * (s / c) * (A ** 2 / 2)];
}
let x, n;
if (/^xy:/.test(q)) [x, n] = q.slice(3).split(',').map(Number);
else if (/^-?[\d.]+,\s*-?[\d.]+$/.test(q)) [x, n] = fromLL(...q.split(',').map(Number));
else {
  const L = JSON.parse(fs.readFileSync(__dirname + '/../out/names.json')),
    m = L.filter((l) => l[0].toLowerCase().includes(q.toLowerCase())).sort((a, b) => a[0].length - b[0].length);
  if (!m.length) (console.log('no building with that name in the map data; try latitude,longitude'), process.exit(1));
  for (const l of m.slice(0, 8)) console.log(`${l[0]}: x ${l[1]}, n ${l[2]}, ${l[3]} m tall`);
  [, x, n] = m[0];
}
const c = vm.createContext({ console, TextDecoder, URLSearchParams, postMessage() {}, setTimeout() {} });
c.self = c;
c.importScripts = (...f) => f.forEach((k) => /^(landmarks|ground)\//.test(k) || vm.runInContext(fs.readFileSync(W + k, 'utf8'), c));
vm.runInContext(fs.readFileSync(W + 'worker.js', 'utf8') + ';globalThis.Reader=Reader;globalThis.area2=area2;', c);
const hb = fs.readFileSync(W + '../data/height.bin');
c.Terrain.unpack(hb.buffer.slice(hb.byteOffset, hb.byteOffset + hb.length));
const F = JSON.parse(fs.readFileSync(W + '../data/city.json')).files, r1 = (v) => +v.toFixed(1), g = (x, n) => c.Terrain.at(x, n);
console.log(`place: x ${r1(x)}, n ${r1(n)}   ground ${r1(g(x, n))} m above sea level`);
const s = c.Terrain.slope(x, n, 15);
console.log(`slope ${(Math.hypot(...s) * 100).toFixed(1)}%${Math.hypot(...s) > 0.01 ? `, climbing towards heading ${Math.atan2(s[1], s[0]).toFixed(2)} rad` : ''}`);
const B = [], E = [];
const T = (v, o) => Math.floor((v - o) / 500);
for (let ty = T(n - R - 150, -25500); ty <= T(n + R + 150, -25500); ty++)
  for (let tx = T(x - R - 150, -22500); tx <= T(x + R + 150, -22500); tx++) {
    const f = F[((ty / 6) | 0) * 17 + ((tx / 6) | 0)];
    if (!f) continue;
    const b = fs.readFileSync(W + `../data/${f[0]}.bin`).subarray(f[1], f[1] + f[2]), k = (ty % 6) * 6 + (tx % 6), o = [720];
    for (let i = 0; i < 180; i++) o.push(o[i] + b.readUInt32LE(i * 4));
    const sec = (i) => new c.Reader(b.subarray(o[k * 5 + i], o[k * 5 + i + 1])), ox = -22500 + tx * 500, oy = -25500 + ty * 500, P = (p) => [p[0] + ox, p[1] + oy];
    if (o[k * 5 + 3] > o[k * 5 + 2]) c.buildings(sec(2), (q) => B.push({ h: q.h, mh: q.mh, part: !!(q.f & 16), ring: q.rings[0].map(P) }));
    if (o[k * 5 + 1] > o[k * 5]) for (const e of c.readRoads(sec(0))) E.push({ ...e, p: e.p.map(P) });
  }
const KN = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'minor', 'service', 'pedestrian', 'path', 'cycleway', 'crossing', 'rail', 'runway', 'taxiway'];
const near = B.map((b) => {
  const cx = b.ring.reduce((a, p) => a + p[0], 0) / b.ring.length, cn = b.ring.reduce((a, p) => a + p[1], 0) / b.ring.length;
  let best = 0, yaw = 0;
  b.ring.forEach((p, i) => {
    const w = b.ring[(i + 1) % b.ring.length], l = Math.hypot(w[0] - p[0], w[1] - p[1]);
    if (l > best) ((best = l), (yaw = Math.atan2(w[1] - p[1], w[0] - p[0])));
  });
  const d = Math.min(...b.ring.map((p) => Math.hypot(p[0] - x, p[1] - n)), Math.hypot(cx - x, cn - n));
  return { ...b, cx, cn, yaw, best, d, area: Math.abs(c.area2(b.ring)) };
}).filter((b) => b.d < R).sort((a, b) => a.d - b.d);
console.log(`\n${near.length} building shapes within ${R} m (nearest first). yaw is the heading of the longest wall`);
for (const b of near.slice(0, full ? 200 : 40)) {
  console.log(`${b.part ? 'part ' : 'whole'} centre ${r1(b.cx)},${r1(b.cn)}  ${b.mh ? b.mh + '..' : ''}${b.h} m tall  ${b.area.toFixed(0)} m2  yaw ${b.yaw.toFixed(3)} (${b.best.toFixed(0)} m wall)  ground ${r1(g(b.cx, b.cn))}`);
  if (full) console.log('   ' + JSON.stringify(b.ring.map((p) => p.map(r1))));
}
const rd = E.filter((e) => e.k <= 8 || e.k === 12).map((e) => ({ e, d: Math.min(...e.p.map((p) => Math.hypot(p[0] - x, p[1] - n))) })).filter((e) => e.d < R + 60).sort((a, b) => a.d - b.d), seen = new Set();
console.log('\nstreets nearby');
for (const { e, d } of rd) {
  const a = e.p[0], b = e.p[e.p.length - 1], k = (e.nm || KN[e.k]) + e.k;
  if (seen.has(k) || seen.size > 14) continue;
  seen.add(k);
  console.log(`${e.nm || '(no name)'} [${KN[e.k]}]${e.up ? ' raised' : ''}  heading ${Math.atan2(b[1] - a[1], b[0] - a[0]).toFixed(3)}  kerb to kerb ${(e.hw * 2).toFixed(0)} m  from ${r1(a[0])},${r1(a[1])} to ${r1(b[0])},${r1(b[1])}  ${d.toFixed(0)} m away`);
}
