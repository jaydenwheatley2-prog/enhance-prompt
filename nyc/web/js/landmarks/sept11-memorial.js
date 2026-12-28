// National September 11 Memorial: two square pools in the footprints of the towers, the plaza round them, the museum pavilion.
// The real pools drop about 9 m. The map's ground here is level and cannot be dug, so the basins lie just above it and read as deep:
// near-black floors, falling water on the inner faces of the raised rims, foam fading into the dark, a black square in the middle.
// The trees on the plaza and its strips of grass are the surveyed ones from the map data. No names are written anywhere, on purpose.
// Axes: u runs along the pools towards Fulton Street, v towards West Street.
const POOLS = [
    [-1113.35, 237.6],
    [-1105.4, 114.4],
  ],
  HALF = 29.5, // half the water's edge: 59 m
  VOID = 5, // half the square drop in the middle
  LIP = 0.9; // where the water leaves the rim, above the basin

landmark({
  name: 'National September 11 Memorial',
  at: [-1115, 170],
  yaw: 1.061,
  top: 22,
  range: 1300,
  open: true,
  clear: [
    [
      [-1112, 172],
      [-1101, 185],
      [-1064, 186],
      [-1042, 185],
      [-1040, 175],
      [-1052.5, 138.5],
      [-1088, 155],
      [-1101.5, 163.5],
    ],
  ],
  build(L) {
    const rnd = dice(9);
    for (const p of POOLS) pool(L, L.local(p), rnd);
    pavilion(L, rnd);
    glade(L);
    benches(L);
    leaves(L, rnd);
  },
  far(L) {
    for (const p of POOLS) {
      const [u, v] = L.local(p),
        y = floorOf(L, u, v);
      L.mat('cable', [92, 76, 60]);
      sweep(L, u, v, [[0.8, y - 0.3], [0.8, y + 0.9], [0, y + 1.1]]);
      L.mat('cable', [206, 208, 206], { flood: 0.8, tint: 'cool' });
      sweep(L, u, v, [[0, y + 0.9], [-0.5, y + 0.2], [-1.6, y + 0.2]]);
      L.mat('cable', [70, 80, 86], { flood: 0.4, tint: 'cool' });
      sweep(L, u, v, [[-1.6, y + 0.2], [-4, y + 0.24]]);
      L.mat('cable', [15, 19, 22]);
      sweep(L, u, v, [[-4, y + 0.24], [VOID - HALF, y + 0.4]]);
      L.mat('glow', [2, 2, 3]).flat(L.rect(u, v, 2 * VOID, 2 * VOID), y + 0.3, 'same');
    }
    shell(L, 5, dice(9));
  },
});

function dice(s) {
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
const mix = (a, b, t) => a + (b - a) * t,
  mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)],
  shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));

// ---------- pools ----------
// the level of the ground in a pool, taken a little in from its corners
function floorOf(L, u, v) {
  let y = 1e9;
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) y = Math.min(y, L.ground(u + a * 20, v + b * 20));
  return y;
}
// a point on side k of a pool: s metres along it, d metres outside the water's edge
function at(u, v, k, s, d, y) {
  const r = HALF + d;
  return k === 0 ? [u + r, v + s, y] : k === 1 ? [u - s, v + r, y] : k === 2 ? [u - r, v - s, y] : [u + s, v - r, y];
}
// carry a profile [[d, y], ...] round the square with mitred corners. Upwards faces out, inwards faces up
function sweep(L, u, v, prof) {
  for (let k = 0; k < 4; k++)
    for (let i = 0; i + 1 < prof.length; i++) {
      const [d0, y0] = prof[i],
        [d1, y1] = prof[i + 1],
        a = HALF + d0,
        b = HALF + d1;
      L.quad(at(u, v, k, -a, d0, y0), at(u, v, k, a, d0, y0), at(u, v, k, b, d1, y1), at(u, v, k, -b, d1, y1));
    }
}
function pool(L, [u, v], rnd) {
  const b = floorOf(L, u, v),
    w = [1, 2, 3, 0].map((k) => k), // one side after another, so neighbouring streaks differ
    WHITE = { flood: 0.85, tint: 'cool' };

  // dark granite foot, the reveal under the bronze, the water table behind it
  L.mat('stone', [58, 57, 56]);
  sweep(L, u, v, [[0.46, b - 0.5], [0.46, b + 0.5], [0.3, b + 0.62]]);
  L.mat('cable', [30, 33, 35]);
  sweep(L, u, v, [[0.3, b + 0.8], [0.16, b + 0.94], [0.16, b + LIP + 0.02], [-0.12, b + LIP + 0.02], [-0.16, b + LIP - 0.04]]);
  // light from within: a warm line under the wing of the parapet, a white one where the water leaves
  L.mat('glow', [104, 86, 62]);
  sweep(L, u, v, [[0.3, b + 0.62], [0.3, b + 0.7]]);
  L.mat('glow', [92, 97, 101]);
  sweep(L, u, v, [[0.1, b + 0.98], [0.1, b + 0.92]]);

  // bronze parapet: 19 plain panels a side, tilted towards the visitor like an open wing
  const n = 19,
    prof = [[0.36, b + 0.5], [0.8, b + 0.84], [0.8, b + 0.9], [0.06, b + 1.12], [0, b + 1.06], [0, b + 0.98], [0.16, b + 0.94]];
  for (const k of w)
    for (let i = 0; i < n; i++) {
      const s0 = -HALF + (i * 2 * HALF) / n + 0.02,
        s1 = -HALF + ((i + 1) * 2 * HALF) / n - 0.02,
        e0 = (d) => (i ? s0 : -HALF - d),
        e1 = (d) => (i < n - 1 ? s1 : HALF + d);
      L.mat('metal', shade([112, 84, 58], 0.94 + rnd() * 0.12));
      for (let j = 0; j + 1 < prof.length; j++) {
        const [d0, y0] = prof[j],
          [d1, y1] = prof[j + 1];
        L.quad(at(u, v, k, e0(d0), d0, y0), at(u, v, k, e1(d0), d0, y0), at(u, v, k, e1(d1), d1, y1), at(u, v, k, e0(d1), d1, y1));
      }
    }

  // the basin rises a hand's breadth towards the middle, so the drop there has real edges
  const top = b + 0.36,
    lift = (d) => mix(b + 0.12, top, Math.max(0, Math.min(1, -d / (HALF - VOID)))),
    floor = (k, s, d) => {
      const q = at(u, v, k, s, d, 0),
        g = L.ground(q[0], q[1]);
      q[2] = g > b + 0.03 ? Math.max(lift(d), g + 0.12) : lift(d);
      return q;
    };

  // falling water: a grey sheet with some 250 separate strands a side in front of it, spreading as they fall
  L.mat('cable', [112, 122, 128], { ...WHITE, flood: 0.5 });
  for (const k of w)
    for (let i = 0; i < 20; i++) {
      const s0 = mix(-HALF, HALF, i / 20),
        s1 = mix(-HALF, HALF, (i + 1) / 20);
      L.quad(floor(k, s1, -0.26), floor(k, s0, -0.26), at(u, v, k, s0, -0.16, b + LIP), at(u, v, k, s1, -0.16, b + LIP));
    }
  for (const k of w)
    for (let s = -HALF + 0.3; s < HALF - 0.3; s += 0.2 + rnd() * 0.07) {
      const r = 0.05 + rnd() * 0.03,
        y = b + LIP - 0.02,
        f = (e, d) => floor(k, s + e, d),
        m = 0.24 + rnd() * 0.04;
      L.mat('cable', shade([238, 238, 234], 0.72 + rnd() * 0.28), WHITE);
      const A = f(r * 1.7, -0.5 - rnd() * 0.1),
        B = f(-r * 1.7, -0.5 - rnd() * 0.1),
        yb = (A[2] + B[2]) / 2;
      const C = at(u, v, k, s + r * 1.2, -m - 0.08, mix(y, yb, 0.4)),
        D = at(u, v, k, s - r * 1.2, -m - 0.08, mix(y, yb, 0.4));
      L.quad(A, B, D, C);
      L.quad(C, D, at(u, v, k, s - r, -0.18, y), at(u, v, k, s + r, -0.18, y));
    }

  // basin: foam under the falls, streaks fading into black water
  const rows = [-0.24, -0.8, -1.5, -2.5, -4, -6.2, -9.5, -15, VOID - HALF],
    tone = [[196, 202, 204], [146, 156, 162], [92, 102, 108], [54, 62, 68], [32, 38, 42], [20, 25, 28], [15, 19, 22], [13, 16, 19]],
    N = 60;
  for (const k of w)
    for (let i = 0; i < N; i++) {
      const st = 0.75 + rnd() * 0.5;
      for (let r = 0; r + 1 < rows.length; r++) {
        // the quiet middle needs fewer, wider pieces
        const g = r < 4 ? 1 : r < 6 ? 2 : 4;
        if (i % g) continue;
        const d0 = rows[r],
          d1 = rows[r + 1],
          q = (j, d) => floor(k, mix(-HALF - d, HALF + d, j / N), d);
        L.mat('cable', shade(tone[r], r < 5 ? st * (0.85 + rnd() * 0.3) : 0.9 + rnd() * 0.2), r < 4 ? { flood: [0.9, 0.7, 0.5, 0.3][r], tint: 'cool' } : {});
        L.quad(q(i, d0), q(i + g, d0), q(i + g, d1), q(i, d1));
      }
    }
  // the square drop: water sliding over four edges into the dark
  const V = VOID - HALF,
    y1 = b + 0.12;
  L.mat('cable', [112, 122, 128], { flood: 0.5, tint: 'cool' });
  sweep(L, u, v, [[V + 0.35, top + 0.03], [V, top + 0.03]]);
  for (const k of w)
    for (let s = -VOID + 0.1; s < VOID - 0.1; s += 0.2 + rnd() * 0.08) {
      L.mat('cable', shade([226, 228, 226], 0.55 + rnd() * 0.45), { flood: 0.7, tint: 'cool' });
      const r = 0.06;
      L.quad(at(u, v, k, s + r, V - 0.14, y1), at(u, v, k, s - r, V - 0.14, y1), at(u, v, k, s - r, V, top + 0.03), at(u, v, k, s + r, V, top + 0.03));
    }
  L.mat('glow', [34, 38, 41]);
  sweep(L, u, v, [[V, y1], [V - 0.45, y1]]);
  L.mat('glow', [16, 18, 20]);
  sweep(L, u, v, [[V - 0.45, y1], [V - 1.1, y1]]);
  L.mat('glow', [2, 2, 3]);
  L.flat(L.rect(u, v, 2 * VOID - 2.2, 2 * VOID - 2.2), y1, 'same');

  // soft light: warm on the paving by the parapet, white over the falling water
  for (let k = 0; k < 4; k++)
    for (let i = -3; i <= 3; i++) {
      const p = at(u, v, k, i * 9, 1.4, 0),
        q = at(u, v, k, i * 9, -1.6, 0);
      L.light(p[0], p[1], 6, [0.26, 0.22, 0.16]);
      L.light(q[0], q[1], 6, [0.3, 0.33, 0.35]);
    }
}

// ---------- museum pavilion ----------
// corners [u, v] on the ground, then where each one leans to and how high it stands
const FOOT = { a: [3.7, -3.7], b: [17.6, -6], c: [24.1, -27.5], d: [33.5, -38.5], e: [44.2, -57.5], f: [4.6, -67.6], g: [2.6, -30] },
  HEAD = {
    a: [2.4, -1.2, 18.5],
    b: [19, -3, 22],
    c: [25, -26.6, 17.5],
    d: [33.9, -38.1, 14.5],
    e: [44.2, -57.5, 11.5],
    f: [4.6, -67.6, 9.5],
    g: [2, -30, 14],
  };
// a point on the wall between two corners: x along it, y up it, both 0..1
function wallAt(L, p, q, x, y, out = 0) {
  const A = FOOT[p],
    B = FOOT[q],
    C = HEAD[p],
    D = HEAD[q],
    lo = Math.min(L.ground(...A), L.ground(...B)) - 0.4,
    l = Math.hypot(B[0] - A[0], B[1] - A[1]),
    nu = ((B[1] - A[1]) / l) * out,
    nv = (-(B[0] - A[0]) / l) * out;
  return [mix(mix(A[0], B[0], x), mix(C[0], D[0], x), y) + nu, mix(mix(A[1], B[1], x), mix(C[1], D[1], x), y) + nv, mix(lo, mix(C[2], D[2], x), y)];
}
// the wall between corners p and q (left to right from outside), from x0 to x1 along it, in slanting bands of steel and dark glass
function skin(L, p, q, x0, x1, rows, rnd) {
  const len = Math.hypot(FOOT[q][0] - FOOT[p][0], FOOT[q][1] - FOOT[p][1]) * (x1 - x0);
  for (let r = 0; r < rows; r++) {
    let x = x0;
    while (x < x1 - 1e-4) {
      let e = x + ((3 + rnd() * 8) / len) * (x1 - x0);
      if (e > x1 - ((x1 - x0) * 2) / len) e = x1;
      const h = rnd();
      if (r % 2 === 0) L.mat('metal', shade([196, 202, 206], 0.88 + rnd() * 0.16));
      else if (h < 0.3) L.mat('metal', [126, 134, 140]);
      else if (h < 0.8) L.mat('cable', shade([46, 56, 64], 0.8 + rnd() * 0.4));
      else L.mat('glow', [52, 46, 38]);
      L.quad(wallAt(L, p, q, x, r / rows), wallAt(L, p, q, e, r / rows), wallAt(L, p, q, e, (r + 1) / rows), wallAt(L, p, q, x, (r + 1) / rows));
      x = e;
    }
  }
}
// everything but the glass atrium
function shell(L, rows, rnd) {
  const far = L.far;
  // left to right seen from outside is counter-clockwise from above
  skin(L, 'f', 'e', 0, 1, rows, rnd);
  skin(L, 'e', 'd', 0, 1, rows, rnd);
  skin(L, 'd', 'c', 0, 1, rows, rnd);
  skin(L, 'c', 'b', 0, far ? 1 : 0.42, rows, rnd);
  skin(L, 'a', 'g', far ? 0 : 0.5, 1, rows, rnd);
  skin(L, 'g', 'f', 0, 1, rows, rnd);
  if (far) skin(L, 'b', 'a', 0, 1, rows, rnd);
  // roof: long folds between the south and north edges
  const line = (ks, t) => {
      const x = t * (ks.length - 1),
        i = Math.min(ks.length - 2, Math.floor(x));
      return mix3(HEAD[ks[i]], HEAD[ks[i + 1]], x - i);
    },
    n = far ? 6 : 24;
  for (let i = 0; i < n; i++) {
    const s0 = line(['a', 'g', 'f'], i / n),
      s1 = line(['a', 'g', 'f'], (i + 1) / n),
      n0 = line(['b', 'c', 'd', 'e'], i / n),
      n1 = line(['b', 'c', 'd', 'e'], (i + 1) / n);
    L.mat('metal', i % 3 === 1 ? [118, 124, 130] : [168, 174, 178]);
    L.tri(s1, n1, n0);
    L.tri(s1, n0, s0);
  }
}
function pavilion(L, rnd) {
  shell(L, 14, rnd);
  // atrium: glass on a steel frame at the plaza end, with the two tridents from the old towers standing inside
  const frame = [
    ['b', 'a', 0, 1, 8],
    ['c', 'b', 0.42, 1, 7],
    ['a', 'g', 0, 0.5, 7],
  ];
  for (const [p, q, x0, x1, cols] of frame) {
    L.mat('steel', [150, 158, 164]);
    for (let i = 0; i <= cols; i++) {
      const x = mix(x0, x1, i / cols),
        r = i === 0 || i === cols ? 0.16 : 0.06;
      L.beam(wallAt(L, p, q, x, 0), wallAt(L, p, q, x, 1), r);
    }
    for (let r = 1; r <= 9; r++) L.beam(wallAt(L, p, q, x0, r / 9), wallAt(L, p, q, x1, r / 9), r === 9 ? 0.2 : 0.05);
    // some panes catch the sky, the rest are clear
    for (let i = 0; i < cols; i++)
      for (let r = 0; r < 9; r++) {
        if ((i + r * 2) % 5 > 1) continue;
        const e0 = mix(x0, x1, i / cols),
          e1 = mix(x0, x1, (i + 1) / cols);
        L.mat('cable', shade([84, 100, 110], 0.8 + rnd() * 0.4));
        L.quad(wallAt(L, p, q, e0, r / 9), wallAt(L, p, q, e1, r / 9), wallAt(L, p, q, e1, (r + 1) / 9), wallAt(L, p, q, e0, (r + 1) / 9));
      }
  }
  // back of the hall, the upper gallery, and light on them
  const w0 = wallAt(L, 'a', 'g', 0.5, 0),
    w1 = wallAt(L, 'c', 'b', 0.42, 0),
    t0 = wallAt(L, 'a', 'g', 0.5, 1),
    t1 = wallAt(L, 'c', 'b', 0.42, 1);
  L.mat('concrete', [164, 156, 146], { flood: 0.5 });
  L.quad(w1, w0, t0, t1);
  L.mat('concrete', [140, 136, 130]);
  L.prism([[4.6, -9.8], [w0[0] + 0.6, w0[1]], [w1[0] - 0.6, w1[1]], [19.6, -13.5]], 6.4, 6.9, { roof: 'same', bottom: true });
  L.mat('glow', [96, 84, 66]);
  for (let i = 1; i < 6; i++) {
    const x = i / 6;
    L.box(mix(w0[0], w1[0], x), mix(w0[1], w1[1], x) + 2.2, 1.4, 0.16, 6.28, 6.34, 0, true);
  }
  const g = L.ground(10, -8);
  for (const [u, v] of [
    [8, -8],
    [14, -9],
  ]) {
    L.mat('metal', [126, 92, 70], { flood: 0.4 });
    L.beam([u, v, g - 0.3], [u, v, g + 5], 0.46);
    for (const s of [-1, 0, 1]) {
      L.beam([u + s * 0.32, v, g + 5], [u + s * 1.05, v, g + 7.6], 0.2);
      L.beam([u + s * 1.05, v, g + 7.6], [u + s * 1.05, v, 16.6], 0.19);
    }
  }
  L.light(10, -9, 9, [0.5, 0.44, 0.34]);
  L.light(10, 0, 9, [0.24, 0.21, 0.17]);
}

// ---------- plaza ----------
// the Memorial Glade: six rough stones leaning up out of the grass on either side of a path
function glade(L) {
  [
    [-36.2, 19, 1],
    [-36.4, 30, 1],
    [-36.2, 41, 1],
    [-29.6, 22, -1],
    [-29.8, 33, -1],
    [-29.6, 44, -1],
  ].forEach(([u, v, s], i) => {
    const y = L.ground(u, v),
      h = 1.7 + ((i * 7) % 5) * 0.14,
      l = 2.6 + ((i * 3) % 4) * 0.3,
      t = 0.1 * (i % 3) - 0.1,
      a = L.rect(u, v, 1.1, l, t),
      b = L.rect(u + s * 0.75, v + 0.25, 0.6, l * 0.62, t + 0.12);
    L.mat('stone', shade([146, 138, 126], 0.92 + (i % 3) * 0.07), { flood: 0.12 });
    L.loft(a, y - 0.5, b, y + h, { roof: 'same' });
    // a seam of steel from the World Trade Center set in each stone
    L.mat('metal', [150, 146, 140]);
    const m = (p, q, k) => [mix(p[0], q[0], k), mix(p[1], q[1], k)],
      c = [m(a[0], a[1], 0.3), m(a[3], a[2], 0.3)],
      d = [m(b[0], b[1], 0.3), m(b[3], b[2], 0.3)];
    L.beam([...m(d[0], d[1], 0.04), y + h], [...m(d[0], d[1], 0.96), y + h], 0.05);
    L.beam([...c[0], y - 0.5], [...d[0], y + h], 0.05);
    L.beam([...c[1], y - 0.5], [...d[1], y + h], 0.05);
  });
}
// plain granite blocks in the rows of trees, clear of the trees and seats already in the map
function benches(L) {
  for (const [u, v] of [
    [-73.9, -75.5], [-78.3, -60.2], [-78.5, -48.8], [-78.5, -27], [-78.6, -9], [-68.6, 5.1], [-53.5, 4.7], [-42.6, 3.3], [-27.3, 3.5],
    [-14.9, 6], [-9.1, -7.9], [-9.1, -26.8], [-8.9, -36.8], [-3.1, -51.3], [-1.5, -65.5], [-8.3, -75.1], [-30.5, -73.6], [-42.1, -72.1],
    [-53, -73.3], [23.1, 11.4], [24.8, 22.1], [24.7, 35.1], [22.7, 49.5], [24.5, 65], [16.4, 30.2], [16.3, 39.6], [16.3, 59.2],
    [49.3, -9.2], [58.5, -6.8], [67.5, -7], [78.7, -7.8], [41.2, 72.5], [67.1, 73.7], [82.8, 70.5],
  ]) {
    const g = [-1.1, 0, 1.1].map((e) => L.ground(u, v + e)),
      hi = Math.max(...g);
    L.mat('stone', [150, 148, 144]);
    L.box(u, v, 0.62, 2.3, Math.min(...g) - 0.3, hi + 0.46);
  }
}
// gold leaves from the swamp white oaks, lying round the pools
function leaves(L, rnd) {
  for (const p of POOLS) {
    const [u, v] = L.local(p);
    for (let i = 0; i < 1500; i++) {
      const d = 1 + rnd() * rnd() * 9.5,
        k = Math.floor(rnd() * 4),
        q = at(u, v, k, (rnd() * 2 - 1) * (HALF + d), d, 0),
        r = 0.05 + rnd() * 0.05,
        a = rnd() * 6.28,
        c = Math.cos(a) * r,
        s = Math.sin(a) * r;
      if (q[0] > 2 && q[0] < 26 && q[1] < -1) continue; // under the pavilion
      const y = L.ground(q[0], q[1]) + 0.05;
      L.mat('cable', [[190, 142, 38], [168, 112, 34], [204, 164, 62], [140, 92, 40]][i % 4]);
      L.quad([q[0] - c * 1.6, q[1] - s * 1.6, y], [q[0] + s, q[1] - c, y], [q[0] + c * 1.6, q[1] + s * 1.6, y + 0.04], [q[0] - s, q[1] + c, y]);
    }
  }
}
