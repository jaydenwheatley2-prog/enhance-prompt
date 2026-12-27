// The old heart of the Financial District, three buildings in one file: the New York Stock Exchange (George B. Post, 1903, with the
// 1922 tower at 11 Wall Street), Federal Hall (1842) and the Alexander Hamilton U.S. Custom House at Bowling Green (Cass Gilbert, 1907).
// Each is built in its own frame: u runs to the right along the front as you face it, v goes into the building, y is up from its floor.
const MARBLE = [212, 207, 195],
  WHITE = [222, 218, 208],
  JOINT = [150, 145, 134],
  GRANITE = [172, 169, 161],
  GRANITE_D = [120, 117, 110],
  BRONZE = [58, 48, 36],
  GLASS = [34, 41, 50];
const FRONT = -Math.PI / 2; // facing the street
const NYSE = { at: [-932.9, -352.5], yaw: 1.1266, y: 5.6 },
  HALL = { at: [-882.6, -319.1], yaw: -0.6407, y: 7.3 },
  CUSTOM = { at: [-1161.2, -614.6], yaw: 3.1278, y: 4.5 };
// The tree goes up in late November and comes down after New Year. Return true here to keep it all year
const treeSeason = () => {
  const d = new Date(),
    m = d.getMonth();
  return m === 11 || (m === 10 && d.getDate() > 27) || (m === 0 && d.getDate() < 8);
};

// run fn with L's coordinates moved to another frame: at (map), yaw, y (floor, metres above sea level)
function within(L, f, fn) {
  const B = L.B,
    def = L.def,
    [c, s] = [L.c, L.s],
    dx = f.at[0] - def.at[0],
    dy = f.y - L.gy,
    dz = def.at[1] - f.at[1],
    put = Object.getPrototypeOf(B).v,
    K = Object.getPrototypeOf(L);
  B.v = (x, y, z, u, a, b, e) => put.call(B, x + dx, y + dy, z + dz, u, a, b, e);
  L.def = { ...def, at: f.at, yaw: f.yaw };
  L.c = Math.cos(f.yaw);
  L.s = Math.sin(f.yaw);
  L.ground = (u, v) => K.ground.call(L, u, v) - dy;
  L.light = (u, v, r, rgb = [1, 0.8, 0.5]) => {
    const w = L.p([u, v, 0]);
    L.lights.push(w[0] + dx, w[2] + dz, r, ...rgb);
    return L;
  };
  L.bead = (u, v, y) => {
    const w = L.p([u, v, y]);
    L.beads.push(w[0] + dx, w[1] + dy + L.gy, w[2] + dz);
    return L;
  };
  fn(L);
  for (const k of ['ground', 'light', 'bead']) delete L[k];
  delete B.v;
  L.def = def;
  L.c = c;
  L.s = s;
}
const random = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
// move every side of a counter-clockwise polygon out by d
const offset = (P, d) =>
  P.map((p, i) => {
    const a = P[(i + P.length - 1) % P.length],
      b = P[(i + 1) % P.length],
      la = Math.hypot(p[0] - a[0], p[1] - a[1]),
      lb = Math.hypot(b[0] - p[0], b[1] - p[1]),
      m = [(p[1] - a[1]) / la, -(p[0] - a[0]) / la],
      n = [(b[1] - p[1]) / lb, -(b[0] - p[0]) / lb],
      k = d / (1 + m[0] * n[0] + m[1] * n[1]);
    return [p[0] + (m[0] + n[0]) * k, p[1] + (m[1] + n[1]) * k];
  });
// a moulding round a polygon: face at `out`, top and underside running back to `back`
function band(L, P, out, y0, y1, back = -0.3) {
  const O = offset(P, out),
    I = offset(P, back);
  L.loft(O, y0, O, y1);
  L.loft(O, y1, I, y1);
  return L.loft(I, y0, O, y0);
}
// one side of a building, from a (left, as seen from outside) to b. Points on it are (s along, d outwards, y)
function side(L, a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    z = (b[1] - a[1]) / l,
    p = (s, d, y) => [a[0] + x * s + z * d, a[1] + z * s - x * d, y],
    F = {
      l,
      p,
      dir: Math.atan2(z, x),
      out: Math.atan2(-x, z),
      quad: (s0, s1, d, y0, y1) => L.quad(p(s0, d, y0), p(s1, d, y0), p(s1, d, y1), p(s0, d, y1)),
      // a block standing out from the wall. ends: false leaves off top and underside
      block(s0, s1, d0, d1, y0, y1, ends = true) {
        F.quad(s0, s1, d1, y0, y1);
        L.quad(p(s0, d0, y0), p(s0, d1, y0), p(s0, d1, y1), p(s0, d0, y1));
        L.quad(p(s1, d1, y0), p(s1, d0, y0), p(s1, d0, y1), p(s1, d1, y1));
        if (!ends) return F;
        L.quad(p(s0, d1, y1), p(s1, d1, y1), p(s1, d0, y1), p(s0, d0, y1));
        L.quad(p(s0, d0, y0), p(s1, d0, y0), p(s1, d1, y0), p(s0, d1, y0));
        return F;
      },
      slab: (d, depth, outline, holes) => L.slab(p(0, d, 0), p(1, d, 0), depth, outline, holes, { back: false }),
      // a wall with openings { c, w, y0, y1, kind, bars: [across, up], lit: chance of a lit window }
      wall(s0, s1, d, y0, y1, depth, list, rnd, stone) {
        L.mat(...stone);
        F.slab(
          d,
          depth,
          [
            [s0, y0],
            [s1, y0],
            [s1, y1],
            [s0, y1],
          ],
          list.map((o) => L.opening(o.c, o.w, o.y0, o.y1, o.kind || 'flat', 8)),
        );
        for (const o of list) {
          const e = d - depth,
            h = o.w / 2 + 0.03,
            on = rnd() < (o.lit ?? 0.35),
            k = 0.7 + rnd() * 0.5;
          on ? L.mat('glow', [92 * k, 70 * k, 42 * k].map(Math.round)) : L.mat('cable', GLASS);
          F.quad(o.c - h, o.c + h, e + 0.02, o.y0 - 0.03, o.y1 + 0.03);
          const [m, n] = o.bars || [2, 3];
          L.mat('cable', BRONZE);
          for (let i = 1; i < m; i++) F.quad(o.c - h + (2 * h * i) / m - 0.05, o.c - h + (2 * h * i) / m + 0.05, e + 0.07, o.y0, o.y1);
          for (let i = 1; i < n; i++) {
            const y = o.y0 + ((o.y1 - o.y0) * i) / n;
            F.quad(o.c - h, o.c + h, e + 0.07, y - 0.04, y + 0.04);
          }
        }
        L.mat(...stone);
        return F;
      },
      // stone balustrade standing at d, from s0 to s1
      balustrade(s0, s1, d, y, h = 1, step = 0.42) {
        F.block(s0, s1, d - 0.16, d + 0.16, y + h - 0.16, y + h);
        F.block(s0, s1, d - 0.16, d + 0.16, y, y + 0.14);
        const n = Math.max(1, Math.round((s1 - s0) / step));
        for (let i = 0; i < n; i++) {
          const s = s0 + ((i + 0.5) * (s1 - s0)) / n;
          F.block(s - 0.08, s + 0.08, d - 0.07, d + 0.07, y + 0.14, y + h - 0.16, false);
        }
        return F;
      },
    };
  return F;
}
// ring of a fluted shaft: `n` hollows between sharp edges
const flutes = (u, v, r, n, cut = 0.9) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / n) * Math.PI,
      q = i % 2 ? r * cut : r;
    return [u + Math.cos(a) * q, v + Math.sin(a) * q];
  });
// Corinthian column. o.arc draws only the front of an engaged one
function corinthian(L, u, v, r, y0, y1, o = {}) {
  const cap = r * 2.3,
    yb = y0 + r * 0.95,
    yt = y1 - cap,
    n = o.n || 14,
    arc = { arc: o.arc },
    rot = o.rot || 0;
  L.box(u, v, r * 2.7, r * 2.7, y0, y0 + r * 0.36, rot);
  const base = [
    [y0 + r * 0.36, r * 1.32],
    [y0 + r * 0.58, r * 1.32],
    [y0 + r * 0.66, r * 1.1],
    [yb, r * 1.16],
    [yb + 0.02, r],
  ];
  L.lathe(u, v, o.arc ? [base[0], base[1], base[4]] : base, n, arc);
  if (o.arc)
    L.lathe(
      u,
      v,
      [
        [yb, r],
        [yb + (yt - yb) * 0.35, r],
        [yt, r * 0.86],
      ],
      n,
      arc,
    );
  else {
    const m = yb + (yt - yb) * 0.35;
    L.loft(flutes(u, v, r, 20), yb, flutes(u, v, r, 20), m);
    L.loft(flutes(u, v, r, 20), m, flutes(u, v, r * 0.86, 20), yt);
  }
  // capital: bell, two rows of leaves, corner volutes, abacus
  L.lathe(
    u,
    v,
    [
      [yt, r * 0.98],
      [yt + cap * 0.06, r * 0.84],
      [yt + cap * 0.7, r * 0.94],
      [yt + cap * 0.88, r * 1.25],
    ],
    n,
    arc,
  );
  const [a0, a1] = o.arc || [0, 6.28319],
    k = o.arc ? 5 : 8;
  for (let t = 0; t < 2; t++)
    for (let i = 0; i < k; i++) {
      const g = a0 + ((a1 - a0) * (i + (t ? 0.5 : 0))) / (o.arc ? k - 0.5 : k),
        at = (q, w, y) => [u + Math.cos(g) * q - Math.sin(g) * w, v + Math.sin(g) * q + Math.cos(g) * w, y],
        b = yt + cap * (0.05 + t * 0.12),
        h = cap * (0.32 + t * 0.16),
        w = r * 0.33;
      L.quad(at(r * 0.9, -w, b), at(r * 0.9, w, b), at(r * 1.08, w * 0.9, b + h), at(r * 1.08, -w * 0.9, b + h));
      L.quad(at(r * 1.08, -w * 0.9, b + h), at(r * 1.08, w * 0.9, b + h), at(r * 1.34, w * 0.5, b + h * 0.86), at(r * 1.34, -w * 0.5, b + h * 0.86));
    }
  for (let i = 0; i < 4; i++) {
    const g = rot + Math.PI / 4 + (i * Math.PI) / 2;
    if (o.arc && Math.cos(g - (a0 + a1) / 2) < 0) continue;
    L.box(u + Math.cos(g) * r * 1.42, v + Math.sin(g) * r * 1.42, r * 0.5, r * 0.3, yt + cap * 0.62, yt + cap * 0.88, g);
  }
  return L.box(u, v, r * 2.75, r * 2.75, yt + cap * 0.88, y1, rot, true);
}
// Greek Doric column: no base, sharp flutes, cushion and square slab on top
function doric(L, u, v, r, y0, y1) {
  const top = r * 0.79,
    ye = y1 - 0.92;
  const m = y0 + (ye - y0) * 0.45;
  L.loft(flutes(u, v, r, 20, 0.925), y0, flutes(u, v, r * 0.93, 20, 0.925), m);
  L.loft(flutes(u, v, r * 0.93, 20, 0.925), m, flutes(u, v, top, 20, 0.925), ye);
  L.lathe(
    u,
    v,
    [
      [ye, top],
      [ye + 0.12, top * 1.04],
      [y1 - 0.45, r * 1.12],
      [y1 - 0.38, r * 1.12],
    ],
    16,
  );
  return L.box(u, v, r * 2.3, r * 2.3, y1 - 0.38, y1, 0, true);
}
// a draped standing figure of height h facing heading f. hands: [forward, sideways, up] of the right and left hand as parts of h
function figure(L, u, v, y, h, f = FRONT, o = {}) {
  const n = o.n || 8,
    c = Math.cos(f),
    s = Math.sin(f),
    lean = o.lean || 0,
    at = (a, b, t) => [u + (c * (a + lean * t) - s * b) * h, v + (s * (a + lean * t) + c * b) * h, y + t * h];
  L.lathe(
    u,
    v,
    [
      [y, 0.17 * h],
      [y + 0.07 * h, 0.155 * h],
      [y + 0.35 * h, 0.12 * h],
      [y + 0.5 * h, 0.12 * h],
      [y + 0.6 * h, 0.092 * h],
      [y + 0.73 * h, 0.128 * h],
      [y + 0.8 * h, 0.115 * h],
      [y + 0.84 * h, 0.045 * h],
      [y + 0.88 * h, 0.042 * h],
    ],
    n,
  );
  const H = at(0.015, 0, 0);
  L.lathe(
    H[0],
    H[1],
    [
      [y + 0.86 * h, 0.03 * h],
      [y + 0.9 * h, 0.062 * h],
      [y + 0.95 * h, 0.068 * h],
      [y + 0.985 * h, 0.045 * h],
      [y + h, 0],
    ],
    n,
  );
  const hands = o.hands || [
    [0.13, -0.13, 0.52],
    [0.12, 0.14, 0.5],
  ];
  hands.forEach((q, i) => {
    const k = i ? 1 : -1,
      sh = at(0, 0.12 * k, 0.79),
      el = at(q[0] * 0.35, 0.12 * k + (q[1] - 0.12 * k) * 0.55 + 0.03 * k, (0.79 + q[2]) / 2 - 0.02);
    L.rod(sh, el, 0.04 * h, 5, 0.034 * h);
    L.rod(el, at(...q), 0.034 * h, 5, 0.024 * h);
  });
  return at;
}
// a seated, draped figure on a throne; h is its height as it sits
function seated(L, u, v, y, h, f = FRONT, o = {}) {
  const c = Math.cos(f),
    s = Math.sin(f),
    lean = o.lean || 0,
    at = (a, b, t) => [u + (c * a - s * b) * h, v + (s * a + c * b) * h, y + t * h],
    box = (a, b, la, lb, y0, y1) => L.box(...at(a, b, 0).slice(0, 2), la * h, lb * h, y + y0 * h, y + y1 * h, f),
    pad = (a, la, lb) => L.rect(...at(a, 0, 0).slice(0, 2), la * h, lb * h, f);
  box(-0.2, 0, 0.5, 0.62, 0, 0.34);
  if (o.throne !== false) {
    box(-0.36, 0, 0.14, 0.62, 0.34, 0.86);
    box(-0.12, 0.28, 0.4, 0.09, 0.34, 0.5);
    box(-0.12, -0.28, 0.4, 0.09, 0.34, 0.5);
  }
  L.loft(pad(0.2, 0.36, 0.5), y, pad(0.12, 0.34, 0.4), y + 0.42 * h);
  L.loft(pad(0.12, 0.34, 0.4), y + 0.42 * h, pad(-0.02, 0.36, 0.32), y + 0.5 * h, { roof: 'same' });
  const T = at(-0.1 + lean * 0.5, 0, 0);
  L.lathe(
    T[0],
    T[1],
    [
      [y + 0.4 * h, 0.16 * h],
      [y + 0.55 * h, 0.13 * h],
      [y + 0.7 * h, 0.165 * h],
      [y + 0.78 * h, 0.14 * h],
      [y + 0.82 * h, 0.055 * h],
      [y + 0.85 * h, 0.05 * h],
    ],
    9,
  );
  const H = at(-0.08 + lean, 0, 0);
  L.lathe(
    H[0],
    H[1],
    [
      [y + 0.82 * h, 0.04 * h],
      [y + 0.87 * h, 0.075 * h],
      [y + 0.93 * h, 0.082 * h],
      [y + 0.975 * h, 0.055 * h],
      [y + h, 0],
    ],
    9,
  );
  const hands = o.hands || [
    [0.12, -0.25, 0.5],
    [0.12, 0.25, 0.5],
  ];
  hands.forEach((q, i) => {
    const k = i ? 1 : -1,
      sh = at(-0.1 + lean * 0.5, 0.15 * k, 0.75),
      el = at(q[0] * 0.3 - 0.05, 0.12 * k + (q[1] - 0.12 * k) * 0.7 + 0.05 * k, (0.75 + q[2]) / 2 - 0.03);
    L.rod(sh, el, 0.05 * h, 6, 0.042 * h);
    L.rod(el, at(...q), 0.042 * h, 6, 0.03 * h);
  });
  return at;
}
// a lying animal, `l` long, head towards heading f
function beast(L, u, v, y, l, f) {
  const c = Math.cos(f),
    s = Math.sin(f),
    at = (a, b, t) => [u + (c * a - s * b) * l, v + (s * a + c * b) * l, y + t * l];
  L.rod(at(-0.4, 0, 0.15), at(0.22, 0, 0.19), 0.16 * l, 8, 0.17 * l);
  L.rod(at(0.18, 0, 0.22), at(0.4, 0, 0.37), 0.17 * l, 8, 0.12 * l);
  L.rod(at(0.38, 0, 0.36), at(0.56, 0, 0.32), 0.12 * l, 8, 0.06 * l);
  for (const k of [-1, 1]) L.rod(at(0.12, 0.1 * k, 0.05), at(0.56, 0.1 * k, 0.04), 0.05 * l, 5);
  L.rod(at(-0.36, 0.14, 0.09), at(-0.1, 0.2, 0.07), 0.08 * l, 5);
}

// ---------------------------------------------------------------- New York Stock Exchange
const MAIN = [
    [-20.7, 3.4],
    [20.7, 3.4],
    [20.7, 30],
    [23.3, 43],
    [-14.2, 44],
    [-14.8, 21.6],
    [-19, 21.6],
  ],
  ANNEX = [
    [20.75, 0.9],
    [36.4, -0.4],
    [39.8, 2.4],
    [50.4, 40.4],
    [49.2, 43],
    [23.4, 43.9],
    [20.75, 30],
  ];
function exchange(L) {
  const rnd = random(1903),
    F = side(L, [0, 0], [1, 0]), // s is simply u
    bay = 4.4,
    bays = Array.from({ length: 7 }, (_, i) => (i - 3) * bay),
    stone = ['stone', WHITE, { flood: 0.27 }],
    P1 = 9.6, // top of the podium, foot of the columns
    C1 = 25.6, // top of the columns: 16 m
    E1 = 28.8; // top of the cornice
  // body behind the temple front, and the plant floors on its roof
  L.facade('deco', MARBLE, { flood: 0.07, seed: 60 });
  L.prism(MAIN, -1.8, 34, { base: -0.4 });
  L.mat('stone', MARBLE);
  L.prism(L.rect(0.5, 26, 32, 28), 34, 41.5);
  L.mat('metal', [120, 122, 122]);
  for (let i = 0; i < 4; i++) L.box(-10 + i * 7, 24, 4.4, 9, 41.5, 43.6);
  annex(L);

  // podium: two rusticated storeys
  L.mat(...stone);
  L.prism(L.rect(0, 2.2, 41.4, 2.4), -1.8, P1, { roof: 'same' });
  const doors = bays.map((u) => ({ c: u, w: 2.1, y0: Math.max(-1.6, L.ground(u, 0) + 0.12), y1: 3.95, bars: [2, 4], lit: 0.75 })),
    arches = bays.map((u) => ({ c: u, w: 2.1, y0: 5.55, y1: 8.55, kind: 'round', bars: [2, 3], lit: 0.8 }));
  F.wall(-20.7, 20.7, -0.12, -1.8, P1, 0.75, [...doors, ...arches], rnd, stone);
  const edge = [-20.7, ...bays.flatMap((u) => [u - 1, u + 1]), 20.7]; // piers between the openings
  const course = (y0, y1, half) => {
    for (let i = 0; i < edge.length; i += 2)
      F.block(edge[i] + (i ? half - 1 : 0), edge[i + 1] - (i < 14 ? half - 1 : 0), -0.12, 0, y0, y1);
  };
  for (let y = -1.36; y < 3.9; y += 0.62) course(y + 0.05, y + 0.62, 1.05);
  F.block(-20.7, 20.7, -0.12, 0.02, 4.0, 4.55);
  for (const u of bays) F.block(u - 0.3, u + 0.3, 0, 0.2, 3.9, 4.6);
  F.block(-20.7, 20.7, -0.12, 0.3, 4.68, 5.05);
  for (let y = 5.05; y < 8.9; y += 0.65) course(y + 0.05, Math.min(y + 0.65, 8.95), y < 7.3 ? 1.05 : 1.6);
  for (const u of bays)
    for (let i = 0; i < 9; i++) {
      const g = (k, r) => [u + Math.cos((k / 9) * Math.PI) * r, 7.5 + Math.sin((k / 9) * Math.PI) * r * (r > 1.2 ? 0.92 : 1)],
        q = i === 4 ? 0.16 : 0.05;
      F.slab(q, 0.2, [g(i + 0.05, 1.05), g(i + 0.05, 1.56), g(i + 0.95, 1.56), g(i + 0.95, 1.05)]);
    }
  // carved panels between the arches
  for (let i = 0; i < 6; i++) L.ball(bays[i] + bay / 2, -0.02, 8.35, 0.3, 6);
  F.block(-20.7, 20.7, -0.12, 0.28, 8.98, 9.25);
  F.block(-20.7, 20.7, -0.12, 0.5, 9.25, P1);
  // balconies
  for (const u of bays) {
    F.block(u - 1.65, u + 1.65, 0, 1.15, 5.08, 5.32);
    F.balustrade(u - 1.6, u + 1.6, 0.98, 5.32, 0.95, 0.36);
    for (const k of [-1, 1]) {
      F.block(u + k * 1.6 - 0.14, u + k * 1.6 + 0.14, 0.82, 1.14, 5.32, 6.3);
      F.block(u + k * 1.6 - 0.12, u + k * 1.6 + 0.12, 0, 0.9, 6.12, 6.26);
      F.block(u + k * 1.6 - 0.07, u + k * 1.6 + 0.07, 0.3, 0.46, 5.32, 6.12, false);
      F.block(u + k * 1.25 - 0.18, u + k * 1.25 + 0.18, 0, 0.75, 4.55, 5.08);
      F.block(u + k * 1.25 - 0.15, u + k * 1.25 + 0.15, 0, 0.4, 4.1, 4.55);
    }
  }

  // the wall of glass behind the columns
  const gx = 14.4,
    nx = 21,
    ny = 8;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const k = 0.78 + 0.34 * rnd();
      L.mat('glow', [104 * k, 80 * k, 50 * k].map(Math.round));
      const a = -gx + (2 * gx * i) / nx,
        b = 10.2 + (14.9 * j) / ny;
      F.quad(a, a + (2 * gx) / nx, -3.3, b, b + 14.9 / ny);
    }
  L.mat('cable', [62, 56, 46]);
  for (let i = 0; i <= nx; i++) {
    const a = -gx + (2 * gx * i) / nx,
      w = i % 3 ? 0.07 : 0.24;
    F.block(a - w, a + w, -3.3, i % 3 ? -3.16 : -2.95, 10.1, 25.3, false);
  }
  for (let j = 0; j <= ny; j++) {
    const b = 10.2 + (14.9 * j) / ny,
      w = j === 0 || j === ny || j === 5 ? 0.2 : 0.06;
    F.block(-gx, gx, -3.3, -3.1, b - w, b + w);
  }
  // six columns between square piers
  L.mat('stone', WHITE, { flood: 0.4 });
  for (let i = 0; i < 6; i++) corinthian(L, (i - 2.5) * bay, 1.55, 0.76, P1, C1);
  L.mat(...stone);
  for (const k of [-1, 1]) {
    const u = k * 15.45;
    F.block(u - 0.98, u + 0.98, -3.4, -0.62, P1, P1 + 0.5);
    F.block(u - 0.82, u + 0.82, -3.4, -0.76, P1 + 0.5, C1 - 1.7, false);
    for (let j = 0; j < 4; j++) F.block(u - 0.82 - j * 0.07, u + 0.82 + j * 0.07, -3.4, -0.72 + j * 0.06, C1 - 1.7 + j * 0.42, C1 - 1.7 + (j + 1) * 0.42);
    // the plain end bays
    L.prism(L.rect(k * 18.55, 2.3, 4.3, 2.2), P1, E1, { roof: 'same' });
    F.block(k * 19.6 - 0.8, k * 19.6 + 0.8, -1.3, -0.95, P1, C1, false);
    F.block(k * 17.15 - 0.55, k * 17.15 + 0.55, -1.3, -0.95, P1, C1, false);
    const [a, b] = k > 0 ? [16.9, 20.7] : [-20.7, -16.9];
    F.block(a, b, -1.3, -0.85, C1, 27);
    F.block(a, b, -1.3, -0.92, 27, 28.05);
    F.block(a - 0.2, b + (k > 0 ? 0.1 : 0.2), -1.3, -0.1, 28.05, E1);
    F.block(a, b, -3.4, -1.05, E1, E1 + 0.5);
    F.balustrade(a + 0.2, b - 0.2, -1.3, E1 + 0.5, 1.1, 0.5);
  }
  // entablature with the name, dentils and a deep cornice
  const T = 16.9;
  F.block(-T, T, -3.4, -0.78, C1, C1 + 0.55);
  F.block(-T, T, -3.4, -0.7, C1 + 0.55, C1 + 1.15);
  F.block(-T, T, -3.4, -0.6, C1 + 1.15, C1 + 1.35);
  F.block(-T, T, -3.4, -0.8, C1 + 1.35, C1 + 2.5, false);
  F.block(-T, T, -3.4, -0.55, C1 + 2.45, C1 + 2.6);
  for (let i = 0; i < 56; i++) F.block(-16.7 + i * 0.607 - 0.17, -16.7 + i * 0.607 + 0.17, -0.8, -0.35, C1 + 2.6, C1 + 2.9);
  F.block(-T - 0.4, T + 0.4, -3.4, 0.2, C1 + 2.9, E1 - 0.12);
  F.block(-T - 0.5, T + 0.5, -3.4, 0.32, E1 - 0.12, E1);
  const name = 'NEW YORK STOCK EXCHANGE',
    nh = 0.82;
  L.mat('cable', [66, 58, 46]);
  L.text(name, [-L.textWidth(name, nh) / 2, 0.76, C1 + 1.52], 0, nh, 0.06);
  // pediment
  L.mat(...stone);
  const rake = 5.9,
    tri = (w, y, h) => [
      [-w, y],
      [w, y],
      [0, y + h],
    ];
  F.slab(0.32, 5, tri(T + 0.5, E1, rake), [tri(T - 2.0, E1 + 0.02, rake * 0.855)]);
  F.slab(-0.25, 1.2, tri(T - 1.9, E1, rake * 0.86), [tri(T - 3.3, E1 + 0.02, rake * 0.775)]);
  L.mat('stone', JOINT, { flood: 0.3 });
  F.slab(-1.15, 0, tri(T, E1, rake));
  L.mat('stone', WHITE, { flood: 0.45 });
  const y = E1 + 0.12;
  F.block(-14, 14, -1.15, -0.1, E1, y);
  // Integrity in the middle with arms held out, then science and industry on one side, farming and mining on the other
  figure(L, 0, 0.62, y, 4.35, FRONT, {
    n: 10,
    hands: [
      [0.08, -0.36, 0.66],
      [0.08, 0.36, 0.66],
    ],
  });
  F.slab(-0.95, 0.12, [
    [-1.5, y + 2.2],
    [1.5, y + 2.2],
    [0.75, y + 3.75],
    [-0.75, y + 3.75],
  ]);
  for (const k of [-1, 1]) {
    figure(L, k * 1.25, 0.45, y, 1.75, FRONT, { n: 6 });
    figure(L, k * 2.75, 0.7, y, 3.5, FRONT + k * 0.5, { n: 7, lean: 0.08 });
    figure(L, k * 4.5, 0.55, y, 3.0, FRONT - k * 0.6, { n: 7, lean: 0.12, hands: [[0.2, -0.1, 0.4], [0.2, 0.1, 0.42]] });
    figure(L, k * 6.2, 0.7, y, 2.5, FRONT + k * 0.8, { n: 7, hands: [[0.2, -0.1, 0.35], [0.1, 0.2, 0.6]] });
    seated(L, k * 8.2, 0.75, y, 1.95, FRONT + k * 0.9, { throne: false });
    // the last figure on each side lies along the floor of the pediment
    L.rod([k * 9.6, 0.6, y + 0.75], [k * 10.6, 0.6, y + 0.32], 0.3, 7, 0.26);
    L.rod([k * 10.5, 0.6, y + 0.34], [k * 12.4, 0.55, y + 0.12], 0.25, 7, 0.12);
    L.ball(k * 9.4, 0.6, y + 1.05, 0.23, 7);
  }
  // attic balustrade behind the pediment
  L.mat('stone', MARBLE, { flood: 0.15 });
  F.block(-20.9, 20.9, -4, -3.15, 33.4, 34.05);
  for (let i = 0; i < 6; i++) F.balustrade(-20.4 + i * 6.8 + 0.4, -20.4 + (i + 1) * 6.8 - 0.4, -3.7, 34.05, 1.1, 0.62);
  for (let i = 0; i <= 6; i++) F.block(-20.4 + i * 6.8 - 0.4, -20.4 + i * 6.8 + 0.4, -3.95, -3.42, 34.05, 35.25);

  flag(L, F, 7.7, 25.2, 8.1);
  for (const u of [-15, -5, 5, 15]) L.light(u, -4, 11, [1, 0.8, 0.52]);
  if (treeSeason()) tree(L, -7, -18.5, 19);
}
// the great flag hung across the middle columns: half width w, top edge y, drop h
function flag(L, F, w, y, h) {
  const n = 12,
    at = (s, t) => [s, 0.26 + 0.16 * Math.sin(s * 1.43) * (0.35 + t) + 0.05 * Math.sin(s * 3.1 + 1), y - t * h],
    part = (s0, s1, t0, t1, m, lift = 0) => {
      for (let i = 0; i < m; i++) {
        const p = (s, t) => ((s = at(s, t)), [s[0], s[1] - lift, s[2]]),
          a = s0 + ((s1 - s0) * i) / m,
          b = s0 + ((s1 - s0) * (i + 1)) / m;
        L.quad(p(a, t1), p(b, t1), p(b, t0), p(a, t0));
      }
    },
    cw = w * 0.8; // the blue field is two fifths of the length
  for (let i = 0; i < 13; i++) {
    L.mat('awning', i % 2 ? [236, 232, 222] : [178, 26, 40], { flood: 0.35 });
    if (i < 7) part(-w + cw, w, i / 13, (i + 1) / 13, 8);
    else part(-w, w, i / 13, (i + 1) / 13, n);
  }
  L.mat('awning', [30, 38, 84], { flood: 0.35 });
  part(-w, -w + cw, 0, 7 / 13, 5);
  L.mat('awning', [240, 238, 230], { flood: 0.35 });
  const H = (h * 7) / 13;
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < (r % 2 ? 5 : 6); c++) {
      const s = -w + (cw * (c * 2 + (r % 2 ? 2 : 1))) / 12,
        t = (H * (r + 1)) / 10 / h,
        q = (k, e) => {
          const a = Math.PI / 2 + (k * Math.PI) / 5,
            m = at(s + Math.cos(a) * e, t);
          return [m[0], m[1] - 0.045, m[2] + Math.sin(a) * e];
        },
        o = q(0, 0);
      for (let k = 0; k < 5; k++) L.quad(o, q(k * 2 - 1, 0.07), q(k * 2, 0.18), q(k * 2 + 1, 0.07));
    }
}
// the Christmas tree on Broad Street
function tree(L, u, v, h) {
  const g = L.ground(u, v),
    rnd = random(1923),
    R = h * 0.235,
    y0 = g + 1.7,
    tiers = 11,
    rad = (y) => R * Math.pow(1 - (y - y0) / (h - 1.4), 0.92) + 0.12;
  L.mat('wood', [82, 62, 44]);
  L.cyl(u, v, 0.34, g - 0.3, y0 + 1, 8);
  L.mat('awning', [26, 58, 34]);
  for (let i = 0; i < tiers; i++) {
    const a = y0 + ((h - 2) * i) / tiers,
      b = a + ((h - 2) / tiers) * 1.75,
      n = 15,
      star = (q, k) =>
        Array.from({ length: n * 2 }, (_, j) => {
          const t = (j / n) * Math.PI + i * 0.37,
            e = q * (j % 2 ? k : 1);
          return [u + Math.cos(t) * e, v + Math.sin(t) * e];
        });
    L.mat('awning', i % 2 ? [28, 64, 36] : [24, 54, 32]);
    L.loft(star(rad(a), 0.8), a, star(rad(Math.min(b, y0 + h - 2)) * 0.5, 0.94), Math.min(b, y0 + h - 1.7));
    L.flat(star(rad(a), 0.8), a + 0.02, 'same', true);
  }
  // lights
  const hues = [
    [255, 190, 96],
    [255, 60, 40],
    [255, 190, 96],
    [60, 200, 90],
    [90, 140, 255],
  ];
  for (let i = 0; i < 330; i++) {
    const t = 1 - Math.sqrt(1 - (i + 0.5) / 345),
      f = t * tiers,
      a = y0 + ((h - 2) * f) / tiers,
      e = (rad(y0 + ((h - 2) * Math.floor(f)) / tiers) * (1 - (f % 1) * 0.36) + 0.04) * (0.93 + rnd() * 0.05),
      k = i * 2.39996;
    L.mat('glow', hues[Math.floor(rnd() * 5)]);
    gem(L, u + Math.cos(k) * e, v + Math.sin(k) * e, a, 0.085);
  }
  L.mat('glow', [255, 214, 130]);
  const top = y0 + h - 1.5;
  for (const r of [0, Math.PI / 2]) {
    const q = (k, e) => [
      u + Math.cos(r) * Math.sin((k * Math.PI) / 5) * e,
      v + Math.sin(r) * Math.sin((k * Math.PI) / 5) * e,
      top + Math.cos((k * Math.PI) / 5) * e,
    ];
    for (let k = 0; k < 5; k++) L.quad([u, v, top], q(k * 2 - 1, 0.32), q(k * 2, 0.85), q(k * 2 + 1, 0.32));
  }
  // low fence and a planted base
  L.mat('awning', [30, 60, 34]);
  L.lathe(
    u,
    v,
    [
      [g - 0.3, 3.3],
      [g + 0.5, 3.2],
      [g + 0.75, 2.6],
      [g + 0.8, 0],
    ],
    20,
  );
  L.mat('wood', [120, 30, 28]);
  L.lathe(
    u,
    v,
    [
      [g - 0.3, 3.45],
      [g + 0.42, 3.45],
      [g + 0.42, 3.2],
    ],
    20,
    { smooth: false },
  );
  L.light(u, v, 13, [1, 0.72, 0.42]).bead(u, v, top);
}
function gem(L, u, v, y, r) {
  const q = [
    [u + r, v, y],
    [u, v + r, y],
    [u - r, v, y],
    [u, v - r, y],
  ];
  for (let i = 0; i < 4; i++) {
    L.tri(q[i], q[(i + 1) % 4], [u, v, y + r * 1.3]);
    L.tri(q[(i + 1) % 4], q[i], [u, v, y - r * 1.3]);
  }
}
// 11 Wall Street: plain white marble tower with set-backs on the corner of Broad and Wall
function annexMass(L) {
  L.facade('deco', MARBLE, { flood: 0.06, seed: 60 });
  const o = { base: 9.6 };
  L.prism(ANNEX, 9.6, 36.6, o);
  L.prism(
    [
      [22.7, 3.4],
      [38, 3],
      [46, 32.8],
      [22.7, 33.2],
    ],
    36.6,
    79.8,
    o,
  );
  L.prism(
    [
      [23.3, 33.25],
      [45, 33],
      [47.4, 41.4],
      [23.3, 42.8],
    ],
    36.6,
    84,
    o,
  );
  L.prism(
    [
      [24, 6.3],
      [36.1, 6.2],
      [43, 31.5],
      [24, 31.7],
    ],
    79.8,
    97.4,
    o,
  );
  L.mat('stone', MARBLE);
  L.gable(31.6, 19, 19, 11, 97.4, 105.5, 1.45, 0.7);
}
function annex(L) {
  const rnd = random(11),
    stone = ['stone', MARBLE, { flood: 0.12 }];
  annexMass(L);
  L.mat(...stone);
  L.prism(offset(ANNEX, -0.65), -1.8, 9.6, { roof: false });
  for (let i = 0; i < 4; i++) {
    const F = side(L, ANNEX[i], ANNEX[i + 1]),
      n = [3, 1, 8, 0][i],
      list = Array.from({ length: n }, (_, k) => {
        const c = (F.l * (k + 0.5)) / n,
          p = F.p(c, 0, 0);
        return { c, w: i === 1 ? 2.2 : 2.7, y0: L.ground(p[0], p[1]) + (i === 1 ? 0.1 : 0.9), y1: 7.9, kind: 'round', bars: [2, 4], lit: 0.7 };
      });
    F.wall(0, F.l, 0, -1.8, 9.6, 0.6, list, rnd, stone);
    for (const o of list) {
      F.block(o.c - 0.28, o.c + 0.28, 0, 0.2, 7.7, 8.75);
      F.block(o.c - o.w / 2 - 0.5, o.c + o.w / 2 + 0.5, 0, 0.28, 8.75, 8.95);
    }
    if (n > 1) for (let k = 0; k <= n; k++) F.block((F.l * k) / n - (k ? 0.45 : 0), (F.l * k) / n + (k < n ? 0.45 : 0), 0, 0.16, -1.8, 9.05, false);
  }
  band(L, ANNEX, 0.35, 9.05, 9.6);
  band(L, ANNEX, 0.3, 28.2, 28.8);
  band(L, ANNEX, 0.75, 35.8, 36.6, -2);
  L.light(39, -3, 9, [1, 0.8, 0.52]);
}

// ---------------------------------------------------------------- Federal Hall
function hall(L) {
  const rnd = random(1842),
    stone = ['stone', WHITE, { flood: 0.27 }],
    S = 3.2, // floor of the temple above Wall Street
    top = S + 9.75, // the columns are 32 feet high
    A = 13.9, // half width of the beams
    back = 55.6,
    F = side(L, [0, 0], [1, 0]),
    G = side(L, [0, back], [-1, back]); // the Pine Street end
  L.mat(...stone);
  L.prism(L.rect(0, back / 2, 28.4, back), -1.2, S, { roof: 'same' });
  band(L, L.rect(0, back / 2, 28.4, back), 0.12, S - 0.35, S, -0.4);
  // eighteen steps between two great blocks, Washington in the middle
  L.stairs([0, -6.5], [0, 0], 23.4, -0.25, S, 19);
  for (const k of [-1, 1]) {
    L.box(k * 12.95, -3.2, 2.5, 6.8, -1, S);
    L.box(k * 12.95, -3.2, 2.7, 7, S - 0.3, S + 0.03, 0, true);
  }
  L.stairs([0, back + 2.6], [0, back], 26, Math.min(1.9, L.ground(0, back + 2.6) - 0.1), S, 7);
  L.mat('stone', GRANITE, { flood: 0.2 });
  L.box(0, -5.35, 2.7, 2.7, -0.8, 0.55);
  L.box(0, -5.35, 2.1, 2.1, 0.55, 3.05);
  L.box(0, -5.35, 2.5, 2.5, 3.05, 3.35, 0, true);
  washington(L, 0, -5.35, 3.35, 3.75);
  // columns, front and back
  L.mat('stone', WHITE, { flood: 0.34 });
  for (let i = 0; i < 8; i++)
    for (const v of [1.4, back - 1.4]) doric(L, -13 + (i * 26) / 7, v, 0.87, S, top);
  // walls of the hall
  const w = 13.25,
    v0 = 5.3,
    v1 = back - 5.3;
  for (const [a, b, door] of [
    [[-w, v0], [w, v0], true],
    [[w, v1], [-w, v1], true],
    [[w, v0], [w, v1], false],
    [[-w, v1], [-w, v0], false],
  ]) {
    const W = side(L, a, b),
      list = [];
    if (door) {
      list.push({ c: W.l / 2, w: 2.5, y0: S + 0.05, y1: S + 5.9, bars: [2, 5], lit: 1 });
      for (const k of [-1, 1]) list.push({ c: W.l / 2 + k * 7.4, w: 1.5, y0: S + 1.3, y1: S + 4.6, bars: [2, 4], lit: 0.5 });
    } else
      for (let i = 0; i < 12; i++)
        for (const y of [S + 1.2, S + 5.5]) list.push({ c: (W.l * (i + 0.5)) / 12, w: 1.25, y0: y, y1: y + 2.5, bars: [2, 3], lit: 0.45 });
    W.wall(0, W.l, 0, S, top, 0.45, list, rnd, stone);
    if (door) {
      const c = W.l / 2;
      for (const k of [-1, 1]) W.block(c + k * 1.55 - 0.3, c + k * 1.55 + 0.3, 0, 0.16, S, S + 5.95);
      W.block(c - 2.05, c + 2.05, 0, 0.32, S + 5.95, S + 6.5);
      for (const s of [0.6, W.l - 0.6]) W.block(s - 0.6, s + 0.6, 0, 0.3, S, top, false);
    } else
      for (let i = 0; i <= 12; i++) {
        const s = Math.min(W.l - 0.55, Math.max(0.55, (W.l * i) / 12));
        W.block(s - 0.55, s + 0.55, 0, 0.42, S, top - 0.55, false);
        W.block(s - 0.62, s + 0.62, 0, 0.5, top - 0.55, top);
      }
  }
  // entablature: architrave, triglyphs, cornice
  const R = L.rect(0, back / 2, A * 2, back - 1),
    y1 = top + 1.05,
    y2 = y1 + 1.1,
    y3 = y2 + 0.55;
  L.mat(...stone);
  L.prism(R, top, y2, { roof: false, bottom: true });
  band(L, R, 0.1, y1 - 0.14, y1);
  R.forEach((a, k) => {
    const W = side(L, a, R[(k + 1) % 4]),
      n = k % 2 ? 29 : 15;
    for (let i = 0; i < n; i++) {
      const s = 0.45 + ((W.l - 0.9) * i) / (n - 1);
      for (const e of [-0.3, 0, 0.3]) W.block(s + e - 0.115, s + e + 0.115, 0, 0.09, y1, y2, false);
      W.block(s - 0.42, s + 0.42, 0.1, 0.55, y2 - 0.02, y2 + 0.12);
    }
  });
  band(L, R, 0.7, y2 + 0.1, y3 - 0.13);
  band(L, R, 0.82, y3 - 0.13, y3);
  // pediments and the long roof
  const e = A + 0.82,
    rise = 4.25,
    tri = (q, y, h) => [
      [-q, y],
      [q, y],
      [0, y + h],
    ];
  for (const E of [F, G]) {
    const d = E === F ? 0.32 : 0.32;
    E.slab(d, 1.4, tri(e, y3, rise), [tri(e - 2.2, y3 + 0.02, rise * 0.845)]);
    E.slab(-0.55, 0, tri(e - 0.6, y3, rise * 0.95));
  }
  L.mat('stone', [168, 165, 157], { flood: 0.05 });
  const ridge = y3 + rise + 0.02;
  L.quad([e, -0.3, y3 + 0.02], [e, back + 0.3, y3 + 0.02], [0, back + 0.3, ridge], [0, -0.3, ridge]);
  L.quad([-e, back + 0.3, y3 + 0.02], [-e, -0.3, y3 + 0.02], [0, -0.3, ridge], [0, back + 0.3, ridge]);
  for (let i = 1; i < 19; i++)
    for (const k of [-1, 1]) L.beam([k * e * 0.98, (back * i) / 19, y3 + 0.1], [0, (back * i) / 19, ridge], 0.05);
  // light in the portico and on the steps
  L.mat('glow', [255, 205, 130]);
  for (const k of [-1, 1]) {
    L.ball(k * 2.6, 4.75, S + 4.1, 0.2, 8);
    L.light(k * 8, -9, 10, [1, 0.82, 0.55]);
  }
  L.light(0, back + 5, 9, [1, 0.82, 0.55]);
}
// George Washington in bronze, right hand held out, cloak behind him
function washington(L, u, v, y, h) {
  L.mat('metal', [74, 66, 50], { flood: 0.3 });
  const at = (a, b, t) => [u + b * h, v - a * h, y + t * h]; // forward is towards Wall Street, b to the viewer's right
  L.box(u, v, h * 0.42, h * 0.42, y, y + 0.035 * h);
  for (const [k, f] of [
    [-1, 0.06],
    [1, -0.03],
  ]) {
    L.rod(at(f, k * 0.065, 0.03), at(f * 0.6, k * 0.055, 0.28), 0.036 * h, 7, 0.045 * h);
    L.rod(at(f * 0.6, k * 0.055, 0.27), at(0, k * 0.045, 0.5), 0.048 * h, 7, 0.062 * h);
    L.box(...at(f + 0.04, k * 0.07, 0).slice(0, 2), 0.06 * h, 0.15 * h, y + 0.03 * h, y + 0.07 * h);
  }
  // coat with skirts, waistcoat, shoulders
  L.lathe(
    u,
    v + 0.01 * h,
    [
      [y + 0.31 * h, 0.125 * h],
      [y + 0.45 * h, 0.105 * h],
      [y + 0.57 * h, 0.088 * h],
      [y + 0.7 * h, 0.115 * h],
      [y + 0.79 * h, 0.115 * h],
      [y + 0.835 * h, 0.05 * h],
      [y + 0.87 * h, 0.043 * h],
    ],
    12,
  );
  const H = at(0.018, 0, 0);
  L.lathe(
    H[0],
    H[1],
    [
      [y + 0.855 * h, 0.03 * h],
      [y + 0.885 * h, 0.053 * h],
      [y + 0.94 * h, 0.063 * h],
      [y + 0.985 * h, 0.045 * h],
      [y + h, 0],
    ],
    10,
  );
  L.rod(at(-0.03, 0, 0.93), at(-0.06, 0, 0.84), 0.035 * h, 6, 0.02 * h);
  // right arm (the viewer's left) forward and down, left arm on the chair at his side
  L.rod(at(0, -0.12, 0.785), at(0.05, -0.17, 0.63), 0.042 * h, 7, 0.036 * h);
  L.rod(at(0.05, -0.17, 0.63), at(0.23, -0.17, 0.57), 0.036 * h, 7, 0.026 * h);
  L.rod(at(0, 0.12, 0.785), at(-0.02, 0.18, 0.62), 0.042 * h, 7, 0.036 * h);
  L.rod(at(-0.02, 0.18, 0.62), at(0.08, 0.17, 0.5), 0.036 * h, 7, 0.028 * h);
  // cloak over the shoulder and down to the plinth, over a bundle of rods
  L.loft(L.rect(u + 0.08 * h, v + 0.12 * h, 0.36 * h, 0.1 * h), y + 0.03 * h, L.rect(u + 0.03 * h, v + 0.07 * h, 0.25 * h, 0.09 * h), y + 0.8 * h, { roof: 'same' });
  L.cyl(...at(-0.02, 0.18, 0).slice(0, 2), 0.05 * h, y + 0.03 * h, y + 0.48 * h, 8);
}

// ---------------------------------------------------------------- U.S. Custom House, Bowling Green
const HOUSE = [
    [-29, 0],
    [28.8, 0],
    [28.8, 1.4],
    [31, 1.4],
    [33, 16.3],
    [31.6, 16.4],
    [39.6, 74.4],
    [40.8, 74.2],
    [42.4, 88.6],
    [18.5, 89.3],
    [18.4, 85.6],
    [-17.4, 86],
    [-17.2, 89.6],
    [-43.4, 89.8],
    [-41.6, 74.8],
    [-40, 75.1],
    [-32.2, 16.6],
    [-33.4, 16.3],
    [-31.4, 1.2],
    [-29, 1.2],
  ],
  COURT = [
    [-9.8, 28.9],
    [12, 28.8],
    [18.4, 73.7],
    [-16.8, 73.7],
  ];
const B1 = 4.9, // top of the ground storey, foot of the 44 columns
  B2 = 17.3, // top of the columns
  B3 = 20, // cornice
  B4 = 24.5, // eaves of the mansard
  B5 = 29.6; // its top
const FRONT_COLS = [4.9, 7.1, 13, 18.9, 24.8, 27].flatMap((u) => [-u, u]);
function mansard(L) {
  const U = offset(HOUSE, -1.1),
    hi = offset(U, -3.4);
  L.mat('slate', [110, 90, 80], { seed: 206 });
  L.loft(offset(U, -0.5), B4, offset(U, -2.6), B5 - 0.7);
  L.loft(offset(U, -2.6), B5 - 0.7, hi, B5);
  // flat roof with the court left open: one outline, joined by a slit
  L.mat('roof', [90, 88, 84]);
  L.flat([...hi, hi[0], COURT[0], COURT[3], COURT[2], COURT[1], COURT[0]], B5 - 0.03, 'same');
  L.facade('brick', [196, 190, 176], { seed: 10 });
  L.B.base = 6;
  L.B.top = 31;
  const Q = COURT.slice().reverse();
  Q.forEach((a, i) => {
    const b = Q[(i + 1) % 4];
    L.quad([...a, 4], [...b, 4], [...b, B5], [...a, B5]);
  });
  L.mat('copper', [96, 138, 120]);
  L.prism(offset(U, -2.6), B5 - 0.75, B5 - 0.45, { roof: false });
  L.prism(offset(U, -3.3), B5 - 0.1, B5 + 0.45, { roof: false });
  // roof of the court and the long oval skylight of the rotunda
  L.mat('roof', [96, 94, 90]);
  L.flat(COURT, 9, 'same');
  const oval = (k) => L.ring(0, 0, 1, 28).map(([a, b]) => [0.9 + a * 10.5 * k, 50.5 + b * 17.5 * k]);
  L.mat('stone', GRANITE);
  L.prism(oval(1), 9, 11.6, { roof: 'same' });
  for (const [r, a, b, y0, y1] of [
    ['cable', 1, 0.78, 11.6, 13.6],
    ['glow', 0.78, 0.4, 13.6, 15],
  ]) {
    L.mat(r, r === 'glow' ? [88, 74, 52] : [96, 100, 100]);
    L.loft(oval(a), y0, oval(b), y1);
    if (r === 'glow') L.flat(oval(b), y1, 'same');
  }
}
function custom(L) {
  const rnd = random(1907),
    stone = ['stone', GRANITE, { flood: 0.17 }],
    U = offset(HOUSE, -1.1),
    N = HOUSE.length;
  // how many window bays each side has, and what stands between them: c columns, p paired columns at the ends, f flat pilasters
  const plan = { 0: ['front', 6], 3: ['p', 2], 5: ['c', 13], 7: ['p', 2], 8: ['f', 5], 10: ['f', 8], 12: ['f', 5], 13: ['p', 2], 15: ['c', 13], 17: ['p', 2] };
  for (let i = 0; i < N; i++) {
    const [kind, n] = plan[i] || ['', 0],
      A = side(L, HOUSE[i], HOUSE[(i + 1) % N]), // ground storey
      F = side(L, U[i], U[(i + 1) % N]), // storeys two to five
      mid = F.l / 2,
      c =
        kind === 'front'
          ? [-21.85, -15.95, -10.05, 10.05, 15.95, 21.85].map((u) => u + mid + 0.1)
          : kind === 'p'
            ? [mid - 2.5, mid + 2.5]
            : Array.from({ length: n }, (_, k) => (F.l * (k + 0.5)) / n),
      e = (A.l - F.l) / 2,
      low = c.map((s) => ({ c: s + e, w: 1.9, y0: 1.5, y1: 3.95, kind: 'segment', bars: [2, 2], lit: 0.3 })),
      main = c.flatMap((s) => [
        { c: s, w: 1.75, y0: 6.3, y1: 9.7, bars: [2, 3], lit: 0.45 },
        { c: s, w: 1.65, y0: 11.3, y1: 13.6, bars: [2, 2], lit: 0.4 },
        { c: s, w: 1.65, y0: 14.6, y1: 16.5, bars: [2, 2], lit: 0.35 },
      ]),
      attic = c.map((s) => ({ c: s, w: 1.6, y0: 21, y1: 23.2, bars: [2, 2], lit: 0.3 }));
    if (kind === 'front') attic.push({ c: mid + 3.4, w: 1.3, y0: 21, y1: 23.2 }, { c: mid - 3.4, w: 1.3, y0: 21, y1: 23.2 });
    const gate = { c: mid + 0.1, w: 6, y0: B1 + 0.02, y1: 14.7, kind: 'round', bars: [3, 4], lit: 1 };
    A.wall(0, A.l, 0, -2.6, B1 - 0.35, 0.55, low, rnd, stone);
    if (kind === 'front') F.wall(0, F.l, 0, B1 - 0.4, B2, 0.6, main, rnd, stone), gateway(L, F, gate.c, stone);
    else F.wall(0, F.l, 0, B1 - 0.4, B2, 0.5, main, rnd, stone);
    F.wall(0, F.l, 0, B3 - 0.2, B4 - 0.4, 0.45, attic, rnd, stone);
    if (!kind) continue;
    // channels in the ground storey
    L.mat('stone', GRANITE_D);
    const cuts = [0, ...low.flatMap((o) => [o.c - 1.15, o.c + 1.15]), A.l];
    for (let y = -0.9; y < 4.4; y += 0.68)
      for (let k = 0; k < cuts.length; k += 2) if (!(kind === 'front' && k === 6)) A.quad(cuts[k], cuts[k + 1], 0.035, y, y + 0.07);
      else for (const q of [[cuts[6], mid - 6.9], [mid + 7.1, cuts[7]]]) A.quad(q[0], q[1], 0.035, y, y + 0.07);
    L.mat(...stone);
    for (const o of low) A.block(o.c - 0.22, o.c + 0.22, 0, 0.18, 3.75, 4.5);
    // window surrounds: hoods on the main floor, sills above
    for (const s of c) {
      for (const k of [-1, 1]) F.block(s + k * 1.06 - 0.17, s + k * 1.06 + 0.17, 0, 0.16, 6.2, 9.8, false);
      F.block(s - 1.4, s + 1.4, 0, 0.42, 9.8, 10.1);
      F.slab(0.4, 0.4, [[s - 1.4, 10.1], [s + 1.4, 10.1], [s, 10.85]]);
      F.block(s - 1.3, s + 1.3, 0, 0.3, 5.85, 6.15);
      F.block(s - 1.05, s + 1.05, 0, 0.18, 11.05, 11.25);
      F.block(s - 1.05, s + 1.05, 0, 0.18, 14.35, 14.55);
      F.block(s - 1.05, s + 1.05, 0, 0.2, 23.3, 23.5);
    }
    // columns
    const cols =
      kind === 'front' ? FRONT_COLS.map((u) => u + mid + 0.1) : kind === 'p' ? [1.15, F.l - 1.15] : Array.from({ length: n - 1 }, (_, k) => (F.l * (k + 1)) / n);
    for (const s of cols) {
      if (kind === 'f') {
        F.block(s - 0.55, s + 0.55, 0, 0.3, B1, B2 - 1.2, false);
        F.block(s - 0.66, s + 0.66, 0, 0.42, B2 - 1.2, B2);
        continue;
      }
      const p = F.p(s, 0.28, 0);
      corinthian(L, p[0], p[1], 0.62, B1, B2, { arc: [F.out - 1.85, F.out + 1.85], n: 8, rot: F.dir });
    }
    // dormers in the mansard, one to a bay
    const D = side(L, offset(U, -0.75)[i], offset(U, -0.75)[(i + 1) % N]),
      dorm = kind === 'front' ? [...c.map((s) => s - 0.75), D.l / 2] : c.map((s) => (s * D.l) / F.l);
    for (const s of dorm) {
      L.mat('stone', GRANITE, { flood: 0.08 });
      D.block(s - 0.95, s + 0.95, -2, 0, B4, B4 + 2.7, false);
      D.slab(0.15, 2.4, [[s - 1.15, B4 + 2.7], [s + 1.15, B4 + 2.7], [s, B4 + 3.5]]);
      rnd() < 0.3 ? L.mat('glow', [84, 64, 38]) : L.mat('cable', GLASS);
      D.quad(s - 0.6, s + 0.6, 0.035, B4 + 0.5, B4 + 2.4);
    }
  }
  // courses and cornices all the way round
  L.mat(...stone);
  band(L, HOUSE, 0.14, -2.6, 0.75, 0);
  band(L, HOUSE, 0.18, B1 - 0.35, B1, -1.5);
  band(L, U, 0.82, B2, B2 + 0.95, -0.2);
  band(L, U, 0.76, B2 + 0.95, B2 + 1.9, -0.2);
  band(L, U, 1.1, B2 + 1.9, B2 + 2.2, 0);
  band(L, U, 1.6, B2 + 2.2, B3, -0.3);
  band(L, U, 0.35, B4 - 0.4, B4 - 0.2, -0.2);
  band(L, U, 0.62, B4 - 0.2, B4, -1.2);
  for (const i of [0, 3, 5, 7, 13, 15, 17]) {
    const F = side(L, U[i], U[(i + 1) % N]),
      n = Math.round(F.l / (i ? 1.5 : 0.95));
    for (let k = 0; k < n; k++) F.block((F.l * (k + 0.5)) / n - 0.2, (F.l * (k + 0.5)) / n + 0.2, 0.8, 1.45, B2 + 1.95, B2 + 2.21);
  }
  mansard(L);
  // chimneys and plant
  L.mat('stone', GRANITE);
  for (const [u, v, a, b] of [[-19, 20, 7, 6], [21, 20, 7, 6], [-24, 48, 6, 7], [26, 48, 6, 7], [-30, 74, 7, 9], [30, 74, 7, 9]]) L.box(u, v, a, b, B5 - 0.1, B5 + 1.6);

  const F = side(L, [0, 1.1], [1, 1.1]);
  // twelve seafaring nations stand on the cornice, over the twelve front columns
  L.mat('stone', [196, 192, 182], { flood: 0.25 });
  FRONT_COLS.forEach((u, i) => {
    F.block(u - 0.6, u + 0.6, 0, 1.25, B3, B3 + 0.35);
    figure(L, u, 0.45, B3 + 0.35, 3.3, FRONT + (i % 3) * 0.2 - 0.2, { n: 7, hands: i % 2 ? [[0.14, -0.14, 0.62], [0.05, 0.16, 0.48]] : [[0.06, -0.17, 0.5], [0.15, 0.12, 0.66]] });
  });
  // shield and eagle over the entrance
  F.block(-3, 3, -1, 0.9, B4, B4 + 0.5);
  F.slab(0.75, 0.5, [[-1.3, B4 + 0.5], [1.3, B4 + 0.5], [1.5, B4 + 2.6], [0, B4 + 3.3], [-1.5, B4 + 2.6]]);
  for (const k of [-1, 1]) figure(L, k * 2.3, 0.6, B4 + 0.5, 2.5, FRONT - k * 0.5, { n: 7 });
  L.ball(0, 0.45, B4 + 3.5, 0.42, 7);
  for (const k of [-1, 1]) F.slab(0.6, 0.12, k < 0 ? [[-1.7, B4 + 3.9], [-0.2, B4 + 3.1], [-0.2, B4 + 3.7]] : [[0.2, B4 + 3.1], [1.7, B4 + 3.9], [0.2, B4 + 3.7]]);
  const name = 'UNITED STATES CUSTOM HOUSE',
    nh = 0.66;
  L.mat('cable', [70, 66, 58]);
  L.text(name, [-L.textWidth(name, nh) / 2, 0.32, B2 + 1.08], 0, nh, 0.045);
  steps(L, stone);
}
// the great arched entrance
function gateway(L, F, c, stone) {
  // a dark reveal in front of the wall: bronze doors, glass above, carved arch round it
  const r = 2.9,
    sp = 11.6,
    ring = (q, a = 0, b = 1, n = 12) => Array.from({ length: n + 1 }, (_, i) => [c + Math.cos((a + ((b - a) * i) / n) * Math.PI) * q, sp + Math.sin((a + ((b - a) * i) / n) * Math.PI) * q]);
  L.mat('glow', [98, 76, 46]);
  F.slab(0.04, 0, [[c - r, B1], [c + r, B1], ...ring(r)]);
  L.mat('cable', BRONZE);
  for (let i = -3; i <= 3; i++) F.block(c + i * 0.95 - 0.06, c + i * 0.95 + 0.06, 0, 0.16, B1, sp + Math.sqrt(r * r - (i * 0.95) ** 2) - 0.03, false);
  for (const y of [9.6, 10.6, sp, sp + 1.2]) F.block(c - r * (y > sp ? 0.9 : 1), c + r * (y > sp ? 0.9 : 1), 0, 0.2, y - 0.08, y + 0.08);
  F.block(c - r, c + r, 0, 0.3, 8.9, 9.5);
  L.mat('metal', [70, 56, 38]);
  for (const k of [-1, 0, 1]) F.block(c + k * 1.9 - 0.8, c + k * 1.9 + 0.8, 0, 0.12, B1, 8.6);
  L.mat(...stone);
  for (const k of [-1, 1]) {
    F.block(c + k * (r + 0.4) - 0.4, c + k * (r + 0.4) + 0.4, 0, 0.75, B1, sp, false);
    F.block(c + k * (r + 0.4) - 0.48, c + k * (r + 0.4) + 0.48, 0, 0.85, sp - 0.35, sp);
  }
  for (const [a, b, d] of [[r, r + 0.5, 0.75], [r + 0.5, r + 0.85, 0.5]])
    for (let i = 0; i < 9; i++) F.slab(d, d, [...ring(a, i / 9, (i + 1) / 9, 2), ...ring(b, i / 9, (i + 1) / 9, 2).reverse()]);
  // Columbia's head on the keystone, spandrel carvings
  F.block(c - 0.42, c + 0.42, 0, 1.05, sp + r - 0.35, sp + r + 1.35);
  const p = F.p(c, 1.05, 0);
  L.ball(p[0], p[1], sp + r + 0.62, 0.42, 8);
  for (const k of [-1, 1]) {
    const q = F.p(c + k * 3.2, 0.1, 0);
    L.ball(q[0], q[1], 15.2, 0.55, 7);
  }
}
// stairs, and Daniel Chester French's Four Continents on their plinths: Asia, America, Europe, Africa from left to right
function steps(L, stone) {
  L.mat(...stone);
  const foot = Math.min(L.ground(-6, -9.4), L.ground(6, -9.4), L.ground(0, -9.4)) - 0.1;
  L.stairs([0, -9.4], [0, -0.4], 13.4, foot, B1, 26);
  L.box(0, 0.4, 13.4, 1.8, 0, B1 + 0.02);
  const y = 3.55,
    marble = ['stone', [206, 202, 192], { flood: 0.3 }];
  for (const [u, v, w, l] of [[-22, -3, 4.6, 5.8], [-9.2, -4.2, 4.6, 7.4], [9.2, -4.2, 4.6, 7.4], [22, -3, 4.6, 5.8]]) {
    L.mat(...stone);
    L.box(u, v, w + 0.5, l + 0.5, -1, L.ground(u, v - l / 2) + 0.55);
    L.box(u, v, w, l, 0, y - 0.35);
    L.box(u, v, w + 0.4, l + 0.4, y - 0.35, y, 0, true);
  }
  const wide = (u, v, a = 3.7, b = 3.9) => L.box(u, v, a, b, y, y + 0.3);
  // Asia: upright and still, with bowed captives and a tiger
  L.mat(...marble);
  wide(-22, -3.2);
  let at = seated(L, -22, -2.9, y + 0.3, 3.7, FRONT);
  L.lathe(...at(-0.05, 0, 0).slice(0, 2), [[y + 0.3 + 3.35, 0.36], [y + 0.3 + 3.75, 0.3], [y + 0.3 + 4.2, 0]], 8);
  seated(L, -23.7, -3.4, y + 0.3, 1.7, FRONT - 0.5, { throne: false, lean: 0.14 });
  figure(L, -23.6, -2.2, y + 0.3, 2.1, FRONT, { n: 7, lean: 0.1 });
  beast(L, -20.4, -3.6, y + 0.3, 2.3, FRONT - 0.2);
  // America: leaning forward out of her chair, a torch on her lap, a kneeling figure at her side
  wide(-9.2, -5.6);
  at = seated(L, -9.2, -5.2, y + 0.3, 3.7, FRONT, { lean: 0.12, hands: [[0.3, -0.2, 0.62], [0.26, 0.24, 0.52]] });
  L.rod(at(0.28, -0.22, 0.5), at(0.34, -0.2, 0.82), 0.09, 6, 0.17);
  seated(L, -7.6, -5.9, y + 0.3, 2, FRONT + 0.3, { throne: false, lean: 0.12 });
  figure(L, -10.9, -4.9, y + 0.3, 2.5, FRONT - 0.2, { n: 7 });
  L.rod([-9.9, -7.3, y + 0.55], [-8.3, -7.2, y + 0.6], 0.24, 7, 0.1);
  // Europe: enthroned, crowned, one arm on a book, a cloaked figure behind, the prow of a ship beside her
  wide(9.2, -5.6);
  at = seated(L, 9.2, -5.2, y + 0.3, 3.75, FRONT, { hands: [[0.14, -0.27, 0.52], [0.1, 0.3, 0.56]] });
  L.lathe(...at(-0.08, 0, 0).slice(0, 2), [[y + 3.8, 0.31], [y + 4.2, 0.36], [y + 4.2, 0]], 8);
  figure(L, 10.9, -4.4, y + 0.3, 3, FRONT + 0.4, { n: 7 });
  L.box(10.5, -5.9, 0.8, 1.1, y + 0.3, y + 1.9);
  L.loft(L.rect(7.4, -5.6, 0.7, 2.4), y + 0.3, L.rect(7.4, -5.9, 1.1, 3), y + 1.5, { roof: 'same' });
  // Africa: asleep, head sunk, between a lion and a sphinx
  L.mat(...marble);
  wide(22, -3.2);
  seated(L, 22, -2.9, y + 0.3, 3.5, FRONT, { lean: 0.13, hands: [[0.12, -0.3, 0.42], [0.1, 0.3, 0.42]] });
  beast(L, 23.8, -3.5, y + 0.3, 2.6, FRONT + 0.2);
  figure(L, 20.3, -2.2, y + 0.3, 2.7, FRONT, { n: 7 });
  beast(L, 20.2, -3.9, y + 0.3, 2.1, FRONT);
  // bronze lamps at the top of the steps
  for (const k of [-1, 1]) {
    L.mat('metal', BRONZE);
    L.rod([k * 6.2, -0.4, B1], [k * 6.2, -0.4, B1 + 2.4], 0.09, 7, 0.06);
    L.mat('glow', [255, 205, 130]);
    L.ball(k * 6.2, -0.4, B1 + 2.65, 0.26, 8);
    L.light(k * 7, -8, 10, [1, 0.8, 0.52]).light(k * 24, -7, 10, [1, 0.8, 0.52]);
  }
}

landmark({
  name: 'New York Stock Exchange, Federal Hall and the Custom House',
  at: [-946.9, -330.4],
  yaw: 1.1266,
  ground: 5.6,
  top: 105,
  look: 17,
  range: 1500,
  clear: [
    [[-915, -317.5], [-947.8, -289], [-951.2, -289.2], [-963, -312.4], [-979.4, -346.6], [-958.6, -356.9], [-960.8, -360.6], [-941.6, -371.4], [-923.8, -333.6]],
    [[-871, -327.9], [-837.7, -282.8], [-861, -265.7], [-894.3, -310.6]],
    [[-1206, -706], [-1117, -706], [-1127, -614], [-1194, -613.5]],
  ],
  build(L) {
    within(L, NYSE, exchange);
    within(L, HALL, hall);
    within(L, CUSTOM, custom);
  },
  far(L) {
    within(L, NYSE, () => {
      L.facade('deco', MARBLE, { flood: 0.07, seed: 60 });
      L.prism(MAIN, -1.8, 34);
      L.prism(ANNEX, -1.8, 9.6, { roof: false });
      annexMass(L);
      L.mat('stone', WHITE, { flood: 0.27 });
      L.prism(L.rect(0, 1.7, 41.4, 3.4), -1.8, 9.6, { roof: 'same' });
      L.prism(L.rect(0, 1.9, 41.4, 3), 25.6, 28.8, { roof: 'same', bottom: true });
      L.gable(0, 2.4, 5, 34.8, 28.8, 34.7, Math.PI / 2);
      for (let i = 0; i < 6; i++) L.box((i - 2.5) * 4.4, 1.55, 1.4, 1.4, 9.6, 25.6);
      for (const k of [-1, 1]) L.box(k * 18.2, 2.2, 5, 2.4, 9.6, 25.6);
      L.mat('glow', [98, 76, 48]);
      L.quad([-14.4, 3.3, 10], [14.4, 3.3, 10], [14.4, 3.3, 25.5], [-14.4, 3.3, 25.5]);
      L.mat('stone', MARBLE);
      L.box(0.5, 26, 32, 28, 34, 41.5);
    });
    within(L, HALL, () => {
      L.mat('stone', WHITE, { flood: 0.27 });
      L.box(0, 27.8, 28.4, 55.6, -1.2, 3.2);
      L.box(0, -3.2, 28, 6.4, -1, 1.6);
      L.box(0, 27.8, 27.2, 45, 3.2, 13);
      for (let i = 0; i < 8; i++) for (const v of [1.4, 54.2]) L.box(-13 + (i * 26) / 7, v, 1.5, 1.5, 3.2, 13);
      L.box(0, 27.8, 28.8, 55.8, 12.95, 15.65, 0, true);
      L.gable(0, 27.8, 56.2, 29.4, 15.65, 19.9, Math.PI / 2);
    });
    within(L, CUSTOM, () => {
      L.facade('civic', GRANITE, { flood: 0.17, seed: 60 });
      L.B.base = 0;
      L.prism(HOUSE, -2.6, B1, { roof: 'same' });
      L.prism(offset(HOUSE, -0.7), B1, B4, { roof: false });
      L.mat('stone', GRANITE, { flood: 0.17 });
      band(L, HOUSE, 0.4, B3 - 0.9, B3, -1);
      band(L, HOUSE, -0.4, B4 - 0.5, B4, -2);
      mansard(L);
    });
  },
});
