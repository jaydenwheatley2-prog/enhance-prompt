// United Nations Headquarters, 1949-61. Origin: the centre of the Secretariat slab. u runs north along First Avenue,
// v runs west towards it, y = 0 is the forecourt (12.9 m above the sea). Outlines follow the map's own footprints.
const AT = [2694.3, 4323.4],
  YAW = 1.06;
// local to map, for the outlines to clear
const M = (u, v) => [AT[0] + u * Math.cos(YAW) - v * Math.sin(YAW), AT[1] + u * Math.sin(YAW) + v * Math.cos(YAW)];
const area = (u0, u1, v0, v1) => [M(u0, v0), M(u1, v0), M(u1, v1), M(u0, v1)];
const MARBLE = [236, 233, 225],
  LIMESTONE = [226, 222, 210],
  ALUMINIUM = [196, 204, 204],
  GLASS = [116, 182, 179],
  FLOOR = 3.95; // storey height: 39 storeys in 154 m, the same as the shader's glass wall
// booths and screening pavilions along the avenue: [u, v, length, width, height]
const BOOTHS = [
  [3.7, 99, 4.6, 4, 3],
  [16.9, 99, 4.6, 4, 3],
  [154.9, 99.3, 4.6, 4, 3],
  [-33.2, 101.5, 7, 2.5, 3],
  [-32.4, 95.1, 14, 6.4, 5],
  [195.9, 93.1, 8.8, 3.8, 3],
  [211.9, 83.5, 40, 9.6, 3.8],
];

landmark({
  name: 'United Nations Headquarters',
  at: AT,
  yaw: YAW,
  ground: 12.9,
  top: 155,
  look: 48,
  range: 1500,
  clear: [
    area(-48, 49, -12, 12), // Secretariat
    area(1, 24, 10, 23), // its entrance canopy
    area(65, 188, 0, 71), // General Assembly, its dome and the link to the river building
    area(80, 98, 59, 86), // delegates' entrance canopy
    area(-6, 120, -64, -7), // Conference Building
    area(-68, -39, 30, 100), // library
    area(-68, -34, -59, 33), // south annex
    ...BOOTHS.map(([u, v, a, b]) => area(u - a / 2 - 1, u + a / 2 + 1, v - b / 2 - 1, v + b / 2 + 1)),
  ],
  build(L) {
    secretariat(L);
    assembly(L);
    conference(L);
    library(L);
    annex(L);
    forecourt(L);
    flags(L);
  },
  far(L) {
    secretariat(L, true);
    assembly(L, true);
    conference(L, true);
    library(L, true);
    annex(L, true);
  },
});

// ---------- Secretariat: glass on the two broad faces, blank marble on the ends ----------
function secretariat(L, far) {
  const H = 39 * FLOOR,
    R = 0.0068, // the slab stands a hair off the avenue's line
    q = (u, v) => [u - v * R, v + u * R],
    slab = L.rect(0, 0, 86.6, 21.4, R),
    bands = [6, 16, 28, 39].map((f) => [(f - 1) * FLOOR, f * FLOOR]); // floors full of machinery
  L.mat('stone', MARBLE, { flood: 0.12, tint: 'cool' });
  for (const s of [-1, 1]) L.box(...q(s * 43.7, 0), 0.8, 22.4, far ? 0 : -1.5, H + 0.7, R);
  L.foot(L.rect(0, 0, 88, 22, R));
  let y = far ? 0 : 5.2;
  for (const [a, b] of bands) {
    L.facade('glass', GLASS, { seed: 40 }).prism(slab, y, a, { roof: false, base: 0, top: H });
    L.mat('metal', [74, 92, 92]).prism(L.rect(0, 0, 86.6, 21.8, R), a, b, { roof: false, bottom: !far });
    y = b;
  }
  L.mat('concrete', [150, 150, 146]).flat(L.rect(0, 0, 86.6, 21.6, R), H - 1.2, 'same');
  if (far) return;
  for (const s of [-1, 1]) {
    // aluminium: a fin on every column line, a finer one at each window, a rail over and under the machinery floors
    const fin = (u, w, d, y0, y1) => L.box(...q(u, s * (10.7 + d / 2)), w, d, y0, y1, R);
    L.mat('metal', ALUMINIUM);
    for (let i = 0; i <= 56; i++) {
      const main = i % 5.6 < 0.99;
      fin(-43.3 + (i * 86.6) / 56, main ? 0.13 : 0.06, main ? 0.3 : 0.16, 5.2, H);
    }
    for (const [a, b] of bands) {
      for (const k of [0, 0.25, 0.5, 0.75, 1]) {
        const w = k % 1 ? 0.1 : 0.22,
          at = Math.min(H - w, a + (b - a) * k);
        L.box(...q(0, s * 10.95), 86.6, 0.3, at, at + w, R);
      }
    }
    L.box(...q(0, s * 10.9), 86.6, 0.5, H - 0.1, H + 0.5, R);
    // open ground floor: columns in front of a lobby set back behind them
    L.box(...q(0, s * 10), 86.6, 2, 4.8, 5.2, R, true);
    L.mat('stone', MARBLE);
    for (let i = 1; i < 10; i++) L.box(...q(-43.3 + i * 8.66, s * 10.3), 0.7, 0.7, -0.6, 4.8, R);
  }
  L.facade('glass', [150, 180, 176], { seed: 41 }).prism(L.rect(0, 0, 86.6, 18, R), -0.6, 4.8, { roof: false });
  L.mat('concrete', [128, 130, 128]);
  L.box(...q(-20, 0), 16, 9, H - 1.2, H + 0.4, R).box(...q(14, 0), 22, 10, H - 1.2, H + 0.5, R);
  L.mat('metal', [150, 156, 156]).cyl(34, 0, 3, H - 1.2, H + 0.4, 12);
  // entrance canopy on the fountain side
  L.mat('metal', ALUMINIUM).box(12.4, 16.6, 20.8, 11, 3.7, 4.2, 0, true);
  for (const u of [4, 9.6, 15.2, 20.8]) L.rod([u, 21, -0.4], [u, 21, 3.7], 0.13, 8);
  L.mat('glow', [150, 128, 92]).box(12.4, 17, 19, 0.25, 3.62, 3.66, 0, true);
  L.light(12.4, 18, 16, [0.7, 0.6, 0.42]);
}

// ---------- General Assembly: two concave walls, a sagging roof between them, a shallow dome ----------
const GA = {
  s: 67.4,
  n: 184.4,
  c: 35,
  half: (u) => 24.4 + (u > 89.4 ? 0.001136 : 0.003) * (u - 89.4) ** 2,
  rim: (u) => 20.5 + (u > 112 ? 7 * ((u - 112) / 72.4) ** 2 : 3 * ((112 - u) / 44.6) ** 2),
  // the roof rises to the middle across the hall, and to both ends along it
  roof(u, s) {
    const crown = 1.7 - 3 * Math.max(0, (u - 127) / 57) ** 1.5;
    return this.rim(u) - 1 + crown * (1 - s * s);
  },
};
function assembly(L, far) {
  const n = far ? 8 : 26,
    T = 0.9,
    us = Array.from({ length: n + 1 }, (_, i) => GA.s + ((GA.n - GA.s) * i) / n);
  for (const s of [-1, 1]) {
    const v = (u, t = 0) => GA.c + s * (GA.half(u) - t),
      face = (a, b, t, y0, top) => L.quad([a, v(a, t), y0], [b, v(b, t), y0], [b, v(b, t), top(b)], [a, v(a, t), top(a)]);
    for (let i = 0; i < n; i++) {
      const [a, b] = s < 0 ? [us[i], us[i + 1]] : [us[i + 1], us[i]];
      L.mat('concrete', LIMESTONE, { flood: 0.2, tint: 'warm', base: 0, top: 27 });
      face(a, b, 0, far ? 0 : 1.1, GA.rim);
      if (far) continue;
      face(b, a, T, 0, GA.rim);
      L.mat('stone', MARBLE).quad([a, v(a), GA.rim(a)], [b, v(b), GA.rim(b)], [b, v(b, T), GA.rim(b)], [a, v(a, T), GA.rim(a)]);
      L.mat('stone', [112, 114, 112]);
      face(a, b, -0.06, -1.2, () => 1.1);
      L.mat('concrete', [178, 174, 162]);
      for (const u of [a, (a + b) / 2]) L.box(u, v(u, -0.02), 0.09, 0.1, 1.1, GA.rim(u) - 0.1);
    }
    if (far) continue;
    // thin ends of the walls
    L.mat('stone', MARBLE, { flood: 0.22, tint: 'warm' });
    for (const u of [GA.s, GA.n]) L.box(u, v(u, T / 2), 0.3, T + 0.1, -1.2, GA.rim(u) + 0.05);
  }
  const m = far ? 2 : 10;
  L.mat('concrete', [186, 188, 182]);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const p = (u, k) => [u, GA.c + (GA.half(u) - T) * ((2 * k) / m - 1), GA.roof(u, (2 * k) / m - 1)];
      L.quad(p(us[i], j), p(us[i + 1], j), p(us[i + 1], j + 1), p(us[i], j + 1));
    }
  // the dome
  const D = [127.4, 34.4];
  L.mat('metal', [172, 184, 180], { flood: 0.15, tint: 'cool' });
  L.lathe(...D, [[19, 17.3], [23.4, 17.3]], far ? 12 : 36);
  L.lathe(...D, [[23.4, 17.9], [24, 17.9], [26.8, 15], [29.3, 10.4], [30.8, 5.4], [31.3, 0]], far ? 12 : 36);
  if (!far) {
    L.lathe(...D, [[23.2, 17.2], [23.4, 17.9]], 36);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * 6.28319,
        g = (y, r) => [D[0] + Math.cos(a) * r, D[1] + Math.sin(a) * r, y];
      L.beam(g(24, 17.9), g(26.8, 15), 0.09).beam(g(26.8, 15), g(29.3, 10.4), 0.09).beam(g(29.3, 10.4), g(30.8, 5.4), 0.09);
    }
    L.cyl(...D, 1.6, 30.9, 32, 12);
  }
  // north front: tall ribs with translucent glass between them, framed by the ends of the long walls
  const U = 181.6,
    w = GA.half(U) - T,
    bays = far ? 6 : 18,
    vAt = (i) => GA.c - w + (2 * w * i) / bays,
    soffit = (i) => GA.roof(GA.n, (2 * i) / bays - 1) - 1.5;
  for (let i = 0; i < bays; i++) {
    const a = vAt(i),
      b = vAt(i + 1),
      k = 0.92 + 0.16 * ((i * 7) % 5) * 0.25;
    L.mat('glow', [78 * k, 84 * k, 74 * k]).quad([U, a, 0], [U, b, 0], [U, b, soffit(i + 1)], [U, a, soffit(i)]);
    L.mat('stone', MARBLE, { flood: 0.3, tint: 'warm' });
    const e = GA.n - 0.1;
    L.quad([e, a, soffit(i)], [e, b, soffit(i + 1)], [e, b, soffit(i + 1) + 1.9], [e, a, soffit(i) + 1.9]);
    if (far) continue;
    L.quad([U, a, soffit(i)], [U, b, soffit(i + 1)], [e, b, soffit(i + 1)], [e, a, soffit(i)]);
    L.quad([e, a, soffit(i) + 1.9], [e, b, soffit(i + 1) + 1.9], [e - 1, b, soffit(i + 1) + 1.9], [e - 1, a, soffit(i) + 1.9]);
    if (i) L.box(U + 0.95, a, 1.9, 0.46, -0.6, Math.min(soffit(i), soffit(i + 0.4), soffit(i - 0.4)) + 0.1);
    L.mat('metal', [120, 128, 122]);
    for (const y of [4.1, 7.8, 11.5, 15.2, 18.9, 22.6]) if (y < soffit(i + 0.5) - 1) L.box(U + 0.08, (a + b) / 2, 0.16, b - a, y, y + 0.14);
    L.box(U + 0.08, (a + b) / 2, 0.14, 0.1, 4.1, soffit(i + 0.5));
    // seven bronze-coloured doors in the middle
    if (i > 5 && i < 13 - 1) L.mat('metal', [142, 120, 82]).box(U + 0.16, (a + b) / 2, 0.3, b - a - 0.7, 0, 3.7);
  }
  if (far) return void L.mat('stone', [150, 160, 156]).box(GA.s + 0.5, GA.c, 1, 2 * GA.half(GA.s) - 1, 0, 21.5);
  L.mat('concrete', [168, 168, 162]).box(GA.n + 3, GA.c, 12, 2 * w + 4, -1.4, 0.02);
  for (const v of [15, 28, 42, 55]) L.light(GA.n + 7, v, 13, [0.55, 0.56, 0.44]);
  // south front: glass behind white fins
  const S = GA.s + 1.4,
    hs = GA.half(S) - T;
  L.facade('glass', [150, 186, 182], { seed: 42 }).prism(L.rect(S + 1, GA.c, 2, 2 * hs), 0, 21.6, { roof: false });
  L.mat('stone', MARBLE).box(S - 0.4, GA.c, 1.6, 2 * hs, 20.6, 21.6, 0, true);
  for (let i = 0; i < 12; i++) {
    const g = (k, y) => [GA.s + 0.05, GA.c + hs - (hs * k) / 6, y ?? GA.roof(GA.s, 1 - k / 6) + 0.25];
    L.quad(g(i, 20.6), g(i + 1, 20.6), g(i + 1), g(i));
  }
  for (let i = 1; i < 12; i++) L.box(S - 0.3, GA.c - hs + (2 * hs * i) / 12, 0.8, 0.35, -0.6, 20.6);
  // delegates' entrance on the avenue side: a glazed strip under a long flat canopy
  L.facade('glass', [150, 180, 176], { seed: 43 }).prism(L.rect(89, 59.3, 24, 1.4), 0, 3.6);
  L.mat('metal', ALUMINIUM).box(89, 72.4, 15.3, 25.6, 3.8, 4.3, 0, true);
  for (const u of [82.4, 95.6]) for (const v of [62, 69, 76, 83.6]) L.rod([u, v, L.ground(u, v) - 0.2], [u, v, 3.8], 0.12, 8);
  L.mat('glow', [150, 128, 92]);
  for (const v of [64, 70, 76, 82]) L.box(89, v, 12, 0.22, 3.72, 3.77, 0, true);
  L.light(89, 74, 16, [0.7, 0.6, 0.42]);
  // glazed link to the river building
  L.facade('glass', GLASS, { seed: 44 }).prism([[77.8, -8], [104, -8], [104, 10.6], [77.8, 10.6]], -1.2, 13, { roof: [150, 150, 146], base: 0 });
  L.mat('stone', MARBLE).prism([[77.5, -8], [104.3, -8], [104.3, 10.9], [77.5, 10.9]], 12.6, 13.4, { roof: false, bottom: true });
}

// ---------- Conference Building: long glass floors over the river, the FDR Drive open beneath them ----------
const ROOF = 17.2,
  DECK = -5.4; // underside of the floors above the road
function conference(L, far) {
  const body = [[115.3, -61.2], [115.2, -53.6], [118.5, -53.6], [118.2, -18], [114.7, -17.9], [114.7, -10.9], [-5.3, -10.9], [-4, -56.1]],
    e = (t, d = 0) => [-4 + 119.3 * t + d * 0.0427, -57.6 - 5.1 * t - d], // along the river front, d metres out from it
    rot = Math.atan2(-5.1, 119.3);
  L.mat('stone', LIMESTONE, { flood: 0.1 }).prism(body, far ? -11 : DECK, ROOF, { roof: false, bottom: !far });
  L.mat('concrete', [158, 158, 152]).flat(body, ROOF - (far ? 0 : 0.7), 'same');
  L.facade('glass', GLASS, { seed: 45 });
  L.quad([...e(0.01), DECK], [...e(0.99), DECK], [...e(0.99), ROOF], [...e(0.01), ROOF]);
  L.mat('stone', MARBLE, { flood: 0.1 });
  for (const t of [0.005, 0.995]) L.box(...e(t, -0.6), 1.2, 1.9, DECK, ROOF, rot, true);
  L.facade('glass', [96, 128, 126], { seed: 46 }).prism(L.rect(55, -31, 106, 34), ROOF - 0.7, 20.6, { roof: [152, 152, 146] });
  if (far) return;
  L.mat('stone', MARBLE).prism(L.rect(55, -31, 107.6, 35.6), 20.3, 20.9, { roof: false, bottom: true });
  L.mat('concrete', [152, 152, 146]).flat(L.rect(55, -31, 107.4, 35.4), 20.85, 'same');
  L.mat('concrete', [136, 138, 136]).box(30, -28, 14, 9, 20.9, 23.4).box(78, -30, 20, 8, 20.9, 23);
  L.mat('stone', MARBLE);
  for (let f = -1; f < 5; f++) {
    const c = e(0.5, 0.45),
      y = f * FLOOR;
    L.box(...c, 119.4, 0.95, y - 0.3, y + 0.3, rot, true);
  }
  L.box(...e(0.5, -0.1), 119.6, 1.8, ROOF - 1.1, ROOF + 0.1, rot, true);
  L.mat('concrete', [120, 118, 112]).box(...e(0.5, -0.8), 119, 1.6, DECK - 0.1, DECK + 0.05, rot, true);
  L.mat('metal', ALUMINIUM);
  for (let i = 0; i <= 56; i++) L.box(...e(0.012 + (i * 0.976) / 56, 0.2), i % 4 ? 0.08 : 0.24, i % 4 ? 0.2 : 0.6, DECK, ROOF - 1, rot);
  // north end: a window to the garden
  L.facade('glass', GLASS, { seed: 47 }).quad([118.5, -50, 0.4], [118.3, -22, 0.4], [118.3, -22, 11.6], [118.5, -50, 11.6]);
  L.mat('stone', MARBLE);
  for (let i = 0; i < 9; i++) L.box(118.7, -50 + i * 3.5, 0.6, 0.3, 0.2, 11.8);
  gallery(L, (t) => e(t, -0.9), rot, 119, 14, -50, [-5, 115]);
  // planted deck that carries the garden across the road to the annex
  L.mat('concrete', [150, 148, 140]).prism([[-35.2, -57.4], [-4.6, -57.4], [-4.6, -13], [-35.2, -13]], -2.6, -1.5, { bottom: true });
  L.box(-20, -57.6, 31, 0.5, -3.1, -0.6, 0, true);
  gallery(L, (t) => [-35 + 31 * t, -56.6], 0, 31, 4, -48.5, [-35.3, -4.5], -2.6);
}
// the road under the buildings: piers at the water's edge, a back wall, lamps along the ceiling
function gallery(L, at, rot, len, bays, back, [u0, u1], top = DECK) {
  L.mat('concrete', [104, 102, 96]);
  if (u1) L.prism([[u0, back], [u1, back], [u1, -12], [u0, -12]], -14, top, { roof: false });
  L.mat('concrete', [164, 160, 150]);
  for (let i = 0; i <= bays; i++) {
    const p = at(i / bays);
    L.box(...p, 1.1, 1.5, L.ground(...p) - 0.5, top, rot);
  }
  const c = at(0.5);
  L.box(...c, len, 0.35, -13.6, -11.6, rot);
  L.box(...c, len, 1, top - 0.9, top, rot, true);
  L.mat('glow', [170, 108, 50]);
  for (let i = 0; i < bays; i++) {
    const p = at((i + 0.5) / bays);
    L.box(p[0], p[1] + 4, 2.4, 0.3, top - 0.3, top - 0.12, rot, true);
    if (i % 3 === 1) L.light(p[0], p[1] + 4, 12, [0.6, 0.36, 0.14]);
  }
}

// ---------- Dag Hammarskjold Library: marble ends, glass long sides, a set-back top floor under a curved roof ----------
function library(L, far) {
  const [u0, u1, v0, v1] = [-66.4, -40.5, 31.8, 98.7],
    H = 11.2,
    U = (u0 + u1) / 2,
    V = (v0 + v1) / 2,
    box = L.rect(U, V, u1 - u0, v1 - v0);
  L.mat('stone', MARBLE, { flood: 0.14 });
  if (!far) L.foot(box);
  L.prism(box, 0, H, { roof: false }).mat('concrete', [160, 158, 152]).flat(box, H, 'same');
  L.facade('glass', [132, 172, 170], { seed: 48 }).prism(L.rect(U, V, u1 - u0 + 0.12, 59), 0.5, H - 1.3, { roof: false });
  L.prism(L.rect(U, V, 17, 54), H, 15.6, { roof: false });
  // the roof dips along its length and lifts at both ends
  const n = far ? 4 : 14,
    p = (i, s, d) => [U + s * 10.8, V - 31 + (62 * i) / n, 15.3 + 1.7 * ((2 * i) / n - 1) ** 2 + d];
  for (let i = 0; i < n; i++) {
    L.mat('concrete', [172, 170, 162]).quad(p(i, -1, 0.5), p(i, 1, 0.5), p(i + 1, 1, 0.5), p(i + 1, -1, 0.5));
    L.mat('stone', MARBLE, { flood: 0.14 }).quad(p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 1, 0.5), p(i, 1, 0.5));
    L.quad(p(i + 1, -1, 0), p(i, -1, 0), p(i, -1, 0.5), p(i + 1, -1, 0.5));
    if (!far) L.quad(p(i, 1, 0), p(i, -1, 0), p(i + 1, -1, 0), p(i + 1, 1, 0));
  }
  L.quad(p(0, -1, 0), p(0, 1, 0), p(0, 1, 0.5), p(0, -1, 0.5)).quad(p(n, 1, 0), p(n, -1, 0), p(n, -1, 0.5), p(n, 1, 0.5));
  if (far) return;
  for (const s of [-1, 1]) {
    const f = U + s * ((u1 - u0) / 2 + 0.2);
    L.mat('stone', MARBLE).box(f, V, 0.5, 59.4, 3.6, 4.2, 0, true).box(f, V, 0.5, 59.4, 7.5, 8.1, 0, true);
    L.mat('metal', ALUMINIUM);
    for (let i = 0; i <= 38; i++) L.box(f, V - 29.5 + (i * 59) / 38, 0.3, i % 2 ? 0.07 : 0.16, 0.4, H - 1.3);
  }
}
// low service block between the library, the Secretariat and the road
function annex(L, far) {
  const top = 9.4,
    P = [[-35.7, -10.9], [-45.2, -11.2], [-45.7, 31.7], [-52.7, 31.7], [-52.7, 16.2], [-66.1, 16], [-65.9, -56.1], [-35.1, -57.4]];
  L.facade('modern', [196, 192, 180], { seed: 49 }).prism(P, DECK, top, { roof: far ? [150, 148, 142] : false, bottom: !far, base: 0 });
  if (far) return;
  L.mat('concrete', [152, 150, 144]).flat(P, top - 0.6, 'same');
  L.mat('concrete', [176, 172, 162]).prism([[-66, 16], [-52.7, 16], [-52.7, 31.7], [-66, 31.7]], -2, 3.6);
  const g = [[-35.7, -10.9], [-45.2, -11.2], [-45.7, 31.7], [-52.7, 31.7], [-52.7, 16.2], [-66.1, 16], [-65.9, -48.5], [-35.3, -48.5]];
  L.mat('concrete', [104, 102, 96]).prism(g, -14, DECK, { roof: false });
  L.mat('metal', [132, 136, 134]).box(-54, -20, 12, 8, top - 0.6, top + 1.7).box(-50, -40, 8, 5, top - 0.6, top + 1.2);
  gallery(L, (t) => [-65 + 29 * t, -55.4 - 1.2 * t], -0.042, 30, 4, -48.5, []);
}

// ---------- Forecourt: the round pool, its jets, the booths at the gates ----------
function forecourt(L) {
  const [u, v] = [4.7, 58.3],
    y = L.ground(u, v);
  L.mat('stone', [206, 202, 192]).lathe(u, v, [[y - 0.4, 21.4], [y + 0.45, 21.4], [y + 0.45, 20.5], [y - 0.4, 20.5]], 56, { smooth: false });
  // shallow water over dark pebbles, with wavy bands of white marble across them
  const R = 20.5,
    n = 18,
    chord = (x) => Math.sqrt(Math.max(0, R * R - x * x));
  L.mat('metal', [40, 58, 64]).flat(L.ring(u, v, R, 56), y + 0.12, 'same');
  L.mat('metal', [150, 164, 166]);
  for (let c = -17; c < 18; c += 4.25) {
    const e = (i, s) => {
      const x = -R + (2 * R * i) / n,
        m = chord(x);
      return [u + x, v + Math.max(-m, Math.min(m, c + 1.2 * Math.sin(x * 0.33 + c * 0.2) + s)), y + 0.16];
    };
    for (let i = 0; i < n; i++) L.quad(e(i, -0.9), e(i + 1, -0.9), e(i + 1, 0.9), e(i, 0.9));
  }
  // jets: one tall, a ring of low ones, each rising from a patch of foam
  L.mat('trim', [214, 226, 232], { flood: 0.3, tint: 'cool' });
  const jet = (a, b, h, w) => L.lathe(a, b, [[y + 0.17, w * 5], [y + 0.24, w * 2.4], [y + h * 0.8, w], [y + h, w * 0.3]], 6);
  jet(u, v, 5, 0.16);
  for (let k = 0; k < 20; k++) jet(u + Math.cos(k * 0.314159) * 8, v + Math.sin(k * 0.314159) * 8, 2.1, 0.07);
  L.light(u, v, 22, [0.36, 0.46, 0.5]);
  for (const [bu, bv, a, b, h] of BOOTHS) {
    const g = L.ground(bu, bv);
    if (a > 9) L.facade('glass', [150, 176, 172], { seed: 50 }).prism(L.rect(bu, bv, a - 0.8, b - 0.8), g - 0.4, g + h - 0.35, { roof: false });
    else {
      L.mat('concrete', [186, 186, 178]).box(bu, bv, a - 0.8, b - 0.8, g - 0.4, g + 1);
      L.mat('glow', [58, 56, 46]).box(bu, bv, a - 1, b - 1, g + 1, g + h - 0.35);
      L.mat('metal', [110, 116, 116]);
      for (const x of [-1, -0.33, 0.33, 1]) for (const s of [-1, 1]) L.box(bu + (x * (a - 0.95)) / 2, bv + (s * (b - 0.95)) / 2, 0.12, 0.12, g + 1, g + h - 0.35);
    }
    L.mat('stone', MARBLE).box(bu, bv, a + 0.5, b + 0.5, g + h - 0.35, g + h, 0, true);
    if (a > 9) for (let i = 0; i <= a / 5; i++) for (const s of [-1, 1]) L.box(bu - a / 2 + 0.2 + i * 4.9, bv + s * (b / 2 - 0.2), 0.2, 0.2, g - 0.4, g + h - 0.35);
    L.light(bu, bv + b / 2, 8, [0.6, 0.52, 0.38]);
  }
}

// ---------- 193 member states' flags in one line from 48th Street round the curve of the forecourt ----------
const CLOTH = {
  R: [204, 34, 46],
  W: [240, 238, 230],
  B: [26, 60, 150],
  S: [92, 166, 220],
  G: [18, 126, 64],
  Y: [248, 202, 44],
  K: [30, 30, 32],
  O: [236, 124, 38],
  M: [128, 28, 48],
};
// h bands across, v bands along the pole, x cross, d disc on a field, t triangle at the pole over bands, k block in the corner over bands
const DESIGNS =
  'hKRG hRWR vBWR hWBR vGWR hRWB dRY hSWS vKYR hGYR xRW hYBR dGR vGWO hRYG tRKWG hWGR vRYG tBRW kBRW dWR hBYB xBY hOWG vBYR tGYR hGWK dSY hRW kRBW vRWR hYGR tYKRG hBWG xWB vGYR hWR dBW tKGYR hBYG kGWR hRKR vWR hSY dRY hGW tRBWB vBYB hMWM kBWR xBR'.split(
    ' ',
  );
const LINE = [
  // north to south, outside the gates at 47th, 45th and 43rd Streets
  [[361, 94.1], [323.4, 93.7]],
  [[294.5, 94], [224.5, 93.5], [215.5, 94.8], [206.5, 99], [200.5, 100.4], [177.5, 100.3]],
  [[152, 95.4], [147.1, 93.6], [134.3, 89.7], [117, 86.2], [107.7, 85.3], [95.3, 84.4], [81, 84.3], [67.4, 84.6], [54.7, 85.9], [43.5, 87.4], [31, 90.5], [20.8, 94]],
];
function flags(L) {
  const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]),
    runs = LINE.map((r) => r.slice(1).reduce((s, p, i) => s + len(r[i], p), 0)),
    gap = runs.reduce((a, b) => a + b) / (193 - LINE.length);
  let k = 0;
  LINE.forEach((r, j) => {
    const n = j === LINE.length - 1 ? 193 - k : Math.round(runs[j] / gap) + 1;
    for (let i = 0; i < n; i++, k++) {
      let s = (runs[j] * i) / (n - 1),
        q = 0;
      while (q < r.length - 2 && s > len(r[q], r[q + 1])) s -= len(r[q], r[q + 1]), q++;
      const l = len(r[q], r[q + 1]),
        d = [(r[q + 1][0] - r[q][0]) / l, (r[q + 1][1] - r[q][1]) / l],
        h = Math.abs(Math.sin(k * 12.9898) * 43758.5) % 1;
      // the wind blows down the avenue and a little across the line, so neighbours never touch
      flag(L, r[q][0] + d[0] * s, r[q][1] + d[1] * s, Math.atan2(d[1], d[0]) + 0.5 + h * 0.14, DESIGNS[(k * 23 + ((k * 7) % 5)) % DESIGNS.length], h, 9, 1.75, 1.2);
    }
    for (let i = 0; i < runs[j]; i += 24) {
      const t = i / runs[j],
        p = r[Math.min(r.length - 1, Math.round(t * (r.length - 1)))];
      L.light(p[0], p[1], 9, [0.42, 0.38, 0.3]);
    }
  });
  // the organisation's own flag, larger, on the lawn between the Secretariat and the hall
  flag(L, 53, 46, 3.5, 'dSW', 0.4, 16, 3.4, 2.2);
}
function flag(L, u, v, dir, design, h, H, w, t) {
  const g = L.ground(u, v),
    top = g + H - 0.25,
    [c, s] = [Math.cos(dir), Math.sin(dir)],
    kind = design[0],
    C = design.slice(1),
    N = 6;
  L.mat('metal', [236, 240, 240]).rod([u, v, g - 0.3], [u, v, g + H], H * 0.0075, 6, H * 0.0045);
  L.mat('metal', [214, 176, 84]).lathe(u, v, [[g + H, 0], [g + H + 0.1, 0.1], [g + H + 0.2, 0]], 5);
  // cloth: x 0..1 away from the pole, y 0..1 down; it ripples and sags towards the free end
  const at = (x, y, o = 0) => {
    const r = 0.06 + x * w * 0.96,
      b = Math.sin(x * 7.5 + h * 6 + y * 0.8) * 0.085 * w * Math.sqrt(x) + o;
    return [u + c * r - s * b, v + s * r + c * b, top - y * t - (0.1 + 0.16 * h) * w * x * x];
  };
  const cloth = (x0, x1, y0, y1, k, o = 0) => {
    L.mat('awning', CLOTH[k], { seed: 0, flood: 0.2 });
    for (let i = 0; i < N; i++) {
      const a = Math.max(x0, i / N),
        b = Math.min(x1, (i + 1) / N);
      if (b - a < 0.01) continue;
      for (const f of o ? [o, -o] : [0.012, -0.012]) {
        const [p, q] = f > 0 ? [b, a] : [a, b];
        L.quad(at(p, y1, f), at(q, y1, f), at(q, y0, f), at(p, y0, f));
      }
    }
  };
  const bars = (B) => [...B].forEach((k, i) => cloth(0, 1, i / B.length, (i + 1) / B.length, k));
  if (kind === 'h') bars(C);
  else if (kind === 'v') [...C].forEach((k, i) => cloth(i / C.length, (i + 1) / C.length, 0, 1, k));
  else if (kind === 'k') (bars(C.slice(1)), cloth(0, 0.42, 0, 0.5, C[0], 0.035));
  else if (kind === 'x') (cloth(0, 1, 0, 1, C[0]), cloth(0, 1, 0.4, 0.6, C[1], 0.035), cloth(0.3, 0.43, 0, 1, C[1], 0.04));
  else {
    const d = kind === 'd';
    d ? cloth(0, 1, 0, 1, C[0]) : bars(C.slice(1));
    L.mat('awning', CLOTH[d ? C[1] : C[0]], { seed: 0, flood: 0.2 });
    for (const f of [0.05, -0.05]) {
      const tri = (a, b, e) => (f > 0 ? L.tri(at(...a, f), at(...e, f), at(...b, f)) : L.tri(at(...a, f), at(...b, f), at(...e, f)));
      if (!d) tri([0, 1], [0.22, 0.75], [0, 0]), tri([0.22, 0.75], [0.22, 0.25], [0, 0]), tri([0.22, 0.75], [0.44, 0.5], [0.22, 0.25]);
      else
        for (let i = 0; i < 10; i++) {
          const p = (j) => [0.5 + Math.cos(j * 0.62832) * 0.28 * (t / w), 0.5 - Math.sin(j * 0.62832) * 0.28];
          tri([0.5, 0.5], p(i), p(i + 1));
        }
    }
  }
}
