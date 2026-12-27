// Chrysler Building, 1930. Local u runs up Lexington Avenue, v points across it. Volumes follow the map outlines.
const AT = [2083.2, 4620.1],
  YAW = 1.066;
// local [u, v] to map [x, n]
const toMap = ([u, v]) => [
  AT[0] + u * Math.cos(YAW) - v * Math.sin(YAW),
  AT[1] + u * Math.sin(YAW) + v * Math.cos(YAW),
];

// Stainless steel is drawn with the untextured 'cable' metal: the 'metal' one has rust stains.
const WHITE = [214, 210, 200],
  PIER = [226, 222, 212],
  GREY = [106, 105, 106],
  TRIM = [168, 164, 157],
  MARBLE = [206, 202, 194],
  GRANITE = [38, 38, 43],
  STEEL = [218, 223, 227],
  BRIGHT = [250, 251, 252],
  STEEL2 = [150, 158, 166],
  PANE = [90, 86, 76],
  TUBE = [232, 219, 188];

// The seven arches of one face. d: how far out the arch stands, w: half width, s: springing, h: rise, n: windows
const TIERS = [
  { d: 14.45, w: 9.6, s: 211.5, h: 17.5, n: 9 },
  { d: 12.3, w: 9.5, s: 218.8, h: 17.7, n: 9 },
  { d: 10.5, w: 9, s: 226.4, h: 17.3, n: 7 },
  { d: 8.8, w: 8.1, s: 234, h: 16.6, n: 7 },
  { d: 7, w: 6.6, s: 241.6, h: 15.6, n: 5 },
  { d: 5.25, w: 5, s: 249.3, h: 14.1, n: 5 },
  { d: 3.65, w: 3.5, s: 257, h: 12.4, n: 3 },
];
const TYMPANUM = { w: 6, s: 211, h: 10.6 };

// faces of the tower: 0 north (43rd Street), 1 west (Lexington), 2 south (42nd Street), 3 east.
// x runs left to right for someone looking at the face, d is the distance out from the middle of the tower
const FACE = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const at = (k, x, y, d) => [FACE[k][0] * d - FACE[k][1] * x, FACE[k][1] * d + FACE[k][0] * x, y];
const at2 = (k, x, d) => at(k, x, 0, d).slice(0, 2);
const lerp = (a, b, t) => a + (b - a) * t;
const mix2 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const unit = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l];
};
const inside = (t, [x, y]) => Math.abs(x) <= t.w && (y <= t.s || (x / t.w) ** 2 + ((y - t.s) / t.h) ** 2 <= 1);
const arcAt = (t, g) => [t.w * Math.cos(g), t.s + t.h * Math.sin(g)];
const archTop = (t, x) => t.s + t.h * Math.sqrt(Math.max(0, 1 - (x / t.w) ** 2));

// Outline of an arch from its right foot over the top to its left foot, and for every point the one across the band
// on the arch below. Only the part that shows above the lower arch is returned.
function band(t, low, n, y0) {
  let g0 = 0;
  while (g0 < 1.5 && inside(low, arcAt(t, g0))) g0 += 0.01;
  const out = [];
  if (g0 === 0) out.push([t.w, y0 ?? archTop(low, t.w) - 0.3]);
  for (let i = 0; i <= n; i++) out.push(arcAt(t, lerp(g0, Math.PI - g0, i / n)));
  if (g0 === 0) out.push([-out[0][0], out[0][1]]);
  const f = [0, t.s - t.h * 0.22],
    inn = out.map((p) => {
      if (y0 !== undefined && p[1] <= low.s) return [Math.sign(p[0]) * low.w, p[1]];
      let a = 0,
        b = 1;
      for (let i = 0; i < 22; i++) {
        const m = (a + b) / 2;
        if (inside(low, mix2(p, f, m))) b = m;
        else a = m;
      }
      return mix2(p, f, b);
    });
  return { out, inn };
}
// points spread evenly along the middle of a band: [inner point, outer point]
function spread({ out, inn }, ts, lift = -1e9) {
  const O = [],
    I = [];
  out.forEach((p, i) => p[1] >= lift && (O.push(p), I.push(inn[i])));
  const s = [0];
  for (let i = 1; i < O.length; i++) {
    const a = mix2(O[i - 1], I[i - 1], 0.4),
      b = mix2(O[i], I[i], 0.4);
    s.push(s[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  const L = s[s.length - 1],
    find = (t) => {
      const q = Math.min(L * 0.9999, Math.max(0, t * L));
      let i = 0;
      while (s[i + 1] < q) i++;
      return i + (q - s[i]) / (s[i + 1] - s[i] || 1);
    },
    on = (R, q) => mix2(R[Math.floor(q)], R[Math.min(R.length - 1, Math.floor(q) + 1)], q % 1);
  return {
    len: L,
    // the piece of the band between two places, as a counter-clockwise outline
    cell(t0, t1) {
      const a = t0 <= 0 ? 0 : find(t0),
        b = t1 >= 1 ? O.length - 1 : find(t1),
        part = (R) => {
          const c = [on(R, a)];
          for (let i = Math.floor(a) + 1; i < b; i++) if (i - a > 0.02 && b - i > 0.02) c.push(R[i]);
          return [...c, on(R, b)];
        };
      return [...part(O), ...part(I).reverse()];
    },
    at: ts.map((t) => {
      const q = find(t);
      return [on(I, q), on(O, q)];
    }),
  };
}
// a triangular window standing on the lower arch with its point towards the rim
function windowTri([I, O], half, foot, tip) {
  const [fx, fy, l] = unit(I, O),
    b = [I[0] + fx * foot, I[1] + fy * foot],
    k = Math.min(1, (l - foot - tip) / 3.6),
    w = half * (0.55 + 0.45 * k);
  return [
    [b[0] - fy * w, b[1] + fx * w],
    [b[0] + fy * w, b[1] - fx * w],
    [O[0] - fx * tip, O[1] - fy * tip],
  ];
}
// move each side of a counter-clockwise polygon outwards by r
function grow(P, r) {
  const A = P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0),
    m = A < 0 ? -r : r;
  return P.map((p, i) => {
    const a = unit(P[(i + P.length - 1) % P.length], p),
      b = unit(p, P[(i + 1) % P.length]),
      q = 1 + a[0] * b[0] + a[1] * b[1];
    return [p[0] + ((a[1] + b[1]) * m) / q, p[1] - ((a[0] + b[0]) * m) / q];
  });
}

// ---- the crown
function crownFace(L, k, i) {
  const t = TIERS[i],
    low = i ? TIERS[i - 1] : TYMPANUM,
    y0 = i ? undefined : 200,
    n = i < 4 ? 26 : 20,
    B = band(t, low, n, y0),
    { out, inn } = B,
    d = t.d,
    rim = i < 5 ? 0.6 : 0.42,
    P = (p, z = d) => at(k, p[0], p[1], z);
  // windows and the fan of ribs between them
  const ts = Array.from({ length: t.n }, (_, j) => (j + 0.5) / t.n),
    S = spread(B, ts, i ? undefined : t.s - 2.5),
    gap = S.len / t.n,
    half = Math.min(1.45, gap * 0.33),
    wins = [];
  for (const q of S.at) {
    const l = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]);
    wins.push(l > 1.35 ? windowTri(q, half, i ? 0.45 : 0.7, rim + 0.3) : null);
  }
  // sheet of steel, one cell to a window; the lower edge is tucked under the arch it stands on
  const tuck = !i
      ? inn
      : inn.map((p, j) => {
          const [x, y] = unit(out[j], p);
          return [p[0] + x * 0.3, p[1] + y * 0.3];
        }),
    sheet = spread({ out, inn: tuck }, [], i ? undefined : t.s - 2.5),
    along = (R) => R.map(([x, y]) => [x + t.w, y]);
  L.mat('cable', STEEL, { flood: 0.13, tint: 'cool' });
  wins.forEach((w, j) =>
    L.slab(at2(k, -t.w, d), at2(k, t.w, d), 0, along(sheet.cell(j / t.n, (j + 1) / t.n)), w ? [along(w)] : [], { back: false }),
  );
  if (!i) {
    L.quad(P(inn[0]), P(out[0]), P(out[1]), P(inn[1]));
    const e = out.length - 1;
    L.quad(P(out[e]), P(inn[e]), P(inn[e - 1]), P(out[e - 1]));
  }
  // rim, and the curved roof running back to the valley where it meets the arch of the next face
  const z = d + 0.42,
    ins = out.map((p, j) => {
      const [x, y] = p[1] <= t.s ? [-Math.sign(p[0]), 0] : unit(p, inn[j]);
      return [p[0] + x * rim, p[1] + y * rim];
    });
  L.mat('cable', BRIGHT, { flood: 0.26, tint: 'warm' });
  for (let j = 0; j + 1 < out.length; j++) {
    L.quad(P(out[j], z), P(out[j + 1], z), P(ins[j + 1], z), P(ins[j], z));
    L.quad(P(ins[j], z), P(ins[j + 1], z), P(ins[j + 1]), P(ins[j]));
  }
  L.mat('cable', STEEL, { flood: 0.07, tint: 'cool' });
  for (let j = 0; j + 1 < out.length; j++) {
    const a = out[j],
      b = out[j + 1];
    L.quad(P(a, z), P(a, Math.abs(a[0])), P(b, Math.abs(b[0])), P(b, z));
  }
  // raised seams on the curved roof
  L.mat('cable', STEEL2, { flood: 0.05, tint: 'cool' });
  for (let j = 2; j < out.length - 2; j += 2) {
    const a = out[j],
      m = unit(out[j - 1], out[j + 1]),
      e = [a[0] + m[1] * 0.14, a[1] - m[0] * 0.14],
      l = [a[0] - m[0] * 0.1, a[1] - m[1] * 0.1],
      r = [a[0] + m[0] * 0.1, a[1] + m[1] * 0.1],
      back = Math.min(d - 0.2, Math.abs(a[0]) + 0.1);
    L.quad(P(l, z), P(l, back), P(e, back), P(e, z));
    L.quad(P(e, z), P(e, back), P(r, back), P(r, z));
  }
  // sunburst ribs, and upright ones on the legs of the lowest arch
  L.mat('cable', BRIGHT, { flood: 0.16, tint: 'cool' });
  if (!i) for (const x of [-8.3, -7.6, -6.9, 6.9, 7.6, 8.3]) fin(L, k, x, 0.24, y0, t.s - 2.6, d, d + 0.17);
  const many = i < 5 ? 3 : 2,
    rs = [];
  for (let j = 0; j <= t.n; j++)
    for (let m = 0; m < many; m++) {
      const q = (j + ((m + 0.5) / many - 0.5) * 0.4) / t.n;
      if (q > 0.015 && q < 0.985) rs.push(q);
    }
  if (!i)
    for (const e of [-1, 1])
      for (let m = 0; m < 5; m++) {
        const q = 10.4 + m * 0.85,
          x = t.w * e,
          g = (o, c, y) => at(k, x + o * e, y, q + c * e);
        L.quad(g(0, 0.12, y0), g(0.16, 0, y0), g(0.16, 0, t.s), g(0, 0.12, t.s));
        L.quad(g(0.16, 0, y0), g(0, -0.12, y0), g(0, -0.12, t.s), g(0.16, 0, t.s));
      }
  for (const [a, b] of spread(B, rs, i ? undefined : t.s - 2.5).at) {
    const [x, y, l] = unit(a, b);
    if (l < 1) continue;
    const e = [b[0] - x * rim, b[1] - y * rim],
      w = 0.12,
      h = d + 0.17,
      side = (p, s) => [p[0] + y * w * s, p[1] - x * w * s];
    L.quad(P(a, h), P(side(a, 1)), P(side(e, 1)), P(e, h));
    L.quad(P(side(a, -1)), P(a, h), P(e, h), P(side(e, -1)));
  }
  // windows: raised frame, deep reveal, pane, and the light tubes along the two slanting sides
  for (const w of wins) {
    if (!w) continue;
    const big = grow(w, 0.17),
      tube = grow(w, -0.06),
      tub2 = grow(w, -0.24),
      f = d + 0.2,
      r = d - 0.4;
    L.mat('cable', BRIGHT, { flood: 0.42, tint: 'warm' });
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3;
      L.quad(P(big[a], f), P(big[b], f), P(w[b], f), P(w[a], f));
      L.quad(P(big[a]), P(big[b]), P(big[b], f), P(big[a], f));
      L.quad(P(w[a], f), P(w[b], f), P(w[b], r), P(w[a], r));
    }
    L.mat('glow', PANE);
    L.tri(P(w[0], r), P(w[1], r), P(w[2], r));
    L.mat('glow', TUBE);
    for (const [a, b] of [
      [1, 2],
      [2, 0],
    ])
      L.quad(P(tube[a], r + 0.08), P(tube[b], r + 0.08), P(tub2[b], r + 0.08), P(tub2[a], r + 0.08));
    L.mat('cable', STEEL2);
    const m = mix2(w[0], w[1], 0.5),
      [cx, cy] = unit(w[0], w[1]);
    L.quad(
      P([m[0] - cx * 0.06, m[1] - cy * 0.06], r + 0.12),
      P([m[0] + cx * 0.06, m[1] + cy * 0.06], r + 0.12),
      P(w[2], r + 0.12),
      P(w[2], r + 0.12),
    );
  }
}
// the brick wall with its window bays that rises into the lowest arch
function tympanum(L, k) {
  const t = TYMPANUM,
    d = TIERS[0].d,
    r = d - 0.7,
    y0 = 200,
    n = 18,
    arch = [[t.w, y0], ...Array.from({ length: n + 1 }, (_, i) => arcAt(t, (i / n) * Math.PI)), [-t.w, y0]];
  L.facade('deco', GREY, { seed: 11 });
  L.slab(at2(k, -t.w, r), at2(k, t.w, r), 0, arch.map(([x, y]) => [x + t.w, y]), [], { back: false, base: 0, top: 232 });
  L.mat('cable', STEEL, { flood: 0.3 });
  for (let i = 0; i + 1 < arch.length; i++) {
    const a = arch[i],
      b = arch[i + 1];
    L.quad(at(k, a[0], a[1], d), at(k, b[0], b[1], d), at(k, b[0], b[1], r), at(k, a[0], a[1], r));
  }
  for (const x of [-3.6, -1.2, 1.2, 3.6]) fin(L, k, x, 0.8, y0, archTop(t, Math.abs(x) + 0.4) + 0.2, r, d - 0.12);
}
// a slim upright standing proud of face k, from depth d0 out to d1
function fin(L, k, x, w, y0, y1, d0, d1) {
  const a = x - w / 2,
    b = x + w / 2;
  L.quad(at(k, a, y0, d1), at(k, b, y0, d1), at(k, b, y1, d1), at(k, a, y1, d1));
  L.quad(at(k, b, y0, d1), at(k, b, y0, d0), at(k, b, y1, d0), at(k, b, y1, d1));
  L.quad(at(k, a, y0, d0), at(k, a, y0, d1), at(k, a, y1, d1), at(k, a, y1, d0));
  L.quad(at(k, a, y1, d1), at(k, b, y1, d1), at(k, b, y1, d0), at(k, a, y1, d0));
}
// needle: a star of eight ridges that thins to a point
const NEEDLE = [
  [262, 3],
  [266, 2.65],
  [269.5, 2.15],
  [273, 1.62],
  [277, 1.24],
  [282, 0.95],
  [289, 0.7],
  [298, 0.47],
  [308, 0.27],
  [318.9, 0.05],
];
function needle(L, rows, star) {
  L.mat('cable', BRIGHT, { flood: 0.2, tint: 'cool' });
  const m = star ? 16 : 4,
    pt = ([y, r], j) => {
      const g = (j / m) * 2 * Math.PI,
        q = !star ? r : j % 4 === 0 ? r * 1.12 : j % 2 === 0 ? r : r * 0.74;
      return [Math.cos(g) * q, Math.sin(g) * q, y];
    };
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j < m; j++) L.quad(pt(rows[i], j), pt(rows[i], j + 1), pt(rows[i + 1], j + 1), pt(rows[i + 1], j));
}

// ---- ornaments
// steel eagle leaning out from (u, v) along heading g
function eagle(L, u, v, g, y) {
  const c = Math.cos(g),
    s = Math.sin(g),
    p = (a, b, h) => [u + c * a - s * b, v + s * a + c * b, y + h],
    rows = [
      [-1.6, -0.2, 1.35, 1.35],
      [-0.2, -0.1, 1.2, 1.3],
      [0.9, 0.15, 0.92, 1.05],
      [1.75, 0.5, 0.62, 0.76],
      [2.3, 0.78, 0.64, 0.7],
      [2.85, 0.86, 0.56, 0.58],
      [3.2, 0.78, 0.32, 0.4],
      [3.6, 0.56, 0.17, 0.26],
      [3.8, 0.2, 0.05, 0.1],
    ],
    r = ([a, h, w, t], j) => {
      const q = ((j + 0.5) / 8) * 2 * Math.PI;
      return p(a, Math.cos(q) * w, h + Math.sin(q) * t);
    };
  L.mat('cable', STEEL, { flood: 0.45 });
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j < 8; j++) L.quad(r(rows[i], j), r(rows[i], j + 1), r(rows[i + 1], j + 1), r(rows[i + 1], j));
  // brow and folded wings in three steps
  for (const e of [-1, 1]) {
    L.beam(p(1.9, e * 0.52, 1.24), p(3.1, e * 0.4, 1.08), 0.1);
    for (let i = 0; i < 3; i++)
      L.beam(p(1.1 - i * 0.5, e * (0.95 + i * 0.12), 0.75 - i * 0.6), p(-2.4, e * (1.5 + i * 0.1), 0.95 - i * 0.65), 0.2);
  }
}
// winged radiator cap on a corner of the 31st floor
function radiatorCap(L, su, sv) {
  const u = 20.1 * su,
    v = 15.05 * sv;
  L.mat('cable', STEEL, { flood: 0.3 });
  L.lathe(
    u,
    v,
    [
      [82.2, 0.3],
      [83, 0.8],
      [83.8, 1],
      [84, 1.3],
      [85.8, 1.45],
      [86, 1.75],
      [86.5, 1.75],
      [86.7, 1.3],
      [87.5, 1.15],
      [87.7, 1.95],
      [88, 2.1],
      [88.5, 2.1],
      [88.8, 1.9],
      [89.1, 1.1],
      [89.7, 0.75],
      [90.2, 0.8],
      [90.6, 0.5],
      [90.8, 0],
    ],
    18,
    { smooth: false },
  );
  const wing = [
    [0.8, 86.4],
    [2.2, 86.5],
    [3.3, 87.2],
    [3.1, 87.5],
    [4.6, 88.1],
    [4.4, 88.4],
    [5.7, 89.2],
    [5.4, 89.5],
    [6.4, 90.6],
    [4.4, 90.3],
    [2.6, 89.5],
    [0.8, 88],
  ];
  for (const o of [0.35, 0.8]) {
    const W = o < 0.5 ? wing : wing.map(([a, y]) => [0.8 + (a - 0.8) * 0.66, 86.4 + (y - 86.4) * 0.62]);
    L.slab([u, v + o * sv], [u - 8 * su, v + o * sv], 0.22 * su * sv, W);
    L.slab([u + o * su, v], [u + o * su, v - 8 * sv], -0.22 * su * sv, W);
  }
}
// hubcap: a shallow dished disc on face k
function hubcap(L, k, x, y, d, r) {
  const rows = [
      [1, 0],
      [0.86, 0.16],
      [0.5, 0.1],
      [0.2, 0.3],
    ],
    n = 10,
    q = ([a, h], j) => at(k, x + Math.cos((j / n) * 2 * Math.PI) * a * r, y + Math.sin((j / n) * 2 * Math.PI) * a * r, d + h);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < 3; i++) L.quad(q(rows[i], j), q(rows[i], j + 1), q(rows[i + 1], j + 1), q(rows[i + 1], j));
    L.tri(q(rows[3], j), q(rows[3], j + 1), at(k, x, y, d + 0.34));
  }
}
function pineapple(L, u, v, y) {
  L.mat('cable', STEEL2, { flood: 0.2 });
  L.lathe(
    u,
    v,
    [
      [y, 0.75],
      [y + 0.5, 0.55],
      [y + 0.9, 0.85],
      [y + 1.9, 0.7],
      [y + 2.3, 0.35],
      [y + 2.6, 0.55],
      [y + 3.4, 0],
    ],
    8,
    { smooth: false },
  );
}

// ---- blocks. The shader draws the windows; uprights between them are real, on the same spacing
const cells = (l) => Math.max(1, Math.floor(l / 2.35 + 0.5));
function block(L, P, y0, y1, seed) {
  L.facade('deco', WHITE, { seed });
  L.prism(P, y0, y1, { base: 0, roof: [104, 102, 98] });
  if (L.far) return;
  const A = P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0),
    Q = A < 0 ? P.slice().reverse() : P;
  L.mat('stone', PIER);
  Q.forEach((a, i) => {
    const b = Q[(i + 1) % Q.length],
      [x, z, l] = unit(a, b),
      n = cells(l);
    if (l < 7) return;
    for (let j = 1; j < n; j++) {
      const m = (j * l) / n,
        q = (s, o, y) => [a[0] + x * (m + s) + z * o, a[1] + z * (m + s) - x * o, y],
        h = y1 - 0.4;
      L.quad(q(-0.36, 0.24, y0), q(0.36, 0.24, y0), q(0.36, 0.24, h), q(-0.36, 0.24, h));
      L.quad(q(0.36, 0.24, y0), q(0.36, 0, y0), q(0.36, 0, h), q(0.36, 0.24, h));
      L.quad(q(-0.36, 0, y0), q(-0.36, 0.24, y0), q(-0.36, 0.24, h), q(-0.36, 0, h));
    }
  });
  coping(L, P, y1);
}
function coping(L, P, y, r = 0.34) {
  const a = grow(P, r),
    b = grow(P, -0.35);
  L.mat('stone', TRIM);
  L.prism(a, y - 0.55, y + 0.75, { roof: false, bottom: true });
  L.mat('stone', MARBLE);
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length,
      f = P.reduce((s, p, m) => s + p[0] * P[(m + 1) % P.length][1] - P[(m + 1) % P.length][0] * p[1], 0) > 0,
      [e, g] = f ? [i, j] : [j, i];
    L.quad([...a[e], y + 0.75], [...a[g], y + 0.75], [...b[g], y + 0.75], [...b[e], y + 0.75]);
    L.quad([...b[g], y], [...b[e], y], [...b[e], y + 0.75], [...b[g], y + 0.75]);
  }
}

const SOUTH16 = [[-32.2, 32.2], [-32.2, -19.7], [-23.2, -21.1], [-13.5, -22.5], [-13.5, 32.2]],
  NORTH16 = [[12, 32.2], [12, -29], [21.8, -31.8], [30.6, -31.8], [30.6, 32.2]],
  SOUTH23 = [[-26.1, 26.3], [-26.1, -20.6], [-13.5, -22.3], [-13.5, 26.3]],
  NORTH23 = [[12, 26.3], [12, -25.8], [24.6, -25.8], [24.6, 26.3]],
  SOUTH28 = [[-23.3, 23.6], [-23.3, -20.9], [-13.5, -22.1], [-13.5, 23.6]],
  NORTH28 = [[12, 23.6], [12, -23.1], [22.1, -23.1], [22.1, 23.6]],
  LOT = [[-32.2, 32.2], [-32.2, -19.7], [-23.2, -21.1], [-6.7, -23.6], [12, -29], [21.8, -31.8], [30.6, -31.8], [30.6, 32.2]],
  // the same with a recess for each entrance
  BASE = [
    [-32.2, 32.2], [-32.2, 9.7], [-29.8, 9.7], [-29.8, 2.3], [-32.2, 2.3],
    [-32.2, -19.7], [-23.2, -21.1], [-6.7, -23.6], [12, -29], [21.8, -31.8], [30.6, -31.8],
    [30.6, -3.7], [28.2, -3.7], [28.2, 3.7], [30.6, 3.7],
    [30.6, 32.2], [4.1, 32.2], [4.1, 29.4], [-5.7, 29.4], [-5.7, 32.2],
  ],
  SHAFT = [[17.5, 14.3], [-17.5, 14.3], [-17.5, -14.3], [17.5, -14.3]],
  CROSS = [1, 2, 3, 4].flatMap((q) => {
    const a = q === 1 || q === 4 ? 1 : -1,
      b = q < 3 ? 1 : -1,
      r = [[17.5 * a, 9.6 * b], [12.5 * a, 9.6 * b], [9.6 * a, 12.5 * b], [9.6 * a, 14.3 * b]];
    return q % 2 ? r : r.reverse();
  });

// ---- entrance: a tall angular portal in black granite, stepped back twice to a glazed screen
function portal(L, k, x, d, w, h, name) {
  const cut = (a, b) => [[-a, -0.5], [-a, b * 0.64], [-a * 0.5, b], [a * 0.5, b], [a, b * 0.64], [a, -0.5]],
    ring = (a, b, W, H) => [...cut(a, b), [W, -0.5], [W, H * 0.9], [W * 0.62, H], [-W * 0.62, H], [-W, H * 0.9], [-W, -0.5]],
    put = (o, z, t) => L.slab(at2(k, x - 10, z), at2(k, x + 10, z), t, o.map(([a, b]) => [a + 10, b]));
  L.mat('stone', GRANITE);
  put(ring(w, h, w + 1.9, h + 1.5), d + 0.5, 0.95);
  L.mat('stone', [54, 53, 58]);
  put(ring(w - 0.6, h - 0.8, w + 0.5, h + 0.5), d - 0.1, 0.8);
  L.mat('stone', GRANITE);
  put(ring(w - 1.15, h - 1.55, w + 0.4, h + 0.3), d - 0.75, 0.7);
  // lit screen, its steel bars in zigzags, doors below
  const W = w - 0.9,
    H = h - 1.3,
    z = d - 1.6,
    g = (a, y) => at(k, x + a, y, z + 0.07);
  L.mat('glow', [108, 92, 66]);
  L.slab(at2(k, x - 10, z), at2(k, x + 10, z), 0, cut(W, H).reverse().map(([a, b]) => [a + 10, b]), [], { back: false });
  L.mat('cable', STEEL2);
  const n = Math.round(W * 1.6);
  for (let i = -n; i <= n; i++) {
    const a = (i / n) * W;
    L.beam(g(a, -0.4), g(a, H), i % 2 ? 0.04 : 0.07);
  }
  for (let y = 4.6; y < H - 0.6; y += 1.5)
    for (let i = -n; i < n; i += 1) {
      const e = (m) => g((m / n) * W, y + (m % 2 ? 0.75 : 0));
      L.beam(e(i), e(i + 1), 0.045);
    }
  L.mat('stone', GRANITE);
  L.slab(at2(k, x - W, z + 0.55), at2(k, x + W, z + 0.55), 0.6, [[0, 2.75], [2 * W, 2.75], [2 * W, 3.95], [0, 3.95]]);
  L.mat('cable', STEEL);
  const th = Math.min(0.55, ((W * 2 - 0.9) / L.textWidth(name, 1)) * 1),
    a0 = at(k, x - L.textWidth(name, th) / 2, 3.35 - th / 2, z + 0.62);
  L.text(name, a0, Math.atan2(FACE[k][0], -FACE[k][1]), th, 0.032);
  const e = at(k, x, 0, d + 3);
  L.light(e[0], e[1], 9, [1, 0.8, 0.52]);
}

landmark({
  name: 'Chrysler Building',
  at: AT,
  yaw: YAW,
  clear: [[[-33, 34.5], [-33, -20.3], [-23, -22], [-6.7, -24.3], [12, -29.6], [21.8, -32.4], [31.2, -32.4], [31.2, 34.5]].map(toMap)],
  top: 318.9,
  range: 2600,
  build(L) {
    // street level: black granite and shopfronts; white marble to the fourth floor
    L.mat('stone', GRANITE).foot(LOT);
    L.facade('deco', [46, 46, 52], { shop: true, seed: 5 }).prism(BASE, 0, 4.3, { base: 0, top: 15, roof: false });
    L.facade('deco', MARBLE, { seed: 5 }).prism(BASE, 4.3, 15, { base: 0, roof: [104, 102, 98] });
    coping(L, LOT, 15);
    portal(L, 1, 0.8, 32.2, 4.4, 12.6, 'CHRYSLER BUILDING');
    portal(L, 2, -6, 32.2, 3.1, 8.6, 'CHRYSLER BUILDING');
    portal(L, 0, 0, 30.6, 3.1, 8.6, 'CHRYSLER BUILDING');
    // wings, setting back on the 16th, 23rd and 28th floors
    block(L, SOUTH16, 15, 50, 9);
    block(L, NORTH16, 15, 50, 21);
    block(L, SOUTH23, 50, 70, 9);
    block(L, NORTH23, 50, 70, 21);
    block(L, SOUTH28, 70, 80, 9);
    block(L, NORTH28, 70, 80, 21);
    for (const [u, v] of [[-22.3, 22.6], [21.1, 22.6], [-22.3, -19.8], [21.1, -22.1]]) pineapple(L, u, v, 80);
    shaft(L);
    frieze(L);
    for (const a of [-1, 1]) for (const b of [-1, 1]) radiatorCap(L, a, b);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        eagle(L, 9.5 * a, 14.1 * b, Math.atan2(1.15 * b, a), 198.6);
        eagle(L, 17.2 * a, 9.5 * b, Math.atan2(1.15 * b, a), 198.6);
      }
    for (let k = 0; k < 4; k++) {
      tympanum(L, k);
      for (let i = 0; i < TIERS.length; i++) crownFace(L, k, i);
    }
    needle(L, NEEDLE, true);
  },
  far(L) {
    L.facade('deco', MARBLE, { seed: 5 }).prism(LOT, 0, 15, { base: 0 });
    block(L, SOUTH16, 15, 50, 9);
    block(L, NORTH16, 15, 50, 21);
    block(L, SOUTH23, 50, 80, 9);
    block(L, NORTH23, 50, 80, 21);
    L.facade('deco', WHITE, { seed: 11 });
    L.prism(SHAFT, 15, 185, { base: 0, top: 236 }).prism(CROSS, 185, 200, { base: 0, top: 236 });
    farCrown(L);
  },
});

function shaft(L) {
  L.facade('deco', WHITE, { seed: 11 });
  L.prism(SHAFT, 15, 185, { base: 0, top: 236, roof: [104, 102, 98] });
  L.prism(CROSS, 185, 200, { base: 0, top: 236, roof: [104, 102, 98] });
  for (const a of [-1, 1])
    for (const b of [-1, 1]) coping(L, [[17.5, 9.6], [17.5, 14.3], [9.6, 14.3], [9.6, 12.5], [12.5, 9.6]].map(([u, v]) => [u * a, v * b]), 185);
  coping(L, CROSS, 200, 0.72);
  for (let k = 0; k < 4; k++) {
    const D = k % 2 ? 14.3 : 17.5,
      X = k % 2 ? 17.5 : 14.3,
      d = D + 0.15;
    // middle bays: dark spandrels between white piers that run the whole height
    L.facade('deco', GREY, { seed: 11 });
    L.B.base = 0;
    L.B.top = 236;
    L.quad(at(k, -9.6, 15, d), at(k, 9.6, 15, d), at(k, 9.6, 200, d), at(k, -9.6, 200, d));
    for (const [a, b, f] of [[15, 80, 0], [90, 150, 0], [150, 174, 0], [174, 185, 0.05], [185, 199.4, 0.12]]) {
      L.mat('stone', PIER, { flood: f });
      for (let i = 0; i <= 8; i++) fin(L, k, i * 2.4 - 9.6, i % 8 ? 0.95 : 1.2, a, b, D, D + 0.46);
    }
    // corners: a dark brick band at every floor
    L.mat('stone', GREY);
    for (let f = 4; f < 50; f++) {
      const y = f * 3.75;
      if (y > 79 && y < 91) continue;
      for (const [a, b] of [[-X, -10.2], [10.2, X]])
        L.quad(at(k, a, y - 0.4, D + 0.12), at(k, b, y - 0.4, D + 0.12), at(k, b, y + 0.4, D + 0.12), at(k, a, y + 0.4, D + 0.12));
    }
  }
}
// 31st floor: a line of cars in dark brick, their hubcaps in steel
function frieze(L) {
  const P = L.rect(0, 0, 39.4, 29.3);
  L.facade('deco', WHITE, { seed: 11 }).prism(P, 80, 84.4, { base: 0, top: 236, roof: false });
  L.facade('blank', PIER, { flood: 0.08, seed: 40 }).prism(P, 84.4, 90, { roof: [104, 102, 98] });
  coping(L, P, 90);
  for (let k = 0; k < 4; k++) {
    const X = k % 2 ? 19.7 : 14.65,
      D = k % 2 ? 14.65 : 19.7,
      n = Math.round((2 * X - 5) / 5.2),
      w = (2 * X - 5) / n;
    for (let i = 0; i < n; i++) {
      const x = -X + 2.5 + (i + 0.5) * w,
        body = [[-2.3, 85.5], [2.3, 85.5], [2.3, 86.2], [1.9, 87.1], [0.95, 87.3], [0.7, 88.2], [-1.3, 88.2], [-1.6, 87.3], [-2.3, 86.9]];
      L.mat('stone', GREY);
      L.slab(at2(k, x - 3, D + 0.16), at2(k, x + 3, D + 0.16), 0.16, body.map(([a, b]) => [a + 3, b]), [], { back: false });
      L.mat('cable', STEEL, { flood: 0.25 });
      for (const s of [-1.35, 1.35]) hubcap(L, k, x + s, 85.95, D + 0.18, 0.78);
    }
    L.mat('stone', GREY);
    L.quad(at(k, -X, 84.3, D + 0.1), at(k, X, 84.3, D + 0.1), at(k, X, 84.9, D + 0.1), at(k, -X, 84.9, D + 0.1));
    L.quad(at(k, -X, 88.7, D + 0.1), at(k, X, 88.7, D + 0.1), at(k, X, 89.1, D + 0.1), at(k, -X, 89.1, D + 0.1));
  }
}
function farCrown(L) {
  for (let k = 0; k < 4; k++)
    TIERS.forEach((t, i) => {
      const B = band(t, i ? TIERS[i - 1] : TYMPANUM, i < 3 ? 8 : 6, i ? undefined : 200),
        { out, inn } = B,
        P = (p, z = t.d) => at(k, p[0], p[1], z);
      L.mat('cable', STEEL, { flood: 0.22, tint: 'cool' });
      for (let j = 0; j + 1 < out.length; j++) {
        L.quad(P(out[j]), P(out[j + 1]), P(inn[j + 1]), P(inn[j]));
        L.quad(P(out[j]), P(out[j], Math.abs(out[j][0])), P(out[j + 1], Math.abs(out[j + 1][0])), P(out[j + 1]));
      }
      if (!i) {
        L.facade('deco', GREY, { seed: 11 });
        L.B.base = 0;
        L.B.top = 232;
        L.quad(P([-6, 200], 14.3), P([6, 200], 14.3), P([6, 214], 14.3), P([-6, 214], 14.3));
        L.quad(P([-6, 214], 14.3), P([6, 214], 14.3), P([2.5, 221.5], 14.3), P([-2.5, 221.5], 14.3));
      }
      L.mat('glow', [186, 172, 140]);
      const n = Math.min(t.n, i < 2 ? 7 : 5),
        S = spread(B, Array.from({ length: n }, (_, j) => (j + 0.5) / n), i ? undefined : t.s - 2.5);
      for (const q of S.at) L.tri(...windowTri(q, Math.min(1.5, (S.len / n) * 0.36), 0.4, 0.6).map((p) => P(p, t.d + 0.25)));
    });
  needle(L, NEEDLE.filter((_, i) => i % 2 === 0 || i === 9), false);
}
