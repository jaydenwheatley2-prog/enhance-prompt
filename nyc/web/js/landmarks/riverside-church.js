// Riverside Church (1930) and Grant's Tomb (1897), Morningside Heights.
// Local axes: u runs up Riverside Drive (north by east), v towards the Hudson. The origin is the middle of the church tower.
// The tower stands mid-block, the nave runs north from it, the chapel and the 1959 south wing lie to the south.
landmark({
  name: "Riverside Church and Grant's Tomb",
  at: [3108.9, 11314.4],
  yaw: 1.0596,
  ground: 37.2,
  top: 120,
  range: 1500,
  clear: [
    [[3135.6, 11307.4], [3124.6, 11313.6], [3153.2, 11364.4], [3147.6, 11367.6], [3146.8, 11366.2], [3128, 11376.8], [3090.2, 11309.4], [3091.6, 11308.6], [3085.8, 11298.2], [3109, 11285.2], [3107.2, 11282], [3114.4, 11278], [3125, 11296.8], [3143.8, 11286.2], [3146.6, 11291], [3131.2, 11299.6]],
    [[3107.2, 11282], [3109, 11285.2], [3083.6, 11299.4], [3080.2, 11293.4], [3080.8, 11293], [3066.2, 11266.8], [3065.6, 11267.2], [3061.8, 11260.4], [3099.6, 11239], [3119.2, 11275.2]],
    [[3100.2, 11481.4], [3125.2, 11471.8], [3134.8, 11496.8], [3109.8, 11506.4]],
  ],
  build(L) {
    tower(L);
    westFront(L);
    nave(L);
    southSide(L);
    tomb(L);
    benches(L);
    grounds(L);
  },
  far(L) {
    farChurch(L);
    farTomb(L);
  },
});

const LIME = [204, 195, 175],
  LIGHT = [216, 208, 190],
  GRANITE = [196, 196, 191],
  LEAD = [112, 120, 120],
  DARK = [34, 38, 48],
  LIT = [112, 95, 70],
  PANES = [[40, 48, 74], [72, 42, 42], [46, 44, 64], [70, 60, 42], [38, 54, 60]];
const lime = (L, f = 0.16, c = LIME) => L.mat('stone', c, { flood: f, tint: 'warm' });
const gran = (L, f = 0.35, c = GRANITE) => L.mat('stone', c, { flood: f, tint: 'warm' });

// ---- small tools
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
// a frame centred on (cu, cv), turned by rot. p(a, b) is a point; f(k)(s, d) is a point on side k, s to the right as seen from outside, d out from the centre
const frame = (cu, cv, rot = 0) => {
  const c = Math.cos(rot),
    s = Math.sin(rot),
    p = (a, b) => [cu + a * c - b * s, cv + a * s + b * c];
  return { p, rot, f: (k) => (t, d) => (k === 0 ? p(d, t) : k === 1 ? p(-t, d) : k === 2 ? p(-d, -t) : p(t, -d)) };
};
const len2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// move a wall line inwards (away from the viewer)
const inset = (a, b, d) => {
  const l = len2(a, b),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l;
  return [
    [a[0] - y * d, a[1] + x * d],
    [b[0] - y * d, b[1] + x * d],
  ];
};
const disc = (c, y, r, n = 10, ph = 0) =>
  Array.from({ length: n }, (_, i) => [c + Math.cos(ph + (i / n) * 6.28319) * r, y + Math.sin(ph + (i / n) * 6.28319) * r]);

// a wall with openings and what fills them: glass, floors of windows, louvres or tracery
function openWall(L, a, b, y0, y1, dep, ops, mat, outline) {
  const l = len2(a, b),
    holes = ops.map((o) => o.poly || L.opening(o.c, o.w, Math.max(o.y0, y0 + 0.01), o.y1, o.kind || 'pointed', o.n || 6));
  mat();
  L.slab(a, b, dep, outline || [[0, y0], [l, y0], [l, y1], [0, y1]], holes, { back: false });
  ops.forEach((o, i) => fillOpening(L, a, b, dep, o, holes[i], mat));
}
function fillOpening(L, a, b, dep, o, hole, mat) {
  if (o.empty) return;
  const [ga, gb] = inset(a, b, dep - 0.03);
  L.mat('glow', o.glass || DARK);
  L.slab(ga, gb, 0, hole, [], { back: false });
  const h = o.w / 2;
  if (o.fh) {
    // storeys: a stone spandrel, then a pair of windows, some of them lit
    const R = rnd(Math.round(((a[0] + 900) * 31 + (a[1] + 900) * 17 + o.c * 101 + o.y0 * 7) * 13)),
      n = Math.floor((o.y1 - o.w * 0.8 - o.y0) / o.fh),
      [sa, sb] = inset(a, b, dep * 0.45),
      [pa, pb] = inset(a, b, dep - 0.08);
    for (let j = 0; j < n; j++) {
      const y = o.y0 + j * o.fh;
      for (const s of [-1, 1])
        if (R() < 0.34) {
          L.mat('glow', R() < 0.8 ? LIT : [82, 86, 88]);
          const x0 = o.c + (s < 0 ? -h : 0.1),
            x1 = o.c + (s < 0 ? -0.1 : h);
          L.slab(pa, pb, 0, [[x0, y + 1.2], [x1, y + 1.2], [x1, y + o.fh], [x0, y + o.fh]], [], { back: false });
        }
      mat();
      L.slab(sa, sb, 0.4, [[o.c - h, y], [o.c + h, y], [o.c + h, y + 1.2], [o.c - h, y + 1.2]], [], { back: false });
    }
    L.slab(sa, sb, 0.4, [[o.c - 0.17, o.y0], [o.c + 0.17, o.y0], [o.c + 0.17, o.y1 - o.w * 0.35], [o.c - 0.17, o.y1 - o.w * 0.35]], [], { back: false });
  }
  if (o.louvre) {
    L.mat('concrete', [92, 88, 80]);
    const [p, q] = inset(a, b, dep * 0.45),
      [r, s] = inset(a, b, dep * 0.9),
      l = len2(a, b),
      at = (e, f, x) => [e[0] + ((f[0] - e[0]) * x) / l, e[1] + ((f[1] - e[1]) * x) / l];
    for (let y = o.y0 + 0.3; y < o.y1 - o.w * 0.95; y += 1.05)
      L.quad([...at(p, q, o.c - h), y], [...at(p, q, o.c + h), y], [...at(r, s, o.c + h), y + 0.6], [...at(r, s, o.c - h), y + 0.6]);
  }
  if (o.trac && !o.louvre && o.w > 2) {
    // stained glass: a stack of leaded panels in each lancet, quiet by day and jewel-like at night
    const [pa, pb] = inset(a, b, dep - 0.07),
      top = o.y1 - o.w * 0.95,
      n = Math.max(2, Math.round((top - o.y0) / 1.5)),
      lw = o.w / 2 - 0.55;
    for (const s of [-1, 1])
      for (let j = 0; j < n; j++) {
        const c = o.c + s * (o.w / 4 - 0.02),
          y = o.y0 + 0.45 + ((top - o.y0) * j) / n,
          h = (top - o.y0) / n - 0.22,
          x = lw / 2;
        L.mat('glow', PANES[(j * 2 + (s > 0 ? 1 : 0) + Math.round(o.c)) % PANES.length]);
        L.slab(pa, pb, 0, j % 2 ? [[c - x, y], [c + x, y], [c + x, y + h], [c - x, y + h]] : [[c, y], [c + x, y + h / 2], [c, y + h], [c - x, y + h / 2]], [], { back: false });
      }
  }
  if (o.trac) {
    const [ta, tb] = inset(a, b, dep * 0.4);
    mat();
    L.slab(ta, tb, 0.18, hole, traceryHoles(L, o), { back: false });
  }
}
// two (or three) lancets under a round light, the pattern of the clerestory at Chartres
function traceryHoles(L, o) {
  const { c, w, y0, y1 } = o,
    s = y1 - w * 0.87,
    m = Math.min(0.32, w * 0.075),
    n = o.trac,
    lw = (w - m * (n + 1)) / n,
    H = [];
  for (let i = 0; i < n; i++)
    H.push(L.opening(c - w / 2 + m + lw / 2 + i * (lw + m), lw, y0 + 0.25, s + (n === 2 ? 0.02 : i === 1 ? -0.02 : -0.1) * w, 'pointed', 4));
  H.push(disc(c, s + w * 0.32, w * 0.245, 10));
  return H;
}
// a buttress on side f: centre s, width w, starting at depth di. steps: [[depth out, top], ...] each narrowing with a sloping top
function buttress(L, f, s, w, di, y0, steps) {
  const P = [[0, y0], [steps[0][0] - di, y0]];
  steps.forEach(([d, y], i) => {
    P.push([d - di, y]);
    const nd = i + 1 < steps.length ? steps[i + 1][0] : di;
    P.push([nd - di, y + (d - nd) * 1.5]);
  });
  L.slab(f(s - w / 2, di), f(s - w / 2, di + 1), w, P);
}
const spike = (L, u, v, w, y0, y1, rot = 0) => L.loft(L.rect(u, v, w, w, rot), y0, L.rect(u, v, 0.05, 0.05, rot), y1);
// square pinnacle: shaft, collar, tall pyramid and a knob
function pinnacle(L, u, v, w, y0, y1, rot = 0) {
  const m = y0 + (y1 - y0) * 0.42;
  L.box(u, v, w, w, y0, m, rot);
  L.box(u, v, w * 1.28, w * 1.28, m, m + w * 0.28, rot);
  spike(L, u, v, w * 0.95, m + w * 0.28, y1, rot);
  spike(L, u, v, w * 0.42, y1 - (y1 - m) * 0.2, y1 + w * 0.15, rot + 0.785);
}
// a robed figure
function figure(L, u, v, y, h, n = 6) {
  L.lathe(u, v, [[y, h * 0.15], [y + h * 0.5, h * 0.11], [y + h * 0.78, h * 0.14], [y + h * 0.85, h * 0.05], [y + h * 0.88, h * 0.075], [y + h * 0.96, h * 0.07], [y + h, 0]], n);
}
// a string course round a square of half width h
const band = (L, h, y0, y1, out = 0.3) => L.prism(L.rect(0, 0, (h + out) * 2, (h + out) * 2), y0, y1, { roof: 'same', bottom: true });
const square = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]];
const T0 = frame(0, 0);

// ---- the church tower: 27 m square at the foot, 120 m to the top of its spire
function tower(L) {
  const F = [0, 1, 2, 3].map(T0.f),
    low = () => lime(L, 0.12),
    mid = () => lime(L, 0.24),
    up = () => lime(L, 0.62, LIGHT);
  low();
  L.foot(square(13.4), 0.02);
  // base, up to the ridge of the nave
  F.forEach((f, k) => {
    const h = 12.3,
      a = f(-h, h),
      b = f(h, h),
      e = k === 3 ? 27 : 23;
    low();
    if (k === 1) return;
    const ops = k === 0 ? [] : [-7.3, 0, 7.3].map((s) => ({ c: h + s, w: s ? 2.8 : 4.4, y0: e, y1: 40.5, trac: 2, glass: s ? DARK : [66, 58, 70] }));
    openWall(L, a, b, 0, 44, 1, ops, low);
    for (const s of [-4.1, 4.1]) buttress(L, f, s, 1.5, h, k ? 18 : 40, [[13.5, 33], [13, 41]]);
  });
  low();
  F.forEach((f) => {
    for (const s of [-1, 1]) buttress(L, f, s * 11.05, 2.5, 12.3, 0, [[13.9, 15], [13.5, 30], [13.1, 42.5]]);
  });
  band(L, 12.3, 43.4, 44.4, 0.35);
  L.loft(square(12.3), 44.4, square(11.2), 46.4);
  for (const [x, z] of square(1)) {
    L.box(x * 12, z * 12, 2, 2, 41, 47);
    pinnacle(L, x * 12.1, z * 12.1, 1.35, 47, 54);
  }
  // shaft: the office floors, in three tall strips a side
  F.forEach((f) => {
    const h = 11.2;
    openWall(
      L,
      f(-h, h),
      f(h, h),
      46.4,
      80,
      0.9,
      [-5.6, 0, 5.6].map((s) => ({ c: h + s, w: s ? 2.9 : 3.5, y0: 48, y1: 78.6, fh: 3.95 })),
      mid,
    );
    for (const s of [-1, 1]) {
      buttress(L, f, s * 9.9, 2.6, h, 46, [[12.6, 58], [12.2, 69], [11.8, 79]]);
      buttress(L, f, s * 2.95, 0.9, h, 46, [[11.9, 66], [11.6, 80]]);
      buttress(L, f, s * 7.75, 0.8, h, 46, [[11.7, 66], [11.5, 80]]);
    }
  });
  band(L, 11.2, 79.6, 80.5, 0.3);
  L.loft(square(11.2), 80.5, square(10.1), 82.4);
  up();
  for (const [x, z] of square(1)) for (const q of [0, 1]) pinnacle(L, x * (q ? 11.4 : 9.4), z * (q ? 9.4 : 11.4), 1, 79, 88);
  // belfry: tall louvred lancets under gables
  F.forEach((f) => {
    const h = 10;
    openWall(
      L,
      f(-h, h),
      f(h, h),
      82.4,
      104,
      1.3,
      [-4.7, 0, 4.7].map((s) => ({ c: h + s, w: s ? 2.9 : 3.7, y0: 84.2, y1: s ? 99.6 : 101, trac: 2, louvre: 1, glass: [74, 61, 45] })),
      up,
    );
    up();
    for (const s of [-4.7, 0, 4.7]) {
      const w = s ? 3.7 : 4.7,
        t = s ? 105.6 : 107.8,
        b = t - w * 1.65,
        a = f(s - w / 2, h + 0.45);
      L.slab(a, f(s + w / 2, h + 0.45), 0.5, [[0, b], [0.45, b], [w / 2, t - 0.9], [w - 0.45, b], [w, b], [w / 2, t]]);
      const m = f(s, h + 0.2);
      pinnacle(L, ...m, 0.42, t - 0.5, t + 2.2);
      for (const e of [-1, 1])
        for (const q of [0.3, 0.62]) {
          const c = f(s + (e * w * (1 - q)) / 2, h + 0.2);
          L.box(...c, 0.36, 0.36, b + (t - b) * q, b + (t - b) * q + 0.45);
        }
    }
    for (const s of [-2.45, 2.45, -7, 7]) {
      buttress(L, f, s, 0.75, h, 82, [[11.1, 92], [10.8, 101]]);
      pinnacle(L, ...f(s, h + 0.45), 0.7, 101, 109);
    }
    // pierced parapet
    const p = 8.2,
      H = [];
    for (let i = 0; i < 9; i++) H.push(L.opening(0.95 + i * 1.8, 1.15, 104.7, 106.3, 'pointed', 4));
    L.slab(f(-p, h + 0.05), f(p, h + 0.05), 0.4, [[0, 104], [p * 2, 104], [p * 2, 106.8], [0, 106.8]], H);
  });
  L.flat(square(10), 104, 'same');
  // corner turrets
  for (const [x, z] of square(9.3)) {
    up();
    L.prism(L.ring(x, z, 2.15, 8, 0.3927), 80, 108.4, { roof: 'same' });
    for (const y of [93, 101.6, 108]) L.prism(L.ring(x, z, 2.4, 8, 0.3927), y, y + 0.55, { roof: 'same', bottom: true });
    L.lathe(x, z, [[108.55, 1.95], [114.2, 0.12]], 8, { smooth: false });
    L.box(x, z, 0.5, 0.5, 113.8, 114.3);
    for (let i = 0; i < 8; i++) {
      const g = (i * Math.PI) / 4,
        c = Math.cos(g),
        s = Math.sin(g),
        o = [x + c * 2.03, z + s * 2.03],
        a = [o[0] + s * 0.38, o[1] - c * 0.38],
        b = [o[0] - s * 0.38, o[1] + c * 0.38];
      if (Math.abs(x + c * 2) < 9.3 && Math.abs(z + s * 2) < 9.3) continue;
      L.mat('glow', [62, 50, 36]);
      for (const [q, w] of [[84.5, 92], [94.6, 100.8], [103, 107.4]]) L.slab(a, b, 0, L.opening(0.38, 0.76, q, w, 'pointed', 4), [], { back: false });
      up();
      pinnacle(L, x + Math.cos(g + 0.3927) * 2.2, z + Math.sin(g + 0.3927) * 2.2, 0.34, 107.6, 111.2, g + 0.3927);
    }
  }
  // lantern and spire
  const R = L.ring(0, 0, 6, 8, 0.3927);
  for (let i = 0; i < 8; i++) {
    const a = R[i],
      b = R[(i + 1) % 8],
      l = len2(a, b);
    openWall(L, a, b, 104, 110.4, 0.6, [{ c: l / 2, w: 2.7, y0: 104.8, y1: 109.7, trac: 2, glass: [120, 92, 54] }], up);
    pinnacle(L, a[0] * 1.05, a[1] * 1.05, 0.7, 104, 113.4, (i * Math.PI) / 4 + 0.3927);
    const [p, q] = inset(a, b, -0.25);
    L.slab(p, q, 0.4, [[0.4, 109.6], [l - 0.4, 109.6], [l / 2, 112.8]]);
  }
  L.mat('metal', LEAD, { flood: 0.55, tint: 'warm' });
  L.lathe(0, 0, [[110.4, 6.1], [112.4, 4.5], [118, 0.35]], 8, { smooth: false, arc: [0.3927, 6.6759] });
  for (let i = 0; i < 8; i++) {
    const g = (i * Math.PI) / 4 + 0.3927,
      at = (y, r) => [Math.cos(g) * r, Math.sin(g) * r, y];
    L.beam(at(112.4, 4.5), at(118, 0.35), 0.13);
    for (const t of [0.2, 0.42, 0.64]) L.box(Math.cos(g) * (4.65 - 4.15 * t), Math.sin(g) * (4.65 - 4.15 * t), 0.4, 0.4, 112.4 + 5.6 * t, 112.9 + 5.6 * t, g);
  }
  L.rod([0, 0, 117.6], [0, 0, 120], 0.13, 6, 0.06);
  L.ball(0, 0, 118.2, 0.42, 8);
  L.box(0, 0, 1.1, 0.14, 119, 119.18, 0, true);
  L.bead(0, 0, 120.1);
}

// ---- the west front: two great piers joined by a pointed arch, with the portal, five lancets and a ten-lobed rose inside it
function westFront(L) {
  const f = T0.f(1),
    h = 12.3,
    st = () => lime(L, 0.3);
  openWall(
    L,
    f(-h, h),
    f(h, h),
    0,
    44,
    1.9,
    [
      { c: h, w: 11, y0: 0, y1: 39, n: 12, empty: 1 },
      ...[-1, 1].flatMap((s) => [
        { c: h + s * 8.45, w: 1.5, y0: 5, y1: 13, glass: [70, 56, 44] },
        { c: h + s * 8.45, w: 1.7, y0: 18, y1: 27, trac: 2 },
        { c: h + s * 8.45, w: 1.7, y0: 31, y1: 40, trac: 2 },
      ]),
    ],
    st,
  );
  st();
  for (const s of [-1, 1]) {
    buttress(L, f, s * 6.5, 1.9, h, 0, [[14.9, 16], [14.3, 30], [13.7, 41]]);
    pinnacle(L, ...f(s * 6.5, 13.2), 1.2, 40, 49);
    // figures standing in the angle of the piers
    for (const y of [17.6, 31.4]) {
      figure(L, ...f(s * 6.5, y < 20 ? 14.75 : 14.2), y, 2.6);
      L.box(...f(s * 6.5, y < 20 ? 14.75 : 14.2), 0.9, 0.9, y - 0.4, y, 0, true);
    }
  }
  // arch mouldings round the great arch
  const o = L.opening(5.5, 11, 14.5, 39, 'pointed', 12),
    i1 = L.opening(5.5, 10, 14.5, 38, 'pointed', 12),
    ring = (o, i) => [...o.slice(1), o[0], i[0], ...i.slice(1).reverse()];
  L.slab(f(-5.5, h - 0.9), f(5.5, h - 0.9), 1, ring(o, i1), [], { back: false });
  // back of the recess
  const rose = 28.9,
    a = f(-5.5, h - 1.85),
    b = f(5.5, h - 1.85);
  openWall(
    L,
    a,
    b,
    14,
    40,
    0.8,
    [
      ...[1.5, 3.5, 5.5, 7.5, 9.5].map((c, i) => ({ c, w: 1.35, y0: 16.2, y1: 22.6 + (i % 2 ? 0.7 : i === 2 ? 1.1 : 0), glass: [46, 46, 64] })),
      { c: 5.5, w: 8, y0: 25, y1: 33, poly: disc(5.5, rose, 4.05, 24), glass: [62, 46, 62] },
    ],
    st,
  );
  const [ra, rb] = inset(a, b, 0.25),
    H = [disc(5.5, rose, 0.95, 10)];
  for (let i = 0; i < 10; i++) {
    const g = (i / 10) * 6.28319 + 0.314;
    H.push(disc(5.5 + Math.cos(g) * 3.05, rose + Math.sin(g) * 3.05, 0.78, 7, g));
    const c = Math.cos(g),
      s = Math.sin(g),
      q = (r, w) => [5.5 + c * r - s * w, rose + s * r + c * w];
    H.push([q(1.2, -0.17), q(2.05, -0.42), q(2.05, 0.42), q(1.2, 0.17)]);
  }
  st();
  L.slab(ra, rb, 0.2, disc(5.5, rose, 4.05, 24), H, { back: false });
  // portal: a deep porch of stepped arches
  const face = [[0, 0], [11, 0], [11, 14.6], [0, 14.6]];
  for (let i = 0; i < 5; i++) {
    const w = 8.8 - i * 0.95,
      y1 = 12.9 - i * 0.92,
      d = 14.5 - i * 0.62,
      hole = L.opening(5.5, w, 0.35, y1, 'pointed', 12);
    lime(L, 0.4, i % 2 ? LIGHT : LIME);
    if (i === 0) L.slab(f(-5.5, d), f(5.5, d), 0.62, face, [hole], { back: false });
    else L.slab(f(-5.5, d), f(5.5, d), 0.62, ring(L.opening(5.5, w + 1, 0.35, y1 + 0.98, 'pointed', 12), hole), [], { back: false });
    if (i === 4) break;
    // jamb figures and the small figures that climb the arches
    lime(L, 0.4, LIGHT);
    for (const s of [-1, 1]) {
      const at = f(s * (w / 2 - 0.24), d - 0.9);
      L.cyl(...at, 0.2, 0.35, 1.7, 6);
      figure(L, ...at, 1.7, 2.7);
      L.box(...at, 0.5, 0.5, 4.5, 4.8, 0, true);
      const sp = y1 - w * 0.87;
      for (const t of [0.12, 0.3, 0.48, 0.66, 0.84]) {
        const g = (t * Math.PI) / 3,
          x = -w / 2 + w * Math.cos(g) - 0.2,
          y = sp + w * Math.sin(g) - 0.25;
        L.box(...f(s * x, d - 0.8), 0.34, 0.34, y - 0.28, y + 0.3, 0, true);
      }
    }
  }
  lime(L, 0.4);
  L.box(...f(0, 14.55), 11.4, 0.7, 14.3, 14.9, 0, true);
  L.slab(f(-5.5, 14.5), f(5.5, 14.5), 0.35, [[0, 14.9], [11, 14.9], [11, 15.9], [0, 15.9]], Array.from({ length: 9 }, (_, i) => disc(0.7 + i * 1.2, 15.4, 0.33, 6)));
  L.flat([f(-5.5, 14.5), f(5.5, 14.5), f(5.5, 10), f(-5.5, 10)], 14.6, 'same');
  // doors, lintel with a row of figures, and Christ among the four beasts
  const [da, db] = [f(-2.6, 11.6), f(2.6, 11.6)];
  lime(L, 0.5, LIGHT);
  L.slab(da, db, 0.3, [[0, 4.9], [5.2, 4.9], [5.2, 9.4], [0, 9.4]], [], { back: false });
  L.box(...f(0, 11.65), 5.2, 0.5, 4.6, 5.9, 0, true);
  for (let i = 0; i < 11; i++) figure(L, ...f(-2 + i * 0.4, 11.98), 4.85, 1, 5);
  L.slab(f(-0.85, 11.85), f(0.85, 11.85), 0.25, disc(0.85, 7.35, 1, 14).map(([x, y]) => [0.85 + (x - 0.85) * 0.75, 7.35 + (y - 7.35) * 1.35]), []);
  figure(L, ...f(0, 11.95), 6.2, 2.1, 7);
  for (const [s, y] of [[-1.35, 6.4], [1.35, 6.4], [-1.1, 7.6], [1.1, 7.6]]) L.ball(...f(s, 11.75), y, 0.38, 6);
  L.box(...f(0, 11.75), 0.45, 0.6, 0.35, 4.6);
  L.mat('wood', [92, 58, 36]);
  for (const s of [-1, 1]) L.box(...f(s * 1.35, 11.5), 2.2, 0.2, 0.35, 4.6);
  L.mat('steel', [52, 48, 44]);
  for (const s of [-1, 1]) for (const y of [1.2, 2.5, 3.8]) L.box(...f(s * 1.35, 11.64), 2, 0.05, y, y + 0.12, 0, true);
  // steps down to Riverside Drive
  const g = Math.min(L.ground(...f(0, 17.5)), L.ground(...f(-7, 17)), L.ground(...f(7, 17)));
  lime(L, 0.1, LIGHT);
  L.box(...f(0, 13), 13, 6, g - 0.5, 0.36);
  const n = Math.max(2, Math.round((0.36 - g) / 0.16));
  for (let i = 1; i < n; i++) L.box(...f(0, 13), 13 + i * 0.7, 6 + i * 0.7, g - 0.5, 0.36 - ((0.36 - g) * i) / n);
  L.mat('steel', [40, 40, 42]);
  L.mat('glow', [255, 196, 120]);
  for (const s of [-1, 1]) L.ball(...f(s * 5.1, 14.95), 4.4, 0.22, 6);
  L.light(...f(0, 17), 13, [1, 0.78, 0.5]);
}

// ---- nave: low aisles, tall clerestory windows in pairs of lancets under a rose, a five-sided apse to the north
const U0 = 13.5,
  U1 = 64,
  BAY = 7.9;
const apse = (r, c = 53) => [-90, -54, -18, 18, 54, 90].map((g) => [c + Math.cos((g * Math.PI) / 180) * r, Math.sin((g * Math.PI) / 180) * r]);
function nave(L) {
  const st = () => lime(L, 0.14),
    foot = [[U0, -14.2], [U1, -14.2], [U1, 13.8], [U0, 13.8]],
    GL = [[46, 44, 62], [58, 44, 48], [42, 48, 64], [56, 48, 42]];
  st();
  L.foot(foot, 0.02);
  // aisles: v = 13.8 to the river side, -14.2 to Claremont Avenue
  const aisle = (a, b, cs, w = 3.4) =>
    openWall(L, a, b, 0, 10.4, 0.7, cs.map((c, i) => ({ c, w, y0: 3.2, y1: 9.2, trac: 2, glass: GL[i % 4] })), st);
  const cs = [0, 1, 2, 3, 4].map((i) => BAY * (i + 0.5));
  aisle([U1, 13.8], [U0, 13.8], [5.5, ...cs.map((c) => 11 + c)]);
  aisle([U0, -14.2], [U1, -14.2], [...cs, 45]);
  aisle([U1, -14.2], [U1, 13.8], [4.4, 10.8, 17.2, 23.6]);
  st();
  for (const [a, b] of [[[U1, 13.8], [U0, 13.8]], [[U0, -14.2], [U1, -14.2]], [[U1, -14.2], [U1, 13.8]]]) {
    const [p, q] = inset(a, b, -0.22),
      l = len2(a, b),
      H = [];
    L.slab(p, q, 0.7, [[0, 10.2], [l, 10.2], [l, 10.8], [0, 10.8]]);
    for (let x = 0.8; x < l - 0.5; x += 1.6) H.push(L.opening(x, 0.9, 11, 11.75, 'pointed', 2));
    L.slab(a, b, 0.3, [[0, 10.8], [l, 10.8], [l, 12.1], [0, 12.1]], H);
    L.slab(p, q, 0.6, [[0, 0], [l, 0], [l, 1.1], [0, 1.1]]);
  }
  L.mat('metal', LEAD);
  L.flat(foot, 10.6, 'same');
  // clerestory
  const r = 11.6,
    W = 53;
  const cl = (a, b, cs, w) => openWall(L, a, b, 10.6, 31.4, 0.9, cs.map((c, i) => ({ c, w, y0: 12.6, y1: 29.8, n: 8, trac: 2, glass: GL[(i * 3 + 1) % 4] })), st);
  cl([W, r], [12, r], cs.map((c) => c), 5.3);
  cl([12, -r], [W, -r], cs.map((c) => c + 1.5), 5.3);
  const A = apse(r);
  for (let i = 0; i < 5; i++) {
    const l = len2(A[i], A[i + 1]);
    cl(A[i], A[i + 1], [l / 2], 4.2);
  }
  // buttresses between the bays, with pinnacles
  st();
  for (let i = 0; i <= 5; i++) {
    const u = U0 + i * BAY;
    for (const s of [-1, 1]) {
      const f = T0.f(s > 0 ? 1 : 3),
        e = s > 0 ? 14.6 : 15;
      buttress(L, f, -s * u, 1.35, r, 0, [[e, 12.6], [e - 0.7, 21], [e - 1.5, 28.5]]);
      pinnacle(L, u, s * (r + 0.75), 1.15, 29, 37.5);
    }
  }
  A.slice(1, 5).forEach(([u, v]) => {
    const g = Math.atan2(v, u - W),
      F = frame(W, 0, g).f(0);
    buttress(L, F, 0, 1.3, r - 0.4, 10.6, [[r + 2, 21], [r + 1.2, 28.5]]);
    pinnacle(L, ...F(0, r + 0.6), 1.1, 29, 37.5, g);
  });
  for (const v of [-10, -3.4, 3.4, 10]) buttress(L, T0.f(0), v - 0.2, 1.1, U1 - 0.1, 0, [[U1 + 0.9, 8], [U1 + 0.5, 10.2]]);
  // cornice and open parapet
  const eave = [[12, -r], ...A, [12, r]],
    out = [[12, -r - 0.3], ...apse(r + 0.3), [12, r + 0.3]];
  L.prism(out, 31.2, 31.9, { roof: 'same', bottom: true });
  for (let i = 0; i + 1 < eave.length; i++) {
    const a = eave[i],
      b = eave[i + 1],
      l = len2(a, b);
    if (l < 0.1) continue;
    const H = [];
    for (let x = 0.75; x < l - 0.5; x += 1.5) H.push(disc(x, 32.6, 0.42, 6));
    L.slab(a, b, 0.3, [[0, 31.9], [l, 31.9], [l, 33.3], [0, 33.3]], H);
  }
  // steep lead roof, hipped round the apse
  L.mat('metal', LEAD, { flood: 0.06, tint: 'warm' });
  const q = 11.1,
    Q = apse(q),
    top = [W, 0, 42.4];
  L.quad([12, -q, 32], [W, -q, 32], top, [12, 0, 42.4]);
  L.quad([W, q, 32], [12, q, 32], [12, 0, 42.4], top);
  for (let i = 0; i < 5; i++) L.tri([...Q[i], 32], [...Q[i + 1], 32], top);
  L.beam([12, 0, 42.4], top, 0.2);
  for (let u = 15; u < W; u += 3.2) for (const s of [-1, 1]) L.beam([u, s * q, 32.05], [u, 0, 42.45], 0.07);
  // Gabriel and his trumpet on the end of the ridge, looking north
  L.mat('copper', [104, 152, 132]);
  L.cyl(W, 0, 0.6, 42, 43.2, 8);
  L.lathe(W, 0, [[43.2, 0.75], [45, 0.5], [46.4, 0.62], [46.8, 0.22], [47, 0.34], [47.45, 0.3], [47.6, 0]], 8);
  L.rod([W + 0.2, 0.1, 47.1], [W + 2, 0.1, 47.7], 0.06, 5, 0.22);
  L.rod([W, 0.5, 46.2], [W + 0.9, 0.15, 47.1], 0.13, 5);
  for (const s of [-1, 1]) {
    L.tri([W - 0.3, s * 0.2, 46.5], [W - 1.1, s * 0.9, 44.4], [W - 1.4, s * 0.8, 47.6]);
    L.tri([W - 0.3, s * 0.2, 46.5], [W - 1.4, s * 0.8, 47.6], [W - 1.1, s * 0.9, 44.4]);
  }
  // stair at the north-east corner
  st();
  L.prism([[63.5, -14.2], [65.3, -14.2], [65.3, -7.8], [63.5, -7.8]], Math.min(0, L.ground(65, -14)) - 0.4, 9.6, { roof: 'same' });
}

// ---- chapel, the block behind the tower, the cloister passage and the south wing
function southSide(L) {
  const st = () => lime(L, 0.16);
  st();
  // chapel, gable end to the Drive
  const C = [[-25.4, -14.4], [-13.4, -14.4], [-13.4, 12.2], [-25.4, 12.2]];
  L.foot(C, 0.02);
  L.prism(C, 0, 13.4, { roof: 'same' });
  const a = [-13.4, 12.75],
    b = [-25.4, 12.75],
    l = 12;
  openWall(
    L,
    a,
    b,
    0,
    21,
    0.8,
    [
      { c: 6, w: 3.6, y0: 0.35, y1: 6.2, kind: 'round', n: 10, empty: 1 },
      { c: 6, w: 2.4, y0: 8.4, y1: 16.6, trac: 2, glass: [46, 44, 62] },
      { c: 2.9, w: 1.6, y0: 8.4, y1: 13.4, glass: [56, 44, 48] },
      { c: 9.1, w: 1.6, y0: 8.4, y1: 13.4, glass: [56, 44, 48] },
    ],
    st,
    [[0, 0], [l, 0], [l, 14.2], [l / 2, 21.4], [0, 14.2]],
  );
  st();
  L.box(-19.4, 12.9, 0.5, 0.5, 21, 22.6);
  L.box(-19.4, 12.9, 1.5, 0.3, 21.8, 22.1, 0, true);
  for (const u of [-14, -24.8]) {
    L.box(u, 13, 1.2, 1.5, 0, 14.4);
    pinnacle(L, u, 13, 0.95, 14.4, 19.5);
  }
  for (const [p, q] of [[[-13.4, 12.95], [-19.4, 12.95]], [[-19.4, 12.95], [-25.4, 12.95]]]) {
    const y0 = p[0] > -14 ? 14.2 : 21.4,
      y1 = p[0] > -14 ? 21.4 : 14.2;
    L.beam([p[0], p[1] - 0.2, y0 + 0.1], [q[0], q[1] - 0.2, y1 + 0.1], 0.32);
  }
  L.slab([-17.7, 12.3], [-21.1, 12.3], 0.2, L.opening(1.7, 3.4, 3.9, 6.1, 'round', 10), [], { back: false });
  figure(L, -19.4, 12.35, 4.2, 1.5);
  L.box(-19.4, 12.35, 3.6, 0.4, 3.7, 4.1, 0, true);
  for (const u of [-17.35, -21.45]) L.column(u, 13, 0.2, 0.35, 4.3, 8);
  L.mat('wood', [92, 58, 36]);
  L.box(-19.4, 12.25, 3.3, 0.2, 0.35, 3.7);
  const gy = L.ground(-19.4, 15);
  lime(L, 0.1, LIGHT);
  for (let i = 0; i < 4; i++) L.box(-19.4, 13, 5 + i * 0.7, 1.6 + i * 0.7, gy - 0.6, 0.35 - ((0.35 - gy) * i) / 4);
  L.mat('metal', LEAD);
  L.gable(-19.4, -1, 26.5, 12, 13.6, 20.6, Math.PI / 2);
  // block on the east side of the tower
  const E = [[-29.1, -14.3], [-29.1, -22.6], [-7.5, -22.7], [-7.5, -26.7], [7, -26.7], [7, -14.1]],
    lowE = Math.min(...E.map((p) => L.ground(...p))) - 0.5;
  L.facade('deco', LIME, { seed: 30 });
  L.prism(E, 0, 24, { roof: [120, 118, 112] });
  st();
  L.prism(E, lowE, 0, { roof: false });
  cap(L, E, 24, 1.2);
  // the cloister passage out to Claremont Avenue
  const yp = L.ground(-4.75, -45) + 0.25,
    pas = [[-7.5, -44.4], [-2, -44.4], [-2, -26.5], [-7.5, -26.5]];
  st();
  L.foot(pas, yp + 0.02);
  for (const [p, q] of [[[-2, -44.4], [-2, -26.7]], [[-7.5, -26.7], [-7.5, -44.4]]])
    openWall(L, p, q, yp, yp + 5.6, 0.5, [0, 1, 2, 3, 4].map((i) => ({ c: 1.9 + i * 3.45, w: 1.9, y0: yp + 1.3, y1: yp + 4.7, trac: 2, glass: [92, 70, 44] })), st);
  openWall(L, [-7.5, -44.4], [-2, -44.4], yp, yp + 5.6, 0.6, [{ c: 2.75, w: 2.6, y0: yp + 0.1, y1: yp + 4.2, empty: 1 }], st, [[0, yp], [5.5, yp], [5.5, yp + 5.8], [2.75, yp + 9.4], [0, yp + 5.8]]);
  L.mat('wood', [92, 58, 36]);
  L.slab([-6.2, -43.9], [-3.3, -43.9], 0.1, L.opening(1.45, 2.7, yp, yp + 4.3, 'pointed', 6), [], { back: false });
  L.mat('metal', LEAD);
  L.gable(-4.75, -35.4, 17.5, 5.7, yp + 5.6, yp + 8.9, Math.PI / 2);
  L.light(-4.75, -47, 7, [1, 0.78, 0.5]);
  // south wing, seven storeys
  const S = [[-70.2, -28.8], [-29.2, -28.2], [-29.2, -14.4], [-25.4, -14.4], [-25.4, 13.9], [-62.4, 13.9], [-62.4, 14.6], [-70.2, 14.6]],
    lowS = Math.min(...S.map((p) => L.ground(...p))) - 0.5;
  L.facade('deco', LIME, { seed: 60 });
  L.prism(S, 0, 30, { roof: [126, 124, 118] });
  st();
  L.prism(S, lowS, 0, { roof: false });
  cap(L, S, 30, 1.5);
  const P = [[-60, -20], [-36, -20], [-36, 5], [-60, 5]];
  L.facade('deco', LIME, { seed: 61 });
  L.prism(P, 30, 36.6, { base: 0, roof: [120, 118, 112] });
  st();
  cap(L, P, 36.6, 0.9);
  L.mat('metal', LEAD);
  L.gable(-48, -7.5, 23, 21, 36.8, 40, 0, 0.8);
  // piers and an arcaded top storey on its three street sides
  for (const [a, b] of [[[-25.4, 14], [-62.3, 14]], [[-62.4, 14.7], [-70.2, 14.7]], [[-70.2, 14.6], [-70.2, -28.8]], [[-70.2, -28.8], [-29.2, -28.2]]]) {
    const l = len2(a, b),
      n = Math.max(2, Math.round(l / 4.7)),
      s = l / n,
      [p, q] = inset(a, b, -0.45),
      at = (x, d) => {
        const [e, f] = inset(a, b, -d);
        return [e[0] + ((f[0] - e[0]) * x) / l, e[1] + ((f[1] - e[1]) * x) / l];
      },
      rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
    st();
    const H = [];
    for (let i = 0; i < n; i++) for (const e of [-0.23, 0.23]) H.push(L.opening((i + 0.5 + e) * s, s * 0.32, 26.1, 29.4, 'pointed', 4));
    L.slab(p, q, 0.42, [[0, 25.6], [l, 25.6], [l, 30], [0, 30]], H, { back: false });
    for (let i = 0; i <= n; i++) {
      L.box(...at(Math.min(l - 0.5, Math.max(0.5, i * s)), 0.35), 1, 1.1, lowS, 29.4, rot);
      if (i === 0 || i === n || i % 2 === 0) pinnacle(L, ...at(Math.min(l - 0.5, Math.max(0.5, i * s)), 0.35), 0.75, 29.4, 34, rot);
    }
    L.slab(...inset(a, b, -0.3), 0.32, [[0, 4.2], [l, 4.2], [l, 4.8], [0, 4.8]]);
  }
}
// parapet and coping round a flat roof
function cap(L, P, y, h) {
  const c = area2(P) < 0 ? P.slice().reverse() : P;
  for (let i = 0; i < c.length; i++) {
    const [a, b] = inset(c[i], c[(i + 1) % c.length], -0.25),
      l = len2(a, b);
    L.slab(a, b, 0.55, [[0, y - 0.7], [l, y - 0.7], [l, y - 0.1], [0, y - 0.1]]);
    L.slab(c[i], c[(i + 1) % c.length], 0.35, [[0, y - 0.1], [l, y - 0.1], [l, y + h], [0, y + h]]);
  }
}

// ---- Grant's Tomb
const tombFrame = (L) => {
  const [u, v] = L.local([3117.5, 11489.1]);
  return frame(u, v, 0.1444);
};
const tombGround = (L, T) => {
  let g = -9;
  for (const a of [-29, -14, 0, 14]) for (const b of [-14, 0, 14]) g = Math.max(g, L.ground(...T.p(a, b)));
  return g + 0.05;
};
const smooth = (L, f = 0.45) => L.mat('concrete', [188, 188, 183], { flood: f, tint: 'warm' });
// fluted Doric column with a cushion and a square slab on top
function doric(L, [u, v], r, y0, y1, rot, n = 14) {
  const a = r * 0.55,
    e = 6.28319 / n;
  smooth(L);
  for (let i = 0; i < n; i++) {
    const g = i * e,
      p = (t, q, y) => [u + Math.cos(t) * q, v + Math.sin(t) * q, y];
    for (const [t0, r0, t1, r1] of [[g, 1, g + e / 2, 0.9], [g + e / 2, 0.9, g + e, 1]])
      L.quad(p(t0, r * r0, y0), p(t1, r * r1, y0), p(t1, r * r1 * 0.83, y1 - a * 2), p(t0, r * r0 * 0.83, y1 - a * 2));
  }
  L.lathe(u, v, [[y1 - a * 2, r * 0.86], [y1 - a, r * 1.22]], 12);
  L.box(u, v, r * 2.6, r * 2.6, y1 - a, y1, rot, true);
}
function tomb(L) {
  const T = tombFrame(L),
    { p, f, rot } = T,
    G = tombGround(L, T),
    FL = G + 2.4,
    box = (a, b, la, lb, y0, y1, bot) => L.box(...p(a, b), la, lb, G + y0, G + y1, rot, bot),
    sq = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map((q) => p(...q)),
    st = (fl = 0.3, c) => gran(L, fl, c);
  st(0.25);
  let lo = 9;
  for (const q of sq(14)) lo = Math.min(lo, L.ground(...q));
  L.prism(sq(13.75), lo - 0.4, G + 0.7, { roof: 'same' });
  L.prism(sq(13.4), G + 0.7, FL, { roof: 'same' });
  // walls with corner piers and six half-columns a side
  L.prism(sq(11.2), FL, G + 13, { roof: false });
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    box(a * 11.1, b * 11.1, 4.2, 4.2, 2.4, 13);
    box(a * 11.1, b * 11.1, 4.5, 4.5, 2.4, 3.3);
    box(a * 11.1, b * 11.1, 4.5, 4.5, 12.4, 13, true);
  }
  for (const k of [0, 1, 3]) {
    const g = f(k);
    st(0.35);
    for (let i = 0; i < 6; i++) doric(L, g(-7.5 + i * 3, 12.2), 0.76, FL, G + 13, rot, 12);
    // windows high between the columns
    for (const s of [-6, -3, 0, 3, 6]) {
      const a = g(s - 0.8, 11.26),
        b = g(s + 0.8, 11.26);
      st(0.35);
      L.slab(...inset(g(s - 1.05, 11.2), g(s + 1.05, 11.2), -0.22), 0.22, [[0, G + 8.6], [2.1, G + 8.6], [2.1, G + 11.8], [0, G + 11.8]], [[[0.25, G + 8.9], [1.85, G + 8.9], [1.85, G + 11.5], [0.25, G + 11.5]]], { back: false });
      L.mat('glow', [72, 60, 42]);
      L.slab(a, b, 0, [[0, G + 8.9], [1.6, G + 8.9], [1.6, G + 11.5], [0, G + 11.5]], [], { back: false });
    }
  }
  // entablature: architrave, frieze with triglyphs, cornice, then the attic
  st(0.35);
  const ent = (P, y, o) => L.prism(P(o), G + y[0], G + y[1], { roof: 'same', bottom: true });
  ent(sq, [13, 14.2], 13.1);
  ent(sq, [14.2, 15.5], 12.95);
  ent(sq, [15.5, 15.9], 13.7);
  ent(sq, [15.9, 16.3], 14);
  ent(sq, [16.3, 18.1], 12.7);
  ent(sq, [18.1, 18.5], 13);
  for (const k of [0, 1, 2, 3]) for (let s = -12; s <= 12.1; s += 1.5) if (k !== 2 || Math.abs(s) > 9.6) L.box(...f(k)(s, 13), 0.62, 0.62, G + 14.2, G + 15.45, rot);
  // portico: six columns in front, four behind
  const S = f(2),
    front = 18.4;
  L.prism([S(-10, 13), S(10, 13), S(10, front + 1.1), S(-10, front + 1.1)], G - 0.6, FL, { roof: 'same' });
  st(0.5);
  for (let i = 0; i < 6; i++) doric(L, S(-8 + i * 3.2, front), 0.84, FL, G + 13, rot, 18);
  for (const s of [-8, -4.8, 4.8, 8]) doric(L, S(s, front - 3.1), 0.84, FL, G + 13, rot, 18);
  const por = (o) => [S(-8.95 - o, 12), S(8.95 + o, 12), S(8.95 + o, front + 0.95 + o), S(-8.95 - o, front + 0.95 + o)];
  ent(por, [13, 14.2], 0);
  ent(por, [14.2, 15.5], -0.12);
  ent(por, [15.5, 15.9], 0.55);
  ent(por, [15.9, 16.32], 0.85);
  ent(por, [16.32, 17.6], -0.3);
  for (let i = 0; i <= 12; i++) L.box(...S(-8.6 + i * 1.433, front + 0.86), 0.6, 0.35, G + 14.2, G + 15.45, rot);
  for (const s of [-1, 1]) for (const d of [14.6, 16.2, 17.8]) L.box(...S(s * 8.8, d), 0.6, 0.35, G + 14.2, G + 15.45, rot);
  // the tablet and the two figures leaning on it
  const tab = (s, d, w, dd, y0, y1) => L.box(...S(s, d), dd, w, G + y0, G + y1, rot);
  tab(0, front + 0.2, 7.4, 1.1, 17.6, 18.2);
  tab(0, front + 0.2, 4.6, 0.9, 18.2, 20.4);
  tab(0, front + 0.2, 5, 1.1, 20.4, 20.75);
  for (const s of [-1, 1]) {
    const q = (t, d, y) => [...S(s * t, d), G + y];
    L.rod(q(5.1, front + 0.2, 18.1), q(3, front + 0.2, 19), 0.42, 7, 0.5);
    L.rod(q(3, front + 0.2, 18.9), q(2.55, front + 0.25, 20.1), 0.5, 7, 0.36);
    L.ball(...S(s * 2.62, front + 0.3), G + 20.55, 0.32, 8);
    L.rod(q(2.8, front + 0.5, 19.8), q(3.5, front + 0.7, 18.9), 0.16, 5);
    L.rod(q(5.1, front + 0.2, 18.1), q(6.2, front + 0.3, 17.9), 0.3, 6, 0.16);
  }
  L.mat('stone', [96, 94, 90], { flood: 0.2 });
  for (const [t, y] of [['LET US', 19.4], ['HAVE PEACE', 18.55]]) {
    const w = L.textWidth(t, 0.55);
    L.text(t, [...S(-w / 2, front + 0.68), G + y], rot - Math.PI / 2, 0.55, 0.04);
  }
  // doorway
  st(0.45);
  L.slab(S(-2.3, 11.7), S(2.3, 11.7), 0.5, [[0, FL], [4.6, FL], [4.6, FL + 7.4], [0, FL + 7.4]], [[[0.7, FL + 0.01], [3.9, FL + 0.01], [3.9, FL + 6.1], [0.7, FL + 6.1]]], { back: false });
  tab(0, 11.75, 5, 0.9, 9.8, 10.2);
  L.mat('steel', [98, 74, 44]);
  for (const s of [-1, 1]) {
    L.box(...S(s * 0.8, 11.3), 0.15, 1.5, FL, FL + 6.1, rot);
    for (let y = 0.4; y < 5.6; y += 1.1) L.box(...S(s * 0.8, 11.4), 0.1, 1.1, FL + y, FL + y + 0.8, rot, true);
  }
  // steps, wing walls and the two eagles
  st(0.2);
  const d0 = front + 1.1,
    n = 15;
  for (let i = 0; i < n; i++) {
    const d1 = d0 + 0.52 * (i + 1);
    L.prism([S(-10.4, d0 - 0.2), S(10.4, d0 - 0.2), S(10.4, d1), S(-10.4, d1)], G - 0.6, FL - (2.4 * (i + 1)) / (n + 1), { roof: 'same' });
  }
  const d2 = d0 + 0.52 * n;
  for (const s of [-1, 1]) {
    const w = (x0, x1, y0, y1) => L.prism([S(s * 10.35, x0), S(s * 12.4, x0), S(s * 12.4, x1), S(s * 10.35, x1)], y0, y1, { roof: 'same' });
    st(0.25);
    w(13, d0 + 3, G - 0.8, FL + 0.05);
    w(d0 + 3, d2 + 1.2, G - 0.8, G + 1.35);
    w(d2 - 1.4, d2 + 0.9, G + 1.35, G + 1.7);
    eagle(L, frame(...S(s * 11.38, d2 - 0.25), rot + Math.PI), G + 1.7);
  }
  // round upper part: Ionic colonnade, attic, stepped cone
  const c = p(0, 0),
    ring = (r, y0, y1) => L.cyl(...c, r, G + y0, G + y1, 36);
  st(0.4);
  ring(12, 18.5, 19.3);
  ring(11.6, 19.3, 20.1);
  ring(11.2, 20.1, 21.4);
  L.lathe(...c, [[G + 21.4, 8.9], [G + 30, 8.9]], 32);
  const NC = 24;
  for (let i = 0; i < NC; i++) {
    const g = (i / NC) * 6.28319 + rot + Math.PI / NC,
      at = (r, e = 0) => [c[0] + Math.cos(g + e) * r, c[1] + Math.sin(g + e) * r];
    smooth(L);
    L.lathe(...at(10.35), [[G + 21.4, 0.68], [G + 21.8, 0.52], [G + 29.2, 0.43]], 9);
    L.box(...at(10.35), 0.95, 1.35, G + 29.2, G + 29.65, g, true);
    L.box(...at(10.35), 1.05, 1.05, G + 29.65, G + 30, g, true);
    if (i % 2) continue;
    L.mat('glow', [72, 60, 42]);
    const e = Math.PI / NC;
    L.slab(at(8.96, e - 0.075), at(8.96, e + 0.075), 0, [[0, G + 24], [1.34, G + 24], [1.34, G + 27.6], [0, G + 27.6]], [], { back: false });
    st(0.4);
  }
  L.lathe(...c, [[G + 30, 8.9], [G + 30, 10.85], [G + 31, 10.85], [G + 31, 10.7], [G + 32, 10.7], [G + 32, 11.4], [G + 32.6, 11.6], [G + 32.6, 9.4]], 36, { smooth: false });
  L.lathe(...c, [[G + 32.6, 10.9], [G + 33.7, 10.9], [G + 33.7, 9.2]], 36, { smooth: false });
  ring(9.4, 32.6, 36.4);
  for (let i = 0; i < 24; i++) {
    const g = (i / 24) * 6.28319 + rot;
    L.box(c[0] + Math.cos(g) * 9.4, c[1] + Math.sin(g) * 9.4, 0.35, 0.7, G + 33.7, G + 36.4, g);
  }
  ring(9.9, 36.4, 36.9);
  st(0.55);
  const rows = [];
  for (let i = 0; i < 11; i++) {
    const r = 9.2 - i * 0.66,
      y = 36.9 + i * 0.72;
    rows.push([G + y, r], [G + y + 0.72, r - 0.04]);
  }
  rows.push([G + 44.82, 2.1], [G + 45.9, 1.9], [G + 46, 0]);
  L.lathe(...c, rows, 36, { smooth: false });
  L.bead(...c, G + 46.2);
  for (const [s, d] of [[0, 21], [-12, 24], [12, 24]]) L.light(...S(s, d), 12, [1, 0.84, 0.6]);
  L.light(...f(1)(0, 17), 13, [0.8, 0.68, 0.5]);
  L.light(...f(3)(0, 17), 13, [0.8, 0.68, 0.5]);
}
// a standing stone eagle, wings half raised, facing along +a of its frame
function eagle(L, E, y) {
  gran(L, 0.45, [206, 204, 196]);
  const q = (a, b, h) => [...E.p(a, b), y + h];
  L.rod(q(-0.35, 0, 0.5), q(0.12, 0, 1.75), 0.55, 8, 0.36);
  L.rod(q(0.1, 0, 1.6), q(0.25, 0, 2.1), 0.34, 7, 0.27);
  L.ball(...E.p(0.32, 0), y + 2.2, 0.3, 8);
  L.rod(q(0.5, 0, 2.2), q(0.86, 0, 2.02), 0.13, 5, 0.03);
  L.rod(q(-0.4, 0, 0.6), q(-0.95, 0, 0.05), 0.34, 6, 0.2);
  L.box(...E.p(-0.1, 0), 1.7, 1.3, y, y + 0.22, E.rot);
  for (const s of [-1, 1]) {
    L.rod(q(0.05, s * 0.28, 0.7), q(0.15, s * 0.3, 0.15), 0.2, 5, 0.13);
    const a = q(0.2, s * 0.42, 1.8),
      b = q(-0.1, s * 0.95, 2.35),
      c = q(-0.75, s * 0.85, 1.5),
      d = q(-0.85, s * 0.55, 0.3),
      e = q(-0.1, s * 0.5, 0.8);
    for (const [i, j, k] of [[a, b, c], [a, c, e], [e, c, d]]) L.tri(i, j, k).tri(i, k, j);
    for (let i = 0; i < 4; i++) L.beam(q(-0.05 - i * 0.12, s * 0.72, 2.1 - i * 0.22), q(-0.75 - i * 0.05, s * 0.76, 1.3 - i * 0.32), 0.07);
  }
}

// ---- the Rolling Bench: low waves of mosaic on three sides of the tomb, made by neighbours in the 1970s
const TILES = [[214, 52, 44], [36, 88, 190], [240, 196, 46], [44, 168, 168], [58, 150, 74], [240, 236, 222], [236, 126, 40], [214, 90, 140], [92, 60, 150], [40, 44, 58], [126, 190, 222]];
function benches(L) {
  const T = tombFrame(L),
    R = rnd(1974),
    W = 13.4,
    pick = () => TILES[(R() * TILES.length) | 0],
    tile = (c, k = 1) => L.mat('trim', c.map((x) => Math.min(255, x * k)), { seed: 5 });
  // the line of the benches: up the east side, round the north, down the west
  const O = 9.4,
    r = 7,
    H = W + O,
    str = H - r,
    legs = [str + 9, (Math.PI / 2) * r, str * 2, (Math.PI / 2) * r, str + 9],
    at = (s) => {
      let k = 0;
      while (k < 4 && s > legs[k]) s -= legs[k++];
      if (k === 0) return [-9 + s, -H, 0];
      if (k === 1) return [str + Math.sin(s / r) * r, -str - Math.cos(s / r) * r, s / r];
      if (k === 2) return [H, -str + s, Math.PI / 2];
      if (k === 3) return [str + Math.cos(s / r) * r, str + Math.sin(s / r) * r, Math.PI / 2 + s / r];
      return [str - s, H, Math.PI];
    },
    total = legs.reduce((a, b) => a + b, 0),
    place = (s, d) => {
      // d outwards from the tomb
      const [a, b, h] = at(Math.max(0, Math.min(total - 0.01, s))),
        w = d + Math.sin(s * 0.42) * 1.25 + Math.sin(s * 0.17 + 1) * 0.7;
      return T.p(a + Math.sin(h) * w, b - Math.cos(h) * w);
    };
  const N = 17,
    step = total / N;
  for (let i = 0; i < N; i++) {
    const s0 = i * step + 0.6,
      l = step - 1.7,
      n = Math.round(l / 0.42),
      ph = R() * 6,
      hi = 0.95 + R() * 0.5,
      c1 = pick(),
      c2 = pick(),
      c3 = pick(),
      sec = (j) => {
        const t = j / n,
          s = s0 + t * l,
          e = Math.min(1, Math.sin(t * Math.PI) * 3.2 + 0.25),
          top = (hi + Math.sin(s * 1.5 + ph) * 0.32) * e,
          seat = Math.min(0.46, top),
          g = L.ground(...place(s, 0)) - 0.02,
          k = 0.55 + 0.45 * e;
        return [[-0.62, -0.1], [-0.68, seat * 0.55], [-0.56, seat], [-0.1, seat + 0.02], [0.1, Math.max(seat, top * 0.8)], [0.24, top], [0.42, top * 0.86], [0.5, top * 0.4], [0.46, -0.1]].map(([d, y]) => [...place(s, d * k), g + y]);
      };
    let A = sec(0);
    const end = (S, f) => {
      tile(c2);
      for (let k = 1; k + 1 < S.length; k++) f ? L.tri(S[0], S[k + 1], S[k]) : L.tri(S[0], S[k], S[k + 1]);
    };
    end(A, true);
    for (let j = 0; j < n; j++) {
      const B = sec(j + 1);
      for (let k = 0; k < 8; k++) {
        const w = Math.sin(j * 0.9 + k * 0.8 + ph) + Math.sin(j * 0.37 - k * 1.3),
          c = k === 2 ? (j % 3 ? c1 : TILES[5]) : R() < 0.3 ? pick() : w > 0.5 ? c1 : w < -0.4 ? c2 : c3;
        tile(c, 0.85 + R() * 0.3);
        L.quad(A[k + 1], B[k + 1], B[k], A[k]);
      }
      A = B;
    }
    end(A, false);
    // some of them throw up a loop or an arch
    if (i % 3 === 1) {
      const m = s0 + l * (0.3 + R() * 0.4),
        g = L.ground(...place(m, 0)),
        rr = 1.25 + R() * 0.35;
      let q = null;
      for (let k = 0; k <= 12; k++) {
        const t = (k / 12) * Math.PI,
          z = [...place(m - Math.cos(t) * rr, 0.25), g + 0.55 + Math.sin(t) * (rr + 0.35)];
        if (q) {
          tile(k % 2 ? c1 : pick());
          L.rod(q, z, 0.27, 7);
        }
        q = z;
      }
    }
  }
}

// ---- plaza: trees, flagpoles, lamps
function grounds(L) {
  const T = tombFrame(L),
    R = rnd(77);
  const tree = ([u, v], h, col) => {
    const g = L.ground(u, v) - 0.1;
    L.mat('wood', [86, 74, 62]);
    L.rod([u, v, g], [u + 0.15, v, g + h * 0.42], 0.24, 7, 0.17);
    const tips = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + R(),
        q = [u + Math.cos(a) * h * 0.2, v + Math.sin(a) * h * 0.2, g + h * (0.55 + R() * 0.22)];
      L.rod([u + 0.15, v, g + h * 0.4], q, 0.1, 4, 0.04);
      tips.push(q);
    }
    tips.push([u, v, g + h * 0.8], [u, v, g + h * 0.62]);
    for (const [x, y, z] of tips) {
      const rr = h * (0.15 + R() * 0.06);
      for (let i = 0; i < 74; i++) {
        const a = R() * 6.283,
          e = R() * 1.9 - 0.85,
          ce = Math.sqrt(1 - Math.min(0.95, e * e)),
          rad = rr * (0.5 + R() * 0.65),
          c = [x + Math.cos(a) * ce * rad, y + Math.sin(a) * ce * rad, z + e * rad * 0.8],
          w = 0.3 + R() * 0.3,
          g1 = R() * 6.283,
          t = [-Math.sin(a), Math.cos(a), 0],
          b = [-Math.cos(a) * e, -Math.sin(a) * e, Math.max(0.3, ce)],
          m = (g) => [0, 1, 2].map((k) => c[k] + (t[k] * Math.cos(g) + b[k] * Math.sin(g)) * w);
        L.mat('awning', col.map((k) => k * (0.65 + R() * 0.55)), { seed: 5 });
        if (i % 4) L.tri(m(g1), m(g1 + 2.1), m(g1 + 4.2));
        else L.tri(m(g1), m(g1 + 4.2), m(g1 + 2.1));
      }
    }
  };
  const G1 = [52, 72, 34],
    G2 = [104, 76, 32],
    G3 = [70, 80, 36];
  [[-35, 23, G1], [-46, 24, G3], [-57, 23.5, G2], [-35, -23.5, G3], [-46, -23, G1], [-57, -23.5, G1], [-4, 27.5, G2], [14, 28, G1], [-6, -27.5, G1], [13, -28, G3]].forEach(([a, b, c], i) =>
    tree(T.p(a, b), 9.5 + (i % 3) * 1.1, c),
  );
  // flagpoles either side of the approach
  for (const b of [-16, 16]) {
    const [u, v] = T.p(-34, b),
      g = L.ground(u, v);
    L.mat('stone', GRANITE);
    L.cyl(u, v, 1, g - 0.3, g + 0.6, 12);
    L.mat('trim', [226, 226, 220]);
    L.rod([u, v, g + 0.6], [u, v, g + 17], 0.13, 8, 0.06);
    L.ball(u, v, g + 17.1, 0.2, 6);
    if (b > 0) {
      // the Stars and Stripes, hanging a little
      const p = (x, y) => [u - x * 0.8, v + x * 0.5 + Math.sin(x * 2.1) * 0.16, g + 16.6 - y - x * 0.12];
      for (let s = 0; s < 13; s++)
        for (let k = 0; k < 6; k++) {
          const c = k < 3 && s < 7 ? [36, 48, 104] : s % 2 ? [230, 228, 220] : [170, 38, 44],
            [x0, x1, y0, y1] = [k * 0.55, k * 0.55 + 0.55, s * 0.145, s * 0.145 + 0.145];
          L.mat('awning', c, { seed: 5 });
          L.quad(p(x0, y1), p(x1, y1), p(x1, y0), p(x0, y0));
          L.quad(p(x1, y1), p(x0, y1), p(x0, y0), p(x1, y0));
        }
    }
  }
}

// ---- seen from far away
function farChurch(L) {
  const box = (h, y0, y1) => L.prism(square(h), y0, y1, { roof: 'same' });
  lime(L, 0.14);
  box(12.9, -2, 44.4);
  for (const f of [0, 1, 2, 3].map(T0.f)) for (const s of [-10.6, 10.6]) buttress(L, f, s, 2.4, 12.4, 0, [[14, 30], [13.2, 43]]);
  lime(L, 0.24);
  box(11.3, 44.4, 80.4);
  lime(L, 0.62, LIGHT);
  box(10.1, 80.4, 105.4);
  for (const f of [0, 1, 2, 3].map(T0.f)) {
    lime(L, 0.24);
    for (const s of [-10, -2.95, 2.95, 10]) buttress(L, f, s, s * s > 50 ? 2.4 : 0.9, 11.2, 46, [[12.3, 68], [11.8, 79]]);
    L.mat('glow', [40, 42, 48]);
    for (const s of [-5.6, 0, 5.6]) L.quad([...f(s - 1.4, 11.36), 48], [...f(s + 1.4, 11.36), 48], [...f(s + 1.4, 11.36), 78], [...f(s - 1.4, 11.36), 78]);
    L.mat('glow', [104, 78, 48]);
    for (const s of [-4.7, 0, 4.7]) L.slab(f(s - 1.6, 10.2), f(s + 1.6, 10.2), 0, L.opening(1.6, s ? 2.7 : 3.2, 85, 100, 'pointed', 2), [], { back: false });
    lime(L, 0.62, LIGHT);
    for (const s of [-4.7, 0, 4.7]) L.slab(f(s - 2, 10.45), f(s + 2, 10.45), 0.5, [[0, 104], [4, 104], [2, s ? 107 : 109]]);
    for (const s of [-7, -2.4, 2.4, 7]) spike(L, ...f(s, 10.4), 1, 102, 109);
  }
  for (const [x, z] of square(9.3)) {
    L.prism(L.ring(x, z, 2.2, 6), 79, 108.5, { roof: false });
    L.lathe(x, z, [[108.5, 2.2], [114.2, 0.05]], 6, { smooth: false });
  }
  for (const [x, z] of square(12.1)) spike(L, x, z, 1.8, 43, 54);
  L.prism(L.ring(0, 0, 6, 8, 0.3927), 104, 110.5, { roof: false });
  L.mat('metal', LEAD, { flood: 0.55, tint: 'warm' });
  L.lathe(0, 0, [[110.5, 6.1], [112.4, 4.5], [119.5, 0.1]], 8, { smooth: false });
  L.bead(0, 0, 120.1);
  // west front, nave, wings
  L.mat('glow', [78, 56, 76]);
  L.slab(T0.f(1)(-5, 13), T0.f(1)(5, 13), 0, L.opening(5, 9, 16, 37, 'pointed', 4), [], { back: false });
  lime(L, 0.14);
  L.prism([[13, -14.2], [U1, -14.2], [U1, 13.8], [13, 13.8]], -3, 11.5, { roof: 'same' });
  L.prism([[12, -11.6], ...apse(11.6), [12, 11.6]], 11.5, 33, { roof: 'same' });
  for (let i = 0; i < 5; i++)
    for (const k of [1, 3]) {
      const f = T0.f(k),
        s = (k === 1 ? -1 : 1) * (U0 + BAY * (i + 0.5));
      L.mat('glow', [66, 54, 80]);
      L.slab(f(s - 2.6, 11.75), f(s + 2.6, 11.75), 0, L.opening(2.6, 5, 13, 29.5, 'pointed', 2), [], { back: false });
      lime(L, 0.14);
      buttress(L, f, s + BAY / 2, 1.3, 11.6, 10, [[14, 20], [12.8, 29]]);
    }
  L.mat('metal', LEAD);
  L.quad([12, -11.4, 33], [53, -11.4, 33], [53, 0, 42.4], [12, 0, 42.4]);
  L.quad([53, 11.4, 33], [12, 11.4, 33], [12, 0, 42.4], [53, 0, 42.4]);
  const A = apse(11.4);
  for (let i = 0; i < 5; i++) L.tri([...A[i], 33], [...A[i + 1], 33], [53, 0, 42.4]);
  L.gable(-19.4, -1, 27, 12, 13.6, 21, Math.PI / 2);
  lime(L, 0.14);
  L.prism([[-25.4, -14.4], [-13, -14.4], [-13, 12.4], [-25.4, 12.4]], -2, 13.8, { roof: 'same' });
  L.facade('deco', LIME, { seed: 60 });
  L.prism([[-70.2, -28.8], [-29.2, -28.2], [-25.4, -14.4], [-25.4, 14], [-70.2, 14.6]], -3, 31.5, {});
  L.prism([[-60, -20], [-36, -20], [-36, 5], [-60, 5]], 31.5, 39, {});
  L.prism([[-29.1, -22.6], [-7.5, -26.7], [7, -26.7], [7, -13], [-29.1, -13]], -3, 25, {});
}
function farTomb(L) {
  const T = tombFrame(L),
    G = tombGround(L, T),
    sq = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map((q) => T.p(...q)),
    S = T.f(2),
    c = T.p(0, 0);
  gran(L, 0.35);
  L.prism(sq(12.9), G - 2, G + 15.5, { roof: false });
  L.prism(sq(13.8), G + 15.5, G + 16.3, { roof: 'same', bottom: true });
  L.prism(sq(12.7), G + 16.3, G + 18.5, { roof: 'same' });
  L.prism([S(-8.9, 12), S(8.9, 12), S(8.9, 19.4), S(-8.9, 19.4)], G + 13, G + 17.6, { roof: 'same', bottom: true });
  L.prism([S(-10.4, 12), S(10.4, 12), S(10.4, 23), S(-10.4, 23)], G - 1, G + 2, { roof: 'same' });
  for (let i = 0; i < 6; i++) L.box(...S(-8 + i * 3.2, 18.4), 1.4, 1.4, G + 2, G + 13, T.rot);
  L.lathe(...c, [[G + 18.5, 11.7], [G + 21.4, 11.2], [G + 21.4, 9.4], [G + 30, 9.4], [G + 30, 11], [G + 32.6, 11.4], [G + 32.6, 9.5], [G + 36.9, 9.5], [G + 45, 2.1], [G + 46, 1.9], [G + 46, 0]], 14, { smooth: false });
}
