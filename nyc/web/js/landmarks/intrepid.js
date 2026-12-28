// Intrepid Museum, Pier 86: the carrier USS Intrepid (CV-11), the submarine Growler and a Concorde on the pier.
// u runs along the pier towards the river, v = 90 degrees to its left (away from the pier). y = 0 is the waterline and the pier deck.
// Ship coordinates are [a, p, y]: a = metres forward of midships, p = metres to port.
//
// BOW says which way the carrier points: 1 = out to the river, -1 = to 12th Avenue. Everything on the ship turns with it.
// The map outline (island on the south side, angled deck on the north) fits -1.
const BOW = 1;

const NAVY = [122, 130, 137],
  DARK = [44, 47, 51],
  WHITE = [232, 234, 234],
  WARM = [255, 196, 118],
  PANE = [72, 58, 36];
const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (t) => Math.max(0, Math.min(1, t));
// piecewise linear table [[x, y], ...]
const tab = (T, x) => {
  let i = 0;
  while (i < T.length - 2 && x > T[i + 1][0]) i++;
  return lerp(T[i][1], T[i + 1][1], clamp((x - T[i][0]) / (T[i + 1][0] - T[i][0])));
};

// A local frame: x forward, y left, z up. Used for the ship and for every aircraft on it.
class Frame {
  constructor(L, u, v, y, h) {
    Object.assign(this, { L, u, v, y, h, c: Math.cos(h), s: Math.sin(h) });
  }
  p([a, b, z = 0]) {
    return [this.u + a * this.c - b * this.s, this.v + a * this.s + b * this.c, this.y + z];
  }
  g(poly) {
    return poly.map((q) => this.p(q).slice(0, 2));
  }
  sub(a, b, z, h = 0) {
    const q = this.p([a, b, z]);
    return new Frame(this.L, q[0], q[1], q[2], this.h + h);
  }
  prism(poly, z0, z1, o) {
    this.L.prism(this.g(poly), this.y + z0, this.y + z1, o);
    return this;
  }
  box(a, b, la, lb, z0, z1, rot = 0, bottom = false) {
    const q = this.p([a, b]);
    this.L.box(q[0], q[1], la, lb, this.y + z0, this.y + z1, this.h + rot, bottom);
    return this;
  }
  flat(poly, z, down) {
    this.L.flat(this.g(poly), this.y + z, 'same', down);
    return this;
  }
  quad(...q) {
    this.L.quad(...q.map((k) => this.p(k)));
    return this;
  }
  // visible from both sides
  sheet(a, b, c, d) {
    return this.quad(a, b, c, d).quad(d, c, b, a);
  }
  rod(a, b, r, n = 5, r1) {
    this.L.rod(this.p(a), this.p(b), r, n, r1);
    return this;
  }
  beam(a, b, r) {
    this.L.beam(this.p(a), this.p(b), r);
    return this;
  }
  lathe(a, b, rows, n, o) {
    const q = this.p([a, b]);
    this.L.lathe(q[0], q[1], rows.map(([z, r]) => [this.y + z, r]), n, o);
    return this;
  }
  disc(a, b, z, r, n = 8) {
    return this.flat(this.L.ring(a, b, r, n), z);
  }
  text(s, at, dir, h, r) {
    this.L.text(s, this.p(at), this.h + dir, h, r);
    return this;
  }
  // smooth surface through a grid of points. Rows run along the body, each row goes round it; it faces away from the middle of the rows
  skin(G, closed) {
    const L = this.L,
      B = L.B,
      m = G[0].length,
      P = G.map((r) => r.map((q) => this.p(q))),
      C = P.map((r) => [0, 1, 2].map((k) => r.reduce((s, q) => s + q[k], 0) / m)),
      N = [];
    let out = 0;
    for (let i = 0; i < P.length; i++) {
      N.push([]);
      for (let j = 0; j < m; j++) {
        const a = P[Math.max(0, i - 1)][j],
          b = P[Math.min(P.length - 1, i + 1)][j],
          c = P[i][closed ? (j + m - 2) % (m - 1) : Math.max(0, j - 1)],
          d = P[i][closed ? (j + 1) % (m - 1) : Math.min(m - 1, j + 1)],
          e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          f = [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
          n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
          l = Math.hypot(...n);
        out += n[0] * (P[i][j][0] - C[i][0]) + n[1] * (P[i][j][1] - C[i][1]) + n[2] * (P[i][j][2] - C[i][2]);
        N[i].push(l > 1e-6 ? n.map((k) => k / l) : [0, 0, 1]);
      }
    }
    const s = out < 0 ? -1 : 1;
    B.grow(P.length * m, (P.length - 1) * (m - 1) * 6);
    B.len = 4;
    const o = B.nv;
    P.forEach((r, i) => r.forEach((q, j) => B.v(...L.p(q), 0, ...L.p(N[i][j].map((k) => k * s)))));
    for (let i = 0; i + 1 < P.length; i++)
      for (let j = 0; j + 1 < m; j++) {
        const a = o + i * m + j,
          b = a + m;
        if (s > 0) (B.tri(a, b, b + 1), B.tri(a, b + 1, a + 1));
        else (B.tri(a, b + 1, b), B.tri(a, a + 1, b + 1));
      }
    return this;
  }
  // round body along x: rows of [x, z of the middle, half width, half height], shifted sideways by b
  tube(rows, n = 10, b = 0) {
    return this.skin(
      rows.map(([x, z, w, h = w]) =>
        Array.from({ length: n + 1 }, (_, j) => {
          const t = (j / n) * 6.28319;
          return [x, b + w * Math.cos(t), z + h * Math.sin(t)];
        }),
      ),
      true,
    );
  }
  // flat panel of thickness t through convex points in space: wings, fins, doors
  plate(P, t) {
    let n = [0, 0, 0];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length];
      n[0] += (a[1] - b[1]) * (a[2] + b[2]);
      n[1] += (a[2] - b[2]) * (a[0] + b[0]);
      n[2] += (a[0] - b[0]) * (a[1] + b[1]);
    });
    const l = Math.hypot(...n) || 1,
      o = (k) => P.map((q) => q.map((v, i) => v + (n[i] / l) * t * k)),
      U = o(0.5),
      D = o(-0.5),
      L = this.L;
    for (let i = 1; i + 1 < P.length; i++) {
      L.tri(this.p(U[0]), this.p(U[i]), this.p(U[i + 1]));
      L.tri(this.p(D[0]), this.p(D[i + 1]), this.p(D[i]));
    }
    P.forEach((_, i) => {
      const j = (i + 1) % P.length;
      this.quad(D[i], D[j], U[j], U[i]);
    });
    return this;
  }
  both(P, t) {
    return this.plate(P, t).plate(
      P.map(([x, y, z]) => [x, -y, z]),
      t,
    );
  }
}

// ---------- aircraft ----------
// b: body rows, e: pods [[side, rows]], w: wings and tails drawn on both sides, f: upright fins, k: canopy rows,
// g: wheels [nose x, main x, main y, height of the belly], s: a roundel [x, y, z, r]. Metres, nose towards +x
const PLANES = {
  tomcat: {
    c: [158, 164, 169],
    b: [[9.6, 2.3, 0.06], [8, 2.3, 0.5, 0.55], [5.5, 2.4, 0.75, 0.95], [2, 2.45, 0.85, 0.95], [-2, 2.45, 0.9, 0.7], [-8.6, 2.3, 0.7, 0.2]],
    e: [[1.45, [[2.6, 1.95, 0.55, 0.65], [-2, 1.9, 0.65, 0.68], [-7, 2.1, 0.62, 0.62], [-9.1, 2.1, 0.45, 0.45]]]],
    w: [[[3.6, 0.7, 2.7], [-1, 2.9, 2.7], [-6.6, 2.2, 2.6], [-6.6, 0.4, 2.6]], [[0.8, 2.4, 2.65], [-5.6, 6.6, 2.55], [-6.9, 6.2, 2.55], [-3.8, 2.2, 2.6]], [[-5.6, 1.9, 2.1], [-8.6, 4.9, 2], [-9.6, 4.8, 2], [-9, 1.9, 2.1]]],
    f: [[[-4.4, 1.6, 2.6], [-7, 1.9, 4.9], [-8.6, 1.9, 4.9], [-8.4, 1.6, 2.6]]],
    k: [[6.4, 3, 0.1], [5, 3.15, 0.42, 0.5], [3, 3.2, 0.44, 0.5], [1.4, 3.05, 0.2, 0.2]],
    g: [5.6, -1.8, 2.4, 1.6],
    s: [-1, 1.9, 2.8, 0.55],
  },
  phantom: {
    c: [186, 190, 192],
    b: [[9.6, 2.1, 0.06], [8, 2.1, 0.5, 0.55], [5.5, 2.25, 0.75, 1], [2, 2.3, 1.35, 0.95], [-4, 2.2, 1.35, 0.85], [-6.5, 2.35, 0.8, 0.7], [-9.6, 2.9, 0.12, 0.35]],
    w: [[[2.6, 1.1, 1.75], [-2.3, 4.2, 1.75], [-4.6, 4.2, 1.75], [-4.2, 1.1, 1.75]], [[-2.4, 4.2, 1.75], [-4, 5.85, 2.3], [-5.1, 5.85, 2.3], [-4.6, 4.2, 1.75]], [[-6.6, 0.4, 2.9], [-9.2, 2.7, 2.2], [-9.9, 2.7, 2.2], [-9, 0.4, 2.9]]],
    f: [[[-4.4, 0, 3], [-8, 0, 5], [-9.3, 0, 5], [-9.4, 0, 3.1]]],
    k: [[6.6, 2.95, 0.1], [5, 3.15, 0.42, 0.5], [2.4, 3.2, 0.42, 0.42], [1, 3.1, 0.2, 0.2]],
    g: [6, -1.6, 2.4, 1.4],
    s: [-2.4, 2.6, 1.86, 0.6],
  },
  mig21: {
    c: [176, 180, 182],
    b: [[7.2, 1.9, 0.12], [6.6, 1.9, 0.42], [3, 1.95, 0.6, 0.68], [-3, 1.95, 0.62, 0.68], [-6, 1.95, 0.5], [-6.8, 1.95, 0.42]],
    w: [[[0.8, 0.5, 1.8], [-3.6, 3.5, 1.75], [-4.2, 3.5, 1.75], [-4.2, 0.5, 1.8]], [[-4.6, 0.4, 1.9], [-6.9, 1.85, 1.9], [-7.4, 1.85, 1.9], [-6.4, 0.4, 1.9]]],
    f: [[[-2.6, 0, 2.5], [-6, 0, 4.1], [-7.2, 0, 4.1], [-6.4, 0, 2.4]]],
    k: [[4.6, 2.5, 0.08], [3.6, 2.6, 0.32, 0.4], [2, 2.6, 0.32, 0.3], [-1.5, 2.55, 0.2, 0.12]],
    g: [4, -1.2, 1.3, 1.2],
  },
  kfir: {
    c: [168, 158, 134],
    b: [[7.8, 2.2, 0.05], [6, 2.15, 0.4], [3.5, 2.15, 0.65, 0.75], [-2, 2.15, 0.8, 0.75], [-6, 2.15, 0.65], [-7.4, 2.15, 0.5]],
    w: [[[1.6, 0.6, 1.75], [-4.6, 4.1, 1.7], [-5.5, 4.1, 1.7], [-5.6, 0.6, 1.75]], [[3.3, 0.7, 2.5], [1.7, 1.9, 2.55], [1.1, 1.9, 2.55], [1.6, 0.7, 2.5]]],
    f: [[[-2, 0, 2.8], [-6.2, 0, 4.5], [-7.6, 0, 4.5], [-6.6, 0, 2.6]]],
    k: [[5, 2.65, 0.08], [4, 2.8, 0.34, 0.42], [2.4, 2.8, 0.32, 0.3], [0.6, 2.7, 0.15, 0.12]],
    g: [4, -1.8, 1.6, 1.4],
  },
  falcon: {
    c: [150, 158, 166],
    b: [[7.4, 2.1, 0.05], [5.4, 2.1, 0.42, 0.42], [3, 2.1, 0.6, 0.75], [-1, 2.05, 0.8, 0.8], [-5, 2.1, 0.62], [-7, 2.1, 0.5]],
    w: [[[4, 0.5, 2.2], [1, 1.1, 2.15], [-2.6, 4.7, 2.1], [-3.5, 4.7, 2.1], [-3.6, 0.6, 2.1]], [[-4.8, 0.6, 2.05], [-6.6, 2.8, 1.9], [-7.4, 2.8, 1.9], [-7.2, 0.6, 2.05]]],
    f: [[[-3.2, 0, 2.7], [-6.2, 0, 5], [-7.5, 0, 5], [-6.8, 0, 2.5]]],
    k: [[5, 2.45, 0.08], [3.8, 2.75, 0.4, 0.5], [2.2, 2.8, 0.4, 0.42], [0.8, 2.6, 0.2, 0.2]],
    g: [2.4, -1, 1.2, 1.3],
    s: [-1.9, 2.4, 2.2, 0.45],
  },
  tiger: {
    c: [34, 48, 84],
    b: [[7.2, 2.1, 0.06], [5, 2.1, 0.5], [2, 2.05, 0.75, 0.75], [-1, 2.05, 0.62, 0.72], [-4, 2.05, 0.72], [-6.6, 2.05, 0.45]],
    w: [[[1.8, 0.6, 2], [-2.4, 4.8, 1.95], [-4.1, 4.8, 1.95], [-1.8, 0.6, 2]], [[-4.6, 0.5, 1.6], [-6.9, 2.3, 1.6], [-7.6, 2.3, 1.6], [-6.4, 0.5, 1.6]]],
    f: [[[-3, 0, 2.6], [-5.8, 0, 4], [-7.2, 0, 4], [-6.4, 0, 2.4]]],
    k: [[4.8, 2.6, 0.08], [3.6, 2.75, 0.36, 0.45], [2, 2.75, 0.32, 0.32], [0.6, 2.65, 0.15, 0.12]],
    g: [4, -1.4, 1.2, 1.3],
    s: [-1.5, 2.6, 2.1, 0.5],
  },
  cougar: {
    c: [28, 40, 72],
    b: [[6.4, 1.9, 0.12], [5, 1.9, 0.5], [2.4, 1.95, 0.8, 0.85], [-1.5, 2, 0.85, 0.85], [-4, 2.15, 0.55, 0.6], [-6.2, 2.4, 0.12, 0.2]],
    w: [[[2.2, 0.7, 1.6], [-1.8, 5.2, 1.75], [-3.4, 5.2, 1.75], [-1.6, 0.7, 1.6]], [[-4.3, 0.2, 3], [-6.4, 2.2, 3.05], [-7.2, 2.2, 3.05], [-5.9, 0.2, 3]]],
    f: [[[-3, 0, 2.5], [-5.4, 0, 3.8], [-6.9, 0, 3.8], [-6.4, 0, 2.4]]],
    k: [[3.6, 2.55, 0.08], [2.6, 2.75, 0.4, 0.5], [1, 2.8, 0.36, 0.35], [-0.6, 2.7, 0.15, 0.12]],
    g: [4, -0.4, 1.5, 1.1],
    s: [-0.9, 2.9, 1.78, 0.55],
  },
  skyknight: {
    c: [30, 38, 62],
    b: [[6.8, 2, 0.2], [5.6, 2.05, 0.75], [3, 2.15, 1.05, 1.05], [-1, 2.15, 1, 0.95], [-4, 2.35, 0.6, 0.65], [-7, 2.7, 0.15, 0.3]],
    e: [[1.2, [[2.4, 1.3, 0.45], [0, 1.25, 0.55], [-3, 1.35, 0.35]]]],
    w: [[[1.9, 0.8, 2.1], [1.2, 7.4, 2.4], [-0.6, 7.4, 2.4], [-1.4, 0.8, 2.1]], [[-5.2, 0.2, 3.9], [-5.6, 2.9, 3.95], [-6.6, 2.9, 3.95], [-6.9, 0.2, 3.9]]],
    f: [[[-3.9, 0, 2.7], [-5.6, 0, 4.9], [-6.9, 0, 4.9], [-7, 0, 2.7]]],
    k: [[4.6, 2.8, 0.2, 0.1], [3.8, 3, 0.7, 0.45], [2.4, 3.1, 0.7, 0.35], [1.2, 3, 0.3, 0.12]],
    g: [4.6, -0.6, 2.1, 1.1],
    s: [0.3, 4.6, 2.42, 0.6],
  },
  intruder: {
    c: [196, 198, 196],
    b: [[8.2, 2.4, 0.3], [7, 2.4, 0.85, 0.85], [4, 2.35, 1.25, 1.1], [0, 2.2, 1.2, 0.95], [-4, 2.4, 0.6, 0.65], [-8, 2.7, 0.2, 0.35]],
    w: [[[2.4, 1, 2.3], [-1.6, 7.9, 2.25], [-2.8, 7.9, 2.25], [-1.9, 1, 2.3]], [[-5.4, 0.2, 2.9], [-7.6, 3.1, 2.9], [-8.4, 3.1, 2.9], [-7.6, 0.2, 2.9]]],
    f: [[[-4.4, 0, 2.9], [-6.8, 0, 4.8], [-8.2, 0, 4.8], [-8.2, 0, 2.9]]],
    k: [[6, 3.1, 0.2, 0.1], [5, 3.35, 0.8, 0.5], [3.4, 3.4, 0.75, 0.42], [1.6, 3.2, 0.2, 0.12]],
    g: [5, -0.6, 1.8, 1.3],
    s: [-0.5, 4.4, 2.38, 0.6],
  },
  skyhawk: {
    c: [190, 194, 196],
    b: [[6, 1.9, 0.05], [4.6, 1.95, 0.45], [2, 2.05, 0.75, 0.8], [-1.5, 2.05, 0.72, 0.75], [-4.6, 2.15, 0.45, 0.5], [-6, 2.2, 0.2]],
    w: [[[1.8, 0.6, 1.6], [-2, 4.1, 1.65], [-3, 4.1, 1.65], [-2.8, 0.6, 1.6]], [[-3.9, 0.2, 2.8], [-5.8, 1.7, 2.8], [-6.4, 1.7, 2.8], [-5.8, 0.2, 2.8]]],
    f: [[[-2.6, 0, 2.6], [-5, 0, 4.5], [-6.2, 0, 4.5], [-5.7, 0, 2.5]]],
    k: [[3.6, 2.6, 0.08], [2.6, 2.8, 0.36, 0.45], [1.2, 2.8, 0.32, 0.3], [-0.5, 2.75, 0.2, 0.2]],
    g: [3.4, -0.4, 1.2, 1.3],
    s: [-1.6, 2.4, 1.72, 0.45],
  },
  // A-12: chined fuselage running into a delta, engines out on the wings, fins leaning in
  a12: {
    c: [26, 27, 30],
    b: [[15.6, 2.3, 0.05], [12, 2.3, 0.55, 0.4], [7, 2.35, 0.8, 0.75], [0, 2.4, 0.85, 0.85], [-9, 2.4, 0.7, 0.65], [-14, 2.4, 0.15, 0.2]],
    e: [[4.6, [[4.6, 2.2, 0.05], [2, 2.2, 0.62], [1.6, 2.2, 0.85], [-4, 2.2, 0.95], [-9, 2.2, 0.85], [-11.4, 2.2, 0.55]]]],
    w: [[[14.6, 0.1, 2.3], [11, 1.05, 2.3], [2, 1.9, 2.3], [2, 0.3, 2.3]], [[2, 0.3, 2.3], [2, 1.9, 2.3], [-3.2, 4.6, 2.25], [-9.2, 4.6, 2.25], [-11.4, 0.3, 2.3]], [[-3.2, 4.6, 2.25], [-6.6, 8.2, 2.2], [-7.6, 8.4, 2.2], [-9.2, 4.6, 2.25]]],
    f: [[[-4.4, 4.7, 3], [-7.6, 4, 5.5], [-9, 4, 5.5], [-9.6, 4.7, 3]]],
    k: [[11, 2.7, 0.06], [10, 2.9, 0.35, 0.3], [8.6, 2.95, 0.35, 0.3], [6, 2.95, 0.2, 0.15]],
    g: [8, -3, 2.4, 1.7],
  },
  avenger: {
    c: [32, 44, 74],
    b: [[6.2, 2.4, 0.5], [5.7, 2.4, 0.85], [4, 2.4, 0.95, 1.05], [0, 2.4, 0.8, 1.05], [-3, 2.3, 0.45, 0.75], [-6.2, 2.3, 0.12, 0.3]],
    w: [[[3, 0.6, 1.9], [2.7, 2.6, 1.85], [1.4, 8, 2.3], [-0.2, 8, 2.3], [-0.6, 0.6, 1.9]], [[-4.2, 0.2, 2.5], [-4.8, 3, 2.5], [-5.9, 3, 2.5], [-5.9, 0.2, 2.5]]],
    f: [[[-3.6, 0, 2.6], [-4.8, 0, 4.4], [-5.9, 0, 4.4], [-6.3, 0, 2.3]]],
    k: [[3.2, 3.3, 0.2, 0.1], [2.4, 3.55, 0.42, 0.45], [-1.2, 3.5, 0.42, 0.42], [-2.4, 3.3, 0.35, 0.42], [-2.9, 3.1, 0.1]],
    g: [-5.6, 2.4, 2.2, 1.2],
    prop: [[6.3, 0, 2.4, 1.95, 3]],
    s: [1, 5.6, 2.25, 0.6],
  },
  corsair: {
    c: [26, 38, 68],
    b: [[5, 2.2, 0.5], [4.5, 2.2, 0.72], [2.5, 2.2, 0.75, 0.8], [-0.5, 2.2, 0.65, 0.8], [-3, 2.2, 0.4, 0.55], [-5, 2.2, 0.1, 0.25]],
    // wings folded overhead
    w: [[[2.6, 0.5, 1.8], [2.4, 2.1, 1.3], [0.1, 2.1, 1.3], [0, 0.5, 1.8]], [[2.4, 2.1, 1.4], [1.7, 1.2, 5], [0.5, 1.2, 5], [0.1, 2.1, 1.4]], [[-3.2, 0.2, 2.6], [-3.6, 2.5, 2.6], [-4.6, 2.5, 2.6], [-4.7, 0.2, 2.6]]],
    f: [[[-3.4, 0, 2.4], [-4, 0, 3.8], [-4.9, 0, 3.8], [-5.1, 0, 2.3]]],
    k: [[0.9, 2.9, 0.08], [0.2, 3.1, 0.36, 0.4], [-0.8, 3.05, 0.3, 0.25], [-1.8, 2.8, 0.1]],
    g: [-4.4, 1.6, 2, 1.1],
    prop: [[5.1, 0, 2.2, 2, 3]],
  },
  // E-1 Tracer: two engines and a teardrop radome on its back
  tracer: {
    c: [188, 192, 194],
    b: [[6.6, 1.7, 0.2], [6, 1.8, 0.7, 0.65], [4, 2, 1, 1.1], [0, 2.1, 1, 1.15], [-3.5, 2.3, 0.7, 0.8], [-6.9, 2.8, 0.15, 0.25]],
    e: [
      [2.6, [[4, 2.5, 0.5], [3.4, 2.5, 0.72], [1.5, 2.45, 0.7, 0.75], [-2.5, 2.4, 0.1, 0.3]]],
      [0, [[4.2, 4.5, 0.3, 0.08], [3, 4.5, 1.9, 0.4], [0.6, 4.5, 2.95, 0.55], [-2.4, 4.45, 2.3, 0.4], [-5.2, 4.4, 0.3, 0.08]]],
    ],
    w: [[[2.4, 0.8, 3.1], [2, 5, 3.15], [1, 10.9, 3.4], [-0.1, 10.9, 3.4], [-0.6, 0.8, 3.1]], [[-4.6, 0.2, 3.1], [-5, 3.4, 3.2], [-6.3, 3.4, 3.2], [-6.4, 0.2, 3.1]]],
    f: [[[-4.4, 3.4, 2], [-4.9, 3.4, 4.7], [-6.3, 3.4, 4.7], [-6.5, 3.4, 2]], [[-1, 0, 3], [-1.4, 0, 4.3], [-4, 0, 4.3], [-5.4, 0, 2.8]]],
    k: [[5.4, 2.5, 0.3, 0.1], [4.7, 2.75, 0.75, 0.4], [3.6, 2.9, 0.75, 0.3], [3, 2.9, 0.4, 0.15]],
    g: [4.6, -0.6, 2.7, 1],
    prop: [[4.2, 2.6, 2.5, 1.7, 3], [4.2, -2.6, 2.5, 1.7, 3]],
    s: [0.8, 7.6, 3.33, 0.7],
  },
  concorde: {
    c: [238, 240, 240],
    n: 16,
    t: 0.3,
    b: [[30.2, 3.5, 0.05], [28.6, 3.95, 0.42, 0.4], [26.4, 4.55, 0.8, 0.8], [23.8, 5.1, 1.18, 1.3], [20, 5.3, 1.42, 1.62], [10, 5.3, 1.44, 1.66], [-10, 5.3, 1.44, 1.66], [-18, 5.45, 1.3, 1.45], [-25, 5.95, 0.7, 0.8], [-31.4, 6.5, 0.06]],
    e: [],
    w: [
      [[13.5, 0.9, 4.5], [8, 2.2, 4.45], [2, 3.8, 4.4], [-22.5, 3.8, 4.3], [-23.5, 0.9, 4.4]],
      [[2, 3.8, 4.4], [-4, 6.2, 4.35], [-9, 8.8, 4.3], [-22, 8.8, 4.2], [-22.5, 3.8, 4.3]],
      [[-9, 8.8, 4.3], [-14, 10.8, 4.2], [-18.2, 12.3, 4.15], [-21.2, 12.8, 4.1], [-21.8, 12.6, 4.1], [-22, 8.8, 4.2]],
    ],
    f: [[[-13.5, 0, 6.6], [-22.8, 0, 11.6], [-24, 0, 12.2], [-27, 0, 12.2], [-29.4, 0, 6.7]]],
    k: [],
    g: [12.6, -5.6, 3.9, 3.8],
    dual: true,
  },
};
function plane(F, name, n = 10) {
  const L = F.L,
    o = PLANES[name];
  n = o.n || n;
  L.mat('cable', o.c, name === 'concorde' ? { flood: 0.28, tint: 'cool' } : {});
  F.tube(o.b, n);
  for (const [y, r] of o.e || []) for (const s of y ? [1, -1] : [1]) F.tube(r, y ? 8 : 14, y * s);
  for (const w of o.w) F.both(w, o.t || 0.14);
  for (const f of o.f) f[0][1] || f[1][1] ? F.both(f, 0.13) : F.plate(f, o.t || 0.15);
  if (o.k.length) (L.mat('cable', [22, 28, 34]), F.tube(o.k, 8));
  const [nx, mx, my, h] = o.g,
    r = o.dual ? 0.55 : 0.34;
  L.mat('cable', [150, 152, 154]);
  for (const [x, y] of [[nx, 0], [mx, my], [mx, -my]]) F.rod([x, y, r], [x, y, h + 0.5], o.dual ? 0.16 : 0.08, 5);
  L.mat('cable', [24, 24, 26]);
  for (const [x, y] of [[nx, 0], [mx, my], [mx, -my]])
    for (const d of o.dual ? (y ? [-0.8, 0.8] : [0]) : [0])
      for (const e of o.dual ? [-0.35, 0.35] : [0]) F.rod([x + d, y + e - 0.12, r], [x + d, y + e + 0.12, r], r, 8).plate(L.ring(x + d, r, r, 6).map(([a, b]) => [a, y + e, b]), 0.24);
  for (const [x, y, z, R, k] of o.prop || []) {
    L.mat('cable', [40, 40, 44]);
    for (let i = 0; i < k; i++) {
      const t = 0.5 + (i / k) * 6.28319,
        c = Math.cos(t),
        s = Math.sin(t);
      F.plate([[x, y - s * 0.14, z + c * 0.14], [x, y + c * R, z + s * R], [x, y + c * R + s * 0.2, z + s * R - c * 0.2], [x, y + s * 0.14, z - c * 0.14]], 0.05);
    }
    F.rod([x - 0.3, y, z], [x + 0.35, y, z], 0.3, 6, 0.05);
  }
  if (o.s) {
    // plain roundel, top of the left wing
    L.mat('trim', [28, 44, 92]);
    F.disc(o.s[0], o.s[1], o.s[2], o.s[3], 10);
    L.mat('trim', WHITE);
    F.disc(o.s[0], o.s[1], o.s[2] + 0.04, o.s[3] * 0.55, 5);
  }
}
// helicopters: body rows, colour, rotor radius and blades, tail boom
function heli(F, { c, b, k, r, blades, z, tail, skid, turn = 0.2 }) {
  const L = F.L;
  L.mat('cable', c);
  F.tube(b, 10);
  const [tx, tz] = tail;
  F.plate([[tx + 1.4, 0, tz - 0.2], [tx, 0, tz + 1.7], [tx - 0.7, 0, tz + 1.7], [tx - 0.3, 0, tz - 0.3]], 0.14);
  F.both([[tx + 2.4, 0.1, tz], [tx + 2.2, 1.2, tz], [tx + 1.6, 1.2, tz], [tx + 1.6, 0.1, tz]], 0.08);
  F.tube([[1.4, z - 0.9, 0.3, 0.3], [0.4, z - 0.75, 0.55, 0.45], [-1.2, z - 0.9, 0.4, 0.35]], 8);
  L.mat('cable', [22, 28, 34]);
  F.tube(k, 8);
  L.mat('cable', [48, 50, 52]);
  F.rod([0, 0, z - 0.9], [0, 0, z + 0.15], 0.12, 6);
  for (let i = 0; i < blades; i++) {
    const t = turn + (i / blades) * 6.28319,
      x = Math.cos(t),
      y = Math.sin(t);
    F.plate([[-y * 0.2, x * 0.2, z], [y * 0.2, -x * 0.2, z], [x * r + y * 0.2, y * r - x * 0.2, z - 0.35], [x * r - y * 0.2, y * r + x * 0.2, z - 0.35]], 0.05);
  }
  F.plate([[tx - 0.6, 0.25, tz + 2.6], [tx - 0.45, 0.25, tz + 2.6], [tx - 0.45, 0.25, tz + 0.2], [tx - 0.6, 0.25, tz + 0.2]], 0.05);
  if (skid)
    for (const s of [1, -1]) {
      F.rod([1.9, s * 1.15, 0.1], [-1.6, s * 1.15, 0.1], 0.07, 5);
      for (const x of [1.1, -0.9]) F.rod([x, s * 1.15, 0.1], [x, s * 0.4, 0.9], 0.06, 5);
    }
  else for (const [x, y] of [[2.6, 1.3], [2.6, -1.3], [-5, 0]]) F.rod([x, y - 0.14, 0.35], [x, y + 0.14, 0.35], 0.35, 7).rod([x, y, 0.35], [x, y * 0.6, 1.2], 0.07, 4);
}
const HUEY = {
    c: [58, 66, 50],
    b: [[3.6, 1.3, 0.1], [3, 1.35, 0.85, 0.6], [1.8, 1.55, 1.2, 0.95], [-1, 1.6, 1.2, 0.95], [-2.2, 1.9, 0.6, 0.6], [-7.4, 2.2, 0.16, 0.2]],
    k: [[3.35, 1.5, 0.6, 0.2], [2.6, 1.75, 1.02, 0.55], [1.9, 1.95, 1.1, 0.5]],
    r: 7.3,
    blades: 2,
    z: 3.7,
    tail: [-7.2, 2.3],
    skid: true,
  },
  COBRA = {
    c: [70, 76, 66],
    b: [[4.6, 1.3, 0.15], [3.8, 1.35, 0.42, 0.45], [2, 1.5, 0.5, 0.75], [-0.6, 1.65, 0.6, 0.85], [-2, 1.9, 0.4, 0.5], [-7.4, 2.1, 0.14, 0.18]],
    k: [[3.7, 1.8, 0.1], [2.8, 2, 0.4, 0.42], [1.2, 2.3, 0.4, 0.42], [0, 2.3, 0.15, 0.2]],
    r: 6.7,
    blades: 2,
    z: 3.7,
    tail: [-7.2, 2.2],
    skid: true,
    turn: 0.05,
  },
  SEAHORSE = {
    c: [214, 96, 40],
    b: [[5, 1.6, 0.4, 0.5], [4.4, 1.9, 0.9, 1.1], [2, 2.05, 0.95, 1.3], [-1.6, 2.2, 0.85, 1.15], [-4, 2.6, 0.4, 0.6], [-8.2, 3, 0.15, 0.25]],
    k: [[3.9, 3, 0.3, 0.1], [3.2, 3.35, 0.75, 0.5], [2, 3.4, 0.7, 0.42], [1.2, 3.2, 0.2, 0.1]],
    r: 8.2,
    blades: 4,
    z: 4.7,
    tail: [-8, 3],
    turn: 0.6,
  };
// what stands where on the deck: [kind, a, p, heading]
const PARK = [
  ['falcon', 119.5, -7.5, -0.3],
  ['tiger', 119, 8, 0.32],
  ['a12', 92.5, -5.6, 0],
  ['phantom', 98.5, 10.4, 0.3],
  ['mig21', 80, 11, 0.32],
  ['tomcat', 64, -7.2, 0.14],
  ['kfir', 62.5, 10.6, 0.32],
  ['cougar', 45.5, 10.8, 0.3],
  ['skyknight', 43, -7.6, 0.12],
  ['tracer', 12, 17.4, -0.13],
  ['avenger', -9, 19.2, -0.13],
  ['intruder', -32, 16.2, -0.13],
  ['corsair', -49.5, 13.5, -0.2],
  ['skyhawk', -68, -24.4, 0],
  [HUEY, -2.5, 2.4, 0.5],
  [COBRA, 23, -3.4, 0],
  [SEAHORSE, -61, 5.5, 0.25],
];

// ---------- the carrier's hull ----------
const LV = {
  max: [[-1, 121], [4, 124.5], [8, 127], [12, 130.2], [16.2, 133]],
  bow: [[-1, 20], [4, 38], [8, 60], [12, 90], [16.2, 116]],
  bn: [[-1, 1.5], [4, 1.35], [8, 1.05], [12, 0.7], [16.2, 0.42]],
  bm: [[-1, 1], [8, 0.95], [12, 0.8], [16.2, 0.6]],
  min: [[-1, -119], [4, -124], [8, -130]],
  stn: [[-1, -50], [4, -75], [8, -100]],
  sn: [[-1, 1.1], [4, 0.75], [8, 0.45]],
  half: [[-1, 14.4], [3, 15.4], [16.2, 15.5]],
};
const lv = (k, y) => tab(LV[k], y);
// half the hull's width at `a` forward and height y
function half(a, y) {
  const B = lv('half', y),
    b0 = lv('bow', y),
    s0 = lv('stn', y);
  if (a > b0) return B * Math.cos(Math.asin(clamp((a - b0) / (lv('max', y) - b0)) ** (1 / lv('bm', y)))) ** lv('bn', y);
  if (a < s0) return B * Math.cos(Math.asin(clamp((s0 - a) / (s0 - lv('min', y))) ** (1 / 0.8))) ** lv('sn', y);
  return B;
}
function hullSkin(S, ys, nb, ns, aft) {
  const G = [];
  const row = (f) => {
    const r = ys.map((y) => [...f(y), y]);
    G.push([...r, ...r.slice().reverse().map(([a, p, y]) => [a, -p, y])]);
  };
  const quarter = 1.5707;
  if (aft === undefined)
    for (let i = ns; i > 0; i--)
      row((y) => {
        const t = (i / ns) * quarter,
          s0 = lv('stn', y);
        return [s0 + (lv('min', y) - s0) * Math.sin(t) ** 0.8, lv('half', y) * Math.cos(t) ** lv('sn', y)];
      });
  else row(() => [aft, 15.5]);
  if (aft === undefined) row((y) => [lv('stn', y), lv('half', y)]);
  for (let i = 0; i <= nb; i++)
    row((y) => {
      const t = (i / nb) * quarter,
        b0 = lv('bow', y);
      return [b0 + (lv('max', y) - b0) * Math.sin(t) ** lv('bm', y), lv('half', y) * Math.cos(t) ** lv('bn', y)];
    });
  S.skin(G);
}
const DECK = [
  [134.4, 8], [133.4, 13], [131, 15.4], [128, 16.2], [66, 16.3], [31, 17], [25.3, 29], [0.2, 30.4], [-20.8, 29.6], [-76, 22], [-128, 13.4],
  [-133, 11], [-135, 7], [-135, -9], [-133, -13.4], [-130, -15.4], [-114, -15.8], [-77, -16.6], [-38, -17.4], [-11, -18], [13, -18], [31, -16.6],
  [128, -16.2], [131, -15.4], [133.4, -13], [134.4, -8],
];
const FD = 17; // flight deck above the water

function ship(L, far) {
  const S = new Frame(L, -2.5, 1.6, 0, BOW > 0 ? 0 : Math.PI);
  const grey = () => L.mat('metal', NAVY, { flood: 0.1, tint: 'cool' });
  // hull: black boot topping at the waterline, grey above, plated up to the flight deck at the bow
  L.mat('metal', [30, 31, 33]);
  hullSkin(S, [-1, 0.9], far ? 5 : 14, far ? 3 : 8);
  grey();
  hullSkin(S, far ? [0.9, 8, 16.2] : [0.9, 2.5, 4, 6, 8], far ? 6 : 16, far ? 3 : 9, far ? undefined : undefined);
  if (!far) {
    hullSkin(S, [8, 9.5, 11, 12.5, 14.4, 16.2], 18, 1, -122);
    // fantail under the round-down
    S.quad([-122, 15.5, 8], [-122, -15.5, 8], [-122, -15.5, 16.2], [-122, 15.5, 16.2]);
    L.mat('concrete', [92, 97, 100]);
    const fan = [];
    for (let i = 0; i <= 12; i++) fan.push([-122 - 7.9 * Math.sin((i / 12) * Math.PI) ** 0.5, Math.cos((i / 12) * Math.PI) * half(-122, 8)]);
    S.flat(fan, 8.02);
  }
  // flight deck
  grey();
  S.prism(DECK, FD - 0.9, FD, { roof: false });
  S.flat(DECK, FD - 0.9, true);
  L.mat('roof', [70, 74, 78]);
  L.B.style = 4;
  S.flat(DECK, FD);
  L.B.style = 0;
  // the angled deck hangs out over the water on the port side
  grey();
  const out = [[31, 17], [25.3, 29], [0.2, 30.4], [-20.8, 29.6], [-76, 22], [-122, 14.6]],
    root = (a) => Math.min(9.4 + Math.max(0, (-10 - a) / 112) * 5, 14.6);
  for (let i = 0; i + 1 < out.length; i++) {
    const [a, b] = [out[i + 1], out[i]];
    S.quad([a[0], 15.45, root(a[0])], [a[0], a[1] - 0.3, FD - 0.9], [b[0], b[1] - 0.3, FD - 0.9], [b[0], 15.45, root(b[0])]);
  }
  island(L, S, far);
  pavilion(L, S, far);
  if (far) {
    for (const [k, a, p, h] of PARK) {
      const o = PLANES[k] || k,
        F = S.sub(a, p, FD, h);
      L.mat('cable', o.c);
      const l = -o.b[o.b.length - 1][0];
      F.plate([[o.b[0][0], 0, 2.4], [-l * 0.2, l * 0.5, 2.2], [-l, 0, 2.6], [-l * 0.2, -l * 0.5, 2.2]], 1);
    }
    return S;
  }
  deckPaint(L, S);
  hullDetail(L, S, grey);
  for (const [k, a, p, h] of PARK) {
    const F = S.sub(a, p, FD + 0.02, h);
    typeof k === 'string' ? plane(F, k) : heli(F, k);
  }
  dress(L, S);
  return S;
}

function deckPaint(L, S) {
  const z = FD + 0.05,
    line = (a, b, w) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        x = ((b[1] - a[1]) / l) * w * 0.5,
        y = ((b[0] - a[0]) / l) * w * 0.5;
      S.flat([[a[0] - x, a[1] + y], [a[0] + x, a[1] - y], [b[0] + x, b[1] - y], [b[0] - x, b[1] + y]], z);
    };
  L.mat('trim', [206, 208, 204]);
  // angled landing area: edges and a dashed centre line
  const A0 = [-70, 3], A1 = [20, 24.5],
    d = [A1[0] - A0[0], A1[1] - A0[1]],
    l = Math.hypot(...d),
    n = [-d[1] / l, d[0] / l];
  for (const k of [-9.5]) line([A0[0] + n[0] * k, A0[1] + n[1] * k], [A1[0] + n[0] * k, A1[1] + n[1] * k], 0.35);
  for (let i = 0; i < 12; i++) {
    const t = i / 12,
      e = t + 0.045;
    line([A0[0] + d[0] * t, A0[1] + d[1] * t], [A0[0] + d[0] * e, A0[1] + d[1] * e], 0.5);
  }
  line([128, 0], [31, 0], 0.4);
  line([128, 15.2], [34, 15.9], 0.25);
  line([128, -15.2], [34, -15.6], 0.25);
  // 11 at the bow, read from ahead
  for (const p of [2, -2]) line([131, p], [126, p], 1.2);
  // catapult tracks and lift outlines
  L.mat('concrete', [44, 46, 48]);
  for (const p of [7.8, -7.8]) line([130, p], [72, p * 1.03], 0.5);
  const lift = (a0, a1, p0, p1) => {
    for (const [a, b] of [[[a0, p0], [a1, p0]], [[a0, p1], [a1, p1]], [[a0, p0], [a0, p1]], [[a1, p0], [a1, p1]]]) line(a, b, 0.22);
  };
  lift(7.5, 25, 17.2, 28.8);
  lift(66, 82, -7, 7);
  // arresting wires
  L.mat('cable', [70, 70, 72]);
  for (let i = 0; i < 4; i++) S.rod([-52 - i * 5, -6, z + 0.08], [-56 - i * 5, 18, z + 0.08], 0.04, 4);
}

function hullDetail(L, S, grey) {
  // hangar bays: tall roller doors, some open and lit
  const bays = [[84, 0], [68, 1], [50, 0], [34, 1], [14, 0], [-16, 1], [-36, 0], [-52, 1], [-90, 0], [-106, 1]];
  for (const s of [1, -1])
    for (const [a, lit] of bays) {
      if (s < 0 && a === -90) continue;
      L.mat('metal', [92, 99, 105]);
      S.box(a, s * 15.5, 10, 0.3, 8.4, 9, 0, true);
      S.box(a, s * 15.5, 10, 0.3, 12.2, 12.6, 0, true);
      for (const e of [-1, 1]) S.box(a + e * 4.85, s * 15.5, 0.35, 0.3, 9, 12.2);
      if (lit) L.mat('glow', [84, 66, 40]);
      else L.mat('metal', [74, 80, 85]);
      S.box(a, s * 15.5, 9.4, 0.12, 9, 12.2);
      if (lit) {
        L.mat('metal', [50, 54, 57]);
        for (let k = -3; k <= 3; k++) S.box(a + k * 1.3, s * 15.56, 0.12, 0.12, 9, 12.2);
      }
    }
  // strakes along the hull and the gallery walkway below the deck
  grey();
  for (const s of [1, -1]) {
    for (const y of [3, 7.9]) for (let i = 0; i < 12; i++) S.beam([-94 + i * 12, s * 15.5, y], [-82 + i * 12, s * 15.5, y], 0.12);
    S.box(-2 + (s > 0 ? 55 : 0), s * 16.6, s > 0 ? 96 : 200, 2.2, 13.1, 13.35, 0, true);
  }
  // sponsons with gun tubs, bays outside the hull line
  for (const [a, s, l] of [[104, 1, 16], [88, -1, 18], [-105, -1, 18], [-104, 1, 14], [42, -1, 12]]) {
    grey();
    const p0 = s * 14.8,
      p1 = s * 20,
      w = l / 2,
      A = [[a - w, p0], [a + w, p0], [a + w * 0.72, p1], [a - w * 0.72, p1]],
      B = [[a - w * 0.8, p0], [a + w * 0.8, p0], [a + w * 0.4, s * 15.8], [a - w * 0.4, s * 15.8]];
    L.loft(S.g(B), 8.6, S.g(A), 12.2, {});
    S.prism(A, 12.2, 13.3, { roof: 'same' });
    for (const e of l > 15 ? [-1, 1] : [0]) {
      const x = a + e * w * 0.42,
        y = s * 18.2,
        o = s * 0.5;
      grey();
      S.lathe(x, y, [[13.3, 1.9], [14.5, 1.9]], 12).lathe(x, y, [[13.3, 0.7], [14.7, 0.6], [15.1, 0]], 8);
      L.mat('metal', [96, 102, 107]);
      S.box(x, y, 1.3, 1.1, 14.2, 15.3, 0).rod([x, y + o, 14.9], [x + 3.2 * Math.sign(a), y + s * 2.4, 15.7], 0.11, 6);
    }
  }
  // whip aerials that fold out from the deck edge
  L.mat('cable', [150, 156, 160]);
  for (const [a, p] of [[74, -17], [58, -17], [-90, -16.4], [-94, 17.8]]) S.rod([a, p, 16], [a, p + Math.sign(p) * 2.5, 26], 0.09, 4, 0.03);
  // starboard deck-edge lift, held by brackets
  grey();
  S.box(-68, -21.2 - 3.6, 17.6, 8.6, FD - 1.1, FD - 0.06, 0, true);
  for (const a of [-75.5, -68, -60.5]) S.beam([a, -15.5, 9.5], [a, -28, FD - 1.2], 0.28).beam([a, -15.5, FD - 1.4], [a, -28.6, FD - 1.4], 0.2);
  for (const a of [-76.6, -59.4]) S.box(a, -15.7, 0.7, 0.6, 7, FD - 1);
  // hull number: 11 in white with a black shadow, following the plating
  const strip = (a0, a1, y0, y1, s, off) => {
    for (let i = 0; i < 6; i++) {
      const y = (k) => lerp(y0, y1, k / 6),
        P = (a, k) => [a + (y(k) - y0) * 0.42, s * (half(a + (y(k) - y0) * 0.42, y(k)) + off), y(k)],
        q = [P(a0, i), P(a1, i), P(a1, i + 1), P(a0, i + 1)];
      s > 0 ? S.quad(q[1], q[0], q[3], q[2]) : S.quad(...q);
    }
  };
  for (const s of [1, -1])
    for (const k of [0, 3.4]) {
      L.mat('trim', [24, 25, 27]);
      strip(103.6 + k, 105.4 + k, 6.1, 13.2, s, 0.1);
      L.mat('trim', WHITE, { flood: 0.4, tint: 'cool' });
      strip(104 + k, 105.4 + k, 6.5, 13.5, s, 0.2);
    }
  // anchors, portholes, name on the stern
  for (const s of [1, -1]) {
    L.mat('cable', DARK);
    const a = 117.5,
      p = s * (half(a, 9.5) + 0.25);
    S.rod([a, s * half(a, 10.6), 10.8], [a - 0.2, p, 8.4], 0.2, 6).beam([a - 1.2, p, 8.7], [a + 0.9, p, 8.4], 0.26);
    for (const y of [5.6, 10.7])
      for (let i = 0; i < 62; i++) {
        const x = -116 + i * 3.7;
        if (y > 9 && (x < 92 || x > 116)) continue;
        if (y < 9 && (i * 7) % 5 === 0) continue;
        if (Math.abs(x - 106) < 7 && y < 14) continue;
        L.mat('glow', (i * 13) % 7 < 4 ? [150, 112, 60] : [34, 32, 28]);
        const w = 0.22,
          h = (d) => s * (half(x + d, y) + 0.09),
          q = [[x - w, h(-w), y - w], [x + w, h(w), y - w], [x + w, h(w), y + w], [x - w, h(-w), y + w]];
        s > 0 ? S.quad(q[1], q[0], q[3], q[2]) : S.quad(...q);
      }
  }
  L.mat('trim', WHITE, { flood: 0.4, tint: 'cool' });
  const w = L.textWidth('INTREPID', 1.5);
  S.text('INTREPID', [-129.75, w / 2, 5.2], -Math.PI / 2, 1.5, 0.12);
  // stern: posts under the round-down, a rail and the ensign
  grey();
  for (const p of [-11, -4, 4, 11]) S.rod([-126.5, p, 8], [-128, p, 16.1], 0.22, 6);
  L.mat('bars', [180, 184, 186]);
  rail(S, [[-122, 15], [-127.5, 12.5], [-129.4, 6], [-129.4, -6], [-127.5, -12.5], [-122, -15]], 8.05, 1.1);
  // guard rail round the flight deck, except at the lift
  L.mat('bars', [168, 172, 174]);
  rail(S, [...DECK.slice(0, 17), [-59.2, -17]].filter((q) => q[0] > -77.1 || q[1] > -16.6), FD, 1.15, [[-77, -16.6]]);
  rail(S, [[-59, -17], ...DECK.slice(18), DECK[0]], FD, 1.15);
}
function rail(S, P, z, h) {
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]];
    if (a[0] === -77 && b[0] === -59.2) continue;
    S.L.B.base = S.y + z;
    S.L.B.top = S.y + z + h;
    S.sheet([...a, z], [...b, z], [...b, z + h], [...a, z + h]);
  }
}

function island(L, S, far) {
  const I = S.sub(10.5, -12.4, FD),
    grey = (k = 0) => L.mat('metal', NAVY.map((v) => v + k), { flood: 0.16, tint: 'cool' });
  // block with cut corners
  const blk = (a0, a1, w, z0, z1, c = 1.2, b = false) =>
    I.prism([[a0, -w + c * 0.5], [a0 + c * 0.5, -w], [a1 - c * 1.6, -w], [a1, -w + c], [a1, w - c], [a1 - c * 1.6, w], [a0 + c * 0.5, w], [a0, w - c * 0.5]], z0, z1, { roof: 'same', bottom: b });
  const band = (a0, a1, w, z, h) => {
    L.mat('glow', PANE);
    blk(a0, a1, w, z, z + h);
  };
  grey();
  blk(-16.5, 15.6, 4.2, 0, 3.4);
  blk(-14, 14.6, 3.9, 3.4, 6.6);
  blk(-1, 14.2, 3.7, 6.6, 9.4);
  blk(1, 13.6, 3.5, 9.4, 12.4);
  if (far) {
    blk(2.5, 9, 2.4, 12.4, 15);
    L.mat('metal', [70, 74, 78]);
    I.box(-7.6, 0, 9, 5, 6.6, 18);
    grey();
    I.beam([0, 0, 12], [0, 0, 35], 0.6).beam([0, -5.5, 24], [0, 5.5, 24], 0.25);
    I.plate([[-3, -2.5, 26], [-3, 2.5, 26], [-3, 2.5, 29], [-3, -2.5, 29]], 0.4);
    return;
  }
  blk(-17, 16.4, 4.9, 3.3, 3.5, 1.2, true);
  blk(-14.6, 15.8, 4.7, 6.5, 6.7, 1.2, true);
  blk(-1.6, 15.4, 4.9, 9.2, 9.4, 1.2, true);
  blk(0.4, 14.8, 4.6, 12.3, 12.6, 1.2, true);
  blk(3, 9.5, 2.3, 12.6, 14.8);
  // bridge windows: flag bridge below, navigating bridge above
  band(2, 14.26, 3.76, 7.6, 1.05);
  band(3, 13.66, 3.56, 10.5, 1.1);
  grey(-20);
  for (let i = 0; i < 9; i++)
    for (const s of [1, -1]) {
      I.box(3 + i * 1.15, s * 3.76, 0.16, 0.16, 7.5, 8.75);
      I.box(3.6 + i * 1.02, s * 3.56, 0.16, 0.16, 10.4, 11.7);
    }
  for (let i = -2; i <= 2; i++) (I.box(14.26, i * 1.1, 0.16, 0.16, 7.5, 8.75), I.box(13.66, i * 1.05, 0.16, 0.16, 10.4, 11.7));
  // doors, vents and portholes on the lower levels
  for (const s of [1, -1])
    for (let i = 0; i < 8; i++) {
      const x = -13.5 + i * 3.5;
      if (i === 2 || i === 6) (L.mat('metal', [84, 90, 95]), I.box(x, s * 4.2, 0.95, 0.16, 0.25, 2.2));
      else (L.mat('glow', i % 3 ? [150, 112, 60] : [40, 36, 30]), I.box(x, s * 4.2, 0.42, 0.14, 1.7, 2.1).box(x, s * 3.9, 0.42, 0.14, 4.9, 5.3));
    }
  // rails on every platform
  L.mat('bars', [170, 175, 178]);
  const loop = (a0, a1, w) => [[a0, -w], [a1 - 1.9, -w], [a1, -w + 1.2], [a1, w - 1.2], [a1 - 1.9, w], [a0, w]];
  rail(I, loop(-16.8, 16.2, 4.8), 3.5, 1);
  rail(I, loop(-14.4, 15.6, 4.6), 6.7, 1);
  rail(I, loop(-1.5, 15.2, 4.8), 9.4, 1);
  rail(I, loop(0.5, 14.6, 4.5), 12.6, 1);
  // big lit 11 on both sides
  for (const s of [1, -1])
    for (const x of [-9.4, -6.4]) {
      L.mat('trim', WHITE, { flood: 0.8 });
      I.box(x, s * 2.72, 1.05, 0.2, 8.6, 14.6);
      L.mat('glow', WARM);
      for (let k = 0; k < 7; k++) I.box(x, s * 2.86, 0.18, 0.14, 8.95 + k * 0.85, 9.13 + k * 0.85);
    }
  // funnel, with a raked black cap
  grey(-6);
  const oval = (a, l, w, n = 14) => Array.from({ length: n }, (_, i) => [a + Math.cos((i / n) * 6.28319) * l, Math.sin((i / n) * 6.28319) * w]);
  I.prism([[-13, -2.7], [-3, -2.7], [-2, -1.6], [-2, 1.6], [-3, 2.7], [-13, 2.7]], 6.6, 15.4, { roof: 'same' });
  L.loft(I.g(oval(-7.8, 4.6, 2.4)), FD + 15.4, I.g(oval(-8.4, 4.2, 2.2)), FD + 18, {});
  L.mat('metal', [34, 35, 37]);
  L.loft(I.g(oval(-8.4, 4.35, 2.35)), FD + 17.6, I.g(oval(-8.8, 4.2, 2.2)), FD + 19.2, { roof: 'same' });
  L.mat('cable', [150, 154, 156]);
  for (const s of [1, -1]) I.rod([-3.4, s * 1.9, 15.4], [-4, s * 1.9, 19.6], 0.16, 6);
  // lattice mast
  grey(8);
  const M0 = 14.6, M1 = 28.5,
    leg = (z) => lerp(1.7, 0.55, (z - M0) / (M1 - M0)),
    mx = 0.4,
    C = [[1, 1], [-1, 1], [-1, -1], [1, -1]],
    at = (k, z) => [mx + C[k % 4][0] * leg(z), C[k % 4][1] * leg(z), z];
  I.box(mx, 0, 4.2, 4.2, 12.4, 14.7);
  for (let k = 0; k < 4; k++) {
    I.beam(at(k, M0), at(k, M1), 0.13);
    for (let i = 0; i < 6; i++) {
      const z0 = lerp(M0, M1, i / 6),
        z1 = lerp(M0, M1, (i + 1) / 6);
      I.beam(at(k + (i & 1), z0), at(k + 1 - (i & 1), z1), 0.07).beam(at(k, z1), at(k + 1, z1), 0.07);
    }
  }
  I.box(mx, 0, 4.6, 4.6, 21.2, 21.45, 0, true).box(mx, 0, 3.6, 3.6, M1, M1 + 0.25, 0, true);
  I.rod([mx, 0, M1], [mx, 0, 37], 0.2, 6, 0.07);
  I.beam([mx, -6, 25.2], [mx, 6, 25.2], 0.14).beam([mx, -3.4, 32.4], [mx, 3.4, 32.4], 0.1);
  for (const s of [1, -1]) I.rod([mx, s * 6, 25.2], [mx, s * 0.7, 28], 0.05, 4).rod([mx, s * 5.6, 25.2], [mx, s * 5.6, 27.4], 0.06, 4).rod([mx, s * 3.2, 32.4], [mx, s * 3.2, 34], 0.05, 4);
  L.mat('bars', [170, 175, 178]);
  rail(I, [[-1.8, -2.2], [2.6, -2.2], [2.6, 2.2], [-1.8, 2.2], [-1.8, -2.2]], 21.45, 1);
  // long mattress radar on the mast platform
  const net = (F, w, h, z, b) => {
    for (const x of [-w / 2, w / 2]) F.beam([0, x, z], [0, x, z + h], b);
    for (let i = 0; i <= 3; i++) F.beam([0, -w / 2, z + (h * i) / 3], [0, w / 2, z + (h * i) / 3], b * 0.8);
    for (let i = 1; i < 9; i++) F.beam([0.05, -w / 2 + (w * i) / 9, z], [0.05, -w / 2 + (w * i) / 9, z + h], b * 0.55);
  };
  L.mat('cable', [176, 182, 186]);
  const R1 = I.sub(mx + 2.3, 0, 0, 0.35);
  net(R1, 9, 2.6, 22.3, 0.08);
  R1.rod([0, 0, 21.4], [0, 0, 22.6], 0.2, 6).beam([0.1, 0, 23.6], [1.4, 0, 23.6], 0.06);
  // dish on the pilot house and one on the funnel platform
  const dish = (F, z, r) => {
    F.rod([0, 0, z - r - 0.9], [0, 0, z - r * 0.2], 0.28, 7);
    F.box(-0.5, 0, 1, 1.2, z - 0.7, z + 0.3);
    const G = [0.02, 0.35, 0.7, 1].map((k) => Array.from({ length: 15 }, (_, j) => [0.25 + k * k * r * 0.35, Math.cos((j / 14) * 6.28319) * r * k, z + Math.sin((j / 14) * 6.28319) * r * k]));
    F.skin(G, true);
    // the hollow side
    L.B.kind = 6;
    F.skin(G.slice().reverse().map((q) => q.map(([x, y, h]) => [x + 0.05, y, h])).map((q) => q.slice().reverse()), true);
    for (let j = 0; j < 3; j++) F.rod([0.25 + r * 0.35, Math.cos(j * 2.1) * r, z + Math.sin(j * 2.1) * r], [r * 0.9, 0, z], 0.04, 4);
    F.box(r * 0.9, 0, 0.3, 0.3, z - 0.15, z + 0.15, 0, true);
  };
  L.mat('cable', [184, 190, 194]);
  dish(I.sub(6.4, 0, 0, -0.5), 18, 2.1);
  L.mat('cable', [184, 190, 194]);
  I.box(-13.6, 0, 3.4, 3.4, 12, 12.3, 0, true).beam([-13, 0, 7], [-13.6, 0, 12], 0.4);
  dish(I.sub(-13.6, 0, 0, 2.6), 15, 1.6);
  L.mat('cable', [184, 190, 194]);
  net(I.sub(mx, 0, 0, -0.9), 3.4, 0.9, M1 + 0.9, 0.06);
  I.rod([mx, 0, M1], [mx, 0, M1 + 1.2], 0.14, 6);
  // gun director, searchlights, liferafts
  grey(6);
  I.lathe(11.2, 0, [[12.6, 1], [13.6, 1], [14.5, 0.8], [14.6, 0]], 10).box(11.9, 0, 1, 2.6, 13.4, 14.1);
  L.mat('trim', [226, 226, 220]);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) I.rod([-12.4 + i * 1.9, s * 4.45, 4.2], [-11.2 + i * 1.9, s * 4.45, 4.2], 0.34, 7);
  // red masthead lamps
  L.mat('glow', [255, 60, 40]);
  I.box(mx, 0, 0.35, 0.35, 37, 37.35, 0, true);
  L.bead(...I.p([mx, 0, 37.2]));
  // lights under the platforms, on the deck side
  L.mat('glow', WARM);
  for (const s of [1, -1]) for (let i = 0; i < 6; i++) I.box(-14 + i * 5.6, s * 4.5, 0.4, 0.16, 3.1, 3.24, 0, true);
}

// the white pavilion over the shuttle Enterprise, and the grey workshop tent aft of the island
function pavilion(L, S, far) {
  const vault = (a0, a1, pc, w, hh, round, nx, ny) => {
    const G = [];
    for (let i = 0; i <= nx; i++) {
      const t = i / nx,
        e = Math.min(1, Math.min(t, 1 - t) * (a1 - a0) / round),
        k = Math.sqrt(1 - (1 - e) ** 2) * 0.94 + 0.06,
        // the roof climbs towards the shuttle's tail at the after end
        h = hh(t) * (0.45 + 0.55 * k),
        q = w * (0.72 + 0.28 * k);
      G.push(
        Array.from({ length: ny + 1 }, (_, j) => {
          const g = (j / ny) * Math.PI;
          return [lerp(a0, a1, t), pc + (q / 2) * Math.sign(Math.cos(g)) * Math.abs(Math.cos(g)) ** 0.62, h * Math.sin(g) ** 0.8];
        }),
      );
    }
    return G;
  };
  const P = S.sub(0, 0, FD),
    hh = (t) => lerp(18, 13.5, t),
    G = vault(-128, -72, 0.6, 25, hh, 9, far ? 6 : 28, far ? 6 : 18);
  L.mat('cable', [226, 230, 232], { flood: 0.34, tint: 'cool' });
  P.skin(G);
  for (const i of [0, G.length - 1]) {
    const r = G[i],
      m = r.length >> 1;
    for (let j = 0; j + 1 < r.length; j++) {
      const c = [r[0][0], 0.6, 0];
      i ? L.tri(P.p(c), P.p(r[j]), P.p(r[j + 1])) : L.tri(P.p(c), P.p(r[j + 1]), P.p(r[j]));
    }
  }
  if (far) return;
  // ribs, a dark plinth and the doors at the forward end
  L.mat('cable', [168, 174, 178]);
  for (let i = 2; i < G.length - 1; i += 3) for (let j = 0; j + 1 < G[i].length; j++) P.beam(G[i][j], G[i][j + 1], 0.09);
  L.mat('metal', [88, 96, 104]);
  P.prism([[-127, -10], [-124, -12.4], [-76, -12.4], [-73, -10], [-73, 11.2], [-76, 13.6], [-124, 13.6], [-127, 11.2]], 0, 1.1);
  L.mat('metal', [58, 64, 70]);
  P.box(-71.4, 0.6, 3.4, 8, 0, 3.6);
  L.mat('glow', [120, 104, 80]);
  P.box(-69.72, 0.6, 0.1, 6.8, 0.2, 3);
  L.mat('metal', [58, 64, 70]);
  for (let i = -2; i <= 2; i++) P.box(-69.66, 0.6 + i * 1.7, 0.14, 0.14, 0, 3.2);
  L.mat('glow', [255, 236, 206]);
  P.box(-71.4, 0.6, 3.8, 8.4, 3.62, 3.74, 0, true);
  const w = L.textWidth('ENTERPRISE', 1.9);
  L.mat('trim', [40, 58, 92]);
  P.text('ENTERPRISE', [-100 + w / 2, 13.45, 3], Math.PI, 1.9, 0.14);
  P.text('ENTERPRISE', [-100 - w / 2, -12.25, 3], 0, 1.9, 0.14);
  // workshop tent
  const T = vault(-45, -21, -7, 13.5, () => 6.4, 0.8, 8, 10);
  L.mat('cable', [150, 156, 160]);
  P.skin(T);
  L.mat('metal', [96, 102, 106]);
  for (const i of [1, 3, 5, 7]) for (let j = 0; j + 1 < T[i].length; j++) P.beam(T[i][j], T[i][j + 1], 0.07);
  P.box(-20.95, -7, 0.3, 5, 0, 4);
  // tow tractors and crates about the deck
  L.mat('cable', [204, 160, 38]);
  for (const [a, p, r] of [[33.5, -1, 0.4], [-52, -9, 1.2], [73, 4.4, 0]]) {
    const F = P.sub(a, p, 0, r);
    L.mat('cable', [204, 160, 38]);
    F.box(0, 0, 3, 1.6, 0.35, 1.1).box(-0.9, 0, 0.9, 1.5, 1.1, 1.5);
    L.mat('cable', [26, 26, 28]);
    for (const x of [1, -1]) for (const s of [1, -1]) F.rod([x, s * 0.7, 0.32], [x, s * 0.86, 0.32], 0.32, 7);
  }
}

// signal flags and light bulbs over the ship from bow to mast to stern, lamps round the deck edge
const FLAGS = [[196, 34, 40], [240, 236, 226], [28, 62, 148], [238, 190, 40], [30, 32, 36], [232, 96, 40]];
function bulb(L, q, r = 0.11) {
  L.lathe(q[0], q[1], [[q[2] - r, 0], [q[2], r], [q[2] + r, 0]], 4, { smooth: false });
}
function dress(L, S) {
  const top = [10.9, -12.4, FD + 36.4];
  for (const [end, n] of [[[133, 0, FD + 1.4], 62], [[-66, -3, FD + 1.4], 40]]) {
    const at = (t) => [lerp(top[0], end[0], t), lerp(top[1], end[1], t), lerp(top[2], end[2], t) - Math.sin(t * Math.PI) * 3];
    L.mat('cable', [90, 92, 96]);
    for (let i = 0; i < 12; i++) S.beam(at(i / 12), at((i + 1) / 12), 0.03);
    for (let i = 2; i < n; i++) {
      const q = at(i / n),
        r = at((i + 0.62) / n);
      if (i % 2) {
        L.mat('glow', WARM);
        bulb(L, S.p([q[0], q[1], q[2] - 0.2]), 0.13);
        if (i % 6 === 1) L.bead(...S.p([q[0], q[1], q[2] - 0.2]));
      }
      const h = 1.5,
        c = FLAGS[(i * 5) % 6],
        d = FLAGS[(i * 7 + 2) % 6],
        m = (a, b, y) => [lerp(q[0], r[0], a), lerp(q[1], r[1], a) + 0.16 * Math.sin(b * 3 + i), lerp(q[2], r[2], a) - y];
      L.mat('awning', c);
      L.mat('trim', c);
      S.sheet(m(0, 0, h), m(0.5, 1, h), m(0.5, 1, 0.1), m(0, 0, 0.1));
      L.mat('trim', d);
      S.sheet(m(0.5, 1, h), m(1, 2, h), m(1, 2, 0.1), m(0.5, 1, 0.1));
    }
  }
  // lamps along the edge of the flight deck
  for (let i = 0; i < DECK.length; i++) {
    const a = DECK[i],
      b = DECK[(i + 1) % DECK.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.floor(l / 4.5);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        q = S.p([lerp(a[0], b[0], t) * 1.001, lerp(a[1], b[1], t) * 1.012, FD - 0.35]);
      L.mat('glow', WARM);
      bulb(L, q, 0.12);
      if (k % 3 === 1) L.bead(...q);
    }
  }
  // ensign at the stern, jack at the bow
  const flag = (a, p, z, w) => {
    const h = w * 0.55,
      wave = (t) => p + Math.sin(t * 5) * 0.12 * w * t,
      G = (t, y) => [a - t * w, wave(t), z - y * h];
    for (let r = 0; r < 7; r++)
      for (let k = 0; k < 4; k++) {
        const blue = r < 4 && k < 2;
        L.mat('trim', blue ? [36, 48, 104] : r % 2 ? [236, 232, 224] : [186, 34, 44]);
        S.sheet(G(k / 4, (r + 1) / 7), G((k + 1) / 4, (r + 1) / 7), G((k + 1) / 4, r / 7), G(k / 4, r / 7));
      }
  };
  L.mat('cable', [200, 204, 206]);
  S.rod([-133.4, 0, FD], [-134.6, 0, FD + 9], 0.1, 6, 0.05).rod([133.4, 0, FD], [133.4, 0, FD + 5], 0.07, 5);
  flag(-134.7, 0, FD + 8.8, 5);
  flag(133.3, 0, FD + 4.9, 2.4);
}

// ---------- Growler, bow to the shore ----------
function growler(L, far) {
  const F = new Frame(L, -62, -69.2, 0, Math.PI),
    n = far ? 6 : 16;
  L.mat('cable', [50, 54, 58], { flood: 0.1, tint: 'cool' });
  F.tube([[48.4, 0.7, 0.12, 2.1], [45, 0.2, 1.2, 2.7], [38, -0.4, 2.7, 3.2], [28, -1, 3.8, 3.7], [10, -1.1, 4.1, 3.9], [-20, -1.1, 4.1, 3.9], [-35, -1.2, 3, 3.5], [-44, -1.4, 1.3, 2.3], [-48, -1.5, 0.2, 1.3]], n);
  // round-shouldered box along the body: rows of [x, half width, height of the top]
  const box = (rows, z0, m) =>
    F.skin(
      rows.map(([x, w, h]) =>
        Array.from({ length: m + 1 }, (_, j) => {
          const g = (j / m) * Math.PI,
            c = Math.cos(g);
          return [x, w * Math.sign(c) * Math.abs(c) ** 0.45, z0 + (h - z0) * Math.sin(g) ** 0.45];
        }),
      ),
    );
  L.mat('cable', [58, 62, 66], { flood: 0.12, tint: 'cool' });
  // walking deck, then the boxy missile hangar swelling out of the bow
  F.prism([[14.5, 2.2], [-30, 2.2], [-42, 0.9], [-42, -0.9], [-30, -2.2], [14.5, -2.2]], 1, 3.05);
  box([[46, 0.3, 2.9], [42, 1.4, 3.6], [37, 2.6, 5], [33, 3.25, 6], [28, 3.4, 6.3], [14.4, 3.4, 6.3]], 0.6, far ? 4 : 16);
  F.quad([14.4, 3.3, 0.6], [14.4, -3.3, 0.6], [14.4, -3, 6.1], [14.4, 3, 6.1]);
  // sail
  const sail = (k) => [[3.4, 0], [2.4, 0.95 * k], [0, 1.3 * k], [-5, 1.2 * k], [-8, 0.2], [-8, -0.2], [-5, -1.2 * k], [0, -1.3 * k], [2.4, -0.95 * k]];
  F.prism(sail(1), 3, 9.2);
  if (far) return;
  L.mat('cable', DARK);
  for (const s of [1, -1]) F.plate(L.ring(0, 0, 1.35, 14).map(([a, b]) => [14.32, s * 1.55 + a, 4.35 + b]), 0.14);
  F.prism(sail(0.9), 9.2, 9.7).box(-4.2, 0, 2.6, 0.9, 9.7, 11);
  for (const [x, z, r] of [[0.6, 14.4, 0.11], [-0.8, 13.6, 0.13], [-2.4, 12.8, 0.18], [-5.4, 12, 0.12]]) F.rod([x, 0, 9], [x, 0, z], r, 6);
  F.box(-2.4, 0, 0.3, 1.8, 12.8, 13.3).box(-0.8, 0, 0.5, 0.3, 13.6, 13.9);
  L.mat('glow', PANE);
  for (const s of [1, -1]) F.quad([2.5, s * 0.96 + s * 0.02, 8.2], [1.2, s * 1.18, 8.2], [1.2, s * 1.18, 8.7], [2.5, s * 0.98, 8.7]).quad([2.5, s * 0.98, 8.7], [1.2, s * 1.18, 8.7], [1.2, s * 1.18, 8.2], [2.5, s * 0.98, 8.2]);
  L.mat('trim', WHITE, { flood: 0.3 });
  const w = L.textWidth('577', 1.5);
  F.text('577', [-1.4 - w / 2, -1.34, 5.6], 0.02, 1.5, 0.1);
  F.text('577', [-1.4 + w / 2, 1.34, 5.6], Math.PI - 0.02, 1.5, 0.1);
  // Regulus missile on its launcher between hangar and sail
  L.mat('cable', [96, 100, 104]);
  F.beam([5.2, 0.7, 3.4], [12.8, 0.7, 3.9], 0.12).beam([5.2, -0.7, 3.4], [12.8, -0.7, 3.9], 0.12).box(9, 0, 1.6, 1.6, 3, 3.6);
  const R = F.sub(9, 0, 3.5);
  L.mat('cable', [40, 62, 120]);
  R.tube([[4.7, 1.45, 0.12], [4.3, 1.45, 0.42], [2, 1.3, 0.7], [-2, 1.1, 0.7], [-4.2, 1, 0.45]], 10);
  L.mat('cable', [214, 216, 214]);
  R.both([[1.2, 0.5, 1.2], [-1.3, 2.3, 1.15], [-2.2, 2.3, 1.15], [-1.6, 0.5, 1.1]], 0.1).plate([[-2.6, 0, 1.6], [-3.9, 0, 3.1], [-4.6, 0, 3.1], [-4.3, 0, 1.3]], 0.1);
  // rails, hatches and a string of lamps along the deck
  L.mat('bars', [150, 154, 156]);
  for (const s of [1, -1]) rail(F, s > 0 ? [[-8.5, 2.1], [-30, 2.1], [-41.6, 0.8]] : [[-41.6, -0.8], [-30, -2.1], [4, -2.1]], 3.05, 1);
  L.mat('cable', DARK);
  for (const x of [-14, -27]) F.lathe(x, 0, [[3, 0.6], [3.4, 0.6], [3.5, 0]], 10);
  L.mat('glow', WARM);
  for (let i = 0; i < 20; i++) bulb(L, F.p([lerp(0, 45, i / 20), 0, lerp(13.2, 4.5, i / 20) - Math.sin((i / 20) * Math.PI) * 1.2]), 0.1);
  for (let i = 0; i < 20; i++) bulb(L, F.p([lerp(-5.4, -46, i / 20), 0, lerp(12, 2.6, i / 20) - Math.sin((i / 20) * Math.PI) * 1.4]), 0.1);
  // gangway from the pier
  L.mat('metal', [150, 156, 160]);
  F.box(-20, -5.1, 1.8, 7, 2.9, 3.1, 0, true).box(-20, -9.4, 1.8, 2.4, 0, 1.5).box(-20, -8.6, 1.8, 1, 1.5, 3);
  L.mat('bars', [200, 204, 206]);
  for (const x of [-20.9, -19.1]) rail(F, [[x, -1.8], [x, -10.4]], 3.1, 1.05);
}

// ---------- Concorde at the river end of the pier, nose to the water ----------
function concorde(L, far) {
  const F = new Frame(L, 92, -34, 0, 0);
  if (far) {
    const o = PLANES.concorde;
    L.mat('cable', o.c, { flood: 0.28, tint: 'cool' });
    F.tube([0, 2, 4, 6, 8, 9].map((i) => o.b[i]), 6);
    F.both([[13.5, 0.9, 4.4], [2, 3.8, 4.4], [-18, 12.4, 4.2], [-22, 12.6, 4.2], [-23, 0.9, 4.4]], 0.35);
    F.plate([[-13.5, 0, 6.6], [-24, 0, 12.2], [-27, 0, 12.2], [-29.4, 0, 6.7]], 0.35);
    return;
  }
  plane(F, 'concorde');
  // four engines in two boxes under the wing
  for (const s of [1, -1]) {
    L.mat('cable', [214, 217, 218]);
    const y0 = 3.6, y1 = 6.9, q = (x, y, z) => [x, s * y, z];
    const A = [[-9.5, 2.5], [-21, 2.45], [-24, 2.75]];
    for (let i = 0; i < 2; i++) {
      const [a, b] = [A[i], A[i + 1]],
        k = (P) => (s > 0 ? S4(F, P) : S4(F, P.reverse()));
      k([q(a[0], y1, a[1]), q(b[0], y1, b[1]), q(b[0], y1, 4.2), q(a[0], y1, 4.25)].reverse());
      k([q(a[0], y0, a[1]), q(b[0], y0, b[1]), q(b[0], y0, 4.2), q(a[0], y0, 4.25)]);
      k([q(a[0], y0, a[1]), q(a[0], y1, a[1]), q(b[0], y1, b[1]), q(b[0], y0, b[1])]);
    }
    L.mat('cable', [26, 27, 29]);
    F.sheet(q(-9.6, y0, 2.6), q(-9.6, y1, 2.6), q(-9.6, y1, 4.25), q(-9.6, y0, 4.25));
    for (const e of [4.4, 6.1]) F.rod([-23.4, s * e, 3.5], [-25, s * e, 3.5], 0.72, 10, 0.6);
    F.sheet(q(-24, y0, 2.8), q(-24, y1, 2.8), q(-24, y1, 4.2), q(-24, y0, 4.2));
    // cabin windows and a thin cheat line
    for (let i = 0; i < 40; i++) {
      const x = 19 - i * 0.92;
      L.mat('glow', [58, 52, 44]);
      const y = s * 1.445;
      const P = [[x, y, 5.62], [x + 0.2, y, 5.62], [x + 0.2, y, 5.9], [x, y, 5.9]];
      s < 0 ? F.quad(...P) : F.quad(...P.reverse());
    }
    L.mat('trim', [38, 52, 96]);
    const c = [[19, s * 1.45, 5.12], [-15, s * 1.45, 5.12], [-15, s * 1.45, 5.24], [19, s * 1.45, 5.24]];
    s > 0 ? F.quad(...c.reverse()) : F.quad(...c.reverse().map((_, i, a) => a[3 - i]).reverse());
  }
  // cockpit glass above the lowered nose
  L.mat('cable', [20, 24, 30]);
  F.tube([[26.2, 4.95, 0.5, 0.25], [25.4, 5.3, 0.72, 0.52], [24.4, 5.65, 0.86, 0.62], [23.4, 5.8, 0.7, 0.55]], 10);
  // steps, rails and floodlights round the stand
  L.mat('metal', [168, 174, 178]);
  L.stairs(F.p([17, 9.5]).slice(0, 2), F.p([17, 3.4]).slice(0, 2), 2, 0, 4.2, 14);
  F.box(17, 2.4, 2.2, 2, 3.9, 4.2, 0, true);
  for (const y of [1.7, 3.2]) for (const x of [16.1, 17.9]) F.rod([x, y, 0], [x, y, 4], 0.08, 5);
  L.mat('bars', [190, 194, 196]);
  rail(F, [[15.9, 3.4], [15.9, 1.5]], 4.2, 1.05);
  rail(F, [[18.1, 1.5], [18.1, 3.4]], 4.2, 1.05);
  rail(F, [[33, -8], [33, 8], [14, 11.4], [-26, 15.4], [-34, 6], [-34, -6], [-26, -11], [14, -11], [33, -8]].map(([x, y]) => [x, Math.min(y, 13)]), 0, 1.05);
  for (const [x, y] of [[22, 9], [22, -9], [0, 12], [0, -10.6], [-30, 8], [-30, -8]]) {
    L.mat('metal', [50, 54, 58]);
    F.box(x, y, 0.7, 0.7, 0, 0.45);
    L.mat('glow', [230, 236, 255]);
    F.box(x, y, 0.5, 0.5, 0.46, 0.54);
    L.light(...F.p([x, y]).slice(0, 2), 11, [0.55, 0.62, 0.8]);
  }
}
const S4 = (F, P) => F.quad(...P);

// ---------- the pier: entrance hall, stair tower and bridge, rails, fenders, festoon lights ----------
function pier(L, far) {
  const hall = [[-131, -27], [-136.8, -27], [-136.8, -41.6], [-92.3, -41.6], [-92.1, -17.4], [-131, -17.4]];
  L.facade('glass', [120, 132, 138], { seed: 90 });
  L.prism(hall, 0, 8.6, { roof: [96, 100, 102] });
  L.mat('metal', [86, 94, 100]);
  L.prism(hall.map(([u, v]) => [u + (u < -120 ? -0.9 : 0.9), v + (v > -30 ? 0.6 : -0.9)]), 8.6, 9.5, { roof: 'same', bottom: true });
  if (far) return;
  L.mat('glow', [255, 246, 230]);
  const w = L.textWidth('INTREPID MUSEUM', 1.25);
  L.text('INTREPID', [-137.9, -28.6, 9.8], -Math.PI / 2, 1.7, 0.11);
  L.text('INTREPID MUSEUM', [-112 + w / 2, -42.7, 9.8], Math.PI, 1.25, 0.08);
  L.mat('metal', [86, 94, 100]);
  L.box(-138.6, -34.4, 3.4, 9, 3.6, 3.85, 0, true);
  for (const v of [-30.4, -38.4]) L.rod([-140, v, 0], [-140, v, 3.6], 0.1, 6);
  L.light(-139, -34, 14, [1, 0.8, 0.5]);
  // stair and lift tower with a covered bridge into the hangar deck
  L.facade('glass', [130, 142, 148], { seed: 31 });
  L.prism(L.rect(31, -34.6, 11, 9.6), 0, 12.6, { roof: [90, 94, 98] });
  L.mat('metal', [86, 94, 100]);
  for (const [u, v] of [[25.5, -39.4], [36.5, -39.4], [36.5, -29.8], [25.5, -29.8]]) L.box(u, v, 0.5, 0.5, 0, 13.4);
  L.box(31, -34.6, 11.9, 10.5, 12.65, 13.1, 0, true);
  L.box(31, -21.9, 3.6, 16, 8, 8.3, 0, true).box(31, -21.9, 4, 16, 11.3, 11.5, 0, true);
  L.mat('glow', [255, 214, 150]);
  L.box(31, -21.9, 0.25, 15.6, 11.2, 11.27, 0, true);
  L.mat('metal', [150, 156, 160]);
  for (const s of [-1.75, 1.75]) for (let i = 0; i < 7; i++) L.box(31 + s, -29.4 + i * 2.5, 0.14, 0.14, 8.3, 11.3);
  L.mat('bars', [200, 204, 206]);
  const Z = new Frame(L, 0, 0, 0, 0);
  for (const s of [-1.75, 1.75]) rail(Z, [[31 + s, -29.4], [31 + s, -14.2]], 8.3, 1.1);
  for (const v of [-26, -18.4]) (L.mat('metal', [86, 94, 100]), L.box(31, v, 0.5, 0.5, 0, 8));
  // kerb and rail round the edge of the pier; the service strip beside the ship is fenced
  const edge = [[-150, -61.6], [-51.3, -60.9], [138.4, -63.9], [142.2, -63.3], [145.6, -61], [147, -58.4], [147.5, -17.4]];
  L.mat('concrete', [128, 126, 120]);
  for (let i = 0; i + 1 < edge.length; i++) {
    const [a, b] = [edge[i], edge[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l + 0.3, 0.6, -0.6, 0.28, Math.atan2(b[1] - a[1], b[0] - a[0]));
  }
  L.box(28, -15.9, 239, 0.6, -0.6, 0.28);
  L.mat('bars', [150, 156, 160]);
  rail(Z, edge.map(([u, v]) => [u, v]), 0.28, 1.05);
  rail(Z, [[-91, -17], [-33, -17], [-31, -30], [25, -30]], 0, 1.1);
  rail(Z, [[37, -26.5], [74, -21.6], [100, -17.4], [147, -17.4]], 0, 1.1);
  // piles and fenders between hull and pier, bollards and mooring lines
  L.mat('wood', [92, 74, 56]);
  for (let u = -86; u < 140; u += 9) L.cyl(u, -15, 0.32, -1, 1.1, 6);
  const S = new Frame(L, -2.5, 1.6, 0, BOW > 0 ? 0 : Math.PI),
    s = BOW > 0 ? -1 : 1;
  for (const [a, u] of [[116, 128], [112, 96], [70, 88], [-60, -50], [-100, -84], [-104, -70]]) {
    L.mat('metal', [34, 36, 38]);
    L.lathe(u, -17.9, [[0, 0.45], [0.2, 0.32], [0.75, 0.3], [0.85, 0.5], [1, 0.45], [1.02, 0]], 10);
    const q = S.p([BOW * a, s * half(BOW * a, 7.6), 7.6]);
    L.mat('cable', [150, 138, 110]);
    for (const k of [0, 0.35]) {
      const at = (t) => [lerp(u + k, q[0] + k, t), lerp(-17.9, q[1], t), lerp(0.7, q[2], t) - Math.sin(t * Math.PI) * 0.5];
      for (let i = 0; i < 4; i++) L.beam(at(i / 4), at((i + 1) / 4), 0.05);
    }
  }
  // lamp posts with strings of bulbs zigzagging over the pier
  const post = [];
  for (let i = 0; i < 8; i++) post.push([-84 + i * 19, i % 2 ? -56.5 : -31.6]);
  for (const [u, v] of post) {
    L.mat('metal', [52, 58, 64]);
    L.rod([u, v, 0], [u, v, 7], 0.11, 7, 0.07).cyl(u, v, 0.26, 0, 0.7, 8);
    L.mat('glow', [255, 214, 150]);
    L.ball(u, v, 7.15, 0.24, 7);
    L.bead(u, v, 7.15);
    L.light(u, v, 13, [1, 0.78, 0.46]);
  }
  for (let i = 0; i + 1 < post.length; i++) {
    const [a, b] = [post[i], post[i + 1]],
      at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), 6.8 - Math.sin(t * Math.PI) * 1.5];
    L.mat('cable', [40, 42, 44]);
    for (let k = 0; k < 8; k++) L.beam(at(k / 8), at((k + 1) / 8), 0.02);
    L.mat('glow', WARM);
    for (let k = 1; k < 16; k++) bulb(L, at(k / 16), 0.09);
  }
  // planters
  for (let i = 0; i < 5; i++) {
    const u = -78 + i * 11;
    L.mat('concrete', [120, 122, 122]);
    L.box(u, -20.2, 4.5, 1.2, 0, 0.7);
  }
}

landmark({
  name: 'Intrepid Museum',
  at: [-74.3, 6082.5],
  yaw: 2.64,
  ground: 0,
  top: 54,
  look: 16,
  range: 1500,
  clear: [
    // ship with everything on it, the entrance hall and the stair tower; then Growler
    [[77, 6035], [-62, 6112], [-104, 6136], [-190, 6172], [-215, 6112], [-20, 6000], [47, 5985]],
    [[62, 6086], [66, 6093], [50, 6106], [8, 6128], [-32, 6143], [-34, 6134], [-2, 6112], [10, 6106], [24, 6100]],
  ],
  build(L) {
    pier(L);
    ship(L);
    growler(L);
    concorde(L);
  },
  far(L) {
    pier(L, true);
    ship(L, true);
    growler(L, true);
    concorde(L, true);
  },
});
