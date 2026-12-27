// Metropolitan Museum of Art, with Cleopatra's Needle behind it in the park.
// u runs north along Fifth Avenue from the main entrance, v runs back into the park; y = 0 is the foot of the great steps.
const LIME = [190, 181, 162],
  PALE = [202, 193, 174],
  DARK = [46, 40, 34],
  GLASS = [150, 164, 164],
  FLOOR = 4.42, // the entrance terrace, 26 steps up
  WING = 18.7, // top of the wings' cornice
  NEEDLE = [-64, 229];

landmark({
  name: 'Metropolitan Museum of Art',
  at: [3152, 7674.6],
  yaw: 1.0645,
  ground: 26.8,
  top: 26,
  range: 1400,
  clear: [
    [[3242, 7806], [3137, 7866], [3078, 7884], [2996, 7776], [2982, 7757], [2936, 7628], [2982, 7588], [3088, 7530]],
    [[2906, 7716], [2936, 7716], [2936, 7738], [2906, 7738]],
  ],
  build(L) {
    pavilion(L);
    steps(L);
    for (const s of [-1, 1]) {
      wing(L, s);
      plaza(L, s);
      slopedHall(L, s);
      parkCorner(L, s);
    }
    dendur(L);
    core(L);
    lehman(L, true);
    needle(L);
  },
  far(L) {
    L.mat('stone', PALE, { flood: 0.5 });
    L.box(0, 19, 60, 31, 0, 21);
    L.box(0, 19, 58, 29, 21, 24.6);
    for (const c of [-25.8, -8.6, 8.6, 25.8]) {
      L.box(c, 1, 4.8, 3.4, 4, 7.2);
      L.box(c, 1.2, 4, 1.4, 7.2, 18.2);
      L.box(c, 1, 4.6, 3.4, 18.2, 23);
      L.box(c, 1, 2.6, 2, 23, 25.6);
    }
    L.box(0, -4, 62, 14, -1, 2.2);
    L.box(0, -1, 54, 9, 2.2, FLOOR);
    L.mat('glow', [80, 60, 36]);
    for (const c of [-17.2, 0, 17.2]) L.slab([c - 5, 3.3], [c + 5, 3.3], 0, L.opening(5, 8.2, FLOOR, 16.8, 'round', 6), [], { back: false });
    for (const s of [-1, 1]) {
      const x = s < 0 ? -1 : 1;
      L.facade('civic', LIME, { flood: 0.3 });
      L.prism(L.rect(x * 59.4, 14, 58, 22), -2.5, 20, { roof: [120, 118, 112] });
      L.prism(L.rect(x * 120, 11, 64.5, 39), -2.8, 20, { roof: [120, 118, 112] });
      L.mat('stone', LIME);
      L.box(x * 114, 133, 52, 58, -2, 18.5);
      L.box(x * 104, 67, 32, 74, -2, 19.5);
      L.facade('glass', GLASS);
      glassFace(L, s, 153, 1, 142, 16, 31, 103);
      glassFace(L, s, 142, 16, 120, 19.5, 31, 103);
      skylights(L, s);
    }
    core(L, true);
    lehman(L, false);
    const g = L.ground(...NEEDLE);
    L.mat('stone', [186, 140, 118], { flood: 0.3 });
    L.box(...NEEDLE, 3, 3, g, g + 3.6);
    L.loft(L.rect(...NEEDLE, 2.35, 2.35), g + 3.9, L.rect(...NEEDLE, 1.6, 1.6), g + 22.5);
    L.loft(L.rect(...NEEDLE, 1.6, 1.6), g + 22.5, L.rect(...NEEDLE, 0.1, 0.1), g + 24.9);
  },
});

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const jit = (a) => (rnd() - 0.5) * 2 * a;

// a wall line from a to b seen from outside with a on the left: put boxes on it by distance along and distance out
function line(L, a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l,
    rot = Math.atan2(y, x),
    at = (s, out) => [a[0] + x * s + y * out, a[1] + y * s - x * out];
  return {
    l,
    at,
    // from `out0` to `out1` in front of the wall
    box(s, w, out0, out1, y0, y1, bottom = false) {
      L.box(...at(s, (out0 + out1) / 2), w, out1 - out0, y0, y1, rot, bottom);
    },
  };
}
// bronze glazing bars over a window
function bars(L, F, s, w, y0, y1, out, nx, ny, r = 0.05) {
  L.mat('metal', DARK);
  for (let i = 1; i < nx; i++) {
    const c = s - w / 2 + (w * i) / nx;
    L.beam([...F.at(c, out), y0], [...F.at(c, out), y1], r);
  }
  for (let i = 1; i < ny; i++) {
    const y = y0 + ((y1 - y0) * i) / ny;
    L.beam([...F.at(s - w / 2, out), y], [...F.at(s + w / 2, out), y], r);
  }
}

// ---- the 1902 pavilion: three arches between four pairs of columns
function pavilion(L) {
  const stone = (c = PALE, flood = 0.6) => L.mat('stone', c, { flood }),
    pairs = [-25.8, -8.6, 8.6, 25.8],
    arches = [-17.2, 0, 17.2],
    F = line(L, [-30, 3.4], [30, 3.4]),
    S = 30; // the entrance is 30 m along that line
  seed = 11;
  stone();
  L.wall([-30, 3.4], [30, 3.4], FLOOR, 18.2, 1.7, arches.map((c) => ({ c: S + c, w: 8.2, y0: FLOOR, y1: 16.8, glass: [70, 54, 34] })));
  L.prism(L.rect(0, 19.8, 60, 29.4), 0, 21, { roof: false });
  // terrace the columns stand on
  L.foot(L.rect(0, 1.3, 60.6, 4.6));
  L.box(0, 1.3, 60.6, 4.6, 0, FLOOR);
  for (const c of arches) {
    // archivolt, keystone and the portrait roundels beside it
    stone();
    const ring = (r0, r1, d) => {
      const o = [], i = [];
      for (let k = 0; k <= 18; k++) {
        const t = (k / 18) * Math.PI;
        o.push([S + c + r1 * Math.cos(t), 12.7 + r1 * Math.sin(t)]);
        i.unshift([S + c + r0 * Math.cos(t), 12.7 + r0 * Math.sin(t)]);
      }
      L.slab(F.at(0, d), F.at(60, d), d + 0.02, [...o, ...i], [], { back: false });
    };
    ring(4.1, 5.05, 0.3);
    ring(4.55, 5.05, 0.45);
    F.box(S + c, 1.15, 0, 0.75, 16.5, 18.25);
    for (const d of [-1, 1]) {
      F.box(S + c + d * 4.6, 1.1, 0, 0.42, 12.1, 12.75);
      F.box(S + c + d * 4.6, 0.9, 0, 0.26, FLOOR, 12.1);
      const o = L.opening(S + c + d * 4.95, 1.9, 16.2, 17.15, 'round', 10).slice(2);
      L.slab(F.at(0, 0.2), F.at(60, 0.2), 0.22, [...o, ...o.map(([a, y]) => [2 * (S + c + d * 4.95) - a, 2 * 16.2 - y])], [], { back: false });
    }
    // doorway with a pediment, doors and the great window over it
    stone(LIME, 0.5);
    F.box(S + c, 8.2, -1.3, -0.55, 9.9, 10.9, true);
    for (const d of [-1, 1]) F.box(S + c + d * 2.3, 0.8, -1.3, -0.35, FLOOR, 9.1);
    F.box(S + c, 5.8, -1.3, -0.25, 9.1, 9.9, true);
    L.slab(F.at(S + c - 3, -0.25), F.at(S + c + 3, -0.25), 0.8, [[0, 9.9], [6, 9.9], [3, 11.4]]);
    L.mat('glow', [150, 112, 62]);
    F.box(S + c, 3.8, -0.75, -0.6, FLOOR + 0.05, 9.1);
    bars(L, F, S + c, 3.8, FLOOR + 0.05, 9.1, -0.5, 4, 3, 0.08);
    L.mat('metal', DARK);
    for (const x of [-2.7, -1.35, 0, 1.35, 2.7]) {
      const h = 12.7 + Math.sqrt(4.1 * 4.1 - x * x);
      L.beam([...F.at(S + c + x, -0.5), 10.9], [...F.at(S + c + x, -0.5), h], x === 0 ? 0.12 : 0.07);
    }
    for (const y of [12.7, 14.6]) {
      const h = Math.sqrt(4.1 * 4.1 - (y - 12.7) ** 2);
      L.beam([...F.at(S + c - h, -0.5), y], [...F.at(S + c + h, -0.5), y], 0.09);
    }
  }
  // attic with its cornice and a row of crest ornaments
  stone();
  L.prism(L.rect(0, 19.4, 59, 28.4), 21, 24, { roof: false });
  L.box(0, 19.4, 60.4, 29.8, 24, 24.35, 0, true);
  L.box(0, 19.4, 61, 30.4, 24.35, 24.7, 0, true);
  const A = line(L, [-30, 4.4], [30, 4.4]);
  for (let i = 0; i <= 40; i++) {
    A.box(0.3 + i * 1.485, 0.55, -0.2, 0.15, 24.7, 25.3);
    if (i % 2) A.box(0.3 + i * 1.485, 0.2, -0.1, 0.1, 25.3, 25.6);
  }
  for (const c of arches) {
    A.box(S + c, 9.8, 0, -0.75 + 1, 21.7, 21.95);
    A.box(S + c, 9.8, 0, 0.25, 23.3, 23.5);
    for (const d of [-4.8, 0, 4.8]) A.box(S + c + d, 0.3, 0, 0.25, 21.95, 23.3);
  }
  // entablature: along the wall, stepping forward over each pair
  const ent = (u, w, v0, v1) => {
    const m = (v0 + v1) / 2,
      d = v1 - v0;
    L.box(u, m, w, d, 18.2, 19, 0, true);
    L.box(u, m, w - 0.16, d - 0.16, 19, 20);
    L.box(u, m, w + 0.5, d + 0.5, 20, 20.3, 0, true);
    L.box(u, m, w + 1.3, d + 1.3, 20.3, 20.75, 0, true);
    L.box(u, m, w + 1.6, d + 1.6, 20.75, 21, 0, true);
  };
  ent(0, 60, 2.9, 5);
  for (const c of pairs) ent(c, 4.7, -0.35, 3.5);
  for (let u = -29.6; u < 30; u += 0.74) {
    const over = pairs.some((c) => Math.abs(u - c) < 2.6);
    L.box(u, over ? -0.78 : 2.45, 0.38, 0.4, 20.02, 20.3, 0, true);
  }
  // columns on their pedestals, and the blocks left uncarved above
  for (const c of pairs) {
    stone();
    L.box(c, 1.25, 4.9, 4.2, FLOOR, FLOOR + 0.45);
    L.box(c, 1.25, 4.6, 3.9, FLOOR + 0.45, 6.75);
    L.box(c, 1.25, 4.95, 4.25, 6.75, 7.15, 0, true);
    for (const d of [-1.45, 1.45]) corinthian(L, c + d, 0.55, 0.66, 7.15, 18.2);
    // flat pilasters on the wall behind, with a tall niche between
    for (const d of [-1.45, 1.45]) F.box(S + c + d, 1.2, 0, 0.35, 7.15, 18.2);
    L.mat('stone', [120, 113, 100], { flood: 0.3 });
    L.slab(F.at(0, 0.04), F.at(60, 0.04), 0, L.opening(S + c, 1.4, 8.2, 13.2, 'round', 8), [], { back: false });
    let y = 21;
    for (const [w, d, h, n] of [[4.7, 3, 1.15, 3], [3.7, 2.4, 1.1, 2], [2.6, 1.9, 1.15, 2], [1.4, 1.3, 1.05, 1]]) {
      for (let i = 0; i < n; i++) {
        const k = 178 + jit(16);
        L.mat('stone', [k, k * 0.95, k * 0.86], { flood: 0.5 });
        L.box(c + (w * (i + 0.5)) / n - w / 2 + jit(0.06), 0.9 + jit(0.1), w / n - 0.06, d + jit(0.12), y, y + h - rnd() * 0.12, jit(0.035));
      }
      y += h - 0.03;
    }
  }
  // the outer arches carry the exhibition banners
  banner(L, F, S - 17.2, 5.2, -0.3, 8.6, 15.3, [172, 30, 40]);
  banner(L, F, S + 17.2, 5.2, -0.3, 8.6, 15.3, [34, 70, 128]);
  // roof of the Great Hall: three shallow glazed domes
  L.mat('roof', [120, 118, 112]);
  L.flat(L.rect(0, 19.4, 59, 28.4), 24.72, 'same');
  for (const c of arches) {
    L.mat('stone', LIME);
    L.cyl(c, 20, 6.2, 24.7, 25.5, 16);
    L.mat('cable', GLASS, { flood: 0.5 });
    L.dome(c, 20, 5.8, 25.5, 1.3, 16, 3);
  }
}
function banner(L, F, s, w, out, y0, y1, rgb) {
  L.mat('awning', rgb, { flood: 0.5, seed: 7 });
  F.box(s, w, out - 0.06, out, y0, y1, true);
  L.mat('awning', rgb.map((c) => c * 0.72 + 70), { flood: 0.5, seed: 7 });
  F.box(s, w * 0.7, out, out + 0.04, y0 + (y1 - y0) * 0.1, y0 + (y1 - y0) * 0.2, true);
  L.mat('metal', DARK);
  L.beam([...F.at(s - w / 2 - 0.2, out), y1 + 0.05], [...F.at(s + w / 2 + 0.2, out), y1 + 0.05], 0.07);
}
// fluted shaft, bell capital with two rows of leaves and corner scrolls
function corinthian(L, u, v, r, y0, y1) {
  const cap = r * 2.15,
    flute = (q) => L.ring(u, v, q, 40).map((p, i) => (i % 2 ? p : [u + (p[0] - u) * 0.9, v + (p[1] - v) * 0.9])),
    yc = y1 - cap;
  L.box(u, v, r * 2.8, r * 2.8, y0, y0 + 0.28);
  L.lathe(u, v, [[y0 + 0.28, r * 1.36], [y0 + 0.4, r * 1.4], [y0 + 0.52, r * 1.2], [y0 + 0.62, r * 1.18], [y0 + 0.72, r * 1.25], [y0 + 0.84, r * 1.02]], 16);
  L.loft(flute(r * 1.03), y0 + 0.84, flute(r), y0 + 4.2);
  L.loft(flute(r), y0 + 4.2, flute(r * 0.86), yc);
  L.lathe(u, v, [[yc - 0.06, r * 0.98], [yc + 0.06, r * 0.98], [yc + 0.08, r * 0.85], [yc + cap * 0.5, r * 0.9], [yc + cap * 0.84, r * 1.22]], 12);
  for (const [n, ph, a, b, out] of [[8, 0, 0.02, 0.42, 1.28], [8, 0.39, 0.3, 0.7, 1.42]])
    for (let i = 0; i < n; i++) {
      const t = ph + (i / n) * 6.28319,
        p = (q, w, y) => [u + Math.cos(t + w) * q * r, v + Math.sin(t + w) * q * r, yc + y * cap];
      L.quad(p(0.98, -0.34, a), p(0.98, 0.34, a), p(1.06, 0.33, b - 0.08), p(1.06, -0.33, b - 0.08));
      L.quad(p(1.06, -0.33, b - 0.08), p(1.06, 0.33, b - 0.08), p(out, 0.16, b), p(out, -0.16, b));
      L.quad(p(out, -0.16, b), p(out, 0.16, b), p(out, 0.12, b - 0.1), p(out, -0.12, b - 0.1));
    }
  for (const a of [0.785, 2.356, 3.927, 5.498]) {
    const c = Math.cos(a) * r,
      s = Math.sin(a) * r;
    L.rod([u + c * 0.95, v + s * 0.95, yc + cap * 0.55], [u + c * 1.55, v + s * 1.55, yc + cap * 0.84], 0.07, 5, 0.13);
  }
  L.box(u, v, r * 2.75, r * 2.75, yc + cap * 0.84, y1, 0, true);
}

// ---- the great steps: three-sided, 26 risers
function steps(L) {
  const n = 26,
    t = 0.4;
  L.mat('stone', [174, 169, 158], { flood: 0.25 });
  for (let i = 0; i < n; i++) {
    const g = (n - 1 - i) * t,
      hw = 26 + g,
      v0 = -5.2 - g;
    L.prism([[-hw, v0], [hw, v0], [hw, 3.1], [-hw, 3.1]], i ? (FLOOR * i) / n : -0.5, (FLOOR * (i + 1)) / n);
  }
  L.mat('metal', [120, 98, 58]);
  const foot = -5.2 - (n - 1) * t;
  for (const u of [-17.2, -5.8, 5.8, 17.2])
    for (const h of [0.55, 0.95]) {
      L.rod([u, -5, FLOOR + h], [u, foot - 0.1, 0.17 + h], 0.035, 5);
      L.rod([u, -5, FLOOR + h], [u, -4.2, FLOOR + h], 0.035, 5);
      if (h > 0.9)
        for (let k = 0; k <= 6; k++) {
          const v = -5.1 + ((foot + 5.1) * k) / 6;
          L.rod([u, v, FLOOR + ((0.17 - FLOOR) * k) / 6 - 0.1], [u, v, FLOOR + ((0.17 - FLOOR) * k) / 6 + 0.95], 0.03, 5);
        }
    }
  L.light(0, -12, 26, [0.95, 0.78, 0.5]);
  L.light(0, -2, 20, [1, 0.8, 0.5]);
}

// ---- McKim's wings
// one front of n bays. o: ends (plain end piers), solid (blank panels in place of windows)
function front(L, a, b, n, o = {}) {
  const F = line(L, a, b),
    e = o.ends || 0,
    bw = (F.l - 2 * e) / n,
    fl = o.flood ?? 0.35,
    st = (c = LIME, f = fl) => L.mat('stone', c, { flood: f }),
    mid = (i) => e + (i + 0.5) * bw,
    lo = Math.min(0, L.ground(...a), L.ground(...b)) - 0.4,
    bays = Array.from({ length: n }, (_, i) => i),
    low = [0, -0.05];
  const pane = () => (rnd() < 0.55 ? [84, 63, 38] : [34, 33, 32]);
  // basement of banded blocks with small windows
  st([180, 171, 153]);
  if (lo < -0.45) F.box(F.l / 2, F.l, -0.8, 0.3, lo, 0);
  L.wall(F.at(0, 0.3), F.at(F.l, 0.3), low[0], 5.1, 1, o.solid ? [] : bays.map((i) => ({ c: mid(i), w: 1.7, y0: 1.7, y1: 3.8, kind: 'flat', glass: pane() })));
  for (let k = 0; k < 5; k++) {
    const y = 0.25 + k * 0.98;
    if (o.solid || k === 0 || k === 4) F.box(F.l / 2, F.l + 0.12, 0.3, 0.38, y, y + 0.8, true);
    else
      for (let i = 0; i <= n; i++) {
        const s0 = i ? mid(i - 1) + 1.15 : -0.06,
          s1 = i < n ? mid(i) - 1.15 : F.l + 0.06;
        F.box((s0 + s1) / 2, s1 - s0, 0.3, 0.38, y, y + 0.8, true);
      }
  }
  st(PALE);
  F.box(F.l / 2, F.l + 1, 0, 0.55, 5.1, 5.6, true);
  // main floor
  st();
  L.wall(a, b, 5.6, 15.9, 0.9, o.solid ? [] : bays.map((i) => ({ c: mid(i), w: 2.4, y0: 7.1, y1: 11.7, kind: 'flat', glass: pane() })));
  bays.forEach((i) => {
    const s = mid(i);
    st(PALE);
    if (o.solid) {
      F.box(s, bw - 2.6, 0, 0.12, 7, 7.25, true);
      F.box(s, bw - 2.6, 0, 0.12, 14.4, 14.65, true);
      for (const d of [-1, 1]) F.box(s + (d * (bw - 2.8)) / 2, 0.2, 0, 0.12, 7.25, 14.4);
    } else {
      F.box(s, 3.6, 0, 0.4, 6.7, 7.05, true);
      for (const d of [-1, 1]) F.box(s + d * 1.42, 0.42, 0, 0.22, 7.05, 11.75);
      F.box(s, 3.7, 0, 0.5, 11.75, 12.15, true);
      if (i % 2 === 0) L.slab(F.at(s - 1.85, 0.5), F.at(s + 1.85, 0.5), 0.5, [[0, 12.15], [3.7, 12.15], [1.85, 13]], [], { back: false });
      F.box(s, 2.6, 0, 0.1, 13.5, 14.9, true);
      bars(L, F, s, 2.4, 7.1, 11.7, -0.42, 2, 4);
      if (i % 2) bars(L, F, s, 1.7, 1.7, 3.8, -0.1, 3, 1);
    }
  });
  // pilasters between the bays
  st(PALE);
  for (let i = 0; i <= n; i++) {
    const s = e + i * bw;
    if (o.skipEnds && !e && (i === 0 || i === n)) continue;
    const c = Math.min(Math.max(s, 0.65), F.l - 0.65);
    F.box(c, 1.45, 0, 0.55, 5.6, 6.3);
    F.box(c, 1.1, 0, 0.42, 6.3, 14.9);
    F.box(c, 1.3, 0, 0.52, 14.9, 15.25, true);
    F.box(c, 1.55, 0, 0.62, 15.25, 15.9, true);
  }
  if (e)
    for (const s of [e / 2, F.l - e / 2]) {
      F.box(s, e - 0.2, 0, 0.3, 5.6, 15.9);
      st([128, 121, 108], 0.25);
      L.slab(F.at(0, 0.34), F.at(F.l, 0.34), 0, L.opening(s, 1.9, 7.4, 12.4, 'round', 8), [], { back: false });
      st(PALE);
      F.box(s, 2.9, 0.3, 0.6, 6.9, 7.35, true);
      F.box(s, 2.9, 0.3, 0.6, 13, 13.35, true);
    }
  // entablature, dentils and parapet
  F.box(F.l / 2, F.l + 0.9, -0.9, 0.6, 15.9, 16.6, true);
  F.box(F.l / 2, F.l + 0.7, -0.9, 0.5, 16.6, 17.6);
  F.box(F.l / 2, F.l + 1.9, -0.9, 1.1, 17.95, 18.35, true);
  F.box(F.l / 2, F.l + 2.4, -0.9, 1.35, 18.35, WING, true);
  F.box(F.l / 2, F.l + 0.9, -0.9, 0.6, 17.6, 17.95);
  for (let s = 0.1, k = Math.round(F.l / 0.95); k >= 0; k--, s += (F.l - 0.2) / Math.round(F.l / 0.95)) F.box(s, 0.45, 0.6, 0.9, 17.63, 17.95, true);
  st();
  F.box(F.l / 2, F.l, -0.5, 0.1, WING, 19.7);
  F.box(F.l / 2, F.l + 0.3, -0.65, 0.25, 19.7, 20, true);
  for (let i = 0; i <= n; i++) F.box(Math.min(Math.max(e + i * bw, 0.6), F.l - 0.6), 1.2, -0.5, 0.2, WING, 19.7);
  return F;
}
function wing(L, s) {
  // corners in order along each wall so that the front always faces outwards
  const W = (p, q, ...r) => (s > 0 ? front(L, p, q, ...r) : front(L, [-q[0], q[1]], [-p[0], p[1]], ...r));
  seed = s > 0 ? 21 : 37;
  const F = W([30.1, 3.2], [88.2, 3.2], 9, { skipEnds: true });
  W([88.3, -8.6], [152.6, -8.6], 8, { ends: 7 });
  // returns: the short one towards the entrance, the long one to the side street
  W([88.3, 2.3], [88.3, -8.6], 1, { solid: true, skipEnds: true });
  W([152.6, -8.6], [152.6, 29.5], 5, { ends: 3 });
  L.mat('roof', [120, 118, 112]);
  L.flat(L.rect(s * 59.2, 14, 58, 20), 18.9, 'same');
  L.flat(L.rect(s * 120.4, 11, 63, 37), 18.9, 'same');
  L.mat('stone', LIME);
  L.box(s * 120.4, 29.2, 64, 0.8, 0, 20);
  skylights(L, s);
  for (const [k, rgb] of [[1, [186, 142, 40]], [7, [172, 30, 40]]]) banner(L, F, s > 0 ? F.l * ((k + 0.5) / 9) : F.l * (1 - (k + 0.5) / 9), 2.9, 0.85, 6.2, 14.6, rgb);
  // floodlights at the foot of the walls
  for (const u of [48, 74]) L.light(s * u, -3, 13, [0.7, 0.56, 0.36]);
  for (const u of [102, 122, 142]) L.light(s * u, -13, 12, [0.6, 0.48, 0.3]);
}

// ---- terraces on Fifth Avenue
function plaza(L, s) {
  const g = L.ground(s * 54, -12);
  seed = s > 0 ? 5 : 9;
  // long granite basin with two rows of low jets
  const y = Math.max(g, L.ground(s * 42, -12), L.ground(s * 66, -12)) + 0.05;
  L.mat('stone', [92, 92, 94], { flood: 0.15 });
  L.foot(L.rect(s * 54, -11.5, 25, 7), y);
  for (const d of [-1, 1]) {
    L.box(s * 54, -11.5 + d * 3.1, 25, 0.8, y - 0.3, y + 0.5);
    L.box(s * 54 + d * 12.1, -11.5, 0.8, 5.4, y - 0.3, y + 0.5);
  }
  L.mat('cable', [44, 60, 66], { flood: 0.3, tint: 'cool' });
  L.flat(L.rect(s * 54, -11.5, 23.4, 5.4), y + 0.34, 'same');
  L.mat('cable', [226, 234, 238], { flood: 0.6, tint: 'cool' });
  for (let i = 0; i < 22; i++)
    for (const d of [-1.3, 1.3]) {
      const u = s * 54 - 10.7 + (i * 21.4) / 21,
        h = 1.15 + 0.35 * Math.sin(i * 0.9 + d);
      L.rod([u, -11.5 + d, y + 0.34], [u, -11.5 + d, y + 0.34 + h], 0.035, 4, 0.05);
      L.lathe(u, -11.5 + d, [[y + 0.2 + h, 0.1], [y + 0.42 + h, 0.05], [y + 0.52 + h, 0]], 5);
      L.lathe(u, -11.5 + d, [[y + 0.35, 0.28], [y + 0.44, 0.05]], 6);
    }
  L.light(s * 54, -11.5, 13, [0.5, 0.6, 0.7]);
  // clipped lindens by the entrances, planes in two rows before the end wings
  for (const u of [72, 78, 84]) for (const v of [-6.5, -12, -17.5]) tree(L, s * u, v, 5.6, 2.1, true);
  for (let i = 0; i < 8; i++) for (const v of [-15.8, -21.4]) tree(L, s * (94 + i * 7.7), v, 7.4, 2.5, true);
  // red parasols with a table each
  for (const [u, v] of [[70, -21.5], [75, -22], [80, -21.4], [85, -22.1], [45, -19.4], [52, -20], [59, -19.5]]) {
    const h = L.ground(s * u, v);
    L.mat('metal', [150, 150, 150]);
    L.rod([s * u, v, h], [s * u, v, h + 2.6], 0.035, 5);
    L.cyl(s * u, v, 0.42, h + 0.7, h + 0.74, 8);
    for (const a of [0.6, 2.7, 4.8]) L.box(s * u + Math.cos(a) * 0.9, v + Math.sin(a) * 0.9, 0.42, 0.42, h + 0.4, h + 0.46, a, true);
    L.mat('awning', [178, 26, 34], { seed: 7, flood: 0.2 });
    L.lathe(s * u, v, [[h + 2.15, 1.5], [h + 2.3, 1.48], [h + 2.75, 0]], 8, { smooth: false });
  }
}
// box: a clipped block of leaves; otherwise a round crown
function tree(L, u, v, h, r, box) {
  const g = L.ground(u, v),
    k = rnd(),
    c = k < 0.7 ? [74 + jit(12), 96 + jit(12), 44] : [140 + jit(18), 104 + jit(14), 44];
  L.mat('wood', [92, 80, 66]);
  L.rod([u, v, g - 0.3], [u, v, g + h * 0.62], 0.13, 6, 0.08);
  L.mat('awning', c, { seed: 7 });
  const y0 = g + h * 0.42,
    y1 = g + h;
  for (let i = 0; i < 84; i++) {
    let p;
    if (box) {
      p = [jit(1), jit(1), jit(1)];
      p[i % 3] = Math.sign(p[i % 3]) * (0.86 + rnd() * 0.14);
    } else {
      const t = rnd() * 6.28319,
        z = jit(1),
        q = Math.sqrt(1 - z * z) * (0.75 + 0.25 * rnd());
      p = [Math.cos(t) * q, Math.sin(t) * q, z];
    }
    const o = [u + p[0] * r, v + p[1] * r, (y0 + y1) / 2 + (p[2] * (y1 - y0)) / 2],
      w = r * 0.42,
      f = () => [o[0] + jit(w), o[1] + jit(w), o[2] + jit(w)];
    if (i % 28 === 0) L.mat('awning', c.map((x) => x * (0.72 + 0.2 * (i / 28))), { seed: 7 });
    L.tri(f(), f(), f());
  }
}

// ---- Kevin Roche's wings on the park sides
// one sloping plane of glass across v0..v1, from (u0, y0) at its foot to (u1, y1) at its head; mirrored for the south side
function glassFace(L, s, u0, y0, u1, y1, v0, v1) {
  if (s > 0) L.quad([u0, v0, y0], [u0, v1, y0], [u1, v1, y1], [u1, v0, y1]);
  else L.quad([-u0, v1, y0], [-u0, v0, y0], [-u1, v0, y1], [-u1, v1, y1]);
}
function glassBars(L, s, u0, y0, u1, y1, v0, v1, nv, nh, r = 0.07) {
  L.mat('metal', [104, 106, 104]);
  for (let i = 0; i <= nv; i++) {
    const v = v0 + ((v1 - v0) * i) / nv;
    L.beam([s * u0, v, y0], [s * u1, v, y1], i % 5 ? r : r * 1.9);
  }
  for (let i = 0; i <= nh; i++) {
    const t = i / nh,
      u = s * (u0 + (u1 - u0) * t),
      y = y0 + (y1 - y0) * t;
    L.beam([u, v0, y], [u, v1, y], r);
  }
}
// Sackler Wing (north, the Temple of Dendur) and Rockefeller Wing (south): a leaning glass wall under a glass roof
function slopedHall(L, s) {
  const G = [[88, 30], [153, 30], [153, 104], [88, 104]].map(([u, v]) => [s * u, v]);
  L.mat('stone', LIME, { flood: 0.15 });
  L.foot(G);
  L.box(s * 153, 67, 0.9, 74, -0.3, 1.9);
  L.box(s * 120.5, 101.6, 65.4, 4.6, 0, 19.6);
  L.box(s * 120.5, 31.4, 65.4, 3.4, 0, 19.6);
  L.box(s * 104, 67, 31.5, 70, 0, 20.4);
  L.facade('glass', GLASS);
  glassFace(L, s, 142, 16, 119.5, 19.6, 33, 99.4);
  glassBars(L, s, 142, 16.05, 119.5, 19.65, 33, 99.4, 28, 6);
  if (s < 0) {
    L.facade('glass', GLASS);
    glassFace(L, s, 152.8, 1.9, 142, 16, 33, 99.4);
  }
  glassBars(L, s, 152.8, 1.95, 142, 16.05, 33, 99.4, 28, 8);
  L.mat('stone', LIME, { flood: 0.1 });
  L.mat('roof', [112, 110, 106]);
  L.flat(L.rect(s * 104, 67, 30, 68), 20.42, 'same');
}
// the hall seen through its glass: temple and gate on a platform with a pool in front
function dendur(L) {
  const T = [206, 168, 120],
    t = (f = 0.75) => L.mat('stone', T, { flood: f });
  L.mat('concrete', [128, 124, 116], { flood: 0.45 });
  L.flat(L.rect(136, 66, 33, 67), 1.7, 'same');
  L.mat('stone', [182, 172, 152], { flood: 0.75 });
  L.box(119.6, 66, 0.4, 67, 1.6, 19.5);
  L.box(136, 98.9, 33, 0.5, 1.6, 15.5);
  L.box(136, 33.5, 33, 0.5, 1.6, 15.5);
  L.mat('cable', [20, 27, 30], { flood: 0.4 });
  L.flat(L.rect(147, 66, 6, 60), 1.8, 'same');
  L.mat('stone', [150, 144, 134], { flood: 0.6 });
  L.box(133, 66, 20, 50, 1.7, 2.6);
  t();
  // temple: long axis across the hall, two columns in the porch, a roll cornice
  L.loft(L.rect(133, 77, 7, 13), 2.6, L.rect(133, 77, 6.5, 12.5), 7.4);
  L.loft(L.rect(133, 77, 6.5, 12.5), 7.4, L.rect(133, 77, 7.5, 13.5), 8.1, { roof: 'same' });
  for (const d of [-1.1, 1.1]) L.cyl(133 + d, 70.2, 0.42, 2.6, 7.2, 10, 0.5);
  // free-standing gate
  for (const d of [-1.75, 1.75]) L.loft(L.rect(133 + d, 58, 1.9, 3.4), 2.6, L.rect(133 + d * 0.95, 58, 1.7, 3), 7.6);
  L.box(133, 58, 5.1, 3, 6.6, 7.6, 0, true);
  L.loft(L.rect(133, 58, 5.1, 3), 7.6, L.rect(133, 58, 6, 3.9), 8.4, { roof: 'same' });
  L.mat('stone', [150, 118, 82], { flood: 0.5 });
  for (const v of [73, 76, 79, 82]) for (const y of [3.2, 5.2]) L.quad([136.6, v - 1.2, y], [136.6, v + 1.2, y], [136.45, v + 1.2, y + 1.6], [136.45, v - 1.2, y + 1.6]);
  L.light(156, 66, 26, [0.9, 0.7, 0.42]);
}
// American Wing (north) and Wallace Wing (south): plain limestone blocks round a glazed court
function parkCorner(L, s) {
  const lo = -2.6,
    top = 18.6,
    wall = (u, v, a, b, y1 = top) => L.box(s * u, v, a, b, lo, y1);
  L.mat('stone', LIME, { flood: 0.12 });
  wall(94, 133, 12, 58);
  wall(134.5, 133, 12, 58);
  wall(114, 113, 30, 18);
  wall(114, 161, 30, 1.4, L.ground(s * 114, 162) + 1.3);
  // shadow joints that divide the stone into tall panels
  L.mat('stone', [112, 105, 92]);
  const y0 = L.ground(s * 134, 163);
  for (const u of [88.6, 92, 95.4, 98.8, 129.7, 133, 136.3, 139.6]) L.box(s * u, 162.03, 0.22, 0.06, y0 - 3, top - 1.2);
  for (const v of [108, 115, 122, 129, 136, 143, 150, 157]) L.box(s * 140.53, v, 0.06, 0.22, lo, top - 1.2);
  L.mat('stone', PALE);
  for (const [u, v, a, b] of [[94, 133, 12.4, 58.4], [134.5, 133, 12.4, 58.4], [114, 113, 30, 18.4]]) L.box(s * u, v, a, b, top, top + 0.35, 0, true);
  // court: glass wall to the park and a glass roof leaning back
  const base = L.ground(s * 114, 162) + 1.2,
    P = (u, v, y) => [s * u, v, y],
    q = (a, b, c, d) => (s > 0 ? L.quad(a, b, c, d) : L.quad(b, a, d, c));
  L.facade('glass', GLASS);
  q(P(128.5, 161, base), P(100, 161, base), P(100, 157, 14.5), P(128.5, 157, 14.5));
  q(P(128.5, 157, 14.5), P(100, 157, 14.5), P(100, 122, 18.3), P(128.5, 122, 18.3));
  L.mat('metal', [112, 113, 110]);
  for (let i = 0; i <= 14; i++) {
    const u = 100 + (28.5 * i) / 14;
    L.beam(P(u, 161.03, base), P(u, 157.03, 14.55), 0.08);
    L.beam(P(u, 157, 14.55), P(u, 122, 18.35), 0.08);
  }
  for (const t of [0.33, 0.66, 1]) L.beam(P(100, 161 - 4 * t, base + (14.5 - base) * t), P(128.5, 161 - 4 * t, base + (14.5 - base) * t), 0.08);
  L.light(s * 114, 166, 14, [0.55, 0.45, 0.3]);
  if (s < 0) {
    // roof garden: hedges, paving and a trellis
    L.mat('concrete', [150, 146, 138]);
    L.flat(L.rect(-114, 113, 50, 17), top + 0.4, 'same');
    L.mat('awning', [58, 82, 42], { seed: 7 });
    for (const v of [105.4, 120.6]) L.box(-114, v, 48, 1, top + 0.4, top + 1.5);
    L.mat('wood', [120, 98, 74]);
    for (let i = 0; i <= 8; i++) L.beam([-134 + i * 1.5, 108, top + 3], [-134 + i * 1.5, 118, top + 3], 0.08);
    for (const u of [-134, -122]) for (const v of [108, 118]) L.beam([u, v, top], [u, v, top + 3], 0.1);
  }
}

// ---- galleries in the middle and their skylights
function lantern(L, u, v, lu, lv, y0, yw, y1, hip = 0.12) {
  const along = lu >= lv;
  L.mat('stone', [168, 162, 148]);
  L.prism(L.rect(u, v, lu, lv), y0, yw, { roof: false });
  L.facade('glass', GLASS, { seed: 20 + Math.floor(rnd() * 200) });
  along ? L.gable(u, v, lu + 0.3, lv + 0.3, yw, y1, 0, hip) : L.gable(u, v, lv + 0.3, lu + 0.3, yw, y1, Math.PI / 2, hip);
}
function skylights(L, s) {
  seed = s > 0 ? 71 : 83;
  lantern(L, s * 59.2, 14.5, 52, 9, 18.8, 19.6, 22);
  lantern(L, s * 120.4, 9, 50, 12, 18.8, 19.6, 22.6);
  for (const u of [24, 41, 58, 75]) lantern(L, s * u, 53, 10, 46, 17, 17.8, 20.6);
  for (const v of [92, 108, 124]) lantern(L, s * 53, v, 62, 9, 17, 17.8, 20.4);
  lantern(L, s * 104, 50, 9, 28, 20.3, 20.9, 23);
  lantern(L, s * 104, 83, 9, 26, 20.3, 20.9, 23);
}
function core(L, far) {
  L.mat('stone', LIME, { flood: 0.1 });
  L.prism([[-88.2, 24], [88.2, 24], [88.2, 139.4], [-88.2, 139.4]], -2.5, 17, { roof: false });
  L.mat('roof', [116, 114, 108]);
  L.flat(L.rect(0, 81.7, 176.4, 115.4), 17, 'same');
  // grand staircase and the tall hall beyond it
  L.mat('stone', LIME);
  L.box(0, 52, 17, 38, 17, 21);
  L.box(0, 90, 32, 26, 17, 20.6);
  lantern(L, 0, 52, 12, 34, 21, 21.4, 24);
  lantern(L, 0, 90, 26, 14, 20.6, 21, 23.6);
  if (far) return;
  seed = 3;
  // glazed sculpture courts between the wings on the park side
  for (const s of [-1, 1]) {
    const a = s > 0 ? [80, 139.4] : [-36, 139.4],
      b = s > 0 ? [36, 139.4] : [-80, 139.4],
      F = line(L, a, b),
      g = L.ground(s * 58, 140);
    L.mat('stone', PALE, { flood: 0.12 });
    F.box(F.l / 2, F.l + 1, 0, 0.3, g - 2, g + 1.2);
    F.box(F.l / 2, F.l + 1, 0, 0.5, 15.2, 16.2, true);
    for (let i = 0; i <= 6; i++) F.box((F.l * i) / 6, 1, 0, 0.4, g, 15.2);
    L.facade('glass', GLASS);
    for (let i = 0; i < 6; i++) F.box((F.l * (i + 0.5)) / 6, F.l / 6 - 1, 0, 0.12, g + 1.2, 15.2);
  }
  // plant on the roof
  for (let i = 0; i < 16; i++) {
    const s = i % 2 ? 1 : -1;
    L.mat('metal', [140 + jit(14), 140 + jit(14), 136]);
    L.box(s * (16 + rnd() * 70), i < 8 ? 82 + jit(3) : 133 + jit(2.5), 2 + rnd() * 3, 2 + rnd() * 2, 17, 18.4 + rnd() * 1.6);
  }
}
// Lehman Wing: a square turned on its corner, its court under a glass pyramid
function lehman(L, full) {
  const P = [[29, 139], [29, 157.6], [5.5, 181], [-5.5, 181], [-29, 157.6], [-29, 139]],
    top = 13.2;
  L.mat('stone', LIME, { flood: 0.15 });
  L.prism(P, 0, top, { roof: false });
  L.mat('roof', [124, 121, 114]);
  L.flat(P, top, 'same');
  const c = [0, 156],
    A = L.ring(...c, 20, 4),
    B = L.ring(...c, 3, 4);
  L.mat('stone', PALE);
  if (full) {
    // coping, and the slot of windows low in each wall
    const O = [[29.2, 157.7], [5.6, 181.2], [-5.6, 181.2], [-29.2, 157.7]];
    for (let i = 0; i < 3; i++) {
      const F = line(L, O[i], O[i + 1]);
      L.mat('stone', PALE, { flood: 0.15 });
      F.box(F.l / 2, F.l + 0.2, -0.6, 0.05, top, top + 0.7);
      L.mat('stone', [112, 105, 92]);
      for (let k = 1; k * 4.7 < F.l - 1; k++) F.box(k * 4.7, 0.22, -0.2, -0.09, 0, top - 1);
      L.mat('glow', [92, 70, 42]);
      if (F.l > 20) F.box(F.l / 2, F.l * 0.6, -0.2, -0.06, 9.6, 11.2, true);
    }
  }
  L.mat('stone', PALE);
  L.prism(L.ring(...c, 20.5, 4), top, top + 1, { roof: 'same' });
  L.mat('cable', [112, 128, 132], { flood: 0.9 });
  L.loft(A, top + 1, B, 22.4, { roof: 'same' });
  if (!full) return;
  L.mat('metal', [128, 130, 126]);
  for (let i = 0; i < 4; i++) {
    const a = A[i], b = A[(i + 1) % 4], d = B[i], e = B[(i + 1) % 4],
      m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    L.beam([...a, top + 1], [...d, 22.4], 0.16);
    for (let k = 1; k < 10; k++) L.beam([...m(a, b, k / 10), top + 1.03], [...m(d, e, k / 10), 22.43], 0.06);
    for (let k = 1; k <= 7; k++) L.beam([...m(a, d, k / 7), top + 1.03 + (8.4 * k) / 7], [...m(b, e, k / 7), top + 1.03 + (8.4 * k) / 7], 0.06);
  }
}

// ---- Cleopatra's Needle: red granite, 21 m, about 1450 BC
function needle(L) {
  const [u, v] = NEEDLE,
    g = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => L.ground(u + 10 * Math.cos(i * 0.785), v + 10 * Math.sin(i * 0.785)))) + 0.12,
    oct = (r) => L.ring(u, v, r, 8, 0.3927);
  seed = 51;
  // paved octagon with a kerb, reached by steps from the museum side
  L.mat('stone', [134, 130, 122]);
  L.foot(oct(10.6), g);
  L.flat(oct(10.6), g, 'same');
  L.mat('stone', [108, 104, 98]);
  L.loft(oct(7.6), g + 0.03, oct(7.2), g + 0.03);
  L.loft(oct(10.6), g + 0.03, oct(10.2), g + 0.03);
  const low = L.ground(u, v - 14);
  L.mat('stone', [150, 145, 135]);
  if (g - low > 0.2) L.stairs([u, v - 9.8 - Math.max(1, (g - low) * 2.4)], [u, v - 9.7], 4, low - 0.05, g);
  // stepped base and pedestal
  let y = g;
  L.mat('stone', [176, 168, 152], { flood: 0.3 });
  for (const [w, h] of [[6.6, 0.42], [5.5, 0.42], [4.4, 0.45]]) {
    L.box(u, v, w, w, y, y + h);
    y += h;
  }
  L.mat('stone', [160, 132, 118], { flood: 0.35 });
  L.box(u, v, 3.05, 3.05, y, y + 0.25);
  L.box(u, v, 2.75, 2.75, y + 0.25, y + 2.05);
  y += 2.05;
  // bronze crabs under the corners
  const y0 = y + 0.36,
    h = 18.6,
    w0 = 1.18,
    w1 = 0.8;
  L.mat('metal', [104, 84, 54]);
  L.box(u, v, 1.5, 1.5, y, y0);
  for (const a of [0.785, 2.356, 3.927, 5.498]) {
    const cx = u + Math.cos(a) * 1.52,
      cv = v + Math.sin(a) * 1.52;
    L.lathe(cx, cv, [[y + 0.04, 0.22], [y + 0.16, 0.4], [y + 0.3, 0.36], [y + 0.42, 0]], 8);
    for (const d of [-1.9, -1.2, -0.5, 0.5, 1.2, 1.9]) {
      const l = Math.abs(d) < 1 ? 0.62 : 0.55,
        q = [cx + Math.cos(a + d) * l, cv + Math.sin(a + d) * l];
      L.beam([cx, cv, y + 0.2], [...q, y + 0.24], 0.045);
      L.beam([...q, y + 0.24], [q[0] + Math.cos(a) * 0.1, q[1] + Math.sin(a) * 0.1, y + 0.03], 0.045);
    }
  }
  // shaft and pyramidion
  const R = [186, 138, 116];
  L.mat('stone', R, { flood: 0.4 });
  L.loft(L.rect(u, v, w0 * 2, w0 * 2), y0, L.rect(u, v, w1 * 2, w1 * 2), y0 + h, { roof: 'same' });
  L.flat(L.rect(u, v, w0 * 2, w0 * 2), y0, 'same', true);
  L.loft(L.rect(u, v, w1 * 2, w1 * 2), y0 + h, L.rect(u, v, 0.06, 0.06), y0 + h + 2.4);
  // three columns of signs on each face, worn away towards the foot on two sides
  L.mat('stone', [128, 88, 72], { flood: 0.3 });
  for (let f = 0; f < 4; f++) {
    const c = Math.cos(f * 1.5708), s = Math.sin(f * 1.5708),
      p = (a, t) => {
        const d = w0 + (w1 - w0) * t + 0.025;
        return [u + c * d - s * a, v + s * d + c * a, y0 + h * t];
      },
      from = f > 1 ? 0.34 : 0.09;
    for (const col of [-1, 0, 1])
      for (let t = from; t < 0.96; t += 0.034) {
        const k = w0 + (w1 - w0) * t,
          o = col * k * 0.56,
          one = (a, w, q, z) => L.quad(p(o + a - w, t + q), p(o + a + w, t + q), p(o + a + w, t + q + z), p(o + a - w, t + q + z)),
          r = rnd();
        if (r < 0.35) {
          one(0, 0.16, 0.003, 0.005);
          one(0, 0.16, 0.015, 0.005);
        } else if (r < 0.65) {
          one(-0.09, 0.045, 0.002, 0.024);
          one(0.08, 0.06, 0.008, 0.012);
        } else if (r < 0.85) one(0, 0.09, 0.004, 0.02);
        else {
          one(0, 0.035, 0.001, 0.026);
          one(0, 0.13, 0.017, 0.004);
        }
      }
  }
  // railing round the base, benches and small flowering trees round the terrace
  L.mat('bars', [38, 40, 40]);
  L.prism(oct(5.7), g, g + 1.05, { roof: false });
  L.mat('metal', [38, 40, 40]);
  oct(5.7).forEach((p, i, a) => {
    L.beam([...p, g + 1.08], [...a[(i + 1) % 8], g + 1.08], 0.035);
    L.beam([...p, g], [...p, g + 1.3], 0.05);
  });
  for (let i = 0; i < 8; i++) {
    const a = i * 0.7854,
      c = Math.cos(a), s = Math.sin(a),
      at = (r) => [u + c * r, v + s * r];
    if (i !== 6) {
      L.mat('wood', [112, 92, 68]);
      L.box(...at(8.9), 0.5, 3, g + 0.4, g + 0.48, a, true);
      L.box(...at(9.2), 0.08, 3, g + 0.6, g + 0.95, a, true);
      L.mat('concrete', [120, 118, 112]);
      for (const d of [-1.2, 1.2]) L.box(u + c * 8.95 - s * d, v + s * 8.95 + c * d, 0.5, 0.14, g, g + 0.4, a);
    }
    for (const d of i === 6 ? [-0.34, 0.34] : [0.2]) tree(L, u + Math.cos(a + d) * 13.4, v + Math.sin(a + d) * 13.4, 4.3 + jit(0.6), 2.1, false);
  }
  for (const d of [-1, 1]) {
    L.mat('metal', [40, 42, 42]);
    L.rod([u + d * 2.7, v - 9.4, g], [u + d * 2.7, v - 9.4, g + 3.2], 0.06, 6);
    L.mat('glow', [255, 200, 120]);
    L.ball(u + d * 2.7, v - 9.4, g + 3.4, 0.2, 8);
    L.bead(u + d * 2.7, v - 9.4, g + 3.4);
    L.light(u + d * 2.7, v - 9.4, 9, [0.9, 0.66, 0.36]);
  }
}
