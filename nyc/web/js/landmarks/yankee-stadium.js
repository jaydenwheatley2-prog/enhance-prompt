// Yankee Stadium, 161st Street and River Avenue, the Bronx (opened 2009).
// Origin: home plate. u runs to centre field, v to the third-base side. Field dimensions are the published ones.
const FL = 0.4; // the grass. The real field lies below the street; the land here cannot be dug out, so the bowl stands on it
const FTM = 0.3048;
const LIMESTONE = [206, 196, 175],
  PRECAST = [196, 191, 180],
  SEAT = [27, 46, 104],
  NAVY = [17, 32, 78],
  WHITE = [236, 239, 243];

// outer wall from the map, counter-clockwise, gates left out. kind: 1 tall arches, 2 River Avenue side, 0 plain (hidden by a gate)
const WALL = [
  [6235, 13150.6, 1],
  [6263.4, 13153.8, 2],
  [6334, 13312.2, 0],
  [6327.2, 13315.6, 2],
  [6320.2, 13336.2, 0],
  [6324.8, 13346.2, 2],
  [6299.6, 13357.2, 2],
  [6308.6, 13377, 1],
  [6200.4, 13423.6, 1],
  [6187.6, 13418.6, 0],
  [6168, 13409.6, 1],
  [6152.2, 13393, 1],
  [6087.8, 13307.2, 1],
  [6080.4, 13295.2, 1],
  [6076.6, 13286.2, 1],
  [6073, 13270.2, 1],
  [6072.8, 13262.8, 0],
  [6077, 13237.4, 1],
  [6083.4, 13225, 1],
  [6094.8, 13210.6, 1],
  [6105.8, 13201.6, 1],
  [6123.6, 13192, 1],
  [6176.8, 13165.6, 1],
  [6201.4, 13157, 1],
  [6214, 13154.4, 0],
];
const GATES = [
  { a: [6066.2, 13261], b: [6072.4, 13236.2], h: 28, t: 'GATE 4', name: true },
  { a: [6213.4, 13150.4], b: [6234.8, 13148.2], h: 26, t: 'GATE 6' },
  { a: [6186, 13422.4], b: [6166.2, 13414.2], h: 26, t: 'GATE 2' },
];

landmark({
  name: 'Yankee Stadium',
  at: [6156.6, 13270.4],
  yaw: 0.245,
  clear: [WALL.map((w) => [w[0], w[1]])],
  ground: 8,
  top: 43,
  range: 1900,
  build(L) {
    const R = ring();
    field(L, R);
    stands(L, R);
    outfield(L, R);
    board(L);
    roofs(L, R);
    outside(L);
    L.light(-95, 0, 34, [1, 0.86, 0.62]).light(30, -139, 28, [1, 0.86, 0.62]).light(50, 146, 26, [1, 0.86, 0.62]);
  },
  far(L) {
    distant(L, ring());
  },
});

// ---------- plan: the edge of the field, counter-clockwise from centre field, with the way out from it at each point
const LEFT = 17, // where the grandstand hands over to the outfield seats, left and right
  RIGHT = 63,
  LAST = 80;
function spline(P, k) {
  const out = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i - 1] || P[i].map((v, j) => 2 * v - P[i + 1][j]),
      b = P[i],
      c = P[i + 1],
      d = P[i + 2] || c.map((v, j) => 2 * v - b[j]);
    for (let s = 0; s < k; s++) {
      const t = s / k;
      out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  out.push(P[P.length - 1]);
  return out;
}
function ring() {
  // fence: feet from home plate by degrees off the centre line
  const S = Math.SQRT1_2,
    fence = spline([[-45, 314], [-33, 349], [-21, 385], [-9, 404], [0, 408], [9, 406], [21, 399], [33, 359], [45, 318]].map(([a, r]) => [a, r * FTM]), 8),
    far = (deg) => {
      let i = 0;
      while (i < fence.length - 2 && fence[i + 1][0] < deg) i++;
      const t = (deg - fence[i][0]) / (fence[i + 1][0] - fence[i][0]);
      return fence[i][1] + (fence[i + 1][1] - fence[i][1]) * t;
    },
    pt = (deg) => [Math.cos(deg * 0.0174533) * far(deg), Math.sin(deg * 0.0174533) * far(deg)],
    // foul ground: along the line, then away from it
    foul = [[80, 6], [60, 11.5], [42, 16], [24, 18.3], [8, 18], [-2, 16.3]],
    side = (s) => foul.map(([a, b]) => [S * (a - b), s * S * (a + b)]),
    edge = (s, r) => [S * (r - 1.2), s * S * (r + 1.2)],
    pL = edge(1, 318 * FTM),
    pR = edge(-1, 314 * FTM),
    P = [];
  for (let k = 0; k < 15; k++) P.push(pt(k * 3));
  P.push(pL);
  const st = spline([pL, ...side(1), [-16.5, 0], ...side(-1).reverse(), pR], 3),
    fr = [];
  for (let k = 0; k < 15; k++) fr.push(pt(-45 + (k + 1) * 3));
  const nor = (A, i) => {
      const a = A[Math.max(0, i - 1)],
        b = A[Math.min(A.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    },
    R = [],
    turn = (p, m0, m1) => {
      const a = Math.atan2(m0[1], m0[0]);
      let d = Math.atan2(m1[1], m1[0]) - a;
      d -= Math.round(d / 6.28319) * 6.28319;
      for (let k = 1; k < 4; k++) R.push({ p, m: [Math.cos(a + (d * k) / 4), Math.sin(a + (d * k) / 4)] });
    };
  P.forEach((p, i) => R.push({ p, m: i ? nor(P, i) : [1, 0] }));
  turn(pL, nor(P, 15), nor(st, 0));
  st.forEach((p, i) => R.push({ p, m: nor(st, i) }));
  const Q = [pR, ...fr];
  turn(pR, nor(st, st.length - 1), nor(Q, 0));
  Q.forEach((p, i) => R.push({ p, m: i < 15 ? nor(Q, i) : [1, 0] }));
  return R;
}
const off = (r, d) => [r.p[0] + r.m[0] * d, r.p[1] + r.m[1] * d];

// a band round the bowl between (d0, y0) and (d1, y1), from ring point i0 to i1. Faces the field, or up
function band(L, R, i0, i1, d0, y0, d1, y1, step = 1) {
  for (let i = i0; i < i1; i += step) {
    const j = Math.min(i1, i + step);
    L.quad([...off(R[j], d0), y0], [...off(R[i], d0), y0], [...off(R[i], d1), y1], [...off(R[j], d1), y1]);
  }
}
// upright cross-section at ring point i: [[distance out, height], ...]
const cap = (L, R, i, P) => L.slab(off(R[i], 0), off(R[i], 60), 0, P, [], { back: false });

const lum = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k)));
// raked rows: riser is the line of seat backs, tread the row in front of the next one
function rows(L, R, i0, i1, d, y, n, run, rise) {
  for (let r = 0; r < n; r++) {
    const a = d + r * run,
      h = y + r * rise,
      k = 0.94 + 0.12 * ((r * 7) % 5) / 4;
    L.mat('awning', lum(SEAT, 1.16 * k), { flood: 0.42, tint: 'cool' });
    band(L, R, i0, i1, a, h, a, h + rise);
    L.mat('awning', r % 2 ? lum(SEAT, 0.86 * k) : lum(NAVY, 1.02), { flood: 0.42, tint: 'cool' });
    band(L, R, i0, i1, a, h + rise, a + run, h + rise);
  }
  // aisles, lying on the noses of the steps
  L.mat('awning', [150, 154, 164], { flood: 0.3, tint: 'cool' });
  for (let i = i0; i <= i1; i++) {
    if (R[i].aisle === false) continue;
    const { m } = R[i],
      e = i === i0 ? 0 : 0.55,
      f = i === i1 ? 0 : 0.55,
      q = (dd, s) => [off(R[i], dd)[0] - m[1] * s, off(R[i], dd)[1] + m[0] * s],
      d1 = d + (n - 1) * run,
      y0 = y + rise + 0.04,
      y1 = y + n * rise + 0.04;
    L.quad([...q(d, f), y0], [...q(d, -e), y0], [...q(d1, -e), y1], [...q(d1, f), y1]);
  }
}
let roll = 1;
const rnd = () => (roll = (roll * 48271) % 2147483647) / 2147483647;
// a thin scatter of people in light clothes
const SHIRTS = [[226, 228, 232], [200, 204, 212], [168, 176, 192], [214, 196, 172], [120, 142, 190], [186, 96, 84], [232, 232, 226]];
function crowd(L, R, i0, i1, d, y, n, run, rise, count) {
  roll = 1 + i0 * 977 + n * 31 + Math.round(d * 13);
  for (let k = 0; k < count; k++) {
    const i = i0 + Math.floor(rnd() * (i1 - i0)),
      t = 0.1 + rnd() * 0.8,
      r = Math.floor(rnd() * n),
      a = off(R[i], d + r * run + 0.12),
      b = off(R[i + 1], d + r * run + 0.12),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1.6) continue;
    const c = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      x = a[0] + (b[0] - a[0]) * t,
      z = a[1] + (b[1] - a[1]) * t,
      h = y + (r + 1) * rise + 0.03;
    L.mat('awning', SHIRTS[Math.floor(rnd() * 7)], { flood: 0.4, tint: 'cool' });
    L.quad([x + c[0] * 0.27, z + c[1] * 0.27, h], [x - c[0] * 0.27, z - c[1] * 0.27, h], [x - c[0] * 0.2 + c[1] * 0.42, z - c[1] * 0.2 - c[0] * 0.42, h + 0.8], [x + c[0] * 0.2 + c[1] * 0.42, z + c[1] * 0.2 - c[0] * 0.42, h + 0.8]);
  }
}

// ---------- the field
const GRASS = [[74, 122, 50], [92, 144, 62]],
  DIRT = [156, 106, 70],
  LIT = { flood: 1, tint: 'cool' };
const infield = (x, y) => [(x + y) * Math.SQRT1_2, (y - x) * Math.SQRT1_2]; // x along the first-base line, y along the third-base line
function clip(P, x0, y0, x1, y1) {
  for (const [ax, s, k] of [[0, 1, x0], [0, -1, -x1], [1, 1, y0], [1, -1, -y1]]) {
    const o = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        da = a[ax] * s - k,
        db = b[ax] * s - k;
      if (da >= 0) o.push(a);
      if (da >= 0 !== db >= 0) o.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
    }
    if ((P = o).length < 3) return P;
  }
  return P;
}
const grassEdge = (R) => [...R.slice(0, 15).map((r) => off(r, -4.8)), ...R.slice(21, 60).map((r) => off(r, -4.2)), ...R.slice(66, LAST).map((r) => off(r, -4.8))];
function dirtShape() {
  // skinned infield: 95 ft round the middle of the mound, and a strip outside each base line
  const P = [],
    r = 95 * FTM,
    w = 1.5,
    c = 60.5 * FTM * Math.SQRT1_2;
  P.push([-w, -w]);
  for (let k = 0; k <= 26; k++) {
    // from where the circle crosses the first-base side round to the third-base side
    const a0 = Math.asin((-w - c) / r),
      a1 = Math.PI / 2 - a0,
      a = a0 + ((a1 - a0) * k) / 26;
    P.push([c + Math.cos(a) * r, c + Math.sin(a) * r]);
  }
  return P.map((q) => infield(...q));
}
function field(L, R) {
  L.mat('awning', [146, 101, 70], LIT);
  L.flat(R.slice(0, LAST).filter((r, i) => i < 16 || (i > 18 && i < 62) || i > 65).map((r) => r.p), FL, 'same');
  // mown in squares along the foul lines
  const g = grassEdge(R).map(([u, v]) => [(u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2]),
    c = 7.6;
  for (let i = -3; i < 18; i++)
    for (let j = -3; j < 18; j++) {
      const q = clip(g, i * c, j * c, (i + 1) * c, (j + 1) * c);
      if (q.length < 3) continue;
      L.mat('awning', GRASS[(i + j) & 1], LIT);
      L.flat(q.map((p) => infield(...p)), FL + 0.06, 'same');
    }
  const h = FL + 0.12,
    B = 90 * FTM,
    M = 60.5 * FTM;
  L.mat('awning', DIRT, LIT);
  L.flat(dirtShape(), h, 'same');
  L.flat(L.ring(0, 0, 13 * FTM, 24), h + 0.02, 'same');
  // infield grass with rounded corners at the bases, mown in diagonal bands
  const e = 1.1,
    r = 13 * FTM,
    sq = [];
  const corner = (x, y, a0, a1) => {
    for (let k = 0; k <= 6; k++) {
      const a = a0 + ((a1 - a0) * k) / 6;
      sq.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
  };
  const t = Math.asin(e / r),
    H = Math.PI / 2;
  corner(0, 0, H - t, t);
  corner(B, 0, Math.PI - t, H + t);
  corner(B, B, -H - t, -Math.PI + t);
  corner(0, B, -t, -H + t);
  const di = sq.map((q) => infield(...q));
  for (let k = 0; k < 14; k++) {
    const q = clip(di, k * 2.8, -40, (k + 1) * 2.8, 40);
    if (q.length < 3) continue;
    L.mat('awning', GRASS[k & 1], LIT);
    L.flat(q, h + 0.05, 'same');
  }
  // mound
  L.mat('awning', DIRT, LIT);
  L.lathe(M, 0, [[h + 0.05, 2.74], [h + 0.26, 0.9], [h + 0.27, 0]], 20);
  L.mat('awning', [244, 244, 240], LIT);
  L.box(M, 0, 0.2, 0.7, h + 0.2, h + 0.32);
  // plate, bases, foul lines, batters' boxes
  L.flat([[-0.3, 0], [0, -0.3], [0.3, -0.3], [0.3, 0.3], [0, 0.3]], h + 0.07, 'same');
  for (const [x, y] of [[B - 0.2, 0.2], [B, B], [0.2, B - 0.2]]) L.box(...infield(x, y), 0.46, 0.46, h, h + 0.14, Math.PI / 4);
  const bar = (x0, y0, x1, y1, w = 0.16) => {
    const l = Math.hypot(x1 - x0, y1 - y0),
      nx = (-(y1 - y0) / l) * w * 0.5,
      ny = ((x1 - x0) / l) * w * 0.5;
    L.flat([[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]].map((q) => infield(...q)), h + 0.06, 'same');
  };
  bar(1.6, 0, 314 * FTM, 0);
  bar(0, 1.6, 0, 318 * FTM);
  for (const s of [-1, 1])
    for (const [u, v, a, b] of [[0, 0.45, 1.83, 0.1], [0, 1.65, 1.83, 0.1], [0.92, 1.05, 0.1, 1.3], [-0.92, 1.05, 0.1, 1.3]]) L.flat(L.rect(u, v * s, a, b), h + 0.07, 'same');
  // foul poles with their screens
  for (const s of [1, -1]) {
    const [u, v] = infield(...(s > 0 ? [0, 318 * FTM] : [314 * FTM, 0]));
    L.mat('awning', [246, 208, 40], { flood: 0.8 });
    L.rod([u, v, FL], [u, v, FL + 24], 0.17, 6);
    L.mat('bars', [246, 208, 40], { base: FL + 5, top: FL + 24 });
    L.quad([u, v, FL + 5], [u - 0.8, v - s * 0.8, FL + 5], [u - 0.8, v - s * 0.8, FL + 24], [u, v, FL + 24]);
  }
}

// ---------- the grandstand, foul pole to foul pole
const LO = { d: 0.9, y: FL + 0.9, n: 26, run: 0.86, rise: 0.27 },
  MAIN = { d: 19.8, y: 12.4, n: 14, run: 0.86, rise: 0.36 },
  TER = { d: 28.1, y: 22.9, n: 6, run: 0.86, rise: 0.46 },
  TOPD = { d: 34.9, y: 26.8, n: 13, run: 0.84, rise: 0.54 };
const each = (t, f) => f(t.d, t.y, t.n, t.run, t.rise);
const ROOFD = 37.3;
function stands(L, R) {
  const a = LEFT,
    b = RIGHT;
  for (let i = 0; i < R.length; i++) R[i].aisle = i % 2 === 1 || i === 40;
  for (const t of [LO, MAIN, TER, TOPD]) each(t, (...q) => rows(L, R, a, b, ...q));
  each(LO, (...q) => crowd(L, R, a, b, ...q, 900));
  each(MAIN, (...q) => crowd(L, R, a, b, ...q, 420));
  each(TOPD, (...q) => crowd(L, R, a, b, ...q, 480));
  // padded rail, and the walls between the tiers
  const wall = { flood: 0.45, tint: 'cool' };
  L.mat('awning', [20, 38, 96], wall);
  band(L, R, a, b, 0, FL, 0, FL + 1.1);
  band(L, R, a, b, 0, FL + 1.1, 0.9, FL + 1.1);
  L.mat('awning', [206, 209, 214], wall);
  band(L, R, a, b, 19.2, 11.2, 19.2, 13.2);
  band(L, R, a, b, 19.2, 13.2, 19.8, 12.76);
  band(L, R, a, b, 27.5, 21.9, 27.5, 23.8);
  band(L, R, a, b, 27.5, 23.8, 28.1, 23.3);
  band(L, R, a, b, 34.9, 25.66, 34.9, 26.8);
  L.mat('concrete', [150, 150, 150], { flood: 0.2 });
  band(L, R, a, b, 23.26, 8.32, 26, 8.32);
  band(L, R, a, b, 33.26, 25.66, 34.9, 25.66);
  L.mat('concrete', [120, 121, 124]);
  band(L, R, a, b, 19.2, 11.2, 26, 11.2);
  band(L, R, a, b, 27.5, 21.9, 32, 21.9);
  // light ribbons on the fronts of the tiers
  L.mat('glow', [44, 78, 160]);
  band(L, R, a, b, 19.14, 11.75, 19.14, 12.6);
  band(L, R, a, b, 27.44, 22.4, 27.44, 23.2);
  // open concourse behind the lower seats, then two floors of suites
  L.mat('glow', [82, 68, 46]);
  band(L, R, a, b, 26, 8.32, 26, 11.2);
  L.mat('glow', [62, 54, 42]);
  band(L, R, a, b, 32, 17.44, 32, 21.9);
  L.mat('awning', [198, 201, 206], wall);
  band(L, R, a, b, 31.9, 19.5, 31.9, 19.95);
  band(L, R, a, b, 31.9, 17.44, 31.9, 17.9);
  for (let i = a; i < b; i++)
    for (const t of [0, 0.5]) {
      const w = (d) => off(R[i], d).map((v, k) => v + (off(R[i + 1], d)[k] - v) * t);
      L.beam([...w(31.9), 17.4], [...w(31.9), 21.9], 0.13);
      if (!t) L.beam([...w(23.9), 8.3], [...w(23.9), 11.2], 0.3);
    }
  // ways in to the upper deck
  for (let i = a + 2; i < b; i += 2) {
    const p = off(R[i], 36.2),
      rot = Math.atan2(R[i].m[1], R[i].m[0]),
      f = off(R[i], 34.72),
      s = [-R[i].m[1] * 1.1, R[i].m[0] * 1.1];
    L.mat('awning', [176, 180, 188], wall);
    L.box(...p, 2.9, 3, 25.66, 28.5, rot);
    L.mat('awning', [16, 18, 24]);
    L.quad([f[0] + s[0], f[1] + s[1], 25.7], [f[0] - s[0], f[1] - s[1], 25.7], [f[0] - s[0], f[1] - s[1], 28.1], [f[0] + s[0], f[1] + s[1], 28.1]);
  }
  // dugouts
  for (const [i0, i1] of [[29, 34], [46, 51]]) {
    L.mat('awning', [24, 44, 108], LIT);
    band(L, R, i0, i1, -2.6, FL + 1.3, 0, FL + 1.35);
    band(L, R, i0, i1, -2.6, FL + 1.02, -2.6, FL + 1.3);
    band(L, R, i0, i1, -2.6, FL, -2.6, FL + 0.4);
    L.mat('awning', [14, 16, 22]);
    band(L, R, i0, i1, -2.5, FL, -2.5, FL + 1.1);
    for (const i of [i0, i1]) cap(L, R, i, [[-2.6, FL], [0, FL], [0, FL + 1.34], [-2.6, FL + 1.3]]);
  }
  // cut ends beside the foul poles
  L.mat('concrete', PRECAST, { flood: 0.3 });
  for (const i of [a, b]) {
    cap(L, R, i, [[0, 0], [26, 0], [26, 8.3], [23.3, 8.3], [0.9, FL + 1.1], [0, FL + 1.1]]);
    cap(L, R, i, [[26, 0], [46.4, 0], [46.4, 21.9], [32, 21.9], [32, 17.4], [19.8, 12.5], [19.2, 13.2], [19.2, 11.2], [26, 11.2]]);
    cap(L, R, i, [[27.5, 21.9], [46.4, 21.9], [46.4, 39.4], [45.8, 33.8], [34.9, 26.9], [34.9, 25.7], [33.3, 25.7], [28.1, 22.9], [27.5, 23.8]]);
  }
  // back of the upper deck: pale bands with open concourses between
  for (let i = a; i < b; i++) {
    const A = off(R[i], 46.4),
      B = off(R[i + 1], 46.4),
      v = (y0, y1, c, m = 'concrete', o = { flood: 0.22 }) => (L.mat(m, c, o), L.quad([...A, y0], [...B, y0], [...B, y1], [...A, y1]));
    v(14, 23.4, PRECAST);
    v(23.4, 26.6, [56, 48, 38], 'glow');
    v(26.6, 29.6, PRECAST);
    v(29.6, 31.6, [40, 38, 36], 'glow');
    v(31.6, 39.5, [208, 208, 206]);
    L.mat('concrete', [214, 212, 206], { flood: 0.22 });
    L.beam([...off(R[i], 46.6), 14], [...off(R[i], 46.6), 39.6], 0.32);
  }
  // canopy over the last rows
  L.mat('awning', [214, 217, 220], { flood: 0.25, tint: 'cool' });
  band(L, R, a, b, ROOFD, 39.3, 47, 40);
  L.mat('awning', [196, 199, 204], { flood: 0.5, tint: 'cool' });
  band(L, R, a, b, ROOFD, 39.18, 46.3, 39.4);
  frieze(L, R);
  lamps(L, R);
}
// the white scalloped frieze along the front of the roof
function frieze(L, R) {
  const y = 35.3,
    T = 39.35,
    o = { flood: 0.85, tint: 'cool' };
  for (let i = LEFT; i < RIGHT; i++) {
    const A = off(R[i + 1], ROOFD),
      B = off(R[i], ROOFD),
      l = Math.hypot(B[0] - A[0], B[1] - A[1]),
      n = Math.max(1, Math.round(l / 4.1)),
      w = l / n,
      at = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    L.mat('awning', WHITE, o);
    for (let k = 0; k < n; k++) {
      const half = [[0, y], [0.045, y + 0.5], [0.1, y + 0.75], [0.16, y + 1.3], [0.25, y + 1.75], [0.37, y + 2.08], [0.5, y + 2.2]],
        arch = [...half, ...half.slice(0, 6).reverse().map(([x, h]) => [1 - x, h])],
        slots = [0.14, 0.32, 0.5, 0.68, 0.86].map((c) => [[c - 0.055, T - 1.3], [c + 0.055, T - 1.3], [c + 0.055, T - 0.62], [c, T - 0.38], [c - 0.055, T - 0.62]]),
        leaf = [0.1, 0.9].map((c) => [[c, y + 1.5], [c + 0.05, y + 1.98], [c, y + 2.42], [c - 0.05, y + 1.98]]);
      L.slab(at(k / n), at((k + 1) / n), 0, [...arch, [1, T], [0, T]].map(([x, h]) => [x * w, h]), [...slots, ...leaf].map((q) => q.map(([x, h]) => [x * w, h])), { back: false });
    }
    // mouldings
    const e = off(R[i + 1], ROOFD - 0.18),
      f = off(R[i], ROOFD - 0.18);
    for (const [y0, y1] of [[T - 0.22, T + 0.12], [T - 1.62, T - 1.48]]) {
      L.quad([...e, y0], [...f, y0], [...f, y1], [...e, y1]);
      L.quad([...e, y1], [...f, y1], [...B, y1], [...A, y1]);
    }
  }
}
// banks of floodlights standing on the edge of the roof
function lamps(L, R) {
  for (let i = LEFT + 1; i < RIGHT - 1; i++) {
    if ((i - LEFT) % 4 === 0) continue;
    const A = off(R[i + 1], ROOFD + 0.8),
      B = off(R[i], ROOFD + 0.8),
      l = Math.hypot(B[0] - A[0], B[1] - A[1]),
      c = [(B[0] - A[0]) / l, (B[1] - A[1]) / l],
      g = [c[1], -c[0]], // towards the field
      p = (s, d, y) => [A[0] + c[0] * s - g[0] * d, A[1] + c[1] * s - g[1] * d, y];
    L.mat('awning', [172, 176, 182], { flood: 0.3, tint: 'cool' });
    L.quad(p(0.25, 0.12, 39.7), p(l - 0.25, 0.12, 39.7), p(l - 0.25, -0.28, 42.7), p(0.25, -0.28, 42.7));
    L.beam(p(0.4, 0.3, 39.4), p(0.4, 0, 42.7), 0.09);
    L.beam(p(l - 0.4, 0.3, 39.4), p(l - 0.4, 0, 42.7), 0.09);
    const n = Math.max(3, Math.floor((l - 0.6) / 0.95)),
      w = (l - 0.6) / n;
    L.mat('glow', [206, 212, 218]);
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < n; k++) {
        const s = 0.3 + (k + 0.16) * w,
          e = s + w * 0.68,
          y = 39.92 + r * 0.93,
          d = 0.02 - r * 0.124;
        L.quad(p(s, d, y), p(e, d, y), p(e, d - 0.1, y + 0.68), p(s, d - 0.1, y + 0.68));
      }
    if (i % 2) L.bead(...p(l / 2, -0.6, 41.2));
  }
}

// ---------- outfield: fence, bullpens, Monument Park, bleachers
const PORCH = { d: 0.9, y: FL + 2.3, n: 14, run: 0.86, rise: 0.3 },
  BLEACH = { d: 16.5, y: 9, n: 20, run: 0.86, rise: 0.36 };
function outfield(L, R) {
  const blue = { flood: 0.6, tint: 'cool' };
  for (const [a, b] of [[0, LEFT], [RIGHT, LAST]]) {
    L.mat('awning', [22, 44, 112], blue);
    band(L, R, a, b, 0, FL, 0, FL + 2.6);
    band(L, R, a, b, 0.25, FL, 0.25, FL + 2.6);
    L.mat('awning', [232, 206, 70], blue);
    band(L, R, a, b, 0, FL + 2.61, 0.26, FL + 2.61);
  }
  for (const [a, b, s] of [[8, LEFT, 1], [RIGHT, LAST - 8, -1]]) {
    each(PORCH, (...q) => rows(L, R, a, b, ...q));
    each(PORCH, (...q) => crowd(L, R, a, b, ...q, 170));
    L.mat('concrete', PRECAST, { flood: 0.3 });
    cap(L, R, s > 0 ? a : b, [[0.25, 0], [16, 0], [16, 6.95], [12.9, 6.95], [0.9, FL + 2.6], [0.25, FL + 2.6]]);
  }
  for (const [a, b, s] of [[4, LEFT, 1], [RIGHT, LAST - 4, -1]]) {
    each(BLEACH, (...q) => rows(L, R, a, b, ...q));
    each(BLEACH, (...q) => crowd(L, R, a, b, ...q, 260));
    const wall = { flood: 0.35, tint: 'cool' };
    L.mat('concrete', [150, 150, 150], { flood: 0.2 });
    band(L, R, a, b, 9.5, 6.95, 16, 6.95);
    L.mat('awning', [206, 209, 214], wall);
    band(L, R, a, b, 16, 7.9, 16, 9.3);
    band(L, R, a, b, 16, 9.3, 16.5, 9.2);
    L.mat('glow', [70, 58, 40]);
    band(L, R, a, b, 16.1, 6.95, 16.1, 7.9);
    L.mat('awning', [30, 48, 100], wall);
    band(L, R, a, b, 33.7, 16.2, 33.7, 18.6);
    L.mat('concrete', PRECAST, { flood: 0.25 });
    band(L, R, a, b, 34.4, 12, 34.4, 18.6);
    band(L, R, a, b, 33.7, 18.6, 34.4, 18.6);
    cap(L, R, s > 0 ? a : b, [[9.5, 0], [34.4, 0], [34.4, 18.6], [33.7, 18.6], [33.7, 16.2], [16.5, 9.2], [16, 9.3], [16, 6.95], [9.5, 6.95]]);
    // bullpen at field level behind the fence
    const [p, q] = s > 0 ? [4, 8] : [LAST - 8, LAST - 4];
    L.mat('awning', GRASS[0], { flood: 0.7, tint: 'cool' });
    band(L, R, p, q, 0.25, FL + 0.02, 9.5, FL + 0.02);
    L.mat('awning', [30, 48, 100], wall);
    band(L, R, p, q, 9.5, FL, 9.5, 7.6);
    L.mat('awning', DIRT, { flood: 0.7, tint: 'cool' });
    for (const d of [3, 5.6]) {
      const A = off(R[p], d),
        B = off(R[q], d),
        w = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      L.lathe(...w(0.14), [[FL + 0.05, 1.3], [FL + 0.28, 0.4], [FL + 0.29, 0]], 10);
      L.flat(L.ring(...w(0.86), 1.2, 10), FL + 0.09, 'same');
    }
    L.mat('awning', [186, 190, 198], wall);
    const m = off(R[(p + q) / 2], 8),
      t = R[(p + q) / 2].m;
    L.box(...m, 1.8, 13, FL, FL + 2.7, Math.atan2(t[1], t[0]));
  }
  // Monument Park: paving, a clipped hedge, the red granite monuments and a wall of bronze plaques
  for (const [a, b] of [[0, 4], [LAST - 4, LAST]]) {
    L.mat('brick', [150, 92, 76], { flood: 0.4 });
    band(L, R, a, b, 0.25, FL + 0.03, 11, FL + 0.03);
    L.mat('stone', [188, 182, 170], { flood: 0.4 });
    band(L, R, a, b, 9.4, FL, 9.4, FL + 2.5);
    band(L, R, a, b, 9.4, FL + 2.5, 10, FL + 2.5);
    L.mat('awning', [36, 72, 38], { flood: 0.25 });
    band(L, R, a, b, 10, FL + 2.5, 10, FL + 4.2);
    band(L, R, a, b, 10, FL + 4.2, 11, FL + 4.2);
    // batter's eye and the dark glass of the bar above it
    L.mat('awning', [15, 17, 21]);
    band(L, R, a, b, 11, FL, 11, 13);
    L.mat('glow', [26, 24, 24]);
    band(L, R, a, b, 10.94, 9, 10.94, 12.2);
    L.mat('awning', [120, 124, 130], { flood: 0.3, tint: 'cool' });
    band(L, R, a, b, 10.9, 12.6, 10.9, 13.2);
    L.mat('concrete', [150, 150, 150]);
    band(L, R, a, b, 10.9, 13.2, 34.4, 13.2);
  }
  L.mat('concrete', PRECAST, { flood: 0.3 });
  for (const i of [4, LAST - 4]) cap(L, R, i, [[0.25, FL], [11, FL], [11, 7.6], [9.5, 7.6], [9, FL + 2.6], [0.25, FL + 2.6]]);
  for (let k = 0; k < 22; k++) {
    const i = k < 11 ? LAST - 4 : 0,
      t = ((k % 11) + 0.5) / 11,
      a = off(R[i], 9.33),
      b = off(R[i + 4], 9.33),
      j = i + Math.min(3, Math.floor(t * 4)),
      f = t * 4 - (j - i),
      A = off(R[j], 9.33),
      B = off(R[j + 1], 9.33),
      l = Math.hypot(B[0] - A[0], B[1] - A[1]),
      x = A[0] + (B[0] - A[0]) * f,
      z = A[1] + (B[1] - A[1]) * f,
      c = [((B[0] - A[0]) / l) * 0.45, ((B[1] - A[1]) / l) * 0.45];
    L.mat('metal', [150, 108, 58], { flood: 0.6 });
    if (a && b) L.quad([x + c[0], z + c[1], FL + 0.9], [x - c[0], z - c[1], FL + 0.9], [x - c[0], z - c[1], FL + 2.05], [x + c[0], z + c[1], FL + 2.05]);
  }
  for (const v of [-6, -3, 0, 3, 6]) {
    L.mat('stone', [142, 82, 72], { flood: 0.4 });
    L.box(130.3, v, 0.5, 1.3, FL, FL + 2);
    L.box(130.3, v, 0.9, 1.7, FL, FL + 0.3);
  }
  L.mat('metal', [214, 216, 220], { flood: 0.4 });
  for (const v of [-1.5, 1.5]) L.rod([129, v, FL], [129, v, 15], 0.07, 5);
}

// ---------- video boards behind centre field. Abstract colours only
function board(L) {
  const u = 151,
    frame = (v0, v1, y0, y1, d) => {
      L.mat('metal', [196, 200, 206], { flood: 0.2, tint: 'cool' });
      L.box(u + d / 2 + 0.1, (v0 + v1) / 2, d, v1 - v0 + 1.4, y0 - 0.7, y1 + 0.7, 0, true);
      L.mat('awning', [18, 20, 26]);
      L.quad([u + 0.05, v1 + 0.45, y0 - 0.45], [u + 0.05, v0 - 0.45, y0 - 0.45], [u + 0.05, v0 - 0.45, y1 + 0.45], [u + 0.05, v1 + 0.45, y1 + 0.45]);
    },
    screen = (v0, v1, y0, y1, seed) => {
      L.mat('led', [255, 255, 255], { seed, base: y0, top: y1 });
      L.quad([u, v1, y0], [u, v0, y0], [u, v0, y1], [u, v1, y1]);
    };
  frame(-15.4, 15.4, 16.4, 34.4, 2.6); // 101 by 59 feet
  screen(-15.4, 15.4, 16.4, 34.4, 31);
  for (const s of [-1, 1]) {
    const a = s > 0 ? [17.4, 34.4] : [-34.4, -17.4];
    frame(...a, 23.4, 32.2, 2.2);
    screen(...a, 23.4, 32.2, s > 0 ? 64 : 97);
    frame(...a, 16.4, 21.8, 2.2);
    screen(...a, 16.4, 21.8, s > 0 ? 120 : 11);
  }
  L.mat('steel', [150, 154, 160]);
  for (let v = -33; v <= 33.1; v += 11) {
    L.beam([u + 1.6, v, 12], [u + 1.6, v, 33], 0.35);
    L.beam([u + 7, v, 12], [u + 1.8, v, 30], 0.25);
    L.beam([u + 1.8, v, 21], [u + 5, v, 20], 0.18);
  }
}

// ---------- roofs between the bowl and the outer wall
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
function hit(r, P) {
  let best = 1e9,
    e = 0,
    q = r.p;
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      s = [b[0] - a[0], b[1] - a[1]],
      w = [a[0] - r.p[0], a[1] - r.p[1]],
      k = cross(r.m, s);
    if (Math.abs(k) < 1e-6) continue;
    const t = cross(w, s) / k,
      f = cross(w, r.m) / k;
    if (t > 0 && f >= 0 && f <= 1 && t < best) ((best = t), (e = i), (q = off(r, t)));
  }
  return { e, q };
}
// the outer wall walked backwards from hit a to hit b
function outer(P, a, b) {
  const o = [a.q];
  for (let i = a.e, n = 0; i !== b.e && n < 99; i = (i + P.length - 1) % P.length, n++) o.push(P[i]);
  o.push(b.q);
  return o;
}
const DECK = 20.6, // roof behind the tall wall
  PLAZA = 14.6; // and behind the bleachers
const WTOP = { 1: 23.6, 0: 23.6, 2: 18 };
function roofs(L, R, step = 1) {
  const P = WALL.map((w) => L.local(w)),
    hl = hit(R[LEFT], P),
    hr = hit(R[RIGHT], P),
    inner = [],
    back = [];
  for (let i = LEFT; i < RIGHT; i += step) inner.push(off(R[i], 46.4));
  inner.push(off(R[RIGHT], 46.4));
  for (let i = RIGHT; i < LAST; i += step) back.push(off(R[i], 34.4));
  for (let i = 0; i < LEFT; i += step) back.push(off(R[i], 34.4));
  back.push(off(R[LEFT], 34.4));
  L.mat('concrete', [164, 164, 162], { flood: 0.08 });
  L.flat([...inner, ...outer(P, hr, hl)], DECK, 'same');
  L.mat('concrete', [156, 156, 155], { flood: 0.08 });
  L.flat([...back, ...outer(P, hl, hr)], PLAZA, 'same');
  L.mat('concrete', PRECAST, { flood: 0.2 });
  for (const [i, h] of [[LEFT, hl], [RIGHT, hr]]) L.quad([...off(R[i], 34.4), PLAZA - 3], [...h.q, PLAZA - 3], [...h.q, DECK], [...off(R[i], 34.4), DECK]);
  if (step > 1) return;
  // plant on the roofs
  for (const [i, d, a, b, h] of [[24, 51.5, 5, 9, 3], [28, 51, 4, 6, 2.4], [33, 51.5, 4, 10, 2.6], [38, 55, 8, 7, 3.2], [43, 55, 8, 9, 3], [48, 54, 7, 14, 2.6], [53, 55, 9, 6, 3.4], [58, 55, 8, 12, 2.8]]) {
    const r = R[i];
    L.mat('metal', [186, 188, 190]);
    L.box(...off(r, d), a, b, DECK, DECK + h, Math.atan2(r.m[1], r.m[0]));
  }
  for (const [i, d, a, b, h] of [[14, 44, 7, 14, 3.4], [10, 41, 5, 9, 2.6], [70, 41, 5, 12, 3], [74, 41, 4, 8, 2.4]]) {
    const r = R[i];
    L.mat('metal', [186, 188, 190]);
    L.box(...off(r, d), a, b, PLAZA, PLAZA + h, Math.atan2(r.m[1], r.m[0]));
  }
}

// ---------- the outside: limestone and precast walls with tall arches, and the gates
const STONE = { flood: 0.34, tint: 'warm' };
function arcs(c, w, y0, y1) {
  const h = w / 2,
    P = [[c - h, y0], [c + h, y0]];
  for (let i = 0; i <= 6; i++) P.push([c + h * Math.cos((i / 6) * Math.PI), y1 - h + h * Math.sin((i / 6) * Math.PI)]);
  return P;
}
const flatHole = (c, w, y0, y1) => [[c - w / 2, y0], [c + w / 2, y0], [c + w / 2, y1], [c - w / 2, y1]];
function outside(L) {
  WALL.forEach((w, k) => {
    const a = L.local(w),
      b = L.local(WALL[(k + 1) % WALL.length]);
    facade(L, a, b, w[2]);
  });
  // one stone skirt closes the gap to the sloping street
  L.mat('stone', [150, 146, 138], STONE);
  L.foot(WALL.map((w) => L.local(w)), 0);
  for (const g of GATES) gate(L, g);
}
function facade(L, a, b, kind) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    c = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    g = [-c[1], c[0]], // into the building
    at = (s, d, y) => [a[0] + c[0] * s + g[0] * d, a[1] + c[1] * s + g[1] * d, y],
    H = WTOP[kind],
    nb = Math.max(1, Math.round(l / 8.8)),
    bw = l / nb,
    gr = Math.max(0, L.ground(...a), L.ground(...b)),
    lit = [],
    low = [],
    row = (s0, s1, d, y0, y1) => {
      // a moulding standing d proud of the wall
      L.quad(at(s0, -d, y0), at(s1, -d, y0), at(s1, -d, y1), at(s0, -d, y1));
      L.quad(at(s0, -d, y1), at(s1, -d, y1), at(s1, 0, y1), at(s0, 0, y1));
      L.quad(at(s0, 0, y0), at(s1, 0, y0), at(s1, -d, y0), at(s0, -d, y0));
    };
  for (let i = 0; i < nb && kind; i++) {
    const m = (i + 0.5) * bw;
    if (kind === 1) {
      const n = Math.max(1, Math.min(3, Math.floor((bw - 1.4) / 2.3)));
      for (let j = 0; j < n; j++) lit.push(arcs(m + (j - (n - 1) / 2) * 2.4, 1.5, 7.4, 18.4));
      low.push(flatHole(m, Math.min(5.4, bw - 2.6), gr + 0.35, gr + 3.9));
    } else {
      for (const s of [-1, 1]) lit.push(flatHole(m + s * bw * 0.21, bw * 0.31, 7.2, 13.4));
      low.push(flatHole(m, bw - 2.2, gr + 0.4, gr + 3.8));
    }
  }
  L.mat('stone', kind === 2 ? PRECAST : LIMESTONE, STONE);
  L.slab(a, b, 0.75, [[0, 0], [l, 0], [l, H], [0, H]], [...lit, ...low], { back: false });
  // solid wall behind, and its top
  L.mat('concrete', PRECAST, { flood: 0.1 });
  L.quad(at(l, 1.3, 0), at(0, 1.3, 0), at(0, 1.3, H), at(l, 1.3, H));
  if (kind) {
    L.mat('glow', kind === 1 ? [92, 74, 48] : [70, 60, 44]);
    const p = at(0, 0.62, 0),
      q = at(l, 0.62, 0);
    for (const h of lit) L.slab(p, q, 0, h, [], { back: false });
    L.mat('glow', [104, 84, 54]);
    for (const h of low) L.slab(p, q, 0, h, [], { back: false });
    // window bars
    L.mat('metal', [74, 74, 74]);
    for (const h of lit)
      for (const y of kind === 1 ? [10.4, 13.4, 16.4] : [10.3]) L.quad(at(h[0][0], 0.4, y), at(h[1][0], 0.4, y), at(h[1][0], 0.4, y + 0.22), at(h[0][0], 0.4, y + 0.22));
    for (const h of low)
      for (const t of [0.25, 0.5, 0.75]) {
        const s = h[0][0] + (h[1][0] - h[0][0]) * t;
        L.quad(at(s - 0.07, 0.4, h[0][1]), at(s + 0.07, 0.4, h[0][1]), at(s + 0.07, 0.4, h[2][1]), at(s - 0.07, 0.4, h[2][1]));
      }
  }
  L.mat('stone', lum(kind === 2 ? PRECAST : LIMESTONE, 1.05), STONE);
  L.quad(at(0, -0.12, H), at(l, -0.12, H), at(l, 1.4, H), at(0, 1.4, H));
  row(0, l, 0.12, H - 0.5, H);
  row(-0.2, l + 0.2, 0.55, H - 3.3, H - 2.7);
  row(0, l, 0.3, 5.7, 6.2);
  // piers between the bays
  if (kind)
    for (let i = 0; i <= nb; i++) {
      const s = Math.min(l - 0.65, Math.max(0.65, i * bw)),
        y1 = H - 3.3;
      L.quad(at(s - 0.65, -0.32, 0), at(s + 0.65, -0.32, 0), at(s + 0.65, -0.32, y1), at(s - 0.65, -0.32, y1));
      L.quad(at(s - 0.65, 0, 0), at(s - 0.65, -0.32, 0), at(s - 0.65, -0.32, y1), at(s - 0.65, 0, y1));
      L.quad(at(s + 0.65, -0.32, 0), at(s + 0.65, 0, 0), at(s + 0.65, 0, y1), at(s + 0.65, -0.32, y1));
    }
}
function gate(L, G) {
  const a = L.local(G.a),
    b = L.local(G.b),
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    c = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    at = (s, d, y) => [a[0] + c[0] * s - c[1] * d, a[1] + c[1] * s + c[0] * d, y],
    H = G.h,
    D = 9,
    gr = Math.max(0, L.ground(...a), L.ground(...b)),
    dir = Math.atan2(c[1], c[0]),
    n = 5,
    w = (l - 4.4) / n,
    tall = [],
    doors = [];
  let lo = 0;
  for (const q of [a, b]) lo = Math.min(lo, L.ground(...q));
  for (let i = 0; i < n; i++) {
    const m = 2.2 + (i + 0.5) * w;
    tall.push(arcs(m, w * 0.6, gr + 7.6, 20));
    doors.push(flatHole(m, w * 0.76, gr + 0.05, gr + 4.2));
  }
  L.mat('stone', lum(LIMESTONE, 1.04), { flood: 0.5, tint: 'warm' });
  L.slab(a, b, 1, [[0, lo - 0.4], [l, lo - 0.4], [l, H], [0, H]], [...tall, ...doors], { back: false });
  L.quad(at(0, D, lo - 0.4), at(0, 0, lo - 0.4), at(0, 0, H), at(0, D, H));
  L.quad(at(l, 0, lo - 0.4), at(l, D, lo - 0.4), at(l, D, H), at(l, 0, H));
  L.quad(at(l, D, 0), at(0, D, 0), at(0, D, H), at(l, D, H));
  L.quad(at(0, 0, H), at(l, 0, H), at(l, D, H), at(0, D, H));
  // mouldings round three sides
  for (const [y0, y1, d] of [[gr + 6.2, gr + 6.8, 0.35], [21.1, 21.6, 0.3], [H - 1.5, H - 0.8, 0.7], [H - 0.8, H - 0.35, 0.45]]) {
    const A = at(-d, -d),
      B = at(l + d, -d),
      E = at(l + d, D),
      F = at(-d, D);
    L.prism([A, B, E, F].map((q) => [q[0], q[1]]), y0, y1, { roof: 'same', bottom: true });
  }
  for (let i = 0; i <= n; i++) {
    const s = i === 0 ? 1.1 : i === n ? l - 1.1 : 2.2 + i * w,
      e = i === 0 || i === n ? 1.1 : 0.55;
    L.box(...at(s, -0.12, 0).slice(0, 2), e * 2, 0.5, gr + 6.8, 21.1, dir);
  }
  const p = at(0, 0.8, 0),
    q = at(l, 0.8, 0);
  L.mat('glow', [112, 90, 58]);
  for (const h of [...tall, ...doors]) L.slab(p, q, 0, h, [], { back: false });
  L.mat('metal', [70, 70, 72]);
  for (const h of tall) {
    const m = (h[0][0] + h[1][0]) / 2;
    for (const y of [11, 14.4, 17.8]) L.quad(at(h[0][0], 0.5, y), at(h[1][0], 0.5, y), at(h[1][0], 0.5, y + 0.25), at(h[0][0], 0.5, y + 0.25));
    L.quad(at(m - 0.09, 0.5, gr + 7.6), at(m + 0.09, 0.5, gr + 7.6), at(m + 0.09, 0.5, 20), at(m - 0.09, 0.5, 20));
  }
  for (const h of doors)
    for (const t of [0.33, 0.67]) {
      const m = h[0][0] + (h[1][0] - h[0][0]) * t;
      L.quad(at(m - 0.06, 0.5, gr), at(m + 0.06, 0.5, gr), at(m + 0.06, 0.5, gr + 4.2), at(m - 0.06, 0.5, gr + 4.2));
    }
  // gate number in blue over the doors
  const hs = 1.05,
    ws = L.textWidth(G.t, hs);
  L.mat('awning', [28, 54, 130], { flood: 0.9, tint: 'cool' });
  L.text(G.t, at((l - ws) / 2, -0.12, gr + 4.8), dir, hs, 0.09);
  if (G.name) {
    // gold letters, with a plain disc at each end
    const h = 1.62,
      s = 'YANKEE STADIUM',
      k = L.textWidth(s, h);
    L.mat('metal', [226, 176, 62], { flood: 1, tint: 'gold' });
    L.text(s, at((l - k) / 2, -0.16, 22.9), dir, h, 0.125);
    for (const e of [1.25, l - 1.25]) {
      const o = [];
      for (let i = 0; i < 16; i++) o.push([e + 0.8 * Math.cos((i / 16) * 6.2832), 23.7 + 0.8 * Math.sin((i / 16) * 6.2832)]);
      L.slab(at(0, -0.14, 0), at(l, -0.14, 0), 0.12, o, [], { back: false });
    }
  }
}

// ---------- seen from kilometres away
function distant(L, R) {
  const a = LEFT,
    b = RIGHT,
    s = 4,
    cool = (flood) => ({ flood, tint: 'cool' });
  L.mat('awning', [84, 132, 58], LIT);
  L.flat(R.slice(0, LAST).filter((r, i) => i % 3 === 0 && (i < 16 || (i > 18 && i < 62) || i > 65)).map((r) => r.p), FL, 'same');
  L.mat('awning', DIRT, LIT);
  L.flat(dirtShape().filter((_, i) => i % 3 !== 2), FL + 0.4, 'same');
  L.mat('awning', GRASS[1], LIT);
  L.flat([[2.5, 0], [19.4, -16.5], [36, 0], [19.4, 16.5]], FL + 0.8, 'same');
  L.mat('awning', lum(SEAT, 0.95), cool(0.42));
  band(L, R, a, b, 0, FL + 1, 23.3, 8.3, s);
  band(L, R, a, b, 19.8, 12.8, 31.8, 17.4, s);
  band(L, R, a, b, 28.1, 23, 45.8, 33.8, s);
  for (const [i, j] of [[4, LEFT], [RIGHT, LAST - 4]]) {
    band(L, R, i, j, 0, FL + 2.6, 14, 7, s);
    band(L, R, i, j, 16.5, 9, 33.7, 16.2, s);
  }
  L.mat('awning', [206, 209, 214], cool(0.45));
  band(L, R, a, b, 19.2, 9, 19.2, 13.2, s);
  band(L, R, a, b, 27.5, 21, 27.5, 23.8, s);
  for (const [i, j] of [[4, LEFT], [RIGHT, LAST - 4]]) band(L, R, i, j, 16, 7, 16, 9.3, s);
  L.mat('glow', [60, 54, 44]);
  band(L, R, a, b, 32, 17, 32, 22, s);
  L.mat('awning', WHITE, cool(0.7));
  band(L, R, a, b, ROOFD, 36.6, ROOFD, 39.4, s);
  L.mat('awning', [214, 217, 220], cool(0.25));
  band(L, R, a, b, ROOFD, 39.4, 47, 40, s);
  L.mat('concrete', PRECAST, { flood: 0.22 });
  band(L, R, a, b, 46.4, 14, 46.4, 40, s);
  band(L, R, 0, LEFT, 34.4, 12, 34.4, 18.6, s);
  band(L, R, RIGHT, LAST, 34.4, 12, 34.4, 18.6, s);
  L.mat('awning', [15, 17, 21]);
  band(L, R, 0, 4, 11, FL, 11, 13, s);
  band(L, R, LAST - 4, LAST, 11, FL, 11, 13, s);
  L.mat('glow', [206, 212, 218]);
  band(L, R, a + 1, b - 1, ROOFD + 0.6, 40.2, ROOFD + 0.6, 42.4, s);
  roofs(L, R, 2);
  WALL.forEach((w, k) => {
    L.mat('stone', w[2] === 2 ? PRECAST : LIMESTONE, STONE);
    const p = L.local(w),
      q = L.local(WALL[(k + 1) % WALL.length]);
    L.quad([...p, -2], [...q, -2], [...q, WTOP[w[2]]], [...p, WTOP[w[2]]]);
  });
  for (const G of GATES) {
    const p = L.local(G.a),
      q = L.local(G.b),
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = [(-(q[1] - p[1]) / l) * 9, ((q[0] - p[0]) / l) * 9];
    L.prism([p, q, [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], -2, G.h, { roof: 'same' });
  }
  L.mat('metal', [196, 200, 206], cool(0.2));
  L.box(152.5, 0, 2.6, 70, 15.7, 33);
  L.mat('led', [255, 255, 255], { seed: 31, base: 16.4, top: 34.4 });
  L.quad([151, 15.4, 16.4], [151, -15.4, 16.4], [151, -15.4, 34.4], [151, 15.4, 34.4]);
}
