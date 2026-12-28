// Trinity Church (Richard Upjohn, 1846) and its churchyard at the head of Wall Street, with two Art Deco towers
// behind it: 40 Wall Street (1930, green copper pyramid) and 70 Pine Street (1932, limestone wedding cake and glass lantern).
// u runs east, from the altar to Broadway; v runs north along Broadway.
const GROUND = 10.5; // the lowest ground inside the churchyard fence, so that railings have positive heights
const BROWN = [122, 87, 69],
  LIGHT_BROWN = [146, 108, 86],
  COPPER = [116, 112, 84],
  VERDIGRIS = [112, 166, 144],
  LIME = [204, 193, 168],
  LIME2 = [224, 217, 200],
  PANE = [34, 38, 58];
const GLASS = [
  [44, 66, 122],
  [38, 54, 104],
  [120, 34, 28],
  [126, 86, 32],
  [40, 82, 52],
  [82, 42, 92],
  [104, 92, 72],
  [52, 84, 118],
];

landmark({
  name: 'Trinity Church',
  at: [-1033.2, -219.4],
  yaw: -0.551,
  ground: GROUND,
  top: 87,
  look: 38,
  range: 2200,
  clear: [
    // the church, its porches, chapel and wing
    [[-1068, -227], [-1043, -243], [-1010, -249], [-990, -232], [-991, -214], [-1003, -209], [-1040, -184], [-1052, -190]],
    // 40 Wall Street: the tower with its Wall Street and Pine Street wings
    [[-868, -341.5], [-826, -383], [-803.5, -364.5], [-806, -345], [-783, -329], [-822, -294], [-847, -282], [-858, -300], [-835, -309.5], [-831, -318], [-837, -335]],
    [[-836, -328.5], [-832.5, -328.5], [-832.5, -325], [-836, -325]],
    // 70 Pine Street
    [[-684, -399], [-660, -421], [-634, -434], [-609, -405], [-630, -383.2], [-665, -356], [-690, -381]],
  ],
  build(L) {
    frame(L, 0, 2.05, 0, 11.4 - GROUND, () => church(L));
    yard(L);
    frame(L, 244.1, 11.9, -0.094, 9 - GROUND, () => wall40(L, false));
    frame(L, 420, 51.1, -0.104, 4.1 - GROUND, () => pine70(L, false));
  },
  far(L) {
    frame(L, 0, 2.05, 0, 11.4 - GROUND, () => churchFar(L));
    frame(L, 244.1, 11.9, -0.094, 9 - GROUND, () => wall40(L, true));
    frame(L, 420, 51.1, -0.104, 4.1 - GROUND, () => pine70(L, true));
  },
});

// ---------- helpers ----------
// run fn with its own origin (cu, cv), heading and floor level. What it built is moved into place afterwards
function frame(L, cu, cv, rot, dy, fn) {
  const B = L.B,
    n0 = B.nv,
    l0 = L.lights.length,
    b0 = L.beads.length,
    keep = [L.def, L.c, L.s, L.gy],
    [tx, , tz] = L.p([cu, cv, 0]),
    yaw = L.def.yaw + rot;
  L.def = { ...L.def, yaw, at: [L.def.at[0] + tx, L.def.at[1] - tz] };
  L.c = Math.cos(yaw);
  L.s = Math.sin(yaw);
  L.gy += dy;
  fn();
  [L.def, L.c, L.s, L.gy] = keep;
  const mx = Math.round(tx * B.q),
    my = Math.round(dy * B.q),
    mz = Math.round(tz * B.q),
    mu = Math.round(dy * 10);
  for (let i = n0 * 4; i < B.nv * 4; i += 4) {
    B.P[i] += mx;
    B.P[i + 1] += my;
    B.P[i + 2] += mz;
    B.U[i + 2] = Math.max(0, B.U[i + 2] + mu);
    B.U[i + 3] = Math.max(0, B.U[i + 3] + mu);
  }
  for (let i = l0; i < L.lights.length; i += 6) ((L.lights[i] += tx), (L.lights[i + 1] += tz));
  for (let i = b0; i < L.beads.length; i += 3) ((L.beads[i] += tx), (L.beads[i + 2] += tz));
}
function rand(seed) {
  let s = seed * 7919 + 17;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}
// a vertical plane seen from outside with a on the left: (along, up, depth into the wall) -> [u, v, y]
function plane(a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l,
    f = (s, h, d = 0) => [a[0] + x * s - y * d, a[1] + y * s + x * d, h];
  f.l = l;
  f.a = a;
  f.b = b;
  return f;
}
// a block standing on such a plane, from depth d0 (in front, negative) to d1
const blk = (L, f, s0, s1, y0, y1, d0, d1, bottom = false) =>
  L.prism(
    [f(s0, 0, d0), f(s1, 0, d0), f(s1, 0, d1), f(s0, 0, d1)].map((p) => [p[0], p[1]]),
    y0,
    y1,
    { roof: 'same', bottom },
  );
const pane = (L, f, s0, s1, y0, y1, d) => L.quad(f(s0, y0, d), f(s1, y0, d), f(s1, y1, d), f(s0, y1, d));
const line = (L, f, pts, d, r) => {
  for (let i = 0; i + 1 < pts.length; i++) L.beam(f(pts[i][0], pts[i][1], d), f(pts[i + 1][0], pts[i + 1][1], d), r);
};
const face4 = (k, r, w = r) => {
  const c = [1, 0, -1, 0][k],
    s = [0, 1, 0, -1][k];
  return plane([c * r + s * w, s * r - c * w], [c * r - s * w, s * r + c * w]);
};
const stoneOf = (L, f = 0.1) => L.mat('stone', BROWN, { flood: f });
const trimOf = (L, f = 0.1) => L.mat('stone', LIGHT_BROWN, { flood: f });

// stained glass, mullions, tracery and a hood mould for a pointed opening on plane f
function gothic(L, f, c, w, y0, y1, n, d, seed, hood = true, rose = hood) {
  const sp = y1 - w * 0.87,
    lw = w / n,
    g = back(f, d),
    r = rand(seed),
    rows = Math.max(3, Math.round((sp - y0) / 0.8)),
    h = (sp - y0) / rows;
  for (let j = 0; j < rows; j++) {
    const a = GLASS[(r() * GLASS.length) | 0],
      b = GLASS[(r() * GLASS.length) | 0];
    for (let i = 0; i < n; i++) {
      const s0 = c - w / 2 + i * lw;
      L.mat('glow', (i + j) % 2 ? a : b);
      pane(L, f, s0 + 0.05, s0 + lw - 0.05, y0 + j * h + 0.04, y0 + (j + 1) * h - 0.04, d);
    }
  }
  for (let i = 0; i < n; i++) {
    L.mat('glow', GLASS[(r() * 4) | 0]);
    L.slab(g.a, g.b, 0, L.opening(c - w / 2 + (i + 0.5) * lw, lw - 0.08, sp, sp + lw * 0.86, 'pointed', 6), [], { back: false });
  }
  stoneOf(L);
  for (let i = 1; i < n; i++) L.beam(f(c - w / 2 + i * lw, y0, d - 0.1), f(c - w / 2 + i * lw, sp, d - 0.1), 0.075);
  L.beam(f(c - w / 2, (y0 + sp) / 2, d - 0.08), f(c + w / 2, (y0 + sp) / 2, d - 0.08), 0.06);
  for (let i = 0; i < n; i++) line(L, f, L.opening(c - w / 2 + (i + 0.5) * lw, lw, 0, sp + lw * 0.87, 'pointed', hood ? 4 : 2).slice(2), d - 0.1, 0.06);
  const cy = sp + w * 0.5,
    cr = w * 0.15;
  if (rose) line(L, f, Array.from({ length: 7 }, (_, k) => [c + cr * Math.cos((k / 3) * Math.PI), cy + cr * Math.sin((k / 3) * Math.PI)]), d - 0.1, 0.06);
  if (hood) {
    trimOf(L);
    line(L, f, L.opening(c, w + 0.45, 0, y1 + 0.28, 'pointed', 6).slice(2), -0.06, 0.13);
    blk(L, f, c - w / 2 - 0.25, c + w / 2 + 0.25, y0 - 0.35, y0, -0.18, 0.2, true);
  }
}
// the same plane, d further into the wall
const back = (f, d) => plane([f(0, 0, d)[0], f(0, 0, d)[1]], [f(f.l, 0, d)[0], f(f.l, 0, d)[1]]);

// a buttress: profile [[out, y], ...] standing out from the wall at p along the unit vector e
function buttress(L, p, e, w, prof) {
  const a = [p[0] + (e[1] * w) / 2, p[1] - (e[0] * w) / 2];
  L.slab(a, [a[0] + e[0], a[1] + e[1]], w, prof);
}
// a leaf on a rib: p on the rib, e outward
function crocket(L, u, v, y, e, s) {
  const lu = -e[1] * s * 0.36,
    lv = e[0] * s * 0.36,
    b = [u, v, y - s * 0.6],
    t = [u, v, y + s * 0.6],
    r = [u + lu, v + lv, y],
    l = [u - lu, v - lv, y],
    x = [u + e[0] * s, v + e[1] * s, y + s * 0.45];
  L.tri(b, r, x).tri(r, t, x).tri(t, l, x).tri(l, b, x);
}
// square pinnacle: shaft, four little gables, crocketed spirelet, finial
function pinnacle(L, u, v, w, y0, y1, y2, crockets = 3) {
  const h = w / 2;
  L.prism(L.rect(u, v, w, w), y0, y1, { roof: false });
  for (let k = 0; k < 4; k++) {
    const f = face4(k, h + 0.04),
      m = (q) => [q[0] + u, q[1] + v, q[2]];
    L.tri(m(f(-0.06, y1 - w * 0.1)), m(f(f.l + 0.06, y1 - w * 0.1)), m(f(f.l / 2, y1 + w * 0.95)));
    const g = face4(k, h * 0.92);
    L.tri(m(g(0, y1)), m(g(g.l, y1)), [u, v, y2]);
    const e = [[0.707, 0.707], [-0.707, 0.707], [-0.707, -0.707], [0.707, -0.707]][k];
    for (let i = 1; i <= crockets; i++) {
      const t = i / (crockets + 1),
        r = h * 0.92 * 1.414 * (1 - t);
      crocket(L, u + e[0] * r * 0.96, v + e[1] * r * 0.96, y1 + (y2 - y1) * t, e, w * 0.24);
    }
  }
  L.box(u, v, w * 0.34, w * 0.34, y2 - w * 0.5, y2 - w * 0.2, 0.78, true);
  L.box(u, v, w * 0.12, w * 0.12, y2 - w * 0.25, y2 + w * 0.3);
}
function battlement(L, f, y, d, step = 1.15, s0 = 0, s1 = f.l) {
  blk(L, f, s0, s1, y - 0.55, y + 0.55, d - 0.12, d + 0.3);
  const n = Math.max(1, Math.round((s1 - s0) / step)),
    w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) blk(L, f, s0 + (i + 0.22) * w, s0 + (i + 0.78) * w, y + 0.54, y + 1.15, d - 0.08, d + 0.26);
}

// ---------- the church. Origin on its long axis, y = 0 at the churchyard ----------
const HALF = 12.6, // aisle walls
  NAVE = 6.9, // clerestory walls
  WEST = -16,
  EAST = 23.6,
  BAY = (EAST - WEST) / 7;
function copperRoof(L, u0, u1, c, half, y0, y1, ribs) {
  L.mat('metal', COPPER, { flood: 0.05 });
  L.gable((u0 + u1) / 2, c, u1 - u0, half * 2, y0, y1);
  L.mat('metal', [96, 96, 74], { flood: 0.05 });
  for (let i = 0; i <= ribs; i++) {
    const u = u0 + ((u1 - u0) * i) / ribs;
    for (const s of [-1, 1]) L.beam([u, c + s * half, y0 + 0.02], [u, c, y1 + 0.02], 0.05);
  }
  L.beam([u0, c, y1 + 0.06], [u1, c, y1 + 0.06], 0.12);
}
function coping(L, f, pts, d, r, n) {
  trimOf(L);
  line(L, f, pts, d, r);
  // crockets climbing the gable
  const m = pts[1];
  for (const q of [pts[0], pts[2]])
    for (let i = 1; i < n; i++) {
      const t = i / n,
        p = f(q[0] + (m[0] - q[0]) * t, q[1] + (m[1] - q[1]) * t, d);
      L.box(p[0], p[1], 0.26, 0.26, p[2] + r * 0.6, p[2] + r + 0.3, 0.78);
    }
}
function church(L) {
  stoneOf(L);
  L.box((WEST + EAST) / 2, 0, EAST - WEST + 0.6, HALF * 2 + 0.6, -2, 0.7);
  const aisleGlass = (o, f, n, seed) => gothic(L, f, o.c, o.w, o.y0, o.y1, n, 0.48, seed);
  for (const s of [-1, 1]) {
    const f = s < 0 ? plane([WEST, -HALF], [EAST, -HALF]) : plane([EAST, HALF], [WEST, HALF]),
      at = (i) => (s < 0 ? i + 0.5 : 6.5 - i) * BAY,
      // the three western bays are hidden by the chapel and the wing
      op = [3, 4, 5, 6].map((i) => ({ c: at(i), w: 2.7, y0: i === 6 ? 7.4 : 3, y1: 10.8, kind: 'pointed', glass: PANE }));
    stoneOf(L);
    L.wall(f.a, f.b, 0.7, 12, 0.9, op);
    op.forEach((o, i) => aisleGlass(o, f, 3, 11 + i + s * 5));
    trimOf(L);
    blk(L, f, 0, f.l, 11.55, 11.9, -0.22, 0.2, true);
    blk(L, f, s < 0 ? 3 * BAY : 0, s < 0 ? f.l : 4 * BAY, 2.0, 2.3, -0.16, 0.2);
    battlement(L, f, 12.5, 0);
    stoneOf(L);
    for (let i = 3; i <= 7; i++) {
      const u = WEST + i * BAY - (i === 7 ? 0.5 : 0);
      buttress(L, [u, s * HALF], [0, s], 1, [[-0.3, -2], [1.75, -2], [1.75, 4.4], [1.25, 5.6], [1.25, 8.8], [0.85, 9.8], [0.85, 12], [-0.3, 12.6]]);
      pinnacle(L, u, s * (HALF + 0.3), 0.95, 11.6, 14.4, 18);
    }
    // aisle roof
    L.mat('metal', COPPER, { flood: 0.04 });
    L.quad(f(0, 12.4, 0.3), f(f.l, 12.4, 0.3), f(f.l, 14.7, HALF - NAVE), f(0, 14.7, HALF - NAVE));
    L.mat('metal', [96, 96, 74]);
    for (let i = 1; i < 28; i++) L.beam(f((f.l * i) / 28, 12.42, 0.3), f((f.l * i) / 28, 14.72, HALF - NAVE), 0.045);
    // clerestory
    const g = s < 0 ? plane([WEST, -NAVE], [EAST, -NAVE]) : plane([EAST, NAVE], [WEST, NAVE]),
      cl = Array.from({ length: 7 }, (_, i) => ({ c: (i + 0.5) * BAY, w: 2.3, y0: 15.3, y1: 18.5, kind: 'pointed', glass: PANE }));
    stoneOf(L);
    L.wall(g.a, g.b, 14, 19.2, 0.6, cl);
    cl.forEach((o, i) => gothic(L, g, o.c, o.w, o.y0, o.y1, 2, 0.3, 40 + i + s * 9, false));
    trimOf(L);
    blk(L, g, 0, g.l, 18.95, 19.2, -0.18, 0.2, true);
    battlement(L, g, 19.7, 0);
    stoneOf(L);
    for (let i = 0; i <= 7; i++) {
      const u = WEST + i * BAY + (i ? (i === 7 ? -0.4 : 0) : 0.4);
      L.box(u, s * (NAVE + 0.12), 0.6, 0.6, 14, 19.4);
      pinnacle(L, u, s * (NAVE + 0.12), 0.62, 19.2, 21.2, 23.4, 2);
    }
    // aisle ends: a small door to Broadway with a window over it
    const e = s < 0 ? plane([EAST, -HALF], [EAST, -4.6]) : plane([EAST, 4.6], [EAST, HALF]),
      c = s < 0 ? 2.6 : e.l - 2.6;
    stoneOf(L);
    L.wall(e.a, e.b, 0.7, 12.6, 0.8, [
      { c, w: 1.9, y0: 0.72, y1: 4.2, kind: 'pointed' },
      { c, w: 2.1, y0: 5.9, y1: 10.8, kind: 'pointed', glass: PANE },
    ]);
    gothic(L, e, c, 2.1, 5.9, 10.8, 2, 0.42, 70 + s);
    door(L, back(e, 0.5), c, 1.9, 0.7, 4.2);
    trimOf(L);
    blk(L, e, 0, e.l, 11.55, 11.9, -0.22, 0.2, true);
    battlement(L, e, 12.5, 0);
    // aisle ends to the west
    const q = s < 0 ? plane([WEST, -NAVE], [WEST, -HALF]) : plane([WEST, HALF], [WEST, NAVE]);
    stoneOf(L);
    L.wall(q.a, q.b, 0.7, 12.6, 0.6);
    battlement(L, q, 12.5, 0);
    pinnacle(L, WEST + 0.3, s * NAVE, 1.3, 12, 21.6, 27.5, 4);
    porch(L, s);
  }
  // nave roof between its two gables
  copperRoof(L, WEST + 0.5, EAST + 1.2, 0, NAVE - 0.2, 19.2, 25.3, 30);
  stoneOf(L);
  const w = plane([WEST, NAVE], [WEST, -NAVE]),
    peak = [[0, 0.7], [2 * NAVE, 0.7], [2 * NAVE, 19.8], [NAVE, 26.2], [0, 19.8]];
  L.slab(w.a, w.b, 0.8, peak, [L.opening(NAVE, 6.6, 8.8, 20.6, 'pointed', 14)]);
  L.mat('glow', PANE);
  const wb = back(w, 0.5);
  L.slab(wb.a, wb.b, 0, L.opening(NAVE, 6.6, 8.8, 20.6, 'pointed', 14), [], { back: false });
  gothic(L, w, NAVE, 6.6, 8.8, 20.6, 5, 0.42, 99);
  coping(L, w, [[-0.2, 19.8], [NAVE, 26.35], [2 * NAVE + 0.2, 19.8]], 0.3, 0.24, 9);
  const e = plane([EAST, -NAVE], [EAST, NAVE]);
  stoneOf(L);
  L.slab(e.a, e.b, 0.6, peak.map((p) => [p[0], Math.max(p[1], 12)]));
  coping(L, e, [[-0.2, 19.8], [NAVE, 26.35], [2 * NAVE + 0.2, 19.8]], 0.3, 0.24, 9);
  // low sacristy behind the altar
  const sw = plane([-23.4, 12.2], [-23.4, -12.5]);
  stoneOf(L);
  L.wall(sw.a, sw.b, -3, 7, 0.6, Array.from({ length: 6 }, (_, i) => ({ c: 2.2 + i * 4.06, w: 1.5, y0: 1.6, y1: 5, kind: 'pointed', glass: [72, 56, 34] })));
  L.flat([[-23.2, -12.6], [WEST, -12.6], [WEST, 12.5], [-23.2, 12.5]], 6.8, 'same');
  battlement(L, sw, 7.2, 0);
  // All Saints' Chapel to the north, the vestry wing to the south
  hall(L, -23.8, 1.3, 12.3, 18.1, 9.2, 13.4, 5, 1);
  hall(L, -25.4, 0.6, -25.6, -15.1, 11.8, 17, 5, -1);
  stoneOf(L);
  L.prism([[-16, -15.2], [0.5, -15.2], [0.5, -12.4], [-16, -12.4]], -1.5, 11.2, { roof: [92, 88, 80] });
  frame(L, 29.65, 0, 0, 0, () => tower(L));
}
// bronze double doors in a pointed frame, on plane f
function door(L, f, c, w, y0, y1) {
  L.mat('metal', [92, 62, 36], { flood: 0.25 });
  L.slab(f.a, f.b, 0.06, L.opening(c, w + 0.1, y0, y1, 'pointed', 8));
  L.mat('metal', [150, 104, 58], { flood: 0.3 });
  const h = y1 - w * 0.87 - y0;
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) blk(L, f, c + (s * w) / 4 - w * 0.18, c + (s * w) / 4 + w * 0.18, y0 + (h * (j + 0.1)) / 3, y0 + (h * (j + 0.88)) / 3, -0.09, 0);
  L.mat('metal', [40, 28, 20]);
  blk(L, f, c - 0.03, c + 0.03, y0, y0 + h, -0.05, 0.02);
}
function porch(L, s) {
  // gabled side porch by the tower
  const u0 = 16.1,
    u1 = 22.5,
    c0 = HALF,
    c1 = HALF + 5.4,
    m = (u1 - u0) / 2,
    f = s < 0 ? plane([u0, -c1], [u1, -c1]) : plane([u1, c1], [u0, c1]);
  stoneOf(L);
  L.slab(f.a, f.b, 0.6, [[0, -2], [2 * m, -2], [2 * m, 4], [m, 7.2], [0, 4]], [L.opening(m, 2.6, -0.2, 4.4, 'pointed')]);
  for (const u of [u0, u1]) L.box(u, s * (c0 + (c1 - c0) / 2), 0.6, c1 - c0, -2, 4.1);
  door(L, back(f, 0.6), m, 2.5, -0.1, 4.35);
  L.mat('metal', COPPER);
  L.gable((u0 + u1) / 2, (s * (c0 + c1)) / 2, c1 - c0 + 0.3, u1 - u0 + 0.7, 4, 7.1, Math.PI / 2);
  coping(L, f, [[-0.25, 3.9], [m, 7.4], [2 * m + 0.25, 3.9]], 0.2, 0.17, 5);
  stoneOf(L);
  for (const u of [u0, u1]) pinnacle(L, u, s * (c1 - 0.2), 0.7, -2, 5, 7.4, 2);
}
function hall(L, u0, u1, c0, c1, eave, ridge, bays, s) {
  const m = (c0 + c1) / 2,
    h = (c1 - c0) / 2,
    bw = (u1 - u0) / bays,
    f = s < 0 ? plane([u0, c0], [u1, c0]) : plane([u1, c1], [u0, c1]),
    g = s < 0 ? plane([u1, c1], [u0, c1]) : plane([u0, c0], [u1, c0]);
  stoneOf(L);
  const op = Array.from({ length: bays }, (_, i) => ({ c: (i + 0.5) * bw, w: 2.2, y0: 2.6, y1: eave - 1.3, kind: 'pointed', glass: PANE }));
  L.wall(f.a, f.b, -3, eave, 0.6, op);
  op.forEach((o, i) => gothic(L, f, o.c, o.w, o.y0, o.y1, 2, 0.3, 120 + i + s * 8, true, false));
  stoneOf(L);
  L.wall(g.a, g.b, -3, eave, 0.6);
  for (let i = 0; i <= bays; i++) {
    const u = Math.min(u1 - 0.4, Math.max(u0 + 0.4, u0 + i * bw));
    buttress(L, [u, s < 0 ? c0 : c1], [0, s], 0.8, [[-0.2, -3], [1.2, -3], [1.2, eave * 0.4], [0.8, eave * 0.5], [0.8, eave * 0.8], [-0.2, eave]]);
  }
  for (const e of [plane([u1, c0], [u1, c1]), plane([u0, c1], [u0, c0])]) {
    const y0 = eave * 0.32,
      y1 = eave + 1.2,
      w = h * 0.86;
    stoneOf(L);
    L.slab(e.a, e.b, 0.6, [[0, -3], [2 * h, -3], [2 * h, eave + 0.3], [h, ridge + 0.6], [0, eave + 0.3]], [L.opening(h, w, y0, y1, 'pointed')]);
    const b = back(e, 0.4);
    L.mat('glow', PANE);
    L.slab(b.a, b.b, 0, L.opening(h, w, y0, y1, 'pointed'), [], { back: false });
    gothic(L, e, h, w, y0, y1, 3, 0.32, 150 + s * 3 + u1);
    coping(L, e, [[-0.2, eave + 0.2], [h, ridge + 0.75], [2 * h + 0.2, eave + 0.2]], 0.25, 0.18, 6);
  }
  copperRoof(L, u0 + 0.5, u1 - 0.5, m, h + 0.15, eave, ridge, 16);
}

// ---------- tower and spire ----------
const TB = 4.9; // half the body of the tower, without buttresses
function tower(L) {
  const F = 0.22;
  const st = () => stoneOf(L, F),
    tr = () => trimOf(L, F);
  st();
  for (let k = 0; k < 4; k++) {
    const f = face4(k, TB),
      c = TB,
      e = [[1, 0], [0, 1], [-1, 0], [0, -1]][k],
      l = [-e[1], e[0]],
      op = [
        { c: c - 1.45, w: 2, y0: 28.6, y1: 37.4, kind: 'pointed' },
        { c: c + 1.45, w: 2, y0: 28.6, y1: 37.4, kind: 'pointed' },
      ];
    if (k !== 2) op.push({ c, w: k ? 2.8 : 3.5, y0: 12.4, y1: 20.4, kind: 'pointed', glass: PANE });
    if (k === 0) op.push({ c, w: 2.9, y0: 0.72, y1: 7, kind: 'pointed' });
    if (k === 1 || k === 3) op.push({ c, w: 1.6, y0: 3, y1: 8, kind: 'pointed', glass: PANE });
    st();
    L.wall(f.a, f.b, -2, 41, 1, op);
    if (k !== 2) gothic(L, f, c, k ? 2.8 : 3.5, 12.4, 20.4, k ? 2 : 3, 0.48, 200 + k);
    if (k === 1 || k === 3) gothic(L, f, c, 1.6, 3, 8, 2, 0.48, 210 + k);
    // belfry louvres
    for (const o of op.slice(0, 2)) {
      L.mat('wood', [70, 56, 46], { flood: 0.1 });
      for (let j = 0; j < 11; j++) blk(L, f, o.c - 0.99, o.c + 0.99, 28.8 + j * 0.74, 29.12 + j * 0.74, 0.3, 0.85, true);
      tr();
      line(L, f, L.opening(o.c, 2.4, 0, 37.7, 'pointed', 6).slice(2), -0.06, 0.13);
      blk(L, f, o.c - 1.2, o.c + 1.2, 28.2, 28.6, -0.2, 0.2, true);
    }
    // string courses between the buttresses
    tr();
    for (const y of [10.9, 21.6, 27.2, 39.4]) blk(L, f, 1.9, 2 * TB - 1.9, y, y + 0.36, -0.22, 0.2, true);
    // paired corner buttresses, stepping back as they climb
    for (const s of [-1, 1]) {
      const o = s * (TB - 0.95),
        p = [e[0] * TB + l[0] * o, e[1] * TB + l[1] * o];
      st();
      buttress(L, p, e, 1.9, [[-0.3, -2], [2.25, -2], [2.25, 1.6], [2, 2], [2, 18.6], [1.25, 20.8], [1.25, 28.4], [0.6, 30.4], [0.6, 39], [-0.3, 39.8]]);
      const g = plane([p[0] - l[0] * 0.95 + e[0], p[1] - l[1] * 0.95 + e[1]], [p[0] + l[0] * 0.95 + e[0], p[1] + l[1] * 0.95 + e[1]]);
      tr();
      for (const [r, y] of [[2.08, 16.6], [1.33, 26.4], [0.68, 36.8]]) {
        const q = back(g, 1 - r);
        L.slab(q.a, q.b, 0.3, [[-0.06, y], [1.96, y], [1.96, y + 0.3], [0.95, y + 2.5], [-0.06, y + 0.3]]);
      }
      // blind lancets on the buttress fronts
      L.mat('stone', [72, 50, 40], { flood: F });
      for (const [r, y0, y1] of [[2.02, 5, 9.6], [2.02, 11.6, 15.8], [1.27, 22.2, 25.6], [0.62, 32, 36]]) {
        const q = back(g, 1 - r);
        L.slab(q.a, q.b, 0, L.opening(0.95, 0.9, y0, y1, 'pointed', 6), [], { back: false });
      }
    }
    // openwork parapet
    const pf = face4(k, TB + 0.35);
    st();
    L.wall(pf.a, pf.b, 40.2, 42.6, 0.35, Array.from({ length: 7 }, (_, i) => ({ c: 1.6 + i * 1.217, w: 0.8, y0: 41, y1: 42.25, kind: 'pointed' })));
    tr();
    blk(L, pf, 0, pf.l, 40.3, 40.75, -0.2, 0.1, true);
    blk(L, pf, 0, pf.l, 42.55, 42.8, -0.12, 0.45, true);
    if (k !== 2) clock(L, f, TB, 24.4);
  }
  L.mat('stone', [24, 19, 17]);
  L.box(0, 0, 7.6, 7.6, 27.8, 38.4);
  st();
  L.flat(L.rect(0, 0, 9.8, 9.8), 40.9, 'same');
  portal(L, st, tr);
  // corner pinnacles
  const F2 = 0.3;
  for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const u = a * 4.3,
      v = b * 4.3,
      ph = Math.PI / 8,
      arc = { smooth: false, arc: [ph, ph + 6.28319] };
    stoneOf(L, F2);
    L.lathe(u, v, [[38.6, 1.15], [47.2, 1.1], [47.2, 1.35], [47.7, 1.35], [47.7, 1.02], [54.6, 0.09]], 8, arc);
    trimOf(L, F2);
    for (let k = 0; k < 8; k++) {
      const t = (k * Math.PI) / 4,
        e = [Math.cos(t), Math.sin(t)],
        p = (r, w, y) => [u + e[0] * r - e[1] * w, v + e[1] * r + e[0] * w, y];
      L.tri(p(1.3, -0.46, 47.5), p(1.3, 0.46, 47.5), p(1.12, 0, 49.2));
      const g = [Math.cos(t + ph), Math.sin(t + ph)];
      for (let i = 1; i < 5; i++) {
        const r = 1.02 - (0.93 * i) / 5;
        crocket(L, u + g[0] * r, v + g[1] * r, 47.7 + (6.9 * i) / 5, g, 0.34);
      }
    }
    L.mat('stone', [66, 46, 38], { flood: F2 });
    for (let k = 0; k < 8; k++) {
      const t = (k * Math.PI) / 4,
        e = [Math.cos(t), Math.sin(t)],
        p = (w, y) => [u + e[0] * 1.06 - e[1] * w, v + e[1] * 1.06 + e[0] * w, y];
      L.quad(p(-0.2, 43.4), p(0.2, 43.4), p(0.2, 46.2), p(-0.2, 46.2));
    }
    trimOf(L, F2);
    L.box(u, v, 0.4, 0.4, 54.5, 54.85, 0.78, true);
    L.box(u, v, 0.12, 0.12, 54.7, 55.7);
    // flying buttress to the spire
    stoneOf(L, F2);
    const q = [[3.55, 45.6], [3.1, 46.6], [2.75, 47.2]];
    for (let i = 0; i < 2; i++) L.beam([a * q[i][0], b * q[i][0], q[i][1]], [a * q[i + 1][0], b * q[i + 1][0], q[i + 1][1]], 0.2);
  }
  spire(L);
}
function clock(L, f, c, y) {
  const n = 24,
    ring = (r) => Array.from({ length: n }, (_, i) => [c + r * Math.cos((i / n) * 6.28319), y + r * Math.sin((i / n) * 6.28319)]),
    q = back(f, -0.2);
  L.mat('metal', [22, 24, 32], { flood: 0.1 });
  L.slab(q.a, q.b, 0.25, ring(1.42));
  L.mat('metal', [226, 178, 84], { flood: 1, tint: 'gold' });
  line(L, f, [...ring(1.42), ring(1.42)[0]], -0.22, 0.09);
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6;
    L.beam(f(c + Math.cos(t) * 0.98, y + Math.sin(t) * 0.98, -0.23), f(c + Math.cos(t) * 1.24, y + Math.sin(t) * 1.24, -0.23), 0.045);
  }
  L.beam(f(c, y, -0.26), f(c + 0.42, y + 0.55, -0.26), 0.06);
  L.beam(f(c, y, -0.26), f(c - 0.75, y + 0.86, -0.26), 0.045);
}
function portal(L, st, tr) {
  // the deep doorway facing Wall Street, with bronze doors
  const f = plane([6.75, -3], [6.75, 3]);
  st();
  L.slab(f.a, f.b, 0.7, [[0, -2], [6, -2], [6, 7.8], [3, 11.9], [0, 7.8]], [L.opening(3, 4.3, 0.7, 8.4, 'pointed', 14)]);
  let q = back(f, 0.69);
  L.slab(q.a, q.b, 0.6, [[0, -2], [6, -2], [6, 8.3], [0, 8.3]], [L.opening(3, 3.7, 0.7, 7.8, 'pointed', 14)]);
  q = back(f, 1.28);
  L.slab(q.a, q.b, 0.6, [[0, -2], [6, -2], [6, 8.3], [0, 8.3]], [L.opening(3, 3.2, 0.7, 7.3, 'pointed', 14)]);
  L.quad([6.7, 3, 7.7], [6.7, 0, 11.8], [4.9, 0, 11.8], [4.9, 3, 7.7]);
  L.quad([6.7, 0, 11.8], [6.7, -3, 7.7], [4.9, -3, 7.7], [4.9, 0, 11.8]);
  L.box(5.4, 0, 3.4, 6, -2, 0.7);
  tr();
  for (const [w, y, d] of [[4.5, 8.55, -0.04], [3.9, 7.95, 0.66], [3.35, 7.42, 1.26]]) line(L, f, [[3 - w / 2, 0.7], ...L.opening(3, w, 0, y, 'pointed', 10).slice(2).reverse(), [3 + w / 2, 0.7]], d, 0.11);
  coping(L, f, [[-0.1, 7.7], [3, 12.1], [6.1, 7.7]], 0.25, 0.2, 7);
  pinnacle(L, 6.5, 0, 0.5, 11.8, 12.8, 14.4, 2);
  // doors, a band of figures over them and a carved tympanum
  const d = plane([4.35, -3], [4.35, 3]);
  L.mat('metal', [84, 58, 34], { flood: 0.45 });
  L.slab(d.a, d.b, 0.1, [[1.5, 0.7], [4.5, 0.7], [4.5, 4.7], [1.5, 4.7]]);
  L.mat('metal', [168, 118, 64], { flood: 0.6 });
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const c = 3 + s * 0.7;
      blk(L, d, c - 0.52, c + 0.52, 0.95 + j * 1.24, 2.02 + j * 1.24, -0.1, 0);
      L.mat('metal', [120, 82, 46], { flood: 0.6 });
      for (let i = 0; i < 3; i++) blk(L, d, c - 0.34 + i * 0.26, c - 0.18 + i * 0.26, 1.05 + j * 1.24, 1.72 + ((i * 7 + j * 3) % 3) * 0.07 + j * 1.24, -0.17, -0.08);
      L.mat('metal', [168, 118, 64], { flood: 0.6 });
    }
  L.mat('stone', LIGHT_BROWN, { flood: 0.5 });
  L.slab(d.a, d.b, 0.1, L.opening(3, 3.1, 4.7, 7.2, 'pointed'));
  for (let i = 0; i < 7; i++) blk(L, d, 1.72 + i * 0.4, 1.92 + i * 0.4, 4.75, 5.55 + (i === 3 ? 0.5 : i % 2) * 0.2, -0.14, 0);
  // steps, lanterns
  L.mat('stone', [150, 138, 124]);
  L.stairs([9.6, 0], [7, 0], 7, -0.9, 0.7, 8);
  for (const s of [-1, 1]) {
    L.mat('metal', [30, 28, 28]);
    L.rod([6.9, s * 3.9, 4.6], [7.7, s * 3.9, 4.9], 0.05, 5);
    L.box(7.7, s * 3.9, 0.5, 0.5, 4.7, 4.85, 0, true);
    L.mat('glow', [255, 190, 110]);
    L.box(7.7, s * 3.9, 0.34, 0.34, 4.05, 4.7, 0, true);
    L.light(8, s * 3.4, 8, [0.9, 0.62, 0.34]);
  }
}
function spire(L) {
  const y0 = 40.9,
    y1 = 81.4,
    R = (y) => 4.05 - ((y - y0) * 3.9) / (y1 - y0),
    ph = Math.PI / 8,
    F = 0.42;
  stoneOf(L, F);
  L.lathe(0, 0, [[y0, R(y0)], [52, R(52)], [62, R(62)], [72, R(72)], [y1, R(y1)]], 8, { smooth: false, arc: [ph, ph + 6.28319] });
  trimOf(L, F);
  for (let k = 0; k < 8; k++) {
    const e = [Math.cos(ph + (k * Math.PI) / 4), Math.sin(ph + (k * Math.PI) / 4)];
    L.beam([e[0] * R(y0), e[1] * R(y0), y0], [e[0] * R(y1), e[1] * R(y1), y1], 0.13);
    for (let y = 43.5; y < 80; y += 1.55) crocket(L, e[0] * (R(y) + 0.08), e[1] * (R(y) + 0.08), y, e, 0.5 - (y - 43) * 0.0055);
  }
  for (const y of [51.6, 62.4, 71.4]) L.lathe(0, 0, [[y, R(y)], [y + 0.1, R(y) + 0.2], [y + 0.4, R(y) + 0.2], [y + 0.5, R(y + 0.5)]], 8, { smooth: false, arc: [ph, ph + 6.28319] });
  // gabled openings on the faces of the spire
  const luc = (t, y, w, h) => {
    const e = [Math.cos(t), Math.sin(t)],
      r = R(y) * 0.924 + 0.18,
      a = [e[0] * r + (e[1] * w) / 2, e[1] * r - (e[0] * w) / 2],
      b = [e[0] * r - (e[1] * w) / 2, e[1] * r + (e[0] * w) / 2],
      f = plane(a, b);
    trimOf(L, F);
    L.slab(a, b, 0.4 + h * 0.13, [[0, y], [w, y], [w, y + h * 0.6], [w / 2, y + h], [0, y + h * 0.6]]);
    const q = back(f, -0.02);
    L.mat('stone', [30, 23, 20]);
    L.slab(q.a, q.b, 0, L.opening(w / 2, w * 0.56, y + h * 0.1, y + h * 0.7, 'pointed', 6), [], { back: false });
    trimOf(L, F);
    const p = f(w / 2, y + h, 0.12);
    L.box(p[0], p[1], 0.16, 0.16, y + h - 0.1, y + h + 0.6);
  };
  for (let k = 0; k < 4; k++) {
    luc((k * Math.PI) / 2, 43.2, 1.9, 5.8);
    luc((k * Math.PI) / 2 + Math.PI / 4, 53.4, 1.15, 3.6);
    luc((k * Math.PI) / 2, 63.6, 0.85, 2.7);
  }
  cross(L, y1);
}
function cross(L, y1) {
  L.mat('metal', [236, 184, 78], { flood: 1, tint: 'gold' });
  L.lathe(0, 0, [[y1 - 0.3, 0.2], [y1, 0.42], [y1 + 0.35, 0.42], [y1 + 0.6, 0.14]], 8);
  L.box(0, 0, 0.26, 0.3, y1 + 0.5, 86.2);
  L.box(0, 0, 0.26, 2.3, 84.2, 84.5, 0, true);
  for (const [v, y] of [[0, 86.2], [-1.15, 84.35], [1.15, 84.35]]) L.box(0, v, 0.36, 0.52, y - 0.26, y + 0.26, 0, true);
}

// ---------- churchyard, in the landmark's own coordinates ----------
const PATHS = [
  [[-31.6, 71.7], [-27.9, 70.2], [-26.3, 68.1]],
  [[-7.7, 69], [-8.7, 79.1]],
  [[2.5, 42.1], [0.3, 56.1], [-4, 68.7]],
  [[-15.9, 26.6], [-16.4, 38.1], [-17.4, 52.7], [-20.9, 69.5]],
  [[-29.4, 26.5], [-8.3, 26.6], [-4.1, 24.2], [-3, 20.2]],
  [[25.9, 17.1], [25.7, 21.2], [19.2, 21.4], [15.1, 23.1], [13.7, 27.4], [7.5, 37.5], [2.5, 42.1], [-1.1, 42.7], [-4.7, 42], [-16.4, 38.1]],
  [[0, -37.8], [4.9, -26.8], [8.4, -23.7], [13.5, -22], [18.2, -22.4], [28.1, -24], [29.8, -27.9], [26.5, -31.6], [0, -37.8], [-5.6, -39.4], [-16.4, -35.9], [-20.1, -26.9], [4.9, -26.8]],
  [[23.4, -11.7], [30.5, -11.5], [30, -16.3], [28.1, -24]],
  [[16.6, 72.4], [18.3, 79.8]],
  [[7.5, 37.5], [12.5, 42.7], [16.7, 50.4], [17, 55.3], [13.7, 72.5]],
  [[-29.4, 26.5], [-31.2, 46.1], [-31.7, 61.5], [-27.5, 67.6], [-20.3, 69.7], [-4, 68.7], [13.7, 72.5], [20.9, 70.6], [31.3, 62.2], [34, 55.1], [33, 44.5], [30.7, 36], [26.7, 32.1], [13.7, 27.4]],
];
const TREES = [
  [-12.4, 74.9], [-28.3, 62], [-11.3, 62], [-21.9, 61.3], [-24.1, 49.9], [-8.9, 44.3], [-25.8, 73.7], [13.1, -26.8], [-4.2, -35.7], [-13, -34.1], [-20.4, -39.8],
  [5.3, -21.5], [10.4, -19], [-1.2, 37.5], [-28.1, 23.8], [-23.4, 29.5], [-6.8, 37.5], [-6.2, 29.7], [9.2, 21.4], [4.1, 26.6], [35.5, -28.1], [38.8, -18.3], [35, -34.6],
  [34.8, -25.4], [-19.3, -44.8], [-26.4, 68.5], [-22.2, 59.1], [4.1, 75.6], [7, 62.6], [16.9, 68.3], [24.4, 57], [30.5, 51.7], [18.4, 43], [37.4, 46.6], [27.2, 37.9],
  [35.5, 28.8], [26.9, 25.4], [14.8, 41], [24.4, 41.5],
];
const YARDS = [
  [[-35, 77.5], [-30.4, 22.5], [1.8, 22.3], [16, 22.3], [23.5, 21.8], [40.9, 22.2], [41.8, 79.2], [-9, 78]],
  [[-27, -26], [1.6, -26], [1.6, -13.2], [15, -13.2], [15, -18.6], [31, -18.6], [41, -15.4], [41, -36], [-25.4, -47.6]],
];
const HEADS = [
  [[0.5, 0.72], [0.36, 0.91], [0, 1], [-0.36, 0.91], [-0.5, 0.72]],
  [[0.5, 0.76], [0.33, 0.78], [0.22, 0.95], [0, 1], [-0.22, 0.95], [-0.33, 0.78], [-0.5, 0.76]],
  [[0.5, 0.98], [-0.5, 1]],
  [[0.5, 0.8], [0, 1], [-0.5, 0.8]],
];
const GRAVE = [[120, 86, 68], [104, 74, 60], [88, 88, 90], [112, 110, 104], [164, 160, 148], [98, 86, 72]];
function headstone(L, u, v, rot, w, h, t, lean, kind) {
  const c = Math.cos(rot),
    s = Math.sin(rot),
    y0 = L.ground(u, v) - 0.12,
    P = [[-0.5, 0], [0.5, 0], ...HEADS[kind]],
    n = P.length,
    at = (i, d) => {
      const x = P[i][0] * w,
        y = P[i][1] * h,
        k = d + y * lean;
      return [u + c * x - s * k, v + s * x + c * k, y0 + y];
    };
  for (let i = 1; i + 1 < n; i++) {
    L.tri(at(0, 0), at(i, 0), at(i + 1, 0));
    L.tri(at(0, t), at(i + 1, t), at(i, t));
  }
  for (let i = 1; i < n; i++) {
    const j = (i + 1) % n;
    L.quad(at(i, 0), at(i, t), at(j, t), at(j, 0));
  }
}
const segD = (p, a, b) => {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y)));
  return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t);
};
function yard(L) {
  const r = rand(3),
    keep = [[36.6, 68.5, 4.2], [33.8, 15.4, 3], [14, -39.2, 3], [24.3, -36.6, 2.2], [37.4, -21.6, 2.4], [-3, 74, 2.4], [22, 28, 2]],
    free = (p, m) =>
      YARDS.some((y) => inPoly(y, p[0], p[1])) &&
      !keep.some((k) => Math.hypot(k[0] - p[0], k[1] - p[1]) < k[2] + m * 0.5) &&
      !TREES.some((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) < 0.75 + m) &&
      !PATHS.some((l) => l.some((a, i) => i && segD(p, l[i - 1], a) < 1.45 + m));
  // rows of thin old stones, facing east or west, leaning a little; some rows thinned out by time
  for (let u = -33; u < 41; u += 2.65) {
    let v = -47;
    const jit = r() * 0.5;
    while (v < 79) {
      v += 1.3 + r() * 0.85;
      const p = [u + jit + (r() - 0.5) * 0.35, v];
      if (Math.sin(p[0] * 0.21 + 1) * Math.sin(p[1] * 0.17) > 0.62 || r() < 0.2 || !free(p, 0)) continue;
      const k = r(),
        kind = k < 0.4 ? 0 : k < 0.72 ? 1 : k < 0.88 ? 2 : 3,
        c = GRAVE[(r() * GRAVE.length) | 0],
        m = 0.85 + r() * 0.3;
      L.mat('stone', c.map((x) => x * m));
      headstone(L, p[0], p[1], Math.PI / 2 + (r() - 0.5) * 0.2, 0.42 + r() * 0.36, 0.55 + r() * r() * 1.05, 0.09 + r() * 0.05, (r() - 0.5) * 0.22, kind);
    }
  }
  // table tombs, ledgers and small obelisks
  for (let i = 0, n = 0; i < 400 && n < 34; i++) {
    const p = [-30 + r() * 70, r() < 0.6 ? 23 + r() * 54 : -45 + r() * 28];
    if (!free(p, 1)) continue;
    const y = L.ground(...p) - 0.15,
      k = n++ % 4;
    keep.push([p[0], p[1], 2.4]);
    L.mat('stone', GRAVE[(r() * GRAVE.length) | 0]);
    if (k < 2) {
      L.box(p[0], p[1], 2, 0.95, y, y + 0.28);
      for (const a of [-1, 1]) for (const b of [-1, 1]) L.box(p[0] + a * 0.75, p[1] + b * 0.32, 0.18, 0.18, y + 0.28, y + 0.85);
      L.box(p[0], p[1], 2.05, 1, y + 0.85, y + 0.98, 0, true);
    } else if (k === 2) {
      L.box(p[0], p[1], 2, 1, y, y + 0.9);
      L.box(p[0], p[1], 2.2, 1.2, y + 0.9, y + 1.04, 0, true);
    } else {
      L.box(p[0], p[1], 1.1, 1.1, y, y + 0.7);
      L.lathe(p[0], p[1], [[y + 0.7, 0.45], [y + 2.6 + r(), 0.3], [y + 3.9, 0]], 4, { smooth: false, arc: [0.785, 7.0682] });
    }
  }
  tombs(L);
  fences(L);
}
function tombs(L) {
  // Alexander Hamilton: white marble, a blunt obelisk with an urn at each corner, near the Rector Street fence
  let [u, v] = [14, -39.2],
    y = L.ground(u, v) - 0.2;
  L.mat('stone', [206, 202, 190], { flood: 0.15 });
  L.box(u, v, 3, 2.2, y, y + 0.5);
  L.box(u, v, 2.5, 1.7, y + 0.5, y + 1.75);
  L.box(u, v, 2.75, 1.95, y + 1.75, y + 1.95, 0, true);
  L.loft(L.rect(u, v, 1.5, 1.1), y + 1.95, L.rect(u, v, 0.7, 0.55), y + 4.1, { roof: 'same' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) L.lathe(u + a * 1.1, v + b * 0.72, [[y + 1.95, 0.12], [y + 2.05, 0.08], [y + 2.4, 0.22], [y + 2.6, 0.12], [y + 2.8, 0]], 8);
  // Robert Fulton: a tall slab with a bronze medallion
  [u, v] = [24.3, -36.6];
  y = L.ground(u, v) - 0.2;
  L.mat('stone', [186, 178, 162], { flood: 0.1 });
  L.box(u, v, 2.4, 1.3, y, y + 0.5);
  L.box(u, v, 1.7, 0.7, y + 0.5, y + 2.9);
  L.gable(u, v, 2, 0.95, y + 2.9, y + 3.35, 0);
  L.mat('metal', [116, 84, 52]);
  L.slab([u + 0.5, v + 0.37], [u - 0.5, v + 0.37], 0.05, L.ring(0.5, y + 2, 0.42, 12));
  // Captain James Lawrence: a chest tomb by Broadway inside chains on cannon
  [u, v] = [37.4, -21.6];
  y = L.ground(u, v) - 0.2;
  L.mat('stone', LIGHT_BROWN);
  L.box(u, v, 2.6, 1.4, y, y + 0.45);
  L.box(u, v, 2.1, 0.95, y + 0.45, y + 1.5);
  L.gable(u, v, 2.4, 1.2, y + 1.5, y + 1.95, 0, 0.3);
  L.mat('metal', [34, 34, 36]);
  for (let i = 0; i < 8; i++) {
    const t = i * 0.785 + 0.39,
      p = [u + Math.cos(t) * 2.2, v + Math.sin(t) * 1.7],
      q = [u + Math.cos(t + 0.785) * 2.2, v + Math.sin(t + 0.785) * 1.7];
    L.cyl(...p, 0.11, y, y + 1.05, 6, 0.08);
    L.beam([...p, y + 0.95], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, y + 0.7], 0.025).beam([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, y + 0.7], [...q, y + 0.95], 0.025);
  }
  // Albert Gallatin, north side: a stone chest under a low pitched lid
  [u, v] = [22, 28];
  y = L.ground(u, v) - 0.2;
  L.mat('stone', [168, 162, 148]);
  L.box(u, v, 2.4, 1.4, y, y + 0.4);
  L.box(u, v, 2, 1, y + 0.4, y + 1.7);
  L.gable(u, v, 2.4, 1.4, y + 1.7, y + 2.3);
  // the Astor Cross beside the tower
  [u, v] = [33.8, 15.4];
  y = L.ground(u, v) - 0.3;
  L.mat('stone', [186, 176, 156], { flood: 0.3 });
  const oct = { smooth: false, arc: [0.3927, 6.6759] };
  L.lathe(u, v, [[y, 1.9], [y + 0.5, 1.9], [y + 0.5, 1.5], [y + 0.9, 1.5], [y + 0.9, 1.1], [y + 1.2, 1.1], [y + 1.2, 0.72], [y + 4.4, 0.6], [y + 4.6, 0.86], [y + 5, 0.86], [y + 5.6, 0.42], [y + 9, 0.26]], 8, oct);
  for (let k = 0; k < 4; k++) {
    const f = face4(k, 0.8);
    L.tri(...[f(0.35, y + 4.8), f(1.25, y + 4.8), f(0.8, y + 6.4)].map((p) => [p[0] + u, p[1] + v, p[2]]));
  }
  L.box(u, v, 0.4, 0.44, y + 8.6, y + 11.8);
  L.box(u, v, 0.38, 2.5, y + 10.1, y + 10.55, 0, true);
  for (const [a, b] of [[-1.25, 10.32], [1.25, 10.32], [0, 11.75]]) L.ball(u, v + a, y + b, 0.34, 6);
  // Soldiers' Monument by the north gate, facing Pine Street: an open Gothic canopy of brownstone
  [u, v] = [36.6, 68.5];
  y = L.ground(u, v);
  stoneOf(L, 0.15);
  L.box(u, v, 6.6, 6.6, y - 0.4, y + 0.4);
  L.box(u, v, 5.8, 5.8, y + 0.4, y + 0.8);
  for (let k = 0; k < 4; k++) {
    const f0 = face4(k, 2.2),
      f = plane([f0.a[0] + u, f0.a[1] + v], [f0.b[0] + u, f0.b[1] + v]);
    stoneOf(L, 0.15);
    L.slab(f.a, f.b, 0.55, [[0, y + 0.8], [4.4, y + 0.8], [4.4, y + 6.4], [2.2, y + 9], [0, y + 6.4]], [L.opening(2.2, 2.7, y + 0.81, y + 6.6, 'pointed')]);
    coping(L, f, [[0, y + 6.4], [2.2, y + 9.15], [4.4, y + 6.4]], 0.2, 0.14, 5);
    stoneOf(L, 0.15);
    pinnacle(L, u + [2.2, -2.2, -2.2, 2.2][k], v + [2.2, 2.2, -2.2, -2.2][k], 0.95, y + 0.8, y + 8, y + 11, 3);
  }
  L.lathe(u, v, [[y + 7, 1.9], [y + 8.6, 1.3], [y + 9.4, 1.3], [y + 15.4, 0.08]], 8, oct);
  L.flat(L.rect(u, v, 4.2, 4.2), y + 7, 'same', true);
  L.box(u, v, 1.5, 1.5, y + 0.8, y + 2.4);
  L.box(u, v, 0.9, 0.9, y + 2.4, y + 4.4);
}
// iron railings on a low stone wall. spears: pointed tops
function railing(L, a, b, level, spears) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round(l / 5.2)),
    at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const p = at(i / n),
      q = at((i + 1) / n),
      m = at((i + 0.5) / n),
      g = [L.ground(...p), L.ground(...q)],
      y = Math.ceil((level ?? Math.max(...g, 0) + 0.35) * 10) / 10,
      w = l / n,
      k = spears ? 1.9 : 1;
    L.mat('stone', level === undefined ? [138, 126, 112] : BROWN);
    L.box(m[0], m[1], w, 0.46, Math.min(...g) - 0.5, y, rot);
    for (let t = 0; t < 2; t++) {
      if (t && !spears) break;
      const yb = y + t * 0.9;
      L.mat('bars', [26, 27, 30], { base: yb + 0.02 });
      L.quad([...p, yb + 0.03], [...q, yb + 0.03], [...q, yb + 1.02], [...p, yb + 1.02]);
      L.quad([...q, yb + 0.03], [...p, yb + 0.03], [...p, yb + 1.02], [...q, yb + 1.02]);
    }
    L.mat('metal', [26, 27, 30]);
    for (const c of [p, m]) {
      L.box(c[0], c[1], 0.09, 0.09, y, y + k + 0.35, rot);
      if (spears) L.lathe(c[0], c[1], [[y + k + 0.35, 0.04], [y + k + 0.45, 0.1], [y + k + 0.62, 0]], 4, { smooth: false });
    }
    if (spears) {
      const s = Math.floor(w / 0.278),
        du = (q[0] - p[0]) / w,
        dv = (q[1] - p[1]) / w;
      for (let j = 0; j < s; j++) {
        const x = 0.014 + (j + 0.5) * 0.2778,
          A = [p[0] + du * (x - 0.05), p[1] + dv * (x - 0.05), y + 1.88],
          C = [p[0] + du * (x + 0.05), p[1] + dv * (x + 0.05), y + 1.88],
          D = [p[0] + du * x, p[1] + dv * x, y + 2.14];
        L.tri(A, C, D).tri(C, A, D);
      }
    }
  }
}
function fences(L) {
  const X = 42.4,
    gates = [[-11.2, 1.7], [2.05, 4], [17.3, 1.7]];
  let v = -37.1;
  for (const [g, w] of [...gates, [80.8, 0]]) {
    railing(L, [X, v], [X, g - w], undefined, true);
    v = g + w;
    if (!w) break;
    for (const s of [-1, 1]) {
      // gate piers with lanterns; the gates stand open
      const c = g + s * w,
        y = L.ground(X, c);
      stoneOf(L, 0.1);
      L.box(X, c, 0.95, 0.95, y - 0.5, y + 2.9);
      trimOf(L);
      L.box(X, c, 1.2, 1.2, y + 2.7, y + 2.95, 0, true);
      L.gable(X, c, 1.1, 1.1, y + 2.95, y + 3.5, 0, 1);
      if (w > 2) {
        L.mat('metal', [28, 28, 30]);
        L.box(X, c, 0.08, 0.08, y + 3.4, y + 3.9);
        L.box(X, c, 0.5, 0.5, y + 4.55, y + 4.68, 0, true);
        L.mat('glow', [255, 196, 118]);
        L.box(X, c, 0.34, 0.34, y + 3.9, y + 4.55, 0, true);
        L.light(X, c, 9, [0.85, 0.6, 0.34]).bead(X, c, y + 4.3);
      }
      const h = w * 0.92,
        yb = Math.ceil(Math.max(0, y) * 10) / 10 + 0.1;
      for (let t = 0; t < 2; t++) {
        L.mat('bars', [26, 27, 30], { base: yb + t * 0.9 });
        const a = [X - 0.5, c - s * 0.1],
          b = [X - 0.5 - h, c - s * 0.25],
          y0 = yb + t * 0.9 + 0.01;
        L.quad([...a, y0], [...b, y0], [...b, y0 + 0.99], [...a, y0 + 0.99]);
        L.quad([...b, y0], [...a, y0], [...a, y0 + 0.99], [...b, y0 + 0.99]);
      }
    }
  }
  railing(L, [X, -37.1], [-26, -49.1], undefined, true);
  // retaining walls above Trinity Place, where the ground falls away
  railing(L, [-26, -49.1], [-28, -23.8], 1, false);
  railing(L, [-31.4, 20.2], [-36.2, 78.4], 0.7, false);
}

// ---------- the two towers ----------
const grow = (q, d) => [q[0] - d, q[1] + d, q[2] - d, q[3] + d];
const quadOf = ([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]];
// rectangle with rounded corners
function rounded([a, b, c, d], r, n) {
  if (!r) return quadOf([a, b, c, d]);
  const P = [];
  for (const [u, v, t] of [[b - r, c + r, -1], [b - r, d - r, 0], [a + r, d - r, 1], [a + r, c + r, 2]])
    for (let i = 0; i <= n; i++) {
      const g = (t + i / n) * Math.PI * 0.5;
      P.push([u + r * Math.cos(g), v + r * Math.sin(g)]);
    }
  return P;
}
// one setback: walls, a paler coping and a dark roof
function tier(L, q, y0, y1, o) {
  const n = o.lo ? 1 : 3,
    p = Array.isArray(q[0]) ? q : rounded(q, o.r || 0, n);
  L.facade('deco', o.rgb || LIME, { seed: o.seed || 5, flood: o.flood || 0 });
  L.prism(p, y0, y1, { base: 0, top: o.top || y1, roof: [104, 100, 92] });
  if (o.lo || Array.isArray(q[0]) || o.plain) return;
  L.mat('trim', o.cap || LIME2, { flood: o.flood || 0 });
  L.prism(rounded(grow(q, 0.22), (o.r || 0) + (o.r ? 0.2 : 0), n), y1 - 1.1, y1 + 0.7, { roof: false });
}
// piers standing proud of a face, for the upright Art Deco lines
function piers(L, q, y0, y1, step, w, d, trim) {
  for (let k = 0; k < 4; k++) {
    const P = quadOf(q),
      f = plane(P[k], P[(k + 1) % 4]),
      n = Math.max(1, Math.round((f.l - trim * 2) / step));
    for (let i = 0; i <= n; i++) {
      const s = trim + ((f.l - trim * 2) * i) / n;
      blk(L, f, s - w / 2, s + w / 2, y0, y1, -d, 0.1);
    }
  }
}
// street floors: a stone wall with big windows a little in front of the tower
function street(L, a, b, y0, y1, n, w, h, top, kind = 'flat', rgb = LIME) {
  const f = plane(a, b),
    c = f.l / n;
  L.mat('stone', rgb, { flood: 0.12 });
  L.wall(a, b, y0, y1, 0.6, Array.from({ length: n }, (_, i) => ({ c: (i + 0.5) * c, w, y0: h, y1: top, kind, glass: [86, 64, 36] })));
  L.flat([a, b, [b[0] - (b[1] - a[1]) / f.l, b[1] + (b[0] - a[0]) / f.l], [a[0] - (b[1] - a[1]) / f.l, a[1] + (b[0] - a[0]) / f.l]], y1, 'same');
  L.mat('metal', [58, 46, 34]);
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * c;
    blk(L, f, s - 0.05, s + 0.05, h, top - (kind === 'round' ? w * 0.2 : 0), 0.2, 0.34);
    for (const t of [0.4, 0.72]) blk(L, f, s - w / 2, s + w / 2, h + (top - h) * t, h + (top - h) * t + 0.18, 0.2, 0.34, true);
  }
  L.mat('trim', LIME2, { flood: 0.12 });
  blk(L, f, -0.2, f.l + 0.2, y1 - 0.9, y1, -0.35, 0.3, true);
}

function wall40(L, lo) {
  // u along Wall Street, v towards Pine Street. The Wall Street front is on the south
  const O = { lo, seed: 88 },
    T = (q, y0, y1, o = {}) => tier(L, q, y0, y1, { ...O, ...o });
  // Wall Street front: two wings and an entrance between them, then the step back to the shaft
  T([-6.4, 8.1, -29.3, -20], -2, 30);
  T([-22.15, -6.25, -28.6, -20], -2, 58);
  T([7.95, 23.15, -29.9, -20], -2, 58);
  if (!lo) {
    T([-22.1, -6.35, -26.7, -20], 57, 64);
    T([8.05, 23.1, -27.9, -20], 57, 64);
  }
  T([-19.8, -8.4, -25.7, -20], 57, 70);
  T([9.8, 21.4, -25.9, -20], 57, 70);
  T([-22.05, 23.05, -23.5, -8.6], -2, 90);
  T([-19.45, 20.3, -17.8, -8.8], 89, 123);
  T([-19.4, 20.2, -16.2, -10.4], 122, 130);
  T([10, 17.85, -14, 14.3], -2, 130);
  T([-22, -10, -12, 8.25], -2, 40, { plain: true });
  // Pine Street wing, long and stepped
  T([-46.4, -12.05, 20, 30.1], -2, 40);
  T([-12.2, 4.7, 20, 29.6], -2, 30, { plain: true });
  T([4.5, 17.6, 20, 29.3], -2, 40);
  T([-46.45, 17.75, 18, 25.1], 29, 60);
  T([-46.4, 17.7, 16, 22.5], 59, 75);
  T([-46.35, 17.65, 9, 19.4], -2, 90);
  T([-46.3, -14, 8.15, 16.8], -2, 100);
  T([-14.5, -8, 10, 19.25], 89, 108, { plain: true });
  T([-8.5, 8.2, 10, 19.5], 89, 112);
  // the shaft and its crown
  T([-14.4, 14.1, -14.1, 14.5], -2, 212, { rgb: LIME2, seed: 23 });
  T([-13.1, 13.2, -13.1, 13.3], 211, 225, { rgb: LIME2, seed: 23, flood: 0.45, plain: lo });
  T([-12.45, 12.3, -12.35, 12.5], 224, 230, { rgb: LIME2, seed: 23, flood: 0.6 });
  const apex = 262,
    foot = 230.4,
    R = (y) => 11.7 - ((y - foot) * 9.3) / (apex - foot),
    sq = (r) => quadOf([-r, r, -r + 0.1, r + 0.1]);
  L.mat('copper', VERDIGRIS, { flood: 0.25, tint: 'cool' });
  L.loft(sq(12.5), foot - 0.3, sq(12.3), foot + 0.5, { roof: 'same' });
  L.loft(sq(R(foot)), foot, sq(R(apex)), apex, { roof: 'same' });
  if (lo) {
    L.prism(sq(1.7), apex, 267.5, { roof: 'same' });
    L.mat('steel', [170, 190, 180]);
    L.lathe(0, 0.1, [[267.5, 1.5], [271, 0.4], [283, 0.05]], 4, { smooth: false });
    return;
  }
  // upright piers and arched heads give the shaft its lines
  L.mat('stone', LIME2);
  piers(L, [-14.4, 14.1, -14.1, 14.5], 131, 213.4, 4.72, 1.05, 0.32, 0.55);
  L.mat('stone', LIME2, { flood: 0.4 });
  piers(L, [-13.1, 13.2, -13.1, 13.3], 212, 226.4, 4.3, 0.9, 0.35, 0.5);
  for (const [u, v] of [[-13.3, -13], [13, -13], [13, 13.4], [-13.3, 13.4]]) {
    L.mat('stone', LIME2, { flood: 0.4 });
    L.box(u, v, 2.3, 2.3, 212, 220.5);
    L.mat('copper', VERDIGRIS);
    L.gable(u, v, 2.5, 2.5, 220.5, 226.5, 0, 1);
  }
  // hips, seams and three rows of dormers on every face of the pyramid
  for (let k = 0; k < 4; k++) {
    const f = (r) => {
        const p = face4(k, r);
        return plane([p.a[0], p.a[1] + 0.1], [p.b[0], p.b[1] + 0.1]);
      },
      a = f(R(foot)),
      b = f(R(apex));
    L.mat('copper', [92, 142, 122]);
    L.beam([a.a[0], a.a[1], foot], [b.a[0], b.a[1], apex], 0.22);
    for (let i = 1; i < 12; i++) L.beam(a((a.l * i) / 12, foot), b((b.l * i) / 12, apex), 0.06);
    for (const y of [238.6, 246.2, 253.4]) {
      const g = f(R(y) + 0.05);
      blk(L, g, 0, g.l, y, y + 0.35, -0.12, 0.3, true);
    }
    for (const [s, y, w, h] of [[0, 230.6, 4, 9.2], [-6.6, 230.6, 2.1, 4.6], [6.6, 230.6, 2.1, 4.6], [-3.4, 239.6, 1.7, 3.8], [0, 241, 1.7, 3.8], [3.4, 239.6, 1.7, 3.8], [-1.9, 247.2, 1.4, 3.2], [1.9, 247.2, 1.4, 3.2], [0, 254.2, 1.3, 2.8]]) {
      const r = R(y) + 0.3,
        g = f(r),
        c = r + s;
      L.mat('copper', [120, 174, 152]);
      L.slab(g(c - w / 2, 0).slice(0, 2), g(c + w / 2, 0).slice(0, 2), 0.5 + h * 0.3, [[0, y], [w, y], [w, y + h * 0.66], [w / 2, y + h], [0, y + h * 0.66]]);
      const q = back(g, -0.03);
      L.mat('glow', [112, 82, 44]);
      L.slab(q.a, q.b, 0, L.opening(c, w * 0.56, y + h * 0.12, y + h * 0.66, 'round', 6), [], { back: false });
    }
  }
  // lantern and spire
  L.mat('copper', VERDIGRIS);
  L.box(0, 0.1, 5.4, 5.4, 261.4, 262.4, 0, true);
  for (let k = 0; k < 8; k++) L.box(Math.cos(k * 0.785 + 0.39) * 1.75, 0.1 + Math.sin(k * 0.785 + 0.39) * 1.75, 0.42, 0.42, 262.4, 267.2, k * 0.785 + 0.39);
  L.mat('glow', [214, 176, 108]);
  L.cyl(0, 0.1, 1.25, 262.4, 267.2, 8);
  L.mat('copper', VERDIGRIS);
  L.lathe(0, 0.1, [[267.2, 2.2], [267.7, 2.2], [268.4, 1.7], [269.6, 1.2], [270.6, 0.6], [271.4, 0.35]], 8);
  L.mat('metal', [196, 204, 200], { flood: 0.8, tint: 'cool' });
  L.lathe(0, 0.1, [[271.3, 0.35], [277, 0.22], [283, 0.04]], 8);
  L.ball(0, 0.1, 273.4, 0.6, 8);
  L.bead(0, 0.1, 283);
  // street level
  street(L, [-22.4, -29], [23.4, -31], -2.2, 12.5, 9, 3.2, 0.4, 9.8, 'round');
  street(L, [18, 29.7], [-46.6, 30.9], -1.5, 8.4, 13, 3.2, 1, 6.2);
  L.mat('stone', LIME2, { flood: 0.15 });
  const f = plane([-22.4, -29], [23.4, -31]);
  for (let i = 0; i <= 9; i++) blk(L, f, Math.max(0, (i * f.l) / 9 - 0.6), Math.min(f.l, (i * f.l) / 9 + 0.6), -2.2, 11.6, -0.35, 0.1);
  for (const s of [f.l * 0.39, f.l * 0.61]) {
    const p = f(s, 0, -1.4);
    L.light(p[0], p[1], 10, [0.9, 0.7, 0.42]);
  }
}

function pine70(L, lo) {
  // u along Pine Street, v towards Cedar Street
  const lift = (y) => {
      const t = Math.min(1, y / 235);
      return [198 + 30 * t, 186 + 35 * t, 160 + 45 * t]; // the stone grows paler with height
    },
    T = (q, y0, y1, r, o = {}) => tier(L, q, y0, y1, { lo, r, seed: 88, rgb: lift(y1), ...o });
  T([[-43.2, -19], [34.4, -17.7], [34.5, 17.8], [-43.9, 21.2]], -2, 45, 0);
  T([-43.1, 31.45, -16.4, 16.9], 44, 50, 1.6);
  T([5, 31.35, -15.9, 16.3], 49, 60, 2.1);
  T([5, 29.2, -13.45, 13.75], 59, 65, 2.1);
  T([-43, 8, -14.35, 14.7], 49, 70, 1.6);
  T([-6.75, 6.75, -18.3, 19.2], 44, 50, 1);
  T([-6.75, 6.75, -16.25, 16.4], 49, 70, 1);
  T([-42.9, -5, -12, 12.7], 69, 75, 1.6);
  T([-6.7, 6.75, -14.4, 14.6], 69, 80, 1);
  T([5, 26.6, -11.5, 11.6], 64, 80, 2.1);
  T([-42.8, -10, -9.6, 10.4], 74, 90, 1.6);
  T([5, 24.4, -9.15, 9.15], 79, 90, 2.1);
  T([-42.7, -10, -7.3, 8.1], 89, 100, 1.6);
  T([5, 21.9, -4.3, 4.45], 89, 105, 1.6);
  T([-42.6, -10, -4.95, 5.35], 99, 112, 1.6);
  // the slim shaft: stacked slabs with rounded shoulders, highest in the middle
  const W = { seed: 23, top: 242 };
  T([-19.1, 19.25, -9, 9.1], 74, 210, 1.7, W);
  T([-20, 20.1, -3.85, 3.95], 89, 220, 0.9, W);
  T([-12.75, 12.8, -11.45, 11.6], 74, 224, 1.8, W);
  T([-16.5, 16.65, -6.55, 6.65], 209, 234, 1.7, { ...W, flood: 0.25 });
  T([-6.75, 6.85, -12.6, 12.7], 79, 234, 0.8, W);
  T([-13.3, 13.35, -4.75, 4.8], 233, 238, 1.2, { ...W, flood: 0.35 });
  T([-17.25, 17.35, -2.25, 2.35], 219, 238, 0.7, { ...W, flood: 0.25 });
  T([-3.6, 3.65, -12.7, 12.8], 233, 238, 0.7, { ...W, flood: 0.35 });
  T([-11.05, 11.15, -9.9, 10], 223, 242, 1.8, { ...W, flood: 0.45 });
  // glass lantern in three stages, then the needle
  const O = (a, b, r, n = lo ? 1 : 2) => rounded([-a, a, -b, b], r, n),
    white = () => L.mat('stone', [232, 227, 214], { flood: 0.7 }),
    lit = () => L.mat('glow', [138, 118, 86]);
  const stage = (a, b, r, y0, y1, step) => {
    lit();
    L.prism(O(a, b, r), y0, y1, { roof: false });
    white();
    L.prism(O(a + 0.35, b + 0.35, r + 0.2), y0 - 0.2, y0 + 0.9, { roof: 'same' });
    L.prism(O(a + 0.35, b + 0.35, r + 0.2), y1 - 0.5, y1 + 0.5, { roof: 'same', bottom: !lo });
    if (!lo) piers(L, [-a, a, -b, b], y0, y1, step, 0.34, 0.22, r);
  };
  stage(7.4, 5.85, 1.6, 242, 250, 1.45);
  stage(5.9, 4.35, 1.2, 250.5, 256, 1.45);
  stage(4.2, 2.9, 0.8, 256.5, 260.5, 1.1);
  white();
  L.prism(O(2.7, 1.7, 0.6), 261, 263, { roof: 'same' });
  L.prism(O(1.5, 1, 0.4), 263, 266, { roof: 'same' });
  L.mat('metal', [214, 218, 220], { flood: 1, tint: 'cool' });
  L.lathe(0, 0, [[266, 0.95], [270, 0.85], [270, 0.62], [278, 0.5], [278, 0.3], [290, 0.05]], lo ? 4 : 8, { smooth: false });
  if (lo) return;
  L.mat('glow', [190, 176, 140]);
  for (let k = 0; k < 4; k++) L.beam([Math.cos(k * 1.5708) * 0.96, Math.sin(k * 1.5708) * 0.96, 266.2], [Math.cos(k * 1.5708) * 0.32, Math.sin(k * 1.5708) * 0.32, 282], 0.06);
  L.bead(0, 0, 290);
  // upright ribs of paler stone on the shaft, and stepped fins at the shoulders
  L.mat('stone', LIME2, { flood: 0.1 });
    for (const [u, v, y0, y1, a, b] of [
      [2.35, 12.72, 80, 239.5, 0.7, 0.5],
      [6.2, 12.6, 80, 235.5, 0.7, 0.45],
      [10.4, 11.5, 90, 225.5, 0.7, 0.4],
      [20.05, 1.3, 105, 221.5, 0.5, 0.7],
      [19.2, 6.9, 90, 211.5, 0.4, 0.7],
    ])
      for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L.box(p * u, q * v + 0.05, a, b, y0, y1);
  L.mat('stone', [232, 227, 214], { flood: 0.55 });
  for (const p of [-1, 1])
    for (const q of [-1, 1]) {
      L.box(p * 9.4, q * 8.3, 1.1, 1.1, 241, 246.5);
      L.box(p * 9.4, q * 8.3, 0.7, 0.7, 246.5, 248.5);
      L.box(p * 15, q * 5.2, 1.1, 1.1, 233, 237.5);
      L.box(p * 11.4, q * 10, 1, 1, 223, 228);
    }
  // street level, with the doorway that carries a stone model of the tower itself
  const warm = [186, 160, 140];
  street(L, [-43.4, -19.6], [-7.2, -18.95], -1.8, 9, 7, 3.3, 1.2, 6.4, 'flat', warm);
  street(L, [7.2, -18.75], [34.9, -18.2], -1.8, 9, 5, 3.3, 1.2, 6.4, 'flat', warm);
  street(L, [35, -18.2], [35, 18.3], -1.8, 9, 7, 3.3, 1.2, 6.4, 'flat', warm);
  street(L, [35, 18.4], [7.2, 19.6], -1.8, 9, 5, 3.3, 1.2, 6.4, 'flat', warm);
  street(L, [-7.2, 20.2], [-44, 21.8], -1.8, 9, 7, 3.3, 1.2, 6.4, 'flat', warm);
  for (const [a, b] of [[[-7.2, -19.5], [7.2, -19.25]], [[7.2, 20.1], [-7.2, 20.7]]]) {
    const f = plane(a, b),
      m = f.l / 2;
    L.mat('stone', LIME2, { flood: 0.25 });
    L.slab(a, b, 1.4, [[0, -1.8], [f.l, -1.8], [f.l, 11], [f.l - 2, 13], [m + 2.2, 15.4], [m - 2.2, 15.4], [2, 13], [0, 11]], [L.opening(m - 3.3, 4, 0, 9, 'flat'), L.opening(m + 3.3, 4, 0, 9, 'flat')]);
    L.mat('glow', [118, 86, 46]);
    pane(L, f, m - 5.3, m - 1.3, 0, 9, 1);
    pane(L, f, m + 1.3, m + 5.3, 0, 9, 1);
    L.mat('metal', [150, 144, 132], { flood: 0.3 });
    for (const c of [m - 3.3, m + 3.3]) {
      for (const d of [-1.2, 0, 1.2]) blk(L, f, c + d - 0.07, c + d + 0.07, 0, 9, 0.7, 0.95);
      for (const y of [2.8, 5.8]) blk(L, f, c - 2, c + 2, y, y + 0.3, 0.7, 0.95, true);
    }
    L.mat('stone', [236, 231, 218], { flood: 0.5 });
    [[0.95, 2.6, 3.6], [0.75, 3.6, 4.3], [0.55, 4.3, 6.6], [0.4, 6.6, 7.1], [0.25, 7.1, 7.6], [0.07, 7.6, 8.6]].forEach(([w, y0, y1]) => blk(L, f, m - w, m + w, y0, y1, -w * 0.9, 0.1, true));
    const p = f(m, 0, -2);
    L.light(p[0], p[1], 11, [0.95, 0.75, 0.45]);
  }
}

// ---------- the church seen from kilometres away ----------
function churchFar(L) {
  L.mat('stone', BROWN, { flood: 0.15 });
  L.box(3.8, 0, 39.6, 25.2, -2, 12.6);
  L.box(3.8, 0, 39.6, 13.8, 12, 19.6);
  L.box(-11.2, 15.2, 25.1, 5.8, -3, 10);
  L.box(-12.4, -20.3, 26, 10.5, -3, 13);
  L.mat('metal', COPPER);
  L.gable(4, 0, 40, 13.6, 19.6, 25.5);
  L.gable(-12.4, -20.3, 26, 10.5, 13, 17);
  L.mat('stone', BROWN, { flood: 0.3 });
  L.box(29.65, 0, 13.4, 13.4, -2, 19.6);
  L.box(29.65, 0, 11.4, 11.4, 19.6, 42.6);
  for (const a of [-4.3, 4.3]) for (const b of [-4.3, 4.3]) L.lathe(29.65 + a, b, [[42, 1.3], [47.6, 1.2], [55, 0]], 4, { smooth: false });
  L.mat('stone', LIGHT_BROWN, { flood: 0.42 });
  L.lathe(29.65, 0, [[42, 4.1], [81.4, 0.2]], 8, { smooth: false });
  L.mat('metal', [236, 184, 78], { flood: 1, tint: 'gold' });
  L.box(29.65, 0, 0.35, 0.35, 81.3, 86.2);
  L.box(29.65, 0, 0.35, 2.3, 84.1, 84.5);
}
