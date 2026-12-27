// Manhattan Municipal Building (1 Centre Street, 1914, McKim, Mead & White) and the two courthouses on Foley Square:
// 60 Centre Street (1927, Guy Lowell) and the Thurgood Marshall Courthouse, 40 Centre Street (1936, Cass and Gilbert Jr.).
// u runs along the front of the Municipal Building, v points out of it across Centre Street towards City Hall.
const AT = [-305.9, 327.9],
  YAW = 0.9465,
  LIME = [203, 194, 176],
  PALE = [214, 207, 192],
  GREY = [172, 171, 166],
  TAN = [198, 190, 174],
  GOLD = [246, 206, 112];

// outline of the Municipal Building, counter-clockwise, symmetrical about the arch
const MUNI = [
    [59.6, 2.4],
    [59.6, 29.5],
    [32.3, 29.5],
    [32.3, 19.1],
    [24, 13],
    [-24, 13],
    [-32.3, 19.1],
    [-32.3, 29.5],
    [-59.6, 29.5],
    [-59.6, 2.4],
    [-29, -23.6],
    [29, -23.6],
  ],
  // 40 Centre Street, from the map: base and light courts
  BASE40 = [
    [-192.1, 363.2], [-186.3, 364.9], [-187, 367.2], [-183.8, 371.4], [-187, 374.2], [-183.2, 378.6], [-175.8, 372.8], [-170.6, 369],
    [-167.7, 373.3], [-165.1, 371.8], [-163.2, 374.1], [-159.5, 373.4], [-155.4, 373.5], [-150.2, 375.3], [-147.3, 377.4], [-144.6, 380.7],
    [-142.7, 385.5], [-142.2, 389.4], [-143.6, 395.8], [-144.6, 397.7], [-142.4, 401], [-144.2, 402.5], [-141.2, 406.3], [-177, 432.9],
    [-176.1, 434], [-195.4, 449.3], [-201.1, 445.6], [-204.6, 450.3], [-251.8, 416.2], [-248.6, 411.5], [-253.7, 407.7], [-248.7, 382.3],
    [-218.9, 392], [-215.7, 387.3], [-204.6, 395], [-201.8, 393],
  ],
  COURTS40 = [
    [[-157.2, 391.1], [-160.1, 389.2], [-159.6, 385.4], [-163.7, 380.4], [-174.3, 388.9], [-162.4, 403.7], [-155.4, 398], [-152.8, 393.9]],
    [[-175.4, 410.5], [-185.4, 397.9], [-189.5, 402.5], [-189.3, 406.5], [-198, 418.5], [-198, 431.6], [-182.5, 419.4], [-184.1, 417.3]],
  ];

landmark({
  name: 'Municipal Building and Foley Square courthouses',
  at: AT,
  yaw: YAW,
  ground: 10.7,
  open: true,
  clear: [
    [[-296, 394], [-367, 296.5], [-342.5, 279.5], [-301, 293.5], [-269, 337.5], [-272.5, 378]],
    [[-187.5, 470], [-139, 427], [-91.5, 439], [-78, 487], [-113, 522.5], [-176, 511]],
    [[-235, 413.8], [-208.7, 433.2], [-189, 407], [-215.5, 387.6]],
  ],
  top: 177,
  range: 1600,
  build(L) {
    municipal(L);
    centre60(L);
    centre40(L);
  },
  far,
});

// ---------- helpers ----------
const area = (P) => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
const ccw = (P) => (area(P) < 0 ? P.slice().reverse() : P);
const mirror = (P) => P.map(([u, v]) => [-u, v]).reverse();
// push a polygon outwards by d
function out(P, d) {
  P = ccw(P);
  const n = P.length,
    nor = P.map((p, i) => {
      const q = P[(i + 1) % n],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
    });
  return P.map((p, i) => {
    const a = nor[(i + n - 1) % n],
      b = nor[i],
      k = d / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
}
// a moulding round a polygon: sticks out by d, open inside
function belt(L, P, y0, y1, d, inner = 0.5) {
  const O = out(P, d),
    I = out(P, -inner);
  O.forEach((a, i) => {
    const j = (i + 1) % O.length,
      b = O[j];
    L.quad([...a, y0], [...b, y0], [...b, y1], [...a, y1]);
    L.quad([...a, y1], [...b, y1], [...I[j], y1], [...I[i], y1]);
    L.quad([...I[i], y0], [...I[j], y0], [...b, y0], [...a, y0]);
  });
}
// a full classical entablature: architrave, frieze, cornice
function entab(L, P, y0, y1, d, inner) {
  const h = y1 - y0;
  belt(L, P, y0, y0 + h * 0.62, d * 0.3, inner);
  belt(L, P, y0 + h * 0.62, y0 + h * 0.8, d * 0.65, inner);
  belt(L, P, y0 + h * 0.8, y1, d, inner);
}
// every edge longer than `min`, split into bays about `step` wide
function edges(P, step, fn, min = 3) {
  P = ccw(P);
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    fn({ a, b, l, n: l < min ? 0 : Math.max(1, Math.round(l / step)), rot: Math.atan2(e[1], e[0]), at: (s, o = 0) => [a[0] + e[0] * s + e[1] * o, a[1] + e[1] * s - e[0] * o], i });
  });
}
// window walls: `per` windows in each bay, so that columns and piers fall between windows
function walls(L, P, y0, y1, step, o = {}) {
  edges(P, step, (e) => {
    if (o.skip && o.skip(e)) return;
    L.B.base = o.base ?? 0;
    L.B.top = o.top ?? y1;
    L.quad([...e.a, y0], [...e.b, y0], [...e.b, y1], [...e.a, y1], e.n ? (o.cw || 2.35) * (o.per || 2) * e.n : 1);
  });
}
// flat pilaster with base and capital, standing d proud of a wall that faces to the right of rot. Its hidden back is left out
function pilaster(L, [u, v], rot, w, d, y0, y1) {
  const h = Math.min(1.5, (y1 - y0) * 0.1),
    c = Math.cos(rot),
    s = Math.sin(rot),
    at = (x, o) => [u + c * x + s * o, v + s * x - c * o],
    piece = (k, o, a, b, top, under) => {
      const x = (w * k) / 2,
        [e, f, g, i] = [at(-x, -0.05), at(-x, o), at(x, o), at(x, -0.05)];
      L.quad([...f, a], [...g, a], [...g, b], [...f, b]);
      L.quad([...e, a], [...f, a], [...f, b], [...e, b]);
      L.quad([...g, a], [...i, a], [...i, b], [...g, b]);
      if (top) L.quad([...f, b], [...g, b], [...i, b], [...e, b]);
      if (under) L.quad([...e, a], [...i, a], [...g, a], [...f, a]);
    };
  piece(1, d, y0 + h * 0.5, y1 - h);
  piece(1.18, d * 1.25, y0, y0 + h * 0.5, true);
  piece(1.28, d * 1.45, y1 - h, y1, false, true);
}
// Corinthian column: attic base, tapering shaft, flared bell with corner volutes, abacus
function corinth(L, [u, v], r, y0, y1, n = 12, rot = 0) {
  const h = y1 - y0,
    c = r * 2.2;
  L.box(u, v, r * 2.7, r * 2.7, y0, y0 + r * 0.45, rot);
  L.lathe(u, v, [[y0 + r * 0.45, r * 1.32], [y0 + r * 0.8, r * 1.3], [y0 + r * 1.15, r], [y0 + h * 0.35, r], [y1 - c, r * 0.86], [y1 - c * 0.96, r * 1.02], [y1 - c * 0.5, r * 1], [y1 - c * 0.14, r * 1.36]], n);
  for (let k = 0; k < 4; k++) {
    const a = rot + 0.785 + k * 1.5708,
      g = (q, y) => [u + Math.cos(a) * r * q, v + Math.sin(a) * r * q, y];
    L.beam(g(1, y1 - c * 0.62), g(1.62, y1 - c * 0.2), r * 0.16);
  }
  L.box(u, v, r * 2.7, r * 2.7, y1 - c * 0.14, y1, rot, true);
}
// the same for columns high up, in a quarter of the triangles
function slim(L, [u, v], r, y0, y1, n = 8, rot = 0) {
  const c = r * 2;
  L.box(u, v, r * 2.5, r * 2.5, y0, y0 + r * 0.6, rot);
  L.lathe(u, v, [[y0 + r * 0.6, r * 1.02], [y1 - c, r * 0.86], [y1 - c * 0.2, r * 1.3]], n);
  L.box(u, v, r * 2.6, r * 2.6, y1 - c * 0.2, y1, rot, true);
}
// a roof with holes in it
function roof(L, P, holes, y) {
  P = ccw(P);
  const v = P.concat(...holes),
    at = [];
  let c = P.length;
  for (const h of holes) (at.push(c), (c += h.length));
  const t = cut(v.flat(), at.length ? at : undefined);
  for (let i = 0; i < t.length; i += 3) {
    let [a, b, d] = [v[t[i]], v[t[i + 1]], v[t[i + 2]]];
    if ((b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]) < 0) [b, d] = [d, b];
    L.tri([...a, y], [...b, y], [...d, y]);
  }
}
// walls of a light court, facing inwards
function court(L, P, y0, y1, step) {
  P = ccw(P);
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L.B.base = y0 - 9;
    L.B.top = y1 + 1;
    L.quad([...b, y0], [...a, y0], [...a, y1], [...b, y1], 2.35 * Math.max(1, Math.round(l / step)));
  });
}
// robed stone figure, h metres tall, facing local heading `dir`
function figure(L, u, v, y, h, dir = 1.5708, arm = 0, n = 7) {
  const k = h / 6,
    c = Math.cos(dir),
    s = Math.sin(dir),
    p = (x, f, z) => [u + (s * x + c * f) * k, v + (-c * x + s * f) * k, y + z * k];
  L.lathe(u, v, [[y, 0.95 * k], [y + 1.6 * k, 0.78 * k], [y + 3.2 * k, 0.58 * k], [y + 4.4 * k, 0.72 * k], [y + 4.95 * k, 0.5 * k], [y + 5.15 * k, 0.2 * k]], n);
  L.lathe(u, v, [[y + 5.1 * k, 0.2 * k], [y + 5.3 * k, 0.4 * k], [y + 5.7 * k, 0.4 * k], [y + 6 * k, 0]], 6);
  for (const e of [-1, 1]) {
    const up = arm === e;
    L.rod(p(e * 0.6, 0, 4.7), p(e * 1.15, up ? 0.3 : 0.45, up ? 5.2 : 3.5), 0.22 * k, 5);
    L.rod(p(e * 1.15, up ? 0.3 : 0.45, up ? 5.2 : 3.5), p(e * (up ? 1.3 : 0.6), up ? 0.4 : 0.95, up ? 6.6 : 3.1), 0.18 * k, 5);
  }
}

// ---------- Manhattan Municipal Building ----------
function municipal(L) {
  const half = [[59.6, 2.4], [59.6, 29.5], [32.3, 29.5], [32.3, 19.1], [24, 13], [4.7, 13], [4.7, -23.6], [29, -23.6]],
    halves = [half, mirror(half)],
    tunnel = (e) => Math.abs(e.a[0]) < 5 && Math.abs(e.b[0]) < 5,
    BAY = 4.05;
  // base: three tall storeys behind a giant order, cut through by the arch
  L.facade('civic', LIME);
  for (const h of halves) walls(L, h, -2.6, 26.25, BAY, { cw: 4.4, per: 1, skip: tunnel });
  L.mat('stone', PALE, { flood: 0.12 });
  for (const h of halves) {
    edges(h, BAY, (e) => {
      if (tunnel(e)) return;
      for (let i = 0; i <= e.n; i++) {
        const s = (e.l * i) / e.n;
        if (Math.abs(e.at(s)[0]) < 13.4) continue;
        pilaster(L, e.at(Math.min(e.l - 0.75, Math.max(0.75, s)), 0), e.rot, 1.5, 0.66, 1.5, 18.8);
      }
      const s0 = Math.abs(e.a[0]) < 5 ? 8.4 : 0,
        s1 = Math.abs(e.b[0]) < 5 ? e.l - 8.4 : e.l;
      L.quad([...e.at(s0, 0.95), -2.6], [...e.at(s1, 0.95), -2.6], [...e.at(s1, 0.95), 1.5], [...e.at(s0, 0.95), 1.5]);
      L.quad([...e.at(s0, 0.95), 1.5], [...e.at(s1, 0.95), 1.5], [...e.at(s1, -0.1), 1.5], [...e.at(s0, -0.1), 1.5]);
    });
  }
  entab(L, MUNI, 18.8, 22.6, 1.1);
  belt(L, MUNI, 22.6, 23.4, 0.35);
  belt(L, MUNI, 25.2, 26.3, 0.6);

  // the great arch: one bay on the court, one at the back, and a barrel vault between them
  const bay = [[0, -1.6], [26, -1.6], [26, 25.2], [0, 25.2]],
    side = [4.2, 21.8],
    holes = [L.opening(13, 9.2, -1.2, 17.5, 'round', 20), ...side.map((c) => L.opening(c, 3.5, -1.2, 8.6, 'round', 10))];
  L.mat('stone', PALE, { flood: 0.2 });
  L.slab([13, 13.6], [-13, 13.6], 1.3, bay, holes);
  L.slab([-13, -24.6], [13, -24.6], 1.3, bay, holes);
  archTrim(L, [13, 13.6], [-13, 13.6], 13, 9.2, 17.5);
  archTrim(L, [-13, -24.6], [13, -24.6], 13, 9.2, 17.5);
  const r = 4.6,
    sp = 12.9,
    v0 = 12.3,
    v1 = -23.3,
    N = 14;
  L.mat('stone', [214, 196, 164], { flood: 0.16 });
  L.quad([-r, v1, -1], [-r, v0, -1], [-r, v0, sp], [-r, v1, sp]);
  L.quad([r, v0, -1], [r, v1, -1], [r, v1, sp], [r, v0, sp]);
  const arc = (q, k) => [Math.cos((k / N) * Math.PI) * q, sp + Math.sin((k / N) * Math.PI) * q];
  L.mat('stone', [206, 168, 122], { flood: 0.32 });
  for (let k = 0; k < N; k++) {
    const a = arc(r, k),
      b = arc(r, k + 1);
    L.quad([a[0], v0, a[1]], [a[0], v1, a[1]], [b[0], v1, b[1]], [b[0], v0, b[1]]);
  }
  L.mat('stone', PALE, { flood: 0.3 });
  for (let i = 0; i <= 7; i++) {
    const v = v0 - 0.5 + ((v1 - v0 + 1) * i) / 7,
      q = r - 0.3;
    for (let k = 0; k < N; k++) {
      const a = arc(q, k),
        b = arc(q, k + 1),
        c = arc(r, k),
        d = arc(r, k + 1);
      L.quad([a[0], v + 0.45, a[1]], [a[0], v - 0.45, a[1]], [b[0], v - 0.45, b[1]], [b[0], v + 0.45, b[1]]);
      L.quad([c[0], v + 0.45, c[1]], [a[0], v + 0.45, a[1]], [b[0], v + 0.45, b[1]], [d[0], v + 0.45, d[1]]);
      L.quad([a[0], v - 0.45, a[1]], [c[0], v - 0.45, c[1]], [d[0], v - 0.45, d[1]], [b[0], v - 0.45, b[1]]);
    }
    for (const s of [-1, 1]) L.box(s * (r - 0.13), v, 0.34, 1.1, -1, sp, 0);
  }
  for (const s of [-1, 1]) L.box(s * (r - 0.25), (v0 + v1) / 2, 0.5, v0 - v1, sp - 0.5, sp, 0, true);
  for (const v of [6.8, -5.5, -17.8]) lantern(L, 0, v, 11.2, 1, 17.2);
  for (const v of [20, 6, -8, -21]) L.light(0, v, 13, [0.95, 0.72, 0.42]);
  // bronze doors in the small arches
  for (const s of [-1, 1]) for (const [v, k] of [[13.06, 1], [-23.66, -1]]) door(L, [s * 8.8 + 1.7 * k, v], [s * 8.8 - 1.7 * k, v], -0.8, 5.6, 8.5);

  screen(L);

  // shaft: fourteen plain storeys, paired windows
  L.facade('deco', LIME);
  walls(L, MUNI, 26.25, 78.75, BAY, { top: 80 });
  L.mat('stone', LIME);
  belt(L, MUNI, 29.6, 30.2, 0.25);
  belt(L, MUNI, 74.7, 75.3, 0.3);
  edges(MUNI, BAY, (e) => {
    for (let i = 0; i <= e.n; i++) {
      const s = Math.min(e.l - 0.35, Math.max(0.35, (e.l * i) / e.n));
      const [p, q] = [e.at(s - 0.35, 0.16), e.at(s + 0.35, 0.16)];
      L.quad([...p, 30.2], [...q, 30.2], [...q, 74.7], [...p, 74.7]);
      for (const [a, b] of [[e.at(s - 0.35), p], [q, e.at(s + 0.35)]]) L.quad([...a, 30.2], [...b, 30.2], [...b, 74.7], [...a, 74.7]);
    }
  });
  // upper colonnade, five storeys tall, and the main cornice
  L.facade('deco', LIME, { flood: 0.16 });
  walls(L, MUNI, 78.75, 96.5, BAY, { top: 98.5 });
  walls(L, MUNI, 99, 105.4, BAY, { top: 107 });
  L.mat('stone', PALE, { flood: 0.22 });
  entab(L, MUNI, 77.6, 79.4, 0.95);
  edges(MUNI, BAY, (e) => {
    for (let i = 0; i <= e.n; i++) {
      const s = (e.l * i) / e.n,
        end = i === 0 || i === e.n;
      if (end) pilaster(L, e.at(Math.min(e.l - 0.7, Math.max(0.7, s))), e.rot, 1.3, 0.36, 79.4, 95.4);
      else slim(L, e.at(s, 0.3), 0.58, 79.4, 95.4, 8, e.rot);
    }
    const m = Math.round(e.l / 2);
    for (let i = 0; i < m; i++) L.box(...e.at(((i + 0.5) * e.l) / m, 0.95), 0.6, 1.1, 97.75, 98.35, e.rot, true);
  });
  entab(L, MUNI, 95.4, 99.4, 2);
  belt(L, MUNI, 99.4, 101.2, 0.3);
  belt(L, MUNI, 105.2, 106.8, 0.5);
  L.mat('roof', [120, 116, 108]);
  L.flat(out(MUNI, -0.3), 105.4, 'same');
  // roofs of the two wings
  for (const s of [-1, 1]) {
    const P = L.rect(s * 45.8, 16, 20.2, 19.9);
    L.facade('deco', LIME, { flood: 0.25 });
    walls(L, P, 105.4, 111, 3.4, { top: 112 });
    L.mat('stone', PALE, { flood: 0.25 });
    entab(L, P, 110.4, 112, 1);
    L.mat('slate', [120, 124, 120]);
    L.gable(s * 45.8, 16, 20.6, 20.3, 112, 115, 0, 1);
    L.mat('stone', LIME);
    L.box(s * 24, 1, 9, 12, 105.4, 109.6);
    L.box(s * 31, -8, 5, 6, 105.4, 108.4);
  }
  tower(L);
}

// voussoirs, keystone and a pair of winged figures over an arch in a slab from a to b
function archTrim(L, a, b, c, w, crown) {
  const sp = crown - w / 2,
    R = w / 2,
    n = 16,
    d = [Math.sign(b[0] - a[0]), 0],
    o = [d[1], -d[0]],
    at = (s, y, f) => [a[0] + d[0] * s + o[0] * f, a[1] + o[1] * f, y];
  for (let k = 0; k < n; k++) {
    const g = (q, j) => [c - Math.cos((j / n) * Math.PI) * q, sp + Math.sin((j / n) * Math.PI) * q],
      [p, q, s, t] = [g(R, k), g(R, k + 1), g(R + 0.95, k), g(R + 0.95, k + 1)];
    L.quad(at(...p, 0.22), at(...q, 0.22), at(...t, 0.22), at(...s, 0.22));
    L.quad(at(...s, 0.22), at(...t, 0.22), at(...t, 0), at(...s, 0));
  }
  const key = [[c - 0.55, crown - 0.15], [c + 0.55, crown - 0.15], [c + 0.85, crown + 1.5], [c - 0.85, crown + 1.5]],
    A = at(0, 0, 0.5).slice(0, 2),
    B = [A[0] + d[0] * 26, A[1]];
  L.slab(A, B, 0.5, key);
  const A2 = at(0, 0, 0.26).slice(0, 2),
    B2 = [A2[0] + d[0] * 26, A2[1]];
  for (const s of [-1, 1]) {
    const m = (P) => P.map(([x, y]) => [c + s * x, y]);
    L.slab(A2, B2, 0.26, m([[1.7, crown + 0.7], [2.4, crown + 0.2], [3.4, crown - 0.7], [4.3, crown - 2], [4.55, crown - 0.9], [3.9, crown + 0.2], [3, crown + 1], [2.2, crown + 1.3]]));
    L.slab(A2, B2, 0.2, m([[3.1, crown + 0.7], [4, crown - 0.1], [4.6, crown - 0.4], [4.6, crown + 1.1], [4.1, crown + 1.25]]));
  }
}
// bronze doors from a to b (left to right from outside) under a softly lit fanlight
function door(L, a, b, y0, y1, y2) {
  const at = (t, o = 0) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * o, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * o];
  };
  L.mat('metal', [92, 76, 52]);
  L.quad([...a, y0], [...b, y0], [...b, y1], [...a, y1]);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) L.beam([...at(t, 0.04), Math.max(0, y0)], [...at(t, 0.04), y2], 0.07);
  for (const y of [y1, (Math.max(0, y0) + y1) / 2]) L.beam([...at(0, 0.05), y], [...at(1, 0.05), y], 0.1);
  L.mat('glow', [58, 46, 30]);
  L.quad([...a, y1], [...b, y1], [...b, y2], [...a, y2]);
}
// bronze lantern on a chain or a bracket
function lantern(L, u, v, y, k, chain) {
  L.mat('metal', [60, 52, 40]);
  if (chain) L.beam([u, v, y + 1.6 * k], [u, v, chain], 0.04);
  L.lathe(u, v, [[y - 0.2 * k, 0.12 * k], [y, 0.42 * k], [y + 0.06 * k, 0.42 * k]], 6);
  L.lathe(u, v, [[y + 1.15 * k, 0.5 * k], [y + 1.3 * k, 0.46 * k], [y + 1.65 * k, 0.08 * k]], 6);
  L.mat('glow', [255, 196, 116]);
  L.lathe(u, v, [[y + 0.06 * k, 0.34 * k], [y + 1.15 * k, 0.4 * k]], 6);
}

// the free-standing screen of columns that closes the forecourt, with the triumphal arch in the middle
function screen(L) {
  const F = 29,
    D = 2.9,
    mid = F - D / 2;
  L.mat('stone', PALE, { flood: 0.24 });
  // arch
  L.slab([13, F], [-13, F], D, [[0, -1.6], [26, -1.6], [26, 18.8], [0, 18.8]], [L.opening(13, 9.2, -1.2, 17.2, 'round', 20), ...[4.2, 21.8].map((c) => L.opening(c, 3.5, -1.2, 8.6, 'round', 10))]);
  archTrim(L, [13, F], [-13, F], 13, 9.2, 17.2);
  for (const s of [-1, 1]) {
    for (const u of [5.95, 11.65]) {
      L.box(s * u, F + 0.25, 2.5, 2.1, -2.2, 2.4);
      corinth(L, [s * u, F + 0.25], 0.86, 2.4, 18.8, 12);
    }
    // roundel, tablet and sill over each small arch
    const c = 13 - s * 8.8,
      ring = (q, n) => Array.from({ length: n }, (_, k) => [c + Math.cos((k / n) * 6.2832) * q, 12.9 + Math.sin((k / n) * 6.2832) * q]);
    L.slab([13, F + 0.22], [-13, F + 0.22], 0.22, ring(1.55, 20), [ring(1.2, 20)]);
    L.slab([13, F + 0.14], [-13, F + 0.14], 0.14, ring(0.8, 9));
    L.slab([13, F + 0.16], [-13, F + 0.16], 0.16, [[c - 1.6, 15.6], [c + 1.6, 15.6], [c + 1.6, 17.6], [c - 1.6, 17.6]]);
    L.box(s * 8.8, F, 4, 0.7, 9.6, 10.2, 0, true);
    // colonnades
    L.box(s * 22.65, mid, 19.3, D + 0.9, -2.6, 0.35);
    L.box(s * 22.65, mid, 19.3, D + 0.2, 0.35, 0.65);
    for (let i = 0; i < 5; i++) {
      const u = s * (15 + i * 3.85);
      L.box(u, mid, 2.5, 2.5, 0.65, 2.4);
      corinth(L, [u, mid], 0.86, 2.4, 18.8, 12);
    }
  }
  const all = L.rect(0, mid, 64.4, D);
  L.flat(all, 18.82, 'same', true);
  entab(L, all, 18.8, 22.6, 0.9, 0.3);
  entab(L, L.rect(0, mid + 0.15, 26.4, D + 0.9), 18.78, 22.7, 0.95, 0.3);
  L.flat(all, 22.6, 'same');
  // balustrade over the columns, tall attic over the arch
  for (const s of [-1, 1]) {
    L.box(s * 22.8, F - 0.45, 19, 0.5, 22.6, 23);
    L.box(s * 22.8, F - 0.45, 19, 0.6, 24.1, 24.5, 0, true);
    for (let i = 0; i < 24; i++) L.lathe(s * (13.7 + i * 0.79), F - 0.45, [[23, 0.13], [23.4, 0.21], [24.1, 0.11]], 4);
    for (let i = 0; i < 5; i++) L.box(s * (15 + i * 3.85), F - 0.45, 1.1, 0.7, 22.6, 24.7);
  }
  L.box(0, mid, 25.4, D, 22.6, 25.6);
  belt(L, L.rect(0, mid, 25.4, D), 25.2, 26, 0.35, 0.8);
  for (const u of [-11.65, -5.95, 5.95, 11.65]) L.box(u, F, 1.6, 0.8, 22.7, 25.2);
  L.mat('stone', [112, 104, 88]);
  const w = L.textWidth('MANHATTAN', 1);
  L.text('MANHATTAN', [w / 2, F + 0.06, 24.05], Math.PI, 1, 0.075);
  for (const [t, u] of [['NEW AMSTERDAM', 22.8], ['NEW YORK', -22.8]]) L.text(t, [u + L.textWidth(t, 0.85) / 2, F + 0.32, 19.75], Math.PI, 0.85, 0.055);
  for (const u of [-8.8, 8.8]) lantern(L, u, mid, 5.6, 0.8, 8.4);
  for (const u of [-27, -17, 0, 17, 27]) L.light(u, F - 1, 10, [0.9, 0.7, 0.42]);
}

// the wedding cake: square colonnade, four pinnacles, two colonnaded drums, a cone and Civic Fame
function tower(L) {
  const S = L.rect(0, 0, 26.6, 24.8);
  L.facade('deco', LIME, { flood: 0.22 });
  walls(L, S, 105.4, 120, 3.7, { top: 121 });
  for (const s of [-1, 1]) for (const t of [-1, 1]) walls(L, L.rect(s * 10.4, t * 9.5, 7, 7), 105.4, 120, 3.5, { top: 121 });
  L.mat('stone', PALE, { flood: 0.34 });
  belt(L, L.rect(0, 0, 27.8, 26), 105.4, 108.4, 0.5);
  for (const [w, d, r] of [[13.6, 12.4, 0], [12.2, 13.3, 1.5708]])
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const a = ((i + 0.5) / 5 - 0.5) * w;
        slim(L, r ? [s * (d + 0.35), a] : [a, s * (d + 0.35)], 0.5, 108.4, 119.8, 9, 0);
      }
  const step = [];
  for (const [s, t] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const o = [s * 13.9, t * 13],
      i = [s * 6.9, t * 6],
      q = [[o[0], i[1]], [o[0], o[1]], [i[0], o[1]]];
    step.push(...(s * t > 0 ? q : q.reverse()));
  }
  entab(L, step, 119.6, 122.2, 1.1, 1);
  L.flat(step, 122.15, 'same');
  belt(L, step, 122.2, 123.3, -0.4, 0.5);

  // four pinnacles
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const u = s * 10.2,
        v = t * 9.3;
      L.mat('stone', PALE, { flood: 0.38 });
      L.box(u, v, 5.3, 5.3, 122.2, 124.4);
      L.cyl(u, v, 2.75, 124.4, 125.2, 14);
      L.lathe(u, v, [[131.4, 0], [131.4, 2.45], [132.4, 2.45], [132.6, 2.9], [133.1, 2.9], [133.15, 2.3], [134.6, 2.15], [134.7, 2.35], [135, 2.35], [135.1, 2], [136.4, 1.75], [137.6, 1.2], [138.4, 0.55], [139, 0.5], [139.3, 0.75], [139.9, 0.7], [140.4, 0.25], [142.6, 0]], 14);
      for (let k = 0; k < 8; k++) {
        const a = 0.39 + (k * Math.PI) / 4;
        slim(L, [u + Math.cos(a) * 2.1, v + Math.sin(a) * 2.1], 0.27, 125.2, 131.5, 6, a);
      }
      L.mat('stone', [150, 140, 122], { flood: 0.4 });
      L.cyl(u, v, 1.35, 125.2, 131.4, 10, 1.35, false);
    }

  // first drum, with four blocks reaching out to the pinnacles
  L.mat('stone', PALE, { flood: 0.38 });
  L.lathe(0, 0, [[122.2, 9.3], [125, 9.3], [125.1, 8.8], [126, 8.8], [126, 6.5]], 32);
  L.lathe(0, 0, [[137.8, 6.5], [137.8, 8.5], [139.6, 8.5], [139.8, 8.9], [140.6, 9.6], [141.3, 9.6], [141.35, 8.3], [144.3, 8.1], [144.4, 8.5], [145, 8.5], [145, 5]], 32);
  for (let q = 0; q < 4; q++)
    for (let i = 0; i < 4; i++) {
      const a = q * 1.5708 + (i - 1.5) * 0.235;
      slim(L, [Math.cos(a) * 7.85, Math.sin(a) * 7.85], 0.47, 126, 137.8, 9, a);
    }
  L.facade('deco', LIME, { flood: 0.2 });
  L.B.base = 0;
  L.B.top = 142;
  L.lathe(0, 0, [[126, 6.6], [137.8, 6.6]], 24);
  for (let q = 0; q < 4; q++) {
    const a = [0.72, 2.42, 3.86, 5.56][q],
      at = (d, w) => [Math.cos(a) * d - Math.sin(a) * w, Math.sin(a) * d + Math.cos(a) * w];
    L.mat('stone', PALE, { flood: 0.38 });
    L.box(...at(7.9, 0), 4, 5, 122.2, 126, a);
    L.box(...at(7.3, 0), 3.6, 4, 126, 137.8, a);
    L.box(...at(8, 0), 4.6, 5.2, 137.8, 139.8, a, true);
    L.box(...at(8.1, 0), 5.4, 6.2, 139.8, 141.3, a, true);
    L.box(...at(7.8, 0), 3.4, 4, 141.3, 143.4, a);
    for (const w of [-1.75, 1.75]) slim(L, at(9.6, w), 0.45, 126, 137.8, 8, a);
    // urn
    L.lathe(...at(8, 0), [[143.4, 0.6], [143.9, 0.3], [144.6, 0.85], [145.3, 0.9], [145.5, 0.5], [146.4, 0]], 8);
    L.mat('stone', [84, 76, 62], { flood: 0.3 });
    L.box(...at(7.35, 0), 3.6, 1.5, 128, 134.5, a);
  }

  // second drum
  L.mat('stone', PALE, { flood: 0.42 });
  L.lathe(0, 0, [[145, 7], [146.6, 7], [146.7, 6.6], [147.3, 6.6], [147.3, 4]], 28);
  L.lathe(0, 0, [[154.4, 4], [154.4, 6.1], [155.7, 6.1], [155.9, 6.4], [156.4, 6.9], [156.9, 6.9], [157, 5.8], [158.6, 5.6], [158.7, 4.5], [161.2, 4.4], [161.3, 4.85], [161.9, 4.85], [162, 4.15], [163.6, 3.7], [163.7, 3.4], [165.2, 2.5], [165.3, 2.2], [166.6, 1.45], [167.4, 1.3], [167.5, 1.6], [168, 1.6], [168.05, 0]], 28);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * 6.28319;
    slim(L, [Math.cos(a) * 5.65, Math.sin(a) * 5.65], 0.36, 147.3, 154.4, 8, a);
    if (k % 2) L.lathe(Math.cos(a) * 5.2, Math.sin(a) * 5.2, [[158.6, 0.35], [159, 0.2], [159.5, 0.5], [160, 0.45], [160.7, 0]], 6);
  }
  L.facade('deco', LIME, { flood: 0.24 });
  L.B.base = 0;
  L.B.top = 159;
  L.lathe(0, 0, [[147.3, 4.45], [154.4, 4.45]], 20);
  fame(L, 0, 0, 168, true);
}

// Civic Fame: gilded copper, standing on a globe, a mural crown with five turrets held up in the left hand, shield and branch in the right
function fame(L, u, v, y, near) {
  const n = near ? 14 : 5;
  L.mat('metal', GOLD, { flood: 0.5 });
  if (near) L.ball(u, v, y + 0.72, 0.78, 12);
  y += 1.4;
  if (!near) {
    L.lathe(u, v, [[y - 1.4, 0.7], [y, 0.9], [y + 3.6, 0.5], [y + 4.6, 0.64], [y + 5.2, 0.26], [y + 6.1, 0.2]], n);
    L.rod([u - 0.4, v, y + 4.8], [u - 1.2, v, y + 7.5], 0.3, 4);
    return;
  }
  L.lathe(u, v, [[y - 0.15, 0.35], [y + 0.1, 0.8], [y + 0.5, 0.95], [y + 1.4, 0.8], [y + 2.5, 0.66], [y + 3.2, 0.62], [y + 3.7, 0.44], [y + 4.2, 0.56], [y + 4.7, 0.6], [y + 5, 0.42], [y + 5.2, 0.18], [y + 5.35, 0.17]], n);
  // folds of the robe, and the cloak blowing out behind
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * 6.283;
    L.rod([u + Math.cos(a) * 0.9, v + Math.sin(a) * 0.9, y + 0.35], [u + Math.cos(a + 0.3) * 0.5, v + Math.sin(a + 0.3) * 0.5, y + 3.5], 0.12, 5, 0.06);
  }
  L.loft([[u - 0.55, v - 0.35], [u + 0.55, v - 0.35], [u + 1.05, v - 1.35], [u - 0.75, v - 1.5]], y + 0.9, [[u - 0.4, v - 0.2], [u + 0.4, v - 0.2], [u + 0.4, v - 0.5], [u - 0.4, v - 0.5]], y + 4.7, { roof: 'same' });
  L.ball(u, v + 0.03, y + 5.66, 0.36, 10);
  L.ball(u, v - 0.32, y + 5.75, 0.2, 7);
  // left arm and crown (to the viewer's right from the front)
  L.rod([u - 0.5, v, y + 4.8], [u - 1.02, v + 0.12, y + 5.6], 0.19, 7, 0.15);
  L.rod([u - 1.02, v + 0.12, y + 5.6], [u - 1.12, v + 0.22, y + 6.6], 0.15, 7, 0.1);
  const cu = u - 1.14,
    cv = v + 0.24;
  L.lathe(cu, cv, [[y + 6.6, 0], [y + 6.65, 0.42], [y + 6.95, 0.46], [y + 6.95, 0.36], [y + 6.7, 0.32]], 12);
  for (let k = 0; k < 5; k++) L.lathe(cu + Math.cos(k * 1.2566) * 0.4, cv + Math.sin(k * 1.2566) * 0.4, [[y + 6.7, 0.13], [y + 7.3, 0.12], [y + 7.3, 0.17], [y + 7.5, 0.16], [y + 7.6, 0]], 6);
  // right arm, shield and laurel branch
  L.rod([u + 0.5, v, y + 4.8], [u + 0.98, v + 0.2, y + 3.95], 0.19, 7, 0.15);
  L.rod([u + 0.98, v + 0.2, y + 3.95], [u + 0.92, v + 0.72, y + 3.7], 0.15, 7, 0.1);
  L.slab([u + 1.5, v + 0.78], [u + 0.3, v + 0.78], 0.12, Array.from({ length: 12 }, (_, k) => [0.6 + Math.cos(k * 0.5236) * 0.52, y + 2.9 + Math.sin(k * 0.5236) * 0.78]));
  L.rod([u + 0.95, v + 0.7, y + 3.5], [u + 1.5, v + 0.95, y + 5.4], 0.05, 4);
  for (let k = 0; k < 6; k++) {
    const p = [u + 1.05 + k * 0.08, v + 0.76 + k * 0.03, y + 3.85 + k * 0.28];
    for (const e of [-1, 1]) L.rod(p, [p[0] + e * 0.24, p[1] + 0.06 * e, p[2] + 0.36], 0.09, 4, 0.02);
  }
}

// a place with its own axes: a along the front, b out of it. heading of a in map radians
function place(L, x, n, head) {
  const [u0, v0] = L.local([x, n]),
    r = head - YAW,
    c = Math.cos(r),
    s = Math.sin(r),
    f = (a, b) => [u0 + a * c - b * s, v0 + a * s + b * c];
  f.r = r;
  f.poly = (P) => P.map((q) => f(...q));
  f.rect = (a, b, la, lb) => L.rect(...f(a, b), la, lb, r);
  f.box = (a, b, la, lb, y0, y1, bottom) => L.box(...f(a, b), la, lb, y0, y1, r, bottom);
  return f;
}

// ---------- New York County Courthouse, 60 Centre Street ----------
const at60 = (L) => place(L, -126.3, 474.7, 1.2972);
const hex = (r) => Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3) * r, Math.sin((k * Math.PI) / 3) * r]);
function centre60(L) {
  const f = at60(L),
    H = f.poly(hex(48.5)),
    BAY = 4.4,
    FL = 1.5,
    front = (e) => {
      const m = e.at(e.l / 2),
        o = f(0, 42);
      return Math.hypot(m[0] - o[0], m[1] - o[1]) < 1;
    };
  // podium, three storeys behind pilasters, entablature, attic
  L.mat('stone', GREY);
  belt(L, H, -8, 2.6, 0.9);
  belt(L, H, 2.6, 3.3, 0.6);
  L.facade('deco', GREY);
  walls(L, H, 0, 16, BAY, { base: -7, top: 17 });
  walls(L, H, 19, 26.9, BAY, { base: -7, top: 28 });
  L.mat('stone', GREY, { flood: 0.1 });
  edges(H, BAY, (e) => {
    const fr = front(e);
    for (let i = 0; i <= e.n; i++) {
      const s = Math.min(e.l - 0.8, Math.max(0.8, (e.l * i) / e.n));
      pilaster(L, e.at(s), e.rot, 1.25, 0.4, fr ? FL : 3.3, 15.7);
      if (i && i < e.n) L.box(...e.at(s), 1, 0.5, 20.4, 26.8, e.rot);
    }
    const m = Math.round(e.l / 1.6);
    for (let i = 0; i < m; i++) if (!fr || Math.abs(i + 0.5 - m / 2) > m * 0.44) L.box(...e.at(((i + 0.5) * e.l) / m, 0.8), 0.55, 0.8, 17.75, 18.2, e.rot, true);
  });
  entab(L, H, 15.7, 19.3, 1.5);
  belt(L, H, 19.3, 20.3, 0.35);
  belt(L, H, 26.8, 28.1, 0.6);
  // six light courts between six wings, round core
  const polar = (r, a) => f(Math.cos(a) * r, Math.sin(a) * r),
    courts = Array.from({ length: 6 }, (_, k) => [[17.7, -22], [27.3, -25], [30.7, 0], [27.3, 25], [17.7, 22], [17.7, 11], [17.7, 0], [17.7, -11]].map(([r, d]) => polar(r, ((k * 60 + d) * Math.PI) / 180)));
  L.mat('roof', [112, 110, 106]);
  roof(L, H, courts, 27.2);
  for (const c of courts) {
    L.flat(c, 18, 'same');
  }
  L.facade('deco', [182, 176, 162]);
  for (const c of courts) court(L, c, 18, 27.2, 4);
  const [cu, cv] = f(0, 0);
  L.lathe(cu, cv, [[27.2, 17.7], [31.4, 17.7]], 36);
  L.mat('stone', GREY, { flood: 0.12 });
  L.lathe(cu, cv, [[31.2, 17.7], [31.2, 18.4], [32, 18.4], [32, 17.4]], 36);
  L.mat('metal', [126, 140, 130]);
  L.lathe(cu, cv, [[31.9, 17.8], [35.2, 9.4]], 36);
  L.mat('stone', GREY, { flood: 0.12 });
  L.lathe(cu, cv, [[35, 9.4], [36.6, 9.4], [36.6, 9.8], [37.1, 9.8], [37.1, 8.9]], 32);
  L.mat('slate', [120, 130, 132]);
  L.dome(cu, cv, 9, 37.1, 3.2, 32, 5);

  // portico: ten columns, deep porch, pediment
  L.mat('stone', GREY, { flood: 0.3 });
  f.box(0, 49.4, 41.1, 14.8, -7, FL);
  for (let i = 0; i < 10; i++) corinth(L, f(-19.3 + (38.6 * i) / 9, 55.2), 0.79, FL, 15.7, 14, f.r);
  for (const s of [-1, 1]) {
    f.box(s * 19.3, 45, 1.7, 6, FL, 15.7);
    f.box(s * 19.3, 48.1, 1.9, 0.7, 14.6, 15.7, true);
    corinth(L, f(s * 19.3, 51.2), 0.79, FL, 15.7, 12, f.r);
  }
  const P = f.rect(0, 49.6, 41.4, 14);
  L.flat(P, 15.72, 'same', true);
  entab(L, P, 15.7, 19.3, 1.2, 1);
  L.flat(P, 19.28, 'same');
  for (let i = 0; i < 26; i++) f.box(-20.4 + (40.8 * i) / 25, 57.1, 0.6, 0.8, 17.75, 18.2, true);
  const y0 = 19.3,
    y1 = 26.1;
  L.gable(...f(0, 49.3), 14.6, 42.4, y0, y1, f.r + Math.PI / 2, 0);
  L.slab(f(21.7, 57.9), f(-21.7, 57.9), 2, [[0, y0], [0.6, y0], [21.7, y1 - 0.2], [42.8, y0], [43.4, y0], [43.4, y0 + 0.75], [21.7, y1 + 1], [0, y0 + 0.75]]);
  L.slab(f(21.3, 57.4), f(-21.3, 57.4), 0.9, [[1.6, y0], [21.3, y1 - 0.75], [41, y0], [42, y0], [21.3, y1 + 0.3], [0.6, y0]]);
  // Justice and her attendants in the pediment, three figures on the roof
  L.mat('stone', [188, 187, 182], { flood: 0.42 });
  const face = f.r + Math.PI / 2;
  for (const [a, h, arm] of [[0, 5.3, 1], [2.5, 4.5, 0], [4.9, 3.9, -1], [7.3, 3.4, 0], [9.6, 2.8, 1], [11.8, 2.2, 0], [13.8, 1.7, 0]])
    for (const s of a ? [-1, 1] : [1]) figure(L, ...f(a * s, 57), y0, h, face, arm * s, 7);
  f.box(0, 57, 2, 1, y0, y0 + 0.5);
  for (const s of [-1, 1]) {
    // reclining figures in the corners
    const g = (a, y) => [...f(s * a, 57), y];
    L.rod(g(15.2, y0 + 0.45), g(17.8, y0 + 0.3), 0.42, 6, 0.22);
    L.rod(g(15.2, y0 + 0.5), g(14.9, y0 + 1.15), 0.4, 6, 0.3);
    L.ball(...f(s * 14.9, 57), y0 + 1.45, 0.24, 6);
  }
  f.box(0, 56.6, 2.4, 2, y1 + 0.4, y1 + 1.4);
  figure(L, ...f(0, 56.6), y1 + 1.4, 3.4, face, 1, 8);
  for (const s of [-1, 1]) {
    f.box(s * 20.7, 56.4, 2, 2, y0 + 0.6, y0 + 1.7);
    figure(L, ...f(s * 20.7, 56.4), y0 + 1.7, 3, face, s, 8);
  }
  L.mat('stone', [84, 82, 78]);
  const T = 'THE TRUE ADMINISTRATION OF JUSTICE IS THE FIRMEST PILLAR OF GOOD GOVERNMENT',
    w = L.textWidth(T, 0.54);
  L.text(T, [...f(w / 2, 57), 16.65], f.r + Math.PI, 0.54, 0.035);
  // doors and lamps in the porch
  for (const a of [-8.6, 0, 8.6]) door(L, f(a + 1.5, 42.5), f(a - 1.5, 42.5), FL, FL + 4, FL + 5.6);
  L.mat('stone', GREY, { flood: 0.3 });
  for (const a of [-8.6, 0, 8.6]) {
    for (const s of [-1, 1]) f.box(a + s * 1.75, 42.4, 0.5, 0.7, FL, FL + 5.9);
    f.box(a, 42.4, 4.6, 1, FL + 5.6, FL + 6.4, true);
  }
  for (const a of [-12.8, -4.3, 4.3, 12.8]) lantern(L, ...f(a, 49.5), 10.6, 1.1, 15.7);
  for (const a of [-13, 0, 13]) L.light(...f(a, 58), 15, [0.85, 0.68, 0.44]);
  // the broad flight up from Centre Street
  L.mat('stone', [180, 179, 174]);
  L.stairs(f(0, 68.9), f(0, 56.7), 35.4, -5.2, FL, 38);
  for (const s of [-1, 1]) {
    f.box(s * 19.1, 59.2, 2.9, 5.2, -7, FL);
    f.box(s * 19.1, 64.4, 2.9, 5.4, -7, -1.8);
    f.box(s * 19.1, 59.2, 3.2, 5.5, FL, FL + 0.35, true);
    f.box(s * 19.1, 64.4, 3.2, 5.7, -1.8, -1.45, true);
    L.mat('metal', [58, 66, 58]);
    L.rod([...f(s * 19.1, 64.6), -1.5], [...f(s * 19.1, 64.6), 1.6], 0.16, 7, 0.1);
    lantern(L, ...f(s * 19.1, 64.6), 1.7, 0.9);
    L.mat('stone', [180, 179, 174]);
  }
}

// ---------- Thurgood Marshall United States Courthouse, 40 Centre Street ----------
const at40 = (L) => place(L, -212.1, 410.4, 0.6278);
function centre40(L) {
  const f = at40(L),
    P = BASE40.map((q) => L.local(q)),
    FL = 0.4,
    // the porch is cut into the front, between two solid ends
    k = BASE40.findIndex((q) => q[0] === -204.6 && q[1] === 450.3),
    cutIn = f.poly([[20.7, 28], [20.7, 22.6], [-20.3, 22.6], [-20.3, 28]]),
    body = [...P.slice(0, k + 1), ...cutIn, ...P.slice(k + 1)],
    holes = COURTS40.map((c) => ccw(c.map((q) => L.local(q)))),
    BAY = 4;
  L.facade('deco', TAN);
  walls(L, body, -7.4, 15.8, BAY, { base: -7.4, top: 17 });
  L.mat('stone', TAN, { flood: 0.1 });
  edges(body, BAY, (e) => {
    const m = e.at(e.l / 2),
      o = f(0, 28),
      porch = Math.hypot(m[0] - o[0], m[1] - o[1]) < 21 && Math.hypot(m[0] - o[0], m[1] - o[1]) > 1;
    if (e.l > 6 || porch) for (let i = 0; i <= e.n; i++) pilaster(L, e.at(Math.min(e.l - 0.65, Math.max(0.65, (e.l * i) / Math.max(1, e.n)))), e.rot, 1.15, 0.32, FL, 15.6);
    L.quad([...e.at(0, 0.5), -7.4], [...e.at(e.l, 0.5), -7.4], [...e.at(e.l, 0.5), FL], [...e.at(0, 0.5), FL]);
    L.quad([...e.at(0, 0.5), FL], [...e.at(e.l, 0.5), FL], [...e.at(e.l, -0.1), FL], [...e.at(0, -0.1), FL]);
  });
  entab(L, P, 15.6, 19.2, 1.2);
  belt(L, P, 19.2, 20.2, -0.2, 0.3);
  L.mat('roof', [116, 112, 104]);
  roof(L, P, holes, 19.1);
  for (const c of holes) L.flat(c, 6, 'same');
  L.facade('deco', TAN);
  for (const c of holes) court(L, c, 6, 19.1, 3);
  // attic storey over the front
  const at = f.rect(0.3, 17, 54, 19);
  walls(L, at, 19, 24.4, BAY, { top: 26 });
  L.mat('stone', TAN, { flood: 0.14 });
  belt(L, at, 23.6, 24.9, 0.45);
  L.mat('roof', [116, 112, 104]);
  L.flat(at, 24.3, 'same');

  // porch
  L.mat('stone', TAN, { flood: 0.34 });
  f.box(0.2, 25.5, 41, 5.8, -7.4, FL);
  L.flat(f.rect(0.2, 25.2, 41.2, 5.6), 15.62, 'same', true);
  for (let i = 0; i < 10; i++) corinth(L, f(0.2 + (i - 4.5) * 3.75, 26.9), 0.76, FL, 15.6, 14, f.r);
  for (const s of [-1, 1])
    for (const a of [22.9, 26.9]) {
      // roundels on the end pavilions
      const c = 29.4 - s * a,
        ring = (q, n) => Array.from({ length: n }, (_, j) => [c + Math.cos((j / n) * 6.2832) * q, 17.1 + Math.sin((j / n) * 6.2832) * q]);
      L.slab(f(29.4, 28.7), f(-29.4, 28.7), 0.3, ring(0.95, 16));
      L.slab(f(29.4, 28.85), f(-29.4, 28.85), 0.15, ring(0.6, 8));
    }
  L.mat('stone', [92, 86, 74]);
  const T = 'UNITED STATES COURT HOUSE',
    w = L.textWidth(T, 1.15);
  L.text(T, [...f(0.2 + w / 2, 28.45), 16.05], f.r + Math.PI, 1.15, 0.07);
  for (const a of [-7.3, 0.2, 7.7]) door(L, f(a + 1.3, 23), f(a - 1.3, 23), FL, FL + 3.6, FL + 5);
  for (const a of [-14.8, -3.55, 3.95, 15.2]) lantern(L, ...f(a, 24.7), 9.6, 0.8, 15.6);
  for (const a of [-14, 0, 14]) L.light(...f(a, 29), 13, [0.85, 0.68, 0.44]);
  L.mat('stone', TAN);
  L.stairs(f(0.2, 36.4), f(0.2, 28.1), 40, -5.2, FL, 32);
  for (const s of [-1, 1]) {
    f.box(0.2 + s * 21.2, 30.4, 2.4, 4.8, -7, FL + 0.2);
    f.box(0.2 + s * 21.2, 34.6, 2.4, 3.8, -7, -1.9);
  }

  // shaft: narrow windows in deep vertical strips between solid corners
  shaft(L, f, 15.8, 19, 105, 10, 0.05);
  L.mat('stone', TAN, { flood: 0.3 });
  const sq = (h) => f.rect(0, 0, h * 2, h * 2);
  entab(L, sq(15.8), 103.6, 106, 1, 1.8);
  shaft(L, f, 14.5, 105.6, 120.4, 9, 0.3);
  L.mat('stone', TAN, { flood: 0.45 });
  entab(L, sq(14.5), 119.4, 121.8, 1, 2);
  // the temple at the top: columns four storeys high on every side
  L.facade('deco', TAN, { flood: 0.24 });
  walls(L, sq(11.8), 121.4, 137, 2.9, { per: 1, top: 139 });
  L.mat('stone', PALE, { flood: 0.42 });
  belt(L, sq(12.8), 121.8, 123.4, 0.6, 1.3);
  edges(sq(12.8), 2.9, (e) => {
    for (let i = 2; i < e.n - 1; i++) slim(L, e.at((e.l * i) / e.n, -0.05), 0.5, 123.4, 136.4, 10, e.rot);
  });
  for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(s * 11.4, t * 11.4, 4.2, 4.2, 121.8, 136.4);
  entab(L, sq(13.3), 136.4, 140.2, 1.2, 2);
  L.flat(sq(13), 140.1, 'same');
  belt(L, sq(12.6), 140.2, 142, 0, 1);
  for (const s of [-1, 1]) for (const t of [-1, 1]) L.lathe(...f(s * 13, t * 13), [[140.2, 0.9], [140.8, 0.9], [140.9, 0.35], [141.4, 0.35], [142.4, 0.95], [143.2, 0.85], [143.5, 0.4], [144.6, 0]], 10);
  // pyramid in gold leaf, laid in courses
  L.mat('metal', GOLD, { flood: 0.4 });
  const N = 18,
    y = (i) => 142 + (24.6 * i) / N,
    h = (i) => 12.2 - (9.9 * i) / N;
  for (let i = 0; i < N; i++) {
    L.loft(sq(h(i)), y(i) + 0.14, sq(h(i + 1) + 0.06), y(i + 1));
    belt(L, sq(h(i)), y(i), y(i) + 0.14, 0.05, 0.2);
  }
  for (let q = 0; q < 4; q++) {
    const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]][q];
    L.rod([...f(c[0] * 12.2, c[1] * 12.2), 142], [...f(c[0] * 2.3, c[1] * 2.3), 166.6], 0.28, 6);
  }
  lanternGold(L, f, 14);
}
// one square stage of the tower: solid corners, `n` windows a side, piers between them
function shaft(L, f, h, y0, y1, n, flood) {
  const P = f.rect(0, 0, h * 2, h * 2),
    w = n * 2.36,
    c = h - w / 2;
  edges(P, 99, (e) => {
    L.facade('deco', TAN, { flood });
    L.B.base = 0;
    L.B.top = y1 + 1.4;
    L.quad([...e.at(c, -0.3), y0], [...e.at(c + w, -0.3), y0], [...e.at(c + w, -0.3), y1], [...e.at(c, -0.3), y1], n * 2.35);
    L.mat('stone', TAN, { flood });
    for (const [a, b] of [[0, c], [c + w, e.l]]) L.quad([...e.at(a), y0], [...e.at(b), y0], [...e.at(b), y1], [...e.at(a), y1]);
    for (let i = 0; i <= n; i++) {
      const s = c + (w * i) / n,
        g = 0.36;
      if (i && i < n) L.quad([...e.at(s - g, 0.06), y0], [...e.at(s + g, 0.06), y0], [...e.at(s + g, 0.06), y1], [...e.at(s - g, 0.06), y1]);
      if (i) L.quad([...e.at(s - (i < n ? g : 0), -0.3), y0], [...e.at(s - (i < n ? g : 0), 0.06), y0], [...e.at(s - (i < n ? g : 0), 0.06), y1], [...e.at(s - (i < n ? g : 0), -0.3), y1]);
      if (i < n) L.quad([...e.at(s + (i ? g : 0), 0.06), y0], [...e.at(s + (i ? g : 0), -0.3), y0], [...e.at(s + (i ? g : 0), -0.3), y1], [...e.at(s + (i ? g : 0), 0.06), y1]);
    }
  });
}
function lanternGold(L, f, n) {
  const [u, v] = f(0, 0);
  L.mat('metal', GOLD, { flood: 0.5 });
  L.lathe(u, v, [[166.3, 2.7], [167.3, 2.7], [167.4, 2.3], [167.8, 2.3], [167.8, 0.8]], n);
  L.lathe(u, v, [[171.4, 0.8], [171.4, 2.2], [172, 2.4], [172.3, 2.4], [172.4, 1.9], [173.4, 1.5], [174.2, 0.7], [174.4, 0.3], [176.3, 0]], n);
  for (let k = 0; k < 8; k++) L.rod([u + Math.cos(k * 0.7854) * 1.9, v + Math.sin(k * 0.7854) * 1.9, 167.8], [u + Math.cos(k * 0.7854) * 1.9, v + Math.sin(k * 0.7854) * 1.9, 171.4], 0.22, 6);
  L.mat('glow', [255, 200, 110]);
  L.lathe(u, v, [[167.8, 0.7], [171.4, 0.7]], 6);
}

// ---------- the skyline version ----------
function far(L) {
  // Municipal Building
  L.facade('deco', LIME);
  L.prism(MUNI, -2, 78, { top: 80, base: 0 });
  L.facade('deco', LIME, { flood: 0.2 });
  L.prism(MUNI, 78, 105.4, { top: 107, base: 0 });
  L.mat('stone', PALE, { flood: 0.22 });
  belt(L, MUNI, 18.8, 22.6, 0.8);
  belt(L, MUNI, 96, 99.4, 1.6);
  L.box(0, 27.6, 64, 3, 18.8, 25);
  for (const s of [-1, 1]) {
    L.box(s * 9, 27.6, 8, 2.8, -2, 18.8);
    L.box(s * 45.8, 16, 20.2, 19.9, 105.4, 112);
    L.mat('slate', [120, 124, 120]);
    L.gable(s * 45.8, 16, 20.6, 20.3, 112, 115, 0, 1);
    L.mat('stone', PALE, { flood: 0.22 });
  }
  L.facade('deco', LIME, { flood: 0.28 });
  L.prism(L.rect(0, 0, 27.4, 25.6), 105.4, 122.2, { top: 124, base: 0 });
  L.mat('stone', PALE, { flood: 0.38 });
  belt(L, L.rect(0, 0, 27.4, 25.6), 119.6, 122.2, 1);
  for (const s of [-1, 1]) for (const t of [-1, 1]) L.lathe(s * 10.2, t * 9.3, [[122.2, 2.7], [125, 2.2], [131.4, 2.2], [131.5, 2.8], [133.1, 2.7], [135, 2], [138.4, 0.6], [142.6, 0]], 6);
  L.lathe(0, 0, [[122.2, 9.3], [126, 9]], 12);
  L.lathe(0, 0, [[137.8, 8.4], [141.3, 9.5], [141.4, 8.2], [145, 8.1], [147.3, 6.6]], 12);
  L.lathe(0, 0, [[154.4, 6], [156.9, 6.8], [157, 5.7], [158.7, 4.6], [161.9, 4.6], [165.2, 2.6], [168, 1.4]], 12);
  L.facade('deco', PALE, { flood: 0.34 });
  L.B.top = 142;
  L.lathe(0, 0, [[126, 7.7], [137.8, 7.7]], 12);
  L.B.top = 159;
  L.lathe(0, 0, [[147.3, 5.5], [154.4, 5.5]], 12);
  fame(L, 0, 0, 168, false);

  // 40 Centre Street
  const f = at40(L),
    sq = (h) => f.rect(0, 0, h * 2, h * 2);
  L.facade('deco', TAN);
  L.prism(BASE40.map((q) => L.local(q)), -7, 19.2, { base: 0 });
  L.prism(sq(15.8), 19, 105, { top: 107, base: 0 });
  L.facade('deco', TAN, { flood: 0.32 });
  L.prism(sq(14.5), 105, 120.4, { top: 122, base: 0 });
  L.facade('deco', PALE, { flood: 0.38 });
  L.prism(sq(13), 120.4, 137, { top: 139, base: 0 });
  L.mat('stone', PALE, { flood: 0.4 });
  belt(L, sq(15.8), 103.6, 106, 0.9);
  belt(L, sq(14.5), 119.4, 121.8, 0.9);
  belt(L, sq(13.2), 136.4, 140.2, 1.1);
  L.flat(sq(13.3), 140.2, 'same');
  L.mat('metal', GOLD, { flood: 0.4 });
  L.loft(sq(12.4), 140.2, sq(2.3), 166.6);
  L.lathe(...f(0, 0), [[166.3, 2.6], [167.8, 2], [171.4, 2], [172.3, 2.4], [174.2, 0.7], [176.3, 0]], 6);

  // 60 Centre Street
  const g = at60(L);
  L.facade('deco', GREY);
  L.prism(g.poly(hex(48.5)), -7, 27.6, { base: -7 });
  L.mat('stone', GREY, { flood: 0.2 });
  belt(L, g.poly(hex(48.5)), 15.7, 19.3, 1.2);
  g.box(0, 49.6, 41.4, 14.4, 15.7, 19.3, true);
  L.gable(...g(0, 50), 15.5, 43, 19.3, 27, g.r + Math.PI / 2, 0);
  L.lathe(...g(0, 0), [[27.4, 18], [32, 18], [35.2, 9.4], [37.1, 9.4], [40.3, 0]], 12);
}
