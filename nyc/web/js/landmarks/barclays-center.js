// Barclays Center (2012, SHoP), the Williamsburgh Savings Bank Tower at One Hanson Place (1929, Halsey, McCormack & Helmer)
// and the Brooklyn Tower (2023, SHoP) with the Dime Savings Bank (1908) at its foot. u runs along Atlantic Avenue.
const YAW = -0.267;
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const hash = (n) => ((n = Math.sin(n * 127.1 + 3.7) * 43758.5453), n - Math.floor(n));
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

landmark({
  name: 'Barclays Center',
  at: [2087.9, -3038.2],
  yaw: YAW,
  clear: [
    // the arena, One Hanson Place, the Dime Savings Bank with its dome, the Brooklyn Tower
    [[2021.4, -2957.2], [1989.2, -2984.8], [1987.8, -2995], [2041.8, -3094], [2115, -3114.2], [2152, -3085.8], [2164, -3058.2], [2165.6, -3018.2], [2157.2, -2995.6], [2046.2, -2961]],
    [[1866, -2690], [1893.8, -2687], [1902, -2747.4], [1872.6, -2751]],
    [[1479.2, -2146.2], [1446.4, -2198.4], [1443.8, -2199.6], [1450, -2213.4], [1507.6, -2214.6], [1508.6, -2194.8], [1503.6, -2194.6], [1501.2, -2196]],
    [[1483.4, -2153.8], [1494.2, -2175.2], [1509.4, -2175.8], [1517.2, -2163], [1506.8, -2144], [1491.2, -2143.2]],
  ],
  open: true,
  ground: 14,
  top: 325,
  look: 22,
  range: 2400,
  q: 25,
  build(L) {
    arena(L, false);
    plaza(L);
    hanson(L, false);
    dime(L, false);
    brooklyn(L, false);
  },
  far(L) {
    arena(L, true);
    hanson(L, true);
    dime(L, true);
    brooklyn(L, true);
  },
});

// ---------- shared ----------
// a second set of axes: e and t metres from a map position, e along the given map heading
function frame(L, at, heading) {
  const [u, v] = L.local(at),
    r = heading - YAW,
    c = Math.cos(r),
    s = Math.sin(r),
    f = (e, t) => [u + e * c - t * s, v + e * s + t * c];
  f.r = r;
  f.poly = (P) => P.map((p) => f(...p));
  return f;
}
// push every wall of a counter-clockwise outline out by d
function grow(P, d) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n],
      b = P[(i + 1) % n],
      l = dist(a, p),
      m = dist(p, b),
      n0 = [(p[1] - a[1]) / l, (a[0] - p[0]) / l],
      n1 = [(b[1] - p[1]) / m, (p[0] - b[0]) / m],
      k = d / Math.max(0.3, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
    return [p[0] + (n0[0] + n1[0]) * k, p[1] + (n0[1] + n1[1]) * k];
  });
}
// an upright rib on the wall a-b, s metres along it, w wide and d deep; bevel rounds it off
function rib(L, a, b, s, w, d, y0, y1, bevel = 0) {
  const l = dist(a, b),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l,
    p = (k, o) => [a[0] + x * k + y * o, a[1] + y * k - x * o],
    Q = [p(s - w / 2, 0), p(s - w / 2 + bevel, d), p(s + w / 2 - bevel, d), p(s + w / 2, 0)];
  for (let i = 0; i < 3; i++) L.quad([...Q[i], y0], [...Q[i + 1], y0], [...Q[i + 1], y1], [...Q[i], y1]);
  L.quad([...Q[0], y1], [...Q[1], y1], [...Q[2], y1], [...Q[3], y1]);
}

// ---------- the arena ----------
const C0 = [8.5, -1]; // middle of the bowl
const FRONT = 162; // degrees: where the canopy points, at the corner of Atlantic and Flatbush
const OC = { c: [-89.8, 31], a: 17.9, b: 8.6, x: [0.409, 0.912], y: [0.912, -0.409] }; // the oculus, 36 x 17 m
const SCREEN = [10.1, 13.5];
const RIM = [[-29.7, -66], [-108, 15.3], [-109.9, 20.1], [-109.3, 25.5], [-105.3, 34.2], [-100.2, 43.1], [-89.3, 57.7], [-79.2, 62.5], [-60, 63.5], [30, 63.5]];
const RUST = [[166, 98, 62], [180, 110, 68], [146, 84, 56], [192, 122, 76], [134, 78, 54], [172, 96, 56]];
let S = null;
function shape() {
  if (S) return S;
  const N = 720,
    body = [],
    rim = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * 6.283185,
      c = Math.cos(t),
      s = Math.sin(t),
      se = 1 / ((Math.abs(c) / 67) ** 2.4 + (Math.abs(s) / 62) ** 2.4) ** (1 / 2.4);
    let r = 0;
    for (let k = 0; k + 1 < RIM.length; k++) {
      const ax = RIM[k][0] - C0[0],
        ay = RIM[k][1] - C0[1],
        dx = RIM[k + 1][0] - RIM[k][0],
        dy = RIM[k + 1][1] - RIM[k][1],
        D = c * dy - s * dx,
        q = (ax * dy - ay * dx) / D,
        w = (ax * s - ay * c) / D;
      if (q > 0 && w >= 0 && w <= 1) r = Math.max(r, q);
    }
    const ph = Math.abs(i / 2 - FRONT),
      win = ph < 50 ? Math.cos((ph / 50) * 1.5708) ** 2 : 0;
    rim.push(Math.max(se + 2.4, r - 0.4));
    body.push(Math.max(se, r - 3 - 26.5 * win));
  }
  const soft = (a) => {
    for (let k = 0; k < 3; k++) a = a.map((_, i) => [-6, -4, -2, 0, 2, 4, 6].reduce((q, j) => q + a[(i + j + N) % N], 0) / 7);
    return a;
  };
  const get = (a) => (t) => {
    const x = (((t / 6.283185) * N) % N) + N,
      i = Math.floor(x);
    return mix(a[i % N], a[(i + 1) % N], x - i);
  };
  return (S = { body: get(soft(body)), rim: get(soft(rim)) });
}
const at = (t, r, y) => [C0[0] + Math.cos(t) * r, C0[1] + Math.sin(t) * r, y];
const hump = (d, c, w) => Math.exp(-(((d - c) / w) ** 2));
// heights of the three bands at angle t: [low, high] each. w is 1 at the canopy and 0 round the bowl
function bands(t) {
  const { body, rim } = shape(),
    w = Math.max(0, Math.min(1, (rim(t) - body(t) - 3) / 26)),
    d = ((((t * 57.29578 - FRONT) % 360) + 540) % 360) - 180,
    dip = hump(d, 76, 27),
    rise = hump(d, -84, 32),
    back = hump(Math.abs(d), 180, 45),
    f = step(0.02, 0.34, w),
    lo2 = 11 - 1.3 * w - 4 * dip + rise,
    hi2 = 17.4 - 2.7 * w - 3.7 * dip + 1.3 * rise;
  return {
    w,
    b1: [mix(3.9 - 0.8 * dip, lo2 - 0.1, f), mix(8.9 - 2.8 * dip, lo2 + 0.1, f)],
    b2: [lo2, hi2],
    b3: [20.4 - 2 * w - 2.8 * dip - 1.5 * back, 28.4 + 1.6 * rise + 0.8 * w - 1.8 * back],
  };
}
// angles that cut a curve into equal steps
function pace(rad, size) {
  const T = [0],
    N = 1440;
  let sum = 0;
  const len = [0];
  for (let i = 1; i <= N; i++) {
    const a = at(((i - 1) / N) * 6.283185, rad(((i - 1) / N) * 6.283185)),
      b = at((i / N) * 6.283185, rad((i / N) * 6.283185));
    len.push((sum += dist(a, b)));
  }
  const n = Math.round(sum / size);
  for (let k = 1, i = 0; k <= n; k++) {
    while (i < N && len[i + 1] < (k / n) * sum - 1e-6) i++;
    T.push(((i + ((k / n) * sum - len[i]) / (len[i + 1] - len[i])) / N) * 6.283185);
  }
  return T;
}
// one weathering-steel panel: a tilted plate with a lip and an opening. Corners counter-clockwise from outside
function panel(L, a, b, c, d, l0, l1, id, hole = 0.5) {
  const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
    g = [d[0] - b[0], d[1] - b[1], d[2] - b[2]],
    n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]],
    l = Math.hypot(...n) || 1,
    m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4),
    q = (p, k, o) => [0, 1, 2].map((i) => m[i] + (p[i] - m[i]) * k + (n[i] / l) * o);
  L.mat('metal', RUST[Math.floor(hash(id) * 6)], { flood: 0.13, tint: 'warm' });
  const A = q(a, 0.93, l0),
    B = q(b, 0.93, l0);
  L.quad(A, B, q(c, 0.93, l1), q(d, 0.93, l1));
  L.quad(q(a, 0.93, -0.1), q(b, 0.93, -0.1), B, A);
  if (hole) {
    L.mat('glow', [36, 24, 16]);
    const o0 = mix(l0, l1, 0.25) + 0.09,
      o1 = mix(l0, l1, 0.75) + 0.09;
    L.quad(q(a, hole, o0), q(b, hole, o0), q(c, hole, o1), q(d, hole, o1));
  }
}
// where a ray from the middle of the bowl enters and leaves the oculus
function slot(t) {
  const px = C0[0] - OC.c[0],
    py = C0[1] - OC.c[1],
    c = Math.cos(t),
    s = Math.sin(t),
    x0 = (px * OC.x[0] + py * OC.x[1]) / OC.a,
    y0 = (px * OC.y[0] + py * OC.y[1]) / OC.b,
    dx = (c * OC.x[0] + s * OC.x[1]) / OC.a,
    dy = (c * OC.y[0] + s * OC.y[1]) / OC.b,
    A = dx * dx + dy * dy,
    B = x0 * dx + y0 * dy,
    D = B * B - A * (x0 * x0 + y0 * y0 - 1);
  return D < 0 ? null : [(-B - Math.sqrt(D)) / A, (-B + Math.sqrt(D)) / A];
}
function arena(L, far) {
  const { body, rim } = shape(),
    size = far ? 19 : 2.05;
  // glazed walls behind the bands: shops on the street, the lit lobby under the canopy
  const W = pace(body, far ? 24 : 4.9);
  for (let i = 0; i + 1 < W.length; i++) {
    const [a, b] = [W[i], W[i + 1]],
      y = (t) => bands(t).b3[1] - 0.6,
      p = at(a, body(a), -1.5),
      q = at(b, body(b), -1.5),
      wide = bands((a + b) / 2).w > 0.42;
    L.facade('glass', [66, 74, 78], { shop: !wide, seed: 20 + (i % 9) });
    L.B.base = 0;
    L.B.top = 30;
    if (far || !wide) {
      L.quad(p, q, [q[0], q[1], y(b)], [p[0], p[1], y(a)]);
      continue;
    }
    L.quad([p[0], p[1], 11.2], [q[0], q[1], 11.2], [q[0], q[1], y(b)], [p[0], p[1], y(a)]);
    for (let k = 0; k < 6; k++) {
      const m = (j) => [mix(p[0], q[0], j / 2), mix(p[1], q[1], j / 2)],
        j = k % 2,
        r = k >> 1,
        h = [-0.4, 3.1, 6.6, 11.2];
      L.mat('glow', [[64, 54, 40], [50, 44, 36], [40, 37, 33]][r].map((x) => x + ((i * 5 + k * 7) % 3) * 4));
      L.quad([...m(j), h[r]], [...m(j + 1), h[r]], [...m(j + 1), h[r + 1]], [...m(j), h[r + 1]]);
    }
    L.mat('metal', [38, 36, 36]);
    for (const s of [0, 0.25, 0.5, 0.75]) rib(L, p, q, dist(p, q) * s, s ? 0.12 : 0.24, 0.3, -0.4, 10.8);
    for (const h of [3.1, 6.6]) L.beam([p[0], p[1], h], [q[0], q[1], h], 0.16);
  }
  // the three bands
  const B = [
    { k: 'b1', rows: 3, r: (t, s) => body(t) + 1.7 + 0.5 * Math.sin(s * 3.14) },
    { k: 'b2', rows: 4, r: (t, s, w) => rim(t) + 0.5 * Math.sin(s * 3.14) - 1.6 * s * w },
    { k: 'b3', rows: 5, r: (t, s) => body(t) + 2 + 1.1 * Math.sin(s * 2.6) },
  ];
  B.forEach((o, z) => {
    const T = pace((t) => o.r(t, 0.5, bands(t).w), size),
      n = T.length - 1,
      E = T.map((t) => {
        const h = bands(t);
        return (s, back = 0) => at(t, o.r(t, s, h.w) - back, mix(h[o.k][0], h[o.k][1], s));
      }),
      inner = T.map((t) => body(t) - 0.2),
      hgt = T.map((t) => bands(t)[o.k]);
    for (let i = 0; i < n; i++) {
      const [e, f] = [E[i], E[i + 1]];
      if (hgt[i][1] - hgt[i][0] < 0.5 && hgt[i + 1][1] - hgt[i + 1][0] < 0.5) continue;
      if (far) {
        L.mat('metal', [140, 84, 55], { flood: 0.13, tint: 'warm' });
        L.quad(e(0), f(0), f(1), e(1));
      } else {
        L.mat('metal', [40, 26, 20]);
        L.quad(e(0, 0.3), f(0, 0.3), f(0.5, 0.3), e(0.5, 0.3));
        L.quad(e(0.5, 0.3), f(0.5, 0.3), f(1, 0.3), e(1, 0.3));
        for (let j = 0; j < o.rows; j++) {
          const s0 = j / o.rows,
            s1 = (j + 1) / o.rows,
            id = z * 9000 + i * 7 + j,
            lift = 0.14 + 0.2 * hash(id + 0.5);
          panel(L, e(s0), f(s0), f(s1), e(s1), lift, 0.03, id, 0.36 + 0.2 * Math.sin(i * 0.19 + j * 0.9 + z));
        }
      }
      // undersides and tops, back to the glass. The canopy has its own
      if (z === 1 && rim(T[i]) - body(T[i]) > 3.6) continue;
      const lid = (s, up) => {
        const a = e(s, 0.1),
          b = f(s, 0.1),
          c = at(T[i + 1], inner[i + 1], b[2]),
          d = at(T[i], inner[i], a[2]);
        up ? L.quad(a, b, c, d) : L.quad(d, c, b, a);
      };
      L.mat('metal', [58, 36, 27]);
      lid(1, true);
      if (!far) lid(0, false);
    }
  });
  deck(L, far);
  roof(L, far);
  // loading dock and the low wings on Dean Street and Sixth Avenue
  L.facade('blank', [92, 84, 78], { seed: 60 });
  L.prism([[30, -58], [30, -65.9], [46.2, -65.9], [46.1, -85.4], [59.5, -85.3], [59.5, -73.7], [74.7, -73.7], [74.4, -29], [76.2, -22.1], [96.4, -22.2], [96.4, 0.7], [66, 0.7]], -1, 9.5, { base: 0, roof: [96, 94, 90] });
  if (far) return;
  L.mat('metal', RUST[0]);
  L.prism(grow([[46.1, -85.4], [59.5, -85.3], [59.5, -73.7], [74.7, -73.7], [74.4, -29], [76.2, -22.1], [96.4, -22.2], [96.4, 0.7], [66, 0.7], [46.2, -65.9]], 0.2), 7.6, 9.9, { roof: false });
  // the name over the canopy, letter by letter round the curve
  const word = 'BARCLAYS CENTER',
    h = 3.1,
    adv = (h / 6) * 5.6,
    out = (t) => body(t) + 3.75;
  let t = (FRONT + 1) / 57.29578 - (word.length * adv * 0.5) / out(FRONT / 57.29578);
  L.mat('glow', [176, 196, 214]);
  for (const ch of word) {
    const p = at(t, out(t));
    let e = t;
    while (dist(p, at(e, out(e))) < adv) e += 0.001;
    const q = at(e, out(e));
    L.text(ch, [p[0], p[1], 21.6], Math.atan2(q[1] - p[1], q[0] - p[0]), h, 0.17);
    t = e;
  }
  for (const a of [100, 125, 215, 240, 265, 60]) {
    const p = at(a / 57.3, rim(a / 57.3) + 3);
    L.light(p[0], p[1], 14, [0.75, 0.55, 0.34]);
  }
}
// the canopy: rust panels above and below, and the oval hole lined with a screen
function deck(L, far) {
  const { body, rim } = shape(),
    gap = (t) => rim(t) - body(t);
  let t0 = FRONT / 57.29578,
    t1 = t0,
    a = t0,
    b = t0;
  while (gap(t0) > 3.4) t0 -= 0.004;
  while (gap(t1) > 3.4) t1 += 0.004;
  while (slot(a)) a -= 0.0004;
  while (slot(b)) b += 0.0004;
  const T = [],
    fill = (p, q, k) => {
      for (let i = 0; i < k; i++) T.push(mix(p, q, i / k));
    },
    m = far ? 6 : 22,
    each = far ? 0.2 : 0.026;
  fill(t0, a, Math.ceil((a - t0) / each));
  for (let i = 0; i < m; i++) T.push(mix(a, b, 0.5 - 0.5 * Math.cos((i / m) * Math.PI)));
  fill(b, t1, Math.ceil((t1 - b) / each));
  T.push(t1);
  const under = (t, r) => mix(10.4, bands(t).b2[0], step(0.7, 1, (r - body(t)) / gap(t))),
    over = (t, r) => mix(bands(t).b3[0] - 0.5, bands(t).b2[1], (r - body(t)) / gap(t));
  let id = 40000;
  for (let i = 0; i + 1 < T.length; i++) {
    const [p, q] = [T[i], T[i + 1]],
      mid = slot((p + q) / 2),
      end = (t) => slot(t) || slot(t + 0.0008) || slot(t - 0.0008) || [0, 0],
      runs = mid
        ? [
            [body(p), end(p)[0], body(q), end(q)[0]],
            [end(p)[1], rim(p), end(q)[1], rim(q)],
          ]
        : [[body(p), rim(p), body(q), rim(q)]];
    for (const [p0, p1, q0, q1] of runs)
      for (const up of [false, true]) {
        const y = up ? over : under,
          k = far ? 1 : Math.max(1, Math.round((p1 - p0 + q1 - q0) / 2 / (up ? 3.4 : 2.3)));
        for (let j = 0; j < k; j++) {
          const g = (t, r0, r1, s) => {
              const r = mix(r0, r1, s / k);
              return at(t, r, y(t, r));
            },
            i0 = g(p, p0, p1, j),
            i1 = g(q, q0, q1, j),
            o0 = g(p, p0, p1, j + 1),
            o1 = g(q, q0, q1, j + 1),
            Q = up ? [o0, o1, i1, i0] : [i0, i1, o1, o0],
            z = up ? -0.2 : 0.2;
          L.mat('metal', far ? [140, 84, 55] : [44, 29, 22]);
          L.quad(...Q.map((c) => [c[0], c[1], c[2] + z]));
          if (!far) panel(L, ...Q, 0.05 + 0.12 * hash(id), 0.04, id++, up ? 0 : 0.36 + 0.18 * Math.sin(i * 0.35 + j * 0.8));
        }
      }
  }
  // the screen, seen from inside the oval, with a steel lip below and panels above it
  const n = far ? 16 : 60,
    e = (k, y, o = 0) => {
      const g = (k / n) * 6.283185,
        x = Math.cos(g) * (OC.a - o),
        z = Math.sin(g) * (OC.b - o);
      return [OC.c[0] + x * OC.x[0] + z * OC.y[0], OC.c[1] + x * OC.x[1] + z * OC.y[1], y];
    },
    U = [0];
  for (let k = 0; k < n; k++) U.push(U[k] + dist(e(k, 0), e(k + 1, 0)));
  const flip = OC.x[0] * OC.y[1] - OC.x[1] * OC.y[0] < 0;
  for (let k = 0; k < n; k++) {
    const [i, j] = flip ? [k, k + 1] : [k + 1, k],
      top = (m) => {
        const p = e(m, 0),
          r = dist(p, C0);
        return over(Math.atan2(p[1] - C0[1], p[0] - C0[0]) + 6.283185, r) + 0.15;
      };
    L.mat('led', [255, 255, 255], { base: SCREEN[0] - 1.9, top: SCREEN[1], seed: 31 });
    L.B.len = U[n];
    L.B.quad(L.p(e(i, SCREEN[0], 0.12)), L.p(e(j, SCREEN[0], 0.12)), L.p(e(j, SCREEN[1], 0.12)), L.p(e(i, SCREEN[1], 0.12)), U[i], U[j]);
    L.mat('metal', RUST[k % 6], { flood: 0.2, tint: 'cool' });
    L.quad(e(i, SCREEN[1]), e(j, SCREEN[1]), e(j, top(j)), e(i, top(i)));
    if (far) continue;
    L.mat('metal', [30, 28, 28]);
    L.quad(e(i, 9.75, 0.2), e(j, 9.75, 0.2), e(j, 10.1, 0.2), e(i, 10.1, 0.2));
    L.quad(e(j, 9.75, 0.2), e(i, 9.75, 0.2), e(i, 9.75, -0.5), e(j, 9.75, -0.5));
    L.quad(e(j, 9.75, -0.5), e(i, 9.75, -0.5), e(i, 10.5, -0.5), e(j, 10.5, -0.5));
  }
  if (far) return;
  L.light(OC.c[0], OC.c[1], 24, [0.5, 0.55, 0.95]);
  L.light(-76, 25, 16, [1, 0.8, 0.5]);
  L.light(-72, 2, 15, [1, 0.8, 0.5]);
  L.light(-66, 48, 15, [1, 0.8, 0.5]);
}
// the planted roof: a low dome of sedum in strips, with a steel gutter round it
function roof(L, far) {
  const { body } = shape(),
    n = far ? 16 : 72,
    R = far ? [0, 0.5, 1] : [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.82, 0.92, 0.94, 1.01],
    pos = (t, s) => at(t, body(t) * s, mix(37.5, bands(t).b3[1] - 0.1, s ** 2.1)),
    B = L.B,
    G = [[96, 116, 62], [108, 122, 66], [86, 106, 58], [118, 118, 70], [100, 110, 60]];
  for (let r = 0; r + 1 < R.length; r++)
    for (let k = 0; k < n; k++) {
      const [a, b] = [(k / n) * 6.283185, ((k + 1) / n) * 6.283185],
        steel = !far && R[r] > 0.9;
      L.mat(steel ? 'metal' : 'concrete', steel ? [74, 66, 60] : G[Math.floor(hash(r * 31 + Math.floor(k / 3)) * 5)]);
      B.grow(4, 6);
      B.len = 3;
      const o = B.nv;
      for (const [t, s] of [[a, R[r + 1]], [b, R[r + 1]], [b, R[r]], [a, R[r]]]) {
        const p = pos(t, s),
          x = pos(t, Math.max(0.02, s) + 0.01),
          y = pos(t, Math.max(0.02, s) - 0.01),
          g = Math.hypot(x[0] - y[0], x[1] - y[1]),
          sl = (y[2] - x[2]) / g,
          l = Math.hypot(1, sl),
          w = L.p(p),
          N = L.p([(Math.cos(t) * sl) / l, (Math.sin(t) * sl) / l, 1 / l]);
        B.v(w[0], w[1], w[2], 0, N[0], N[1], N[2]);
      }
      B.tri(o, o + 1, o + 2);
      B.tri(o, o + 2, o + 3);
    }
}
// the corner of Atlantic and Flatbush: subway entrance under its sloping planted roof, flagpole, benches, the bronze "Ona"
function plaza(L) {
  const D = 155.8 / 57.29578,
    x = [Math.cos(D), Math.sin(D)],
    f = (a, b) => [-114.5 + a * x[0] - b * x[1], 46.5 + a * x[1] + b * x[0]], // a towards the corner, b to its left
    g = (a, b) => L.ground(...f(a, b)),
    n = 11,
    half = (a) => 5.6 - 2.6 * (a / 24) ** 1.6,
    y = (a) => mix(5.3, 0.7, a / 24),
    G = [[98, 118, 62], [112, 122, 66], [88, 108, 58]];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 24,
      b = ((i + 1) / n) * 24,
      [ya, yb] = [g(a, 0) + y(a), g(b, 0) + y(b)],
      [p, q, r, s] = [f(a, half(a)), f(b, half(b)), f(b, -half(b)), f(a, -half(a))];
    L.mat('concrete', G[i % 3]);
    L.quad([...s, ya], [...r, yb], [...q, yb], [...p, ya]);
    L.mat('metal', [60, 58, 56]);
    L.quad([...f(a, -half(a) - 0.3), ya - 0.5], [...f(b, -half(b) - 0.3), yb - 0.5], [...f(b, -half(b) - 0.3), yb + 0.15], [...f(a, -half(a) - 0.3), ya + 0.15]);
    L.quad([...f(b, half(b) + 0.3), yb - 0.5], [...f(a, half(a) + 0.3), ya - 0.5], [...f(a, half(a) + 0.3), ya + 0.15], [...f(b, half(b) + 0.3), yb + 0.15]);
    L.quad([...f(a, -half(a) - 0.3), ya + 0.15], [...f(b, -half(b) - 0.3), yb + 0.15], [...r, yb], [...s, ya]);
    L.quad([...p, ya], [...q, yb], [...f(b, half(b) + 0.3), yb + 0.15], [...f(a, half(a) + 0.3), ya + 0.15]);
    // glass sides, lit from the stair
    L.mat('glow', [46, 44, 38]);
    if (i < n - 1) {
      L.quad([...s, g(a, 0) - 0.3], [...r, g(b, 0) - 0.3], [...r, yb - 0.4], [...s, ya - 0.4]);
      L.quad([...q, g(b, 0) - 0.3], [...p, g(a, 0) - 0.3], [...p, ya - 0.4], [...q, yb - 0.4]);
      L.mat('metal', [60, 58, 56]);
      L.beam([...f(a, -half(a) - 0.06), g(a, 0)], [...f(a, -half(a) - 0.06), ya - 0.3], 0.09);
      L.beam([...f(a, half(a) + 0.06), g(a, 0)], [...f(a, half(a) + 0.06), ya - 0.3], 0.09);
    }
  }
  // the mouth, facing the arena
  const g0 = g(0, 0);
  L.mat('glow', [80, 74, 58]);
  L.quad([...f(5, half(5) - 0.1), g0], [...f(5, 0.1 - half(5)), g0], [...f(5, 0.1 - half(5)), g0 + 4], [...f(5, half(5) - 0.1), g0 + 4]);
  L.mat('metal', [60, 58, 56]);
  L.beam([...f(-0.1, 5.7), g0 + 4.9], [...f(-0.1, -5.7), g0 + 4.9], 0.4);
  for (const b of [-5.5, 0, 5.5]) L.beam([...f(0.1, b), g0 - 0.3], [...f(0.1, b), g0 + 4.9], 0.14);
  L.mat('glow', [214, 214, 206]);
  L.text('ATLANTIC AV - BARCLAYS', [...f(-0.55, 5.1), g0 + 4.68], D - 1.5708, 0.5, 0.05);
  L.mat('glow', [40, 150, 70]);
  for (const b of [-7.2, 7.2]) L.ball(...f(-0.4, b), g0 + 3, 0.28, 8);
  L.mat('metal', [36, 60, 46]);
  for (const b of [-7.2, 7.2]) L.rod([...f(-0.4, b), g0 - 0.2], [...f(-0.4, b), g0 + 2.75], 0.07, 6);
  L.light(...f(-4, 0), 12, [1, 0.9, 0.65]);
  // timber-topped benches round the green roof
  for (const [a, b, r] of [[8, -9.5, 0.12], [15, -8.2, 0.12], [9, 9.5, -0.12], [16, 8.2, -0.12]]) {
    const [u, v] = f(a, b),
      h = L.ground(u, v);
    L.mat('concrete', [150, 146, 138]);
    L.box(u, v, 5, 0.7, h - 0.3, h + 0.36, D + r);
    L.mat('wood', [128, 88, 56]);
    L.box(u, v, 5.1, 0.85, h + 0.36, h + 0.46, D + r);
  }
  // the flagpole from Ebbets Field
  const [pu, pv] = f(2, -13),
    ph = L.ground(pu, pv);
  L.mat('concrete', [140, 136, 130]);
  L.cyl(pu, pv, 0.7, ph - 0.3, ph + 0.5, 10);
  L.mat('metal', [214, 212, 204]);
  L.rod([pu, pv, ph + 0.4], [pu, pv, ph + 12], 0.11, 8, 0.06);
  L.ball(pu, pv, ph + 12.1, 0.16, 8);
  // "Ona": a rough bronze about 6 m tall
  const [ou, ov] = [-90, 5],
    oh = L.ground(ou, ov);
  L.mat('metal', [92, 68, 44]);
  for (const [du, dv, k] of [[0, 0, 1], [0.8, 0.5, 0.86], [-0.6, 0.7, 0.72]])
    L.lathe(ou + du, ov + dv, [[oh - 0.2, 1.5], [oh + 1.2 * k, 1.15], [oh + 2.6 * k, 1.7], [oh + 4 * k, 1.45], [oh + 5.2 * k, 1.75], [oh + 5.8 * k, 1], [oh + 6 * k, 0]], 9, { smooth: false });
}

// ---------- the Williamsburgh Savings Bank Tower ----------
function hanson(L, far) {
  const f = frame(L, [1881.5, -2721.2], 0.1252),
    LIME = [196, 184, 158],
    BRICK = [172, 132, 96],
    PIER = [190, 154, 116];
  // one stage: brick walls with windows, pale piers, a corbelled limestone band and a coping
  const stage = (P, y0, y1, o = {}) => {
    const Q = f.poly(P),
      fl = o.flood || 0;
    L.facade('brick', BRICK, { seed: o.seed || 44, flood: fl });
    L.prism(Q, y0, y1, { base: 0, top: y1 });
    if (far) return;
    for (let i = 0; i < Q.length; i++) {
      const a = Q[i],
        b = Q[(i + 1) % Q.length],
        l = dist(a, b);
      if (l < 4) continue;
      const n = Math.max(1, Math.round(l / 5.4));
      L.mat('brick', PIER, { flood: fl, seed: 44 });
      L.B.base = 0;
      for (let k = 0; k <= n; k++) rib(L, a, b, mix(0.55, l - 0.55, k / n), 1, 0.4, y0, y1 - 1.6);
    }
    L.mat('stone', LIME, { flood: fl });
    L.prism(grow(Q, 0.55), y1 - 1.6, y1 - 0.7, { roof: 'same', bottom: true });
    L.prism(grow(Q, 0.3), y1 - 0.7, y1 + 0.9, { roof: false });
    L.prism(grow(Q, -0.35).reverse(), y1, y1 + 0.9, { roof: false });
  };
  // banking hall: limestone, with three arched windows 14 m tall on Ashland Place and the great door on Hanson Place
  const hall = f.poly([[-12.3, -28.4], [17, -28.4], [17, -17.4], [11.8, -17.4], [11.8, 32.1], [-12, 32.1], [-12, 17.6], [-9.5, 17.6], [-9.5, -17], [-12.3, -17]]);
  L.facade('civic', LIME, { seed: 12, flood: 0.15 });
  L.prism(hall, -1.2, 22, { base: 0 });
  L.prism(f.poly([[11.8, -17.4], [16.9, -17.4], [16.4, 32], [11.8, 32]]), -1.2, 10, { base: 0 });
  if (!far) {
    const lit = [86, 66, 40];
    L.mat('stone', LIME, { flood: 0.15 });
    const w0 = [-10.7, 17.5],
      w1 = [-10.7, -16.9];
    L.wall(f(...w0), f(...w1), -1.2, 21, 1.15, [6.1, 17.2, 28.3].map((c) => ({ c, w: 7.6, y0: 2.6, y1: 17.8, kind: 'round', glass: lit })));
    L.wall(f(-12.3, -29.5), f(17, -29.5), -1.2, 21, 1.05, [
      { c: 14.65, w: 7.2, y0: 0.1, y1: 15.5, kind: 'round', glass: lit },
      { c: 4.6, w: 3.6, y0: 3, y1: 13.5, kind: 'round', glass: lit },
      { c: 24.7, w: 3.6, y0: 3, y1: 13.5, kind: 'round', glass: lit },
    ]);
    L.quad([...f(-12.3, -28.4), -1.2], [...f(-12.3, -29.5), -1.2], [...f(-12.3, -29.5), 21], [...f(-12.3, -28.4), 21]);
    // colonnettes, archivolts and bronze window bars
    for (const c of [6.1, 17.2, 28.3]) {
      L.mat('stone', [208, 198, 176], { flood: 0.15 });
      for (const s of [-4.3, 4.3]) {
        const [u, v] = f(-10.9, 17.5 - c - s);
        L.cyl(u, v, 0.34, 1.6, 13.2, 8);
        L.box(u, v, 1, 1, 13.2, 14, f.r);
        L.box(u, v, 1, 1, 0.8, 1.6, f.r);
      }
      const arc = (r) => Array.from({ length: 13 }, (_, i) => [c + Math.cos((i / 12) * Math.PI) * r, 14 + Math.sin((i / 12) * Math.PI) * r]);
      L.slab(f(-11, 17.5), f(-11, -16.9), 0.35, [...arc(4.7), ...arc(3.85).reverse()]);
      L.mat('metal', [58, 48, 36]);
      for (const s of [-1.9, 0, 1.9]) L.beam([...f(-10.3, 17.5 - c - s), 2.6], [...f(-10.3, 17.5 - c - s), s ? 17 : 17.7], 0.13);
      for (const y of [6, 9.7, 13.6]) L.beam([...f(-10.3, 17.5 - c - 3.8), y], [...f(-10.3, 17.5 - c + 3.8), y], 0.12);
    }
    L.mat('metal', [70, 54, 36]);
    for (const s of [-3.4, -1.1, 1.1, 3.4]) L.beam([...f(2.35 + s, -29.2), 0], [...f(2.35 + s, -29.2), 13], 0.14);
    for (const y of [3.4, 4.6, 8.5, 12]) L.beam([...f(-1.2, -29.2), y], [...f(5.9, -29.2), y], 0.15);
    L.mat('stone', LIME, { flood: 0.15 });
    L.prism(grow(f.poly([[-12.3, -29.4], [17, -29.4], [17, -17.4], [11.8, -17.4], [11.8, 32.1], [-12, 32.1], [-12, 17.6], [-10.7, 17.6], [-10.7, -17], [-12.3, -17]]), 0.45), 20.7, 21.7, { roof: 'same', bottom: true });
    L.light(...f(2.3, -34), 13, [1, 0.8, 0.5]);
    L.light(...f(-15, 0), 16, [1, 0.8, 0.5]);
  }
  stage([[-12.2, -28.4], [17, -28.4], [17, -17.4], [11.8, -17.4], [11.8, 17], [9.8, 17], [9.8, 32.1], [-12, 32.1], [-12, 17.6], [-8, 17.6], [-8, -17], [-12.2, -17]], 22, 69);
  stage([[-8, -23], [-5.8, -23], [-5.8, -26.6], [5.9, -26.6], [5.9, -23.1], [16.9, -23.1], [16.9, -17.4], [9.7, -17.4], [9.7, 27.4], [2.6, 27.4], [2.6, 31], [-5.7, 31], [-5.7, 23.5], [-8, 23.5]], 69, 84);
  stage([[-5.9, -13], [5.9, -13], [5.9, -6.3], [8.4, -6.3], [8.4, 6.2], [5.9, 6.2], [5.9, 13.1], [-5.9, 13.1], [-5.9, 6.2], [-8.2, 6.2], [-8.2, -6.3], [-5.9, -6.3]], 84, 112, { flood: 0.25 });
  // the clock stage
  const sq = (r) => f.poly([[-r, -r], [r, -r], [r, r], [-r, r]]);
  L.mat('brick', BRICK, { flood: 0.4 });
  L.prism(sq(5.85), 112, 139.5, { base: 100, roof: [120, 110, 96] });
  for (let k = 0; k < 4; k++) {
    const c = Math.cos(k * 1.5708),
      s = Math.sin(k * 1.5708),
      p = (a, d) => f(d * c - a * s, d * s + a * c),
      Y = 130.6,
      ring = (r, n = 32) => Array.from({ length: n }, (_, i) => [5.2 + Math.cos((i / n) * 6.2832) * r, Y + Math.sin((i / n) * 6.2832) * r]);
    if (!far) {
      L.mat('stone', LIME, { flood: 0.4 });
      L.slab(p(-5.2, 6.3), p(5.2, 6.3), 0.5, [[0, 125.4], [10.4, 125.4], [10.4, 135.8], [0, 135.8]], [], { back: false });
      L.wall(p(-5.2, 6.3), p(5.2, 6.3), 112.5, 125, 0.5, [2.1, 5.2, 8.3].map((c) => ({ c, w: 2.1, y0: 114, y1: 123.4, kind: 'round', glass: [70, 54, 32] })));
      L.mat('brick', PIER, { flood: 0.4, seed: 44 });
      for (const a of [-5.5, 5.5]) L.box(...p(a, 5.75), 1.5, 1.5, 112, 137, f.r);
    }
    // dial 8.2 m across, lit from inside
    L.mat('glow', [136, 128, 106]);
    L.slab(p(-5.2, 6.5), p(5.2, 6.5), far ? 0 : 0.1, ring(4.1, far ? 12 : 32), [], { back: false });
    L.mat('metal', [40, 34, 30]);
    const g = (r, h) => [...p(Math.sin((h / 6) * Math.PI) * r, 6.68), Y + Math.cos((h / 6) * Math.PI) * r];
    L.beam(g(-0.7, 10.25), g(2.3, 10.25), 0.2);
    L.beam(g(-0.8, 2.9), g(3.4, 2.9), 0.14);
    if (far) continue;
    for (let h = 0; h < 12; h++) L.beam(g(h % 3 ? 3.15 : 2.8, h), g(3.75, h), h % 3 ? 0.12 : 0.18);
    L.mat('metal', [168, 128, 66], { flood: 0.5, tint: 'gold' });
    L.slab(p(-5.2, 6.8), p(5.2, 6.8), 0.4, ring(4.5), [ring(4.02)], { back: false });
    L.slab(p(-5.2, 6.62), p(5.2, 6.62), 0.05, ring(2.55, 24), [ring(2.43, 24)], { back: false });
  }
  L.mat('stone', LIME, { flood: 0.4 });
  L.prism(sq(6.75), 136.6, 138, { roof: 'same', bottom: true });
  L.prism(sq(6.2), 138, 140, { roof: 'same' });
  // belvedere, drum and the gilded dome
  const [u, v] = f(0, 0),
    oct = (r) => L.ring(u, v, r, 8, f.r + 0.3927);
  L.mat('stone', LIME, { flood: 0.5 });
  L.prism(oct(5), 140, 146, { roof: 'same' });
  if (!far) {
    const O = oct(6);
    for (let k = 0; k < 8; k++) L.wall(O[k], O[(k + 1) % 8], 140, 145.6, 0.6, [{ c: dist(O[0], O[1]) / 2, w: 2.3, y0: 140.7, y1: 144.8, kind: 'round', glass: [96, 72, 40] }]);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.lathe(...f(a * 5.6, b * 5.6), [[140, 0.75], [142.2, 0.75], [142.3, 0.95], [143.6, 0.4], [144.4, 0]], 8);
  }
  L.prism(oct(6.4), 145.6, 146.3, { roof: 'same', bottom: true });
  L.lathe(u, v, [[146.3, 5.5], [147.6, 5.5]], far ? 8 : 20);
  L.mat('metal', [214, 170, 82], { flood: 0.7, tint: 'gold' });
  L.lathe(u, v, [[147.6, 5.6], [148.2, 5.5], [149.6, 5.05], [150.9, 4.2], [152, 3.1], [152.8, 1.9], [153.1, 1.1], [154.4, 1.05], [154.5, 1.3], [155.3, 0.5], [156.4, 0]].filter((_, i) => !far || i % 2 === 0), far ? 8 : 20);
  L.bead(u, v, 157);
}

// ---------- the Dime Savings Bank ----------
function dime(L, far) {
  const y = -2.5,
    M = [[1488.8, -2167], [1479.2, -2146.2], [1446.4, -2198.4], [1443.8, -2199.6], [1450, -2213.4], [1507.6, -2214.6], [1508.6, -2194.8], [1503.6, -2194.6], [1501.2, -2196]].map((p) => L.local(p)),
    MARBLE = [226, 222, 212],
    o = { flood: 0.3, tint: 'warm' };
  L.mat('stone', MARBLE, o);
  L.prism(grow(M, -1.3), y - 1, y + 19.4, { roof: [150, 148, 142] });
  L.prism(grow(M, 0.5), y + 14.2, y + 16.6, { roof: 'same', bottom: true });
  L.prism(grow(M, 1), y + 16.6, y + 17.3, { roof: 'same', bottom: true });
  // pedimented porch across the corner of Fleet Street and DeKalb Avenue
  const [a, b] = [M[3], M[4]],
    l = dist(a, b),
    x = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    r = Math.atan2(x[1], x[0]),
    p = (s, d) => [a[0] + x[0] * s + x[1] * d, a[1] + x[1] * s - x[0] * d];
  L.box(...p(l / 2, 1.6), l + 0.4, 5.6, y + 14.2, y + 17.3, r, true);
  L.slab(p(-0.5, 4.6), p(l + 0.5, 4.6), 5, [[0, y + 17.3], [l + 1, y + 17.3], [l / 2 + 0.5, y + 21.2]]);
  if (!far) {
    // marble walls with tall windows and Ionic columns between them
    for (const [i, n] of [[1, 9], [4, 8]]) {
      const [c, d] = [M[i], M[i + 1]],
        w = dist(c, d),
        s = w / n;
      L.mat('stone', MARBLE, o);
      L.wall(c, d, y - 1, y + 14.2, 1.1, Array.from({ length: n }, (_, k) => ({ c: s * (k + 0.5), w: 3, y0: y + 2.6, y1: y + 12, kind: 'flat', glass: [70, 56, 36] })));
      L.B.base = 0;
      for (let k = 0; k <= n; k++) {
        const q = [mix(c[0], d[0], mix(0.02, 0.98, k / n)), mix(c[1], d[1], mix(0.02, 0.98, k / n))];
        L.column(...q, 0.72, y + 1.3, y + 14.2, 10);
        L.box(...q, 2.2, 2, y - 1, y + 1.3, Math.atan2(d[1] - c[1], d[0] - c[0]));
      }
      L.mat('metal', [58, 50, 38]);
      for (let k = 0; k < n; k++) for (const h of [5.6, 8.8]) L.beam([mix(c[0], d[0], (k + 0.2) / n), mix(c[1], d[1], (k + 0.2) / n), y + h], [mix(c[0], d[0], (k + 0.8) / n), mix(c[1], d[1], (k + 0.8) / n), y + h], 0.12);
    }
    L.mat('stone', MARBLE, o);
    L.wall(M[3], M[4], y - 1, y + 14.2, 1.2, [{ c: l / 2, w: 3.6, y0: y + 0.9, y1: y + 9, kind: 'flat', glass: [110, 84, 50] }]);
    for (const s of [1.2, 5.3, l - 5.3, l - 1.2]) L.column(...p(s, 3.2), 0.85, y + 0.9, y + 14.2, 14);
    for (let k = 0; k < 5; k++) L.box(...p(l / 2, 1.9 + (4 - k) * 0.2), l + 0.8, 5.6 + (4 - k) * 0.7 - 1, y - 1.5, y + 0.18 * (k + 1), r);
    // copings, and the pool on the roof beside the dome
    L.prism(grow(M, -1.1), y + 18.9, y + 19.8, { roof: false });
    const [qu, qv] = L.local([1494, -2204]);
    L.mat('trim', [66, 172, 190]);
    L.box(qu, qv, 15, 4.5, y + 19.4, y + 19.65, -0.02 - YAW);
    L.light(...p(l / 2, 7), 13, [1, 0.82, 0.55]);
  }
  // stepped drum and shallow dome
  const [du, dv] = L.local([1476.9, -2194.3]);
  L.mat('stone', [214, 210, 200], o);
  L.lathe(du, dv, [[y + 19.4, 11], [y + 22, 11], [y + 22, 10.2], [y + 22.9, 10.2], [y + 22.9, 9.4], [y + 23.8, 9.4], [y + 23.8, 8.8], [y + 25.6, 7.9], [y + 27.4, 5.9], [y + 28.6, 3.4], [y + 29, 1.6], [y + 29, 0]].filter((_, i) => !far || i % 3 !== 1), far ? 8 : 28, { smooth: !far && undefined });
}

// ---------- the Brooklyn Tower ----------
const HEX = [[1483.4, -2153.8], [1494.2, -2175.2], [1509.4, -2175.8], [1517.2, -2163], [1506.8, -2144], [1491.2, -2143.2]];
// roof level of each stage above the street, and how far each of the six sides has stepped in by then
const STAGES = [
  [26, [0, 0, 0, 0, 0, 0]],
  [168, [0, 0, 0, 0, 0, 0]],
  [186, [0, 0, 0, 0, 0, 3]],
  [206, [0, 0, 3, 0, 0, 3]],
  [222, [3.2, 0, 3, 0, 0, 3]],
  [238, [3.2, 0, 3, 3.2, 0, 3]],
  [251, [3.2, 2.6, 3, 3.2, 2.6, 3]],
  [263, [3.2, 2.6, 3, 3.2, 2.6, 5.8]],
  [274, [3.2, 2.6, 5.8, 3.2, 2.6, 5.8]],
  [285, [6, 2.6, 5.8, 3.2, 2.6, 5.8]],
  [295, [6, 2.6, 5.8, 6, 2.6, 5.8]],
  [305, [6, 5.2, 5.8, 6, 5.2, 5.8]],
];
function brooklyn(L, far) {
  const y = -2.5,
    H = HEX.map((p) => L.local(p)),
    side = H.map((a, i) => {
      const b = H[(i + 1) % 6],
        l = dist(a, b),
        t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        n = [t[1], -t[0]],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      return { t, n, m, d: n[0] * a[0] + n[1] * a[1] };
    }),
    c = H.reduce((s, p) => [s[0] + p[0] / 6, s[1] + p[1] / 6], [0, 0]);
  // the outline left when each side has moved in, as corners that remember which side starts there
  const cut = (off) => {
    let P = [[-60, -60], [60, -60], [60, 60], [-60, 60]].map((p) => ({ p: [c[0] + p[0], c[1] + p[1]], i: -1 }));
    side.forEach((s, i) => {
      const e = P.map((q) => s.n[0] * q.p[0] + s.n[1] * q.p[1] - s.d + off[i]),
        R = [];
      P.forEach((A, k) => {
        const j = (k + 1) % P.length,
          B = P[j],
          q = e[k] / (e[k] - e[j]),
          I = [mix(A.p[0], B.p[0], q), mix(A.p[1], B.p[1], q)];
        if (e[k] <= 0) R.push(A);
        if (e[k] <= 0 && e[j] > 0) R.push({ p: I, i });
        else if (e[k] > 0 && e[j] <= 0) R.push({ p: I, i: A.i });
      });
      P = R;
    });
    return P;
  };
  const SP = 2.9,
    along = (s, p) => (p[0] - s.m[0]) * s.t[0] + (p[1] - s.m[1]) * s.t[1],
    cuts = STAGES.map(([, off]) => cut(off)),
    span = (j, i) => {
      const P = cuts[j],
        k = P.findIndex((q) => q.i === i);
      return k < 0 ? null : [along(side[i], P[k].p), along(side[i], P[(k + 1) % P.length].p)];
    },
    BRONZE = [104, 76, 50],
    DARK = [[34, 32, 32], [84, 84, 86], [58, 48, 40]];
  let y0 = y - 1;
  STAGES.forEach(([top, off], j) => {
    const P = cuts[j],
      y1 = y + top,
      crown = j > 7 ? 0.45 : j > 4 ? 0.2 : 0,
      white = j === 0;
    if (far && j === 0) return; // the podium hides it
    P.forEach((A, k) => {
      const s = side[A.i],
        B = P[(k + 1) % P.length],
        s0 = along(s, A.p),
        s1 = along(s, B.p),
        next = STAGES[j + 1] && STAGES[j + 1][1][A.i] === off[A.i] ? span(j + 1, A.i) : null,
        E = [s0];
      if (!far) for (let q = Math.ceil((s0 + 0.7) / SP); q * SP < s1 - 0.7; q++) E.push(q * SP);
      E.push(s1);
      const pt = (q) => [mix(A.p[0], B.p[0], (q - s0) / (s1 - s0)), mix(A.p[1], B.p[1], (q - s0) / (s1 - s0))];
      for (let q = 0; q + 1 < E.length; q++) {
        L.facade(far ? 'metal' : 'glass', far ? [74, 62, 52] : [62, 54, 48], { seed: far ? 90 : Math.floor(hash(A.i * 40 + Math.round(E[q])) * 250) });
        L.B.base = 0;
        L.B.top = 320;
        L.quad([...pt(E[q]), y0], [...pt(E[q + 1]), y0], [...pt(E[q + 1]), y1], [...pt(E[q]), y1]);
      }
      if (far) return;
      E.forEach((q, z) => {
        if (z === E.length - 1) return; // the next side draws this corner
        const id = Math.round(q / SP),
          corner = z === 0,
          big = corner || id % 2 === 0,
          up = next && q > next[0] + 0.3 && q < next[1] - 0.3 && !corner ? 0 : 1.6 + 3.2 * hash(id + A.i * 9 + j),
          m = white ? MARBLEISH : big ? BRONZE : DARK[(Math.abs(id >> 1) + A.i) % 3];
        L.mat(white ? 'stone' : 'metal', m, { flood: white ? 0.25 : crown, tint: 'warm' });
        if (corner) {
          L.lathe(...A.p, [[y0, 1.05], [y1 + up, 1.05], [y1 + up + 0.3, 0]], 8);
        } else rib(L, A.p, B.p, q - s0, big ? 1.45 : 0.75, big ? 1.4 : 0.7, y0, y1 + up, big ? 0.45 : 0.15);
      });
    });
    L.mat('concrete', [54, 50, 47]);
    L.flat(P.map((q) => q.p), y1, 'same');
    y0 = y1;
  });
  // the crown: a bundle of tubes round a core, the tallest reaching 325 m
  const T = cut([8.5, 8, 8.5, 8.5, 8, 8.5]).map((q) => q.p),
    K = T.reduce((s, p) => [s[0] + p[0] / T.length, s[1] + p[1] / T.length], [0, 0]);
  L.facade('metal', [70, 58, 46], { seed: 90, flood: 0.4 });
  L.prism(T, y0, y + 314, { base: 0, top: y + 314, roof: [54, 50, 47] });
  T.forEach((p, k) => {
    const q = [mix(p[0], K[0], 0.12), mix(p[1], K[1], 0.12)],
      h = y + [320, 316, 322, 318, 324, 317][k % 6];
    L.mat('metal', k % 2 ? BRONZE : [70, 68, 68], { flood: 0.5, tint: 'warm' });
    L.cyl(...q, 1.7, y0, h, far ? 5 : 10);
  });
  L.mat('metal', BRONZE, { flood: 0.5, tint: 'warm' });
  L.cyl(...K, 2.6, y + 314, y + 325, far ? 6 : 12);
  L.bead(...K, y + 326);
  if (far) return;
  // marble and dark glass podium between the tower and the bank
  const Q = [[1488.2, -2163.4], [1489, -2167], [1501.4, -2195.6], [1503.6, -2194.4], [1508.4, -2194.6], [1508.8, -2189.2], [1511, -2189.2], [1515.6, -2182.2], [1517.4, -2183.4], [1519.2, -2180.4], [1512.6, -2170.6]].map((p) => L.local(p));
  L.facade('glass', [60, 56, 52], { seed: 15 });
  L.prism(Q, y - 1, y + 24, { base: 0, roof: [96, 94, 90] });
  L.mat('stone', MARBLEISH, { flood: 0.25 });
  Q.forEach((a, i) => {
    const b = Q[(i + 1) % Q.length],
      l = dist(a, b),
      n = Math.max(1, Math.round(l / 2.9));
    for (let k = 0; k < n; k++) rib(L, a, b, ((k + 0.5) / n) * l, 0.8, 0.5, y - 1, y + 25, 0.2);
  });
  L.light(...L.local([1524, -2158]), 14, [1, 0.82, 0.55]);
}
const MARBLEISH = [218, 214, 204];
