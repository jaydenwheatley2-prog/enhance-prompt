// New York Public Library, Fifth Avenue (Carrere & Hastings, 1911), and the furnishings of Bryant Park behind it.
// u runs north along Fifth Avenue, v runs west into the park. The front steps, the library, the Bryant memorial,
// the lawn and the fountain all share the axis u = 0. y = 0 is the Fifth Avenue sidewalk at the front steps.
const MARBLE = [236, 231, 219],
  WALL = [212, 206, 192], // wall faces, a shade under the columns and mouldings in front of them
  SHADE = [214, 208, 195],
  PAVE = [176, 170, 158],
  LION = [226, 213, 200],
  BRONZE = [74, 62, 44],
  IRON = [38, 48, 42],
  GREEN = [44, 92, 62],
  DARK = [30, 36, 43],
  GRANITE = [188, 160, 148],
  ROOF = [126, 92, 76];
const HALF = 59.25, // half the length of the front
  FRONT = -38,
  REAR = 41.8,
  TER = 0.8, // front terrace
  POR = 3.4, // portico floor
  ORD = 5.2, // foot of the engaged columns
  ENT = 15.6, // underside of the entablature
  TOP = 18.4; // top of the main cornice
const PI = Math.PI;

landmark({
  name: 'New York Public Library and Bryant Park',
  at: [1500.73, 4797.91],
  yaw: 1.065,
  ground: 21.95,
  // the library, its two southern strips and the restaurant behind it, as drawn on the map
  clear: [[[1509.7, 4714.9], [1571.3, 4826.1], [1477.4, 4877.7], [1415.8, 4766.6]]],
  top: 35,
  look: 13,
  range: 1300,
  build(L) {
    library(L);
    frontTerrace(L);
    park(L);
  },
  far(L) {
    distant(L);
  },
});

// ---------- small tools ----------
const dice = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const marble = (L, flood = 0.3, c = MARBLE) => L.mat('stone', c, { flood: flood * 0.42, tint: 'warm' });

// a straight wall line: s metres along it from the left end (seen from outside), o metres out in front of it
function line(L, a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    dx = (b[0] - a[0]) / l,
    dy = (b[1] - a[1]) / l,
    rot = Math.atan2(dy, dx),
    at = (s, o = 0) => [a[0] + dx * s + dy * o, a[1] + dy * s - dx * o];
  return {
    a,
    b,
    l,
    rot,
    at,
    // box with its back o0 and its front o1 metres in front of the wall. Ribs sunk into the wall get no back face
    box(s, w, o0, o1, y0, y1, bottom) {
      if (o0 <= -0.25 || o0 > 0.05 || o0 === -o1) return L.box(...at(s, (o0 + o1) / 2), w, o1 - o0, y0, y1, rot, bottom);
      const p = (e, o, y) => [...at(s + (e * w) / 2, o), y];
      L.quad(p(-1, o1, y0), p(1, o1, y0), p(1, o1, y1), p(-1, o1, y1));
      L.quad(p(1, o1, y0), p(1, o0, y0), p(1, o0, y1), p(1, o1, y1));
      L.quad(p(-1, o0, y0), p(-1, o1, y0), p(-1, o1, y1), p(-1, o0, y1));
      L.quad(p(-1, o1, y1), p(1, o1, y1), p(1, o0, y1), p(-1, o0, y1));
      if (bottom) L.quad(p(-1, o0, y0), p(1, o0, y0), p(1, o1, y0), p(-1, o1, y0));
    },
    // outward arc for engaged columns
    arc: [rot + PI, rot + 2 * PI],
  };
}

// wall with openings, each filled with a pane set back in it. lit: chance that a pane glows
function pierced(L, F, y0, y1, depth, holes, flood, R) {
  marble(L, flood * 0.6, WALL);
  const rings = holes.map((h) => L.opening(h.c, h.w, h.y0, h.y1, h.kind || 'flat', h.n || 7));
  L.slab(F.a, F.b, depth, [[0, y0], [F.l, y0], [F.l, y1], [0, y1]], rings, { back: false });
  holes.forEach((h, i) => {
    if (h.open) return;
    const d = h.d || Math.min(depth * 0.7, 0.55),
      on = R() < (h.lit ?? 0.35);
    if (h.solid) marble(L, flood * 0.6, h.solid);
    else if (on) L.mat('glow', h.warm || [84, 66, 42]);
    else L.mat('metal', DARK);
    L.slab(F.at(0, -d), F.at(F.l, -d), 0, rings[i], [], { back: false });
    if (h.solid || h.bare) return;
    // bronze glazing bars
    L.mat('metal', on ? [40, 34, 28] : [62, 60, 54]);
    const sp = h.kind === 'round' ? h.y1 - h.w / 2 : h.y1;
    for (const k of h.w > 3 ? [-0.25, 0, 0.25] : [0]) strip(L, F, h.c + k * h.w, h.y0, h.c + k * h.w, k && h.kind === 'round' ? sp + h.w * 0.42 : h.y1, h.w > 3 ? 0.15 : 0.1, 0.05 - d);
    const nb = Math.max(1, Math.round((sp - h.y0) / 2));
    for (let k = 1; k <= nb; k++) {
      const y = h.y0 + ((sp - h.y0) * k) / nb;
      if (y < h.y1 - 0.1) strip(L, F, h.c - h.w / 2, y, h.c + h.w / 2, y, h.w > 3 ? 0.15 : 0.1, 0.06 - d);
    }
  });
  marble(L, flood);
}

// three-sided bar, for the many thin things
function stick(L, a, b, r) {
  const d = [0, 1, 2].map((k) => b[k] - a[k]),
    l = Math.hypot(...d) || 1,
    D = d.map((k) => k / l),
    s = Math.abs(D[2]) > 0.9 ? [1, 0, 0] : [-D[1], D[0], 0],
    sl = Math.hypot(...s),
    S = s.map((k) => k / sl),
    U = [D[1] * S[2] - D[2] * S[1], D[2] * S[0] - D[0] * S[2], D[0] * S[1] - D[1] * S[0]],
    p = (q, k) => {
      const t = (k % 3) * 2.0944 + 0.5236;
      return [0, 1, 2].map((i) => q[i] + (S[i] * Math.cos(t) + U[i] * Math.sin(t)) * r * 1.2);
    };
  for (let k = 0; k < 3; k++) L.quad(p(a, k), p(a, k + 1), p(b, k + 1), p(b, k), l);
}
// flat bar on a wall: from (s0, y0) to (s1, y1), w wide, o in front of it
function strip(L, F, s0, y0, s1, y1, w, o) {
  const x = y1 - y0 > Math.abs(s1 - s0) ? w / 2 : 0,
    z = x ? 0 : w / 2;
  L.quad([...F.at(s0 - x, o), y0 - z], [...F.at(s1 + x, o), (x ? y0 : y1) - z], [...F.at(s1 + x, o), y1 + z], [...F.at(s0 - x, o), (x ? y1 : y0) + z]);
}

// raised ring round the head of an arch, with a keystone
function archivolt(L, F, c, spring, r, w, o0, o1, n = 12) {
  const p = (i, q, o) => [...F.at(c - Math.cos((i / n) * PI) * q, o), spring + Math.sin((i / n) * PI) * q];
  for (let i = 0; i < n; i++) {
    L.quad(p(i, r, o1), p(i + 1, r, o1), p(i + 1, r + w, o1), p(i, r + w, o1));
    L.quad(p(i, r + w, o1), p(i + 1, r + w, o1), p(i + 1, r + w, o0), p(i, r + w, o0));
  }
  F.box(c, w * 1.1, o0, o1 + 0.14, spring + r - 0.12, spring + r + w * 1.25);
}

// architrave, frieze, dentils and cornice along a wall. ext lengthens it past both ends
function entablature(L, F, y0, y1, out = 0.95, dent = 0.62, ext = 0, o = 0) {
  const h = y1 - y0,
    m = F.l / 2,
    l = F.l + ext * 2;
  F.box(m, l, o - 0.2, o + 0.16, y0, y0 + h * 0.2, true);
  F.box(m, l, o - 0.2, o + 0.24, y0 + h * 0.2, y0 + h * 0.32, true);
  F.box(m, l, o - 0.2, o + 0.1, y0 + h * 0.32, y0 + h * 0.64);
  F.box(m, l, o - 0.2, o + 0.3, y0 + h * 0.64, y0 + h * 0.76, true);
  F.box(m, l, o - 0.2, o + out * 0.8, y0 + h * 0.76, y0 + h * 0.88, true);
  F.box(m, l, o - 0.2, o + out, y0 + h * 0.88, y1, true);
  if (dent) {
    const n = Math.floor(l / dent);
    for (let i = 0; i < n; i++) {
      const s = m - l / 2 + ((i + 0.5) * l) / n;
      stick(L, [...F.at(s, o + 0.26), y0 + h * 0.69], [...F.at(s, o + out * 0.66), y0 + h * 0.69], dent * 0.26);
    }
  }
}

// stone balustrade between two points, with a pier every few metres. yb may slope from y0 to y1
function balustrade(L, a, b, y0, h = 1, step = 0.5, y1 = y0) {
  const F = line(L, a, b),
    n = Math.max(1, Math.round(F.l / 4.2));
  const Y = (s) => y0 + ((y1 - y0) * s) / F.l;
  for (let i = 0; i <= n; i++) {
    const s = (F.l * i) / n;
    F.box(s, 0.5, -0.25, 0.25, Y(s) - 0.1, Y(s) + h + 0.04);
    if (i === n) break;
    const s2 = (F.l * (i + 1)) / n,
      k = Math.floor((s2 - s - 0.5) / step);
    L.beam([...F.at(s + 0.2), Y(s) + 0.09], [...F.at(s2 - 0.2), Y(s2) + 0.09], 0.15);
    L.beam([...F.at(s + 0.2), Y(s) + h - 0.11], [...F.at(s2 - 0.2), Y(s2) + h - 0.11], 0.16);
    for (let j = 0; j < k; j++) {
      const t = s + 0.25 + ((s2 - s - 0.5) * (j + 0.5)) / k;
      stick(L, [...F.at(t), Y(t) + 0.2], [...F.at(t), Y(t) + h - 0.24], 0.1);
    }
  }
}

// free-standing fluted Corinthian column
function corinthian(L, u, v, r, y0, y1, fine = true) {
  const H = r * 2.3,
    n = fine ? 32 : 20,
    star = (k) => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * 2 * PI) * r * k * (i % 2 ? 0.89 : 1), v + Math.sin((i / n) * 2 * PI) * r * k * (i % 2 ? 0.89 : 1)]);
  L.box(u, v, r * 2.75, r * 2.75, y0, y0 + r * 0.35);
  L.lathe(u, v, [[y0 + r * 0.35, r * 1.36], [y0 + r * 0.6, r * 1.36], [y0 + r * 0.74, r * 1.1], [y0 + r, r * 1.04]], fine ? 12 : 8);
  const s0 = y0 + r,
    s1 = y1 - H;
  if (fine) L.loft(star(1), s0, star(1), s0 + (s1 - s0) * 0.35).loft(star(1), s0 + (s1 - s0) * 0.35, star(0.86), s1);
  else L.loft(star(1), s0, star(0.87), s1);
  capital(L, u, v, r * 0.86, s1, y1, 0, 2 * PI, fine ? 12 : 8, fine);
}
// two tiers of leaves, corner volutes and a square slab
function capital(L, u, v, r, y0, y1, a0, a1, n, leaves) {
  const h = y1 - y0,
    Y = (t) => y0 + h * t;
  L.lathe(u, v, [[Y(0), r * 1.12], [Y(0.07), r * 1.12], [Y(0.34), r * 1.34], [Y(0.37), r * 1.1], [Y(0.65), r * 1.5], [Y(0.68), r * 1.18], [Y(0.87), r * 1.42]], n, { arc: [a0, a1] });
  const full = a1 - a0 > 4;
  if (leaves)
    for (let i = 0; i < 16; i++) {
      const g = (i * PI) / 8,
        c = Math.cos(g),
        s = Math.sin(g),
        y = Y(i % 2 ? 0.38 : 0.1);
      stick(L, [u + c * r * 1.08, v + s * r * 1.08, y], [u + c * r * 1.42, v + s * r * 1.42, y + h * 0.27], r * 0.14);
    }
  for (const [c, s] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    if (!full && Math.sin((a0 + a1) / 2) * s + Math.cos((a0 + a1) / 2) * c < 0) continue;
    stick(L, [u + c * r * 0.75, v + s * r * 0.75, Y(0.66)], [u + c * r * 1.12, v + s * r * 1.12, Y(0.86)], r * 0.18);
  }
  L.box(u, v, r * 2.75, r * 2.75, Y(0.87), y1, 0, true);
}
// half column standing against a wall
function engaged(L, F, s, r, y0, y1) {
  const [u, v] = F.at(s, 0.12),
    H = r * 2.3,
    n = 6;
  F.box(s, r * 2.7, -0.1, r * 1.35 + 0.12, y0, y0 + r * 0.35);
  L.lathe(u, v, [[y0 + r * 0.35, r * 1.36], [y0 + r * 0.6, r * 1.32], [y0 + r * 0.72, r * 1.1], [y0 + r, r], [y0 + (y1 - y0) * 0.35, r], [y1 - H, r * 0.86]], n, { arc: F.arc });
  capital(L, u, v, r * 0.86, y1 - H, y1, ...F.arc, n);
}

// a smooth skin over rings of points [u, v, y]; every ring has the same number of points
function skin(L, rings) {
  const B = L.B,
    n = rings[0].length,
    m = rings.length,
    s = B.nv,
    N = [];
  let turn = 0;
  for (let i = 0; i < m; i++) {
    const c = [0, 0, 0];
    for (const q of rings[i]) for (let k = 0; k < 3; k++) c[k] += q[k] / n;
    for (let j = 0; j < n; j++) {
      const a = rings[i][(j + 1) % n],
        b = rings[i][(j + n - 1) % n],
        d = rings[Math.min(m - 1, i + 1)][j],
        e = rings[Math.max(0, i - 1)][j],
        t = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        w = [d[0] - e[0], d[1] - e[1], d[2] - e[2]],
        x = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]],
        l = Math.hypot(...x);
      const q = l > 1e-9 ? x.map((k) => k / l) : null;
      N.push(q);
      if (q) turn += (rings[i][j][0] - c[0]) * q[0] + (rings[i][j][1] - c[1]) * q[1] + (rings[i][j][2] - c[2]) * q[2];
    }
  }
  const g = turn < 0 ? -1 : 1;
  const shut = rings.map((q) => Math.hypot(q[0][0] - q[n >> 1][0], q[0][1] - q[n >> 1][1], q[0][2] - q[n >> 1][2]) < 1e-6);
  B.grow(n * m, n * (m - 1) * 6);
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++) {
      let q = N[i * n + j];
      if (!q) {
        // a closed end: point along the body
        const o = rings[i ? i - 1 : 1],
          c = [0, 0, 0];
        for (const p of o) for (let k = 0; k < 3; k++) c[k] += p[k] / n;
        const d = [0, 1, 2].map((k) => (rings[i][j][k] - c[k]) * g),
          l = Math.hypot(...d) || 1;
        q = d.map((k) => k / l);
      }
      const w = L.p(rings[i][j]),
        d = L.p([q[0] * g, q[1] * g, q[2] * g]);
      B.v(w[0], w[1], w[2], j * 0.1, ...d);
    }
  for (let i = 0; i + 1 < m; i++)
    for (let j = 0; j < n; j++) {
      const a = s + i * n + j,
        b = s + i * n + ((j + 1) % n),
        c = a + n,
        d = b + n;
      if (!shut[i]) g > 0 ? B.tri(a, b, d) : B.tri(a, d, b);
      if (!shut[i + 1]) g > 0 ? B.tri(a, d, c) : B.tri(a, c, d);
    }
}
// ellipsoid in a sculptor's frame: x ahead, y left, z up. T turns that into [u, v, y]
function blob(L, T, c, r, o = {}) {
  const n = o.n || 12,
    m = o.m || 7,
    cp = Math.cos(o.pitch || 0),
    sp = Math.sin(o.pitch || 0),
    cy = Math.cos(o.yaw || 0),
    sy = Math.sin(o.yaw || 0),
    R = [];
  for (let i = 0; i <= m; i++) {
    const a = (i / m) * PI,
      q = [];
    for (let j = 0; j < n; j++) {
      const t = (j / n) * 2 * PI,
        k = o.mod ? o.mod(a, t, i, j) : 1,
        x = -Math.cos(a) * r[0] * k,
        y = Math.sin(a) * Math.cos(t) * r[1] * k,
        z = Math.sin(a) * Math.sin(t) * r[2] * k,
        x2 = x * cp - z * sp,
        z2 = x * sp + z * cp;
      q.push(T([c[0] + x2 * cy - y * sy, c[1] + x2 * sy + y * cy, c[2] + z2]));
    }
    R.push(q);
  }
  skin(L, R);
}
// rounded tube through points [x, y, z, radius] in the sculptor's frame
function limb(L, T, pts, n = 8) {
  const R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d),
      D = d.map((k) => k / l),
      s = Math.abs(D[2]) > 0.95 ? [0, 1, 0] : [-D[1], D[0], 0],
      sl = Math.hypot(...s),
      S = s.map((k) => k / sl),
      U = [D[1] * S[2] - D[2] * S[1], D[2] * S[0] - D[0] * S[2], D[0] * S[1] - D[1] * S[0]],
      ring = (r, e) => Array.from({ length: n }, (_, j) => {
        const c = Math.cos((j / n) * 2 * PI) * r,
          z = Math.sin((j / n) * 2 * PI) * r;
        return T([0, 1, 2].map((k) => p[k] + D[k] * e + S[k] * c + U[k] * z));
      });
    if (i === 0) R.push(ring(0, -p[3] * 0.4));
    R.push(ring(p[3], 0));
    if (i === pts.length - 1) R.push(ring(p[3] * 0.75, p[3] * 0.35), ring(0, p[3] * 0.6));
  });
  skin(L, R);
}

// robed standing figure, h tall, looking towards the local heading `to`
function robed(L, u, v, y, h, to, k = 0) {
  const c = Math.cos(to),
    s = Math.sin(to),
    T = ([x, w, z]) => [u + (x * c - w * s) * h, v + (x * s + w * c) * h, y + z * h];
  L.box(u, v, h * 0.36, h * 0.3, y - 0.02, y + h * 0.05, to);
  const row = (z, a, b, x = 0) =>
    Array.from({ length: 8 }, (_, j) => {
      const t = (j / 8) * 2 * PI,
        f = 1 + (z < 0.5 ? 0.1 * (j % 2 ? 1 : -1) : 0);
      return T([x + Math.cos(t) * a * f, Math.sin(t) * b * f, z]);
    });
  skin(L, [row(0.05, 0.14, 0.17), row(0.25, 0.115, 0.145, 0.01), row(0.48, 0.1, 0.13), row(0.6, 0.085, 0.105), row(0.72, 0.095, 0.135), row(0.8, 0.075, 0.14), row(0.845, 0.04, 0.05), row(0.88, 0.035, 0.036)]);
  blob(L, T, [0.01, 0, 0.935], [0.056, 0.05, 0.068], { n: 8, m: 5 });
  const e = k % 2 ? 1 : -1;
  limb(L, T, [[0, 0.135 * e, 0.79, 0.036], [0.03, 0.18 * e, 0.62, 0.032], [0.13, 0.1 * e, 0.6, 0.026]], 6);
  limb(L, T, k % 3 ? [[0, -0.135 * e, 0.79, 0.036], [0.01, -0.185 * e, 0.62, 0.032], [0.05, -0.17 * e, 0.46, 0.026]] : [[0, -0.135 * e, 0.79, 0.036], [0.08, -0.17 * e, 0.66, 0.032], [0.1, -0.08 * e, 0.8, 0.026]], 6);
  if (k % 3 === 1) L.beam(T([0.12, 0.1 * e, 0.52]), T([0.15, 0.1 * e, 0.72]), h * 0.035);
}

// ---------- the library ----------
function library(L) {
  const R = dice(41);
  // ends of the front: two wings of engaged columns between the portico and the end pavilions
  for (const side of [-1, 1]) {
    const F = side < 0 ? line(L, [-47.5, FRONT], [-14, FRONT]) : line(L, [14, FRONT], [47.5, FRONT]),
      n = 8,
      w = F.l / n,
      holes = [];
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * w,
        byPortico = side < 0 ? i === n - 1 : i === 0;
      if (byPortico) holes.push({ c, w: 2.3, y0: 1.5, y1: 4.3, kind: 'round', solid: [150, 146, 136], d: 0.75 });
      else holes.push({ c, w: 1.35, y0: 1.7, y1: 3.7, lit: 0.4 });
      holes.push({ c, w: 2.25, y0: 5.95, y1: 11.3, kind: 'round', lit: 0.55 }, { c, w: 1.75, y0: 12.4, y1: 14.7, lit: 0.4 });
    }
    pierced(L, F, 0, ENT, 0.85, holes, 0.45, R);
    F.box(F.l / 2, F.l, -0.1, 0.3, TER - 0.1, TER + 0.55);
    F.box(F.l / 2, F.l, -0.1, 0.42, 4.5, 4.72, true);
    F.box(F.l / 2, F.l, -0.1, 0.34, 4.72, ORD);
    for (let i = 0; i <= n; i++) {
      const s = Math.min(F.l - 0.6, Math.max(0.6, i * w));
      for (let k = 0; k < 3; k++) F.box(s, 1.9, -0.05, 0.13, 1.42 + k * 1.02, 1.42 + k * 1.02 + 0.92);
      F.box(s, 1.45, -0.05, 0.84, 4.5, ORD + 0.02, true);
      engaged(L, F, s, 0.5, ORD, ENT);
    }
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * w;
      archivolt(L, F, c, 11.3 - 1.125, 1.125, 0.32, -0.05, 0.12, 7);
      F.box(c, 2.5, -0.05, 0.22, 5.62, 5.92, true);
      F.box(c, 2.3, -0.05, 0.2, 12.12, 12.38, true);
      F.box(c, 2.4, -0.05, 0.24, 14.78, 15.02, true);
    }
    entablature(L, F, ENT, TOP, 0.95, 0.84);
    balustrade(L, F.at(0.3, -0.1), F.at(F.l - 0.3, -0.1), TOP + 0.05, 1.3, 0.72);
    // wall fountain in the niche beside the portico
    const c = side < 0 ? F.l - w / 2 : w / 2,
      [fu, fv] = F.at(c, 0.15);
    marble(L, 0.5);
    archivolt(L, F, c, 4.3 - 1.15, 1.15, 0.2, -0.05, 0.16, 10);
    L.box(fu, fv, 1.2, 0.7, TER, 1.75);
    robed(L, fu, fv, 1.75, 2.15, -PI / 2, side < 0 ? 1 : 2);
    L.lathe(...F.at(c, 0.3), [[TER, 0.9], [TER + 0.15, 0.9], [TER + 0.25, 0.6], [TER + 0.5, 1.2], [TER + 0.72, 1.45], [TER + 0.78, 1.45], [TER + 0.78, 1.25], [TER + 0.6, 1.1]], 12, { arc: F.arc });
    L.mat('trim', [120, 140, 150]).flat(L.ring(...F.at(c, 0.3), 1.2, 12), TER + 0.68, 'same');

    // end pavilion with a great arched window between paired columns, under a pediment
    const P = side < 0 ? line(L, [-HALF, FRONT - 1.4], [-47.5, FRONT - 1.4]) : line(L, [47.5, FRONT - 1.4], [HALF, FRONT - 1.4]),
      m = P.l / 2;
    pierced(L, P, 0, ENT, 1.2, [{ c: m, w: 1.7, y0: 1.7, y1: 3.8 }, { c: m, w: 4.3, y0: 5.9, y1: 13.6, kind: 'round', n: 14, lit: 1, warm: [84, 64, 38], d: 0.95 }], 0.5, R);
    L.prism([P.a, P.at(P.l), P.at(P.l, -1.5), P.at(0, -1.5)], 0, TOP, { roof: false });
    P.box(m, P.l + 0.5, -0.2, 0.3, TER - 0.1, TER + 0.55);
    P.box(m, P.l + 0.3, -0.2, 0.42, 4.5, 4.72, true);
    P.box(m, P.l + 0.2, -0.2, 0.34, 4.72, ORD);
    archivolt(L, P, m, 13.6 - 2.15, 2.15, 0.5, -0.05, 0.2, 14);
    for (const s of [1.05, 2.75, P.l - 2.75, P.l - 1.05]) {
      P.box(s, 1.45, -0.05, 1.3, TER, ORD + 0.02);
      corinthian(L, ...P.at(s, 0.6), 0.5, ORD + 0.02, ENT, false);
    }
    P.box(m, P.l, -0.2, 1.05, ENT, TOP - 0.8, true);
    entablature(L, P, ENT, TOP, 0.75, 0.84, 0.3, 1);
    const f0 = P.at(-0.9, 1.05),
      f1 = P.at(P.l + 0.9, 1.05),
      gl = P.l + 1.8;
    L.slab(f0, f1, 2.6, [[0.4, TOP], [gl - 0.4, TOP], [gl / 2, TOP + 3.05]]);
    for (const e of [0, 1]) {
      const g = (s, y, o) => [...P.at(e ? P.l + 0.9 - s : s - 0.9, o), y];
      for (const o of [1.15, 1.5]) L.beam(g(-0.2, TOP + 0.08, o), g(gl / 2, TOP + 3.36, o), 0.26);
    }
    // reclining figures in the pediment
    const T = ([x, y, z]) => [...P.at(m + x, 1.15 + y), TOP + z];
    marble(L, 0.4);
    for (const e of [-1, 1]) {
      blob(L, T, [e * 0.75, 0, 0.95], [0.34, 0.3, 0.62], { n: 8, m: 5, pitch: e * 0.35 });
      blob(L, T, [e * 0.55, 0.1, 1.72], [0.2, 0.2, 0.24], { n: 8, m: 5 });
      limb(L, T, [[e * 0.8, 0.1, 0.5, 0.25], [e * 1.7, 0.2, 0.62, 0.2], [e * 2.6, 0.12, 0.28, 0.13]], 7);
      limb(L, T, [[e * 0.8, 0.1, 1.3, 0.13], [e * 1.35, 0.2, 0.95, 0.11], [e * 1.6, 0.15, 0.5, 0.09]], 6);
    }
    P.box(m, 0.5, 0.95, 1.3, TOP + 0.1, TOP + 2.1);
    marble(L, 0.3);
    balustrade(L, P.at(side < 0 ? 0.2 : P.l - 0.2, -0.4), side < 0 ? [-HALF + 0.2, FRONT + 6] : [HALF - 0.2, FRONT + 6], TOP + 0.05, 1.3, 0.72);
  }
  portico(L, R);
  sides(L, R);
  rear(L, R);
  roofs(L);
}

function portico(L, R) {
  const F = line(L, [-14, -43.4], [14, -43.4]),
    C = [5.4, 14, 22.6];
  marble(L, 0.35, PAVE);
  L.prism([[-14, -45.6], [14, -45.6], [14, FRONT], [-14, FRONT]], -0.4, POR, { roof: 'same' });
  // three deep barrel-vaulted arches, with the doors at the back of them
  pierced(L, F, POR, ENT, 4.4, C.map((c) => ({ c, w: 5.1, y0: POR + 0.02, y1: 14, kind: 'round', n: 20, open: true })), 0.6, R);
  for (const e of [-1, 1]) {
    const S = e < 0 ? line(L, [-14, FRONT + 0.4], [-14, -43.4]) : line(L, [14, -43.4], [14, FRONT + 0.4]);
    L.quad([...S.a, POR], [...S.b, POR], [...S.b, ENT], [...S.a, ENT]);
    for (const c of [0.75, S.l - 0.75]) S.box(c, 1.1, -0.05, 0.25, POR, ENT);
  }
  const D = line(L, [-14, -39.1], [14, -39.1]);
  marble(L, 0.35, SHADE);
  C.forEach((c, i) => {
    L.slab(D.at(0), D.at(D.l), 0, [[c - 2.7, POR], [c + 2.7, POR], [c + 2.7, 14.4], [c - 2.7, 14.4]], [], { back: false });
  });
  C.forEach((c, i) => {
    // doorway: marble frame, bronze doors, a lit lunette over it
    marble(L, 0.4);
    D.box(c, 3.9, 0, 0.32, POR, 9.35);
    D.box(c, 4.3, 0, 0.55, 9.0, 9.5, true);
    L.mat('glow', [104, 72, 38]);
    D.box(c, 2.9, 0.3, 0.38, POR + 0.05, 8.7);
    L.mat('metal', BRONZE);
    for (const e of [-1, 0, 1]) D.box(c + e * 1.4, 0.16, 0.38, 0.5, POR + 0.02, 8.7);
    D.box(c, 2.9, 0.38, 0.5, 6.7, 6.95, true);
    D.box(c, 2.9, 0.38, 0.46, POR + 0.02, 4.5);
    for (const e of [-0.7, 0.7]) L.beam([...D.at(c + e, 0.42), 4.4], [...D.at(c + e, 0.42), 8.7], 0.04);
    L.mat('glow', [96, 68, 36]);
    const hole = L.opening(c, 3.5, 10, 13.4, 'round', 10);
    L.slab(D.at(0, 0.05), D.at(D.l, 0.05), 0, hole, [], { back: false });
    L.mat('metal', BRONZE);
    for (const e of [-0.9, 0, 0.9]) L.beam([...D.at(c + e, 0.1), 10], [...D.at(c + e, 0.1), 13.2 - Math.abs(e) * 0.3], 0.06);
    L.beam([...D.at(c - 1.75, 0.1), 11.6], [...D.at(c + 1.75, 0.1), 11.6], 0.06);
    // bronze lantern hanging in the arch
    const [u, v] = F.at(c, -1.6);
    L.beam([u, v, 13.9], [u, v, 10.9], 0.03);
    L.cyl(u, v, 0.2, 10.75, 11, 8, 0.05);
    L.lathe(u, v, [[8.9, 0.02], [9.15, 0.3], [9.25, 0.42]], 8);
    L.mat('glow', [230, 170, 95]);
    L.lathe(u, v, [[9.25, 0.36], [10.6, 0.42], [10.75, 0.2]], 8);
    L.mat('metal', BRONZE);
    for (let k = 0; k < 6; k++) L.beam([u + Math.cos(k * 1.047) * 0.4, v + Math.sin(k * 1.047) * 0.4, 9.2], [u + Math.cos(k * 1.047) * 0.45, v + Math.sin(k * 1.047) * 0.45, 10.7], 0.025);
    marble(L, 0.6);
    archivolt(L, F, c, 14 - 2.55, 2.55, 0.5, -0.05, 0.16, 18);
    L.light(u, v - 3, 9, [0.55, 0.4, 0.22]);
  });
  // the great columns: pairs between the arches, one at each end
  marble(L, 0.72);
  for (const [u, w] of [[-12.35, 1.75], [-4.3, 3.45], [4.3, 3.45], [12.35, 1.75]]) {
    L.box(u, -44.55, w + 0.2, 1.95, POR, POR + 0.4);
    L.box(u, -44.5, w, 1.75, POR + 0.4, 5.3);
    L.box(u, -44.5, w + 0.2, 1.95, 5.3, 5.55, 0, true);
    for (const e of w > 2 ? [-0.86, 0.86] : [0]) corinthian(L, u + e, -44.5, 0.6, 5.55, ENT);
    const Q = line(L, [u - w / 2 + 0.05, -43.4], [u + w / 2 - 0.05, -43.4]);
    Q.box(Q.l / 2, Q.l, -0.2, 1.7, ENT, TOP - 0.6, true);
    entablature(L, Q, ENT, TOP, 0.75, 0, 0.12, 1.65);
    for (const e of w > 2 ? [-0.86, 0.86] : [0]) robed(L, u + e, -44.55, TOP, 3.35, -PI / 2 + e * 0.12, Math.round(u + e + 20));
  }
  entablature(L, F, ENT, TOP, 0.95, 0.84);
  for (const e of [-1, 1]) {
    const S = e < 0 ? line(L, [-14, FRONT], [-14, -43.4]) : line(L, [14, -43.4], [14, FRONT]);
    entablature(L, S, ENT, TOP, 0.95, 0.84);
  }
  // attic with three inscribed panels
  marble(L, 0.55);
  marble(L, 0.28, WALL);
  L.prism([[-13.7, -43.1], [13.7, -43.1], [13.7, -26], [-13.7, -26]], TOP, 23.7, { roof: 'same' });
  L.prism([[-21.5, FRONT + 1.2], [21.5, FRONT + 1.2], [21.5, -13], [-21.5, -13]], TOP - 0.2, 21.4, { roof: [150, 146, 138] });
  marble(L, 0.55);
  const A = line(L, [-13.7, -43.1], [13.7, -43.1]);
  A.box(A.l / 2, A.l + 0.3, -0.2, 0.16, TOP, TOP + 0.5);
  A.box(A.l / 2, A.l + 0.5, -17.3, 0.25, 23.05, 23.3, true);
  A.box(A.l / 2, A.l + 1.1, -17.5, 0.55, 23.3, 23.72, true);
  A.box(A.l / 2, A.l - 2, -1.2, -0.2, 23.7, 24.5);
  ['THE LENOX LIBRARY', 'THE ASTOR LIBRARY', 'THE TILDEN TRUST'].forEach((t, i) => {
    const c = A.l / 2 + (i - 1) * 8.6;
    marble(L, 0.55);
    for (const y of [19.35, 22.45]) L.beam([...A.at(c - 2.55, 0.06), y], [...A.at(c + 2.55, 0.06), y], 0.09);
    for (const e of [-2.55, 2.55]) L.beam([...A.at(c + e, 0.06), 19.35], [...A.at(c + e, 0.06), 22.45], 0.09);
    L.mat('stone', [112, 104, 92]);
    const w = t.split(' '),
      rows = [w.slice(0, 2).join(' '), w[2]];
    rows.forEach((s, k) => carve(L, A, s, c - L.textWidth(s, 0.62) / 2, 21.2 - k * 1.1, 0.62, 0.09));
  });
}

// flat letters on a wall, from the toolkit's stroke font
function carve(L, F, text, s, y, h, w) {
  const k = h / 6;
  for (const ch of text) {
    for (const st of (FONT[ch] || '').split('|'))
      for (let i = 0; i + 3 < st.length; i += 2) {
        let a = [+st[i] * k, +st[i + 1] * k],
          b = [+st[i + 2] * k, +st[i + 3] * k];
        if (a[0] > b[0]) [a, b] = [b, a];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          x = ((b[0] - a[0]) / l) * (w / 2),
          z = ((b[1] - a[1]) / l) * (w / 2),
          p = (q, e, g) => [...F.at(s + q[0] + x * e - z * g, 0.04), y + q[1] + z * e + x * g];
        L.quad(p(a, -1, -1), p(b, 1, -1), p(b, 1, 1), p(a, -1, 1));
      }
    s += k * 5.6;
  }
}

// the 42nd Street and 40th Street walls
function sides(L, R) {
  for (const e of [1, -1]) {
    const F = e > 0 ? line(L, [HALF, FRONT], [HALF, REAR]) : line(L, [-HALF, REAR], [-HALF, FRONT]),
      n = 13,
      w = F.l / n,
      holes = [];
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * w;
      if (i === 6 && e > 0) holes.push({ c, w: 2.4, y0: 0.05, y1: 4, lit: 1, warm: [110, 76, 40] });
      else holes.push({ c, w: 1.5, y0: 1.5, y1: 3.7, lit: 0.4 });
      holes.push({ c, w: 2.4, y0: 5.95, y1: 11.3, kind: 'round', lit: 0.5, n: 8 }, { c, w: 1.8, y0: 12.4, y1: 14.7, lit: 0.4 });
    }
    pierced(L, F, -0.5, ENT, 0.8, holes, 0.2, R);
    F.box(F.l / 2, F.l, -0.1, 0.3, -0.6, 0.9);
    if (e > 0) {
      const c = 6.5 * w;
      F.box(c, 4.4, 0, 0.9, 4.15, 4.9, true);
      for (const s of [-1.7, 1.7]) F.box(c + s, 0.6, 0, 0.7, -0.5, 4.15);
      L.light(...F.at(c, 3), 7, [0.4, 0.3, 0.17]);
      for (const s of [-2.6, 2.6]) lampPost(L, ...F.at(c + s, 1.6), 0, 3);
      marble(L, 0.2);
    }
    F.box(F.l / 2, F.l, -0.1, 0.4, 4.5, ORD);
    for (let i = 0; i <= n; i++) {
      const s = Math.min(F.l - 0.65, Math.max(0.65, i * w));
      F.box(s, 1.1, -0.05, 0.34, ORD, ENT - 0.9);
      F.box(s, 1.3, -0.05, 0.5, ENT - 0.9, ENT, true);
    }
    for (let i = 0; i < n; i++) {
      archivolt(L, F, (i + 0.5) * w, 11.3 - 1.2, 1.2, 0.3, -0.05, 0.12, 6);
      F.box((i + 0.5) * w, 2.3, -0.05, 0.22, 14.78, 15.02, true);
    }
    entablature(L, F, ENT, TOP, 0.95, 0);
    F.box(F.l / 2, F.l, -0.5, -0.1, TOP, TOP + 1.3);
  }
}

// the park front: tall slots that light the book stacks, under the nine arched windows of the main reading room
function rear(L, R) {
  const W = 48.7;
  for (const e of [1, -1]) {
    const F = e > 0 ? line(L, [HALF, REAR], [W, REAR]) : line(L, [-W, REAR], [-HALF, REAR]),
      holes = [];
    for (const c of [2.9, 7.6]) holes.push({ c, w: 1.4, y0: 1.2, y1: 3.4, lit: 0.4 }, { c, w: 2.2, y0: 5.9, y1: 11.3, kind: 'round', lit: 0.5 }, { c, w: 1.7, y0: 12.4, y1: 14.7, lit: 0.4 });
    pierced(L, F, -1, ENT, 0.8, holes, 0.25, R);
    F.box(F.l / 2, F.l, -0.1, 0.4, 4.5, ORD);
    for (const s of [0.6, 5.25, F.l - 0.6]) F.box(s, 1.1, -0.05, 0.34, ORD, ENT);
    entablature(L, F, ENT, TOP, 0.95, 0.84);
    F.box(F.l / 2, F.l, -0.5, -0.1, TOP, TOP + 1.3);
  }
  const F = line(L, [W, REAR + 0.7], [-W, REAR + 0.7]),
    n = 9,
    m = 2.6,
    w = (F.l - m * 2) / n,
    holes = [],
    slots = [];
  for (let i = 0; i < n; i++) {
    const c = m + (i + 0.5) * w;
    holes.push({ c, w: 5.7, y0: 20.3, y1: 27.6, kind: 'round', n: 16, lit: 1, warm: [104, 78, 46], d: 0.9 });
    for (let k = -2; k <= 2; k++) {
      slots.push(c + k * 1.78);
      holes.push({ c: c + k * 1.78, w: 0.86, y0: 3, y1: 17.9, lit: 0.16, warm: [66, 47, 26], bare: true, d: 0.6 });
    }
  }
  pierced(L, F, -1, 28.2, 1.1, holes, 0.4, R);
  // the seven stack floors show as thin bronze bands across each slot
  L.mat('metal', [84, 80, 70]);
  for (const c of slots)
    for (let k = 1; k < 7; k++) {
      const y = 3 + (14.9 * k) / 7;
      L.quad([...F.at(c - 0.43, -0.5), y - 0.13], [...F.at(c + 0.43, -0.5), y - 0.13], [...F.at(c + 0.43, -0.5), y + 0.13], [...F.at(c - 0.43, -0.5), y + 0.13]);
    }
  marble(L, 0.4);
  F.box(F.l / 2, F.l + 0.3, -0.1, 0.3, -1, 1.6);
  F.box(F.l / 2, F.l + 0.2, -0.1, 0.22, 2.4, 2.85);
  F.box(F.l / 2, F.l + 0.4, -0.1, 0.45, 18.7, 19.3, true);
  for (let i = 0; i <= n; i++) {
    const s = m + i * w;
    F.box(s, 1.35, -0.05, 0.2, 2.85, 18.7);
    F.box(s, 1.9, -0.05, 0.3, 19.3, 28.2);
  }
  for (let i = 0; i < n; i++) archivolt(L, F, m + (i + 0.5) * w, 27.6 - 2.85, 2.85, 0.45, -0.05, 0.16, 16);
  entablature(L, F, 28.2, 30.2, 0.85, 1.1);
  // returns down the sides of the reading room block
  for (const e of [1, -1]) {
    const S = e > 0 ? line(L, [W, REAR - 0.4], [W, REAR + 0.7]) : line(L, [-W, REAR + 0.7], [-W, REAR - 0.4]);
    L.quad([...S.a, -1], [...S.b, -1], [...S.b, 30.2], [...S.a, 30.2]);
  }
}

function roofs(L) {
  const W = 48.7;
  // reading room block above the courts
  L.facade('civic', SHADE, { flood: 0.15 });
  L.prism([[-W, 11.2], [W, 11.2], [W, REAR - 0.3], [-W, REAR - 0.3]], 14, 29, { roof: false, base: 0 });
  marble(L, 0.15, SHADE);
  L.prism([[-W - 0.4, 10.8], [W + 0.4, 10.8], [W + 0.4, REAR + 0.2], [-W - 0.4, REAR + 0.2]], 29, 30.2, { roof: 'same', bottom: true });
  // central hall running from the portico to the reading room, a gable to the avenue
  L.prism([[-15.3, -25.6], [15.3, -25.6], [15.3, 11], [-15.3, 11]], TOP - 1, 28.6, { roof: false });
  L.prism([[-15.8, -26.1], [15.8, -26.1], [15.8, 11], [-15.8, 11]], 28.6, 29.4, { roof: 'same', bottom: true });
  L.slab([-15.6, -26], [15.6, -26], 0.6, [[0.2, 29.4], [31, 29.4], [15.6, 34.6]]);
  for (const e of [-1, 1]) L.beam([e * 16, -26, 29.45], [0, -26, 34.75], 0.35);
  // courts: two light wells, four walls each
  for (const e of [-1, 1]) {
    const a = e < 0 ? -39 : 15.3,
      b = e < 0 ? -15.3 : 39,
      q = [[a, -13], [a, 11.2], [b, 11.2], [b, -13]];
    L.facade('civic', SHADE);
    L.B.base = 0;
    L.B.top = TOP;
    for (let i = 0; i < 4; i++) L.quad([...q[i], 5], [...q[(i + 1) % 4], 5], [...q[(i + 1) % 4], TOP], [...q[i], TOP]);
    L.mat('concrete', [140, 138, 132]).flat([[a, -13], [b, -13], [b, 11.2], [a, 11.2]], 5, 'same');
  }
  // decks and low hipped roofs
  L.mat('concrete', [138, 132, 122]);
  L.flat([[-HALF, FRONT], [HALF, FRONT], [HALF, -13], [-HALF, -13]], TOP - 0.1, 'same');
  for (const e of [-1, 1]) {
    L.flat([[e * 39, -13], [e * HALF, -13], [e * HALF, REAR], [e * 39, REAR]], TOP - 0.1, 'same');
    L.flat([[e * HALF, FRONT - 1.4], [e * 47.5, FRONT - 1.4], [e * 47.5, FRONT], [e * HALF, FRONT]], TOP - 0.1, 'same');
  }
  L.mat('slate', ROOF);
  L.gable(0, 26, W * 2 + 0.6, 30.6, 30.2, 35.4, 0, 0.32);
  L.gable(0, -7.2, 37.5, 31.4, 29.4, 34.6, PI / 2, 0);
  for (const e of [-1, 1]) {
    L.gable(e * 37.2, -25.4, 41, 22.6, TOP, 22.4, 0, 0.55);
    L.gable(e * 53.7, 14, 53, 9, TOP, 20.8, PI / 2, 0.2);
  }
  // copper ridges
  L.mat('trim', [112, 138, 122]);
  L.beam([-W + 7, 26, 35.4], [W - 7, 26, 35.4], 0.22);
  L.beam([0, -25.4, 34.65], [0, 11, 34.65], 0.2);
}

// ---------- Fifth Avenue terrace, steps and lions ----------
function frontTerrace(L) {
  const E = 57;
  marble(L, 0, PAVE);
  L.prism([[-E, -61], [E, -61], [E, FRONT + 0.2], [-E, FRONT + 0.2]], -0.7, TER, { roof: 'same' });
  marble(L, 0.2);
  for (const e of [-1, 1]) {
    const a = e < 0 ? [-E, -61] : [17.6, -61],
      b = e < 0 ? [-17.6, -61] : [E, -61];
    balustrade(L, a, b, TER, 0.95, 0.52);
    balustrade(L, [e * E, -60.6], [e * E, -41], TER, 0.95, 0.52);
    line(L, a, b).box((E - 17.6) / 2, E - 17.4, -0.1, 0.18, TER - 0.22, TER + 0.02, true);
  }
  // broad steps from the sidewalk, then the main flight up to the portico
  marble(L, 0.25, SHADE);
  L.stairs([0, -65.6], [0, -61], 28.6, -0.1, TER, 6);
  L.stairs([0, -53.4], [0, -45.6], 28, TER, POR, 16);
  for (const e of [-1, 1]) {
    marble(L, 0.4);
    // stepped cheek blocks with urns
    L.box(e * 15.3, -47.6, 2.7, 4.4, TER, POR + 0.5);
    L.box(e * 15.3, -47.6, 3, 4.7, POR + 0.5, POR + 0.8, 0, true);
    L.box(e * 15.3, -51.7, 2.7, 3.8, TER, 2.1);
    L.box(e * 15.3, -51.7, 3, 4.1, 2.1, 2.4, 0, true);
    L.lathe(e * 15.3, -51.7, [[2.4, 0.62], [2.55, 0.62], [2.62, 0.3], [2.85, 0.24], [3, 0.4], [3.3, 0.74], [3.75, 0.86], [4.2, 0.72], [4.4, 0.66], [4.55, 0.9], [4.65, 0.92], [4.65, 0.76], [4.5, 0.6]], 16);
    for (const g of [0, PI]) L.rod([e * 15.3 + Math.cos(g) * 0.7, -51.7, 3.4], [e * 15.3 + Math.cos(g) * 1.0, -51.7, 4.2], 0.07, 6);
    // the lions: Patience to the south, Fortitude to the north
    lion(L, e * 16, -63.2, 1);
    // flagpoles on bronze bases
    flagpole(L, e * 45, -57);
    for (const u of [20.5, 38]) lampPost(L, e * u, -59.6, TER, 4.6, true);
    // clipped hedges in front of the terrace wall
    L.mat('awning', [42, 66, 38]);
    L.box(e * 38, -62.3, 34, 0.9, -0.6, 0.62);
  }
  L.light(0, -64, 16, [0.34, 0.27, 0.17]);
  for (const e of [-1, 1]) L.light(e * 17, -66, 7, [0.4, 0.32, 0.2]);
  L.light(0, -50, 14, [0.4, 0.31, 0.18]);
}

// Reclining marble lion looking out over the avenue, on its plinth. About 3.4 m long.
function lion(L, u0, v0) {
  const base = 1.72,
    k = 1.04,
    T = ([x, y, z]) => [u0 + y * k, v0 - x * k, base + z * k];
  L.mat('awning', [236, 225, 210], { flood: 0.14, tint: 'warm' }); // untextured, so it reads as smooth marble
  L.box(u0, v0, 2.6, 5.5, -0.5, 0.36);
  L.box(u0, v0, 2.4, 5.3, 0.36, 0.5);
  L.box(u0, v0, 2.1, 4.95, 0.5, 1.42);
  L.box(u0, v0, 2.28, 5.13, 1.42, 1.54, 0, true);
  L.box(u0, v0, 2.4, 5.25, 1.54, base, 0, true);
  marble(L, 0.45, LION);
  // barrel of the body, from rump to chest
  const ring = ([x, z, ry, rz]) =>
    Array.from({ length: 16 }, (_, j) => {
      const t = (j / 16) * 2 * PI,
        c = Math.cos(t),
        s = Math.sin(t);
      return T([x, Math.sign(c) * Math.pow(Math.abs(c), 0.85) * ry, Math.max(0, z + s * rz)]);
    });
  skin(L, [[-1.86, 0.5, 0, 0], [-1.82, 0.5, 0.2, 0.2], [-1.66, 0.5, 0.42, 0.4], [-1.35, 0.5, 0.52, 0.53], [-0.95, 0.5, 0.52, 0.55], [-0.5, 0.46, 0.46, 0.49], [-0.1, 0.48, 0.47, 0.51], [0.3, 0.57, 0.52, 0.62], [0.65, 0.68, 0.52, 0.72], [0.95, 0.74, 0.46, 0.7], [1.14, 0.76, 0.32, 0.52], [1.24, 0.76, 0, 0]].map(ring));
  for (const s of [-1, 1]) {
    // haunch, folded hind leg and foot
    blob(L, T, [-0.98, s * 0.5, 0.47], [0.66, 0.27, 0.46], { n: 12, m: 7, pitch: -0.25 });
    blob(L, T, [-0.52, s * 0.63, 0.27], [0.34, 0.17, 0.25], { n: 10, m: 6, pitch: -0.35 });
    limb(L, T, [[-0.7, s * 0.74, 0.12, 0.12], [-0.25, s * 0.76, 0.11, 0.12], [0.02, s * 0.76, 0.11, 0.135]], 8);
    for (const t of [-0.075, 0, 0.075]) blob(L, T, [0.13, s * 0.76 + t, 0.075], [0.1, 0.045, 0.075], { n: 5, m: 4 });
    // shoulder, foreleg stretched out in front, paw with four toes
    blob(L, T, [0.62, s * 0.47, 0.66], [0.38, 0.23, 0.56], { n: 10, m: 6, pitch: 0.25 });
    limb(L, T, [[0.5, s * 0.56, 0.42, 0.24], [0.62, s * 0.56, 0.22, 0.215], [1.1, s * 0.52, 0.2, 0.185], [1.6, s * 0.47, 0.165, 0.155], [1.86, s * 0.46, 0.15, 0.165]], 8);
    blob(L, T, [2.0, s * 0.46, 0.15], [0.23, 0.19, 0.155], { n: 10, m: 6 });
    for (const t of [-0.135, -0.045, 0.045, 0.135]) blob(L, T, [2.15 - Math.abs(t) * 0.35, s * 0.46 + t, 0.095], [0.115, 0.05, 0.095], { n: 6, m: 4 });
  }
  // tail curling round the right flank to its tuft
  limb(L, T, [[-1.72, -0.1, 0.42, 0.1], [-1.92, -0.34, 0.2, 0.085], [-1.75, -0.76, 0.09, 0.075], [-1.2, -0.92, 0.08, 0.07], [-0.75, -0.94, 0.08, 0.075]], 7);
  blob(L, T, [-0.55, -0.94, 0.1], [0.24, 0.1, 0.1], { n: 8, m: 5 });
  // mane: overlapping shaggy layers from the chest to the crown
  const shag = (lobes, d) => (a, t, i, j) => 1 + (j % 2 ? d : -d) * Math.min(1, Math.sin(a) * 1.4) + (i % 2 ? 0.025 : -0.025);
  blob(L, T, [0.98, 0, 0.92], [0.4, 0.5, 0.62], { n: 20, m: 7, pitch: 0.12, mod: shag(13, 0.05) });
  blob(L, T, [0.86, 0, 1.38], [0.46, 0.58, 0.58], { n: 22, m: 8, pitch: 0.3, mod: shag(14, 0.06) });
  blob(L, T, [1.02, 0, 1.68], [0.32, 0.5, 0.52], { n: 20, m: 7, pitch: 0.12, mod: shag(13, 0.065) });
  // locks round the face
  for (let i = 0; i < 12; i++) {
    const a = -0.75 + (i / 11) * (PI + 1.5),
      c = Math.cos(a),
      s = Math.sin(a);
    limb(L, T, [[1.24, c * 0.33, 1.7 + s * 0.34, 0.07], [1.2, c * 0.46, 1.69 + s * 0.47, 0.075], [1.06, c * 0.56, 1.64 + s * 0.55, 0.045]], 4);
  }
  // beard
  for (const y of [-0.14, 0, 0.14]) limb(L, T, [[1.42, y, 1.42, 0.09], [1.4, y * 1.2, 1.24, 0.085], [1.3, y * 1.3, 1.04, 0.04]], 5);
  // head: skull, broad muzzle, chin, cheeks, brow, nose, ears
  blob(L, T, [1.26, 0, 1.74], [0.32, 0.3, 0.32], { n: 12, m: 7 });
  limb(L, T, [[1.42, 0, 1.86, 0.13], [1.62, 0, 1.76, 0.115], [1.72, 0, 1.7, 0.1]], 8);
  for (const s of [-1, 1]) {
    blob(L, T, [1.63, s * 0.085, 1.61], [0.17, 0.125, 0.11], { n: 10, m: 6 });
    blob(L, T, [1.36, s * 0.2, 1.6], [0.2, 0.13, 0.19], { n: 8, m: 5 });
    blob(L, T, [1.49, s * 0.145, 1.885], [0.1, 0.115, 0.055], { n: 8, m: 5, yaw: s * 0.35 });
    blob(L, T, [1.1, s * 0.34, 2.02], [0.07, 0.11, 0.12], { n: 8, m: 5 });
  }
  blob(L, T, [1.56, 0, 1.47], [0.17, 0.13, 0.085], { n: 10, m: 6 });
  L.mat('stone', [96, 84, 78]);
  blob(L, T, [1.785, 0, 1.7], [0.045, 0.085, 0.05], { n: 8, m: 4 });
  L.box(...T([1.7, 0, 0]).slice(0, 2), 0.2, 0.02, base + 1.545 * k, base + 1.565 * k);
  for (const s of [-1, 1]) blob(L, T, [1.555, s * 0.15, 1.8], [0.035, 0.05, 0.035], { n: 6, m: 4 });
  // the December wreath with its red bow
  const wr = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * 2 * PI,
      c = Math.cos(a),
      s = Math.sin(a),
      q = [];
    for (let j = 0; j < 6; j++) {
      const t = (j / 6) * 2 * PI,
        r = 0.6 + Math.cos(t) * (i % 2 ? 0.125 : 0.095),
        d = Math.sin(t) * (i % 2 ? 0.125 : 0.095);
      q.push(T([1.0 + d - s * r * 0.42, c * r, 1.18 + s * r * 0.8 + d * 0.4]));
    }
    wr.push(q);
  }
  L.mat('awning', [44, 88, 46]);
  skin(L, wr);
  L.mat('awning', [178, 26, 34]);
  const b = [1.36, 0, 0.78];
  blob(L, T, b, [0.07, 0.08, 0.08], { n: 6, m: 4 });
  for (const s of [-1, 1]) {
    blob(L, T, [b[0], s * 0.19, b[2] + 0.07], [0.05, 0.17, 0.1], { n: 8, m: 5 });
    L.beam(T([b[0], s * 0.04, b[2]]), T([b[0] + 0.02, s * 0.16, b[2] - 0.4]), 0.045);
  }
}

function flagpole(L, u, v) {
  marble(L, 0.2);
  L.box(u, v, 3.2, 3.2, TER, TER + 0.3);
  L.box(u, v, 2.3, 2.3, TER + 0.3, TER + 0.85);
  L.mat('metal', BRONZE);
  const y = TER + 0.85;
  L.lathe(u, v, [[y, 1.05], [y + 0.25, 0.95], [y + 0.9, 0.62], [y + 1.1, 0.78], [y + 1.4, 0.48], [y + 2.6, 0.4], [y + 3, 0.16]], 10);
  for (let i = 0; i < 4; i++) L.box(u + Math.cos(i * 1.571 + 0.785) * 1.05, v + Math.sin(i * 1.571 + 0.785) * 1.05, 0.5, 0.36, y, y + 0.32, i * 1.571 + 0.785);
  L.mat('trim', [214, 212, 204]);
  L.rod([u, v, y + 2.9], [u, v, 25], 0.13, 8, 0.07);
  L.mat('metal', [190, 150, 60]);
  L.lathe(u, v, [[24.95, 0.05], [25.15, 0.2], [25.35, 0.01]], 6);
  // flag hanging in light air, blowing north
  const X = 5.4,
    H = 3.1,
    P = (x, z) => [u + 0.1 + x * 0.94, v + Math.sin(x * 1.5 + u) * 0.22 * Math.min(1, x), 24.7 - H + z - x * 0.16];
  const cloth = (x0, x1, z0, z1, n) => {
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n,
        b = x0 + ((x1 - x0) * (i + 1)) / n;
      L.quad(P(a, z0), P(b, z0), P(b, z1), P(a, z1));
      L.quad(P(b, z0), P(a, z0), P(a, z1), P(b, z1));
    }
  };
  for (let i = 0; i < 13; i++) {
    L.mat('awning', i % 2 ? [224, 220, 210] : [168, 30, 42]);
    cloth(i > 5 ? X * 0.4 : 0, X, (H * i) / 13, (H * (i + 1)) / 13, 2);
  }
  L.mat('awning', [36, 44, 92]);
  cloth(0, X * 0.4, (H * 6) / 13, H, 2);
}

// cast lamp standard with a globe lantern, ornate foot and a pair of scrolls under the lantern
function lampPost(L, u, v, y, h = 4.2, gold) {
  L.mat('metal', gold ? BRONZE : IRON);
  L.box(u, v, 0.56, 0.56, y - 0.25, y + 0.14);
  L.lathe(u, v, [[y + 0.14, 0.27], [y + 0.32, 0.25], [y + 0.82, 0.12], [y + 0.94, 0.17], [y + h - 0.9, 0.06], [y + h - 0.52, 0.2]], 6);
  for (const e of [-1, 1]) {
    stick(L, [u, v + e * 0.06, y + h - 1.15], [u, v + e * 0.3, y + h - 0.86], 0.03);
    stick(L, [u, v + e * 0.3, y + h - 0.86], [u, v + e * 0.17, y + h - 0.56], 0.03);
  }
  L.lathe(u, v, [[y + h + 0.06, 0.28], [y + h + 0.22, 0.13], [y + h + 0.44, 0.01]], 6);
  L.mat('glow', [255, 206, 136]);
  L.lathe(u, v, [[y + h - 0.52, 0.14], [y + h - 0.3, 0.27], [y + h + 0.06, 0.21]], 7);
  L.bead(u, v, y + h - 0.2);
  L.light(u, v, 9, [0.5, 0.38, 0.22]);
}

// ---------- Bryant Park ----------
const FOUNT = [-0.3, 179.5];
function park(L) {
  const R = dice(1884),
    g = (u, v) => L.ground(u, v);
  // raised planting along 40th Street, where the map has the library's southern strips
  {
    marble(L, 0.1, SHADE);
    const q = [[-67, FRONT], [-HALF - 0.05, FRONT], [-HALF - 0.05, REAR], [-67, REAR]];
    L.prism(q, -1, 1.1, { roof: 'same' });
    const T = line(L, [-67, REAR], [-67, FRONT]);
    T.box(T.l / 2, T.l, -0.4, 0, 1.1, 1.75);
    T.box(T.l / 2, T.l + 0.2, -0.5, 0.1, 1.75, 1.92, true);
    for (const v of [REAR - 0.2, FRONT + 0.2]) L.box(-63.2, v, 7.4, 0.4, 1.1, 1.85);
    L.mat('awning', [44, 68, 40]);
    for (let i = 0; i < 6; i++) L.box(-65, -31.5 + i * 13.4, 1.6, 11.6, 1.1, 2);
    L.mat('awning', [56, 84, 44]);
    L.box(-61.4, 1.9, 2.6, 76, 1.1, 1.22);
  }
  memorial(L);
  restaurant(L);

  // gravel edge round the lawn
  L.mat('concrete', [186, 170, 140]);
  const drape = (u0, v0, u1, v1) => {
    const n = Math.ceil((v1 - v0) / 4.4);
    for (let i = 0; i < n; i++) {
      const a = v0 + ((v1 - v0) * i) / n,
        b = v0 + ((v1 - v0) * (i + 1)) / n,
        p = (u, v) => [u, v, g(u, v) + 0.05];
      L.quad(p(u0, a), p(u1, a), p(u1, b), p(u0, b));
    }
  };
  drape(27.3, 84.4, 31.1, 172);
  drape(-31.1, 84.4, -27.9, 172);
  for (let u = -31; u < 31; u += 6.2) drape(u, 81.1, u + 6.2, 84.3);

  // two rows of lamps and rows of green chairs and tables
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) lampPost(L, e * 31.7, 88.5 + i * 15.6, g(e * 31.7, 88.5 + i * 15.6), 4.3);
  for (const e of [-1, 1]) for (const v of [81.6]) lampPost(L, e * 16.5, v, g(e * 16.5, v), 4.3);
  const seat = (u, v, to) => chair(L, u, v, g(u, v) + 0.05, to);
  for (const e of [-1, 1]) {
    // facing the lawn
    for (let v = 86; v < 170; v += 2.6) if (R() < 0.86) seat(e * (28.35 + R() * 0.35), v + R() * 0.5, (e > 0 ? PI : 0) + (R() - 0.5) * 0.9);
    // tables with a pair of chairs under the trees
    for (let v = 91; v < 168; v += 6.4) {
      if (Math.abs(((v - 88.5) % 15.6) - 0) < 1.1) v += 1.4;
      const u = e * (30.25 + R() * 0.2),
        w = v + R() * 0.8,
        t = R() * 0.6 - 0.3;
      table(L, u, w, g(u, w) + 0.05);
      seat(u + Math.sin(t) * 0.75, w - 0.78, PI / 2 + (R() - 0.5) * 0.7);
      if (R() < 0.9) seat(u - Math.sin(t) * 0.75, w + 0.78, -PI / 2 + (R() - 0.5) * 0.7);
    }
  }
  for (let u = -24; u <= 24; u += 4) {
    if (Math.abs(u) < 3) continue;
    const w = 82.9 + R() * 0.4;
    table(L, u, w, g(u, w) + 0.05);
    seat(u - 0.8, w + R() * 0.3, (R() - 0.5) * 0.8);
    seat(u + 0.8, w + R() * 0.3, PI + (R() - 0.5) * 0.8);
  }
  // a few round the fountain
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * PI + 0.12,
      r = 10.2 + R() * 0.8,
      u = FOUNT[0] + Math.cos(a) * r,
      v = FOUNT[1] + Math.sin(a) * r;
    if (Math.abs(Math.cos(a)) < 0.25 || v < 171.5) continue;
    seat(u, v, a + PI + (R() - 0.5) * 0.6);
  }

  // balustrade between the library's upper terrace and the lawn, open in the middle and at the sides
  marble(L, 0.12, SHADE);
  for (const e of [-1, 1]) balustrade(L, [e * 6.5, 76.4], [e * 15.2, 76.4], g(e * 6.5, 76.4), 0.95, 0.5, g(e * 15.2, 76.4));
  for (const e of [-1, 1]) balustrade(L, [e * 19.5, 78.9], [e * 36.5, 78.9], g(e * 19.5, 78.9), 0.95, 0.5, g(e * 36.5, 78.9));
  for (const e of [-1, 1]) L.lathe(e * 6.5, 76.4, [[g(e * 6.5, 76.4) + 0.95, 0.2], [g(0, 76.4) + 1.1, 0.12], [g(0, 76.4) + 1.35, 0.42], [g(0, 76.4) + 1.6, 0.5], [g(0, 76.4) + 1.6, 0.4], [g(0, 76.4) + 1.5, 0]], 10);

  fountain(L);
  rink(L);
  // glass-fronted holiday stalls: by the rink and along both sides of the fountain
  const S = [[20.6, 148.4, PI], [20.6, 152.4, PI], [-24.4, 149.6, 0], [-24.4, 153.6, 0]];
  for (const e of [-1, 1]) for (const v of [175.6, 179.6]) S.push([e * 16.4, v, e > 0 ? PI : 0]);
  S.forEach(([u, v, to], i) => stall(L, u, v, to, i));
}

// folding bistro chair, 0.8 m tall, facing the local heading `to`
function chair(L, u, v, y, to) {
  const c = Math.cos(to),
    s = Math.sin(to),
    p = (x, w, z) => [u + x * c - w * s, v + x * s + w * c, y + z];
  L.mat('trim', GREEN);
  for (const w of [-0.19, 0.19]) {
    stick(L, p(0.2, w, 0), p(-0.24, w, 0.82), 0.015);
    stick(L, p(-0.2, w, 0), p(0.18, w, 0.45), 0.015);
  }
  L.quad(p(-0.2, -0.2, 0.46), p(0.2, -0.2, 0.46), p(0.2, 0.2, 0.46), p(-0.2, 0.2, 0.46));
  L.quad(p(0.2, -0.2, 0.42), p(0.2, 0.2, 0.42), p(0.2, 0.2, 0.46), p(0.2, -0.2, 0.46));
  for (const z of [0.6, 0.73]) {
    const x = -0.12 - (z - 0.6) * 0.55,
      q = [p(x, -0.2, z), p(x, 0.2, z), p(x - 0.04, 0.2, z + 0.08), p(x - 0.04, -0.2, z + 0.08)];
    L.quad(...q).quad(q[1], q[0], q[3], q[2]);
  }
}
function table(L, u, v, y) {
  L.mat('trim', GREEN);
  L.lathe(u, v, [[y + 0.69, 0.3], [y + 0.735, 0.31]], 8);
  L.flat(L.ring(u, v, 0.31, 8), y + 0.735, 'same');
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + u;
    stick(L, [u + Math.cos(a) * 0.24, v + Math.sin(a) * 0.24, y], [u - Math.cos(a) * 0.12, v - Math.sin(a) * 0.12, y + 0.71], 0.015);
  }
}

// Bryant memorial: a marble canopy with the seated bronze poet, backed by the library and facing the lawn
function memorial(L) {
  const v0 = 51.6,
    y = L.ground(0, 54) - 0.1;
  marble(L, 0.45);
  L.box(0, v0 + 0.6, 9.4, 6.4, y - 0.6, y + 0.45);
  L.box(0, v0 + 0.2, 7.8, 5, y + 0.45, y + 0.85);
  const F = line(L, [3.3, v0 + 1.4], [-3.3, v0 + 1.4]),
    b = y + 0.85;
  L.slab(F.a, F.b, 1.1, [[0, b], [F.l, b], [F.l, b + 6.6], [0, b + 6.6]], [L.opening(F.l / 2, 3.7, b + 0.01, b + 5.9, 'round', 14)]);
  L.mat('stone', [176, 170, 156], { flood: 0.4, tint: 'warm' });
  // the half-dome niche behind the arch
  const n = 12,
    col = [];
  for (let i = 0; i <= n; i++) {
    const a = PI + (i / n) * PI;
    col.push([Math.cos(a) * 1.9, v0 + 0.35 + Math.sin(a) * 1.7]);
  }
  for (let i = 0; i < n; i++) L.quad([...col[i + 1], b], [...col[i], b], [...col[i], b + 4.05], [...col[i + 1], b + 4.05]);
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < n; i++) {
      const q = (j, t) => {
        const a = PI + (j / n) * PI,
          f = Math.cos((t / 4) * (PI / 2));
        return [Math.cos(a) * 1.9 * f, v0 + 0.35 + Math.sin(a) * 1.7 * f, b + 4.05 + Math.sin((t / 4) * (PI / 2)) * 1.87];
      };
      L.quad(q(i + 1, k), q(i, k), q(i, k + 1), q(i + 1, k + 1));
    }
  marble(L, 0.45);
  const k3 = [[-2.6, v0 + 0.3], [-2.6, v0 - 1.7], [2.6, v0 - 1.7], [2.6, v0 + 0.3]];
  for (let i = 0; i < 3; i++) L.quad([...k3[i], b], [...k3[i + 1], b], [...k3[i + 1], b + 6.6], [...k3[i], b + 6.6]);
  archivolt(L, F, F.l / 2, b + 4.05, 1.85, 0.35, -0.05, 0.15, 12);
  for (const s of [0.75, F.l - 0.75]) L.column(...F.at(s, 0.75), 0.34, b, b + 5.9, 12);
  F.box(F.l / 2, F.l + 0.5, -2.6, 1.3, b + 6.5, b + 7.1, true);
  F.box(F.l / 2, F.l + 0.9, -2.8, 1.5, b + 7.1, b + 7.4, true);
  F.box(F.l / 2, 4.2, -2.2, 0.6, b + 7.4, b + 8.3);
  L.box(0, v0 + 0.5, 2, 1.7, b, b + 1.7);
  L.mat('metal', [84, 80, 60]);
  const T = ([x, w, z]) => [-w, v0 + 0.2 + x, b + 1.7 + z];
  L.box(0, v0, 1.2, 0.9, b + 1.7, b + 2.4);
  L.box(0, v0 - 0.45, 1.2, 0.16, b + 2.4, b + 3.4);
  blob(L, T, [-0.15, 0, 1.25], [0.32, 0.38, 0.6], { n: 10, m: 6 });
  blob(L, T, [0, 0, 2], [0.19, 0.17, 0.23], { n: 8, m: 6 });
  blob(L, T, [0.14, 0, 1.82], [0.12, 0.14, 0.24], { n: 8, m: 5 });
  for (const e of [-1, 1]) {
    limb(L, T, [[-0.1, e * 0.22, 0.82, 0.22], [0.5, e * 0.26, 0.8, 0.2], [0.55, e * 0.28, 0.1, 0.17]], 7);
    limb(L, T, [[-0.12, e * 0.38, 1.6, 0.13], [0, e * 0.52, 1.18, 0.12], [0.36, e * 0.36, 1.02, 0.09]], 6);
  }
  L.light(0, v0 + 5, 9, [0.4, 0.32, 0.2]);
}

// low glazed restaurant pavilion with trellis walls against the library's back
function restaurant(L) {
  const a = [-48.2, 43.4],
    b = [-13.4, 57],
    y = L.ground(-30, 58) - 0.05,
    h = 5.2,
    P = [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]];
  L.mat('concrete', [120, 116, 104]);
  L.prism(P, y - 0.6, y + 0.35, { roof: false });
  L.mat('glow', [78, 54, 28]);
  L.prism(P, y + 0.35, y + 3.7, { roof: false });
  L.mat('wood', [70, 82, 62]);
  L.prism(P, y + 3.7, y + h, { roof: [116, 118, 108] });
  for (const [p, q] of [[P[1], P[2]], [P[2], P[3]], [P[3], P[0]]]) {
    const F = line(L, p, q),
      n = Math.round(F.l / 3.4);
    for (let i = 0; i <= n; i++) F.box((F.l * i) / n, 0.42, -0.1, 0.3, y - 0.4, y + h + 0.5);
    for (let i = 0; i < n * 4; i++) if (i % 4) strip(L, F, (F.l * i) / n / 4, y + 0.35, (F.l * i) / n / 4, y + h, 0.08, 0.06);
    for (const z of [0.35, 2.7, 3.7, h]) L.beam([...F.at(0, 0.1), y + z], [...F.at(F.l, 0.1), y + z], z > 5 ? 0.16 : 0.06);
  }
}

// Lowell fountain: pink granite, three round steps, a wide basin and a raised bowl
function fountain(L) {
  const [u, v] = FOUNT,
    y = L.ground(u, v);
  L.mat('stone', GRANITE, { flood: 0.25, tint: 'warm' });
  L.lathe(u, v, [[y - 0.3, 7.4], [y + 0.17, 7.4], [y + 0.17, 6.85], [y + 0.34, 6.85], [y + 0.34, 6.3], [y + 0.5, 6.3], [y + 0.5, 5.2], [y + 1.05, 5.1], [y + 1.14, 5.34], [y + 1.36, 5.3], [y + 1.36, 4.85], [y + 1.05, 4.8]], 28, { smooth: false });
  L.lathe(u, v, [[y + 0.8, 1.1], [y + 1.4, 1], [y + 1.55, 0.6], [y + 2, 0.42], [y + 2.35, 0.46], [y + 2.5, 0.8], [y + 2.72, 1.5], [y + 2.95, 1.92], [y + 3.14, 1.98], [y + 3.1, 1.7], [y + 2.95, 1.6]], 20);
  L.lathe(u, v, [[y + 2.9, 0.3], [y + 3.25, 0.2], [y + 3.4, 0.32], [y + 3.55, 0.12], [y + 3.75, 0]], 10);
  // lion-mask blocks on the rim of the bowl, where the water spills
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI + 0.2;
    L.box(u + Math.cos(a) * 1.95, v + Math.sin(a) * 1.95, 0.2, 0.3, y + 2.86, y + 3.14, a, true);
  }
  L.mat('metal', [92, 116, 128]);
  L.flat(L.ring(u, v, 4.84, 28), y + 1.12, 'same');
  L.flat(L.ring(u, v, 1.68, 20), y + 3.04, 'same');
  L.mat('trim', [206, 220, 230], { flood: 0.5, tint: 'cool' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI + 0.2,
      p = (r, z) => [u + Math.cos(a) * r, v + Math.sin(a) * r, y + z];
    L.rod(p(2.02, 2.98), p(2.3, 2.7), 0.045, 4);
    L.rod(p(2.3, 2.7), p(2.5, 2), 0.04, 4);
    L.rod(p(2.5, 2), p(2.6, 1.12), 0.035, 4, 0.07);
  }
  L.rod([u, v, y + 3.7], [u, v, y + 5], 0.07, 6, 0.015);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257;
    L.rod([u, v, y + 4.9], [u + Math.cos(a) * 0.35, v + Math.sin(a) * 0.35, y + 4.5], 0.03, 4);
    L.rod([u + Math.cos(a) * 0.35, v + Math.sin(a) * 0.35, y + 4.5], [u + Math.cos(a) * 0.5, v + Math.sin(a) * 0.5, y + 3.1], 0.028, 4, 0.05);
  }
  L.light(u, v, 11, [0.3, 0.34, 0.4]);
}

// winter ice rink on the west end of the lawn, in a gap between the trees
function rink(L) {
  const c = [-2.2, 152.4],
    A = 16.6,
    B = 6.4,
    r = 4.4,
    y = Math.max(L.ground(c[0], c[1] - B), L.ground(c[0] - A, c[1] - B), L.ground(c[0] + A, c[1] - B)) + 0.12,
    path = (o) => {
      const P = [];
      for (const [k, su, sv] of [[0, 1, 1], [1, -1, 1], [2, -1, -1], [3, 1, -1]])
        for (let i = 0; i <= 5; i++) {
          const a = (k + i / 5) * (PI / 2);
          P.push([c[0] + su * (A - r) + Math.cos(a) * (r + o), c[1] + sv * (B - r) + Math.sin(a) * (r + o)]);
        }
      return P;
    };
  L.mat('concrete', [92, 94, 92]);
  L.prism(path(1.1), y - 0.7, y - 0.03, { roof: 'same' });
  L.mat('metal', [214, 230, 240], { flood: 0.5, tint: 'cool' });
  L.flat(path(0), y + 0.02, 'same');
  const O = path(0.12),
    n = O.length;
  O.forEach((p, i) => {
    const q = O[(i + 1) % n],
      F = line(L, p, q);
    if (F.l < 0.05) return;
    L.mat('trim', [226, 230, 228], { flood: 0.2, tint: 'cool' });
    F.box(F.l / 2, F.l + 0.06, -0.06, 0.06, y - 0.03, y + 0.72);
    L.mat('trim', [38, 74, 120]);
    F.box(F.l / 2, F.l + 0.08, -0.075, 0.075, y + 0.72, y + 0.8, true);
    L.mat('metal', [150, 154, 156]);
    L.beam([...p, y + 1.06], [...q, y + 1.06], 0.03);
    const m = Math.max(1, Math.round(F.l / 2.2));
    for (let k = 0; k < m; k++) stick(L, [...F.at((F.l * k) / m), y + 0.78], [...F.at((F.l * k) / m), y + 1.06], 0.028);
  });
  // strings of warm bulbs between poles
  const M = [[-A + 1.5, -B - 0.8], [0, -B - 0.8], [A - 1.5, -B - 0.8], [A - 1.5, B + 0.8], [0, B + 0.8], [-A + 1.5, B + 0.8]].map((q) => [c[0] + q[0], c[1] + q[1], y + 5.6]);
  L.mat('metal', IRON);
  for (const p of M) L.rod([p[0], p[1], y - 0.4], p, 0.07, 6, 0.05);
  const wire = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 4], [1, 3], [1, 5], [2, 4]];
  for (const [i, j] of wire) {
    const p = M[i],
      q = M[j],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      k = Math.round(l / 1.7),
      at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] - 4 * t * (1 - t) * l * 0.055];
    L.mat('metal', [40, 40, 40]);
    for (let s = 0; s < 5; s++) stick(L, at(s / 5), at((s + 1) / 5), 0.013);
    L.mat('glow', [255, 196, 112]);
    for (let s = 1; s < k; s++) {
      const z = at(s / k);
      stick(L, [z[0], z[1], z[2] - 0.13], z, 0.055);
    }
  }
  for (const x of [-11, 0, 11]) L.light(c[0] + x, c[1], 9, [0.46, 0.5, 0.56]);
}

// small glazed booth, 3.2 m wide; `to` is the heading of its open front
function stall(L, u, v, to, k) {
  const y = L.ground(u, v),
    W = 1.6,
    D = 1.25,
    H = 2.75,
    c = Math.cos(to),
    s = Math.sin(to),
    q = (x, w) => [u + x * c - w * s, v + x * s + w * c],
    R = dice(77 + k * 13);
  // front runs left to right seen from the front
  const F = line(L, q(D, W), q(D, -W)),
    sides = [line(L, q(D, -W), q(-D, -W)), line(L, q(-D, W), q(D, W))];
  L.mat('wood', [92, 74, 54]);
  L.box(u, v, D * 2 + 0.1, W * 2 + 0.1, y - 0.5, y + 0.14, to);
  // warm lining: back wall and ceiling seen through the glass
  L.mat('glow', [118, 78, 40]);
  L.quad([...q(-D + 0.06, -W), y + 0.14], [...q(-D + 0.06, W), y + 0.14], [...q(-D + 0.06, W), y + H], [...q(-D + 0.06, -W), y + H]);
  L.mat('trim', [38, 42, 40]);
  L.quad([...q(-D, W), y + 0.14], [...q(-D, -W), y + 0.14], [...q(-D, -W), y + H], [...q(-D, W), y + H]);
  // shelves of goods against the light
  const goods = [[176, 40, 44], [212, 170, 80], [52, 110, 84], [60, 88, 150], [226, 218, 204], [140, 70, 120]];
  for (const z of [1.15, 1.75]) {
    L.mat('wood', [70, 50, 34]);
    L.box(...q(-D + 0.35, 0), 0.4, W * 1.9, y + z - 0.05, y + z, to, true);
    for (let i = 0; i < 4; i++) {
      L.mat('awning', goods[(R() * 6) | 0]);
      L.box(...q(-D + 0.4, (i - 1.5) * 0.72), 0.2 + R() * 0.12, 0.24 + R() * 0.2, y + z, y + z + 0.16 + R() * 0.24, to);
    }
  }
  L.mat('wood', [110, 84, 58]);
  L.box(...q(D - 0.35, 0), 0.55, W * 1.8, y + 0.14, y + 1, to);
  for (let i = 0; i < 4; i++) {
    L.mat('awning', goods[(R() * 6) | 0]);
    L.box(...q(D - 0.35, (i - 1.5) * 0.7), 0.26, 0.28, y + 1, y + 1.08 + R() * 0.2, to);
  }
  // slim dark frame of the glass walls
  L.mat('metal', [36, 44, 42]);
  for (const Q of [F, ...sides]) {
    const n = Q === F ? 3 : 2;
    for (let i = Q === F ? 0 : 1; i <= n - (Q === F ? 0 : 1); i++) stick(L, [...Q.at((Q.l * i) / n), y + 0.1], [...Q.at((Q.l * i) / n), y + H], 0.04);
    for (const z of [0.18, 2.2, H]) stick(L, [...Q.at(0), y + z], [...Q.at(Q.l), y + z], 0.04);
  }
  for (const Q of sides) {
    L.mat('glow', [96, 64, 34]);
    L.quad([...Q.at(0, -0.06), y + 0.2], [...Q.at(Q.l, -0.06), y + 0.2], [...Q.at(Q.l, -0.06), y + H], [...Q.at(0, -0.06), y + H]);
  }
  L.mat('trim', [44, 52, 48]);
  L.box(u, v, D * 2 + 0.7, W * 2 + 0.4, y + H, y + H + 0.2, to, true);
  // bulbs along the front eave
  L.mat('glow', [255, 200, 120]);
  for (let i = 0; i < 8; i++) stick(L, [...F.at((F.l * (i + 0.5)) / 8, 0.36), y + H - 0.1], [...F.at((F.l * (i + 0.5)) / 8, 0.36), y + H + 0.02], 0.045);
  L.light(...F.at(F.l / 2, 1.6), 5, [0.62, 0.43, 0.22]);
}

// ---------- the skyline version ----------
function distant(L) {
  L.facade('civic', MARBLE, { flood: 0.3 });
  L.prism([[-HALF, FRONT], [HALF, FRONT], [HALF, -13], [-HALF, -13]], 0, TOP, { roof: [138, 132, 122] });
  for (const e of [-1, 1]) L.prism([[e * 39, -13], [e * HALF, -13], [e * HALF, REAR], [e * 39, REAR]], 0, TOP, { roof: [138, 132, 122] });
  L.prism([[-48.7, 11], [48.7, 11], [48.7, REAR + 0.7], [-48.7, REAR + 0.7]], 0, 30.2, { roof: false });
  marble(L, 0.5);
  L.prism([[-14, -44.8], [14, -44.8], [14, -26], [-14, -26]], 0, 23.7, { roof: 'same' });
  L.prism([[-15.3, -26], [15.3, -26], [15.3, 11], [-15.3, 11]], TOP, 29.4, { roof: false });
  L.slab([-15.6, -26], [15.6, -26], 0.6, [[0, 29.4], [31.2, 29.4], [15.6, 34.6]]);
  L.mat('metal', DARK);
  for (const u of [-8.6, 0, 8.6]) L.box(u, -44.8, 5, 0.3, 3.4, 13);
  const F = line(L, [48.7, REAR + 0.7], [-48.7, REAR + 0.7]);
  for (let i = 0; i < 9; i++) {
    const c = 2.6 + (i + 0.5) * 10.24;
    L.mat('metal', DARK);
    for (const k of [-2, -1, 0, 1, 2]) F.box(c + k * 1.78, 0.86, 0, 0.1, 3, 17.9);
    L.mat('glow', [104, 78, 46]);
    F.box(c, 5.4, 0, 0.1, 20.3, 27);
  }
  L.mat('slate', ROOF);
  L.gable(0, 26, 98, 30.6, 30.2, 35.4, 0, 0.32);
  L.gable(0, -7.2, 37.5, 31.4, 29.4, 34.6, PI / 2, 0);
}
