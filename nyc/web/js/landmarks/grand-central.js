// Grand Central Terminal (1913) and the MetLife Building behind it (1963, first the Pan Am Building).
// u runs east along 42nd Street with 0 on the Park Avenue axis, v runs north, y = 0 is the pavement at the 42nd Street doors.
// The Park Avenue Viaduct is map data. It wraps round the terminal, so the ground floor stays under its deck and the
// terminal proper stands inside it.
const STONE = [200, 188, 166],
  GRANITE = [160, 146, 132],
  COPPER = [132, 160, 144],
  BRONZE = [74, 60, 42],
  CONCRETE = [190, 184, 171],
  DARK = [30, 31, 33];
// centre lines of the two viaduct branches as the map has them: [u, v, deck height]
const WEST = [
    [-3, -48.3, 4.64], [-5.5, -45.7, 4.6], [-9, -44.2, 4.6], [-21.8, -44.3, 4.71], [-33.5, -44.4, 4.5], [-42.1, -43.7, 4.54], [-45.8, -42.8, 4.54],
    [-48.4, -41.5, 4.53], [-51.1, -39.1, 4.54], [-52.7, -36.6, 4.54], [-54, -33.9, 4.55], [-54.6, -30.7, 4.54], [-55.1, -10.6, 4.82], [-54.9, 7.1, 5.5],
    [-54.9, 24.7, 5.74], [-54.9, 42.4, 5.71], [-54.9, 52, 5.8],
  ],
  EAST = [
    [3, -48, 4.58], [5.8, -44.6, 4.49], [8.9, -43.6, 4.43], [25.8, -43.1, 3.75], [41, -42.8, 3.43], [44.9, -42, 3.31], [48, -40.1, 3.21],
    [50, -38.3, 3.15], [51.3, -36.6, 3.2], [52.5, -34.3, 3.08], [53.2, -28.9, 3.07], [53.1, -11.1, 3.23], [53.1, 6.5, 3.98], [52.9, 24.5, 4.14],
    [52.9, 42.2, 4.34], [52.9, 52, 4.5],
  ];
// height of the nearest deck
const deckY = (u, v) => {
  let best = 1e9,
    y = 0;
  for (const P of [WEST, EAST])
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = [P[i], P[i + 1]],
        x = b[0] - a[0],
        z = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((u - a[0]) * x + (v - a[1]) * z) / (x * x + z * z))),
        d = Math.hypot(u - a[0] - x * t, v - a[1] - z * t);
      if (d < best) ((best = d), (y = a[2] + (b[2] - a[2]) * t));
    }
  return y;
};
const hash = (i) => {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};
const H = 43.2, // half the width of the terminal above the viaduct
  P = 28.8, // half the width of the south pavilion
  VF = -32.6, // its front wall
  VW = -31.2, // the wings
  VN = 52,
  C0 = -6, // the main concourse block, south and north sides
  C1 = 34,
  LOW = 27.2, // cornice of the lower wings
  HIGH = 31.6; // cornice of the pavilion and concourse

landmark({
  name: 'Grand Central Terminal and MetLife Building',
  at: [1918.28, 4736.79],
  yaw: -0.5097,
  ground: 17,
  top: 247,
  look: 40,
  range: 1100,
  clear: [
    [[1838, 4722], [1842, 4716.5], [1845, 4714], [1847.5, 4717], [1946.2, 4662.2], [1996.2, 4752.8], [1892.6, 4810.4], [1846, 4733]],
    [[1959.4, 4902.8], [1912.2, 4819], [1917, 4815.8], [1909, 4801.4], [1978, 4763], [1986.2, 4777.6], [1991.4, 4774.6], [2038, 4858.2]],
  ],
  build(L) {
    streetFloor(L);
    terrace(L);
    headhouse(L);
    pavilion(L);
    group(L);
    metlife(L);
  },
  far(L) {
    farTerminal(L);
    farTower(L);
  },
});

// ---------- small helpers ----------
// a wall line seen from outside, left end a, right end b: (s, d) -> [u, v], s along it, d into the building
function line(a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l,
    f = (s, d = 0) => [a[0] + x * s - y * d, a[1] + y * s + x * d];
  f.l = l;
  f.a = a;
  f.b = b;
  f.rot = Math.atan2(y, x);
  return f;
}
const bx = (L, F, s0, s1, d0, d1, y0, y1, bottom) => L.box(...F((s0 + s1) / 2, (d0 + d1) / 2), s1 - s0, d1 - d0, y0, y1, F.rot, bottom);
// a flat panel facing out
const panel = (L, F, s0, s1, d, y0, y1) => L.quad([...F(s0, d), y0], [...F(s1, d), y0], [...F(s1, d), y1], [...F(s0, d), y1]);
// front, top and underside of a bar that runs along the wall
function rail(L, F, s0, s1, out, y0, y1) {
  panel(L, F, s0, s1, -out, y0, y1);
  L.quad([...F(s0, -out), y1], [...F(s1, -out), y1], [...F(s1, 0), y1], [...F(s0, 0), y1]);
  L.quad([...F(s0, 0), y0], [...F(s1, 0), y0], [...F(s1, -out), y0], [...F(s0, -out), y0]);
}
// front and both cheeks of an upright bar
function fin(L, F, s, w, out, y0, y1) {
  const a = s - w / 2,
    b = s + w / 2;
  panel(L, F, a, b, -out, y0, y1);
  L.quad([...F(a, 0), y0], [...F(a, -out), y0], [...F(a, -out), y1], [...F(a, 0), y1]);
  L.quad([...F(b, -out), y0], [...F(b, 0), y0], [...F(b, 0), y1], [...F(b, -out), y1]);
}
const warm = (k) => [Math.round(94 * k), Math.round(69 * k), Math.round(40 * k)];
// a lit pane at street level: dim at the foot, brightest at eye height, a line of lamps near the top
function pane(L, F, s0, s1, d, y0, y1, k) {
  const h = y1 - y0;
  for (const [a, b, q] of [[0, 0.28, 0.42], [0.28, 0.5, 0.7], [0.5, 0.8, 0.95], [0.8, 0.88, 1.7], [0.88, 1, 0.55]]) {
    L.mat('glow', warm(k * q));
    panel(L, F, s0, s1, d, y0 + h * a, y0 + h * b);
  }
}
// tall lit window: panes of slightly different brightness behind bronze bars. arch: a round head
function litWindow(L, F, c, w, y0, y1, d, nx, dy, arch, id = 0) {
  const h = w / 2,
    ys = arch ? y1 - h : y1,
    ny = Math.max(1, Math.round((ys - y0) / dy));
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const t = j / ny,
        k = (0.8 + 0.3 * hash(id + i * 7.3 + j * 3.1)) * (0.86 + 0.24 * Math.sin(3.1 * (t * 0.8 + 0.25)));
      L.mat('glow', warm(k));
      panel(L, F, c - h + (w * i) / nx, c - h + (w * (i + 1)) / nx, d, y0 + ((ys - y0) * j) / ny, y0 + ((ys - y0) * (j + 1)) / ny);
    }
  if (arch) {
    L.mat('glow', warm(0.82));
    const o = L.opening(c, w, ys, y1, 'round', 18);
    L.slab(F(0, d), F(F.l, d), 0, o, [], { back: false });
  }
  L.mat('metal', BRONZE);
  const top = (s) => (arch ? ys + Math.sqrt(Math.max(0, h * h - (s - c) ** 2)) : y1);
  for (let i = 1; i < nx; i++) {
    const s = c - h + (w * i) / nx,
      big = arch && i % 2 === 0;
    fin(L, line(F(0, d), F(F.l, d)), s, big ? 0.3 : 0.13, big ? 0.35 : 0.16, y0, top(s));
  }
  for (let j = 1; j <= ny; j++) {
    const y = y0 + ((ys - y0) * j) / ny,
      big = arch && j % 3 === 0;
    rail(L, line(F(0, d), F(F.l, d)), c - h, c + h, big ? 0.3 : 0.14, y - (big ? 0.16 : 0.07), y + (big ? 0.16 : 0.07));
  }
}
// moulding that follows an arched opening
function archivolt(L, F, c, w, y0, y1, band, out) {
  const o = L.opening(c, w + band * 2, y0, y1 + band, 'round', 18),
    i = L.opening(c, w, y0 - 0.01, y1, 'round', 18);
  // one ring: out along the outer edge and back along the inner one
  L.slab(F(0, -out), F(F.l, -out), out, [...o.slice(1), o[0], i[0], ...i.slice(1).reverse()], [], { back: false });
}
// classical cornice along a wall, with brackets under it and a green copper edge on top. e0, e1: run past the ends
function cornice(L, F, y0, y1, out, flood, e0 = 0, e1 = 0, step = 1.25) {
  const h = y1 - y0;
  L.mat('stone', STONE, { flood });
  bx(L, F, -e0 * 0.45, F.l + e1 * 0.45, -out * 0.45, 0.4, y0, y0 + h * 0.36, true);
  bx(L, F, -e0, F.l + e1, -out, 0.4, y0 + h * 0.66, y1, true);
  const n = Math.max(1, Math.round((F.l + e0 + e1) / step));
  for (let i = 0; i < n; i++) {
    const s = -e0 + ((i + 0.5) * (F.l + e0 + e1)) / n;
    bx(L, F, s - 0.26, s + 0.26, -out * 0.86, 0.2, y0 + h * 0.36, y0 + h * 0.67, true);
  }
  L.mat('metal', COPPER, { flood: flood * 0.6 });
  bx(L, F, -e0 - 0.08, F.l + e1 + 0.08, -out - 0.08, -out + 0.35, y1, y1 + 0.42);
  for (let i = 0; i < n; i += 2) {
    const s = -e0 + ((i + 0.5) * (F.l + e0 + e1)) / n;
    L.slab(F(s - 0.32, -out), F(s + 0.32, -out), 0.12, [[0, y1 + 0.4], [0.64, y1 + 0.4], [0.5, y1 + 0.85], [0.32, y1 + 1.05], [0.14, y1 + 0.85]]);
  }
}
// fluted Corinthian column
function corinthian(L, u, v, r, y0, y1, flood) {
  const n = 40,
    cap = r * 2.5,
    b = r * 1.05,
    ring = (q) => Array.from({ length: n }, (_, k) => {
      const t = (k / n) * 6.28319,
        w = q * (k % 2 ? 0.885 : 1);
      return [u + Math.cos(t) * w, v + Math.sin(t) * w];
    });
  L.mat('stone', STONE, { flood });
  L.box(u, v, r * 2.7, r * 2.7, y0, y0 + b * 0.4);
  L.lathe(u, v, [[y0 + b * 0.4, r * 1.3], [y0 + b * 0.62, r * 1.34], [y0 + b * 0.72, r * 1.14], [y0 + b * 0.85, r * 1.2], [y0 + b, r * 1.02]], 16);
  const mid = y0 + (y1 - y0) * 0.36,
    top = y1 - cap;
  L.loft(ring(r), y0 + b, ring(r), mid);
  L.loft(ring(r), mid, ring(r * 0.86), top);
  L.lathe(u, v, [[top - 0.1, r * 0.9], [top, r * 0.98], [top + 0.12, r * 0.86], [top + cap * 0.5, r * 0.92], [top + cap * 0.86, r * 1.22]], 12);
  for (const [m, h0, h1, out, ph] of [[8, 0.02, 0.42, 1.24, 0], [8, 0.1, 0.72, 1.42, 0.3927]])
    for (let k = 0; k < m; k++) {
      const t = ph + (k / m) * 6.28319,
        g = (q, w, y) => [u + Math.cos(t) * q * r - Math.sin(t) * w * r, v + Math.sin(t) * q * r + Math.cos(t) * w * r, top + cap * y];
      L.quad(g(0.94, -0.3, h0), g(0.94, 0.3, h0), g(1.08, 0.26, h1 * 0.85), g(1.08, -0.26, h1 * 0.85));
      L.quad(g(1.08, -0.26, h1 * 0.85), g(1.08, 0.26, h1 * 0.85), g(out, 0.13, h1), g(out, -0.13, h1));
      L.quad(g(out, -0.13, h1), g(out, 0.13, h1), g(out, 0.09, h1 - 0.12), g(out, -0.09, h1 - 0.12));
    }
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L.rod([u + i * r * 0.72, v + j * r * 0.72, top + cap * 0.6], [u + i * r * 1.16, v + j * r * 1.16, top + cap * 0.84], r * 0.12, 5, r * 0.24);
  L.box(u, v, r * 2.62, r * 2.62, y1 - cap * 0.14, y1, 0, true);
}

// ---------- the ground floor on 42nd Street, under the viaduct ----------
function streetFloor(L) {
  const under = (u, v) => deckY(u, v) - 1.37;
  // walls with shop windows and doors: every opening follows the pavement and the deck above
  const front = (a, b, n, doors, pt) => {
    const F = line(a, b),
      w = F.l / n,
      top = [],
      lo = Math.min(...[0, 0.25, 0.5, 0.75, 1].map((t) => L.ground(...F(F.l * t)))) - 0.5,
      cap = (s) => Math.min(pt ?? 9, under(...F(s, -2))),
      op = [];
    for (let i = n; i >= 0; i--) top.push([i * w, cap(i * w)]);
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * w,
        g = L.ground(...F(c, -1)),
        t = Math.min(cap(c - w * 0.4), cap(c + w * 0.4)) - 0.42,
        door = doors(i, n);
      if (t - g > 1.9 && door !== null) op.push({ c, w: w * (door ? 0.74 : 0.82), y0: door ? g + 0.02 : g + 0.45, y1: t, door });
    }
    L.mat('stone', GRANITE);
    L.slab(a, b, 0.7, [[0, lo], [F.l, lo], ...top], op.map((o) => L.opening(o.c, o.w, o.y0, o.y1, 'flat')));
    op.forEach((o, i) => {
      const h = o.w / 2,
        G = line(F(0, 0.4), F(F.l, 0.4)),
        k = 0.95 + 0.5 * hash(i * 5.1 + n);
      if (!o.door && o.y0 > 0.5) {
        L.facade('brick', [70, 62, 54], { shop: true, seed: 100 + ((i * 37 + n) % 120) });
        L.B.base = 0;
        L.B.top = 30;
        panel(L, F, o.c - h, o.c + h, 0.42, o.y0, o.y1);
      } else pane(L, F, o.c - h, o.c + h, 0.42, o.y0, o.y1, o.door ? 0.95 : k * 0.72);
      L.mat('metal', o.door ? [142, 110, 60] : BRONZE);
      const m = o.door ? 4 : 3;
      for (let j = 0; j <= m; j++) fin(L, G, Math.min(o.c + h - 0.05, Math.max(o.c - h + 0.05, o.c - h + (o.w * j) / m)), o.door ? 0.16 : 0.09, 0.1, o.y0, o.y1);
      rail(L, G, o.c - h, o.c + h, 0.1, o.y0 + 2.05, o.y0 + 2.17);
      if (o.door) rail(L, G, o.c - h, o.c + h, 0.12, o.y0, o.y0 + 0.24);
    });
    return op;
  };
  const S0 = [-56.4, -50.5],
    S1 = [59.6, -50.5];
  front([-60.2, -44.6], S0, 1, () => 1, 3.12);
  front(S0, S1, 20, (i) => (Math.abs(i - 9.4) < 2.6 || i === 3 || i === 16 ? 1 : 0));
  front([-58.4, 52], [-60.2, -44.6], 16, (i) => (i % 5 === 2 ? 1 : 0));
  front(S1, [59.6, 52], 4, () => null);
  front([59.6, 52], [H, 52], 1, () => null);
  front([-H, 52], [-58.4, 52], 1, () => null);
  // the two corners of the ground floor that stick out from under the viaduct
  L.mat('concrete', [128, 122, 114]);
  L.flat([[-60.1, -44.6], [-56.4, -50.4], [-30, -50.4], [-30, -40], [-46, -36], [-52, -28], [-59.9, -28]], 3.1, 'same');
  L.flat([[30, -50.4], [59.5, -50.4], [59.5, -28], [50, -28], [45, -36], [30, -40]], 1.6, 'same');
  // canopies over the doors, lamps underneath
  const canopy = (u, w, v0, v1, y) => {
    L.mat('metal', [92, 98, 88]);
    L.box(u, (v0 + v1) / 2, w, v1 - v0, y, y + 0.3, 0, true);
    L.mat('metal', COPPER);
    L.box(u, v0 - 0.05, w + 0.1, 0.16, y - 0.12, y + 0.42, 0, true);
    L.mat('glow', [255, 206, 140]);
    for (let i = 0, n = Math.round(w / 2.2); i < n; i++) L.box(u - w / 2 + ((i + 0.5) * w) / n, (v0 + v1) / 2, 0.34, 1.6, y - 0.05, y - 0.02, 0, true);
    L.light(u, v0, 8 + w * 0.2, [1, 0.74, 0.42]);
  };
  canopy(0, 27, -55.2, -50.5, 2.72);
  canopy(-36.1, 8, -54.6, -50.5, 2.76);
  canopy(39.3, 8, -54.6, -50.5, 1.66);
  // corner canopy at Vanderbilt Avenue with the cast-iron eagle of the old depot above it
  L.mat('metal', [92, 98, 88]);
  L.prism([[-56.7, -54.4], [-51.5, -54.4], [-51.5, -50.4], [-56.4, -50.4], [-60.2, -44.6], [-60.4, -40.1], [-63.3, -40.2], [-62.8, -50.2], [-60.6, -52.9]], 2.78, 3.12, { roof: 'same', bottom: true });
  L.light(-59.5, -50, 9, [1, 0.74, 0.42]);
  L.mat('glow', [255, 206, 140]);
  for (const [u, v] of [[-54, -52.6], [-57.6, -51.8], [-60.4, -49.6], [-61.8, -46.4], [-62, -42.6]]) L.box(u, v, 0.4, 0.4, 2.71, 2.74, 0, true);
  eagle(L, -57.4, -47.9, 3.1, -2.15);
}
function eagle(L, u, v, y, dir) {
  const F = line([u + Math.sin(dir) * 2.6, v - Math.cos(dir) * 2.6], [u - Math.sin(dir) * 2.6, v + Math.cos(dir) * 2.6]),
    f = (s, d, h) => [...F(2.6 + s, d), y + h];
  L.mat('stone', STONE);
  L.box(u, v, 1.7, 1.7, y, y + 0.9, dir);
  L.mat('metal', [168, 160, 146]);
  L.ball(...F(2.6, 0), y + 1.05, 0.5, 10);
  L.rod(f(0, 0.1, 1.2), f(0, -0.1, 2.5), 0.45, 8, 0.38);
  L.ball(...F(2.6, -0.2), y + 2.85, 0.32, 8);
  L.rod(f(0, -0.4, 2.85), f(0, -0.72, 2.72), 0.12, 5, 0.02);
  for (const m of [-1, 1])
    L.slab(F(0, 0.1), F(5.2, 0.1), 0.16, [[0.25, 1.6], [0.3, 2.5], [0.9, 3.1], [1.7, 3.3], [2.55, 3], [2.2, 2.4], [1.9, 1.7], [1.4, 1.3], [0.8, 1.1]].map(([s, h]) => [2.6 + s * m, y + h]));
}
// ---------- the terrace between the viaduct and the walls ----------
function terrace(L) {
  L.mat('concrete', [138, 132, 122]);
  const near = ([u, v]) => [Math.max(-H + 0.2, Math.min(H - 0.2, u)), Math.max(Math.abs(u) < P ? VF + 0.4 : VW + 0.4, Math.min(VN, v))];
  for (const [D, sg] of [[WEST, 1], [EAST, -1]]) {
    let p = null;
    for (let i = 0; i < D.length; i++) {
      const a = D[Math.max(0, i - 1)],
        b = D[Math.min(D.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        e = [D[i][0] + (sg * (b[1] - a[1]) * 7.2) / l, D[i][1] - (sg * (b[0] - a[0]) * 7.2) / l];
      if (sg > 0 ? e[0] > -4.5 : e[0] < 4.5) e[0] = -4.5 * sg;
      const y = D[i][2] - 0.13,
        q = [[...e, y], [...near(e), y]];
      if (p) sg > 0 ? L.quad(p[0], p[1], q[1], q[0]) : L.quad(p[1], p[0], q[0], q[1]);
      p = q;
    }
  }
  L.flat([[-4.6, -40.6], [4.6, -40.6], [4.6, -32], [-4.6, -32]], 4.5, 'same');
  // Commodore Vanderbilt in bronze, on the axis of Park Avenue
  L.mat('stone', GRANITE);
  L.box(0, -36.7, 1.9, 1.5, 4.4, 5);
  L.box(0, -36.7, 1.45, 1.1, 5, 6.9);
  L.box(0, -36.7, 1.75, 1.35, 6.9, 7.1);
  L.mat('metal', [70, 78, 66]);
  L.lathe(0, -36.7, [[7.1, 0.5], [7.5, 0.4], [8.4, 0.46], [8.9, 0.5], [9.25, 0.36], [9.35, 0.13]], 10);
  L.ball(0, -36.75, 9.55, 0.22, 8);
  L.rod([-0.45, -36.7, 9.05], [-0.62, -37.05, 8.2], 0.14, 6);
  L.rod([0.45, -36.7, 9.05], [0.4, -37.15, 8.45], 0.14, 6);
}
// ---------- the terminal above the viaduct ----------
// wall of the lower blocks: bays of two rectangular windows between pilasters
function wingWall(L, a, b, n, flood, id) {
  const F = line(a, b),
    w = F.l / n,
    ops = [];
  for (let i = 0; i < n; i++)
    for (const [y0, y1] of [[8.8, 15.8], [17.3, 23.2]]) ops.push({ c: (i + 0.5) * w, w: w * 0.5, y0, y1, kind: 'flat' });
  L.mat('stone', STONE, { flood });
  L.wall(a, b, 1.2, 25.2, 1.2, ops);
  bx(L, F, 0, F.l, -0.3, 0, 1.2, 7.6);
  bx(L, F, 0, F.l, -0.42, 0, 7.6, 8);
  for (let i = 0; i <= n; i++) {
    const s = Math.max(0.55, Math.min(F.l - 0.55, i * w));
    bx(L, F, s - 0.55, s + 0.55, -0.32, 0, 8, 24.3);
    bx(L, F, s - 0.7, s + 0.7, -0.45, 0, 24.3, 25.2, true);
  }
  for (const o of ops) {
    L.mat('stone', STONE, { flood });
    rail(L, F, o.c - o.w / 2 - 0.35, o.c + o.w / 2 + 0.35, 0.28, o.y1 + 0.12, o.y1 + 0.55);
    rail(L, F, o.c - o.w / 2 - 0.2, o.c + o.w / 2 + 0.2, 0.22, o.y0 - 0.3, o.y0);
    litWindow(L, F, o.c, o.w, o.y0, o.y1, 0.6, 3, 1.7, false, id + o.c * 3 + o.y0);
  }
}
// end of the main concourse: three tall arched windows between pairs of pilasters
function concourseEnd(L, a, b, id) {
  const F = line(a, b),
    fl = 0.14,
    w = 8.4,
    cs = [-12.3, 0, 12.3].map((c) => F.l / 2 + c),
    y0 = 9.4,
    y1 = 26.4;
  L.mat('stone', STONE, { flood: fl });
  L.slab(a, b, 1.4, [[0, 1.2], [F.l, 1.2], [F.l, 29.4], [0, 29.4]], cs.map((c) => L.opening(c, w, y0, y1, 'round', 18)), { back: false });
  bx(L, F, 0, F.l, -0.35, 0, 1.2, 8);
  for (const c of [-18.45, -6.15, 6.15, 18.45].map((c) => F.l / 2 + c))
    for (const s of Math.abs(c - F.l / 2) > 10 ? [-0.2] : [-1.05, 1.05]) {
      bx(L, F, c + s - 0.7, c + s + 0.7, -0.4, 0, 8, 26.6);
      bx(L, F, c + s - 0.9, c + s + 0.9, -0.6, 0, 26.6, 27.8, true);
    }
  for (const c of cs) {
    L.mat('stone', STONE, { flood: fl });
    archivolt(L, F, c, w, y0, y1, 0.55, 0.25);
    bx(L, F, c - 0.5, c + 0.5, -0.5, 0, y1 - 0.2, 27.8, true);
    litWindow(L, F, c, w, y0, y1, 0.9, 6, 1.6, true, id + c);
  }
  L.mat('stone', STONE, { flood: fl });
  bx(L, F, 0, F.l, -0.5, 0.2, 27.8, 29.5, true);
  cornice(L, F, 29.5, HIGH, 1.3, fl, 0, 0);
}
function headhouse(L) {
  // lower blocks at the four corners
  wingWall(L, [-H, VW], [-P, VW], 3, 0.14, 11);
  wingWall(L, [P, VW], [H, VW], 3, 0.14, 17);
  wingWall(L, [-H, C0], [-H, VW], 5, 0.14, 23);
  wingWall(L, [-H, VN], [-H, C1], 4, 0.14, 29);
  wingWall(L, [H, VW], [H, C0], 5, 0.14, 31);
  wingWall(L, [H, C1], [H, VN], 4, 0.14, 37);
  cornice(L, line([-H, VW], [-P, VW]), 25.2, LOW, 1.1, 0.14, 1.1, 0);
  cornice(L, line([P, VW], [H, VW]), 25.2, LOW, 1.1, 0.14, 0, 1.1);
  cornice(L, line([-H, C0], [-H, VW]), 25.2, LOW, 1.1, 0.14);
  cornice(L, line([-H, VN], [-H, C1]), 25.2, LOW, 1.1, 0.14);
  cornice(L, line([H, VW], [H, C0]), 25.2, LOW, 1.1, 0.14);
  cornice(L, line([H, C1], [H, VN]), 25.2, LOW, 1.1, 0.14);
  L.mat('stone', STONE);
  L.quad([H, VN, 1.2], [-H, VN, 1.2], [-H, VN, LOW], [H, VN, LOW]);
  concourseEnd(L, [-H, C1], [-H, C0], 41);
  concourseEnd(L, [H, C0], [H, C1], 47);
  // roofs of the lower blocks, with the light courts and plant of the offices
  L.mat('concrete', [116, 112, 106]);
  for (const s of [-1, 1]) {
    L.flat(L.rect(s * (P + H) / 2, (VW + C0) / 2, H - P, C0 - VW), LOW, 'same');
    L.mat('concrete', DARK);
    L.flat(L.rect(s * 36, -18, 7, 12), LOW + 0.04, 'same');
    L.mat('stone', STONE);
    for (const [u, v, a, b] of [[32.2, -18, 0.6, 13.2], [39.8, -18, 0.6, 13.2], [36, -24.3, 8.2, 0.6], [36, -11.7, 8.2, 0.6]]) L.box(s * u, v, a, b, LOW, LOW + 0.9);
    L.mat('concrete', [116, 112, 106]);
  }
  L.flat(L.rect(0, (C1 + VN) / 2, H * 2, VN - C1), LOW, 'same');
  L.mat('metal', [150, 150, 146]);
  for (const [u, v, a, b, h] of [[-30, 42, 9, 5, 2.4], [-14, 44, 6, 6, 1.8], [6, 42, 12, 4, 2.2], [28, 44, 8, 6, 2.6]]) L.box(u, v, a, b, LOW, LOW + h);
  // the concourse rises above them: low half-round windows light its star ceiling
  for (const [a, b] of [[[H, C1], [-H, C1]], [[-H, C0], [-P, C0]], [[P, C0], [H, C0]]]) {
    const F = line(a, b),
      n = Math.round(F.l / 14.4);
    L.mat('stone', STONE, { flood: 0.1 });
    panel(L, F, 0, F.l, 0, LOW - 0.1, HIGH);
    for (let i = 0; i < n; i++) {
      const c = ((i + 0.5) * F.l) / n;
      L.mat('stone', STONE, { flood: 0.1 });
      archivolt(L, F, c, 6, LOW + 0.45, LOW + 3.45, 0.35, 0.2);
      L.mat('glow', warm(0.7));
      L.slab(F(0, -0.06), F(F.l, -0.06), 0, L.opening(c, 6, LOW + 0.45, LOW + 3.45, 'round', 12), [], { back: false });
      L.mat('metal', BRONZE);
      for (const s of [-1.5, 0, 1.5]) fin(L, F, c + s, 0.12, 0.14, LOW + 0.45, LOW + 0.45 + Math.sqrt(9 - s * s));
    }
    cornice(L, F, 30, HIGH, 0.8, 0.1, 0, 0, 1.8);
  }
  // green copper slopes round the edge of the roof, grey deck and skylights in the middle
  const roof = (u0, v0, u1, v1, y0, y1, inset) => {
    const m = [(u0 + u1) / 2, (v0 + v1) / 2],
      A = L.rect(...m, u1 - u0, v1 - v0),
      Z = L.rect(...m, u1 - u0 - inset * 2, v1 - v0 - inset * 2);
    L.mat('metal', COPPER, { flood: 0.1 });
    L.loft(A, y0, Z, y1);
    for (let i = 0; i < 4; i++) L.beam([...A[i], y0], [...Z[i], y1], 0.16);
    for (let i = 0; i < 4; i++) L.beam([...Z[i], y1], [...Z[(i + 1) % 4], y1], 0.24);
    // standing seams
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        l = Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]),
        n = Math.floor((l - inset * 2) / 2.4);
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          q = [Z[i][0] + (Z[j][0] - Z[i][0]) * t, Z[i][1] + (Z[j][1] - Z[i][1]) * t],
          e = i % 2 ? [A[i][0], q[1]] : [q[0], A[i][1]];
        L.beam([...e, y0], [...q, y1], 0.06);
      }
    }
    L.mat('concrete', [122, 120, 112]);
    L.flat(Z, y1 + 0.03, 'same');
  };
  roof(-H, C0, H, C1, HIGH, 37.4, 7.5);
  L.mat('metal', [120, 128, 124]);
  L.gable(0, 14, 56, 9, 37.4, 39.6, 0, 0.3);
  L.mat('metal', COPPER);
  L.beam([-24, 14, 39.62], [24, 14, 39.62], 0.18);
  // body of the south pavilion behind its front
  L.mat('stone', STONE, { flood: 0.12 });
  for (const F of [line([-P, C0], [-P, VF + 0.4]), line([P, VF + 0.4], [P, C0])]) {
    L.mat('stone', STONE, { flood: 0.12 });
    panel(L, F, 0, F.l, 0, LOW - 0.1, HIGH);
    cornice(L, F, 30, HIGH, 0.8, 0.12, 0, 0, 1.8);
  }
  L.mat('concrete', [122, 120, 112]);
  L.flat(L.rect(0, (VF + C0) / 2, P * 2, C0 - VF), HIGH, 'same');
  roof(-P + 1.6, VF + 5, P - 1.6, C0 + 1.5, HIGH, 35.2, 3.6);
}
// ---------- the south front ----------
const ARCH = [-16.6, 0, 16.6],
  PAIRS = [-24.9, -8.3, 8.3, 24.9];
function pavilion(L) {
  const F = line([-P, VF], [P, VF]),
    fl = 0.27,
    S = () => L.mat('stone', STONE, { flood: fl }),
    y0 = 9.4,
    y1 = 26.9,
    w = 10;
  S();
  L.slab([-P, VF], [P, VF], 1.8, [[0, 1.2], [P * 2, 1.2], [P * 2, 27.4], [0, 27.4]], ARCH.map((c) => L.opening(P + c, w, y0, y1, 'round', 20)));
  // rusticated base with a doorway to the viaduct under each window
  bx(L, F, 0, P * 2, -0.35, 0, 1.2, 8.1);
  bx(L, F, 0, P * 2, -0.55, 0, 8.1, 8.5);
  for (const y of [5.4, 6.3, 7.2]) rail(L, F, 0, P * 2, 0.45, y, y + 0.72);
  for (const c of ARCH) {
    const g = deckY(c, -36);
    L.mat('glow', warm(1.1));
    panel(L, F, P + c - 2, P + c + 2, -0.47, g - 0.1, g + 2.7);
    L.mat('metal', BRONZE);
    for (const s of [-2, -1, 0, 1, 2]) fin(L, F, P + c + s, 0.16, 0.58, g - 0.1, g + 2.7);
    rail(L, F, P + c - 2.1, P + c + 2.1, 0.75, g + 2.7, g + 3);
  }
  for (const c of ARCH) {
    S();
    archivolt(L, F, P + c, w, y0, y1 - 0.75 + 0.75, 0.6, 0.3);
    // keystone and balustrade
    L.slab(F(P + c - 0.9, -0.75), F(P + c + 0.9, -0.75), 0.8, [[0.35, y1 - 0.9], [1.45, y1 - 0.9], [1.8, 27.4], [0, 27.4]]);
    bx(L, F, P + c - w / 2, P + c + w / 2, -0.3, 0.3, y0 - 0.1, y0 + 0.15);
    for (let i = 0; i < 14; i++) L.box(...F(P + c - w / 2 + ((i + 0.5) * w) / 14, 0), 0.26, 0.26, y0 + 0.15, y0 + 0.95);
    bx(L, F, P + c - w / 2, P + c + w / 2, -0.2, 0.2, y0 + 0.95, y0 + 1.15);
    litWindow(L, F, P + c, w, y0, y1, 1.15, 8, 1.55, true, c + 60);
  }
  for (const c of PAIRS) {
    S();
    L.box(c, -33.5, 5.7, 2.7, 1.2, 7.7);
    L.box(c, -33.5, 5.95, 2.9, 7.7, 8.2);
    for (const s of [-1.45, 1.45]) corinthian(L, c + s, -33.65, 0.86, 8.2, 27.4, 0.4);
    S();
    // panel and garland between the columns
    L.mat('stone', STONE.map((k) => k * 0.8), { flood: 0.08 });
    bx(L, F, P + c - 2.95, P + c + 2.95, -0.2, 0, 8.5, 27.4);
    S();
    L.box(c, VF - 0.3, 0.9, 0.3, 11, 23.5);
    L.ball(c, VF - 0.35, 24.5, 0.62, 8);
  }
  // entablature: architrave, frieze with the name, bracketed cornice
  L.box(0, -33.45, P * 2 + 0.6, 2.5, 27.4, 28, 0, true);
  L.box(0, -33.5, P * 2 + 0.8, 2.6, 28, 28.55, 0, true);
  L.box(0, -33.4, P * 2 + 0.4, 2.4, 28.55, 30.1);
  L.mat('metal', BRONZE);
  const t = 'GRAND CENTRAL TERMINAL';
  L.text(t, [-L.textWidth(t, 1.05) / 2, -34.72, 28.8], 0, 1.05, 0.1);
  cornice(L, line([-P - 0.2, -34.6], [P + 0.2, -34.6]), 30.1, HIGH + 0.2, 1.3, fl, 1.3, 1.3, 1.1);
  for (const m of [-1, 1]) {
    const a = [m * (P + 0.2), -34.6],
      b = [m * (P + 0.2), VF + 0.6];
    cornice(L, m < 0 ? line(b, a) : line(a, b), 30.1, HIGH + 0.2, 1.3, 0.3);
  }
  // attic
  S();
  L.box(0, -33, P * 2 - 1, 1.6, HIGH, 33.9);
  L.box(0, -33, P * 2 - 0.6, 2, 33.9, 34.3, 0, true);
  for (const c of PAIRS) L.box(c, -33.1, 5.6, 1.9, HIGH, 34.1);
  for (const c of [-16.6, 16.6]) for (let i = 0; i < 5; i++) L.box(c - 4 + i * 2, -33.84, 1.5, 0.14, 32.3, 33.5);
  L.mat('metal', COPPER, { flood: 0.3 });
  L.box(0, -33.75, P * 2 - 0.5, 0.3, 34.3, 34.6);
  for (let i = 0; i < 38; i++) {
    const u = -P + 1 + (i * (P * 2 - 2)) / 37;
    if (Math.abs(u) > 8.4) L.slab([u - 0.32, -33.85], [u + 0.32, -33.85], 0.12, [[0, 34.6], [0.64, 34.6], [0.5, 35.05], [0.32, 35.3], [0.14, 35.05]]);
  }
}
// ---------- "Glory of Commerce" and the clock: Mercury, with Hercules on the left and Minerva on the right ----------
function group(L) {
  const S = () => L.mat('stone', [206, 196, 176], { flood: 0.4 }),
    v = -34.1,
    limb = (a, b, r, q = r * 0.75) => (L.rod(a, b, r, 8, q), L.ball(a[0], a[1], a[2], r * 1.03, 8)),
    y = 33.4;
  S();
  L.box(0, v, 16.4, 2.7, HIGH, 32.9);
  L.box(0, v, 15.6, 2.4, 32.9, y);
  // scrolled frame of the clock
  const half = [[2.6, y], [4.9, y], [4.7, y + 0.7], [3.9, y + 1.1], [3.3, y + 1.9], [3.2, y + 3], [2.75, y + 4.1], [1.9, y + 4.75], [0.9, y + 5]];
  L.slab([0, v - 1.05], [1, v - 1.05], 1.9, [...half, ...half.slice().reverse().map(([a, b]) => [-a, b])]);
  const cy = 35.75,
    disc = (r, n = 28) => L.ring(0, cy, r, n);
  L.slab([0, v - 1.35], [1, v - 1.35], 0.3, disc(2.5), [disc(2)], { back: false });
  for (const m of [-1, 1]) {
    L.lathe(m * 4.3, v - 0.5, [[y, 0.75], [y + 0.5, 0.95], [y + 1, 0.7], [y + 1.25, 0.1]], 10); // cornucopia fruit
    L.rod([m * 2.8, v - 1, y + 4], [m * 3.9, v - 0.9, y + 1.1], 0.34, 8, 0.5);
  }
  // the clock is 4 m across: stained glass lit from behind, gilt sun in the middle
  L.mat('glow', [146, 130, 94]);
  L.slab([0, v - 1.12], [1, v - 1.12], 0, disc(2), [], { back: false });
  L.mat('metal', [176, 132, 58], { flood: 0.4 });
  L.slab([0, v - 1.17], [1, v - 1.17], 0.03, disc(1.98), [disc(1.86)], { back: false });
  L.slab([0, v - 1.17], [1, v - 1.17], 0.03, Array.from({ length: 24 }, (_, k) => [Math.cos(k * 0.2618) * (k % 2 ? 0.5 : 1.0), cy + Math.sin(k * 0.2618) * (k % 2 ? 0.5 : 1.0)]), [], { back: false });
  L.mat('metal', [120, 34, 28]);
  for (let k = 0; k < 12; k++) {
    const t = (k / 12) * 6.28319,
      p = (r) => [Math.sin(t) * r, v - 1.2, cy + Math.cos(t) * r];
    L.beam(p(1.36), p(1.72), k % 3 ? 0.08 : 0.13);
  }
  L.mat('metal', [22, 24, 34]);
  for (const [t, l, r] of [[5.28, 1.05, 0.1], [0.86, 1.6, 0.07]]) L.beam([-Math.sin(t) * 0.3, v - 1.26, cy - Math.cos(t) * 0.3], [Math.sin(t) * l, v - 1.26, cy + Math.cos(t) * l], r);
  S();
  // Mercury, standing on the clock
  const g = 38.35,
    m = v - 0.1;
  L.box(0, m, 2.6, 1.6, 38.1, g);
  limb([-0.42, m, g + 3.9], [-0.5, m - 0.15, g + 1.95], 0.46, 0.36);
  limb([-0.5, m - 0.15, g + 1.95], [-0.48, m, g + 0.12], 0.34, 0.2);
  limb([0.42, m, g + 3.9], [0.78, m - 0.45, g + 2.05], 0.46, 0.36);
  limb([0.78, m - 0.45, g + 2.05], [0.72, m + 0.2, g + 0.15], 0.34, 0.2);
  L.lathe(0, m, [[g + 3.5, 0.62], [g + 4, 0.76], [g + 4.5, 0.62], [g + 5.1, 0.78], [g + 5.6, 0.86], [g + 5.95, 0.66], [g + 6.1, 0.28], [g + 6.35, 0.25]], 12);
  L.ball(0, m - 0.05, g + 6.75, 0.46, 10);
  L.lathe(0, m - 0.05, [[g + 6.9, 0.72], [g + 6.97, 0.72], [g + 7.05, 0.46], [g + 7.35, 0.3], [g + 7.45, 0]], 10); // winged hat
  for (const s of [-1, 1]) L.slab([0, m], [1, m], 0.08, [[s * 0.42, g + 6.95], [s * 0.95, g + 7.4], [s * 0.7, g + 7.5], [s * 0.4, g + 7.25]]);
  limb([-0.82, m, g + 5.7], [-1.7, m - 0.2, g + 5.2], 0.27, 0.22); // right arm held out over the city
  limb([-1.7, m - 0.2, g + 5.2], [-2.55, m - 0.7, g + 5.75], 0.22, 0.15);
  L.ball(-2.65, m - 0.75, g + 5.85, 0.2, 6);
  limb([0.82, m, g + 5.7], [1.35, m - 0.1, g + 4.5], 0.27, 0.22);
  limb([1.35, m - 0.1, g + 4.5], [1.75, m - 0.7, g + 3.7], 0.22, 0.15);
  L.rod([1.55, m - 0.75, g + 2.2], [2.05, m - 0.75, g + 5.6], 0.08, 6); // caduceus
  L.ball(2.08, m - 0.75, g + 5.75, 0.18, 6);
  for (const s of [-1, 1]) L.slab([0, m - 0.7], [1, m - 0.7], 0.08, [[2 + s * 0.08, g + 5.1], [2 + s * 0.75, g + 5.6], [2 + s * 0.6, g + 5.2], [2 + s * 0.1, g + 4.8]]);
  // cloak falling behind him, and the eagle at his feet with its wings spread
  L.slab([0, m + 0.45], [1, m + 0.45], 0.4, [[-0.9, g + 5.9], [-1.5, g + 4.4], [-1.9, g + 2.2], [-1.5, g + 0.2], [1.2, g + 0.2], [1.7, g + 2], [1.3, g + 4.4], [0.9, g + 5.9]]);
  for (const s of [-1, 1]) {
    L.slab([0, m + 0.15], [1, m + 0.15], 0.3, [[s * 0.7, g + 0.1], [s * 1.1, g + 1.9], [s * 2.2, g + 2.7], [s * 3.4, g + 2.5], [s * 3.9, g + 1.6], [s * 3.3, g + 0.7], [s * 2.6, g - 0.2], [s * 1.8, g - 0.7]]);
    for (let i = 0; i < 4; i++) L.beam([s * (1.2 + i * 0.35), m + 0.08, g + 1.7 + i * 0.2], [s * (1.9 + i * 0.5), m + 0.08, g - 0.35 + i * 0.35], 0.09);
  }
  L.rod([-1.5, m - 0.1, g + 0.1], [-1.75, m - 0.35, g + 1.25], 0.42, 8, 0.3);
  L.ball(-1.85, m - 0.5, g + 1.5, 0.28, 8);
  L.rod([-1.95, m - 0.7, g + 1.5], [-2.12, m - 0.95, g + 1.38], 0.1, 5, 0.02);
  // Hercules sits on the left, Minerva on the right, both leaning on the clock
  for (const s of [-1, 1]) {
    const p = (a, d, h) => [s * a, v - 0.25 - d, y + h],
      F = s > 0;
    L.rod(p(3.6, -0.3, 0.6), p(6.9, -0.2, 0.05), 0.95, 8, 0.4); // rock and drapery they rest on
    limb(p(4.9, 0, 1.35), p(4.25, 0.05, 3), 0.78, 0.86);
    L.ball(...F ? [s * 4.2, v - 0.3] : [s * 4.2, v - 0.3], y + 3.1, 0.88, 10);
    L.rod(p(4.12, 0.05, 3.6), p(4.05, 0.12, 4.15), 0.27, 7);
    L.ball(s * 4.02, v - 0.42, y + 4.45, 0.47, 10);
    if (F) {
      L.lathe(s * 4.02, v - 0.42, [[y + 4.55, 0.54], [y + 4.95, 0.45], [y + 5.15, 0.12]], 10); // helmet
      L.slab([0, v - 0.5], [1, v - 0.5], 0.14, [[3.7, y + 4.9], [4.1, y + 5.45], [4.6, y + 5.2], [4.65, y + 4.6], [4.4, y + 4.9]]);
    } else {
      L.ball(s * 3.98, v - 0.72, y + 4.22, 0.3, 7); // beard
      L.rod(p(6.4, 0.75, 0.1), p(5.75, 0.8, 2.9), 0.16, 7, 0.34); // club
    }
    limb(p(5, 0.3, 1.1), p(6.25, 0.75, 1.75), F ? 0.6 : 0.52, F ? 0.52 : 0.42);
    limb(p(6.25, 0.75, 1.75), p(6.65, 0.7, 0.2), F ? 0.46 : 0.36, F ? 0.4 : 0.24);
    limb(p(5, 0.1, 0.95), p(6.6, 0.2, 0.95), F ? 0.6 : 0.5, 0.42);
    limb(p(6.6, 0.2, 0.95), p(7.55, 0.4, 0.3), F ? 0.44 : 0.34, 0.24);
    limb(p(4.85, 0.1, 3.35), p(5.45, 0.45, 2.4), 0.3, 0.25);
    limb(p(5.45, 0.45, 2.4), F ? p(5.5, 0.95, 1.95) : p(5.8, 0.85, 2.75), 0.25, 0.18);
    limb(p(3.6, 0.05, 3.4), p(3, 0.35, 2.95), 0.3, 0.24);
    limb(p(3, 0.35, 2.95), F ? p(3.5, 0.55, 4.1) : p(2.75, 0.75, 3.9), 0.24, 0.17);
    if (F) L.box(5.4, v - 1.35, 1.1, 0.5, y + 1.75, y + 1.9, 0.2, true); // book on her knee
  }
}

// ---------- MetLife Building ----------
const FLOOR = 3.95, // the storey height the glass shader uses, so slabs and lit floors line up
  BAY = 1.55,
  VC = 97.2,
  OCT = [[-20, 76], [20, 76], [45, 83.2], [45, 111.2], [20, 118.4], [-20, 118.4], [-45, 111.2], [-45, 83.2]],
  shrink = (P, d) => P.map(([u, v]) => [u - Math.sign(u) * d, v - Math.sign(v - VC) * d]),
  BANDS = [[22, 24], [48, 50]], // the two mechanical storeys, open behind the columns
  TOP = 247.1;
// precast grid: glass behind, slab edges every storey, upright mullions every bay
function grid(L, a, b, y0, y1, bay, w, out) {
  const F = line(a, b),
    n = Math.max(1, Math.round(F.l / bay));
  L.facade('glass', [44, 47, 50], { seed: 60 });
  L.B.base = 0;
  L.B.top = 260;
  panel(L, F, 0, F.l, 0, y0, y1);
  L.mat('concrete', CONCRETE);
  for (let k = Math.ceil(y0 / FLOOR); k * FLOOR <= y1 + 0.01; k++) {
    const y = k * FLOOR;
    rail(L, F, 0, F.l, out * 0.55, Math.max(y0, y - 0.72), Math.min(y1, y + 0.62));
  }
  for (let i = 0; i <= n; i++) fin(L, F, (i * F.l) / n, w, out, y0, y1);
}
const around = (P, f) => P.forEach((a, i) => f(a, P[(i + 1) % P.length], i));
function metlife(L) {
  // podium, about ten storeys. Its lower floor on 45th Street is an arcade
  const G = 1.1,
    B0 = [[-45, 52.35], [43, 52.35], [43, 165], [-45, 165]],
    B1 = [[-39.6, 52.35], [39.4, 52.35], [39.4, 68.8], [43, 68.8], [43, 165], [-45, 165], [-45, 68.8], [-39.6, 68.8]],
    low = B1.map(([u, v]) => [u, Math.min(v, 160.5)]),
    lip = 9.2;
  L.mat('concrete', [120, 116, 110]);
  L.prism(low, -2, G, { roof: false });
  L.facade('glass', [40, 40, 42], { shop: true, seed: 90 });
  L.prism(low, G - 0.4, lip, { base: 0, top: 60, roof: false });
  L.mat('concrete', CONCRETE.map((c) => c * 0.94));
  L.flat([[-45, 158], [43, 158], [43, 165], [-45, 165]], lip - 0.02, 'same', true);
  L.flat([[-45, 160.4], [43, 160.4], [43, 165.6], [-45, 165.6]], G + 0.12, 'same');
  for (let i = 0; i <= 14; i++) L.box(-44.2 + (i * 86.4) / 14, 164.1, 1.3, 1.6, 0, lip);
  pane(L, line([26, 160.56], [-28, 160.56]), 0, 54, 0, G + 0.2, lip - 1.6, 0.9);
  L.mat('metal', BRONZE);
  for (let i = 0; i <= 27; i++) L.box(-28 + i * 2, 160.64, 0.14, 0.14, G, lip - 1.6);
  L.box(-1, 160.7, 54, 0.3, G + 2.6, G + 2.85);
  L.light(-1, 168, 16, [1, 0.8, 0.55]);
  L.light(-26, 168, 12, [1, 0.8, 0.55]);
  L.light(24, 168, 12, [1, 0.8, 0.55]);
  // doors of the two driveways that come in from the viaduct
  for (const [u, s] of [[-39.6, -1], [39.4, 1]]) {
    const y = s < 0 ? 5.9 : 4.7;
    L.mat('concrete', CONCRETE);
    L.box(u + s * 0.25, 60.4, 0.7, 9, y - 1.4, y + 5.2, 0, true);
    L.mat('glow', warm(0.8));
    L.box(u + s * 0.42, 60.4, 0.5, 6.6, y, y + 4);
  }
  around(B1, (a, b) => grid(L, a, b, lip, 31, 3.1, 0.55, 0.5));
  L.mat('concrete', CONCRETE);
  L.prism(B1.map(([u, v]) => [u + Math.sign(u) * 0.12, v + (v > 100 ? 0.12 : v < 60 ? -0.05 : 0)]), 29.6, 32, { roof: false });
  L.mat('concrete', [126, 122, 114]);
  L.flat(B1, 31, 'same');
  const B2 = [[-33, 69.7], [30.7, 69.7], [30.7, 76.2], [38.7, 76.2], [38.7, 152.6], [-39.3, 152.6], [-39.3, 76.4], [-33, 76.4]];
  around(B2, (a, b) => grid(L, a, b, 31, 39, 3.1, 0.55, 0.45));
  L.mat('concrete', [126, 122, 114]);
  L.flat(B2, 39, 'same');
  L.mat('concrete', CONCRETE);
  L.prism(B2, 38, 39.9, { roof: false });
  L.mat('metal', [140, 142, 140]);
  for (const [u, v, a, b, h] of [[-22, 134, 12, 8, 3], [2, 138, 16, 6, 2.4], [24, 132, 8, 10, 3.4]]) L.box(u, v, a, b, 39, 39 + h);
  // the tower: three stacks of offices with a dark open storey between them
  const cuts = [39, ...BANDS.flat().map((k) => k * FLOOR), TOP],
    crown = 60 * FLOOR + 0.62;
  for (let i = 0; i < 3; i++) {
    const y0 = cuts[i * 2] + (i ? -0.72 : 0),
      y1 = i < 2 ? cuts[i * 2 + 1] + 0.62 : crown;
    around(OCT, (a, b) => grid(L, a, b, y0, y1, BAY, 0.36, 0.55));
    L.mat('concrete', CONCRETE);
    if (i) L.flat(OCT, y0, 'same', true);
    if (i < 2) L.flat(OCT, y1, 'same');
    for (const [u, v] of OCT) L.cyl(u, v, 0.62, y0, y1, 8, 0.62, false);
  }
  for (const [k0, k1] of BANDS) {
    const y0 = k0 * FLOOR + 0.62,
      y1 = k1 * FLOOR - 0.72,
      I = shrink(OCT, 2.6);
    L.mat('metal', DARK);
    L.prism(I, y0, y1, { roof: false });
    around(I, (a, b) => {
      const F = line(a, b);
      for (let i = 0, n = Math.round(F.l / 1.6); i <= n; i++) fin(L, F, (i * F.l) / n, 0.16, 0.3, y0, y1);
    });
    L.mat('concrete', CONCRETE.map((c) => c * 0.9));
    around(OCT, (a, b) => {
      const F = line(a, b),
        n = Math.round(F.l / 6.4);
      for (let i = 0; i < n; i++) bx(L, F, ((i + (n > 1 ? 0 : 0.5)) * F.l) / n - 0.55, ((i + (n > 1 ? 0 : 0.5)) * F.l) / n + 0.55, 0.15, 1.5, y0, y1);
    });
  }
  // crown: closed panels between the mullions, and the name on both broad sides
  around(OCT, (a, b) => {
    const F = line(a, b),
      n = Math.round(F.l / BAY);
    L.mat('concrete', CONCRETE.map((c) => c * 0.6));
    panel(L, F, 0, F.l, 0, crown, TOP + 1.1);
    L.mat('concrete', CONCRETE);
    for (let i = 0; i <= n; i++) if (F.l < 35 || Math.abs(i / n - 0.5) > 0.47) fin(L, F, (i * F.l) / n, 0.36, 0.55, crown, TOP + 1.1);
    rail(L, F, 0, F.l, 0.6, TOP + 0.5, TOP + 1.2);
    rail(L, F, 0, F.l, 0.6, crown - 0.6, crown + 0.3);
  });
  for (const [u, v] of OCT) L.cyl(u, v, 0.62, crown, TOP + 1.2, 8);
  L.mat('concrete', [112, 110, 106]);
  L.flat(OCT, TOP, 'same');
  L.mat('metal', [132, 134, 134]);
  L.box(-12, 97, 22, 14, TOP, TOP + 2.6);
  L.box(16, 97, 18, 11, TOP, TOP + 1.8);
  sign(L, 0.36);
}
function sign(L, r) {
  const t = 'METLIFE',
    h = 5.8,
    w = L.textWidth(t, h);
  L.mat('trim', [240, 242, 244], { flood: 0.8, tint: 'cool' });
  L.text(t, [-w / 2, 76 - 0.75, 240.1], 0, h, r);
  L.text(t, [w / 2, 118.4 + 0.75, 240.1], Math.PI, h, r);
}

// ---------- seen from far away ----------
function farTerminal(L) {
  L.mat('stone', STONE, { flood: 0.12 });
  L.prism(L.rect(0, (VW + VN) / 2, H * 2, VN - VW), 0, LOW);
  L.prism(L.rect(0, 14, H * 2, 40), LOW, HIGH);
  L.mat('stone', STONE, { flood: 0.27 });
  L.prism(L.rect(0, -20, P * 2, 29), 0, 34);
  L.box(0, -34.1, 14, 2.4, 34, 38.3);
  L.box(0, -34.1, 2.4, 1.6, 38.3, 45.5);
  L.mat('metal', COPPER, { flood: 0.1 });
  L.loft(L.rect(0, 14, 86.4, 40), HIGH, L.rect(0, 14, 71.4, 25), 37.4, { roof: 'same' });
  L.flat(L.rect(0, -20, P * 2 - 2, 27), 34.05, 'same');
  L.mat('glow', warm(0.85));
  for (const c of ARCH) L.slab([c - 5, -34.6], [c + 5, -34.6], 0, L.opening(5, 9, 9.4, 26.9, 'round', 8), [], { back: false });
  L.mat('glow', [146, 130, 94]);
  L.slab([0, -35.4], [1, -35.4], 0, L.ring(0, 35.75, 2, 10), [], { back: false });
}
function farTower(L) {
  const col = CONCRETE.map((c) => c * 0.98),
    f = () => L.facade('modern', col, { seed: 60 });
  f();
  L.prism([[-45, 52.4], [43, 52.4], [43, 165], [-45, 165]], 0, 31, { base: 1, roof: [126, 122, 114] });
  L.prism([[-39, 70], [38.7, 70], [38.7, 152.6], [-39, 152.6]], 31, 39.9, { base: 1, roof: [126, 122, 114] });
  const o = shrink(OCT, -0.4);
  const ys = [39, ...BANDS.flat().map((k) => k * FLOOR), 60 * FLOOR];
  for (let i = 0; i < 3; i++) {
    f();
    L.prism(o, ys[i * 2] + (i ? -0.7 : 0), ys[i * 2 + 1] + 0.6, { base: 1, top: 260, roof: false });
  }
  L.mat('concrete', DARK);
  for (const [a, b] of BANDS) L.prism(shrink(OCT, 2.6), a * FLOOR, b * FLOOR, { roof: false });
  L.mat('concrete', CONCRETE);
  L.flat(o, BANDS[0][0] * FLOOR + 0.6, 'same');
  L.flat(o, BANDS[1][0] * FLOOR + 0.6, 'same');
  L.prism(o, 60 * FLOOR + 0.6, TOP + 1.2, { roof: 'same' });
  L.mat('concrete', CONCRETE.map((c) => c * 0.6));
  for (const v of [75.55, 118.85]) L.box(0, v, 38, 0.1, 60 * FLOOR + 1, TOP + 0.5);
  sign(L, 0.45);
}
