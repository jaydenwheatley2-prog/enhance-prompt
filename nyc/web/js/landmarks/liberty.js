// Statue of Liberty on Liberty Island: Fort Wood's eleven-pointed star, Hunt's granite pedestal and Bartholdi's copper figure.
// Local axes: u points the way she faces (south-east), v to her left. Heights are metres above the island's ground.
// The figure is written in its own heights, 0 at her heels, which stand FOOT metres up; the torch tip is 46.05 m above that.
const FOOT = 46.94,
  TAU = Math.PI * 2,
  DEG = Math.PI / 180;
// Fort Wood's wall as surveyed, in local metres
const STAR = [
  [-18.8, -35.4], [-12.6, -49.2], [-0.5, -37.7], [10.3, -49.3], [17.1, -35.6], [36.4, -35.5], [33.4, -19.2], [52.3, -0.5],
  [33.7, 17.5], [37, 33.3], [17.3, 33], [9.9, 46.6], [-1, 34.6], [-12.5, 45.2], [-18, 32.6], [-34.3, 32.9], [-34.5, 16.1],
  [-48, 9.4], [-39.3, 1.4], [-39.3, -4.4], [-47.5, -12.7], [-34.3, -18.4], [-35.1, -35],
];

// ---- small maths
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix = (a, b, t) => a + (b - a) * t,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a)); // also runs downhill when a > b
    return t * t * (3 - 2 * t);
  },
  bump = (d, s) => Math.exp(-(d * d) / (2 * s * s)),
  rnd = (i) => {
    const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return s - Math.floor(s);
  },
  turn = (a) => a - TAU * Math.round(a / TAU);
// smooth curve through rows of [x, a, b, ...]
function curve(rows) {
  const n = rows.length,
    m = rows[0].length - 1,
    d = rows.map((r, i) => {
      const a = rows[Math.max(0, i - 1)],
        b = rows[Math.min(n - 1, i + 1)];
      return Array.from({ length: m }, (_, j) => (b[j + 1] - a[j + 1]) / (b[0] - a[0]));
    });
  return (x) => {
    x = clamp(x, rows[0][0], rows[n - 1][0]);
    let i = 0;
    while (i < n - 2 && x > rows[i + 1][0]) i++;
    const a = rows[i],
      b = rows[i + 1],
      h = b[0] - a[0],
      t = (x - a[0]) / h,
      t2 = t * t,
      t3 = t2 * t,
      o = [];
    for (let j = 0; j < m; j++)
      o.push((2 * t3 - 3 * t2 + 1) * a[j + 1] + (t3 - 2 * t2 + t) * h * d[i][j] + (3 * t2 - 2 * t3) * b[j + 1] + (t3 - t2) * h * d[i + 1][j]);
    return o;
  };
}

// ---- copper. Folds hold dark brown-green in their valleys and pale verdigris on their ridges
const DARK = [62, 92, 84],
  MID = [140, 180, 163],
  PALE = [184, 214, 200];
function patina(c, k) {
  const t = clamp(c, -0.5, 0.6),
    a = t > 0 ? t / 0.6 : -t / 0.5,
    e = t > 0 ? DARK : PALE;
  return [0, 1, 2].map((i) => clamp(mix(MID[i], e[i], a) * k, 0, 255));
}
const tone = (k) => MID.map((v) => clamp(v * k, 0, 255));
// a smooth skin over a grid of points g[row][column]: rows run up, columns run to the right seen from outside.
// o.shade(r, k) darkens, o.hide(r, k) drops covered parts, o.rgb replaces the copper colour, o.wrap joins the last column to the first
function skin(L, g, o = {}) {
  const B = L.B,
    R = g.length,
    K = g[0].length,
    w = o.wrap,
    K1 = w ? K + 1 : K,
    at = (r, k) => g[clamp(r, 0, R - 1)][w ? (k + K) % K : clamp(k, 0, K - 1)];
  B.grow(R * K1, (R - 1) * (K1 - 1) * 6);
  const s = B.nv,
    ns = [],
    cs = [],
    sh = [];
  for (let r = 0; r < R; r++)
    for (let k = 0; k < K; k++) {
      const p = at(r, k),
        n = unit(cross(sub(at(r, k + 1), at(r, k - 1)), sub(at(r + 1, k), at(r - 1, k))));
      let c = 0;
      for (const [q, wt] of [[2, 0.75], [4, 0.45]]) {
        const a = at(r, k + q),
          b = at(r, k - q);
        c += (wt * (dot(a, n) + dot(b, n) - 2 * dot(p, n))) / (Math.hypot(...sub(a, b)) + 0.05);
        if (o.both !== false) {
          const e = at(r + q, k),
            f = at(r - q, k);
          c += (wt * (dot(e, n) + dot(f, n) - 2 * dot(p, n))) / (Math.hypot(...sub(e, f)) + 0.05);
        }
      }
      ns.push(n);
      cs.push(c);
      sh.push((o.shade ? o.shade(r, k) : 1) * (0.98 + 0.03 * Math.sin(p[0] * 1.3 + p[1] * 1.7 + p[2] * 0.2)));
    }
  // the renderer takes a triangle's colour from its last corner: that corner carries the mean of the whole square
  const mean = (A, r, k) => {
    const r0 = Math.max(0, r - 1) * K,
      r1 = r * K,
      k0 = w ? (k + K - 1) % K : Math.max(0, k - 1),
      k1 = k % K;
    return (A[r0 + k0] + A[r0 + k1] + A[r1 + k0] + A[r1 + k1]) / 4;
  };
  B.len = 1;
  for (let r = 0; r < R; r++) {
    let arc = 0;
    for (let k = 0; k < K1; k++) {
      const p = at(r, k),
        c = mean(cs, r, k),
        q = mean(sh, r, k);
      B.rgb = o.rgb ? o.rgb.map((v) => clamp(v * q * (1 - 0.6 * c), 0, 255)) : patina(c * (o.gain || 1), q);
      if (k) arc += Math.hypot(...sub(p, at(r, k - 1)));
      const P = L.p(p),
        N = L.p(ns[r * K + (k % K)]);
      B.v(P[0], P[1], P[2], arc, N[0], N[1], N[2]);
    }
  }
  for (let r = 0; r + 1 < R; r++)
    for (let k = 0; k + 1 < K1; k++) {
      if (o.hide && o.hide(r, k) && o.hide(r + 1, k) && o.hide(r, (k + 1) % K) && o.hide(r + 1, (k + 1) % K)) continue;
      const i = s + r * K1 + k;
      B.tri(i, i + 1, i + K1 + 1);
      B.tri(i + K1, i, i + K1 + 1);
    }
}
// a limb or a roll of cloth: pts [[u, v, y, radius, radius across], ...]. o.disp(angle, t) pushes the surface out
function tube(L, pts, n, o = {}) {
  const f = curve(pts.map((p, i) => [i, p[0], p[1], p[2], p[3], p[4] || p[3]])),
    R = o.rows || pts.length * 2,
    ref = o.ref || [1, 0, 0],
    g = [];
  for (let r = 0; r <= R; r++) {
    const t = ((pts.length - 1) * r) / R,
      p = f(t),
      T = unit(sub(f(t + 0.05), f(t - 0.05))),
      A = unit(add(ref, T, -dot(ref, T))),
      C = cross(T, A),
      row = [];
    for (let k = 0; k < n; k++) {
      const a = o.angles ? o.angles[k] : (k / n) * TAU,
        d = o.disp ? o.disp(a, r / R, k) : 0,
        x = (p[3] + d) * Math.cos(a),
        z = (p[4] + d) * Math.sin(a);
      row.push([0, 1, 2].map((i) => p[i] + A[i] * x + C[i] * z));
    }
    g.push(row);
  }
  const mid = (r) => f(((pts.length - 1) * r) / R).slice(0, 3);
  if (o.cap !== false) {
    const c = mid(R),
      T = unit(sub(c, mid(R - 1))),
      q = pts[pts.length - 1][3];
    g.push(g[R].map((p) => add([0, 1, 2].map((i) => mix(c[i], p[i], 0.72)), T, q * 0.45)), g[R].map(() => add(c, T, q * 0.72)));
  }
  if (o.heel) {
    const c = mid(0),
      T = unit(sub(c, mid(1))),
      q = pts[0][3];
    g.unshift(g[0].map(() => add(c, T, q * 0.7)), g[0].map((p) => add([0, 1, 2].map((i) => mix(c[i], p[i], 0.75)), T, q * 0.5)));
  }
  if (o.lip) {
    const c = mid(R),
      T = unit(sub(c, mid(R - 1)));
    g.push(g[R].map((p) => add([0, 1, 2].map((i) => mix(c[i], p[i], 0.9)), T, 0.12)), g[R].map((p) => add([0, 1, 2].map((i) => mix(c[i], p[i], 0.7)), T, -0.6)));
  }
  skin(L, g, { wrap: true, ...o });
}
// one fold of cloth across 0..1: a round ridge between sharp valleys, and where along it to put vertices
const RIDGE = (p) => Math.pow(Math.sin(Math.PI * clamp(p, 0, 1)), 0.75),
  STEPS = [0, 0.07, 0.2, 0.4, 0.6, 0.8, 0.93];

// ---- the figure
const up = (p) => [p[0], p[1], p[2] + FOOT];
// robe outline by height: forward, back, left, right extents and the sideways shift of her weight on to the left leg
const ROBE = curve([
  [0, 4.7, 5.3, 5.0, 5.2, 0.0],
  [1.5, 4.45, 5.0, 4.75, 4.95, 0.0],
  [5, 4.1, 4.5, 4.4, 4.6, 0.05],
  [9, 3.85, 3.95, 4.2, 4.3, 0.12],
  [13, 3.75, 3.8, 4.35, 4.2, 0.25],
  [16.5, 3.5, 3.65, 4.45, 4.1, 0.3],
  [19.5, 3.15, 3.25, 4.05, 3.8, 0.15],
  [22.5, 3.25, 3.05, 3.95, 3.8, 0.0],
  [24.6, 2.95, 2.95, 3.95, 3.85, 0.0],
  [25.8, 2.4, 2.7, 3.6, 3.6, 0.0],
  [26.7, 1.85, 2.25, 2.8, 2.9, 0.0],
  [27.4, 1.5, 1.7, 1.9, 2.0, 0.05],
  [28.0, 1.3, 1.35, 1.35, 1.4, 0.1],
]);
const kneeAt = (a, y) => bump(turn(a + 24 * DEG), 0.36) * bump(y - 11.8, 3.4);
function robe(a, y) {
  const [fr, bk, lf, rt, cv] = ROBE(y),
    c = Math.cos(a),
    s = Math.sin(a),
    x = Math.abs(c) / (c > 0 ? fr : bk),
    z = Math.abs(s) / (s > 0 ? lf : rt);
  let r = 1 / Math.pow(Math.pow(x, 2.3) + Math.pow(z, 2.3), 1 / 2.3);
  r += 0.95 * kneeAt(a, y); // the bent right knee presses forward through the cloth
  r += 0.45 * (bump(turn(a - 27 * DEG), 0.24) + bump(turn(a + 27 * DEG), 0.24)) * bump(y - 23.1, 1.15);
  r -= 0.4 * bump(turn(a - 8 * DEG), 0.2) * bump(y - 8, 4);
  r += 0.3 * bump(turn(a - 200 * DEG), 0.6) * bump(y - 16, 2.4);
  return [r, cv];
}
const onRobe = (a, y, out) => {
  const [r, cv] = robe(a, y);
  return [Math.cos(a) * (r + out), cv + Math.sin(a) * (r + out), y];
};
// the cloak: lower and upper edge heights by angle, from the left arm round the front, her right side and the back
const CLOAK = curve([
  [-282, 9.5, 27.35],
  [-235, 6.6, 27.1],
  [-185, 5.4, 24.6],
  [-135, 5.8, 20.6],
  [-90, 6.8, 17.9],
  [-50, 8.0, 17.6],
  [-5, 10.8, 19.9],
  [35, 15.0, 23.7],
  [62, 18.4, 26.3],
  [82, 20.5, 27.3],
]);
const hemAt = (a) => 2.3 * bump(turn(a - 205 * DEG), 0.36) + 0.55 * bump(turn(a - 27 * DEG), 0.2);

function figure(L) {
  L.mat('copper', MID);
  stola(L);
  cloak(L);
  leftArm(L);
  rightArm(L);
  feet(L);
  head(L);
}
function stola(L) {
  const N = 24,
    ang = [],
    amp = [],
    fold = [];
  // folds of uneven width; every valley has its own column of vertices
  let tot = 0;
  const wd = Array.from({ length: N }, (_, i) => 0.65 + 0.8 * rnd(i + 3)),
    sum = wd.reduce((a, b) => a + b);
  for (let i = 0; i < N; i++) {
    for (const p of STEPS) {
      ang.push(((tot + wd[i] * p) / sum) * TAU - Math.PI);
      amp.push(i);
      fold.push(p);
    }
    tot += wd[i];
  }
  const ys = [];
  for (let i = 0; i <= 22; i++) ys.push((i / 22) * 19.5);
  for (let i = 1; i <= 21; i++) ys.push(19.5 + (i / 21) * 8.4);
  const depth = curve([[0, 0.72], [4, 0.6], [9, 0.5], [15, 0.4], [20, 0.32], [23, 0.24], [25.5, 0.16], [27, 0.09], [28, 0.03]]);
  const g = ys.map((y0) =>
    ang.map((a0, k) => {
      const h = hemAt(a0),
        y = h + (y0 * (27.9 - h)) / 27.9,
        // the pleats sway: gathered toward the weight-bearing hip, spreading at the feet
        a = a0 + 0.07 * Math.sin(y * 0.33 + a0 * 2) + 0.03 * Math.sin(y * 0.8 + amp[k] * 1.7),
        q = 0.55 + 0.6 * rnd(amp[k] * 3.1 + 5) + 0.25 * Math.sin(y * 0.45 + amp[k] * 2.3),
        d = depth(y)[0] * (1 - 0.55 * kneeAt(a, y)),
        front = bump(turn(a), 0.75) * ease(20.5, 22.5, y) * (1 - ease(26.8, 27.8, y)),
        v = Math.sin(a) * 4;
      let out = -d * (1 - q * RIDGE(fold[k]));
      out += 0.14 * bump(y - 27.45, 0.22) + front * 0.2 * Math.sin((y - 0.16 * v * v) * 4.2); // cloth slung between the shoulders
      return onRobe(a, y, out);
    }),
  );
  g.push(g[g.length - 1].map((p) => [p[0] * 0.7, p[1] * 0.7, p[2] - 0.25])); // tuck the collar in against the neck
  const edge = g.map((row) =>
    row.map((p) => {
      let a = Math.atan2(p[1], p[0]) / DEG;
      if (a > 80) a -= 360;
      const [lo, hi] = CLOAK(a);
      return [p[2] - lo, p[2] - hi];
    }),
  );
  skin(L, g.map((r) => r.map(up)), {
    wrap: true,
    both: false,
    hide: (r, k) => edge[r][k][0] > 1.2 && edge[r][k][1] < -1.2,
    shade: (r, k) => {
      const [lo, hi] = edge[r][k];
      return (lo < 0 ? 1 - 0.5 * Math.exp(lo / 1.1) : hi > 0 ? 1 - 0.3 * Math.exp(-hi / 0.6) : 0.5) * (0.8 + 0.2 * ease(0, 2.5, g[r][k][2]));
    },
  });
}
function cloak(L) {
  const N = 10,
    C = 68,
    g = [],
    ts = [];
  for (let i = 0; i < N; i++) for (const p of STEPS) ts.push([i, p]);
  ts.push([N - 1, 1]);
  const wd = Array.from({ length: N }, (_, i) => (i === N - 1 ? 1.25 : 0.7 + 0.7 * rnd(i + 41))),
    sum = wd.reduce((a, b) => a + b),
    st = wd.map((_, i) => wd.slice(0, i).reduce((a, b) => a + b, 0) / sum);
  const put = (i, p, out) => {
    const row = [];
    for (let k = 0; k <= C; k++) {
      const s = k / C,
        deg = -282 + 364 * s,
        [lo, hi] = CLOAK(deg),
        // the hem hangs in zigzags at the back
        t = st[i] + (wd[i] / sum) * p + 0.012 * Math.sin(s * 19 + i * 2.1),
        y = mix(lo + 0.35 * Math.sin(s * 41) * (1 - t) * (1 - t), hi, clamp(t)),
        a = deg * DEG,
        q = 0.6 + 0.45 * Math.sin(s * 11 + i * 2.6 + rnd(i) * 6) * (0.5 + rnd(i + 9)) + (i === N - 1 ? 0.35 : 0) - 0.22 * ease(-100, -150, deg);
      row.push(onRobe(a, y, out ?? 0.12 + 0.62 * (1 - 0.5 * kneeAt(a, y)) * q * RIDGE(p) * (y > 25.5 ? 0.6 : 1)));
    }
    g.push(row);
  };
  put(0, 0, -0.5);
  put(0, 0, 0.3);
  for (const [i, p] of ts.slice(1, -1)) put(i, p);
  put(N - 1, 0.985, 0.35);
  put(N - 1, 1, -0.45);
  skin(L, g.map((r) => r.map(up)), { gain: 1.1, both: false, shade: () => 1 });
}
// the tablet's own axes: across, along, out of the inscribed face
const TAB = (() => {
  const b = 40 * DEG,
    e = 13 * DEG,
    r = 13 * DEG,
    N = [Math.cos(b) * Math.cos(e), Math.sin(b) * Math.cos(e), Math.sin(e)],
    L0 = unit(add([0, 0, 1], N, -N[2])),
    W0 = cross(L0, N),
    A = add(L0.map((v) => v * Math.cos(r)), W0, Math.sin(r)),
    W = add(W0.map((v) => v * Math.cos(r)), L0, -Math.sin(r)),
    O = [2.35, 4.75, 20.9];
  return (w, l, n) => add(add(add(O, W, w), A, l), N, n);
})();
function leftArm(L) {
  const hand = TAB(-2.25, -2.35, -0.55),
    elbow = [-0.75, 4.75, 19.0],
    wrist = [0, 1, 2].map((i) => mix(elbow[i], hand[i], 0.72));
  // cloak over the upper arm and forearm
  const n = 42,
    F = 6;
  tube(
    L,
    [
      [0.0, 2.3, 26.6, 0.9],
      [-0.15, 3.35, 25.6, 1.45],
      [-0.45, 4.2, 23.6, 1.75],
      [-0.75, 4.6, 21.2, 1.8],
      [...elbow, 1.75],
      [mix(elbow[0], wrist[0], 0.45), mix(elbow[1], wrist[1], 0.45) + 0.1, 17.9, 1.6],
      [...wrist, 1.15],
    ].map(up4),
    n,
    {
      rows: 28,
      cap: false,
      lip: true,
      heel: true,
      gain: 0.7,
      disp: (a, t, k) => 0.42 * (0.6 + 0.5 * Math.sin(t * 9 + Math.floor((k * F) / n) * 2.2)) * (RIDGE(((k * F) / n) % 1) - 0.8) - 0.1 * Math.cos(t * 40 + a * 2) * ease(0.35, 0.6, t),
    },
  );
  // and hanging from it in a long cascade
  const g = [],
    M = 9,
    hem = Array.from({ length: M }, (_, i) => 5.2 + 2.6 * rnd(i + 71));
  for (let r = 0; r <= 16; r++) {
    const row = [];
    for (let i = 0; i < M; i++)
      for (const p of STEPS) {
        const a = ((i + p) / M) * TAU,
          t = r / 16,
          lo = mix(hem[i], hem[(i + 1) % M], p) - 0.8 * RIDGE(p),
          y = mix(lo, 18.4, t),
          w = mix(0.72, 1, t) * (1 + 0.1 * Math.sin(t * 5 + i)),
          q = -0.62 * (1 - RIDGE(p)) * (0.7 + 0.5 * rnd(i + 20));
        row.push([0.75 + Math.cos(a) * (2.5 * w + q), 4.45 + 0.25 * t + Math.sin(a) * (1.5 * w + q), y]);
      }
    g.push(row);
  }
  g.unshift(g[0].map((p) => [mix(p[0], 0.75, 0.25), mix(p[1], 4.45, 0.4), p[2] + 0.5]));
  skin(L, g.map((r) => r.map(up)), { wrap: true, both: false, shade: (r) => 0.75 + 0.25 * ease(0, 3, r) - 0.25 * ease(13, 16, r) });
  // tablet: a slab with a raised border and the date in Roman numerals
  const face = (w0, w1, l0, l1, n0, n1) => {
    const c = (w, l, d) => up(TAB(w, l, d));
    L.quad(c(w0, l0, n1), c(w1, l0, n1), c(w1, l1, n1), c(w0, l1, n1));
    L.quad(c(w1, l0, n0), c(w0, l0, n0), c(w0, l1, n0), c(w1, l1, n0));
    L.quad(c(w1, l0, n1), c(w1, l0, n0), c(w1, l1, n0), c(w1, l1, n1));
    L.quad(c(w0, l0, n0), c(w0, l0, n1), c(w0, l1, n1), c(w0, l1, n0));
    L.quad(c(w0, l1, n1), c(w1, l1, n1), c(w1, l1, n0), c(w0, l1, n0));
    L.quad(c(w0, l0, n0), c(w1, l0, n0), c(w1, l0, n1), c(w0, l0, n1));
  };
  L.B.rgb = tone(1.0);
  face(-2.07, 2.07, -3.6, 3.6, -0.3, 0.22);
  L.B.rgb = tone(1.12);
  for (const s of [-1, 1]) {
    face(s * 1.92 - 0.15, s * 1.92 + 0.15, -3.6, 3.6, 0.2, 0.36);
    face(-1.8, 1.8, s * 3.45 - 0.15, s * 3.45 + 0.15, 0.2, 0.36);
  }
  L.B.rgb = tone(0.42);
  [['JULY', 2.25], ['IV', 1.2], ['MDCC', 0.15], ['LXXVI', -0.9]].forEach(([s, y]) => {
    const k = 0.125,
      wd = (s.length * 5.4 - 1.4) * k;
    [...s].forEach((ch, i) => {
      for (const st of FONT[ch].split('|'))
        for (let j = 0; j + 3 < st.length; j += 2) {
          const q = (m) => up(TAB(-wd / 2 + (i * 5.4 + +st[m]) * k, y + +st[m + 1] * k, 0.25));
          L.beam(q(j), q(j + 2), 0.08);
        }
    });
  });
  // the hand comes round the near edge, fingers on the face
  tube(L, [[...wrist, 0.8], [...add(hand, sub(hand, wrist), -0.25), 0.72], [...hand, 0.85, 0.6], [...TAB(-2.2, -2.0, -0.6), 0.6, 0.5]].map(up4), 14, { rows: 8 });
  for (let i = 0; i < 4; i++) {
    const l = -3.0 + i * 0.52,
      e = -0.95 + (i === 3 ? -0.25 : i === 0 ? -0.35 : 0);
    tube(L, [[...TAB(-2.1, l, -0.62), 0.27], [...TAB(-2.42, l + 0.03, -0.2), 0.27], [...TAB(-2.2, l + 0.06, 0.42), 0.25], [...TAB(-1.6, l + 0.1, 0.56), 0.23], [...TAB(e, l + 0.12, 0.46), 0.2]].map(up4), 8, { rows: 9 });
  }
}
const up4 = (p) => [p[0], p[1], p[2] + FOOT, ...p.slice(3)];
function rightArm(L) {
  // loose sleeve, slid down to the shoulder
  const n = 49,
    F = 7;
  tube(L, [[-0.1, -1.9, 22.2, 1.5], [0, -2.75, 24.3, 2.0], [0.1, -3.55, 26.2, 2.1], [0.25, -4.2, 28.2, 1.85], [0.4, -4.65, 29.9, 1.62], [0.5, -4.9, 31.0, 1.6]].map(up4), n, {
    rows: 26,
    cap: false,
    lip: true,
    gain: 0.7,
    disp: (a, t, k) => {
      const i = Math.floor((k * F) / n);
      return 0.5 * (0.65 + 0.5 * Math.sin(t * 7 + i * 1.9)) * (RIDGE(((k * F) / n) % 1) - 0.75) + 0.13 * Math.sin(t * 24 + 2 * Math.sin(a)) * ease(0.2, 0.5, t);
    },
  });
  tube(L, [[0.3, -4.4, 29.0, 1.08], [0.45, -4.85, 30.9, 1.06], [0.42, -5.12, 32.5, 0.94], [0.5, -5.3, 33.7, 1.0], [0.62, -5.52, 35.2, 0.88], [0.78, -5.75, 36.9, 0.6, 0.68], [0.88, -5.9, 38.0, 0.52, 0.86], [0.95, -5.98, 39.2, 0.48, 1.0], [1.0, -5.98, 39.9, 0.34, 0.8]].map(up4), 22, { rows: 30 });
  const T = [1.62, -5.98];
  // fingers and thumb round the handle
  for (let i = 0; i < 4; i++) {
    const y = 38.05 + i * 0.47,
      q = 0.72,
      p = [205, 250, 295, 345, 395, 425 + 12 * (i % 3)].map((d, j) => [T[0] + Math.cos(d * DEG) * (q + (j === 1 || j === 3 ? 0.07 : 0)), T[1] + Math.sin(d * DEG) * q, y + 0.07 * j - (j > 3 ? 0.05 * i : 0), 0.29 - j * 0.02]);
    tube(L, p.map(up4), 8, { rows: 12, ref: [0, 0, 1] });
  }
  tube(L, [[0.9, -5.4, 39.0, 0.36], [1.25, -5.15, 39.8, 0.3], [1.75, -5.25, 40.3, 0.26], [2.1, -5.55, 40.45, 0.22]].map(up4), 8, { rows: 8, ref: [0, 0, 1] });
  // torch: handle, corbelled cup and gallery
  const y = (h) => h + FOOT;
  L.B.rgb = tone(0.95);
  L.lathe(...T, [[y(36.2), 0.02], [y(36.35), 0.22], [y(36.6), 0.3], [y(36.85), 0.2], [y(37.05), 0.36], [y(37.3), 0.38], [y(38.2), 0.42], [y(40.1), 0.5], [y(40.3), 0.68], [y(40.5), 0.58], [y(40.8), 0.72], [y(41.15), 1.1], [y(41.35), 1.45], [y(41.45), 1.75], [y(41.6), 1.82], [y(41.62), 1.7]], 20);
  L.B.rgb = tone(0.8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      q = (r, h) => [T[0] + Math.cos(a) * r, T[1] + Math.sin(a) * r, y(h)];
    L.beam(q(0.72, 40.7), q(1.5, 41.4), 0.07);
  }
  L.flat(L.ring(...T, 1.72, 20), y(41.62), 'same');
  L.B.rgb = tone(1.08);
  L.lathe(...T, [[y(42.45), 1.7], [y(42.45), 1.84], [y(42.62), 1.84], [y(42.62), 1.7], [y(42.45), 1.7]], 24, { smooth: false });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU,
      q = [T[0] + Math.cos(a) * 1.77, T[1] + Math.sin(a) * 1.77];
    L.beam([...q, y(41.6)], [...q, y(42.48)], i % 3 ? 0.045 : 0.09);
  }
  // gilded flame: twisting tongues, lit all round at night
  L.mat('metal', [232, 172, 62], { flood: 1, tint: 'gold' });
  const g = [],
    shape = curve([[0, 0.62], [0.08, 0.8], [0.25, 1.22], [0.42, 1.3], [0.6, 1.08], [0.78, 0.7], [0.92, 0.3], [1, 0.02]]);
  for (let r = 0; r <= 17; r++) {
    const t = r / 17,
      row = [];
    for (let k = 0; k < 42; k++) {
      const a = (k / 42) * TAU,
        f = ((a / TAU) * 7) % 1,
        q = shape(t)[0] * (1 - 0.3 * ease(0, 0.3, t) * (1 - RIDGE(f)));
      row.push([T[0] + Math.cos(a + t * 1.5) * q - 0.28 * t * t, T[1] + Math.sin(a + t * 1.5) * q + 0.16 * Math.sin(t * 5), y(41.75 + 4.3 * t)]);
    }
    g.push(row);
  }
  skin(L, g, { wrap: true, both: false, rgb: [236, 176, 66], shade: () => 1 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3,
      h = 42.2 + 1.3 * rnd(i + 5),
      q = (b, m, z) => [T[0] + Math.cos(a + b) * m, T[1] + Math.sin(a + b) * m, y(h + z)];
    tube(L, [[...q(0, 0.72, -0.3), 0.4], [...q(0.4, 1.02, 0.5), 0.34], [...q(0.85, 0.98, 1.3), 0.19], [...q(1.2, 1.06, 2.0), 0.02]], 6, { rows: 6, cap: false, rgb: [236, 170, 58] });
  }
  L.mat('glow', [255, 176, 66]);
  L.lathe(...T, [[y(41.64), 0.95], [y(41.8), 1.0], [y(41.86), 0.6]], 16);
  L.mat('copper', MID);
  L.bead(...T, y(44));
}
function feet(L) {
  // left foot forward under the hem; right foot trailing, heel lifted out behind
  const foot = (heel, ball, toe, w) => {
    const d = unit([toe[0] - heel[0], toe[1] - heel[1], 0]),
      s = [-d[1], d[0], 0];
    tube(L, [[...heel, 0.75, 0.75], [...heel.map((v, i) => mix(v, ball[i], 0.4) + (i === 2 ? 0.55 : 0)), 1.0, 0.85], [...ball, 0.55, w], [...toe, 0.36, w * 0.92]].map(up4), 14, { rows: 12, ref: [0, 0, 1], heel: true });
    for (let i = 0; i < 5; i++) {
      const o = (i - 2) * w * 0.4,
        p = add(toe, s, o),
        l = 0.85 - Math.abs(i - 1.5) * 0.1;
      tube(L, [[...add(p, d, -0.2), 0.27], [...add(p, d, l * 0.6), 0.26], [...add(add(p, d, l), [0, 0, -0.08]), 0.2]].map(up4), 7, { rows: 4, ref: [0, 0, 1] });
    }
    // sandal sole, bending at the ball
    L.B.rgb = tone(0.8);
    const e = [add(heel, d, -0.75), ball, add(toe, d, 1.0)].map((p, i) => [p[0], p[1], Math.max(0.02, p[2] - (i ? 0.62 : 0.85))]);
    for (let i = 0; i < 2; i++) {
      const c = (p, k, h) => up(add(add(p, s, k * w * 1.05), [0, 0, 1], h)),
        [a, b] = [e[i], e[i + 1]],
        t = 0.3;
      L.quad(c(a, -1, t), c(b, -1, t), c(b, 1, t), c(a, 1, t));
      L.quad(c(a, 1, 0), c(b, 1, 0), c(b, -1, 0), c(a, -1, 0));
      L.quad(c(a, -1, 0), c(b, -1, 0), c(b, -1, t), c(a, -1, t));
      L.quad(c(b, 1, 0), c(a, 1, 0), c(a, 1, t), c(b, 1, t));
      if (!i) L.quad(c(a, 1, 0), c(a, -1, 0), c(a, -1, t), c(a, 1, t));
      else L.quad(c(b, -1, 0), c(b, 1, 0), c(b, 1, t), c(b, -1, t));
    }
  };
  foot([0.5, 1.7, 1.0], [3.6, 2.1, 0.72], [4.55, 2.2, 0.62], 0.95);
  foot([-5.0, -2.1, 2.7], [-2.6, -2.7, 0.9], [-1.7, -2.9, 0.65], 0.95);
  tube(L, [[-4.5, -2.1, 2.7, 0.85], [-4.0, -2.0, 4.0, 0.72], [-3.2, -1.9, 5.6, 0.9]].map(up4), 12, { rows: 5, cap: false });
  // broken shackle and chain
  L.B.rgb = tone(0.8);
  for (let i = 0; i < 7; i++) {
    const a = [4.9 - i * 0.1, -0.2 - i * 0.62, 0.22 + (i % 2) * 0.12];
    L.beam(up(a), up(add(a, [0.12, -0.5, 0.02])), 0.13);
  }
}
// ---- head. Its own axes: f forward, l to her left, h up, from a point between the ears
const HEAD = [0.35, 0.08, 31.05];
const smin = (a, b, k) => {
    const h = clamp(0.5 + (0.5 * (b - a)) / k);
    return b + (a - b) * h - k * h * (1 - h);
  },
  smax = (a, b, k) => -smin(-a, -b, k),
  ell = (f, l, h, c, r) => {
    const x = (f - c[0]) / r[0],
      y = (l - c[1]) / r[1],
      z = (h - c[2]) / r[2],
      k = Math.sqrt(x * x + y * y + z * z);
    return (k - 1) * Math.min(r[0], r[1], r[2]);
  },
  cap = (f, l, h, a, b, r0, r1) => {
    const d = sub(b, a),
      p = [f - a[0], l - a[1], h - a[2]],
      t = clamp(dot(p, d) / dot(d, d));
    return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - mix(r0, r1, t);
  };
function faceField(f, l0, h) {
  const l = Math.abs(l0);
  let d = ell(f, l, h, [-0.3, 0, 0.8], [2.0, 1.62, 1.95]);
  d = smin(d, ell(f, l, h, [0.3, 0, -0.5], [1.36, 1.36, 1.7]), 0.5);
  d = smin(d, ell(f, l, h, [0.62, 0, -1.42], [0.9, 1.08, 0.78]), 0.45); // jaw
  d = smin(d, ell(f, l, h, [1.18, 0, -1.93], [0.46, 0.56, 0.42]), 0.35); // chin
  d = smin(d, ell(f, l, h, [0.92, 0.72, -0.5], [0.6, 0.52, 0.6]), 0.4); // cheek
  if (f > 0.6 && h > -2 && h < 1.2) {
    d = smax(d, -ell(f, l, h, [1.98, 0.62, 0.12], [0.62, 0.5, 0.35]), 0.2); // eye socket
    d = smin(d, cap(f, l, h, [1.56, 0.16, 0.5], [1.44, 0.68, 0.6], 0.1, 0.1), 0.24); // brow
    d = smin(d, cap(f, l, h, [1.44, 0.68, 0.6], [1.08, 1.16, 0.36], 0.1, 0.05), 0.24);
    d = smin(d, ell(f, l, h, [1.12, 0.62, 0.13], [0.4, 0.47, 0.33]), 0.04); // eye
    d = smin(d, cap(f, l, h, [1.36, 0.25, 0.1], [1.5, 0.56, 0.4], 0.055, 0.075), 0.04); // upper lid
    d = smin(d, cap(f, l, h, [1.5, 0.56, 0.4], [1.16, 1.05, 0.14], 0.075, 0.05), 0.04);
    d = smin(d, cap(f, l, h, [1.37, 0.32, -0.02], [1.38, 0.62, -0.1], 0.04, 0.05), 0.07); // lower lid
    d = smin(d, cap(f, l, h, [1.38, 0.62, -0.1], [1.18, 0.98, 0.04], 0.05, 0.04), 0.07);
    d = smin(d, cap(f, l, h, [1.6, 0, 0.64], [2.08, 0, -0.72], 0.17, 0.19), 0.13); // straight nose
    d = smin(d, ell(f, l, h, [1.8, 0.2, -0.8], [0.24, 0.16, 0.14]), 0.1);
    d = smin(d, ell(f, l, h, [1.36, 0, -1.25], [0.34, 0.62, 0.42]), 0.3); // muzzle
    d = smin(d, cap(f, l, h, [1.77, 0.09, -1.18], [1.5, 0.46, -1.33], 0.085, 0.035), 0.06); // lips
    d = smin(d, cap(f, l, h, [1.73, 0, -1.45], [1.52, 0.36, -1.38], 0.115, 0.05), 0.07);
    d = smax(d, -cap(f, l, h, [1.9, 0, -1.3], [1.58, 0.48, -1.355], 0.05, 0.025), 0.035);
  }
  return d;
}
// paint in the shadows a sculptor counts on: under the lids, nostrils, the line of the mouth
function faceShade([f, l0, h]) {
  const l = Math.abs(l0);
  if (f < 0.7) return 1;
  const el = (a, b, x, y) => ((l - a) / x) ** 2 + ((h - b) / y) ** 2;
  let k = 1;
  if (el(0.62, 0.12, 0.36, 0.17) < 1) k = el(0.6, 0.15, 0.14, 0.15) < 1 ? 0.9 : 1.08;
  k *= 1 - 0.16 * Math.exp(-el(0.36, 0.42, 0.22, 0.1)); // hollow below the brow
  k *= 1 - 0.5 * Math.exp(-el(0.16, -0.97, 0.13, 0.07));
  k *= 1 - 0.45 * Math.exp(-(((h + 1.3 + 0.12 * l) / 0.05) ** 2)) * (l < 0.5 ? 1 : 0);
  return k * (1 - 0.22 * Math.exp(-el(0, -1.66, 0.4, 0.09)));
}
function hairField(f, l0, h) {
  const l = Math.abs(l0);
  let d = ell(f, l, h, [-0.38, 0, 0.78], [2.2, 1.82, 2.12]);
  d = smin(d, ell(f, l, h, [-0.1, 1.25, -0.05], [1.15, 0.72, 1.15]), 0.4);
  d = smin(d, ell(f, l, h, [-1.7, 0, -0.75], [1.15, 1.25, 1.05]), 0.5);
  return smin(d, ell(f, l, h, [-2.35, 0, -0.55], [0.75, 0.85, 0.8]), 0.25); // knot at the back
}
const cast = (F, o, d, far) => {
  let r = far;
  for (let i = 0; i < 18; i++) {
    const e = F(o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r);
    r -= e * 0.9;
    if (Math.abs(e) < 0.004) break;
  }
  return Math.max(0.3, r);
};
const inHead = (p) => [p[0] + HEAD[0], p[1] + HEAD[1], p[2] + HEAD[2] + FOOT];
function head(L) {
  // neck, with the robe's collar round it
  tube(L, [[-0.35, 0.05, 25.8, 1.5], [-0.2, 0.06, 27.2, 1.26], [0.0, 0.08, 28.5, 1.2], [0.1, 0.08, 30, 1.25]].map(up4), 24, {
    rows: 10,
    cap: false,
    shade: (r) => mix(1, 0.72, ease(3, 10, r)),
  });
  // face
  const O = [0.1, 0, -0.35],
    g = [],
    KF = 64,
    lat = [];
  // rows crowd together at the mouth and the eyes
  for (const [a, b, n] of [[-80, -42, 9], [-42, -20, 15], [-20, 3, 9], [3, 31, 18], [31, 54, 7]]) for (let i = 0; i < n; i++) lat.push(mix(a, b, i / n));
  lat.push(54);
  for (const deg of lat) {
    const m = deg * DEG,
      row = [];
    for (let k = 0; k <= KF; k++) {
      const q = (k / KF) * 2 - 1,
        a = (q * 50 + q * q * q * 58) * DEG,
        d = [Math.cos(m) * Math.cos(a), Math.cos(m) * Math.sin(a), Math.sin(m)],
        t = cast(faceField, O, d, 3.2);
      row.push(add(O, d, t));
    }
    g.push(row);
  }
  skin(L, g.map((r) => r.map(inHead)), { gain: 0.6, shade: (r, k) => mix(0.7, 1, ease(0, 10, r)) * faceShade(g[r][k]) });
  // hair: parted in the middle, swept back in waves that follow the oval of the face
  const line = curve([[-90, 150], [-65, 128], [-35, 98], [-5, 77], [25, 65], [55, 50], [75, 42], [90, 41]]),
    H = [],
    P = [0.2, 0, -0.15],
    FO = 9,
    KH = 60;
  for (let i = 0; i <= FO * 5; i++) {
    const row = [];
    for (let k = 0; k < KH; k++) {
      const az = 90 - (k / KH) * 360, // from the parting round by her right side
        s = Math.asin(Math.sin(az * DEG)) / DEG,
        t = i / (FO * 5),
        a0 = line(s)[0],
        wave = 0.018 * Math.sin(s * 0.17 + t * 9) * ease(0, 0.1, t),
        a = mix(a0, 179.5, clamp(t + wave * (1 - t))) * DEG,
        d = [Math.cos(a), Math.sin(a) * Math.cos(az * DEG), Math.sin(a) * Math.sin(az * DEG)],
        q = cast(hairField, P, d, 3.8),
        back = ease(0.42, 0.7, t),
        f = (t * FO) % 1,
        part = 0.22 * bump(Math.abs(s) > 89.9 && s > 0 ? 0 : 90 - s, 5) * (1 - ease(0.3, 0.6, t));
      row.push(add(P, d, i === 0 ? Math.min(q, cast(faceField, P, d, 3.4)) - 0.2 : q + 0.24 * (RIDGE(f) - 0.7) * (1 - 0.8 * back) + 0.07 * (1 - back) * Math.sin((k / KH) * TAU * 14 + i * 0.9) * ease(0, 4, i) + 0.1 * back * Math.sin((k / KH) * TAU * 12 + 5 * t) * (1 - ease(0.9, 1, t)) - part));
    }
    H.push(row);
  }
  skin(L, H.map((r) => r.map(inHead)), { wrap: true, gain: 0.9, shade: (r) => 0.93 });
  // curls falling on the neck
  for (const s of [-1, 1])
    tube(L, [[-1.6, s * 0.95, -1.1, 0.42], [-1.75, s * 1.15, -2.1, 0.4], [-1.55, s * 1.3, -3.1, 0.36], [-1.3, s * 1.35, -4.0, 0.2]].map((p) => [...inHead(p), p[3]]), 8, {
      rows: 16,
      disp: (a, t) => 0.09 * Math.sin(t * 32 + a),
    });
  crown(L);
}
function crown(L) {
  const T = 31 * DEG,
    d = [Math.cos(T), 0, Math.sin(T)],
    ax = [-Math.sin(T), 0, Math.cos(T)],
    C = [-0.06, 0, 1.1],
    at = (a, r, z) => inHead(add(add(add(C, d, Math.cos(a) * r), [0, 1, 0], Math.sin(a) * r), ax, z)),
    lim = 104 * DEG,
    tall = (a) => 1 - 0.42 * Math.pow(Math.abs(a) / lim, 2.2),
    // section through the diadem, bottom up: rolled hem, window band, cornice, then in over the hair
    sec = [[1.7, -0.32], [2.08, -0.36], [2.16, -0.2], [2.1, -0.06], [2.12, 0.04], [2.3, 0.92], [2.46, 0.98], [2.5, 1.16], [2.38, 1.24], [2.1, 1.16], [1.5, 0.75]],
    n = 44;
  sec.slice(0, -1).forEach((s, i) => {
    const e = sec[i + 1];
    L.B.rgb = tone(i === 4 ? 0.45 : i === 6 || i === 1 ? 1.15 : 1);
    for (let k = 0; k < n; k++) {
      const a = mix(-lim, lim, k / n),
        b = mix(-lim, lim, (k + 1) / n);
      L.quad(at(a, s[0], s[1] * tall(a)), at(b, s[0], s[1] * tall(b)), at(b, e[0], e[1] * tall(b)), at(a, e[0], e[1] * tall(a)));
    }
  });
  // 25 windows between small piers
  const pitch = 7.5 * DEG;
  L.B.rgb = tone(1.15);
  for (let i = 0; i <= 25; i++) {
    const a = (i - 12.5) * pitch,
      h = 0.036;
    L.quad(at(a - h, 2.19, 0.02 * tall(a)), at(a + h, 2.19, 0.02 * tall(a)), at(a + h, 2.37, 0.94 * tall(a)), at(a - h, 2.37, 0.94 * tall(a)));
    for (const s of [-1, 1]) {
      const c = [at(a + s * h, 2.1, 0.02 * tall(a)), at(a + s * h, 2.19, 0.02 * tall(a)), at(a + s * h, 2.37, 0.94 * tall(a)), at(a + s * h, 2.28, 0.94 * tall(a))];
      s > 0 ? L.quad(c[1], c[0], c[3], c[2]) : L.quad(...c);
    }
  }
  // seven rays
  L.B.rgb = tone(1.08);
  for (let i = -3; i <= 3; i++) {
    const a = i * 24.5 * DEG,
      o = add([0, 0, 0], at(a, 2.25, 1.02 * tall(a))),
      D = unit(add(add(d.map((v) => v * Math.cos(a)), [0, 1, 0], Math.sin(a)), ax, 0.42)),
      S = unit(cross(ax, D)),
      U = cross(D, S),
      tip = add(o, D, 3.0 - Math.abs(i) * 0.12),
      ring = [add(o, S, -0.23), add(o, U, -0.15), add(o, S, 0.23), add(o, U, 0.15)];
    for (let k = 0; k < 4; k++) L.tri(ring[k], ring[(k + 1) % 4], tip);
  }
  L.mat('glow', [62, 45, 21]);
  for (let i = 0; i < 25; i++) {
    const a = (i - 12) * pitch,
      h = 0.04,
      t = tall(a);
    L.quad(at(a - h, 2.16, 0.14 * t), at(a + h, 2.16, 0.14 * t), at(a + h, 2.3, 0.8 * t), at(a - h, 2.3, 0.8 * t));
  }
  L.mat('copper', MID);
}

// ---- fort and pedestal
const GRANITE = [190, 176, 158],
  PALEST = [208, 197, 180],
  sq = (h) => [[h, -h], [h, h], [-h, h], [-h, -h]];
// move every wall of a counter-clockwise outline out by d
const grow = (P, d) =>
  P.map((p, i) => {
    const a = P[(i + P.length - 1) % P.length],
      b = P[(i + 1) % P.length],
      n1 = [p[1] - a[1], a[0] - p[0]],
      n2 = [b[1] - p[1], p[0] - b[0]],
      l1 = Math.hypot(...n1),
      l2 = Math.hypot(...n2),
      m = [n1[0] / l1 + n2[0] / l2, n1[1] / l1 + n2[1] / l2],
      k = (2 * d) / (m[0] * m[0] + m[1] * m[1]);
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
// the same thing on all four sides: fn gets a function from (along, out) to [u, v], with "along" running left to right seen from outside
const sides = (fn) => {
  for (let i = 0; i < 4; i++) {
    const c = [1, 0, -1, 0][i],
      s = [0, 1, 0, -1][i];
    fn((a, o) => [c * o - s * a, s * o + c * a], i, Math.atan2(s, c) + Math.PI / 2);
  }
};
function fort(L) {
  const stone = (c, f) => L.mat('stone', c, { flood: f });
  stone([158, 146, 130], 0.25);
  L.foot(grow(STAR, 0.45));
  L.loft(grow(STAR, 0.45), 0, STAR, 8.7);
  stone([182, 170, 152], 0.25);
  const a = grow(STAR, 0.28);
  L.loft(STAR, 8.7, a, 8.75).prism(a, 8.75, 9.1, { roof: 'same' });
  stone([166, 154, 138], 0.25);
  L.prism(STAR, 9.1, 10.1, { roof: false });
  const inn = grow(STAR, -1.1);
  STAR.forEach((p, i) => {
    const j = (i + 1) % STAR.length;
    L.quad([...p, 10.1], [...STAR[j], 10.1], [...inn[j], 10.1], [...inn[i], 10.1]);
    L.quad([...inn[j], 9.2], [...inn[i], 9.2], [...inn[i], 10.1], [...inn[j], 10.1]);
  });
  // lawns in the points of the star, paving round the pedestal
  L.mat('concrete', [104, 124, 74]);
  L.flat(inn, 9.2, 'same');
  L.mat('concrete', [168, 160, 148]);
  L.flat(L.rect(0, 0, 52, 52).map(([u, v]) => [clamp(u, -33.4, 31.5), clamp(v, -33, 31)]), 9.25, 'same');
  // sally port at the back
  stone(PALEST, 0.3);
  L.box(-39.75, -1.5, 0.9, 5.6, 0, 6.2);
  L.gable(-39.75, -1.5, 5.8, 1.2, 6.2, 7.4, Math.PI / 2);
  L.mat('wood', [58, 44, 32]);
  L.box(-40.25, -1.5, 0.2, 2.9, 0, 4.4);
  // stepped base with double flights at front and back
  const step = (h, y0, y1, su, v0, v1, n) => {
    stone([178, 166, 149], 0.35);
    L.loft(sq(h + 0.35), y0, sq(h), y1 - 0.4);
    L.prism(sq(h + 0.18), y1 - 0.4, y1, { roof: 'same', bottom: true });
    // parapet, open where the stairs arrive
    sides((q, i) => {
      const gap = i % 2 ? 0 : v1;
      for (const s of gap ? [-1, 1] : [0]) {
        const m = gap ? (s * (h + gap)) / 2 : 0,
          l = gap ? h - gap : h * 2 - 0.9,
          p = q(m, h - 0.2);
        i % 2 ? L.box(...p, l, 0.4, y1, y1 + 1) : L.box(...p, 0.4, l, y1, y1 + 1);
      }
    });
    stone(PALEST, 0.35);
    for (const e of [-1, 1])
      for (const s of [-1, 1])
        for (let i = 0; i < n; i++) {
          const a0 = mix(v0, v1, i / n);
          L.box((e * (h + su)) / 2, (s * (a0 + 0)) / 2, su - h, a0, y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n);
        }
  };
  step(20, 9.25, 14, 22.3, 13.7, 4.4, 14);
  step(12.7, 14, 18, 14.7, 9, 3, 12);
}
function pedestal(L) {
  const warm = 0.32,
    stone = (c = GRANITE, f = warm) => L.mat('stone', c, { flood: f });
  stone();
  L.prism(sq(9.9), 18, 18.9, { roof: 'same' });
  // base storey: 62 feet square, a door on each side under a band of ten blank shields
  L.loft(sq(9.45), 18.9, sq(9.25), 24.1);
  stone(PALEST);
  L.prism(sq(9.42), 24.1, 24.45, { roof: 'same', bottom: true });
  stone([198, 186, 168]);
  L.prism(sq(9.2), 24.45, 26.2, { roof: false });
  stone(PALEST);
  L.prism(sq(9.55), 26.2, 26.5, { roof: 'same', bottom: true });
  L.prism(sq(9.85), 26.5, 26.95, { roof: 'same', bottom: true });
  L.loft(sq(9.5), 26.95, sq(8.5), 27.5);
  sides((q, i, dir) => {
    stone(PALEST);
    for (let k = 0; k < 10; k++) {
      const c = (k - 4.5) * 1.72,
        r = 0.62,
        rim = Array.from({ length: 14 }, (_, j) => [c + Math.cos((j / 14) * TAU) * r + 9.2, 25.33 + Math.sin((j / 14) * TAU) * r]);
      L.slab(q(-9.2, 9.34), q(9.2, 9.34), 0.16, rim, [], { back: false });
    }
    for (const s of [-1, 1]) L.box(...q(s * 1.55, 9.45), ...(i % 2 ? [0.6, 0.7] : [0.7, 0.6]), 18.9, 22.6);
    L.box(...q(0, 9.45), ...(i % 2 ? [4.3, 0.9] : [0.9, 4.3]), 22.6, 23.3, 0, true);
    L.mat('metal', [74, 60, 44]);
    L.quad([...q(-1.25, 9.48), 18.92], [...q(1.25, 9.48), 18.92], [...q(1.25, 9.48), 22.6], [...q(-1.25, 9.48), 22.6]);
  });
  // rough-faced shaft in courses, drawn in towards the top, with a loggia sunk in each face
  const half = (y) => mix(8.25, 7.35, (y - 27.5) / 14),
    W = 4.1,
    core = 5.3,
    lo = 30.3,
    hi = 38.6,
    courses = (y0, y1, n, shape) => {
      const h = (y1 - y0) / n;
      for (let i = 0; i < n; i++) {
        const a = y0 + i * h,
          b = a + h,
          j = 0.09;
        stone(i % 2 ? GRANITE : [182, 168, 151]);
        shape(a, half(a), a + j, half(a) + 0.13);
        shape(a + j, half(a) + 0.13, b - j, half(b) + 0.13);
        shape(b - j, half(b) + 0.13, b, half(b));
      }
    };
  const ringWall = (y0, h0, y1, h1) => L.loft(sq(h0), y0, sq(h1), y1);
  const piers = (y0, h0, y1, h1) => {
    for (const [s, t] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const P = (h) => [[s * W, t * W], [s * h, t * W], [s * h, t * h], [s * W, t * h]];
      L.loft(P(h0), y0, P(h1), y1);
    }
  };
  courses(27.5, lo, 2, ringWall);
  stone(PALEST);
  L.flat(sq(half(lo)), lo, 'same');
  courses(lo, hi, 7, piers);
  stone([120, 110, 98], 0.5);
  L.prism(sq(core), lo, hi, { roof: false });
  stone(PALEST);
  L.prism(sq(half(hi) + 0.2), hi - 0.02, hi + 0.5, { roof: 'same', bottom: true });
  sides((q, i, dir) => {
    const o = half(34) - 0.55,
      box = (a, out, la, lo2, y0, y1, b) => L.box(...q(a, out), ...(i % 2 ? [la, lo2] : [lo2, la]), y0, y1, 0, b);
    // four Doric pillars, the outer two against the piers, on a solid parapet
    stone(PALEST, 0.42);
    for (const a of [-3.5, -1.2, 1.2, 3.5]) L.column(...q(a, o), 0.52, lo + 1.35, 36.9, 12);
    box(0, o, W * 2, 1.0, lo, lo + 1.35);
    box(0, o, W * 2, 1.15, 36.9, 37.75, true);
    box(0, o - 0.1, W * 2, 0.9, 37.75, hi, true);
    for (let k = 0; k < 7; k++) box((k - 3) * 1.18, o + 0.49, 0.42, 0.14, 37.8, hi - 0.05);
    // lit doorways inside
    L.mat('glow', [42, 31, 18]);
    for (const a of [-2.35, 0, 2.35]) L.quad([...q(a - 0.55, core + 0.03), lo + 0.1], [...q(a + 0.55, core + 0.03), lo + 0.1], [...q(a + 0.55, core + 0.03), 34.6], [...q(a - 0.55, core + 0.03), 34.6]);
  });
  courses(hi + 0.5, 41.5, 2, ringWall);
  // cornice on brackets, observation balcony, and the block she stands on
  stone(PALEST);
  L.prism(sq(7.55), 41.5, 42.0, { roof: 'same', bottom: true });
  L.prism(sq(7.45), 42.0, 42.8, { roof: false });
  L.loft(sq(8.1), 42.8, sq(8.45), 43.1);
  L.prism(sq(8.1), 42.8, 42.81, { roof: false, bottom: true });
  L.prism(sq(8.55), 43.1, 43.45, { roof: 'same', bottom: true });
  sides((q, i) => {
    const box = (a, out, la, lo2, y0, y1, b) => L.box(...q(a, out), ...(i % 2 ? [la, lo2] : [lo2, la]), y0, y1, 0, b);
    for (let k = 0; k < 13; k++) box((k - 6) * 1.2, 7.75, 0.5, 0.65, 42.05, 42.8, true);
    box(0, 8.25, 15.6, 0.3, 43.45, 44.45);
    box(0, 8.25, 16.9, 0.46, 44.45, 44.62, true);
    for (const a of [-8.2, -4.1, 0, 4.1]) box(a, 8.25, 0.7, 0.55, 43.45, 44.75);
  });
  stone([196, 184, 167]);
  L.loft(sq(6.5), 43.45, sq(6.3), 46.0);
  stone(PALEST);
  L.prism(sq(6.5), 46.0, 46.5, { roof: 'same', bottom: true });
  sides((q) => {
    L.mat('metal', [74, 60, 44]);
    L.quad([...q(-0.7, 6.52), 43.5], [...q(0.7, 6.52), 43.5], [...q(0.7, 6.45), 45.5], [...q(-0.7, 6.45), 45.5]);
  });
  L.mat('copper', tone(0.85));
  L.prism(sq(6.0).flatMap(([a, b], i) => (i % 2 ? [[a, b * 0.72], [a * 0.72, b]] : [[a * 0.72, b], [a, b * 0.72]])), 46.5, FOOT, { roof: 'same' });
}

landmark({
  name: 'Statue of Liberty',
  at: [-3764.3, -2302.9],
  yaw: -0.994,
  ground: 4.7,
  top: 93,
  range: 2600,
  q: 200,
  clear: [
    [
      [-3804.2, -2306.4], [-3812.4, -2319.2], [-3796.2, -2323], [-3800, -2338.4], [-3784.8, -2336.6], [-3774.2, -2352.8],
      [-3762.2, -2341.4], [-3736.2, -2347], [-3731.2, -2321.6], [-3716.2, -2315.8], [-3727.2, -2299.4], [-3719.8, -2285.8],
      [-3735.8, -2283.2], [-3733.2, -2267.8], [-3746.8, -2270], [-3755.4, -2256.2], [-3769.6, -2265.2], [-3782.6, -2257.6],
      [-3784.6, -2269.2], [-3789.4, -2272.4], [-3800.8, -2270], [-3798.4, -2284.2], [-3812.8, -2292.6],
    ],
  ],
  build(L) {
    fort(L);
    pedestal(L);
    figure(L);
    for (const a of [0, 1, 2, 3]) L.light(Math.cos(a * 1.57 + 0.78) * 46, Math.sin(a * 1.57 + 0.78) * 46, 22, [0.9, 0.85, 0.7]);
  },
  far(L) {
    farModel(L);
  },
});
function farModel(L) {
  const stone = (c, f) => L.mat('stone', c, { flood: f });
  stone([158, 146, 130], 0.25);
  L.prism(STAR, -3, 10, { roof: [96, 106, 78] });
  stone([178, 166, 149], 0.35);
  L.prism(sq(20), 10, 14, { roof: 'same' }).prism(sq(12.7), 14, 18, { roof: 'same' });
  stone(GRANITE, 0.32);
  L.prism(sq(9.4), 18, 26.9, { roof: 'same' }).loft(sq(8.25), 26.9, sq(7.4), 42);
  stone([96, 86, 74], 0.3);
  sides((q) => L.quad([...q(-3.6, 8.3), 31], [...q(3.6, 8.3), 31], [...q(3.6, 7.85), 37], [...q(-3.6, 7.85), 37]));
  stone(PALEST, 0.32);
  L.prism(sq(8.5), 42, 44.6, { roof: 'same', bottom: true }).prism(sq(6.4), 44.6, FOOT, { roof: 'same' });
  L.mat('copper', MID);
  const g = [0, 3, 7, 11, 14.5, 18, 21, 24, 25.8, 26.9, 27.9].map((y) =>
    Array.from({ length: 20 }, (_, k) => {
      const a = (k / 20) * TAU;
      return up(onRobe(a, y, y > 6 && y < 26 ? 0.3 : -0.15));
    }),
  );
  skin(L, g, { wrap: true });
  tube(L, [[0, 2.9, 25.9, 1.4], [-0.7, 4.5, 22, 1.9], [0.6, 4.7, 18.2, 1.9], [0.75, 4.5, 12, 1.7], [0.75, 4.4, 5.5, 1.2]].map(up4), 8, { rows: 6 });
  tube(L, [[0, -2.6, 23.8, 2], [0.2, -3.9, 27.4, 2], [0.45, -4.8, 30.8, 1.5], [0.6, -5.3, 33.9, 1.05], [0.85, -5.85, 38, 0.8], [1.3, -5.98, 40.2, 0.8]].map(up4), 8, { rows: 9 });
  const c = (w, l, n) => up(TAB(w, l, n));
  L.quad(c(-2.07, -3.6, 0.3), c(2.07, -3.6, 0.3), c(2.07, 3.6, 0.3), c(-2.07, 3.6, 0.3));
  L.quad(c(2.07, -3.6, -0.3), c(-2.07, -3.6, -0.3), c(-2.07, 3.6, -0.3), c(2.07, 3.6, -0.3));
  L.quad(c(2.07, -3.6, 0.3), c(2.07, -3.6, -0.3), c(2.07, 3.6, -0.3), c(2.07, 3.6, 0.3));
  L.quad(c(-2.07, 3.6, 0.3), c(2.07, 3.6, 0.3), c(2.07, 3.6, -0.3), c(-2.07, 3.6, -0.3));
  const h = (y) => FOOT + y;
  L.B.rgb = MID;
  L.lathe(0.05, 0.08, [[h(27.5), 1.25], [h(28.7), 1.2], [h(29.4), 1.75], [h(31), 2.0], [h(32.4), 2.15], [h(33.9), 2.2], [h(34.1), 0.2]], 12);
  const T = 30 * DEG;
  for (let i = -3; i <= 3; i++) {
    const a = i * 24.5 * DEG,
      D = unit([Math.cos(a) * Math.cos(T) - 0.42 * Math.sin(T), Math.sin(a), Math.cos(a) * Math.sin(T) + 0.42 * Math.cos(T)]),
      o = add(inHead([-0.2, 0, 1.6]), D, 2),
      s = unit(cross(D, [1, 0, 0])),
      t = add(o, D, 3.1);
    L.tri(add(o, s, -0.32), add(o, s, 0.32), t).tri(add(o, s, 0.32), add(o, s, -0.32), t);
  }
  L.lathe(1.62, -5.98, [[h(40.2), 0.6], [h(41.4), 1.7], [h(42.5), 1.75], [h(42.5), 1.1]], 10);
  L.mat('metal', [236, 176, 66], { flood: 1, tint: 'gold' });
  L.lathe(1.62, -5.98, [[h(42.4), 0.9], [h(43.5), 1.25], [h(44.8), 0.8], [h(46.05), 0.02]], 10);
  L.bead(1.62, -5.98, h(44));
}
