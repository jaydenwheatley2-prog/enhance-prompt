// Grand Army Plaza, Brooklyn: the Soldiers' and Sailors' Arch (1892) with the Bailey Fountain oval behind it,
// the Brooklyn Public Library (1941) and the Brooklyn Museum. Local u runs east along the arch, v north to the fountain.
// Each of the three has its own floor level and its own axes: see place().
const GRANITE = [232, 228, 218],
  BRONZE = [124, 156, 138],
  LIME = [242, 232, 208],
  BEAUX = [236, 229, 212],
  GOLD = [255, 204, 84],
  DARK = [54, 44, 34],
  GLASS = [38, 46, 52],
  LIT = [84, 70, 50],
  WATER = [214, 226, 232];
const ARCH = [2544.65, -4109.55],
  LIB = [2669.04, -4164.36], // foot of the library portal
  MUS = [3070.5, -4290.8]; // middle of the museum portico
landmark({
  name: "Soldiers' and Sailors' Arch, Grand Army Plaza",
  at: ARCH,
  yaw: 0.155,
  clear: [
    { poly: [[2532.4, -4107.6], [2532.6, -4103], [2556.2, -4100], [2557.6, -4115], [2533.6, -4118]], open: true }, // people walk through the arch
    [[2644, -4180], [2673, -4138], [2749, -4144], [2747, -4165], [2727, -4232], [2718, -4270], [2700, -4271], [2692, -4263]],
    [[2989, -4280], [3142, -4320], [3153, -4346], [3122, -4403], [3054, -4385], [3064, -4336], [2988, -4305]],
  ],
  top: 31,
  look: 14,
  range: 1700,
  build(L) {
    arch(L);
    plaza(L);
    at(L, LIB, -2.1374, 46.6, library);
    at(L, MUS, 2.8751, 48, museum);
  },
  far(L) {
    farArch(L);
    at(L, LIB, -2.1374, 46.6, farLibrary);
    at(L, MUS, 2.8751, 48, farMuseum);
  },
});

// ---------- helpers ----------
const { PI, cos, sin, hypot, round, abs, min, max, floor } = Math;
// build fn(L) round another origin: (u, v) here, floor at y, turned by rot. L.ground, L.local and lights follow
function place(L, u, v, y, rot, fn) {
  const { c, s, def, gy, B } = L,
    n0 = B.nv,
    l0 = L.lights.length,
    b0 = L.beads.length,
    o = L.p([u, v, 0]),
    yaw = def.yaw + rot;
  L.def = { ...def, yaw, at: [def.at[0] + o[0], def.at[1] - o[2]] };
  L.c = cos(yaw);
  L.s = sin(yaw);
  L.gy = gy + y;
  fn(L);
  Object.assign(L, { c, s, def, gy });
  const dx = round(o[0] * B.q),
    dy = round(y * B.q),
    dz = round(o[2] * B.q);
  for (let i = n0 * 4; i < B.nv * 4; i += 4) {
    B.P[i] += dx;
    B.P[i + 1] += dy;
    B.P[i + 2] += dz;
    B.U[i + 2] = max(0, B.U[i + 2] + y * 10);
    B.U[i + 3] = max(0, B.U[i + 3] + y * 10);
  }
  for (let i = l0; i < L.lights.length; i += 6) ((L.lights[i] += o[0]), (L.lights[i + 1] += o[2]));
  for (let i = b0; i < L.beads.length; i += 3) ((L.beads[i] += o[0]), (L.beads[i + 2] += o[2]));
}
// the same from a map position, a map heading and a height above the sea
const at = (L, xn, yaw, level, fn) => place(L, ...L.local(xn), level - L.gy, yaw - L.def.yaw, fn);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
// smooth limb or drapery through points [u, v, y, half width, half depth]
function tube(L, P, n = 6) {
  const { B, c: C, s: Z } = L,
    m = P.length,
    s0 = B.nv,
    put = (u, v, y, a, b, h) => B.v(u * C - v * Z, y, -(u * Z + v * C), 0, a * C - b * Z, h, -(a * Z + b * C));
  B.grow((n + 1) * m + 2, m * n * 6);
  B.len = 1;
  let S = null,
    T,
    T0;
  for (let i = 0; i < m; i++) {
    const a = P[max(0, i - 1)],
      b = P[min(m - 1, i + 1)],
      [u, v, y, ra, rb = ra] = P[i];
    T = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    if (!i) T0 = T;
    if (!S) S = unit(cross(T, abs(T[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
    else {
      const d = S[0] * T[0] + S[1] * T[1] + S[2] * T[2];
      S = unit([S[0] - T[0] * d, S[1] - T[1] * d, S[2] - T[2] * d]);
    }
    const U = cross(T, S);
    for (let k = 0; k <= n; k++) {
      const x = cos((k / n) * 2 * PI),
        z = sin((k / n) * 2 * PI),
        l = 1 / hypot(x / ra, z / rb),
        [e, f, g, h] = [x * ra, z * rb, (x / ra) * l, (z / rb) * l];
      put(u + S[0] * e + U[0] * f, v + S[1] * e + U[1] * f, y + S[2] * e + U[2] * f, S[0] * g + U[0] * h, S[1] * g + U[1] * h, S[2] * g + U[2] * h);
    }
  }
  for (let i = 0; i + 1 < m; i++)
    for (let k = 0; k < n; k++) {
      const a = s0 + i * (n + 1) + k,
        b = a + n + 1;
      B.tri(a, a + 1, b + 1);
      B.tri(a, b + 1, b);
    }
  // rounded ends
  for (const e of [0, m - 1]) {
    const [u, v, y, ra, rb = ra] = P[e],
      D = e ? T : [-T0[0], -T0[1], -T0[2]],
      r = min(ra, rb) * 0.6,
      t = B.nv,
      o = s0 + e * (n + 1);
    put(u + D[0] * r, v + D[1] * r, y + D[2] * r, ...D);
    for (let k = 0; k < n; k++) e ? B.tri(o + k, o + k + 1, t) : B.tri(o + k + 1, o + k, t);
  }
}
// where a figure stands: position, heading it faces, size, forward lean, and depth (0.3 = relief)
const pose = (u, v, y, rot = 0, k = 1, lean = 0, flat = 1) => {
  const c = cos(rot),
    s = sin(rot);
  return (P) =>
    P.map(([a, b, h, r = 0.05, q = r]) => {
      a = a * flat + lean * h;
      return [u + (a * c - b * s) * k, v + (a * s + b * c) * k, y + h * k, r * k, q * k * flat];
    });
};
// a figure 1.8 units tall facing +a. r, l: elbow and hand of each arm. legs: stride, else a long robe
function person(L, M, o = {}) {
  const t = (P, n = 4) => tube(L, M(P), n);
  if (o.sit) {
    t([[0.1, 0, 0, 0.26, 0.2], [0.5, 0, 0.1, 0.27, 0.16], [0.52, 0, 0.5, 0.26, 0.16], [0.1, 0, 0.66, 0.28, 0.17], [-0.02, 0, 0.8, 0.22, 0.17], [0, 0, 1.12, 0.2, 0.14], [0.02, 0, 1.3, 0.1, 0.1], [0.03, 0, 1.38, 0.055]], 6);
  } else if (o.legs !== undefined) {
    for (const s of [-1, 1]) t([[o.legs * s, 0.11 * s, 0.03, 0.06, 0.11], [o.legs * s * 0.6 + 0.05, 0.11 * s, 0.47, 0.075, 0.085], [0, 0.09 * s, 0.9, 0.11, 0.12]]);
    t([[0, 0, 0.78, 0.19, 0.16], [0, 0, 1.08, 0.16, 0.13], [0.02, 0, 1.35, 0.21, 0.14], [0.01, 0, 1.47, 0.11, 0.09], [0.02, 0, 1.57, 0.055]], 6);
  } else t([[0.02, 0, 0, 0.3, 0.27], [-0.02, 0, 0.42, 0.22, 0.2], [0.02, 0, 0.92, 0.2, 0.16], [0.02, 0, 1.12, 0.15, 0.12], [0.03, 0, 1.36, 0.2, 0.14], [0.01, 0, 1.47, 0.11, 0.09], [0.02, 0, 1.57, 0.055]], 6);
  const h = o.sit ? -0.18 : 0;
  t([[0.03, 0, 1.55 + h, 0.06, 0.07], [0.04, 0, 1.65 + h, 0.088, 0.105], [0.03, 0, 1.76 + h, 0.08, 0.095]], 5);
  if (o.hat) t([[0.05, 0, 1.76 + h, 0.12, 0.14], [0.03, 0, 1.86 + h, 0.075, 0.08]], 5);
  for (const [g, q] of [[-1, o.r], [1, o.l]])
    if (q !== 0) {
      const [e, w] = q || [[0.02, 0.27 * g, 1.1], [0.16, 0.22 * g, 0.86]];
      t([[0, 0.17 * g, 1.4 + h, 0.075], [e[0], e[1], e[2], 0.055], [w[0], w[1], w[2], 0.04]]);
    }
  if (o.wings)
    for (const g of [-1, 1])
      t([[-0.12, 0.08 * g, 1.25, 0.03, 0.06], [-0.26, 0.3 * g, 1.62, 0.04, 0.17], [-0.32, 0.55 * g, 1.95, 0.035, 0.26], [-0.36, 0.78 * g, 1.75, 0.03, 0.3], [-0.38, 0.86 * g, 1.2, 0.025, 0.24], [-0.38, 0.8 * g, 0.75, 0.02, 0.08]], 5);
}
const rodM = (L, M, a, b, r, n = 5, r1 = r) => {
  const [p, q] = M([a, b]);
  L.rod(p.slice(0, 3), q.slice(0, 3), r, n, r1);
};
// a prancing horse, 1.6 units at the shoulder. up: which foreleg is raised, turn: head to one side
function horse(L, M, up = 1, turn = 0) {
  const t = (P, n = 6) => tube(L, M(P), n);
  t([[-1.02, 0, 1.3, 0.1, 0.13], [-0.85, 0, 1.38, 0.27, 0.3], [-0.5, 0, 1.36, 0.31, 0.34], [0, 0, 1.27, 0.29, 0.31], [0.42, 0, 1.36, 0.28, 0.35], [0.68, 0, 1.46, 0.18, 0.26]], 8);
  t([[0.4, 0, 1.5, 0.19, 0.32], [0.72, turn * 0.05, 1.86, 0.13, 0.24], [0.9, turn * 0.14, 2.2, 0.1, 0.17], [0.96, turn * 0.18, 2.36, 0.09, 0.12]], 6);
  t([[0.9, turn * 0.17, 2.38, 0.08, 0.12], [1.08, turn * 0.25, 2.28, 0.1, 0.13], [1.28, turn * 0.36, 2.04, 0.065, 0.085], [1.36, turn * 0.4, 1.92, 0.055, 0.065]], 6);
  t([[0.24, 0, 1.76, 0.03, 0.1], [0.55, turn * 0.04, 2.1, 0.045, 0.13], [0.8, turn * 0.14, 2.46, 0.03, 0.07]], 5);
  t([[-1.0, 0, 1.45, 0.05, 0.06], [-1.24, 0, 1.36, 0.09, 0.1], [-1.42, 0, 1.0, 0.1, 0.11], [-1.5, 0, 0.6, 0.03, 0.04]], 5);
  for (const g of [-1, 1]) {
    t([[-0.74, 0.17 * g, 1.22, 0.13, 0.22], [-0.8 + g * 0.08, 0.18 * g, 0.84, 0.085, 0.11], [-1.0 + g * 0.1, 0.18 * g, 0.5, 0.05, 0.06], [-0.94 + g * 0.12, 0.18 * g, 0.12, 0.045, 0.05], [-0.88 + g * 0.12, 0.18 * g, 0.03, 0.07, 0.08]], 5);
    if (g === up) t([[0.48, 0.16 * g, 1.2, 0.11, 0.17], [0.86, 0.16 * g, 0.98, 0.075, 0.09], [0.98, 0.16 * g, 0.92, 0.055, 0.06], [0.84, 0.16 * g, 0.55, 0.045, 0.05], [0.76, 0.16 * g, 0.48, 0.06, 0.07]], 5);
    else t([[0.48, 0.16 * g, 1.2, 0.11, 0.17], [0.56, 0.17 * g, 0.8, 0.07, 0.09], [0.6, 0.17 * g, 0.5, 0.05, 0.055], [0.62, 0.17 * g, 0.1, 0.045, 0.05], [0.68, 0.17 * g, 0.03, 0.07, 0.08]], 5);
  }
}
const ell = (a, b, n = 28, u = 0, v = 0) => Array.from({ length: n }, (_, k) => [u + a * cos((k / n) * 2 * PI), v + b * sin((k / n) * 2 * PI)]);
// a kerb: the space between two counter-clockwise outlines with the same number of corners
function kerb(L, O, I, y0, y1) {
  for (let i = 0; i < O.length; i++) {
    const j = (i + 1) % O.length;
    L.quad([...O[i], y0], [...O[j], y0], [...O[j], y1], [...O[i], y1]);
    L.quad([...I[j], y0], [...I[i], y0], [...I[i], y1], [...I[j], y1]);
    L.quad([...O[i], y1], [...O[j], y1], [...I[j], y1], [...I[i], y1]);
  }
}
// blocks stuck on a wall that runs from a to b, left to right as seen from outside: s along it, d out from it
function onWall(L, a, b) {
  const l = hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l,
    rot = Math.atan2(y, x);
  // the back is never seen, so it is left out. sides and top can be dropped too
  const f = (s0, s1, y0, y1, d1, d0 = -0.1, bottom = true, sides = true, top = true) => {
    const p = (s, d, h) => [a[0] + x * s + y * d, a[1] + y * s - x * d, h];
    L.B.base = y0;
    L.B.top = y1;
    L.quad(p(s0, d1, y0), p(s1, d1, y0), p(s1, d1, y1), p(s0, d1, y1));
    if (sides) {
      L.quad(p(s0, d0, y0), p(s0, d1, y0), p(s0, d1, y1), p(s0, d0, y1));
      L.quad(p(s1, d1, y0), p(s1, d0, y0), p(s1, d0, y1), p(s1, d1, y1));
    }
    if (top) L.quad(p(s0, d1, y1), p(s1, d1, y1), p(s1, d0, y1), p(s0, d0, y1));
    if (bottom) L.quad(p(s0, d0, y0), p(s1, d0, y0), p(s1, d1, y0), p(s0, d1, y0));
  };
  f.len = l;
  f.at = (s, d) => [a[0] + x * s + y * d, a[1] + y * s - x * d];
  f.rot = rot;
  return f;
}
const arcPts = (c, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => [c[0] + r * cos(a0 + ((a1 - a0) * i) / n), c[1] + r * sin(a0 + ((a1 - a0) * i) / n)]);
// park lamp: iron post with an acorn globe
function lamp(L, u, v, h = 4.6) {
  const g = L.ground(u, v);
  L.mat('metal', [34, 42, 38]);
  L.lathe(u, v, [[g - 0.2, 0.26], [g + 0.35, 0.24], [g + 0.8, 0.09], [g + h - 0.5, 0.055], [g + h - 0.3, 0.17]], 6);
  L.lathe(u, v, [[g + h + 0.52, 0.16], [g + h + 0.85, 0]], 6);
  L.mat('glow', [255, 206, 132]);
  L.lathe(u, v, [[g + h - 0.2, 0.13], [g + h + 0.12, 0.25], [g + h + 0.52, 0.15]], 6);
  L.light(u, v, 9, [0.95, 0.7, 0.4]);
  L.bead(u, v, g + h + 0.15);
}

// ---------- the arch ----------
function arch(L) {
  const W = 11.6,
    D = 3.65,
    R = 5.35,
    SP = 9.85, // springing: the crown is at 15.2
    st = (f) => L.mat('stone', GRANITE, { flood: f });
  const curve = (r, n = 20) => Array.from({ length: n + 1 }, (_, i) => [W + r * cos((i / n) * PI), SP + r * sin((i / n) * PI)]);
  st(0.5);
  L.slab([-W, -D], [W, -D], 2 * D, [[0, 0], [W - R, 0], ...curve(R).reverse(), [W + R, 0], [2 * W, 0], [2 * W, 17], [0, 17]]);
  for (const g of [-1, 1]) {
    const c = (g * (W + R)) / 2,
      w = W - R;
    L.foot(L.rect(c, 0, w + 0.9, 2 * D + 0.9), 0);
    L.box(c, 0, w + 0.9, 2 * D + 0.9, 0, 0.5);
    L.box(c, 0, w + 0.6, 2 * D + 0.6, 0.5, 1.7);
    L.box(c, 0, w + 0.3, 2 * D + 0.3, 1.7, 1.95);
    // impost moulding, all round the pier
    L.box(c, 0, w + 0.3, 2 * D + 0.3, SP - 0.85, SP - 0.35, 0, true);
    L.box(c, 0, w + 0.6, 2 * D + 0.6, SP - 0.35, SP, 0, true);
  }
  for (const g of [-1, 1]) {
    const a = g < 0 ? [-W, -D] : [W, D],
      b = g < 0 ? [W, -D] : [-W, D],
      f = onWall(L, a, b);
    // moulded arch ring in two steps
    for (const [r0, r1, d] of [[R + 0.02, R + 0.75, 0.16], [R + 0.75, R + 1.15, 0.3]])
      L.slab(f.at(0, d), [f.at(2 * W, d)[0], f.at(2 * W, d)[1]], d, [...curve(r0), ...curve(r1).reverse()], [], { back: false });
    // keystone
    st(0.6);
    f(W - 0.65, W + 0.65, 14.9, 17, 0.75);
    f(W - 0.85, W + 0.85, 16.4, 17, 0.95);
    // winged figures leaning along the arch, in relief
    st(0.75);
    for (const s of [-1, 1]) {
      const q = (x, y, r, k = r) => [...f.at(W + s * x, 0.1), y, r, k];
      tube(L, [q(7.6, 11.4, 0.16, 0.3), q(6.6, 12.9, 0.2, 0.45), q(5.6, 14, 0.24, 0.42), q(4.5, 15, 0.24, 0.42), q(3.8, 15.55, 0.18, 0.2)], 6);
      tube(L, [q(3.75, 15.6, 0.2), q(3.45, 15.95, 0.2)], 6);
      tube(L, [q(4.4, 15.2, 0.16), q(3.2, 15.5, 0.12), q(2.2, 16.2, 0.1)], 5);
      tube(L, [q(4.6, 15.2, 0.1, 0.25), q(6, 16.1, 0.12, 0.5), q(7.8, 16.1, 0.1, 0.55), q(9.4, 15.2, 0.06, 0.2)], 6);
    }
    // blind panels on the piers above the impost
    st(0.5);
    for (const s of [0.9, 2 * W - 4.3]) {
      f(s, s + 3.4, 10.6, 10.8, 0.12);
      f(s, s + 0.2, 10.6, 14.4, 0.12);
      f(s + 3.2, s + 3.4, 10.6, 14.4, 0.12);
      f(s, s + 3.4, 14.2, 14.4, 0.12);
    }
    // corps badges along the frieze
    for (let i = 0; i < 15; i++) {
      const o = Array.from({ length: 8 }, (_, k) => [1.4 + i * 1.486 + 0.37 * cos(k * PI / 4), 18.05 + 0.37 * sin(k * PI / 4)]);
      const p = f.at(0, 0.28),
        e = f.at(2 * W, 0.28);
      L.slab(p, e, 0.16, o, [], { back: false });
    }
  }
  // entablature, attic and cornices
  const band = (e, y0, y1) => L.box(0, 0, 2 * (W + e), 2 * (D + e), y0, y1, 0, e > 0);
  st(0.55);
  band(0.22, 17, 17.45);
  band(0.12, 17.45, 18.6);
  band(0.4, 18.6, 18.8);
  band(1.0, 19.1, 19.45);
  band(1.15, 19.45, 19.65);
  for (const [n, l, x] of [[30, W, 1], [10, D, 0]])
    for (let i = 0; i < n; i++)
      for (const g of [-1, 1]) {
        const s = -l - 0.4 + ((2 * l + 0.8) * (i + 0.5)) / n;
        x ? L.box(s, g * (D + 0.55), 0.32, 0.5, 18.8, 19.1) : L.box(g * (W + 0.55), s, 0.5, 0.32, 18.8, 19.1);
      }
  band(0, 18.8, 19.1);
  st(0.45);
  band(-0.35, 19.65, 22.9);
  for (const u of [-1, 1]) {
    L.box(u * (W - 1.1), 0, 1.9, 2 * D - 0.2, 19.65, 22.9);
    L.box(u * (W - 1.1), 0, 2.1, 2 * D, 19.65, 20.1);
  }
  band(-0.15, 22.6, 22.9);
  band(0.25, 22.9, 23.25);
  band(0.45, 23.25, 23.6);
  band(-0.3, 23.6, 24);
  L.box(0, 0.1, 13.4, 6.3, 24, 24.5);
  L.box(0, 0.1, 12.6, 5.9, 24.5, 25);
  L.mat('metal', DARK);
  const ins = "TO THE DEFENDERS OF THE UNION",
    yr = '1861 - 1865',
    v = -D + 0.31;
  L.text(ins, [-L.textWidth(ins, 0.7) / 2, v, 21.4], 0, 0.7, 0.06);
  L.text(yr, [-L.textWidth(yr, 0.7) / 2, v, 20.35], 0, 0.7, 0.06);
  // coffered vault
  st(0.5);
  for (let i = 1; i < 12; i++) {
    const a = (i / 12) * PI;
    L.beam([5.27 * cos(a), -D + 0.2, SP + 5.27 * sin(a)], [5.27 * cos(a), D - 0.2, SP + 5.27 * sin(a)], 0.13);
  }
  for (const y of [-3.4, -1.15, 1.15, 3.4])
    for (let i = 0; i < 12; i++) {
      const p = (k) => [5.24 * cos((k / 12) * PI), y, SP + 5.24 * sin((k / 12) * PI)];
      L.beam(p(i), p(i + 1), 0.16);
    }
  // mounted figures on the inner walls, Lincoln to the west and Grant to the east
  for (const g of [-1, 1]) {
    const u = g * R;
    st(0.35);
    L.box(u, 0, 0.16, 5.6, 2.9, 3.2, 0, true);
    L.box(u, 0, 0.16, 5.6, 7.7, 8, 0, true);
    for (const s of [-1, 1]) L.box(u, s * 2.65, 0.16, 0.3, 3.2, 7.7);
    L.mat('metal', BRONZE, { flood: 0.3 });
    const M = pose(u - g * 0.05, 0.1, 3.25, -PI / 2, 1.4),
      N = pose(u - g * 0.05, 0.1, 4.35, -PI / 2, 1.4);
    horse(L, M, g > 0 ? -1 : 1);
    person(L, N, { sit: 1, hat: g < 0, r: [[0.12, -0.28, 0.98], [0.4, -0.16, 0.9]], l: [[0.12, 0.28, 0.98], [0.4, 0.16, 0.9]] });
  }
  // pedestals: bronze army and navy groups to the south, plain granite piers to the north
  for (const g of [-1, 1]) {
    const u = g * 8.5;
    st(0.5);
    const ped = (v, w, d, y) => {
      L.foot(L.rect(u, v, w + 0.5, d + 0.5), 0);
      L.box(u, v, w + 0.5, d + 0.5, 0, 0.6);
      L.box(u, v, w + 0.2, d + 0.2, 0.6, 0.9);
      L.box(u, v, w, d, 0.9, y - 0.5);
      L.box(u, v, w + 0.35, d + 0.35, y - 0.5, y - 0.2, 0, true);
      L.box(u, v, w + 0.1, d + 0.1, y - 0.2, y);
    };
    ped(-D - 1.25, 4.6, 2.7, 4.5);
    ped(D + 0.65, 4, 1.5, 9.4);
    L.mat('metal', BRONZE, { flood: 0.35 });
    for (const s of [-1, 1]) L.box(u + s * 1, -D - 2.62, 0.09, 0.05, 1.6, 3.4);
    L.box(u, -D - 2.62, 2.1, 0.05, 3.3, 3.4);
    L.box(u, -D - 2.62, 2.1, 0.05, 1.6, 1.7);
    L.mat('metal', BRONZE, { flood: 0.55 });
    place(L, u, -D - 1.35, 4.5, 0, (L) => troops(L, g > 0));
  }
  L.mat('metal', BRONZE, { flood: 0.6 });
  place(L, 0, 0.1, 25, -PI / 2, quadriga);
  for (const u of [-8.5, 0, 8.5]) for (const s of [-1, 1]) L.light(u, s * 8.5, 11, [0.85, 0.72, 0.5]);
  // floodlights set in the paving
  for (const u of [-10.5, -6.6, 6.6, 10.5])
    for (const s of [-9.2, 8]) {
      const g = L.ground(u, s);
      L.mat('metal', [40, 42, 42]);
      L.box(u, s, 0.6, 0.4, g - 0.2, g + 0.35);
      L.mat('glow', [255, 226, 180]);
      L.flat(L.rect(u, s, 0.44, 0.24), g + 0.38, 'same');
    }
}
// chariot, four horses abreast, Columbia with sword and standard, a winged Victory with a trumpet on either side. Faces +u
function quadriga(L) {
  const k = 1.55;
  [-2.7, -0.95, 0.95, 2.7].forEach((v, i) => horse(L, pose(0.95, v, 0, (v / 2.7) * 0.12, k), i % 2 ? -1 : 1, v / 2.7));
  // reins
  for (const v of [-2.7, -0.95, 0.95, 2.7]) L.rod([2.6, v * 1.06, 3.2], [-1.6, v * 0.16, 3.3], 0.035, 4);
  // the car
  L.lathe(-1.95, 0, [[0.95, 0.85], [1.1, 1], [2.1, 1.05], [2.45, 1.12], [2.55, 1.05]], 14);
  L.flat(L.ring(-1.95, 0, 1.05, 14), 2.5, 'same');
  L.beam([-1.2, 0, 1], [1.4, 0, 1.6], 0.09);
  for (const s of [-1, 1]) {
    const c = [-2, s * 1.35],
      p = (a, r) => [c[0] + r * cos(a), c[1], 0.92 + r * sin(a)];
    for (let i = 0; i < 12; i++) L.beam(p((i / 12) * 2 * PI, 0.84), p(((i + 1) / 12) * 2 * PI, 0.84), 0.09);
    for (let i = 0; i < 4; i++) L.beam(p((i / 4) * PI, 0.84), p((i / 4) * PI + PI, 0.84), 0.055);
  }
  const C = pose(-1.95, 0, 2.05, 0, 2.05);
  person(L, C, { r: [[0.12, -0.42, 1.32], [0.3, -0.52, 1.55]], l: [[0.05, 0.42, 1.35], [0.12, 0.48, 1.6]] });
  rodM(L, C, [0.28, -0.52, 1.45], [0.5, -0.62, 2.3], 0.06, 5, 0.02);
  rodM(L, C, [0.12, 0.48, 0.6], [0.12, 0.48, 2.45], 0.055);
  const [e] = C([[0.12, 0.48, 2.5]]);
  L.ball(e[0], e[1], e[2], 0.2, 6);
  tube(L, C([[0.12, 0.1, 2.68, 0.03, 0.05], [0.12, 0.34, 2.62, 0.04, 0.12], [0.12, 0.48, 2.55, 0.07, 0.12], [0.12, 0.62, 2.62, 0.04, 0.12], [0.12, 0.86, 2.68, 0.03, 0.05]]), 5);
  tube(L, C([[0.1, 0.5, 2.34, 0.03, 0.1], [-0.2, 0.55, 2.2, 0.03, 0.3], [-0.55, 0.52, 1.95, 0.03, 0.32], [-0.85, 0.6, 1.75, 0.03, 0.16]]), 5);
  tube(L, C([[-0.12, 0, 1.4, 0.2, 0.05], [-0.35, 0, 0.9, 0.3, 0.05], [-0.6, 0, 0.35, 0.34, 0.05]]), 6);
  for (const s of [-1, 1]) {
    const V = pose(1.6, s * 4.45, 0, s * 0.25, 1.95, 0.06);
    const h = s < 0 ? 'r' : 'l',
      o = { wings: 1 };
    o[h] = [[0.3, 0.3 * s, 1.5], [0.42, 0.12 * s, 1.68]];
    o[s < 0 ? 'l' : 'r'] = [[0.1, -0.4 * s, 1.2], [0.3, -0.55 * s, 1.3]];
    person(L, V, o);
    rodM(L, V, [0.14, 0.02 * s, 1.64], [0.95, 0.2 * s, 1.98], 0.035, 5, 0.06);
    rodM(L, V, [0.95, 0.2 * s, 1.98], [1.08, 0.23 * s, 2.04], 0.06, 6, 0.24);
  }
}
// a crowd of fighting men with a winged goddess above. Front is -v
function troops(L, navy) {
  const F = -PI / 2,
    up = (s) => [[0.15, 0.3 * s, 1.55], [0.3, 0.34 * s, 1.9]];
  L.box(0, 0.1, 4.2, 2.3, 0, 0.35);
  L.loft(L.rect(0, 0.3, 4, 1.9), 0.35, L.rect(0, 0.6, 2.2, 1), 1.9, { roof: 'same' });
  if (navy) {
    // the bow of a ship
    tube(L, [[0, 0.7, 1, 0.9, 0.7], [0, -0.3, 0.95, 0.75, 0.6], [0, -1.1, 1.15, 0.35, 0.4], [0, -1.6, 1.5, 0.08, 0.12]], 8);
    L.rod([-1.9, -1, 0.35], [-1.3, -0.6, 2.6], 0.05, 5);
    L.beam([1.2, -1.1, 0.4], [1.75, -1.1, 1.6], 0.08);
    L.beam([1.25, -1.1, 1.2], [1.95, -1.1, 1.0], 0.07);
  } else {
    tube(L, [[-1.7, -1, 0.55, 0.2, 0.2], [-1, -1.1, 0.6, 0.26, 0.24], [-0.4, -1.05, 0.55, 0.18, 0.18], [0.5, -1, 0.45, 0.12, 0.12]], 6);
    for (const [a, b] of [[[-1.6, -0.5, 1.2], [-1.1, -1.2, 3]], [[1.5, -0.4, 1.2], [1.9, -1, 3.1]], [[0.8, 0, 2.4], [1.3, -0.5, 4.2]]]) L.rod(a, b, 0.045, 5, 0.025);
  }
  const men = [
    [0, -0.55, navy ? 1.45 : 0.6, 1.42, 0, { legs: 0.2, r: up(-1), hat: !navy }],
    [-1.05, -0.45, 0.45, 1.35, 0.3, { legs: 0.24, hat: 1, l: [[0.25, 0.25, 1.2], [0.5, 0.1, 1.3]] }],
    [1.05, -0.45, 0.45, 1.35, -0.3, { legs: 0.24, hat: !navy, r: [[0.25, -0.25, 1.2], [0.5, -0.1, 1.3]] }],
    [-1.75, 0.05, 0.4, 1.3, 0.7, { legs: 0.16, hat: 1 }],
    [1.75, 0.05, 0.4, 1.3, -0.7, { legs: 0.16, hat: 1 }],
    [-0.75, 0.25, 1.5, 1.32, 0.25, { legs: 0.15, hat: 1, r: up(-1) }],
    [0.78, 0.25, 1.5, 1.32, -0.25, { legs: 0.15, hat: navy, l: up(1) }],
  ];
  for (const [u, v, y, k, r, o] of men) person(L, pose(u, v, y, F + r, k, 0.08), o);
  const G = pose(0, 0.55, 2.55, F, 1.62, 0.05);
  person(L, G, { wings: 1, r: [[0.1, -0.36, 1.5], [0.25, -0.42, 1.86]], l: [[0.2, 0.32, 1.3], [0.42, 0.2, 1.5]] });
  rodM(L, G, [0.25, -0.42, 1.7], [0.42, -0.5, 2.4], 0.05, 5, 0.02);
  tube(L, G([[-0.1, 0.3, 2.2, 0.02, 0.1], [-0.2, 0.7, 2.05, 0.02, 0.25], [-0.3, 1, 1.75, 0.02, 0.18]]), 5);
  rodM(L, G, [0.2, 0.3, 1.1], [-0.1, 0.32, 2.35], 0.045);
}

// ---------- the oval and Bailey Fountain ----------
function plaza(L) {
  const U = 0.3,
    V = 101.7;
  let g = 0;
  for (const p of ell(7, 12, 12, U, V)) g += L.ground(...p) / 12;
  place(L, U, V, g, 0, (L) => {
    const O = ell(7, 12.2, 32),
      I = ell(6.2, 11.4, 32);
    L.mat('stone', [178, 172, 160], { flood: 0.15 });
    L.foot(ell(8, 13.2, 32), 0.16);
    kerb(L, ell(8, 13.2, 32), O, 0, 0.16);
    kerb(L, O, I, 0, 0.75);
    kerb(L, ell(7.12, 12.32, 32), ell(6.08, 11.28, 32), 0.75, 0.9);
    L.mat('metal', [46, 74, 80], { flood: 0.3, tint: 'cool' });
    L.flat(ell(6.3, 11.5, 32), 0.5, 'same');
    // stepped island, shell bowl and the prow the pair stand on
    L.mat('stone', [168, 160, 146], { flood: 0.5 });
    L.prism(ell(3.3, 4.6, 20), 0.4, 0.95, { roof: 'same' });
    L.prism(ell(2.5, 3.5, 20), 0.95, 1.55, { roof: 'same' });
    L.lathe(0, 0, [[1.5, 1.7], [2.1, 1.2], [2.5, 1.3], [2.9, 1.9], [3.1, 2], [3.12, 1.7]], 16);
    L.flat(L.ring(0, 0, 1.75, 16), 3.1, 'same');
    L.mat('metal', BRONZE, { flood: 0.6 });
    tube(L, [[0, 1.5, 3.6, 0.7, 0.35], [0, 0, 3.35, 0.95, 0.4], [0, -1.4, 3.5, 0.6, 0.4], [0, -2.3, 4.2, 0.15, 0.3], [0, -2.5, 4.8, 0.08, 0.12]], 8);
    person(L, pose(0.55, -0.35, 3.6, -PI / 2 + 0.2, 1.85), { r: [[0.1, -0.36, 1.2], [0.3, -0.45, 1.4]], l: [[0.05, 0.4, 1.5], [0.1, 0.46, 1.85]] });
    person(L, pose(-0.55, 0.05, 3.6, -PI / 2 - 0.2, 1.95), { legs: 0.16, r: [[0.08, -0.4, 1.5], [0.12, -0.5, 1.85]], l: [[0.2, 0.3, 1.15], [0.4, 0.2, 1.2]] });
    tube(L, [[0, 0.9, 3.5, 0.3], [0, 1.1, 4.4, 0.34], [0.1, 1.2, 5.2, 0.12]], 6);
    // Neptune at the prow, tritons with conch shells round the bowl
    for (let i = 0; i < 5; i++) {
      const a = -PI / 2 + (i * 2 * PI) / 5,
        u = 2.55 * cos(a),
        v = 3.5 * sin(a),
        M = pose(u, v, i ? 0.95 : 1.35, a, i ? 1.5 : 1.85),
        t = (P, n) => tube(L, M(P), n);
      t([[0.02, 0, 0.35, 0.2, 0.17], [0, 0, 0.7, 0.16, 0.13], [0.02, 0, 1.0, 0.21, 0.15], [0.02, 0, 1.14, 0.09], [0.04, 0, 1.24, 0.07], [0.05, 0, 1.36, 0.1, 0.12], [0.04, 0, 1.46, 0.07]], 7);
      for (const s of [-1, 1]) {
        t([[0.05, 0.1 * s, 0.4, 0.12], [0.35, 0.3 * s, 0.25, 0.12], [0.25, 0.7 * s, 0.12, 0.09], [-0.1, 0.95 * s, 0.25, 0.05], [-0.15, 1.05 * s, 0.55, 0.03, 0.14]], 5);
        t([[0, 0.18 * s, 1.02, 0.07], [0.2, 0.36 * s, 0.95, 0.055], [0.32, 0.12 * s, 1.28, 0.045]]);
      }
      if (i) rodM(L, M, [0.12, 0, 1.33], [0.62, 0, 1.55], 0.05, 5, 0.17);
      else rodM(L, M, [0.32, -0.3, 0.4], [0.3, -0.3, 2], 0.05);
    }
    // water
    L.mat('stone', WATER, { flood: 0.75, tint: 'cool' });
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * 2 * PI,
        p = (t) => [(5.7 - 2.6 * t) * cos(a), (10.8 - 6.3 * t) * sin(a), 0.5 + 9.2 * t * (1 - t) + 0.45 * t];
      const P = [];
      for (let k = 0; k <= 6; k++) P.push([...p(k / 6), 0.035 + k * 0.006]);
      tube(L, P, 4);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 2 * PI,
        c = cos(a),
        s = sin(a);
      tube(L, [[1.95 * c, 1.95 * s, 3.12, 0.1, 0.03], [2.2 * c, 2.3 * s, 2.7, 0.12, 0.03], [2.4 * c, 2.7 * s, 1.6, 0.14, 0.03]], 4);
    }
    L.light(0, 0, 17, [0.55, 0.62, 0.62]);
  });
  // lamps and benches round the oval
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * 2 * PI;
    lamp(L, U + 16.6 * cos(a), V + 24 * sin(a));
    if (abs(cos(a)) > 0.4)
      for (const d of [-0.16, 0.16]) {
        const u = U + 16.4 * cos(a + d),
          v = V + 23.6 * sin(a + d),
          y = L.ground(u, v),
          r = Math.atan2(23.6 * cos(a + d), -16.4 * sin(a + d));
        L.mat('wood', [120, 84, 54]);
        L.box(u, v, 2, 0.5, y + 0.4, y + 0.48, r, true);
        L.box(u + 0.24 * sin(r), v - 0.24 * cos(r), 2, 0.07, y + 0.55, y + 0.92, r, true);
        L.mat('stone', [150, 146, 138]);
        for (const e of [-0.85, 0.85]) L.box(u + e * cos(r), v + e * sin(r), 0.16, 0.5, y - 0.2, y + 0.4, r);
      }
  }
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * 2 * PI;
    lamp(L, U + 33 * cos(a), V + 4 + 53 * sin(a));
  }
  for (const [u, v] of [[-14, -11], [14.6, -11], [-14, 13], [14.6, 13]]) lamp(L, u, v, 5.4);
}

// ---------- Brooklyn Public Library ----------
const LR = 37.3, // radius of the concave front, centred out in the plaza
  LT = 0.67, // half its sweep
  LA = (t, d = 0) => [(LR + d) * sin(t), (LR + d) * cos(t) - LR],
  LARC = (a, b, n, d = 0) => Array.from({ length: n + 1 }, (_, i) => LA(a + ((b - a) * i) / n, d));
const LIBBACK = [[2695.2, -4261.8], [2699.6, -4266.8], [2703.4, -4268.4], [2707.4, -4268.6], [2712.6, -4266.2], [2716.4, -4259.2], [2724, -4230.6], [2701, -4224.4], [2699.6, -4229.4], [2696.4, -4231.2], [2685.4, -4211.4], [2694.6, -4206.2], [2696.8, -4210.2], [2702.8, -4206], [2708, -4212.2], [2712.6, -4208.2], [2721.4, -4197], [2725.4, -4189.8], [2728.2, -4182.2], [2720, -4179.4], [2722.2, -4170.6], [2718, -4170.2], [2718.8, -4160], [2745.2, -4162.4], [2746.6, -4146.4]],
  LIBTOP = [[2690, -4151], [2737, -4154], [2716, -4166], [2712, -4196], [2694, -4200], [2703, -4222], [2694, -4226], [2671, -4186], [2682, -4172]];
function library(L) {
  const H = 17,
    HF = 19.4,
    tp = 3.6 / LR,
    E0 = LA(-LT, 0.02),
    F0 = LA(LT, 0.02),
    lo = (p) => L.local(p),
    E1 = lo([2746.6, -4146.4]),
    F1 = lo([2695.2, -4261.8]),
    st = (f = 0.12) => L.mat('stone', LIME, { flood: f });
  const back = LIBBACK.map(lo);
  // the wings and the reading rooms behind
  const body = [...LARC(LT, -LT, 12, 2.6).reverse(), ...back.slice().reverse()].reverse();
  L.facade('civic', LIME, { flood: 0.06 });
  L.foot(body, 0);
  L.prism(body, 0, H, { roof: [150, 146, 138] });
  st(0.06);
  // plinth round the back hides the lowest window row
  for (let i = 0; i + 1 < back.length; i++) {
    const f = onWall(L, back[i], back[i + 1]);
    f(-0.1, f.len + 0.1, min(0, -1.5), 1.9, 0.18, -0.1, false);
    f(-0.1, f.len + 0.1, H - 0.9, H + 0.5, 0.12, -0.35);
  }
  L.mat('stone', [196, 188, 170]);
  L.prism(LIBTOP.map(lo), H, 21.6, { roof: [128, 126, 120] });
  L.mat('brick', [170, 150, 122]);
  L.box(...lo([2700, -4180]), 20, 13, 21.6, 25.4);
  L.mat('metal', [120, 124, 124]);
  L.box(...lo([2704, -4176]), 5, 4, 25.4, 27.2);
  // long street fronts: tall windows between limestone piers
  let r = 11;
  for (const [a, b, n] of [[E1, E0, 14], [F0, F1, 18]]) {
    const f = onWall(L, a, b),
      w = f.len / n;
    st();
    f(0, f.len, -1.8, 0.9, 0.72, -0.1, false);
    f(0, f.len, 3.9, 5, 0.5);
    f(0, f.len, 14.6, H + 0.2, 0.5);
    f(0, f.len, H + 0.2, H + 0.7, 0.62);
    for (let i = 0; i <= n; i++) f(max(0, i * w - (i % n ? 0.95 : 1.5)), min(f.len, i * w + (i % n ? 0.95 : 1.5)), 0.9, 14.6, 0.5, -0.1, false);
    for (let i = 0; i < n; i++) {
      const s = i * w + 0.9,
        e = (i + 1) * w - 0.9;
      for (const [y0, y1, k] of [[0.9, 3.9, 0], [5, 8.1, 1], [8.1, 11.3, 1], [11.3, 14.6, 1]]) {
        r = (r * 73 + 41) % 101;
        r < 62 ? L.mat('glow', r < 30 ? LIT : [66, 56, 42]) : L.mat('metal', GLASS);
        f(s, e, y0, y1, 0.06, 0, false, false, false);
        if (k) {
          L.mat('metal', DARK);
          f(s, e, y0 - 0.22, y0 + 0.22, 0.16);
        }
      }
      L.mat('metal', DARK);
      for (const q of [0.33, 0.67]) f(s + (e - s) * q - 0.06, s + (e - s) * q + 0.06, 0.9, 14.6, 0.14, 0, false, true, false);
    }
  }
  // the concave front
  st(0.3);
  for (const g of [-1, 1]) {
    const P = (d0, d1) => [...LARC(g * tp, g * LT, 11, d0), ...LARC(g * LT, g * tp, 5, d1)];
    L.prism(P(0, 9), -1.6, 15, { roof: false });
    L.prism(P(-0.22, 1), -1.6, 1, { roof: 'same' });
  }
  const top = (d0, d1, y0, y1) => L.prism([...LARC(-LT - 0.004, LT + 0.004, 24, d0), ...LARC(LT + 0.004, -LT - 0.004, 8, d1)], y0, y1, { roof: 'same', bottom: true });
  top(0, 9, 15, HF);
  top(-0.16, 9.1, HF - 1.05, HF - 0.8);
  top(-0.3, 9.2, HF, HF + 0.45);
  // bronze notice cases on the blank walls
  for (const g of [-1, 1])
    for (const t of [0.24, 0.36, 0.48]) {
      const q = LA(g * t, -0.1);
      L.mat('metal', DARK);
      L.box(...q, 2.4, 0.3, 1.5, 3.7, -g * t, true);
      L.mat('glow', [72, 62, 47]);
      L.box(...LA(g * t, -0.24), 2.1, 0.08, 1.65, 3.55, -g * t, true);
    }
  L.mat('metal', DARK);
  const name = 'BROOKLYN PUBLIC LIBRARY';
  for (let i = 0; i < name.length; i++) {
    const t = ((i - (name.length - 1) / 2) * 1.12) / LR,
      q = LA(t, -0.06);
    L.text(name[i], [q[0] - 0.36 * cos(t), q[1] + 0.36 * sin(t), 16.4], -t, 1.08, 0.075);
  }
  // portal, 15 m high: gold figures on the piers either side
  for (const g of [-1, 1]) {
    L.mat('stone', [255, 250, 232], { flood: 0.4 });
    L.box(g * 4.75, 0.4, 2.5, 2.2, -1.5, 15.7);
    L.box(g * 4.75, 0.4, 2.8, 2.5, -1.5, 1.2);
    L.box(g * 4.75, 0.4, 2.75, 2.45, 15.7, 16);
    L.mat('metal', GOLD, { flood: 0.7, tint: 'gold' });
    const f = -0.72;
    for (const s of [-1, 1]) L.box(g * 4.75 + s * 1.08, f, 0.11, 0.08, 1.7, 15.2);
    for (let i = 0; i < 6; i++) {
      const y = 1.9 + i * 2.25,
        u = g * 4.75;
      L.box(u, f, 2.1, 0.08, y - 0.13, y - 0.02, 0, true);
      const M = pose(u + (i % 2 ? 0.16 : -0.16) * g, f, y, -PI / 2, 1.14, 0, 0.6),
        k = (i + (g > 0 ? 2 : 0)) % 4;
      person(L, M, {
        ...(k % 2 ? { legs: 0.12 } : {}),
        r: k === 0 ? [[0.1, -0.42, 1.4], [0.1, -0.5, 1.75]] : k === 1 ? [[0.1, -0.4, 1.2], [0.1, -0.62, 1.3]] : undefined,
        l: k === 2 ? [[0.1, 0.42, 1.4], [0.1, 0.5, 1.75]] : k === 3 ? [[0.1, 0.4, 1.2], [0.1, 0.62, 1.3]] : undefined,
        wings: k === 2,
      });
      // an emblem beside each: star, book, wheel, flame
      const e = [u + (i % 2 ? -0.62 : 0.62) * g, y + 0.75];
      if (k === 1) {
        L.box(e[0], f, 0.5, 0.08, e[1] - 0.15, e[1] + 0.2, 0, true);
      } else
        for (let j = 0; j < 3; j++) {
          const a = (j * PI) / 3 + 0.3;
          L.beam([e[0] - 0.28 * cos(a), f, e[1] - 0.28 * sin(a)], [e[0] + 0.28 * cos(a), f, e[1] + 0.28 * sin(a)], 0.035);
        }
    }
  }
  // the bronze screen: fifteen gilded panels over the doors
  const W = 3.55,
    z = 1.75;
  L.mat('glow', [104, 78, 44]);
  L.box(0, z + 0.45, 2 * W, 0.1, 0, 15);
  L.mat('metal', DARK, { flood: 0.25 });
  L.box(0, z, 2 * W, 0.5, 3.5, 4.5, 0, true);
  for (const u of [-W + 0.1, -W / 3, W / 3, W - 0.1]) L.box(u, z, 0.34, 0.5, 0, 15);
  for (let i = 0; i <= 5; i++) L.box(0, z, 2 * W, 0.45, 4.4 + i * 2.09, 4.7 + i * 2.09, 0, true);
  for (let c = -1; c <= 1; c++) {
    const u = (c * 2 * W) / 3;
    for (let i = 0; i < 5; i++) {
      const y = 4.7 + i * 2.09;
      L.mat('metal', DARK, { flood: 0.25 });
      for (const s of [-0.72, 0.72]) L.box(u + s, z + 0.1, 0.07, 0.16, y, y + 1.8);
      for (const s of [0.45, 0.9, 1.35]) for (const e of [-0.9, 0.9]) L.box(u + e, z + 0.1, 0.34, 0.12, y + s - 0.03, y + s + 0.03, 0, true);
      L.box(u, z + 0.2, 1.4, 0.06, y, y + 1.8);
      L.mat('metal', GOLD, { flood: 0.75, tint: 'gold' });
      const k = (c + 1) * 5 + i;
      person(L, pose(u, z, y + 0.03, -PI / 2, 0.95, 0, 0.6), {
        ...(k % 3 ? { legs: 0.1 + (k % 4) * 0.03 } : {}),
        hat: k % 2,
        r: k % 5 === 0 ? [[0.1, -0.4, 1.35], [0.12, -0.5, 1.7]] : k % 5 === 2 ? [[0.15, -0.36, 1.15], [0.2, -0.56, 1.2]] : undefined,
        l: k % 4 === 1 ? [[0.15, 0.36, 1.15], [0.2, 0.56, 1.2]] : undefined,
      });
    }
    // glass doors
    L.mat('glow', [118, 96, 66]);
    for (const s of [-0.52, 0.52]) L.box(u + s, z + 0.2, 0.92, 0.06, 0.12, 3.3, 0, true);
    L.mat('metal', DARK);
    L.box(u, z + 0.15, 0.12, 0.2, 0, 3.5);
    for (const s of [-1.02, 1.02]) L.box(u + s, z + 0.15, 0.1, 0.2, 0, 3.5);
    for (const s of [-0.16, 0.16]) L.box(u + s, z + 0.05, 0.05, 0.1, 0.9, 1.6);
  }
  // terrace and broad steps
  const N = 9,
    step = (i) => Array.from({ length: 17 }, (_, k) => {
      const t = (k / 16) * PI;
      return [-(19 + i * 0.44) * cos(t) * (1 + 0.16 * sin(t)), -9.2 - (4.4 + i * 0.44) * sin(t) ** 0.8];
    });
  st(0.1);
  L.prism([...step(0), ...LARC(LT, -LT, 16, 0.4)], -0.17, 0, { roof: 'same' });
  L.box(0, 1.2, 7.2, 2.6, -0.5, 0.02);
  for (let i = 1; i < N; i++) L.prism([...step(i), [19, -7], [-19, -7]], -0.17 * (i + 1), -0.17 * i, { roof: 'same' });
  L.foot([...step(N - 1), [19, -7], [-19, -7]], -0.17 * N + 0.1);
  L.foot([...LARC(-LT, LT, 12, 0.4), ...step(0).reverse()], -0.1);
  for (const s of [-1, 1]) {
    for (const e of [5.5, 14]) {
      L.mat('metal', DARK);
      const v = -9.2 - 4.4 * (1 - (e / 21) ** 2) ** 0.4;
      L.rod([s * e, v + 0.2, 0.9], [s * e, v - 3.4, -0.6], 0.035, 5);
      L.rod([s * e, v + 0.2, 0], [s * e, v + 0.2, 0.9], 0.035, 5);
      L.rod([s * e, v - 3.4, -1.7], [s * e, v - 3.4, -0.6], 0.035, 5);
    }
    // lamp piers at the ends of the steps
    st(0.2);
    const u = s * 21.6,
      v = -9.6;
    L.box(u, v, 1.5, 1.5, L.ground(u, v) - 0.4, 1.5);
    L.mat('metal', DARK);
    L.cyl(u, v, 0.34, 1.5, 1.75, 10);
    L.cyl(u, v, 0.36, 4.1, 4.35, 10);
    L.mat('glow', [255, 210, 140]);
    L.cyl(u, v, 0.25, 1.75, 4.1, 10);
    L.light(u, v, 12, [0.95, 0.72, 0.42]);
    L.bead(u, v, 3);
  }
  L.light(0, -4, 13, [1, 0.75, 0.42]);
  L.light(-12, -9, 12, [0.5, 0.4, 0.26]);
  L.light(12, -9, 12, [0.5, 0.4, 0.26]);
}

// ---------- Brooklyn Museum ----------
// u runs west along the front, v into the building; the portico front is at v = 0, the wings at v = 13.3
const MBODY = [[-74.4, 14.2], [73.8, 14.2], [73.8, 33.1], [53.9, 33.1], [52.8, 27.9], [25.9, 27], [25.9, 32.2], [23, 41.3], [-11.6, 40.6], [-12, 66.4], [-14.8, 73], [-11.6, 92.4], [-76.9, 92.2], [-74.8, 73.9], [-91.9, 74.2], [-91.3, 32.7], [-74.4, 33]];
const MB = 6.4, // top of the rusticated base
  MO = 17.4, // top of the columns
  MC = 20.4; // top of the cornice
function museum(L) {
  const st = (f = 0.16) => L.mat('stone', BEAUX, { flood: f });
  L.facade('civic', BEAUX, { flood: 0.05 });
  L.foot(MBODY, 0);
  L.prism(MBODY, 0, MC - 0.2, { roof: [136, 134, 128] });
  st(0.05);
  // cornice and parapet round the back and sides
  for (let i = 1; i < MBODY.length; i++) {
    const f = onWall(L, MBODY[i], MBODY[(i + 1) % MBODY.length]);
    f(-0.6, f.len + 0.6, MO + 1.8, MC, 0.6, -0.3);
    f(-0.1, f.len + 0.1, MC, MC + 1.1, 0.1, -0.4);
    f(-0.2, f.len + 0.2, -2.5, 1.2, 0.3, -0.1, false);
  }
  // front: left end pavilion, wings, right end pavilion, and the two short sides
  front(L, [-54.5, 13.4], [-14, 13.4], 9, 1);
  front(L, [14, 13.4], [54.5, 13.4], 9, 1);
  front(L, [-75.4, 12.3], [-54.5, 12.3], 3, 0);
  front(L, [54.5, 12.3], [75.4, 12.3], 3, 0);
  front(L, [-75.4, 33.4], [-75.4, 12.3], 4, 1);
  front(L, [75.4, 12.3], [75.4, 33.4], 4, 1);
  // attics
  st(0.14);
  for (const g of [-1, 1]) {
    L.box(g * 34.2, 20.6, 41.4, 11.4, MC, 24);
    L.box(g * 34.2, 20.6, 41.4, 12, 24, 24.45, 0, true);
    L.box(g * 65, 22.9, 18.2, 17, MC, 24.4);
    L.box(g * 65, 22.9, 18.8, 17.6, 24.4, 24.9, 0, true);
  }
  portico(L);
  // the block behind it, a stepped drum and the low dome
  st(0.2);
  L.box(0, 25, 38, 23, MC - 0.4, 26.6);
  L.box(0, 25, 39.2, 24.2, 26.6, 27.3, 0, true);
  L.box(0, 25, 31, 20, 27.3, 28.2);
  L.cyl(0, 25, 9.8, 28.2, 29.1, 28);
  L.cyl(0, 25, 9.2, 29.1, 29.9, 28);
  L.mat('stone', [176, 180, 172], { flood: 0.3 });
  L.dome(0, 25, 8.7, 29.9, 3.7, 28, 6);
  L.lathe(0, 25, [[33.5, 0.9], [34, 0.8], [34.2, 0]], 10);
  pavilion(L);
  forecourt(L);
}
// one stretch of front seen from outside, a to b: rusticated base, giant pilasters, windows, entablature; statues along the attic
function front(L, a, b, n, statues) {
  const f = onWall(L, a, b),
    l = f.len,
    w = (l - 1.6) / n,
    st = (k = 0.16) => L.mat('stone', BEAUX, { flood: k });
  let lo = 0;
  for (let s = 0; s <= l; s += 4) lo = min(lo, L.ground(...f.at(s, 1)));
  st();
  f(0, l, lo - 0.4, 0.9, 1.0, -1.1, false);
  for (let i = 0; i < 5; i++) f(0, l, 0.9 + i * 1.04, 0.9 + i * 1.04 + 0.97, 0.7, -1.1, i === 0);
  f(0, l, 0.9, 6, 0.62, -1.1, false);
  f(0, l, 6, MB, 0.85, -1.1);
  f(0, l, MB, MO, 0, -1.1, false);
  st(0.2);
  f(0, l, MO, MO + 0.8, 0.5, -1.1);
  f(0, l, MO + 0.8, MO + 1.95, 0.4, -1.1);
  f(-0.1, l + 0.1, MO + 1.95, MO + 2.2, 0.7, -1.1);
  f(-0.3, l + 0.3, MO + 2.45, MO + 2.75, 1.35, -1.1);
  f(-0.4, l + 0.4, MO + 2.75, MC, 1.5, -1.1);
  for (let s = 0.45; s < l; s += 1) f(s - 0.25, s + 0.25, MO + 2.2, MO + 2.46, 1.1, 0.4, true, true, false);
  for (let i = 0; i <= n; i++) {
    const s = 0.8 + i * w;
    st(0.18);
    f(s - 0.75, s + 0.75, MB, MB + 0.5, 0.62);
    f(s - 0.58, s + 0.58, MB + 0.5, MO - 0.7, 0.42, -0.1, false);
    f(s - 0.8, s + 0.8, MO - 0.3, MO, 0.62);
    for (const g of [-1, 1]) L.rod([...f.at(s + g * 0.58, -0.05), MO - 0.55], [...f.at(s + g * 0.58, 0.6), MO - 0.55], 0.3, 7);
    f(s - 0.6, s + 0.6, MO - 0.85, MO - 0.3, 0.52);
    if (statues) {
      const p = f.at(s, 0.75);
      f(s - 0.55, s + 0.55, MC, MC + 0.45, 1.25, 0.2);
      const k = (i * 5 + n + round(abs(a[0]))) % 4;
      person(L, pose(...p, MC + 0.45, f.rot - PI / 2, 2.02), k === 0 ? { r: [[0.12, -0.33, 1.2], [0.3, -0.12, 1.22]] } : k === 1 ? { l: [[0.1, 0.36, 1.15], [0.34, 0.3, 1.32]] } : k === 2 ? { r: [[0.22, -0.28, 1.12], [0.34, -0.06, 1.0]], l: [[0.2, 0.28, 1.12], [0.32, 0.06, 1.05]] } : {});
    }
    if (i === n) break;
    // a window with its own frame and hood, a carved panel above, a small light in the base
    const m = s + w / 2,
      h = min(1.15, w * 0.27);
    st(0.18);
    f(m - h - 0.35, m + h + 0.35, 7.3, 7.6, 0.3);
    for (const g of [-1, 1]) f(m + g * (h + 0.17) - 0.17, m + g * (h + 0.17) + 0.17, 7.6, 12.1, 0.2, -0.1, false);
    f(m - h - 0.6, m + h + 0.6, 12.1, 12.5, 0.45);
    const e = [m - h - 0.6, m, m + h + 0.6],
      y = [12.5, 13.2, 12.5];
    L.slab(f.at(0, 0.4), f.at(l, 0.4), 0.45, e.map((q, j) => [q, y[j]]), [], { back: false });
    for (const [y0, y1] of [[14, 14.15], [15.75, 15.9]]) f(m - h - 0.3, m + h + 0.3, y0, y1, 0.14);
    for (const g of [-1, 1]) f(m + g * (h + 0.22) - 0.08, m + g * (h + 0.22) + 0.08, 14, 15.9, 0.14, -0.1, false);
    (i * 7 + n) % 5 < 3 ? L.mat('glow', [74, 62, 45]) : L.mat('metal', GLASS);
    f(m - h, m + h, 7.6, 12.1, 0.05, 0, false, false, false);
    f(m - h * 0.8, m + h * 0.8, 3.1, 5.1, 0.8, 0, false, false, false);
    L.mat('metal', DARK);
    f(m - 0.05, m + 0.05, 7.6, 12.1, 0.12, 0, false, true, false);
    for (const q of [9.1, 10.6]) f(m - h, m + h, q - 0.05, q + 0.05, 0.12, 0, true, false);
    f(m - 0.05, m + 0.05, 3.1, 5.1, 0.9, 0.75, false, true, false);
  }
}
function portico(L) {
  const st = (f = 0.3) => L.mat('stone', BEAUX, { flood: f }),
    W = 14;
  st(0.2);
  L.foot(L.rect(0, 7, 2 * W, 14), 0);
  L.box(0, 7, 2 * W, 14, 0, MB);
  L.box(0, 6.9, 2 * W + 0.5, 14.4, MB - 0.45, MB, 0, true);
  st(0.45);
  // back wall with three tall doorways, lit from within
  L.box(0, 11, 2 * W - 1, 7, MB, MO);
  for (const u of [-7.1, 0, 7.1]) {
    L.mat('glow', [92, 75, 52]);
    L.box(u, 7.5, 2.8, 0.1, MB, 13);
    L.mat('metal', DARK);
    for (const s of [-1.4, -0.45, 0.45, 1.4]) L.box(u + s, 7.42, 0.12, 0.16, MB, 13);
    for (const y of [9.4, 11.4]) L.box(u, 7.42, 2.8, 0.16, y, y + 0.14, 0, true);
    st(0.45);
    for (const s of [-1.75, 1.75]) L.box(u + s, 7.4, 0.55, 0.4, MB, 13);
    L.box(u, 7.35, 4.6, 0.6, 13, 13.55, 0, true);
  }
  for (const g of [-1, 1]) L.box(g * (W - 0.95), 5.5, 1.5, 5, MB, MO);
  // six Ionic columns
  for (let i = 0; i < 6; i++) {
    const u = -12 + i * 4.8,
      v = 1.55,
      r = 0.74;
    st(0.5);
    L.box(u, v, 2.1, 2.1, MB, MB + 0.32);
    L.lathe(u, v, [[MB + 0.32, 0.98], [MB + 0.52, 1], [MB + 0.62, 0.84], [MB + 0.8, 0.86], [MB + 0.92, r], [10.2, r], [13.5, 0.7], [MO - 0.95, 0.62], [MO - 0.9, 0.7], [MO - 0.55, 0.74]], 18);
    for (let k = 0; k < 9; k++) {
      // flutes, on the side people see
      const a = PI + ((k + 0.5) / 9) * PI;
      L.rod([u + 0.72 * cos(a), v + 0.72 * sin(a), MB + 1.1], [u + 0.6 * cos(a), v + 0.6 * sin(a), MO - 1.05], 0.055, 4);
    }
    for (const s of [-1, 1]) {
      L.rod([u + s * 0.72, v - 0.86, MO - 0.62], [u + s * 0.72, v + 0.86, MO - 0.62], 0.36, 9);
      for (const e of [-1, 1]) L.slab([u + s * 0.72 - 0.4 * -e, v + 0.87 * e], [u + s * 0.72 + 0.4 * -e, v + 0.87 * e], 0, Array.from({ length: 9 }, (_, k) => [0.4 + 0.36 * cos((k / 9) * 2 * PI), MO - 0.62 + 0.36 * sin((k / 9) * 2 * PI)]), [], { back: false });
    }
    L.box(u, v, 1.5, 1.7, MO - 0.62, MO - 0.26);
    L.box(u, v, 1.85, 1.95, MO - 0.26, MO);
  }
  // entablature
  const band = (e, y0, y1) => L.box(0, 7.2 - e / 2, 2 * W + 2 * e, 13.4 + e, y0, y1, 0, true);
  st(0.35);
  band(-0.1, MO, MO + 0.85);
  band(-0.2, MO + 0.85, MO + 1.95);
  band(0.15, MO + 1.95, MO + 2.2);
  band(0.9, MO + 2.45, MO + 2.75);
  band(1.05, MO + 2.75, MC);
  for (let i = 0; i < 32; i++) L.box(-13.95 + i * 0.9, 0.35, 0.44, 0.7, MO + 2.2, MO + 2.46);
  band(0, MO + 2.2, MO + 2.46);
  L.mat('metal', DARK);
  L.text('BROOKLYN MUSEUM', [L.textWidth('BROOKLYN MUSEUM', 0.74) / -2, 0.55, MO + 1.05], 0, 0.74, 0.05);
  // pediment
  const Y = MC,
    P = 26,
    e = W + 1.05;
  st(0.3);
  L.slab([-W, 1], [W, 1], 0.6, [[0, Y], [2 * W, Y], [W, P - 0.75]]);
  L.gable(0, 7.4, 13.6, 2 * e, Y, P, PI / 2);
  st(0.4);
  L.slab([-e, -0.5], [e, -0.5], 1.6, [[0, Y], [1.7, Y], [e, P - 0.62], [2 * e - 1.7, Y], [2 * e, Y], [e, P + 0.08]]);
  L.slab([-e, -0.8], [e, -0.8], 0.6, [[-0.3, Y], [0.6, Y], [e, P - 0.2], [2 * e - 0.6, Y], [2 * e + 0.3, Y], [e, P + 0.2]]);
  // figures in the pediment, taller towards the middle
  st(0.6);
  for (let i = -5; i <= 5; i++) {
    const u = i * 2.02,
      h = (P - 0.9 - Y) * (1 - abs(u) / W) - 0.1,
      sit = abs(i) > 1,
      k = min(2.35, h / (sit ? 1.62 : 1.86));
    if (abs(i) === 5) {
      const g = i < 0 ? 1 : -1;
      tube(L, [[u - g * 1.1, 0.55, Y + 0.18, 0.14, 0.14], [u, 0.5, Y + 0.32, 0.25, 0.26], [u + g * 0.8, 0.5, Y + 0.65, 0.28, 0.32], [u + g * 1.05, 0.5, Y + 1.05, 0.16, 0.16]], 6);
    } else person(L, pose(u, sit ? 0.75 : 0.55, Y, -PI / 2 + (i < 0 ? 0.35 : i > 0 ? -0.35 : 0), k), { sit, r: i === 0 ? [[0.1, -0.4, 1.4], [0.15, -0.5, 1.7]] : undefined, wings: 0 });
  }
  // acroteria
  st(0.35);
  for (const [u, y] of [[-e + 0.5, Y + 0.1], [e - 0.5, Y + 0.1], [0, P]]) {
    L.box(u, 0, 1, 1, y - 0.2, y + 0.35);
    tube(L, [[u, 0, y + 0.3, 0.2, 0.2], [u, 0, y + 0.8, 0.6, 0.2], [u, 0, y + 1.5, 0.12, 0.08]], 6);
  }
  L.light(0, -2, 10, [0.8, 0.65, 0.42]);
}
// the 2004 entrance: half circles of glass stepping up to the portico
function pavilion(L) {
  const c = [0, 0.1],
    T = [[20, 3.9], [16.6, 4.5], [13.2, 5.1], [9.8, 5.7], [6.4, 6.3]],
    n = 22,
    half = (r, m = n) => arcPts(c, r, PI, 2 * PI, m),
    steel = () => L.mat('metal', [186, 192, 194], { flood: 0.1 });
  let lo = 0;
  for (const p of half(20.6)) lo = min(lo, L.ground(...p));
  L.mat('stone', [150, 148, 142]);
  L.prism(half(20.6), lo - 0.4, 0.06, { roof: 'same' });
  L.facade('glass', [168, 190, 194]);
  const g = half(19.4);
  L.prism([...g], 0.06, 3.7, { roof: false });
  T.forEach(([r, y], i) => {
    const A = half(r),
      q = T[i + 1],
      I = q ? half(q[0] - 0.5) : null;
    // riser: a lit strip under each glass step
    L.mat('glow', [78, 88, 90]);
    if (i) for (let k = 0; k < n; k++) L.quad([...half(r - 0.4)[k], y - 0.6], [...half(r - 0.4)[k + 1], y - 0.6], [...half(r - 0.4)[k + 1], y], [...half(r - 0.4)[k], y]);
    // the glass step itself
    L.mat('metal', [138, 168, 176], { flood: 0.18, tint: 'cool' });
    if (I) for (let k = 0; k < n; k++) L.quad([...A[k], y], [...A[k + 1], y], [...I[k + 1], y], [...I[k], y]);
    else L.flat(A, y, 'same');
    steel();
    for (let k = 0; k < n; k++) L.beam([...A[k], y - 0.08], [...A[k + 1], y - 0.08], 0.1);
    if (I) for (let k = 0; k <= n; k += 1) L.beam([...A[k], y + 0.03], [...I[k], y + 0.03], 0.045);
  });
  // slim columns outside the glass, and the doors
  steel();
  for (let k = 0; k <= n; k += 1) L.rod([...half(19.75)[k], 0], [...half(19.75)[k], 3.8], 0.09, 6);
  L.box(0, -19.6, 7.6, 1.2, 3.0, 3.3, 0, true);
  L.mat('glow', [112, 98, 74]);
  for (const u of [-2.6, -0.9, 0.9, 2.6]) L.box(u, -19.45, 1.5, 0.3, 0.1, 2.9, 0, true);
  L.mat('metal', [92, 96, 98]);
  for (const u of [-3.5, -1.75, 0, 1.75, 3.5]) L.box(u, -19.55, 0.14, 0.5, 0.06, 3);
  for (const u of [-10, 0, 10]) L.light(u, -20 + abs(u) * 0.35, 12, [0.8, 0.76, 0.62]);
}
function forecourt(L) {
  // seated figures of Brooklyn and Manhattan on tall pedestals
  for (const g of [-1, 1]) {
    const u = g * 23.6,
      v = 8.6;
    L.mat('stone', BEAUX, { flood: 0.25 });
    L.box(u, v, 4, 4, L.ground(u, v) - 1, 0.8);
    L.box(u, v, 3.3, 3.3, 0.8, 4.2);
    L.box(u, v, 3.7, 3.7, 4.2, 4.6, 0, true);
    L.mat('stone', [188, 184, 174], { flood: 0.35 });
    L.box(u, v + 0.65, 2.1, 1.3, 4.6, 6.1);
    L.box(u, v + 1.15, 2.1, 0.35, 6.1, 7.9);
    person(L, pose(u, v + 0.25, 5.2, -PI / 2, 2.05), { sit: 1, r: g < 0 ? [[0.1, -0.34, 1.0], [0.35, -0.3, 0.75]] : [[0.1, -0.36, 1.05], [0.3, -0.36, 1.35]], l: [[0.12, 0.34, 0.95], [0.4, 0.26, 0.75]] });
    L.light(u, v - 5, 8, [0.6, 0.5, 0.34]);
  }
  // the field of jets
  const U = 21.7,
    V = -26.5,
    R = 6.4,
    C = L.ring(U, V, R, 28);
  let hi = -9;
  for (const p of C) hi = max(hi, L.ground(...p));
  const y = hi + 0.06;
  L.mat('stone', [112, 112, 110]);
  L.foot(C, y);
  L.flat(C, y, 'same');
  L.mat('stone', [178, 174, 164]);
  kerb(L, L.ring(U, V, R + 0.7, 28), C, y - 0.5, y + 0.03);
  for (const [r, n, h] of [[0, 1, 5.2], [1.7, 6, 3.9], [3.4, 12, 2.7], [5.1, 18, 1.7]])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        u = U + r * cos(a),
        v = V + r * sin(a),
        t = h * (0.85 + 0.3 * abs(sin(i * 2.4 + r)));
      L.mat('stone', WATER, { flood: 0.8, tint: 'cool' });
      tube(L, [[u, v, y, 0.035], [u, v, y + t * 0.6, 0.06], [u, v, y + t * 0.93, 0.11], [u, v, y + t, 0.06]], 4);
      L.mat('glow', [150, 190, 205]);
      L.flat(L.ring(u, v, 0.16, 6), y + 0.03, 'same');
    }
  L.light(U, V, 11, [0.5, 0.68, 0.78]);
  // curved granite benches and lamps round the plaza
  L.mat('stone', [170, 166, 156]);
  for (const [a, b] of [[3.36, 3.66], [3.78, 4.02], [5.5, 5.74], [5.86, 6.1]]) {
    const o = arcPts([0, 0.1], 23.6, a, b, 5),
      i = arcPts([0, 0.1], 23, b, a, 5),
      m = o[2],
      g = L.ground(...m);
    L.prism([...o, ...i], g - 0.5, g + 0.46, { roof: 'same' });
  }
  for (const [u, v] of [[-24, -20], [-9, -25.5], [9.5, -26], [31, -19], [-42, -14], [-58, -10], [44, -7], [60, -4]]) lamp(L, u, v, 4.8);
}

// ---------- seen from far away ----------
function farArch(L) {
  L.mat('stone', GRANITE, { flood: 0.5 });
  L.wall([-11.6, -3.65], [11.6, -3.65], 0, 19, 7.3, [{ c: 11.6, w: 10.7, y0: 0, y1: 15.2 }]);
  L.box(0, 0, 25.4, 9.5, 19, 19.7);
  L.box(0, 0, 22.5, 6.7, 19.7, 24);
  L.mat('metal', BRONZE, { flood: 0.5 });
  L.box(0, -1.5, 7.4, 4, 25, 28);
  L.box(0, 2, 2, 2, 25, 27.4);
  L.box(0, 2, 1, 0.8, 27.4, 31);
  for (const g of [-1, 1]) {
    L.box(g * 4.5, -1.5, 1.4, 1, 24, 28.6);
    L.box(g * 8.5, -5, 4, 2, 4.5, 9.8);
    L.mat('stone', GRANITE, { flood: 0.5 });
    L.box(g * 8.5, -4.9, 4.6, 2.7, 0, 4.5);
    L.mat('metal', BRONZE, { flood: 0.5 });
  }
}
function farLibrary(L) {
  const lo = (p) => L.local(p);
  L.facade('civic', LIME, { flood: 0.1 });
  L.prism([...LARC(-LT, LT, 6, 1), ...LIBBACK.map(lo)], -1, 17.5);
  L.mat('stone', LIME, { flood: 0.25 });
  L.prism([...LARC(-LT, LT, 8), ...LARC(LT, -LT, 4, 9)], -1, 19.8, { roof: 'same' });
  L.prism(LIBTOP.map(lo), 17, 21.6, { roof: 'same' });
  L.box(...lo([2700, -4180]), 20, 13, 21.6, 25.4);
  L.mat('glow', [104, 78, 44]);
  L.box(0, -0.1, 7, 0.2, 0, 15);
  L.mat('metal', GOLD, { flood: 0.6, tint: 'gold' });
  for (const g of [-1, 1]) L.box(g * 4.75, -0.3, 1.6, 0.8, 1.7, 15.2);
}
function farMuseum(L) {
  L.facade('civic', BEAUX, { flood: 0.12 });
  L.prism(MBODY, -2, MC);
  for (const g of [-1, 1]) L.box(g * 44.7, 20, 61.4, 15, -2, MC);
  L.mat('stone', BEAUX, { flood: 0.25 });
  for (const g of [-1, 1]) L.box(g * 44.7, 21, 61, 13, MC, 24.3);
  L.box(0, 7, 28, 14, -1, MB);
  L.box(0, 11, 27, 6, MB, MO);
  for (let i = 0; i < 6; i++) L.cyl(-12 + i * 4.8, 1.55, 0.74, MB, MO, 6, 0.65, false);
  L.box(0, 6.8, 29, 14.2, MO, MC, 0, true);
  L.gable(0, 7.4, 13.6, 30, MC, 26, PI / 2);
  L.box(0, 25, 38, 23, MC, 27.3);
  L.cyl(0, 25, 9.8, 27.3, 29.9, 14);
  L.dome(0, 25, 8.7, 29.9, 3.7, 14, 3);
  L.mat('metal', [138, 168, 176], { flood: 0.3 });
  L.prism(arcPts([0, 0], 20, PI, 2 * PI, 10), -1, 4, { roof: 'same' });
}
