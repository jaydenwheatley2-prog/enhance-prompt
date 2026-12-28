// Citi Field, Flushing Meadows, Queens (opened 2009). Plan from the map's own outlines of the stadium and its field.
// Local axes are east and north. The land here cannot be dug out, so the playing field is a level plate just above it.
const O = [13020, 5230];
const M = (x, n) => [x - O[0], n - O[1]];
const FY = 1.5, // playing field
  CY = 8.5, // main concourse, behind the field-level seats
  R1 = 16.4; // roof of the brick building, floor of the promenade concourse
const BRICK = [164, 112, 84],
  LIME = [204, 192, 166],
  STEEL = [44, 50, 52],
  DARK = [24, 34, 32],
  SEATS = [
    [26, 74, 54],
    [34, 86, 62],
  ],
  TREAD = [92, 98, 94],
  GRASS = [
    [66, 104, 52],
    [77, 116, 60],
    [71, 110, 56],
    [84, 124, 65],
  ],
  DIRT = [150, 104, 70],
  ORANGE = [240, 110, 30],
  LIT = { flood: 1, tint: 'cool' },
  DIM = { flood: 0.55, tint: 'cool' };

landmark({
  name: 'Citi Field',
  at: O,
  yaw: 0,
  clear: [
    [
      [12876, 5298],
      [12912, 5205],
      [12954, 5086],
      [12962, 5072],
      [12980, 5066],
      [13004, 5074],
      [13150, 5207],
      [13156, 5222],
      [13098, 5364],
      [13066, 5352],
      [13010, 5346],
      [12930, 5316],
      [12900, 5305],
    ],
  ],
  ground: 2.6,
  top: 56,
  look: 14,
  range: 1700,
  build(L) {
    const S = stations();
    field(L);
    bowl(L, S);
    porch(L);
    outside(L);
    rotunda(L);
    centre(L);
    bridge(L);
    towers(L, S);
    for (const [x, n, r] of [
      [13008, 5205, 42],
      [12990, 5250, 44],
      [13050, 5250, 44],
      [13022, 5280, 40],
    ])
      L.light(...M(x, n), r, [0.95, 1, 1.05]);
    for (const [x, n, r] of [
      [12972, 5066, 20],
      [12990, 5068, 20],
      [12945, 5105, 16],
      [13030, 5100, 16],
      [13080, 5145, 16],
      [13125, 5185, 16],
      [13155, 5235, 16],
      [13130, 5290, 16],
    ])
      L.light(...M(x, n), r, [1, 0.82, 0.55]);
  },
  far(L) {
    distant(L, stations());
  },
});

// ---------- plan ----------
const RAD = Math.PI / 180;
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// diamond coordinates: p metres along the first-base line, q along the third-base line. The map's infield fixes the turn
const HOME = M(13002.4, 5184.7),
  FB = 31.7 * RAD;
const D2 = (p, q) => [HOME[0] + p * Math.cos(FB) - q * Math.sin(FB), HOME[1] + p * Math.sin(FB) + q * Math.cos(FB)];
// fence from the left-field corner to the right-field corner
const FENCE = [
  [12948.6, 5270],
  [12961.6, 5286],
  [12986, 5294.8],
  [13003, 5301],
  [13022.4, 5307.8],
  [13039.6, 5303.6],
  [13067.4, 5275.6],
  [13077.5, 5269.5],
  [13085, 5247],
  [13089, 5235.8],
].map((p) => M(...p));

// the seating bowl, from left-centre field round home plate to the right-field corner: front edge, back edge, height of the first row
function stations() {
  const T = [
    [13003, 5301, 12990.5, 5335, 4.3],
    [12982, 5293.3, 12969.5, 5327, 4.3],
    [12961.6, 5286, 12941, 5316, 4.3],
    [12955, 5278, 12921.5, 5299, 4.3],
    [12948.6, 5270, 12913.5, 5270, 4.1],
    [12958, 5255, 12914, 5243, 2.8],
    [12967.4, 5239.8, 12914.2, 5222, 2.5],
    [12968.2, 5217.6, 12914.6, 5203, 2.5],
    [12974.2, 5202, 12922, 5182, 2.5],
    [12980.2, 5186.2, 12934.4, 5159, 2.5],
    [12984.8, 5179.2, 12947.4, 5141.2, 2.5],
    [12992.2, 5173.6, 12965.8, 5128.2, 2.5],
    [12998.2, 5172, 12987.2, 5119.6, 2.5],
    [13006.2, 5170.6, 13009.6, 5117.8, 2.5],
    [13013.6, 5171.6, 13031.8, 5122, 2.5],
    [13018.2, 5173, 13053, 5131.6, 2.5],
    [13023, 5176, 13066, 5143, 2.5],
    [13035.5, 5187, 13078, 5153.5, 2.5],
    [13046.4, 5196.4, 13089.6, 5163.8, 2.5],
    [13058.8, 5217, 13101, 5185, 2.5],
    [13074, 5226.4, 13108, 5199, 2.5],
    [13089, 5235.8, 13111.6, 5205.8, 2.7],
    [13089.4, 5236.2, 13120, 5225, 2.9],
    [13089.7, 5236.7, 13117.7, 5244.2, 4.1],
  ];
  // rows in the top tier, bay by bay: tall behind the infield, stepping down to the corners
  const up = [0, 0, 0, 0, 8, 16, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 16, 10, 0, 0, 0];
  return T.map(([x, n, bx, bn, ys], i) => {
    const D = Math.hypot(bx - x, bn - n),
      k = Math.max(0, Math.min(1, (D - 35) / 18)),
      ft = 17 + 5 * k;
    return { f: M(x, n), e: [(bx - x) / D, (bn - n) / D], D, ys, ft, cb: ft + 8.5, mf: ft - 5, sb: ft + 5.2, pf: ft + 1, d0: ft + 9.3, up: up[i], i };
  });
}
const at = (s, d, y) => [s.f[0] + s.e[0] * d, s.f[1] + s.e[1] * d, y];
const topY = (rows) => 25.6 + rows * 0.53;
const topD = (s, rows) => s.d0 + rows * 0.85;
// a band of the bowl between two stations, from [d, y] to [d, y] at each. Faces up and in
const strip = (L, A, B, a0, a1, b0 = a0, b1 = a1) => L.quad(at(A, ...a0), at(A, ...a1), at(B, ...b1), at(B, ...b0));
// an upright face between two plan points, p on the left as you look at it
const face = (L, p, q, y0, y1) => L.quad([p[0], p[1], y0], [q[0], q[1], y0], [q[0], q[1], y1], [p[0], p[1], y1]);

// ---------- field ----------
function clipBox(P, x0, y0, x1, y1) {
  for (const [ax, s, k] of [
    [0, 1, x0],
    [0, -1, -x1],
    [1, 1, y0],
    [1, -1, -y1],
  ]) {
    const R = [];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        da = a[ax] * s - k,
        db = b[ax] * s - k;
      if (da >= 0) R.push(a);
      if (da >= 0 !== db >= 0) R.push(mix(a, b, da / (da - db)));
    });
    P = R;
    if (P.length < 3) return [];
  }
  return P;
}
const area = (p) => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) / 2;
// polygon with a hole, joined into one ring by a cut between the nearest corners
function holed(out, hole) {
  if (area(out) < 0) out = out.slice().reverse();
  if (area(hole) > 0) hole = hole.slice().reverse();
  let m = 1e9,
    I = 0,
    J = 0;
  out.forEach((a, i) => hole.forEach((b, j) => dist(a, b) < m && ((m = dist(a, b)), (I = i), (J = j))));
  return [...out.slice(0, I + 1), ...hole.slice(J), ...hole.slice(0, J + 1), ...out.slice(I)];
}
const inset = (P, d) => {
  const n = P.length,
    s = area(P) > 0 ? 1 : -1;
  return P.map((b, i) => {
    const a = P[(i + n - 1) % n],
      c = P[(i + 1) % n],
      u = [(b[0] - a[0]) / dist(a, b), (b[1] - a[1]) / dist(a, b)],
      w = [(c[0] - b[0]) / dist(b, c), (c[1] - b[1]) / dist(b, c)],
      N = [-(u[1] + w[1]) * s, (u[0] + w[0]) * s],
      k = d / Math.max(0.6, (N[0] * -u[1] + N[1] * u[0]) * s);
    return [b[0] + N[0] * k, b[1] + N[1] * k];
  });
};
const toPQ = ([u, v]) => {
  const a = u - HOME[0],
    b = v - HOME[1];
  return [a * Math.cos(FB) + b * Math.sin(FB), -a * Math.sin(FB) + b * Math.cos(FB)];
};
function field(L) {
  const S = stations(),
    edge = [...FENCE, ...S.slice(5, 21).reverse().map((s) => s.f)], // clockwise from the left-field corner
    inner = inset(edge, 4.4),
    level = (poly, y) => L.flat(poly, y, 'same');
  L.mat('awning', DIRT, LIT);
  edge.forEach((a, i) => {
    const j = (i + 1) % edge.length;
    L.quad([...inner[j], FY], [...inner[i], FY], [...a, FY], [...edge[j], FY]);
  });
  const arc = (cp, cq, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => [cp + r * Math.cos(a0 + ((a1 - a0) * k) / n), cq + r * Math.sin(a0 + ((a1 - a0) * k) / n)]);
  // bare earth: home circle, base paths and the arc behind the bases, 29 m from the pitcher's plate
  const m = 16.44 * Math.SQRT1_2,
    w = 1.5,
    t0 = Math.asin((-w - m) / 28.96),
    c0 = Math.asin(w / 4.1),
    skin = [...arc(m, m, 28.96, t0, Math.PI / 2 - t0, 18), ...arc(0, 0, 4.1, Math.PI / 2 + c0, 2 * Math.PI - c0, 14)];
  // the infield grass, cut round at every base
  const e = 1.2,
    B = 27.43,
    q = Math.asin(e / 4),
    H = Math.PI / 2,
    turf = [
      ...arc(0, 0, 4.1, H - q, q, 6),
      ...arc(B, 0, 4, Math.PI - q, H + q, 5),
      ...arc(B, B, 4, -H - q, -Math.PI + q, 5),
      ...arc(0, B, 4, -q, -H + q, 5),
    ];
  L.flat(holed(skin, turf).map((p) => D2(...p)), FY, 'same');
  // mown in squares along the foul lines
  const lawn = (P, g) => {
    const xs = P.map((p) => p[0]),
      ys = P.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / g); i * g < Math.max(...xs); i++)
      for (let j = Math.floor(Math.min(...ys) / g); j * g < Math.max(...ys); j++) {
        const c = clipBox(P, i * g, j * g, (i + 1) * g, (j + 1) * g);
        if (c.length < 3 || Math.abs(area(c)) < 0.02) continue;
        L.mat('awning', GRASS[(i & 1) + (j & 1) * 2], LIT);
        level(c.map((p) => D2(...p)), FY);
      }
  };
  lawn(holed(inner.map(toPQ), skin), 7.6);
  lawn(turf, 5.2);
  L.mat('awning', DIRT, LIT);
  L.lathe(...D2(m, m), [[FY + 0.02, 2.75], [FY + 0.25, 0.9], [FY + 0.26, 0]], 18);
  // chalk
  L.mat('awning', [250, 250, 246], LIT);
  const chalk = (p0, q0, p1, q1, y = FY + 0.05) => level([[p0, q0], [p1, q0], [p1, q1], [p0, q1]].map((p) => D2(...p)), y);
  chalk(0.5, -0.1, 100.2, 0.1);
  chalk(-0.1, 0.5, 0.1, 101.6);
  L.box(...D2(m, m), 0.15, 0.62, FY + 0.2, FY + 0.32, FB - Math.PI / 4);
  for (const [a, b] of [[B, 0.2], [B, B], [0.2, B]]) L.box(...D2(a, b), 0.5, 0.5, FY, FY + 0.12, FB);
  level([[0, 0], [0.43, 0], [0.43, 0.3], [0.3, 0.43], [0, 0.43]].map((p) => D2(...p)), FY + 0.06);
  // foul poles are orange here
  for (const p of [D2(100.4, 0), D2(0, 101.9)]) {
    L.mat('metal', ORANGE, { flood: 0.8 });
    L.rod([...p, FY], [...p, FY + 15], 0.16, 8);
    const g = Math.atan2(p[1] - HOME[1], p[0] - HOME[0]) + (p[0] > 0 ? 1 : -1) * 1.5708;
    for (let k = 0; k < 6; k++) L.beam([...p, FY + 4 + k * 2.1], [p[0] + Math.cos(g) * 0.9, p[1] + Math.sin(g) * 0.9, FY + 4 + k * 2.1], 0.05);
    L.beam([p[0] + Math.cos(g) * 0.9, p[1] + Math.sin(g) * 0.9, FY + 4], [p[0] + Math.cos(g) * 0.9, p[1] + Math.sin(g) * 0.9, FY + 14.5], 0.05);
  }
  // outfield wall with its orange line and distances in feet
  FENCE.slice(1).forEach((b, i) => {
    const a = FENCE[i],
      l = dist(a, b),
      n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l],
      o = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
    L.mat('awning', [20, 32, 40], DIM);
    L.slab(a, b, 0.4, [[0, FY - 0.6], [l, FY - 0.6], [l, FY + 2.5], [0, FY + 2.5]]);
    L.mat('awning', ORANGE, LIT);
    L.slab(o(a, 0.05), o(b, 0.05), 0.5, [[0, FY + 2.4], [l, FY + 2.4], [l, FY + 2.56], [0, FY + 2.56]]);
  });
  L.mat('awning', [244, 244, 240], LIT);
  for (const [t, deg] of [['335', 87], ['370', 66], ['408', 45], ['380', 24], ['330', 3]]) {
    const r = [Math.cos(FB + deg * RAD), Math.sin(FB + deg * RAD)];
    FENCE.slice(1).forEach((b, i) => {
      const a = FENCE[i],
        d = [b[0] - a[0], b[1] - a[1]],
        k = d[0] * r[1] - d[1] * r[0],
        s = ((HOME[0] - a[0]) * r[1] - (HOME[1] - a[1]) * r[0]) / k,
        l = Math.hypot(...d);
      if (s < 0 || s >= 1) return;
      const c = [a[0] + d[0] * s, a[1] + d[1] * s],
        g = L.textWidth(t, 1.2) / 2;
      L.text(t, [c[0] - (d[0] / l) * g + (d[1] / l) * 0.1, c[1] - (d[1] / l) * g - (d[0] / l) * 0.1, FY + 0.7], Math.atan2(d[1], d[0]), 1.2, 0.08);
    });
  }
}

// ---------- seats ----------
// n rows between two stations: a green slope of seat backs, then a grey tread. o.a, o.b = [d, y, depth of a row, rise of a row]
function tier(L, A, B, n, a, b, aisle = 9) {
  for (let r = 0; r < n; r++) {
    const p = (o, k, x = 0) => [o[0] + (r + k) * o[2], o[1] + r * o[3] + x];
    L.mat('awning', SEATS[r & 1], DIM);
    strip(L, A, B, p(a, 0), p(a, 0.6, a[3] + 0.14), p(b, 0), p(b, 0.6, b[3] + 0.14));
    L.mat('awning', TREAD, DIM);
    strip(L, A, B, p(a, 0.6, a[3] + 0.14), p(a, 1, a[3]), p(b, 0.6, b[3] + 0.14), p(b, 1, b[3]));
  }
  // stairs
  const lo = [at(A, a[0], a[1] + 0.3), at(B, b[0], b[1] + 0.3)],
    hi = [at(A, a[0] + n * a[2], a[1] + n * a[3] + 0.3), at(B, b[0] + n * b[2], b[1] + n * b[3] + 0.3)],
    l = dist(...hi),
    m = Math.max(1, Math.round(l / aisle)),
    g = [((hi[1][0] - hi[0][0]) / l) * 0.6, ((hi[1][1] - hi[0][1]) / l) * 0.6];
  if (dist(...lo) < 3) return;
  L.mat('awning', [168, 166, 156], DIM);
  for (let k = 0; k < m; k++) {
    const t = (k + 0.5) / m,
      p = mix(...lo, t),
      q = mix(...hi, t),
      s = (v, d) => [v[0] + g[0] * d, v[1] + g[1] * d, v[2]];
    L.quad(s(p, -1), s(q, -1), s(q, 1), s(p, 1));
  }
}
// front edge of a balcony with a long narrow screen of abstract colour on it
function ribbon(L, A, B, da, db, y0, y1, seed) {
  L.mat('metal', DARK);
  face(L, at(B, db), at(A, da), y0, y1);
  L.mat('led', [255, 255, 255], { base: y0 + 0.5, top: y1 - 0.35, seed });
  face(L, at(B, db - 0.08), at(A, da - 0.08), y0 + 0.5, y1 - 0.35);
}
// warm bays of the concourse seen under a balcony
function stalls(L, A, B, da, db, y, h) {
  const p = at(B, db),
    q = at(A, da),
    m = Math.max(1, Math.round(dist(p, q) / 6.5));
  L.mat('concrete', [84, 82, 76]);
  face(L, p, q, y, y + h);
  const a = at(B, db - 0.08),
    b = at(A, da - 0.08);
  for (let k = 0; k < m; k++) {
    L.mat('glow', k % 3 ? [98, 70, 40] : [74, 84, 84]);
    face(L, mix(a, b, (k + 0.14) / m), mix(a, b, (k + 0.86) / m), y + 0.9, y + h - 0.5);
  }
}
function bowl(L, S) {
  const UN = [82, 84, 80];
  for (let i = 0; i + 1 < S.length; i++) {
    const A = S[i],
      B = S[i + 1],
      up = A.up,
      hi = up ? R1 : 20.6;
    // wall in front of the first row, then the field-level seats
    L.mat('awning', [18, 48, 38], DIM);
    L.quad(at(B, 0, FY), at(A, 0, FY), at(A, 0, A.ys + 0.4), at(B, 0, B.ys + 0.4));
    tier(L, A, B, 24, [0.4, A.ys, A.ft / 24, (CY - A.ys) / 24], [0.4, B.ys, B.ft / 24, (CY - B.ys) / 24]);
    L.mat('concrete', [104, 104, 98]);
    strip(L, A, B, [A.ft + 0.4, CY], [A.cb, CY], [B.ft + 0.4, CY], [B.cb, CY]);
    stalls(L, A, B, A.cb, B.cb, CY, 3.5);
    // middle tier
    L.mat('concrete', UN);
    strip(L, A, B, [A.mf, 11.6], [A.cb, 11.9], [B.mf, 11.6], [B.cb, 11.9]);
    ribbon(L, A, B, A.mf, B.mf, 11.6, 13.3, 20 + i * 5);
    tier(L, A, B, 10, [A.mf + 0.4, 12.7, 0.98, 0.46], [B.mf + 0.4, 12.7, 0.98, 0.46]);
    // suites
    L.mat('concrete', [70, 74, 72], { base: 0, top: 40 });
    L.facade('modern', [120, 116, 106], { seed: 90 + i });
    face(L, at(B, B.sb), at(A, A.sb), 17.2, up ? 21.7 : 20.6);
    L.mat('concrete', [112, 108, 100]);
    strip(L, A, B, [A.sb, hi], [A.D, hi], [B.sb, hi], [B.D, hi]);
    if (i < 7 || i > 20) {
      L.mat('brick', BRICK, { flood: 0.35, base: 0, top: 26 });
      face(L, at(A, A.D), at(B, B.D), 0, hi + 1);
    }
    if (!up) continue;
    // promenade: a shallow lower part, a walkway, and the steep top tier
    const ya = topY(up),
      ta = topD(A, up),
      tb = topD(B, up);
    L.mat('concrete', UN);
    strip(L, A, B, [A.pf, 19.6], [A.d0, 23.7], [B.pf, 19.6], [B.d0, 23.7]);
    strip(L, A, B, [A.d0, 23.7], [ta, ya - 1.3], [B.d0, 23.7], [tb, ya - 1.3]);
    ribbon(L, A, B, A.pf, B.pf, 19.6, 21.7, 60 + i * 7);
    tier(L, A, B, 7, [A.pf + 0.4, 21.1, 0.93, 0.486], [B.pf + 0.4, 21.1, 0.93, 0.486]);
    L.mat('concrete', [120, 118, 110]);
    strip(L, A, B, [A.pf + 6.9, 24.5], [A.d0, 24.5], [B.pf + 6.9, 24.5], [B.d0, 24.5]);
    L.mat('concrete', [70, 78, 74]);
    face(L, at(B, B.d0), at(A, A.d0), 24.5, 25.9);
    tier(L, A, B, up, [A.d0, 25.6, 0.85, 0.53], [B.d0, 25.6, 0.85, 0.53]);
    // mouths of the tunnels up from the concourse
    const w = dist(at(A, A.d0), at(B, B.d0)),
      m = Math.max(1, Math.round(w / 15));
    for (let k = 0; k < m; k++) {
      const t = (k + 0.5) / m,
        g = Math.atan2(B.f[1] + B.e[1] * B.d0 - A.f[1] - A.e[1] * A.d0, B.f[0] + B.e[0] * B.d0 - A.f[0] - A.e[0] * A.d0),
        c = mix(at(A, A.d0 + 1.4), at(B, B.d0 + 1.4), t),
        c2 = mix(at(A, A.d0 - 0.06), at(B, B.d0 - 0.06), t);
      L.mat('concrete', [128, 126, 118]);
      L.box(c[0], c[1], 3.4, 2.8, 24.5, 28.2, g);
      L.mat('concrete', [16, 18, 18]);
      L.box(c2[0], c2[1], 2.2, 0.12, 24.5, 27.2, g);
    }
    // back rail and the steel panels that close the top
    L.mat('metal', STEEL);
    strip(L, A, B, [ta, ya], [ta + 1, ya], [tb, ya], [tb + 1, ya]);
    face(L, at(A, ta + 1), at(B, tb + 1), ya - 3.4, ya + 1.3);
  }
  L.mat('metal', STEEL);
  // steps between bays with more and fewer rows, and the open ends of the top deck
  const side = (s, r0, r1) => {
    const d0 = topD(s, r0),
      d1 = topD(s, r1);
    L.quad(at(s, d0, topY(r0) - 1.3), at(s, d1 + 1, topY(r1) - 1.3), at(s, d1 + 1, topY(r1) + 1.3), at(s, d0, topY(r0) + 1.3));
  };
  for (let i = 4; i < 22; i++) {
    const a = S[i - 1].up,
      b = S[i].up;
    if (a !== b) side(S[i], Math.min(a, b), Math.max(a, b));
    if (!a !== !b) L.quad(at(S[i], S[i].pf, 19.6), at(S[i], S[i].d0, 23.7), at(S[i], S[i].d0, 26.4), at(S[i], S[i].pf, 22.1));
  }
  const Z = S[0];
  L.mat('brick', BRICK, { flood: 0.3, base: 0, top: 26 });
  L.quad(at(Z, 0, FY), at(Z, Z.ft, FY), at(Z, Z.ft, CY + 0.9), at(Z, 0, Z.ys + 0.9));
  L.quad(at(Z, Z.cb, FY), at(Z, Z.D, FY), at(Z, Z.D, 21.6), at(Z, Z.cb, 21.6));
  L.mat('metal', STEEL);
  L.quad(at(Z, Z.mf, 11.6), at(Z, Z.cb, 11.6), at(Z, Z.cb, 18.6), at(Z, Z.mf, 13.6));
  frames(L, S);
  // dugouts
  for (const i of [8, 16]) {
    const A = S[i],
      B = S[i + 1],
      a = mix(at(A, -3), at(B, -3), 0.08),
      b = mix(at(A, -3), at(B, -3), 0.92),
      c = mix(at(A, 0), at(B, 0), 0.92),
      d = mix(at(A, 0), at(B, 0), 0.08),
      r = (p, y) => [p[0], p[1], y];
    L.mat('awning', [22, 60, 46], DIM);
    L.quad(r(a, 3), r(d, 3.2), r(c, 3.2), r(b, 3));
    face(L, b, a, 2.75, 3);
    L.mat('concrete', [22, 24, 24]);
    face(L, mix(b, c, 0.25), mix(a, d, 0.25), FY, 2.75);
    face(L, a, d, FY, 3);
    face(L, c, b, FY, 3);
    L.mat('metal', [120, 126, 124]);
    for (let k = 0; k < 6; k++) L.beam(r(mix(a, b, k / 5), FY), r(mix(a, b, k / 5), 2.8), 0.05);
    L.beam(r(a, FY + 0.9), r(b, FY + 0.9), 0.04);
  }
}
// exposed steel under and behind the top deck, and the thin roof over its last rows
function frames(L, S) {
  let prev = null;
  for (let i = 4; i < 21; i++) {
    const A = S[i],
      B = S[i + 1],
      up = A.up,
      wide = dist(at(A, A.D), at(B, B.D)),
      m = Math.max(1, Math.round(wide / 9));
    for (let k = 0; k <= (i === 20 ? m : m - 1); k++) {
      const t = k / m,
        P = (da, db, y) => mix(at(A, da, y), at(B, db, y), t),
        ya = topY(up),
        ta = topD(A, up),
        tb = topD(B, up),
        q = (d, y) => P(ta + d, tb + d, y),
        run = Math.min(12, up * 0.8);
      const under = (d) => ya - 1.5 + d * 0.6235;
      L.mat('steel', STEEL);
      L.beam(q(-0.6, R1), q(-0.6, ya - 1.7), 0.26);
      L.beam(q(-run, R1), q(-run, under(-run)), 0.26);
      L.beam(P(A.pf + 0.6, B.pf + 0.6, 19.7), P(A.d0, B.d0, 23.5), 0.24);
      L.beam(P(A.d0, B.d0, 23.5), q(0.8, ya - 1.5), 0.28);
      L.beam(q(-run, R1 + 0.4), q(-0.6, ya - 2.2), 0.15);
      if (up > 12) L.beam(q(-0.6, R1 + 0.4), q(-run, under(-run) - 0.4), 0.15);
      const now = { a: q(-0.6, R1 + (ya - R1) * 0.48), b: q(0.7, ya - 3.4), c: q(-0.6, R1 + 0.3), up };
      if (prev) {
        L.beam(prev.b, now.b, 0.18);
        L.beam(prev.a, now.a, 0.16);
        if (prev.up === up) L.beam(k & 1 ? prev.c : prev.a, k & 1 ? now.a : now.c, 0.1);
      }
      prev = now;
      if (up > 20) {
        L.beam(q(0.6, ya), q(0.6, ya + 4.7), 0.16);
        L.beam(q(0.6, ya + 1.4), q(-6, ya + 5.5), 0.11);
      }
    }
    if (up > 20) {
      const y = topY(up),
        a = topD(A, up),
        b = topD(B, up);
      L.mat('metal', [178, 180, 176]);
      strip(L, A, B, [a - 6.4, y + 6.1], [a + 1.4, y + 4.9], [b - 6.4, y + 6.1], [b + 1.4, y + 4.9]);
      L.mat('metal', [96, 102, 102]);
      strip(L, A, B, [a - 6.4, y + 5.7], [a + 1.4, y + 4.6], [b - 6.4, y + 5.7], [b + 1.4, y + 4.6]);
      face(L, at(B, b - 6.4), at(A, a - 6.4), y + 5.7, y + 6.1);
      face(L, at(A, a + 1.4), at(B, b + 1.4), y + 4.6, y + 4.9);
    }
  }
}
// the right-field porch: one steep tier hung out over the wall, under a steel roof
function porch(L) {
  const e = [0.937, 0.349],
    A = { f: M(13089.4, 5236.9), e },
    B = { f: M(13077.9, 5266.4), e };
  L.mat('concrete', [104, 104, 98]);
  strip(L, A, B, [0.4, 4.1], [7, 4.1]);
  stalls(L, A, B, 7, 7, 4.1, 5.6);
  L.mat('concrete', [82, 84, 80]);
  strip(L, A, B, [-1.8, 9.7], [14.5, 10]);
  ribbon(L, A, B, -1.8, -1.8, 9.7, 11.5, 33);
  tier(L, A, B, 18, [-1.4, 10.9, 0.85, 0.5], [-1.4, 10.9, 0.85, 0.5]);
  L.mat('brick', BRICK, { flood: 0.3, base: 0, top: 26 });
  face(L, at(A, 15), at(B, 15), CY, 21.2);
  strip(L, A, B, [13.9, 20], [15, 20]);
  face(L, at(B, 15), at(A, 15), 20, 21.2);
  L.mat('metal', STEEL);
  for (const s of [A, B]) {
    L.quad(at(s, -1.8, 9.7), at(s, 15, 9.7), at(s, 15, 21.2), at(s, -1.8, 12));
    L.quad(at(s, 0.4, FY), at(s, 7, FY), at(s, 7, 9.7), at(s, 0.4, 9.7));
  }
  L.mat('metal', [150, 154, 150]);
  strip(L, A, B, [-0.5, 26.6], [16.5, 25]);
  L.mat('metal', [86, 92, 92]);
  strip(L, A, B, [-0.5, 26.3], [16.5, 24.7]);
  L.mat('steel', STEEL);
  const N = 6,
    q = (k, d, y) => mix(at(A, d, y), at(B, d, y), k / N);
  for (let k = 0; k <= N; k++) {
    L.beam(q(k, 14.6, CY), q(k, 14.6, 24.8), 0.22);
    L.beam(q(k, 14.6, 21), q(k, 2, 25.9), 0.14);
    L.beam(q(k, -0.4, 25), q(k, -0.4, 26.4), 0.1);
    if (k < N) {
      L.beam(q(k, -0.4, 25), q(k + 0.5, -0.4, 26.3), 0.09);
      L.beam(q(k + 0.5, -0.4, 26.3), q(k + 1, -0.4, 25), 0.09);
    }
  }
  L.beam(q(0, -0.4, 25), q(N, -0.4, 25), 0.14);
  L.beam(q(0, -0.4, 26.4), q(N, -0.4, 26.4), 0.14);
  // concourse behind it, level with the walkway
  L.mat('concrete', [112, 110, 104]);
  L.flat([at(A, 7), at(A, 24), M(13109, 5254), M(13100, 5277), at(B, 7)].map((p) => [p[0], p[1]]), CY, 'same');
}

// ---------- brick and limestone ----------
// a run of tall round arches from a to b, seen from outside with a on the left. h: top of the brick
function arcade(L, a, b, o) {
  const l = dist(a, b),
    n = o.n || Math.max(1, Math.round(l / (o.bay || 8.8))),
    w = l / n,
    d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    rot = Math.atan2(d[1], d[0]),
    P = (s, out) => [a[0] + d[0] * s + d[1] * out, a[1] + d[1] * s - d[0] * out],
    { h, yb = 6, aw = 5.8, ya = h - 2.8, dw = 5, door = yb - 1.1 } = o,
    lime = { flood: 0.6, base: 0, top: h + 4 },
    red = { flood: 0.5, base: 0, top: h + 6 },
    Q = (s, y, out) => [...P(s, out), y];
  const rail = (y0, y1, out, back = 0.3) => L.box(...P(l / 2, (out - back) / 2), l + (o.lap || 0), out + back, y0, y1, rot, true);
  // glazing set back behind the openings
  L.mat('concrete', STEEL, { base: 0, top: h + 6 });
  L.facade('glass', [92, 104, 100], { seed: o.seed || 12 });
  face(L, P(0, -0.75), P(l, -0.75), yb + 0.4, ya + 0.3);
  face(L, P(0, -0.75), P(l, -0.75), 0, door + 0.2);
  for (let k = 0; k < n; k++) {
    const A = P(k * w, 0),
      B = P((k + 1) * w, 0),
      c = (k + 0.5) * w,
      lo = Math.max(0.1, L.ground(...P(c, 1)) + 0.05),
      sp = ya - aw / 2;
    L.mat('stone', LIME, lime);
    L.slab(A, B, 0.8, [[0, 0], [w, 0], [w, yb], [0, yb]], [L.opening(w / 2, dw, lo, door, 'flat')], { back: false, base: 0 });
    L.mat('brick', BRICK, red);
    L.slab(A, B, 0.8, [[0, yb], [w, yb], [w, h], [0, h]], [L.opening(w / 2, aw, yb + 0.9, ya, 'round', 10)], { back: false, base: 0, top: h + 6 });
    // limestone ring, keystone and sill
    L.mat('stone', LIME, lime);
    for (let j = 0; j < 10; j++) {
      const g = (r, t) => Q(c + r * Math.cos((t * Math.PI) / 10), sp + r * Math.sin((t * Math.PI) / 10), 0.12);
      L.quad(g(aw / 2 - 0.05, j), g(aw / 2 + 0.55, j), g(aw / 2 + 0.55, j + 1), g(aw / 2 - 0.05, j + 1));
    }
    L.quad(Q(c - 0.35, ya - 0.2, 0.25), Q(c + 0.35, ya - 0.2, 0.25), Q(c + 0.55, ya + 1, 0.25), Q(c - 0.55, ya + 1, 0.25));
    L.box(...P(c, 0), aw + 0.9, 0.7, yb + 0.5, yb + 0.95, rot);
    // steel window bars
    L.mat('steel', STEEL);
    for (const x of [-aw / 6, aw / 6]) L.beam(Q(c + x, yb + 0.9, -0.5), Q(c + x, sp + aw * 0.47, -0.5), 0.11);
    L.beam(Q(c - aw / 2, sp, -0.5), Q(c + aw / 2, sp, -0.5), 0.14);
    L.beam(Q(c, lo, -0.5), Q(c, door, -0.5), 0.1);
  }
  for (let k = 0; k <= n; k++) {
    if (k === n && o.open) break;
    const c = P(Math.max(0.05, Math.min(l - 0.05, k * w)), 0.1);
    L.mat('brick', BRICK.map((v) => v * 0.93), red);
    L.box(...c, 1.5, 0.8, yb, h - 1.5, rot);
    L.mat('stone', LIME, lime);
    L.box(...c, 1.7, 1, 0, yb, rot);
    L.box(...c, 1.7, 1, h - 1.5, h, rot);
  }
  L.mat('stone', LIME, lime);
  rail(yb - 0.35, yb + 0.15, 0.22);
  rail(h, h + 0.35, 0.65);
  rail(h + 0.35, h + 1, 0.95, 0.5);
}
const WEST = [M(12881.6, 5297.4), M(12914.6, 5203.4), M(12957.4, 5091.4)],
  SOUTH = [M(12997.4, 5079.8), M(13142.2, 5210)],
  SEAVER = [M(13150.8, 5222), M(13095.8, 5357.8), M(13071.2, 5348)],
  RC = M(12981.8, 5100.6),
  RR = 25.8,
  RA = [200.7 * RAD, 306.9 * RAD];
const onArc = (a, r = RR) => [RC[0] + Math.cos(a) * r, RC[1] + Math.sin(a) * r];
function outside(L) {
  const S = stations(),
    back = (i) => at(S[i], S[i].D).slice(0, 2),
    plain = (pts, y0, y1) => {
      L.mat('brick', BRICK, { flood: 0.3, base: 0, top: 26 });
      for (let i = 0; i + 1 < pts.length; i++) face(L, pts[i], pts[i + 1], y0, y1);
    };
  // third-base side, first-base side, Seaver Way, and the back of the left-field stand
  arcade(L, WEST[0], WEST[1], { h: 11.4, yb: 5.6, aw: 4.4, ya: 10.2, dw: 4.4, bay: 8.4, seed: 31 });
  arcade(L, WEST[1], WEST[2], { h: R1, seed: 12 });
  arcade(L, SOUTH[0], SOUTH[1], { h: R1, seed: 47 });
  arcade(L, SEAVER[0], SEAVER[1], { h: 13.6, yb: 5.6, aw: 5.2, ya: 12, dw: 4.8, seed: 63 });
  arcade(L, SEAVER[1], SEAVER[2], { h: 13.6, yb: 5.6, aw: 5.2, ya: 12, dw: 4.8, seed: 63 });
  arcade(L, M(13006.8, 5341.8), M(12933, 5313), { h: R1, seed: 80 });
  arcade(L, M(12933, 5313), M(12913, 5286), { h: R1, seed: 81 });
  // roofs
  L.mat('concrete', [118, 112, 102]);
  L.flat([WEST[1], WEST[2], onArc(4, 24), SOUTH[0], back(15), back(14), back(13), back(12), back(11), back(10), back(9), back(8)], R1, 'same');
  L.flat([back(18), SOUTH[1], back(21), back(20), back(19)], R1, 'same');
  L.flat([WEST[0], WEST[1], M(12913.6, 5243), M(12913, 5286), M(12923.8, 5301.4), M(12898.8, 5291.6), M(12894.4, 5301.8)], 11.4, 'same');
  L.flat([back(0), M(13006.8, 5341.8), M(12933, 5313), M(12913, 5286), back(4), back(3), back(2), back(1)], R1, 'same');
  const inn = [SEAVER[2], M(13099.8, 5276.8), M(13109, 5254), M(13118, 5244.4), M(13120.3, 5225), back(21), SOUTH[1]];
  const cor = [SOUTH[1], M(13140.2, 5216), M(13150.4, 5220.2), SEAVER[0]];
  L.flat([...cor, SEAVER[1], ...inn.slice(0, -1)], 13.6, 'same');
  plain([M(12923.8, 5301.4), M(12898.8, 5291.6), M(12894.4, 5301.8), WEST[0]], 0, 12.4);
  plain(cor, 0, 14.6);
  plain([SOUTH[1], back(21)], 13.6, R1 + 1);
  plain([M(13118, 5244.4), M(13120.3, 5225), back(21)], 13.6, 14.6);
  L.mat('concrete', BRICK, { base: 0, top: 30 });
  L.facade('industrial', BRICK, { seed: 21 });
  for (let i = 0; i < 3; i++) face(L, inn[i], inn[i + 1], 0, 14.6);
  // machinery on the roofs
  L.mat('metal', [132, 134, 130]);
  for (const [x, n, a, b, h, r] of [
    [12950, 5128, 14, 7, 3.2, -1.2],
    [12968, 5118, 9, 6, 2.6, 0.2],
    [13006, 5104, 12, 6, 3, 0.73],
    [13024, 5114, 9, 6, 2.4, 0.73],
    [12931, 5168, 10, 5, 2.4, -1.2],
    [13122, 5200, 9, 5, 2.4, 0.73],
  ])
    L.box(...M(x, n), a, b, R1, R1 + h, r);
  for (const [x, n, a, b] of [[13128, 5240, 14, 8], [13094, 5328, 16, 7]]) L.box(...M(x, n), a, b, 13.6, 16.6, 1.95);
}
function rotunda(L) {
  const n = 7,
    st = (RA[1] - RA[0]) / n;
  for (let k = 0; k < n; k++) arcade(L, onArc(RA[0] + k * st), onArc(RA[0] + (k + 1) * st), { n: 1, h: 21, yb: 6.6, aw: 4.9, ya: 18.3, dw: 4.5, door: 5.2, seed: 12, lap: 0.12, open: k < n - 1 });
  L.mat('brick', BRICK, { flood: 0.5, base: 0, top: 30 });
  L.prism(L.ring(...RC, RR - 0.6, 40), R1 - 0.2, 24.2, { roof: [124, 118, 108], base: 0, top: 30 });
  L.mat('stone', LIME, { flood: 0.6, base: 0, top: 30 });
  L.lathe(...RC, [[24.2, RR - 0.9], [24.2, RR], [24.9, RR + 0.15], [24.9, RR - 0.9], [24.2, RR - 0.9]], 40, { smooth: false });
  // low roof light
  L.mat('steel', STEEL);
  L.cyl(...RC, 9, 24.2, 25.6, 24);
  L.mat('metal', [150, 172, 176], { flood: 0.4, tint: 'warm' });
  L.dome(...RC, 8.6, 25.6, 1.8, 24, 3);
  // flat steel canopy over the doors
  L.mat('metal', STEEL);
  L.lathe(...RC, [[5.4, RR + 0.2], [5.4, RR + 3.9], [5.9, RR + 3.9], [5.95, RR + 0.2]], 21, { arc: RA, smooth: false });
  for (let k = 0; k <= n; k++) {
    const p = onArc(RA[0] + (RA[1] - RA[0]) * (0.02 + (k / n) * 0.96), RR + 3.5);
    L.rod([...p, 0], [...p, 5.4], 0.13, 6);
  }
  L.mat('glow', [255, 214, 150]);
  for (let k = 0; k < n * 2; k++) {
    const p = onArc(RA[0] + (k + 0.5) * (st / 2), RR + 2.4);
    L.quad([p[0] - 0.25, p[1] - 0.25, 5.36], [p[0] - 0.25, p[1] + 0.25, 5.36], [p[0] + 0.25, p[1] + 0.25, 5.36], [p[0] + 0.25, p[1] - 0.25, 5.36]);
  }
  // the building's name, letter by letter round the curve
  const s = 'CITI FIELD',
    h = 2.1,
    step = (5.6 / 6) * h,
    mid = (RA[0] + RA[1]) / 2;
  L.mat('glow', [206, 220, 255]);
  [...s].forEach((c, i) => {
    const a = mid + ((i - (s.length - 1) / 2) * step) / (RR + 0.5),
      p = onArc(a, RR + 0.45),
      g = a + Math.PI / 2;
    L.text(c, [p[0] - Math.cos(g) * step * 0.36, p[1] - Math.sin(g) * step * 0.36, 22], g, h, 0.13);
  });
}

// ---------- beyond the outfield ----------
// a board on legs, facing the field. p, q: left and right ends as you look at it. cells: [from, to, y0, y1, seed] in shares of the board
function screen(L, p, q, y0, y1, foot, cells) {
  const l = dist(p, q),
    d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
    P = (s, back) => [p[0] + d[0] * s - d[1] * back, p[1] + d[1] * s + d[0] * back];
  L.mat('metal', [30, 38, 40]);
  L.slab(p, q, 1.4, [[0, y0], [l, y0], [l, y1], [0, y1]]);
  for (const [a, b, c, e, seed] of cells) {
    const u = y0 + (y1 - y0) * c,
      w = y0 + (y1 - y0) * e;
    if (seed) L.mat('led', [255, 255, 255], { base: u, top: w, seed });
    else L.mat('glow', [92, 74, 34]);
    face(L, P(l * a, -0.1), P(l * b, -0.1), u, w);
  }
  L.mat('steel', STEEL);
  const n = Math.max(2, Math.round(l / 8));
  for (let k = 0; k <= n; k++) {
    const s = 0.6 + ((l - 1.2) * k) / n,
      e = 0.6 + ((l - 1.2) * (k + 1)) / n;
    L.beam([...P(s, 0.9), foot], [...P(s, 0.9), y1], 0.24);
    L.beam([...P(s, 5), foot], [...P(s, 1.4), y0 + (y1 - y0) * 0.7], 0.18);
    if (k === n) break;
    L.beam([...P(s, 1.7), k & 1 ? foot : y0], [...P(e, 1.7), k & 1 ? y0 : foot], 0.13);
    L.beam([...P(s, 1.7), k & 1 ? y0 : y1], [...P(e, 1.7), k & 1 ? y1 : y0], 0.13);
  }
}
function centre(L) {
  // ground behind the fence, the dark wall the batter looks at, and the plaza behind that
  const eye = [M(13006, 5322.5), M(13058, 5309.7)];
  L.mat('awning', [30, 58, 34], DIM);
  L.flat([FENCE[3], FENCE[4], FENCE[5], eye[1], eye[0], M(12996.7, 5318)], FY, 'same');
  L.mat('awning', GRASS[0], DIM);
  L.flat([FENCE[5], FENCE[6], FENCE[7], M(13097, 5276), M(13084, 5312), eye[1]], FY, 'same');
  L.mat('awning', [14, 24, 22], { flood: 0.2, tint: 'cool' });
  face(L, eye[0], eye[1], FY, 12.6);
  face(L, eye[1], eye[0], CY, 12.6);
  face(L, M(12997, 5318), eye[0], FY, CY + 1);
  face(L, eye[1], M(13074, 5307.8), FY, CY + 1);
  face(L, M(13074, 5307.8), M(13085.8, 5311.8), FY, CY);
  const deck = [M(12997, 5318), ...eye, M(13074, 5307.8), M(13085.8, 5311.8), M(13074, 5319.2), M(13021.2, 5332.8), M(13006.8, 5341.8), M(12990.5, 5335)];
  L.mat('concrete', [134, 126, 114]);
  L.flat(deck, CY, 'same');
  L.mat('brick', BRICK, { flood: 0.4, base: 0, top: 20 });
  const ns = [M(13085.8, 5311.8), M(13074, 5319.2), M(13021.2, 5332.8), M(13006.8, 5341.8)];
  for (let i = 0; i < 3; i++) {
    const l = dist(ns[i], ns[i + 1]),
      m = Math.max(1, Math.round(l / 8.8));
    L.mat('brick', BRICK, { flood: 0.4, base: 0, top: 20 });
    L.wall(ns[i], ns[i + 1], 0, CY + 1.1, 0.7, Array.from({ length: m }, (_, k) => ({ c: ((k + 0.5) * l) / m, w: 5, y0: 1.2, y1: 6.8, kind: 'round', glass: [70, 52, 32] })));
  }
  // food stands on the plaza
  for (const [x, n, a] of [[13012, 5331, 9], [13062, 5317, 10]]) {
    L.mat('brick', BRICK, { flood: 0.3, base: 0, top: 20 });
    L.box(...M(x, n), a, 5, CY, CY + 3.6, -0.24);
  }
  // main board, with a smaller one over left field and one over right
  const d = [0.973, -0.232],
    ends = (x, n, w) => [M(x - d[0] * w, n - d[1] * w), M(x + d[0] * w, n + d[1] * w)];
  screen(L, ...ends(13037, 5321.5, 19), 15, 32, CY, [
    [0.2, 0.8, 0.24, 0.86, 24],
    [0.02, 0.18, 0.05, 0.47, 61],
    [0.02, 0.18, 0.52, 0.95, 97],
    [0.82, 0.98, 0.05, 0.47, 140],
    [0.82, 0.98, 0.52, 0.95, 178],
    [0.2, 0.8, 0.9, 0.97, 203],
    [0.22, 0.6, 0.13, 0.19, 0],
    [0.22, 0.6, 0.05, 0.11, 0],
    [0.64, 0.78, 0.05, 0.19, 222],
  ]);
  screen(L, M(12952, 5312.5), M(12977, 5322), 23, 32, 20.6, [[0.03, 0.62, 0.08, 0.92, 71], [0.65, 0.97, 0.08, 0.92, 160]]);
  screen(L, M(13082, 5318), M(13098, 5297), 19, 28, 13.6, [[0.03, 0.62, 0.08, 0.92, 112], [0.65, 0.97, 0.08, 0.92, 190]]);
  // the apple in its hat
  const c = M(13031.9, 5310);
  L.mat('awning', [20, 22, 26], DIM);
  L.lathe(...c, [[FY, 2.7], [FY + 2.9, 3.1], [FY + 2.9, 4.5], [FY + 3.15, 4.6], [FY + 3.15, 2.6]], 24, { smooth: false });
  L.mat('awning', [70, 74, 80], DIM);
  L.lathe(...c, [[FY + 2.2, 3.12], [FY + 2.85, 3.18]], 24);
  const y = FY + 2.7;
  L.mat('metal', [206, 22, 26], { flood: 0.9, tint: 'warm' });
  L.lathe(...c, [[y, 1.1], [y + 0.5, 1.75], [y + 1.4, 2.4], [y + 2.6, 2.75], [y + 3.7, 2.7], [y + 4.5, 2.2], [y + 4.9, 1.4], [y + 4.75, 0.6], [y + 4.4, 0]], 20);
  L.mat('wood', [84, 58, 36], { flood: 0.4 });
  L.rod([...c, y + 4.4], [c[0] + 0.3, c[1], y + 6], 0.14, 6);
  L.mat('awning', [60, 140, 50], LIT);
  L.quad([c[0] + 0.2, c[1], y + 5.1], [c[0] + 1.1, c[1] - 0.5, y + 5.4], [c[0] + 2.1, c[1], y + 6.1], [c[0] + 1, c[1] + 0.4, y + 6]);
  // bullpens
  L.mat('awning', DIRT, DIM);
  const bp = (s, o) => [mix(M(13046, 5304), M(13073, 5279), s)[0] + o * 0.68, mix(M(13046, 5304), M(13073, 5279), s)[1] + o * 0.73];
  for (const o of [0.6, 5.2]) L.flat([bp(0.08, o), bp(0.92, o), bp(0.92, o + 2.2), bp(0.08, o + 2.2)], FY + 0.05, 'same');
  L.mat('awning', [20, 32, 40], DIM);
  L.slab(bp(0, 3.9), bp(1, 3.9), 0.2, [[0, FY], [36.8, FY], [36.8, FY + 2], [0, FY + 2]]);
}
// brick piers and bowed steel trusses carry the walkway from right field to centre
function bridge(L) {
  const a = M(13093.6, 5274.6),
    b = M(13079.6, 5310.4),
    l = dist(a, b),
    d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    rot = Math.atan2(d[1], d[0]),
    P = (s, o, y) => [a[0] + d[0] * s - d[1] * o, a[1] + d[1] * s + d[0] * o, y],
    W = 4;
  L.mat('concrete', [150, 142, 130]);
  L.box(...P(l / 2, 0).slice(0, 2), l, W * 2, CY - 0.5, CY + 0.03, rot, true);
  const s0 = 3,
    s1 = l - 3,
    n = 8,
    G = [70, 78, 84],
    top = (k) => CY + 1.6 + 4.6 * Math.sin((k / n) * Math.PI);
  for (const o of [-W, W]) {
    L.mat('steel', G, { flood: 0.3 });
    L.beam(P(0, o, CY - 0.5), P(l, o, CY - 0.5), 0.42);
    for (let k = 0; k <= n; k++) {
      const s = s0 + ((s1 - s0) * k) / n,
        e = s0 + ((s1 - s0) * (k + 1)) / n;
      L.beam(P(s, o, CY), P(s, o, top(k)), 0.13);
      if (k === n) break;
      L.beam(P(s, o, top(k)), P(e, o, top(k + 1)), 0.24);
      L.beam(P(k < n / 2 ? e : s, o, CY), P(k < n / 2 ? s : e, o, top(k < n / 2 ? k : k + 1)), 0.1);
    }
    L.beam(P(0, o, CY + 1.1), P(l, o, CY + 1.1), 0.05);
    L.beam(P(0, o, CY + 0.6), P(l, o, CY + 0.6), 0.04);
    for (const s of [1.6, l - 1.6]) {
      const c = P(s, o, 0);
      L.mat('brick', BRICK, { flood: 0.5, base: 0, top: 20 });
      L.box(c[0], c[1], 2.4, 2.4, FY - 0.5, 13, rot);
      L.mat('stone', LIME, { flood: 0.6 });
      L.box(c[0], c[1], 2.9, 2.9, 13, 13.7, rot);
      L.box(c[0], c[1], 2.7, 2.7, CY - 0.6, CY + 0.2, rot);
      L.mat('glow', [255, 214, 150]);
      L.ball(c[0], c[1], 14.2, 0.42, 8);
    }
  }
}

// ---------- lights ----------
const TOWERS = [5.6, 7.7, 10.2, 13, 15.8, 18, 19.6];
function bank(L, p, y, foot, w, cheap) {
  // turned to a point just beyond the infield, tipped a little down
  const t = D2(22, 22),
    l = dist(p, t),
    g = [(t[0] - p[0]) / l, (t[1] - p[1]) / l],
    s = [g[1], -g[0]], // to the right of the direction it shines in
    P = (x, o, z) => [p[0] - s[0] * x + g[0] * o, p[1] - s[1] * x + g[1] * o, z],
    H = 5.6;
  if (cheap) {
    L.mat('glow', [236, 242, 255]);
    L.quad(P(-w / 2, 0.8, y), P(w / 2, 0.8, y), P(w / 2, -0.6, y + H), P(-w / 2, -0.6, y + H));
    return;
  }
  L.mat('metal', [38, 44, 46]);
  L.quad(P(-w / 2, 0.8, y), P(w / 2, 0.8, y), P(w / 2, -0.6, y + H), P(-w / 2, -0.6, y + H));
  L.quad(P(w / 2, 0.3, y), P(-w / 2, 0.3, y), P(-w / 2, -1.1, y + H), P(w / 2, -1.1, y + H));
  L.quad(P(-w / 2, -0.6, y + H), P(w / 2, -0.6, y + H), P(w / 2, -1.1, y + H), P(-w / 2, -1.1, y + H));
  L.mat('glow', [236, 242, 255]);
  const n = Math.round(w / 1.25);
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < n; k++) {
      const x = -w / 2 + ((k + 0.5) * w) / n,
        z = y + 0.35 + r * 1.32,
        o = (q) => 0.95 - (1.4 * (q - y)) / H;
      L.quad(P(x - 0.42, o(z), z), P(x + 0.42, o(z), z), P(x + 0.42, o(z + 0.9), z + 0.9), P(x - 0.42, o(z + 0.9), z + 0.9));
    }
  // lattice mast
  L.mat('steel', STEEL);
  const m = 1.7,
    N = Math.max(3, Math.round((y - foot) / 3.6)),
    z = (k) => foot + ((y - foot) * k) / N;
  for (const x of [-m, m]) for (const o of [-0.6, -2.4]) L.beam(P(x, o, foot), P(x, o, y + (o < -1 ? 2 : H - 0.6)), 0.15);
  for (let k = 0; k < N; k++) {
    const f = k & 1 ? 1 : -1;
    for (const o of [-0.6, -2.4]) L.beam(P(-m * f, o, z(k)), P(m * f, o, z(k + 1)), 0.08);
    for (const x of [-m, m]) L.beam(P(x, -0.6, z(k)), P(x, -2.4, z(k + 1)), 0.08);
    L.beam(P(-m, -0.6, z(k + 1)), P(m, -0.6, z(k + 1)), 0.08);
  }
  L.bead(...P(-w / 4, 1.2, y + 3)).bead(...P(w / 4, 1.2, y + 3));
}
function towers(L, S, cheap) {
  for (const t of TOWERS) {
    const i = Math.floor(t),
      up = S[i].up,
      A = S[i],
      B = S[i + 1],
      p = mix(at(A, topD(A, up) + 2.4), at(B, topD(B, up) + 2.4), t - i);
    bank(L, p.slice(0, 2), topY(up) + 9.5, R1, 13, cheap);
  }
  bank(L, M(12962, 5320), 37, 20.6, 11, cheap);
  bank(L, M(13104, 5290), 33, 13.6, 11, cheap);
}

// the stadium from kilometres away
function distant(L, S) {
  L.mat('awning', GRASS[1], LIT);
  L.flat([...FENCE, ...S.slice(5, 21).reverse().map((s) => s.f)], FY, 'same');
  for (let i = 0; i + 1 < S.length; i++) {
    const A = S[i],
      B = S[i + 1];
    L.mat('awning', SEATS[1], DIM);
    strip(L, A, B, [0, A.ys], [A.sb, 17.2], [0, B.ys], [B.sb, 17.2]);
    L.mat('concrete', [112, 108, 100]);
    strip(L, A, B, [A.sb, 19], [A.D, 19], [B.sb, 19], [B.D, 19]);
    L.mat('brick', BRICK, { flood: 0.4 });
    face(L, at(A, A.D), at(B, B.D), 0, 19);
    if (!A.up) continue;
    const y = topY(A.up),
      a = topD(A, A.up),
      b = topD(B, A.up);
    L.mat('awning', SEATS[1], DIM);
    strip(L, A, B, [A.pf, 21], [a, y], [B.pf, 21], [b, y]);
    L.mat('metal', STEEL);
    face(L, at(A, a), at(B, b), 19, y + 1.3);
    if (A.up < 20) continue;
    L.mat('metal', [178, 180, 176]);
    strip(L, A, B, [a - 6.4, y + 6.1], [a + 1.4, y + 4.9], [b - 6.4, y + 6.1], [b + 1.4, y + 4.9]);
  }
  L.mat('brick', BRICK, { flood: 0.5 });
  const back = (i) => at(S[i], S[i].D).slice(0, 2);
  L.prism([WEST[1], WEST[2], SOUTH[0], back(15), back(13), back(11), back(9)], 0, R1 + 1, { roof: [118, 112, 102] });
  L.prism([back(18), SOUTH[1], back(21), back(20)], 0, R1 + 1, { roof: [118, 112, 102] });
  L.prism([WEST[0], WEST[1], M(12913, 5286)], 0, 12.4, { roof: [118, 112, 102] });
  L.prism([SOUTH[1], SEAVER[0], SEAVER[1], SEAVER[2], M(13109, 5250), back(21)], 0, 14.6, { roof: [118, 112, 102] });
  L.prism(L.ring(...RC, RR, 16), 0, 24.5, { roof: [124, 118, 108] });
  L.mat('metal', [30, 38, 40]);
  L.slab(M(13018.5, 5326), M(13055.5, 5317), 1.4, [[0, CY], [38, CY], [38, 32], [0, 32]]);
  L.mat('led', [255, 255, 255], { base: 18, top: 30, seed: 24 });
  face(L, M(13021, 5325.1), M(13053, 5317.4), 18, 30);
  L.mat('metal', STEEL);
  towers(L, S, true);
}
