// Madison Square Garden and, across Eighth Avenue, the Farley Building with Moynihan Train Hall.
// Origin: the middle of the Garden's drum. u runs uptown along Eighth Avenue, v runs west: the avenue is at v = 90.
const AT = [552.1, 4499.5],
  YAW = 1.064,
  DEG = Math.PI / 180,
  onMap = ([u, v]) => [AT[0] + u * Math.cos(YAW) - v * Math.sin(YAW), AT[1] + u * Math.sin(YAW) + v * Math.cos(YAW)];

landmark({
  name: 'Madison Square Garden',
  at: AT,
  yaw: YAW,
  ground: 10.8,
  top: 46,
  range: 1100,
  clear: [
    Array.from({ length: 24 }, (_, i) => onMap([Math.cos(i * 15 * DEG) * 79.5, Math.sin(i * 15 * DEG) * 79.5])),
    [[-63, 116.5], [62, 116.5], [62, 352], [-63, 352]].map(onMap),
  ],
  build(L) {
    garden(L);
    farley(L);
  },
  far(L) {
    gardenFar(L);
    farleyFar(L);
  },
});

// ---------------------------------------------------------------- the Garden
const CONCRETE = [190, 175, 153],
  VALLEY = [166, 151, 130],
  JOINT = [122, 110, 94],
  R = 64.3, // radius of the drum's wall
  RT = 72.4; // and of the stair towers round it
const polar = (a, r, y) => [Math.cos(a * DEG) * r, Math.sin(a * DEG) * r, y];
// what stands against the drum: [from, to, radius, height], angles in degrees, 90 = Eighth Avenue
const WINGS = [
  [33, 57, RT, 38],
  [57, 72, RT - 0.4, 30],
  [72, 108, RT - 0.4, 27],
  [108, 123, RT - 0.4, 30],
  [123, 147, RT, 38],
  [213, 237, RT, 38],
  [246, 294, 69.2, 38],
  [303, 327, RT, 38],
];
// height hidden from view at an angle. The two gaps beside the avenue front stay open down to the plaza
const covered = (a) => ((a > 57 && a < 63) || (a > 117 && a < 123) ? 0 : WINGS.reduce((h, w) => (a > w[0] && a < w[1] ? w[3] : h), 0));

// ribbed precast panels on a curve. y0 may be a function of the angle
function panels(L, a0, a1, r, n, y0, y1) {
  const w = (a1 - a0) / n,
    prof = [[0, -0.2], [0.06, -0.2], [0.06, 0], [0.16, 0], [0.16, 0.4], [0.28, 0.4], [0.28, 0], [0.46, 0], [0.46, 0.4], [0.58, 0.4], [0.58, 0], [0.76, 0], [0.76, 0.4], [0.88, 0.4], [0.88, 0], [1, 0], [1, -0.2]];
  for (let i = 0; i < n; i++) {
    const lo = typeof y0 === 'function' ? y0(a0 + (i + 0.5) * w) : y0;
    if (lo >= y1 - 0.3) continue;
    for (let k = 0; k + 1 < prof.length; k++) {
      const a = a0 + (i + prof[k][0]) * w,
        b = a0 + (i + prof[k + 1][0]) * w,
        p = r + prof[k][1],
        q = r + prof[k + 1][1];
      const rib = prof[k][1] > 0.1 && prof[k + 1][1] > 0.1;
      L.mat('concrete', k === 0 ? JOINT : rib ? CONCRETE : VALLEY, { flood: 0.2, tint: 'cool' });
      L.quad(polar(a, p, lo), polar(b, q, lo), polar(b, q, y1), polar(a, p, y1));
    }
  }
}
const sweep = (L, a0, a1, rows, n) => L.lathe(0, 0, rows, n, { arc: [a0 * DEG, a1 * DEG] });
const sector = (a0, a1, r0, r1, n) => [
  ...Array.from({ length: n + 1 }, (_, i) => polar(a0 + ((a1 - a0) * i) / n, r1).slice(0, 2)),
  ...Array.from({ length: n + 1 }, (_, i) => polar(a1 - ((a1 - a0) * i) / n, r0).slice(0, 2)),
];
// abstract moving colours
function screen(L, a, half, r, y0, y1, seed) {
  L.mat('metal', [42, 44, 48]);
  sweep(L, a - half - 0.5, a + half + 0.5, [[y0 - 0.5, r - 1.2], [y0 - 0.5, r - 0.12], [y1 + 0.5, r - 0.12], [y1 + 0.5, r - 1.2]], 14);
  for (const s of [-1, 1]) {
    const p = a + s * (half + 0.5),
      q = [polar(p, r - 1.2, y0 - 0.5), polar(p, r - 0.12, y0 - 0.5), polar(p, r - 0.12, y1 + 0.5), polar(p, r - 1.2, y1 + 0.5)];
    L.quad(...(s < 0 ? q : [q[1], q[0], q[3], q[2]]));
  }
  L.mat('led', [255, 255, 255], { base: y0, top: y1, seed });
  sweep(L, a - half, a + half, [[y0, r], [y1, r]], 16);
}

function garden(L) {
  // glazed base, set back under the drum, with the columns that carry it
  const foot = Array.from({ length: 60 }, (_, i) => polar(i * 6, 59.5).slice(0, 2));
  L.facade('glass', [120, 128, 128], { shop: true, seed: 11 });
  L.prism(foot, -0.9, 8.4, { roof: false, base: 0 });
  L.mat('concrete', [150, 139, 122]);
  for (let a = 0; a < 360; a += 7.5) if (!covered(a)) L.lathe(...polar(a, 62.6).slice(0, 2), [[-0.9, 0.55], [8.4, 0.55]], 10);
  L.mat('concrete', CONCRETE, { flood: 0.25, tint: 'warm' });
  L.lathe(0, 0, [[8.4, 59.4], [8.4, 64.9], [9.7, 64.9], [9.7, 64]], 90);
  // downlights in the soffit
  L.mat('glow', [255, 214, 160]);
  for (let a = 3.75; a < 360; a += 7.5) if (!covered(a)) L.flat(L.ring(...polar(a, 62.4).slice(0, 2), 0.22, 6), 8.37, 'same', true);

  // the drum: two courses of tall ribbed panels, 120 to a course, with a shadow joint between
  const from = (y) => (a) => Math.max(y, covered(a) - 0.3);
  panels(L, 0, 360, R, 120, from(9.7), 26.7);
  panels(L, 0, 360, R, 120, from(26.92), 43.9);
  L.mat('concrete', JOINT);
  L.lathe(0, 0, [[26.6, R - 0.15], [27.02, R - 0.15]], 120);
  L.lathe(0, 0, [[43.8, R - 0.25], [44.3, R - 0.25]], 90);
  L.mat('glow', [96, 128, 196]);
  L.lathe(0, 0, [[43.95, R - 0.1], [44.1, R - 0.1]], 90);
  L.mat('concrete', [188, 174, 154], { flood: 0.25, tint: 'cool' });
  L.lathe(0, 0, [[44.2, R - 0.3], [44.2, R + 0.55], [46, R + 0.55], [46, R - 0.6], [44.6, R - 0.6]], 90, { smooth: false });

  // the inside is closed off, so the roof is solid from below too
  L.mat('concrete', [96, 94, 90]);
  L.lathe(0, 0, [[42.3, 59.3], [-0.9, 59.3]], 36);
  L.flat(L.ring(0, 0, 59.4, 36), 42.3, 'same', true);
  // cable roof: a shallow dish with 48 seams, a hub and rings of plant
  L.mat('concrete', [172, 173, 171]);
  L.lathe(0, 0, [[44.7, R - 0.5], [43.6, 44], [42.9, 22], [42.7, 0]], 48);
  L.mat('concrete', [140, 141, 140]);
  for (let i = 0; i < 48; i++) {
    const a = i * 7.5,
      s = (r, d, y) => [Math.cos(a * DEG) * r - Math.sin(a * DEG) * d, Math.sin(a * DEG) * r + Math.cos(a * DEG) * d, y];
    for (const [r0, y0, r1, y1] of [[7, 42.9, 22, 43.02], [22, 43.02, 44, 43.72], [44, 43.72, 63.6, 44.82]])
      L.quad(s(r0, 0.13, y0), s(r0, -0.13, y0), s(r1, -0.13, y1), s(r1, 0.13, y1));
  }
  L.mat('concrete', [156, 158, 158]);
  L.cyl(0, 0, 7, 42.6, 44.1, 24);
  L.cyl(0, 0, 3, 44.1, 45.4, 16);
  for (let i = 0; i < 24; i++) {
    const a = i * 15 + 7.5,
      big = i % 3 === 0,
      [u, v] = polar(a, 54);
    L.mat('metal', big ? [150, 154, 156] : [176, 178, 178]);
    L.box(u, v, big ? 5 : 3, big ? 7 : 3.4, 43.9, big ? 47 : 46, a * DEG);
  }
  L.mat('metal', [150, 152, 152]);
  for (let i = 0; i < 8; i++) L.box(...polar(i * 45 + 20, 31).slice(0, 2), 2.6, 2.6, 43.1, 44.9, (i * 45 + 20) * DEG);

  for (const w of WINGS) wing(L, w);
  // tall piers either side of the Seventh Avenue block
  L.mat('concrete', CONCRETE, { flood: 0.2, tint: 'cool' });
  for (const a of [244.5, 295.5]) L.prism(sector(a - 1.7, a + 1.7, 63.5, 73.3, 2), -0.8, 45, { roof: 'same' });

  avenueFront(L);

  // canopies over the 33rd and 31st Street doors
  for (const a of [0, 180]) {
    L.mat('metal', [58, 60, 64]);
    L.prism(sector(a - 13, a + 13, 60, 70.5, 8), 5, 5.6, { roof: 'same' });
    L.mat('glow', [150, 128, 96]);
    L.flat(sector(a - 12.4, a + 12.4, 60.5, 69.9, 8), 4.97, 'same', true);
    L.light(...polar(a, 68).slice(0, 2), 16, [0.9, 0.75, 0.5]);
  }
  // glass entrances to Penn Station on the two avenue corners
  for (const [u, v, r] of [[53.1, 53.2, 135 * DEG], [-53.2, 53.3, 45 * DEG]]) {
    const c = Math.cos(r),
      s = Math.sin(r),
      f = u > 0 ? 1 : -1,
      out = [u + 0.7071 * f * 2.1, v + 0.7071 * 2.1];
    L.mat('glow', [84, 82, 74]);
    L.prism(L.rect(u, v, 13, 4.2, r), -0.6, 3.1, { roof: false });
    L.mat('metal', [92, 98, 102]);
    for (let k = -5; k <= 5; k++) if (k) for (const d of [-2.13, 2.13]) L.box(u + c * k * 1.2 - s * d, v + s * k * 1.2 + c * d, 0.09, 0.09, -0.6, 3.1, r);
    L.mat('metal', [62, 66, 70]);
    for (const k of [-6.6, 0, 6.6]) for (const d of [-2.2, 2.2]) L.box(u + c * k - s * d, v + s * k + c * d, 0.22, 0.22, -0.6, 3.1, r);
    L.box(u, v, 15, 6.2, 3.1, 3.75, r, true);
    // the lettering faces the corner: left to right as seen from there
    const dir = f > 0 ? 135 * DEG : 225 * DEG,
      n = L.textWidth('PENN STATION', 0.46) / 2,
      q = [u + 0.7071 * f * 3.14, v + 0.7071 * 3.14];
    L.mat('glow', [220, 228, 240]);
    L.text('PENN STATION', [q[0] - Math.cos(dir) * n, q[1] - Math.sin(dir) * n, 3.2], dir, 0.46, 0.045);
    L.light(...out, 11, [0.8, 0.85, 0.9]);
  }
}

// the lower blocks round the drum
function wing(L, [a0, a1, r, h]) {
  const west = a0 > 50 && a1 < 130,
    n = Math.round(((a1 - a0) * DEG * r) / 3.4),
    y0 = west ? 22.6 : 6.6,
    mid = (h + y0) / 2;
  if (west) panels(L, a0, a1, r, n, y0, h - 1.1);
  else {
    panels(L, a0, a1, r, n, y0, mid - 0.1);
    panels(L, a0, a1, r, n, mid + 0.1, h - 1.1);
    L.mat('concrete', JOINT);
    sweep(L, a0, a1, [[mid - 0.2, r - 0.15], [mid + 0.2, r - 0.15]], n);
    L.facade('glass', [120, 128, 128], { shop: true, seed: 12 });
    for (let i = 0; i < 4; i++) {
      const p = a0 + 0.8 + ((a1 - a0 - 1.6) * i) / 4,
        q = a0 + 0.8 + ((a1 - a0 - 1.6) * (i + 1)) / 4;
      L.B.base = 0;
      L.B.top = 6;
      L.quad(polar(p, r - 1.6, -0.9), polar(q, r - 1.6, -0.9), polar(q, r - 1.6, 6), polar(p, r - 1.6, 6));
    }
    L.mat('concrete', CONCRETE, { flood: 0.2, tint: 'warm' });
    sweep(L, a0, a1, [[6, r - 1.8], [6, r + 0.5], [6.6, r + 0.5], [6.6, r - 0.3]], n);
  }
  L.mat('concrete', [188, 174, 154], { flood: 0.2, tint: 'cool' });
  sweep(L, a0, a1, [[h - 1.1, r - 0.3], [h - 1.1, r + 0.5], [h, r + 0.5], [h, r - 0.4]], n);
  // the ends, facing round the drum
  L.mat('concrete', [160, 147, 128], { flood: 0.15, tint: 'cool' });
  L.quad(polar(a0, R - 1, west ? y0 : -0.9), polar(a0, r + 0.4, west ? y0 : -0.9), polar(a0, r + 0.4, h), polar(a0, R - 1, h));
  L.quad(polar(a1, r + 0.4, west ? y0 : -0.9), polar(a1, R - 1, west ? y0 : -0.9), polar(a1, R - 1, h), polar(a1, r + 0.4, h));
  L.mat('concrete', [158, 158, 154]);
  const top = sector(a0, a1, R - 0.5, r + 0.3, Math.min(n, 12));
  L.flat(top, h - 0.25, 'same').flat(top, west ? y0 : h - 0.6, 'same', true);
}

// Eighth Avenue: a straight-fronted block, 70 m wide, glass over a deep canopy, with the name along the top
function avenueFront(L) {
  const F = 73.1,
    W = 35,
    body = [[W, 63], [W, F], [-W, F], [-W, 63]],
    back = [[W - 1, 63], [W - 1, F - 3.4], [1 - W, F - 3.4], [1 - W, 63]];
  L.facade('glass', [128, 136, 136], { shop: true, seed: 13 });
  for (let i = 0; i < 10; i++) {
    const p = W - 1 - i * 6.8;
    L.B.base = 0;
    L.B.top = 6.2;
    L.quad([p, F - 3.4, -0.9], [p - 6.8, F - 3.4, -0.9], [p - 6.8, F - 3.4, 6.2], [p, F - 3.4, 6.2]);
  }
  L.mat('concrete', [160, 147, 128]);
  for (const s of [1, -1]) L.box(s * (W - 0.6), 68, 1.2, 10.2, -0.9, 6.2);
  for (let i = 1; i < 10; i++) L.lathe(W - i * 7, F - 0.8, [[-0.9, 0.5], [6.2, 0.5]], 12);
  // the canopy, lit from below
  L.mat('metal', [54, 56, 60]);
  L.box(0, F + 0.6, 62, 10.6, 6.2, 7.1, 0, true);
  L.mat('glow', [150, 130, 98]);
  for (let i = 0; i < 9; i++) L.flat(L.rect(28 - i * 7, F + 1, 5.4, 6.4), 6.16, 'same', true);
  L.mat('glow', [200, 214, 240]);
  L.quad([31, F + 5.95, 6.55], [-31, F + 5.95, 6.55], [-31, F + 5.95, 6.75], [31, F + 5.95, 6.75]);
  // concourse glass between concrete fins
  L.facade('glass', [96, 108, 112], { seed: 14 });
  L.prism(body.map(([u, v]) => [u * 0.985, v - 0.8]), 7.1, 18.4, { roof: false, base: 0 });
  L.mat('concrete', CONCRETE, { flood: 0.25, tint: 'warm' });
  for (let i = 0; i <= 20; i++) L.box(W - 0.35 - (i * (2 * W - 0.7)) / 20, F - 0.5, i % 4 ? 0.35 : 0.9, i % 4 ? 0.9 : 1.3, 6.2, 18.4);
  for (const s of [1, -1]) L.box(s * (W - 0.4), 68, 0.8, 9, 6.2, 18.4);
  L.prism(body, 18.4, 23, { roof: [158, 158, 154], bottom: true });
  L.mat('concrete', [188, 174, 154], { flood: 0.25, tint: 'warm' });
  L.box(0, F - 0.1, 2 * W + 0.7, 0.9, 22.4, 23.25, 0, true);
  const s = 'MADISON SQUARE GARDEN';
  L.mat('glow', [236, 240, 250]);
  L.text(s, [L.textWidth(s, 2.3) / 2, F + 0.22, 19.25], Math.PI, 2.3, 0.15);
  // the big curved screen over it, and one on each corner tower
  screen(L, 90, 24, 65.9, 28.8, 41.6, 3);
  screen(L, 45, 5.5, 73.5, 11.5, 21, 8);
  screen(L, 135, 5.5, 73.5, 11.5, 21, 29);
  for (const u of [-24, -8, 8, 24]) L.light(u, F + 4, 15, [1, 0.84, 0.6]);
  for (const u of [-30, 0, 30]) L.bead(u, F + 5.6, 6);
}

function gardenFar(L) {
  L.mat('concrete', CONCRETE, { flood: 0.2, tint: 'cool' });
  L.lathe(0, 0, [[7, R + 0.2], [46, R + 0.2]], 48);
  L.mat('concrete', JOINT);
  for (let i = 0; i < 60; i++) L.quad(polar(i * 6, R + 0.35, 9.7), polar(i * 6 + 0.7, R + 0.35, 9.7), polar(i * 6 + 0.7, R + 0.35, 44), polar(i * 6, R + 0.35, 44));
  L.facade('glass', [110, 118, 118], { seed: 11 });
  L.prism(L.ring(0, 0, 61, 32), -0.9, 8, { roof: false, base: 0 });
  L.mat('concrete', [172, 173, 171]);
  L.lathe(0, 0, [[45, R], [42.7, 0]], 32);
  L.mat('metal', [168, 172, 174]);
  L.cyl(0, 0, 7, 42.6, 44.4, 12);
  L.mat('concrete', CONCRETE, { flood: 0.2, tint: 'cool' });
  for (const [a0, a1, r, h] of WINGS) L.prism(sector(a0, a1, R - 1, r + 0.3, 4), -0.9, h, { roof: [158, 158, 154] });
  L.prism([[35, 63], [35, 73.1], [-35, 73.1], [-35, 63]], -0.9, 23, { roof: [158, 158, 154] });
  L.mat('glow', [150, 150, 150]);
  L.quad([21, 73.4, 19.8], [-21, 73.4, 19.8], [-21, 73.4, 21.2], [21, 73.4, 21.2]);
  L.mat('led', [255, 255, 255], { base: 28.8, top: 41.6, seed: 3 });
  sweep(L, 66, 114, [[28.8, 66.2], [41.6, 66.2]], 10);
}

// ---------------------------------------------------------------- the Farley Building
const C = -0.55, // its centre line
  GRANITE = [206, 198, 183],
  Y0 = 5.35, // portico floor, 31 steps up
  Y1 = 21.5, // top of the 16.15 m columns
  ROOF = 26.5,
  mirror = (half) => [...half, ...half.map(([u, v]) => [-u, v]).reverse()].map(([u, v]) => [u + C, v]),
  // outlines at the face of the pilasters, counter-clockwise: the 1912 building and the 1934 annex
  OLD = mirror([[44.5, 120.4], [44.5, 119.6], [58.9, 119.6], [58.9, 137.1], [57, 137.1], [57, 206.8], [57.9, 206.8], [57.9, 221.9]]),
  NEW = mirror([[57.9, 241.6], [57.9, 256.6], [57, 256.6], [57, 333.3], [57.9, 333.3], [57.9, 348.3]]);
// move every wall of a right-angled outline out by d
function off(P, d) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n],
      b = P[(i + 1) % n],
      l = Math.hypot(p[0] - a[0], p[1] - a[1]),
      m = Math.hypot(b[0] - p[0], b[1] - p[1]),
      e = [(p[1] - a[1]) / l, -(p[0] - a[0]) / l],
      f = [(b[1] - p[1]) / m, -(b[0] - p[0]) / m];
    const k = Math.abs(e[0] * f[0] + e[1] * f[1]) > 0.9 ? 0.5 : 1;
    return [p[0] + (e[0] + f[0]) * d * k, p[1] + (e[1] + f[1]) * d * k];
  });
}
// a moulding run round an outline. rows: [y, how far out]
function mould(L, P, rows) {
  const o = rows.map((r) => off(P, r[1]));
  for (let k = 0; k + 1 < rows.length; k++)
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length;
      L.quad([...o[k][i], rows[k][0]], [...o[k][j], rows[k][0]], [...o[k + 1][j], rows[k + 1][0]], [...o[k + 1][i], rows[k + 1][0]]);
    }
}
// a frame for one stretch of wall: s along it from a to b, d into the building
function along(a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l,
    at = (s, d, h) => [a[0] + x * s - y * d, a[1] + y * s + x * d, h];
  return {
    l,
    at,
    rot: Math.atan2(y, x),
    // rectangle on a plane d in; extrusion of a profile; box
    face: (L, s0, s1, d, y0, y1) => L.quad(at(s0, d, y0), at(s1, d, y0), at(s1, d, y1), at(s0, d, y1)),
    line: (L, P, y0, y1) => {
      for (let i = 0; i + 1 < P.length; i++) L.quad(at(...P[i], y0), at(...P[i + 1], y0), at(...P[i + 1], y1), at(...P[i], y1));
    },
    // a block fixed to a wall: front and ends, top and underside only if asked
    block: (L, s, d, w, t, y0, y1, top, under) => {
      const [p, q, f, g] = [s - w / 2, s + w / 2, d - t / 2, d + t / 2];
      L.quad(at(p, f, y0), at(q, f, y0), at(q, f, y1), at(p, f, y1));
      L.quad(at(p, g, y0), at(p, f, y0), at(p, f, y1), at(p, g, y1));
      L.quad(at(q, f, y0), at(q, g, y0), at(q, g, y1), at(q, f, y1));
      if (top) L.quad(at(p, f, y1), at(q, f, y1), at(q, g, y1), at(p, g, y1));
      if (under) L.quad(at(p, g, y0), at(q, g, y0), at(q, f, y0), at(p, f, y0));
    },
    box: (L, s, d, w, t, y0, y1, under) => L.box(...at(s, d).slice(0, 2), w, t, y0, y1, Math.atan2(y, x), under),
  };
}
const STONE = (L, flood = 0.25, k = 1) => L.mat('stone', GRANITE.map((c) => Math.round(c * k)), { flood, tint: 'warm' });

function pilaster(L, W, s, w = 1.5) {
  const cap = (g, f, y) => [W.at(s - g, 0.55, y), W.at(s - g, f, y), W.at(s + g, f, y), W.at(s + g, 0.55, y)];
  W.block(L, s, 0.22, w, 0.66, Y0, 19.9);
  W.block(L, s, 0.15, w + 0.4, 0.85, Y0, Y0 + 0.55, true);
  W.block(L, s, 0.2, w + 0.16, 0.86, 19.62, 19.8, true, true);
  // a plain leafy bell and its abacus
  const lo = cap(w / 2 - 0.03, -0.13, 19.8),
    hi = cap(w / 2 + 0.3, -0.42, 21.1);
  for (let i = 0; i < 3; i++) L.quad(lo[i], lo[i + 1], hi[i + 1], hi[i]);
  W.block(L, s, 0.05, w + 0.75, 1.05, 21.1, Y1 + 0.02, false, true);
}

// a street front: giant pilasters with tall bronze windows between
function bays(L, a, b, n, seed) {
  const W = along(a, b),
    m = 0.55,
    p = (W.l - 2 * m) / n,
    wy0 = 7.5,
    wy1 = 19.4,
    hw = 1.3;
  STONE(L, 0.16);
  for (let i = 0; i <= n; i++) pilaster(L, W, i === 0 ? 0.9 : i === n ? W.l - 0.9 : m + i * p);
  STONE(L, 0.12, 0.96);
  for (let i = 0; i < n; i++) {
    const s0 = m + i * p,
      s1 = s0 + p,
      c = (s0 + s1) / 2;
    W.face(L, s0 - (i ? 0 : m), c - hw, 0.5, Y0, Y1);
    W.face(L, c + hw, s1 + (i < n - 1 ? 0 : m), 0.5, Y0, Y1);
    W.face(L, c - hw, c + hw, 0.5, Y0, wy0);
    W.face(L, c - hw, c + hw, 0.5, wy1, Y1);
    W.line(L, [[c - hw, 0.5], [c - hw, 1.1]], wy0, wy1);
    W.line(L, [[c + hw, 1.1], [c + hw, 0.5]], wy0, wy1);
    W.block(L, c, 0.55, 2 * hw + 0.5, 0.6, wy0 - 0.3, wy0, true);
    W.block(L, c, 0.3, 2 * hw + 0.7, 0.7, wy1, wy1 + 0.4, false, true);
    W.block(L, c, -0.32, 2.5, 0.2, 1.1, 4.3); // surround of the basement window
  }
  L.facade('glass', [86, 92, 88], { seed });
  for (let i = 0; i < n; i++) {
    const c = m + (i + 0.5) * p;
    L.B.base = 0;
    L.B.top = 27;
    L.B.seed = (seed + i * 7) % 250;
    W.face(L, c - hw, c + hw, 1.1, wy0, wy1);
    W.face(L, c - 0.85, c + 0.85, -0.45, 1.45, 3.95);
  }
  L.mat('metal', [66, 72, 62]);
  for (let i = 0; i < n; i++) {
    const c = m + (i + 0.5) * p;
    for (const y of [11.35, 15.3]) W.face(L, c - hw, c + hw, 0.95, y, y + 1);
    W.face(L, c - 0.09, c + 0.09, 1.03, wy0, wy1);
  }
}

// half a turned shape seen from within: rows of [y, radius] round (u, v), swept from heading g half a turn
function cove(L, u, v, g, rows, n) {
  const p = (i, [y, r]) => [u + Math.cos(g + (i / n) * Math.PI) * r, v + Math.sin(g + (i / n) * Math.PI) * r, y];
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < n; i++) L.quad(p(i + 1, rows[k]), p(i, rows[k]), p(i, rows[k + 1]), p(i + 1, rows[k + 1]));
}
// a pavilion front with a great arched niche between paired pilasters
function niche(L, a, b, door) {
  const W = along(a, b),
    c = W.l / 2,
    r = 2.7,
    y = 7.2,
    top = 18.1,
    [x0, x1] = [W.at(0, 0.5).slice(0, 2), W.at(W.l, 0.5).slice(0, 2)];
  STONE(L, 0.34);
  L.wall(x0, x1, Y0, Y1, 0.9, [{ c, w: 2 * r, y0: y, y1: top, kind: 'round' }]);
  // the hollow
  const o = W.at(c, 1.4),
    g = W.rot,
    sp = top - r;
  STONE(L, 0.5, 0.95);
  cove(L, o[0], o[1], g, [[y, r], [sp, r]], 14);
  cove(L, o[0], o[1], g, [0, 0.3, 0.6, 0.9, 1.2, 1.57].map((t) => [sp + r * Math.sin(t), r * Math.cos(t)]), 14);
  L.flat([[-r, 0], [r, 0], ...Array.from({ length: 9 }, (_, i) => [r * Math.cos((i * Math.PI) / 8), 0.9 + r * Math.sin((i * Math.PI) / 8)])].map(([s, d]) => W.at(c + s, 0.5 + d).slice(0, 2)), y, 'same');
  STONE(L, 0.34);
  // impost, archivolt, keystone, plaque
  for (const h of [y, sp]) cove(L, o[0], o[1], g, [[h, r], [h, r - 0.16], [h + 0.35, r - 0.16], [h + 0.35, r]], 14);
  L.slab(W.at(0, 0.28).slice(0, 2), W.at(W.l, 0.28).slice(0, 2), 0.25, L.opening(c, 2 * r + 1.1, y - 0.25, top + 0.55, 'round', 14), [L.opening(c, 2 * r, y, top, 'round', 14)], { back: false });
  W.box(L, c, 0.25, 0.8, 0.8, top - 0.25, top + 1, true);
  W.box(L, c, 0.35, 5.6, 0.4, top + 1.25, top + 2.75, true);
  for (const s of [1.05, 3.1]) (pilaster(L, W, s), pilaster(L, W, W.l - s));
  if (!door) return;
  // street door to the train hall
  STONE(L, 0.4);
  W.box(L, c, -0.42, 5.4, 0.5, -0.8, 5, true);
  L.mat('glow', [150, 128, 92]);
  W.face(L, c - 2, c + 2, -0.7, -0.6, 3.9);
  L.mat('metal', [58, 62, 54]);
  for (const s of [-2, -1, 0, 1, 2]) W.box(L, c + s, -0.73, 0.14, 0.12, -0.6, 3.9);
  W.box(L, c, -0.73, 4.1, 0.12, 2.6, 2.75, true);
  W.box(L, c, -1.6, 5.8, 2.2, 3.9, 4.2, true);
  L.mat('glow', [240, 240, 232]);
  const t = 'MOYNIHAN TRAIN HALL',
    w = L.textWidth(t, 0.42);
  L.text(t, W.at(c - w / 2, -2.75, 4.26), W.rot, 0.42, 0.035);
  L.light(...W.at(c, -3).slice(0, 2), 10, [1, 0.85, 0.6]);
}

// fluted shaft, Attic base, two tiers of acanthus, volutes and a hollow-sided abacus
function corinthian(L, u, v) {
  const r = 0.81,
    star = (q) => Array.from({ length: 40 }, (_, i) => [u + Math.cos(i * 9 * DEG) * q * (i % 2 ? 0.9 : 1), v + Math.sin(i * 9 * DEG) * q * (i % 2 ? 0.9 : 1)]),
    y = Y1 - 1.95,
    P = (a, q, h) => [u + Math.cos(a) * q, v + Math.sin(a) * q, h];
  L.box(u, v, 2.2, 2.2, Y0, Y0 + 0.32);
  L.lathe(u, v, [[Y0 + 0.32, 1.06], [Y0 + 0.44, 1.12], [Y0 + 0.66, 0.9], [Y0 + 0.84, 0.96], [Y0 + 1, 0.82]], 12);
  L.loft(star(r), Y0 + 1, star(r), Y0 + 6);
  L.loft(star(r), Y0 + 6, star(r * 0.86), y);
  L.lathe(u, v, [[y, 0.8], [y + 0.14, 0.8], [y + 0.15, 0.68], [y + 1, 0.7], [y + 1.68, 0.98]], 10);
  for (let i = 0; i < 16; i++) {
    const t = i % 2,
      a = i * 22.5 * DEG,
      w = 0.17,
      b = y + 0.14,
      h = t ? 1.12 : 0.66,
      q = t ? 0.12 : 0.06;
    L.quad(P(a - w, 0.72, b), P(a + w, 0.72, b), P(a + w, 0.76 + q, b + h * 0.8), P(a - w, 0.76 + q, b + h * 0.8));
    L.quad(P(a - w, 0.76 + q, b + h * 0.8), P(a + w, 0.76 + q, b + h * 0.8), P(a + w * 0.6, 1 + q, b + h), P(a - w * 0.6, 1 + q, b + h));
    L.quad(P(a - w * 0.6, 1 + q, b + h), P(a + w * 0.6, 1 + q, b + h), P(a + w * 0.4, 1.06 + q, b + h * 0.82), P(a - w * 0.4, 1.06 + q, b + h * 0.82));
  }
  for (let i = 0; i < 4; i++) {
    const a = (45 + i * 90) * DEG;
    L.beam(P(a, 0.8, y + 1.2), P(a, 1.28, y + 1.56), 0.13);
    L.box(...P(a, 1.24, 0).slice(0, 2), 0.34, 0.26, y + 1.3, y + 1.7, a, true);
  }
  const ab = [];
  for (let i = 0; i < 4; i++) {
    const a = (45 + i * 90) * DEG;
    ab.push(P(a - 0.09, 1.55, 0).slice(0, 2), P(a + 0.09, 1.55, 0).slice(0, 2), P(a + 45 * DEG, 0.98, 0).slice(0, 2));
  }
  L.prism(ab, y + 1.68, Y1, { roof: false, bottom: true });
}

// a glazed catenary vault on a steel grid. The curve spans c0..c1; it runs e0..e1 along v, or along u if turned
function vault(L, c0, c1, e0, e1, y0, rise, turned) {
  const n = 14,
    k = 1.25,
    m = Math.round((e1 - e0) / 3.9),
    pt = (i, e, up = 0) => {
      const x = (i / n) * 2 - 1,
        c = c0 + ((c1 - c0) * i) / n,
        y = y0 + up + rise * (1 - (Math.cosh(k * x) - 1) / (Math.cosh(k) - 1));
      return turned ? [e, c, y] : [c, e, y];
    },
    q = (a, b, c, d) => (turned ? L.quad(a, b, c, d) : L.quad(d, c, b, a));
  // curb
  L.mat('metal', [92, 98, 102]);
  const w = turned ? [(e0 + e1) / 2, (c0 + c1) / 2, e1 - e0 + 0.5, c1 - c0 + 0.5] : [(c0 + c1) / 2, (e0 + e1) / 2, c1 - c0 + 0.5, e1 - e0 + 0.5];
  L.box(...w, y0 - 1, y0);
  const step = (e1 - e0) / m;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const h = Math.abs(Math.sin(i * 12.9 + j * 78.2 + c0) * 43758.5) % 1,
        // panes are brighter towards the crown and on one flank, as if catching the sky
        x = (i + 0.5) / n,
        g = 0.62 + 0.4 * Math.sin(x * Math.PI) + (x < 0.5 ? 0.1 : 0) + h * 0.1;
      L.mat('glow', [88 * g, 92 * g, 88 * g].map(Math.round));
      q(pt(i, e0 + j * step), pt(i, e0 + (j + 1) * step), pt(i + 1, e0 + (j + 1) * step), pt(i + 1, e0 + j * step));
    }
  L.mat('glow', [74, 76, 72]);
  for (const e of [e0, e1])
    for (let i = 0; i < n; i++) {
      const [f, g] = (e === e0) !== !!turned ? [i, i + 1] : [i + 1, i];
      L.quad([...pt(f, e).slice(0, 2), y0], [...pt(g, e).slice(0, 2), y0], pt(g, e), pt(f, e));
    }
  L.mat('steel', [214, 219, 222]);
  for (let j = 0; j <= m; j++) {
    const e = e0 + j * step,
      t = j % 4 === 0 || j === m ? 0.3 : 0.12;
    for (let i = 0; i < n; i++) q(pt(i, e - t, 0.09), pt(i, e + t, 0.09), pt(i + 1, e + t, 0.09), pt(i + 1, e - t, 0.09));
  }
  for (let i = 1; i < n; i++) q(pt(i - 0.05, e0, 0.07), pt(i - 0.05, e1, 0.07), pt(i + 0.05, e1, 0.07), pt(i + 0.05, e0, 0.07));
}

const CORNICE = [[Y1, -1], [Y1, 0.1], [22.05, 0.1], [22.05, 0.2], [22.6, 0.2], [22.6, 0.36], [22.8, 0.36], [22.8, 0.1], [24.2, 0.1], [24.2, 0.32], [24.55, 0.4], [24.55, 1.15], [24.95, 1.2], [25.3, 1.5], [25.38, 1.5], [25.38, 0.1], [26.85, 0.1], [26.85, 0.3], [27.15, 0.3], [27.15, -0.6], [ROOF, -0.6]];
function shell(L, P) {
  // rusticated base
  STONE(L, 0.12, 0.8);
  L.prism(off(P, 0.3), -1.2, 5.1, { roof: false });
  STONE(L, 0.14, 0.93);
  for (let i = 0; i < 7; i++) L.prism(off(P, 0.38), -0.72 + i * 0.83, 0.03 + i * 0.83, { roof: false });
  STONE(L, 0.16);
  mould(L, P, [[5.05, 0.38], [5.05, 0.6], [Y0 + 0.05, 0.6], [Y0 + 0.05, -1.2]]);
  STONE(L, 0.3);
  mould(L, P, CORNICE);
}
function modillions(L, a, b) {
  const W = along(a, b),
    n = Math.round(W.l / 2);
  for (let i = 0; i < n; i++) {
    const s = ((i + 0.5) * W.l) / n;
    W.block(L, s, -0.65, 0.5, 0.7, 24.24, 24.56, false, true);
  }
}
const box = (L, u0, u1, v0, v1, y0, y1, roof) => L.prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y0, y1, { roof, bottom: true });

function farley(L) {
  const u = (x) => x + C,
    roofing = [156, 153, 146];
  shell(L, OLD);
  shell(L, NEW);

  // ---- Eighth Avenue: the steps, 20 columns, the wall behind them
  STONE(L, 0.16, 0.95);
  L.stairs([C, 107.9], [C, 119.3], 88.6, -0.05, Y0, 31);
  L.foot(L.rect(C, 113.8, 88.6, 11.8), -0.05);
  L.flat(L.rect(C, 123.9, 89, 9.4), Y0 + 0.02, 'same');
  STONE(L, 0.3);
  for (const s of [-1, 1]) {
    L.box(u(s * 45.2), 113.6, 1.8, 12, -1, 2.7);
    L.box(u(s * 45.2), 113.6, 2.1, 12.3, 2.7, 3);
  }
  L.mat('metal', [122, 104, 66]);
  for (const x of [-31.5, -13.5, 13.5, 31.5]) {
    L.rod([u(x), 108, 0.95], [u(x), 119.4, Y0 + 0.95], 0.035, 5);
    for (const t of [0, 0.33, 0.67, 1]) L.rod([u(x), 108 + 11.4 * t, 0.1 + 5.2 * t], [u(x), 108 + 11.4 * t, 0.95 + 5.35 * t], 0.03, 4);
  }
  STONE(L, 0.5);
  for (let i = 0; i < 20; i++) corinthian(L, u(-42.75 + i * 4.5), 121.55);
  STONE(L, 0.2, 0.9);
  L.flat(L.rect(C, 124.6, 89, 8.2), Y1 + 0.03, 'same', true);
  L.wall([u(-44.5), 128], [u(44.5), 128], Y0, Y1, 0.9, Array.from({ length: 19 }, (_, i) => ({ c: 44.5 - 40.5 + i * 4.5, w: 2.5, y0: Y0 + 0.02, y1: 16.6, kind: 'flat', glass: [112, 84, 50] })));
  const B = along([u(-44.5), 128], [u(44.5), 128]);
  for (let i = 0; i < 19; i++) {
    const c = 4 + i * 4.5;
    B.box(L, c, -0.15, 3.5, 0.5, 16.75, 17.25, true);
    B.box(L, c, -0.05, 2.5, 0.2, 18.1, 20.3, true);
    B.face(L, c - 1.9, c - 1.25, -0.06, Y0, 16.75);
    B.face(L, c + 1.25, c + 1.9, -0.06, Y0, 16.75);
  }
  L.mat('metal', [74, 70, 52]);
  for (let i = 0; i < 19; i++) {
    const c = 4 + i * 4.5;
    for (const s of [-1.2, -0.4, 0.4, 1.2]) B.face(L, c + s - 0.07, c + s + 0.07, 0.45, Y0, 16.6);
    for (const [y, h] of [[9.1, 0.9], [11.6, 0.12], [14.1, 0.12], [16.4, 0.2]]) B.face(L, c - 1.25, c + 1.25, 0.43, y, y + h);
  }
  for (const s of [-1, 1]) {
    // the pavilion's return behind the end columns
    STONE(L, 0.3);
    const a = [u(s * 44.5), s > 0 ? 128.2 : 119.6],
      b = [u(s * 44.5), s > 0 ? 119.6 : 128.2],
      W = along(a, b);
    W.face(L, 0, W.l, 0.02, Y0, Y1);
    niche(L, [u(s > 0 ? 44.5 : -58.9), 119.6], [u(s > 0 ? 58.9 : -44.5), 119.6], true);
  }
  niche(L, [u(58.9), 119.6], [u(58.9), 137.1]);
  niche(L, [u(-58.9), 137.1], [u(-58.9), 119.6]);
  // the words along the frieze, cut into the granite
  const s = 'NEITHER SNOW NOR RAIN NOR HEAT NOR GLOOM OF NIGHT STAYS THESE COURIERS FROM THE SWIFT COMPLETION OF THEIR APPOINTED ROUNDS',
    h = 0.76;
  L.mat('stone', [84, 76, 62]);
  L.text(s, [C - L.textWidth(s, h) / 2, 120.29, 23.12], 0, h, 0.05);

  // ---- the side streets and Ninth Avenue
  const N = [
    [[57, 137.1], [57, 206.8], 15],
    [[57.9, 206.8], [57.9, 221.9], 3],
    [[57.9, 241.6], [57.9, 256.6], 3],
    [[57, 256.6], [57, 333.3], 16],
    [[57.9, 333.3], [57.9, 348.3], 3],
  ];
  N.forEach(([a, b, n], i) => {
    bays(L, [u(a[0]), a[1]], [u(b[0]), b[1]], n, 31 + i * 9);
    bays(L, [u(-b[0]), b[1]], [u(-a[0]), a[1]], n, 101 + i * 9);
  });
  bays(L, [u(57.9), 348.3], [u(-57.9), 348.3], 24, 160);
  STONE(L, 0.12, 0.92);
  L.quad([u(57.9), 221.6, Y0], [u(-57.9), 221.6, Y0], [u(-57.9), 221.6, Y1], [u(57.9), 221.6, Y1]);
  L.quad([u(-57.9), 241.9, Y0], [u(57.9), 241.9, Y0], [u(57.9), 241.9, Y1], [u(-57.9), 241.9, Y1]);
  STONE(L, 0.3);
  for (const P of [OLD, NEW]) for (let i = 0; i < P.length; i++) if (Math.hypot(P[(i + 1) % P.length][0] - P[i][0], P[(i + 1) % P.length][1] - P[i][1]) > 5) modillions(L, P[i], P[(i + 1) % P.length]);
  // palmettes standing on the front cornice
  for (let i = 0; i < 60; i++) {
    const x = u(-43.5 + i * (87 / 59));
    L.tri([x - 0.3, 119, 25.38], [x + 0.3, 119, 25.38], [x, 119, 26.05]);
  }

  // ---- roofs
  L.mat('concrete', roofing);
  box(L, u(-58.4), u(58.4), 120.8, 131.9, 26, ROOF, 'same');
  box(L, u(-57.4), u(-44.4), 131.9, 221.4, 26, ROOF, 'same');
  box(L, u(44.4), u(57.4), 131.9, 221.4, 26, ROOF, 'same');
  box(L, u(-57.4), u(57.4), 215.3, 221.4, 26, ROOF, 'same');
  box(L, u(-57.4), u(57.4), 242.1, 347.8, 26, ROOF, 'same');
  // stepped caps on the four corners
  STONE(L, 0.35);
  for (const [x, v] of [[-50.4, 128], [50.4, 128], [-50.4, 339.6], [50.4, 339.6]])
    [[12.6, 27.4], [10.6, 28.4], [8.6, 29.2], [6.7, 30], [4.8, 30.6], [2.8, 31.2]].reduce((y, [w, t]) => (L.box(u(x), v, w, w, y, t), t), ROOF);
  // attic storey round the old sorting-room court
  const a0 = u(-44.4), a1 = u(44.4), b0 = 131.9, b1 = 215.3, c0 = u(-39.3), c1 = u(39.3), d0 = 144.4, d1 = 196.4;
  L.facade('deco', [196, 188, 172], { seed: 44, flood: 0.12 });
  L.prism([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], ROOF, 31.4, { roof: false, base: 0, top: 33 });
  // court walls face inwards
  L.facade('brick', [192, 184, 166], { seed: 45 });
  const court = [[c0, d0], [c0, d1], [c1, d1], [c1, d0]];
  L.B.base = 0;
  L.B.top = 33;
  for (let i = 0; i < 4; i++) L.quad([...court[i], 17.8], [...court[(i + 1) % 4], 17.8], [...court[(i + 1) % 4], 31.4], [...court[i], 31.4]);
  STONE(L, 0.15);
  mould(L, [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], [[31.4, 0], [31.4, 0.5], [31.9, 0.5], [31.9, -0.4], [31.6, -0.4]]);
  L.mat('concrete', roofing);
  for (const r of [[a0, a1, b0, d0], [a0, a1, d1, b1], [a0, c0, d0, d1], [c1, a1, d0, d1]]) L.flat([[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]], 31.6, 'same').flat([[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]], 31.4, 'same', true);
  L.flat([[c0, d0], [c1, d0], [c1, d1], [c0, d1]], 17.9, 'same');
  STONE(L, 0.25);
  box(L, u(-15), u(15), 125.4, 131.9, ROOF, 30, roofing);
  for (const x of [-47.7, 47.7]) for (const v of [137.8, 207]) L.box(u(x), v, 6.4, 6.8, ROOF, 30);
  L.mat('metal', [160, 164, 164]);
  for (const [x, v, w, d, h] of [[-30, 138, 9, 5, 3], [-8, 139, 6, 4, 2.4], [22, 138, 12, 5, 3.2], [-24, 206, 14, 6, 3.4], [6, 205, 8, 5, 2.6], [28, 206, 10, 6, 3]]) L.box(u(x), v, w, d, 31.6, 31.6 + h);

  // ---- the train hall skylight: four vaults hung between three great trusses
  for (let i = 0; i < 4; i++) vault(L, u(-34.9 + i * 17.6), u(-34.9 + i * 17.6 + 16.6), 149, 196, 19.4, 5.2);
  L.mat('steel', [70, 76, 80]);
  for (let i = 0; i < 3; i++) {
    const x = u(-17.8 + i * 17.6);
    L.beam([x, 145, 22.6], [x, 196.2, 22.6], 0.28);
    L.beam([x, 145, 19.2], [x, 196.2, 19.2], 0.28);
    for (let k = 0; k < 12; k++) {
      const v = 145 + k * 4.27;
      L.beam([x, v, 19.2], [x, v, 22.6], 0.14);
      L.beam([x, v, k % 2 ? 19.2 : 22.6], [x, v + 4.27, k % 2 ? 22.6 : 19.2], 0.12);
    }
  }
  // ---- mid-block hall between the two buildings
  L.mat('concrete', roofing);
  L.flat([[u(-50), 221.6], [u(50), 221.6], [u(50), 241.9], [u(-50), 241.9]], 18, 'same');
  L.facade('modern', [150, 148, 142], { seed: 61 });
  box(L, u(-39.4), u(-20), 221.9, 241.6, 18, 34, roofing);
  vault(L, 222.6, 240.9, u(-18.5), u(49), 19, 4.6, true);
  for (const s of [-1, 1]) {
    const W = along([u(s * 50), s > 0 ? 221.6 : 241.9], [u(s * 50), s > 0 ? 241.9 : 221.6]);
    L.facade('glass', [120, 130, 130], { seed: 62, shop: true });
    L.B.base = 0;
    L.B.top = 18;
    for (let k = 0; k < 3; k++) W.face(L, (k * W.l) / 3, ((k + 1) * W.l) / 3, 0, -0.8, 17.4);
    L.mat('metal', [84, 88, 90]);
    for (let k = 0; k <= 6; k++) W.box(L, (k * W.l) / 6, -0.15, 0.3, 0.5, -0.8, 17.4);
    W.box(L, W.l / 2, 0, W.l, 0.8, 17.4, 18.7, true);
    W.box(L, W.l / 2, -4.2, W.l - 1, 8.6, 5.4, 5.9, true);
    L.mat('glow', [150, 132, 100]);
    L.flat(L.rect(...W.at(W.l / 2, -4.2).slice(0, 2), W.l - 3, 6.6, W.rot), 5.37, 'same', true);
    L.light(...W.at(W.l / 2, -5).slice(0, 2), 14, [1, 0.85, 0.6]);
  }
  // ---- on the annex
  L.facade('deco', [190, 182, 166], { seed: 71 });
  L.prism([[u(-44.5), 242.2], [u(44.5), 242.2], [u(44.5), 337], [u(-44.5), 337]], ROOF, 31, { roof: roofing, base: 0, top: 33 });
  L.facade('modern', [158, 152, 140], { seed: 72 });
  for (const [x0, x1, v0, v1, h] of [[-18.3, 17.6, 261, 276.4, 38.5], [-18.5, -7.7, 278.6, 314.5, 38.5], [7.2, 17.9, 278.6, 314.5, 38.5], [-7.7, 7.2, 278.6, 314.5, 34]]) box(L, x0, x1, v0, v1, 31, h, roofing);
  L.mat('metal', [150, 152, 150]);
  for (const [x0, x1, v0, v1, h] of [[-42.2, -30.7, 265, 276, 36.5], [20.6, 31.8, 265, 276, 36.5], [-42, -25, 318.3, 326.7, 36.5], [4.2, 33.9, 314.5, 327, 36.5]]) box(L, x0, x1, v0, v1, 31, h, [140, 140, 136]);

  for (let i = 0; i < 5; i++) L.light(u(-36 + i * 18), 106, 14, [1, 0.84, 0.58]);
  for (const x of [-51.7, 51.7]) L.bead(u(x), 116.5, 3.8);
  for (let i = 0; i < 6; i++) L.bead(u(-37.5 + i * 15), 125, 20);
}

function farleyFar(L) {
  const u = (x) => x + C,
    roofing = [156, 153, 146];
  STONE(L, 0.3);
  L.box(C, 113.6, 89, 11.6, -1, 2.7);
  L.box(C, 117.6, 89, 4, 2.7, Y0);
  for (const s of [-1, 1]) box(L, u(s > 0 ? 44.5 : -58.9), u(s > 0 ? 58.9 : -44.5), 119.6, 137.1, -1, 27.1, roofing);
  for (let i = 0; i < 20; i++) L.prism(L.ring(u(-42.75 + i * 4.5), 121.55, 0.9, 5), Y0, Y1, { roof: false });
  box(L, u(-44.5), u(44.5), 120.2, 132, Y1, 27.1, roofing);
  L.mat('stone', [120, 104, 82], { flood: 0.5, tint: 'warm' });
  L.quad([u(-44.5), 128, Y0], [u(44.5), 128, Y0], [u(44.5), 128, Y1], [u(-44.5), 128, Y1]);
  L.facade('civic', GRANITE, { flood: 0.16, seed: 31 });
  const O = (v0, v1) => [[u(-57.4), v0], [u(57.4), v0], [u(57.4), v1], [u(-57.4), v1]];
  L.prism(O(132, 221.9), -1, 27.1, { roof: false, base: 0 });
  L.prism(O(241.6, 348.3), -1, 27.1, { roof: roofing, base: 0 });
  STONE(L, 0.35);
  for (const [x, v] of [[-50.4, 128], [50.4, 128], [-50.4, 339.6], [50.4, 339.6]]) [[12.6, 28.4], [8.6, 30], [4.8, 31.2]].reduce((y, [w, t]) => (L.box(u(x), v, w, w, y, t), t), 27.1);
  const a0 = u(-44.4), a1 = u(44.4), b0 = 131.9, b1 = 215.3, c0 = u(-39.3), c1 = u(39.3), d0 = 144.4, d1 = 196.4;
  L.mat('stone', [196, 188, 172], { flood: 0.12 });
  L.prism([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], 26, 31.8, { roof: false });
  const court = [[c0, d0], [c0, d1], [c1, d1], [c1, d0]];
  for (let i = 0; i < 4; i++) L.quad([...court[i], 18], [...court[(i + 1) % 4], 18], [...court[(i + 1) % 4], 31.8], [...court[i], 31.8]);
  L.mat('concrete', roofing);
  for (const r of [[a0, a1, b0, d0], [a0, a1, d1, b1], [a0, c0, d0, d1], [c1, a1, d0, d1]]) L.flat([[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]], 31.8, 'same');
  for (const r of [[u(-57.4), a0, b0, 221.9], [a1, u(57.4), b0, 221.9], [a0, a1, b1, 221.9]]) L.flat([[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]], 27.1, 'same');
  L.flat([[u(-50), 221.9], [u(50), 221.9], [u(50), 241.6], [u(-50), 241.6]], 18, 'same');
  L.flat([[c0, d0], [c1, d0], [c1, d1], [c0, d1]], 18.2, 'same');
  L.mat('stone', [176, 170, 156]);
  box(L, u(-44.5), u(44.5), 242.2, 337, 27, 31, roofing);
  box(L, -18.3, 17.6, 261, 314, 31, 38, roofing);
  L.mat('glow', [84, 87, 83]);
  const arch = (i) => 5.2 * (1 - (2 * i / 6 - 1) ** 2);
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 6; i++) {
      const x = u(-34.9 + k * 17.6);
      L.quad([x + (i * 16.6) / 6, 149, 19.4 + arch(i)], [x + ((i + 1) * 16.6) / 6, 149, 19.4 + arch(i + 1)], [x + ((i + 1) * 16.6) / 6, 196, 19.4 + arch(i + 1)], [x + (i * 16.6) / 6, 196, 19.4 + arch(i)]);
    }
  for (let i = 0; i < 6; i++) L.quad([u(-18), 222.6 + i * 3.05, 19 + arch(i)], [u(49), 222.6 + i * 3.05, 19 + arch(i)], [u(49), 222.6 + (i + 1) * 3.05, 19 + arch(i + 1)], [u(-18), 222.6 + (i + 1) * 3.05, 19 + arch(i + 1)]);
}
