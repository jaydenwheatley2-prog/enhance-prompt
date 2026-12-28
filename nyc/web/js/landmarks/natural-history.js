// American Museum of Natural History with the Rose Center, and the San Remo and the Dakota down Central Park West.
// u runs north along Central Park West, v runs west towards Columbus Avenue. The park side is -v, 77th Street is -u.
// Outlines come from the map data; storey heights and the finer details are fitted to them.
const MUSEUM = [[-68, -93], [-39, -91], [-39, -87], [17, -87], [17, -101], [55, -101], [55, -93], [65, -93], [65, -87], [112, -87], [117, -65], [117, -19], [113, 50], [96, 84], [60, 70], [46, 86], [33, 94], [18, 105], [-39, 106], [-60, 109], [-67, 117], [-74, 110], [-66, 85], [-62, 36], [-73, 30], [-68, 9], [-73, -12], [-62, -30], [-66, -85]];
const SANREMO = [[-364.5, -112.8], [-303, -112.8], [-303, -70.9], [-320.5, -70.9], [-320.5, -74.1], [-328.8, -74.1], [-328.8, -86.9], [-320, -86.9], [-320, -96.2], [-347.7, -96.2], [-347.7, -87.5], [-338.4, -87.5], [-338.4, -71.4], [-346.7, -71.4], [-346.7, -67.7], [-364.5, -67.7]];
const DAK = [-526.5, -463.3, -113.5, -52]; // u from, to, v from, to
const GRANITE = [222, 210, 197],
  PINK = [176, 146, 128],
  PINKTRIM = [138, 104, 90],
  CREAM = [212, 194, 160],
  LIME = [208, 198, 176],
  BUFF = [196, 170, 124],
  SAND = [156, 138, 108],
  COPPER = [112, 138, 124],
  BRONZE = [92, 72, 46],
  IRON = [34, 36, 38];
const map = ([u, v]) => [2180 + u * Math.cos(1.066) - v * Math.sin(1.066), 7889 + u * Math.sin(1.066) + v * Math.cos(1.066)];
const about = (u, v, r) => [[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]].map(map);

let rs = 1;
const rnd = () => ((rs = (rs * 16807) % 2147483647), rs / 2147483647);

// a stretch of wall seen from outside, a on the left. p(s, o): s along it, o outwards
function frame(a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l;
  return { a, b, l, rot: Math.atan2(y, x), p: (s, o = 0, h) => (h === undefined ? [a[0] + x * s + y * o, a[1] + y * s - x * o] : [a[0] + x * s + y * o, a[1] + y * s - x * o, h]) };
}
const fquad = (L, f, s0, s1, o, y0, y1) => L.quad(f.p(s0, o, y0), f.p(s1, o, y0), f.p(s1, o, y1), f.p(s0, o, y1));
// a block standing against a wall; its back is left out unless it stands free
function fbox(L, f, s0, s1, o0, o1, y0, y1, bottom) {
  if (o0 >= 2) return L.box(...f.p((s0 + s1) / 2, (o0 + o1) / 2), s1 - s0, o1 - o0, y0, y1, f.rot, bottom);
  fquad(L, f, s0, s1, o1, y0, y1);
  L.quad(f.p(s0, o0, y0), f.p(s0, o1, y0), f.p(s0, o1, y1), f.p(s0, o0, y1));
  L.quad(f.p(s1, o1, y0), f.p(s1, o0, y0), f.p(s1, o0, y1), f.p(s1, o1, y1));
  L.quad(f.p(s0, o1, y1), f.p(s1, o1, y1), f.p(s1, o0, y1), f.p(s0, o0, y1));
  if (bottom) L.quad(f.p(s0, o0, y0), f.p(s1, o0, y0), f.p(s1, o1, y0), f.p(s0, o1, y0));
  return L;
}
// row of brackets under a cornice: front, two sides and the underside
function brackets(L, f, s0, s1, gap, o0, o1, w, y0, y1) {
  const n = Math.round((s1 - s0) / gap);
  for (let i = 0; i < n; i++) {
    const a = s0 + ((i + 0.5) * (s1 - s0)) / n - w / 2,
      b = a + w;
    fquad(L, f, a, b, o1, y0, y1);
    L.quad(f.p(a, o0, y0), f.p(a, o1, y0), f.p(a, o1, y1), f.p(a, o0, y1));
    L.quad(f.p(b, o1, y0), f.p(b, o0, y0), f.p(b, o0, y1), f.p(b, o1, y1));
    L.quad(f.p(a, o0, y0), f.p(b, o0, y0), f.p(b, o1, y0), f.p(a, o1, y0));
  }
}
const oblong = (l, y0, y1) => [[0, y0], [l, y0], [l, y1], [0, y1]];
// window glass: some rooms with blinds that light up at night, the rest dark and a little shiny
const lamplit = (L, rgb = [122, 108, 88], flood = 1) => L.mat('metal', rgb, { flood, tint: 'warm' });
const pane = (L, lit = 0.3) => {
  const r = rnd();
  if (r < lit) lamplit(L, [[122, 108, 88], [104, 94, 80], [134, 112, 82]][(r * 1000) % 3 | 0]);
  else L.mat('metal', [36, 41, 46]);
};
const rail = (L, f, s0, s1, o, y, street) => {
  if (street) {
    L.mat('bars', IRON, { base: y, top: y + 1 });
    fquad(L, f, s0, s1, o, y, y + 1);
    return;
  }
  // high up, two flat bars read better than pickets too fine to draw
  L.mat('metal', IRON);
  fquad(L, f, s0, s1, o, y + 0.88, y + 1);
  fquad(L, f, s0, s1, o, y + 0.4, y + 0.48);
};
// moulding round the top of an arch: its face and outer edge
function hood(L, f, c, y, r0, r1, o, d, n = 6) {
  const q = (r, i, k) => f.p(c + r * Math.cos((i / n) * Math.PI), k, y + r * Math.sin((i / n) * Math.PI));
  for (let i = 0; i < n; i++) {
    L.quad(q(r0, i, o), q(r1, i, o), q(r1, i + 1, o), q(r0, i + 1, o));
    L.quad(q(r1, i, o), q(r1, i, o - d), q(r1, i + 1, o - d), q(r1, i + 1, o));
  }
}
// half ring of stone with an inner edge too: ribs in a vault
function archBand(L, f, c, y, r0, r1, o, d, n = 10) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push([c + r1 * Math.cos((i / n) * Math.PI), y + r1 * Math.sin((i / n) * Math.PI)]);
  for (let i = n; i >= 0; i--) out.push([c + r0 * Math.cos((i / n) * Math.PI), y + r0 * Math.sin((i / n) * Math.PI)]);
  L.slab(f.p(0, o), f.p(f.l, o), d, out, [], { back: false });
}
// wall with a regular grid of square-headed windows set back in it. cols: [centre, width], rows: [sill, head]
function grid(L, f, s0, s1, y0, y1, cols, rows, wall, o = {}) {
  const off = o.off || 0,
    d = o.d || 0.35;
  wall();
  L.B.base = 0;
  L.B.top = y1;
  let y = y0;
  for (const [a, b] of rows) {
    fquad(L, f, s0, s1, off, y, a);
    let s = s0;
    for (const [c, w] of cols) {
      fquad(L, f, s, c - w / 2, off, a, b);
      s = c + w / 2;
    }
    fquad(L, f, s, s1, off, a, b);
    y = b;
  }
  fquad(L, f, s0, s1, off, y, y1);
  for (const [a, b] of rows)
    for (const [c, w] of cols) {
      const l = c - w / 2,
        r = c + w / 2,
        i = off - d;
      wall();
      L.quad(f.p(l, off, a), f.p(l, i, a), f.p(l, i, b), f.p(l, off, b));
      L.quad(f.p(r, i, a), f.p(r, off, a), f.p(r, off, b), f.p(r, i, b));
      L.quad(f.p(l, off, a), f.p(r, off, a), f.p(r, i, a), f.p(l, i, a));
      L.quad(f.p(l, i, b), f.p(r, i, b), f.p(r, off, b), f.p(l, off, b));
      pane(L, o.lit);
      fquad(L, f, l, r, i, a, b);
      if (o.trim) {
        L.mat('trim', IRON);
        fquad(L, f, l, r, i + 0.05, (a + b) / 2 - 0.04, (a + b) / 2 + 0.05);
        L.mat('stone', o.trim);
        fquad(L, f, l - 0.2, r + 0.2, off + 0.06, b, b + 0.38);
        fquad(L, f, l - 0.15, r + 0.15, off + 0.08, a - 0.22, a);
      }
    }
}

landmark({
  name: 'American Museum of Natural History',
  at: [2180, 7889],
  yaw: 1.066,
  clear: [about(0, 0, 6), about(-336, -84, 7), about(-494.5, -83, 8)],
  ground: 27.3,
  top: 122,
  look: 14,
  range: 1700,
  build(L) {
    rs = 77;
    memorial(L);
    museumBody(L);
    seventySeventh(L);
    gilder(L);
    rose(L);
    sanRemo(L);
    dakota(L);
  },
  far(L) {
    const cone = (u, v, r, y0, y1, y2) => {
      L.mat('stone', PINK);
      L.cyl(u, v, r, 0, y1, 8, r, false);
      L.mat('slate', [90, 80, 76], { seed: 201 });
      L.lathe(u, v, [[y1, r * 1.1], [y2, 0]], 8);
    };
    L.facade('civic', GRANITE).prism(L.rect(36, -81, 37, 38), 0, 31).prism(L.rect(37, -74, 149, 26), 0, 24.5);
    L.facade('brick', [150, 128, 108]).prism(L.rect(10, 10, 92, 150), 0, 21).prism(L.rect(35, 88, 50, 34), 0, 30);
    L.facade('civic', PINK).prism(L.rect(-51, 9, 23, 196), 0, 25.5).prism(L.rect(-16, 95, 50, 21), 0, 25.5);
    L.mat('slate', [90, 80, 76], { seed: 201 });
    L.gable(-51, 9, 196, 23, 25.5, 35, Math.PI / 2, 0.1);
    for (const [u, v, r] of [[-68, -93, 7], [-68, 110.4, 7], [-68.6, 30.6, 5], [-68.6, -12.4, 5]]) cone(u, v, r, 0, 30, 46);
    L.mat('trim', [236, 240, 246], { flood: 0.42, tint: 'cool' }).ball(102.5, -42, 15.7, 13.4, 12);
    const c = L.rect(102.5, -42, 29, 29);
    L.mat('steel', [170, 180, 190]).flat(c, 30, 'same');
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const a = c[i], b = c[(i + 1) % 4], t = k / 4, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      L.beam([...q, 0], [...q, 30], 0.15);
    }
    L.facade('brownstone', CREAM, { seed: 180 }).prism(SANREMO, 0, 50, { base: 0 }).prism(L.rect(-333.7, -103, 57, 15), 50, 57, { base: 0 });
    for (const u of [-354, -313.5]) {
      L.facade('brownstone', CREAM, { seed: 180, flood: 0.1 }).prism(L.rect(u, -101.5, 16.5, 18), 50, 91, { base: 0 });
      L.mat('stone', LIME, { flood: 0.27, tint: 'warm' });
      L.box(u, -101.5, 11, 12, 91, 98);
      L.cyl(u, -101.5, 4.6, 98, 110, 8);
      L.mat('copper', COPPER).lathe(u, -101.5, [[110, 3.2], [114, 2.4], [118, 1], [122, 0]], 8);
    }
    const [u0, u1, v0, v1] = DAK, U = (u0 + u1) / 2, V = (v0 + v1) / 2;
    L.facade('brownstone', BUFF, { seed: 60 }).prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0, 31);
    L.mat('slate', [80, 80, 84], { seed: 28 });
    for (const [u, v, r, l] of [[u0 + 8.7, V, Math.PI / 2, 34], [u1 - 8.7, V, Math.PI / 2, 34], [U, v0 + 8.7, 0, 34], [U, v1 - 8.7, 0, 34]]) L.gable(u, v, l, 17.5, 31, 45, r);
    for (const u of [u0 + 7.5, u1 - 7.5]) for (const v of [v0 + 7.5, v1 - 7.5]) L.loft(L.rect(u, v, 15, 15), 31, L.rect(u, v, 4, 4), 49, { roof: 'same' });
  },
});

// ---------- Theodore Roosevelt Memorial: the triumphal arch on Central Park West ----------
function memorial(L) {
  const C = 35.7,
    F = 2.2, // terrace level
    f = frame([17.4, -100.5], [54.5, -100.5]),
    m = C - 17.4,
    st = () => L.mat('stone', GRANITE, { flood: 0.22 });
  st();
  L.box(C, -98.6, 43.6, 11.2, -0.8, F);
  L.stairs([C, -112.6], [C, -104.2], 38, 0.05, F, 13);
  for (const k of [-1, 1]) {
    // cheek blocks, then the long terrace walls in front of the wings
    L.box(C + k * 20.4, -108.2, 2.8, 8.8, -0.8, F + 0.5);
    L.box(C + k * 20.4, -108.2, 3.2, 9.2, F + 0.5, F + 0.85, 0, true);
    L.box(C + k * 34.4, -95.9, 25.2, 17, -0.8, F - 0.3);
    L.box(C + k * 34.4, -104.6, 25.2, 0.7, -0.8, F + 0.7);
    L.box(C + k * 34.4, -104.6, 25.4, 1, F + 0.7, F + 0.95, 0, true);
    for (let i = 0; i < 3; i++) L.box(C + k * (26.5 + i * 8), -105, 5.6, 0.2, 0.7, F + 0.2);
  }
  // wall with the great arch, barrel vault behind it
  L.slab(f.a, f.b, 7.6, [[0, 1], [f.l, 1], [f.l, 21], [0, 21]], [L.opening(m, 11.2, 1.8, 19.8, 'round', 20)], { back: false });
  const sp = 19.8 - 5.6;
  for (let i = 0; i < 4; i++) archBand(L, f, m, sp, 5.32, 5.62, -0.7 - i * 1.75, 0.45, 12);
  for (let i = 1; i < 10; i++) {
    const t = (i / 10) * Math.PI;
    L.beam(f.p(m + 5.5 * Math.cos(t), -0.5, sp + 5.5 * Math.sin(t)), f.p(m + 5.5 * Math.cos(t), -7, sp + 5.5 * Math.sin(t)), 0.16);
  }
  hood(L, f, m, sp, 5.6, 6.5, 0.16, 0.2, 20);
  hood(L, f, m, sp, 6.5, 6.75, 0.28, 0.3, 20);
  L.slab(f.p(0, 0.5), f.p(f.l, 0.5), 0.6, [[m - 0.6, 19.4], [m + 0.6, 19.4], [m + 0.85, 21], [m - 0.85, 21]]);
  for (const k of [-1, 1]) L.box(C + k * 5.55, -96.9, 0.5, 7.5, sp - 0.7, sp, 0, true);
  // bronze and glass screen at the back of the vault
  lamplit(L, [128, 104, 72]);
  L.slab(f.p(0, -7), f.p(f.l, -7), 0, L.opening(m, 11.4, F, 19.9, 'round', 20), [], { back: false });
  L.mat('metal', BRONZE, { flood: 0.3 });
  for (let i = -3; i <= 3; i++) fbox(L, f, m + i * 1.6 - 0.09, m + i * 1.6 + 0.09, -7, -6.75, F, sp + Math.sqrt(31.3 - (i * 1.6) ** 2));
  for (const y of [9.4, 11.8, sp, 16.8]) fbox(L, f, m - 5.6, m + 5.6, -7, -6.7, y, y + 0.16, true);
  fbox(L, f, m - 5.6, m + 5.6, -7, -6.4, 7, 8, true);
  for (const k of [-1, 0, 1]) for (const e of [-1, 1]) fbox(L, f, m + k * 3.6 + e * 0.95 - 0.12, m + k * 3.6 + e * 0.95 + 0.12, -7, -6.6, F, 7);
  st();
  for (const k of [-1, 1]) L.column(C + k * 1.8, -94.1, 0.45, F, 7, 10);
  L.light(C, -98, 12, [0.9, 0.66, 0.36]).light(C, -110, 16, [0.5, 0.42, 0.3]);
  // side niches with low reliefs
  for (const k of [-1, 1]) {
    const c = m + k * 11.5;
    fbox(L, f, c - 1.7, c + 1.7, 0, 0.12, 15, 18.4);
    L.slab(f.p(0, 0.14), f.p(f.l, 0.14), 0.14, [[c - 1.9, 6], [c + 1.9, 6], [c + 1.9, 14], [c - 1.9, 14]], [[[c - 1.4, 6.6], [c + 1.4, 6.6], [c + 1.4, 13.4], [c - 1.4, 13.4]]], { back: false });
  }
  // four giant Ionic columns on pedestals, each with a statue over it
  const flute = (r, u) => Array.from({ length: 40 }, (_, i) => [u + Math.cos(i * 0.15708) * r * (i % 2 ? 0.93 : 1), -102 + Math.sin(i * 0.15708) * r * (i % 2 ? 0.93 : 1)]);
  [20.45, 28, 43.4, 50.95].forEach((u, i) => {
    L.mat('stone', GRANITE, { flood: 0.35 });
    L.box(u, -101.7, 3.7, 3.4, F, F + 0.7);
    L.box(u, -101.7, 3.2, 3, F + 0.7, 5.9);
    L.box(u, -101.7, 3.6, 3.3, 5.9, 6.4, 0, true);
    L.box(u, -102, 2.5, 2.5, 6.4, 6.75);
    L.lathe(u, -102, [[6.75, 1.22], [6.95, 1.28], [7.15, 1.04], [7.5, 0.95]], 16);
    L.loft(flute(0.92, u), 7.5, flute(0.9, u), 11.5).loft(flute(0.9, u), 11.5, flute(0.77, u), 19.5);
    L.lathe(u, -102, [[19.5, 0.8], [19.7, 0.9], [19.95, 1.05]], 16);
    for (const k of [-1, 1]) {
      const ring = Array.from({ length: 12 }, (_, j) => [1 + k * 0.98 + 0.46 * Math.cos(j * 0.5236), 19.85 + 0.46 * Math.sin(j * 0.5236)]);
      L.slab([u - 1, -103.02], [u + 1, -103.02], 2.04, ring);
    }
    L.box(u, -102, 1.96, 1.9, 19.85, 20.25, 0, true);
    L.box(u, -102, 2.3, 2.2, 20.25, 20.8, 0, true);
    // entablature breaking forward over the column
    L.box(u, -102, 2.2, 2.5, 20.8, 22, 0, true);
    L.box(u, -102, 2.1, 2.4, 22, 23);
    L.box(u, -102.1, 3, 3.1, 23, 23.45, 0, true);
    L.box(u, -102.2, 3.4, 3.5, 23.45, 24, 0, true);
    statue(L, u, -102.1, 24, i);
  });
  st();
  L.box(C, -97, 37.4, 7.9, 20.8, 22, 0, true);
  L.box(C, -97, 37.2, 7.7, 22, 23);
  L.box(C, -97, 38, 8.6, 23, 23.45, 0, true);
  L.box(C, -97, 38.8, 9.4, 23.45, 24, 0, true);
  brackets(L, f, 0, f.l, 1.05, 0.5, 0.75, 0.5, 22.65, 23);
  // attic and the hall behind it
  L.box(C, -77.4, 37, 31, -0.8, 24);
  L.prism(L.rect(C, -81.2, 37, 38.4), 24, 30, { roof: false });
  L.box(C, -81.2, 37.8, 39.2, 30, 30.5, 0, true);
  L.box(C, -81.2, 38.4, 39.8, 30.5, 31, 0, true);
  for (const u of [20.45, 28, 43.4, 50.95]) L.box(u, -100.6, 2.5, 0.6, 24, 30);
  L.mat('concrete', [176, 170, 160]).flat(L.rect(C, -81.2, 37.4, 38.8), 31.05, 'same').box(C, -78, 24, 30, 31, 33);
  L.mat('trim', [84, 72, 58]);
  const say = (s, y, h, v) => L.text(s, [C - L.textWidth(s, h) / 2, v, y], 0, h, h * 0.055);
  say('TRUTH KNOWLEDGE VISION', 22.22, 0.52, -101);
  say('STATE OF NEW YORK MEMORIAL TO', 27.9, 0.44, -100.45);
  say('THEODORE ROOSEVELT', 26, 0.8, -100.45);
}
function statue(L, u, v, y, i) {
  L.mat('stone', [214, 204, 190], { flood: 0.45 });
  L.box(u, v, 1.6, 1.5, y, y + 0.35);
  y += 0.35;
  // coat to the knee, boots, shoulders, head and hat
  for (const k of [-1, 1]) L.rod([u + k * 0.26, v, y], [u + k * 0.2, v, y + 1.3], 0.21, 7, 0.24);
  L.lathe(u, v, [[y + 1, 0.56], [y + 1.9, 0.45], [y + 2.6, 0.55], [y + 2.95, 0.5], [y + 3.1, 0.2], [y + 3.3, 0.17]], 10);
  L.ball(u, v - 0.03, y + 3.5, 0.27, 8);
  if (i !== 1) L.lathe(u, v, [[y + 3.62, 0.42], [y + 3.66, 0.27], [y + 3.9, 0.22], [y + 3.92, 0]], 8);
  L.rod([u - 0.52, v, y + 2.8], [u - 0.7, v - 0.2, y + 2], 0.16, 6);
  L.rod([u - 0.7, v - 0.2, y + 2], [u - 0.45, v - 0.6, y + 1.75], 0.14, 6);
  L.rod([u + 0.52, v, y + 2.8], [u + 0.72, v - 0.15, y + 2.05], 0.16, 6);
  L.rod([u + 0.72, v - 0.15, y + 2.05], [u + 0.4, v - 0.55, y + 2.3], 0.14, 6);
  if (i !== 1) L.rod([u - 0.5, v - 0.62, y], [u - 0.42, v - 0.6, y + 3.1], 0.07, 5);
  else L.box(u + 0.35, v - 0.6, 0.55, 0.12, y + 2.2, y + 2.75);
}

// ---------- the park-front wings and the blocks round the courtyards ----------
function museumBody(L) {
  const wing = (a, b, deep, n) => {
    const f = frame(a, b),
      cell = f.l / n,
      q = [f.p(0), f.p(f.l), f.p(f.l, -deep), f.p(0, -deep)];
    L.facade('civic', GRANITE).prism(q, -0.8, 20.9, { base: 0, top: 30 });
    L.mat('stone', GRANITE);
    fbox(L, f, -0.05, f.l + 0.05, 0, 0.35, -0.8, 1.2);
    fbox(L, f, -0.05, f.l + 0.05, 0, 0.3, 5.7, 6.5, true);
    for (let i = 0; i <= n; i++) {
      const s = Math.max(0.6, Math.min(f.l - 0.6, i * cell));
      fbox(L, f, s - 0.6, s + 0.6, 0, 0.35, 6.5, 20);
      fbox(L, f, s - 0.75, s + 0.75, 0, 0.5, 19.4, 20, true);
    }
    fbox(L, f, -0.2, f.l + 0.2, -deep, 0.45, 20, 22, true);
    fbox(L, f, -0.5, f.l + 0.5, -deep, 0.95, 22, 22.6, true);
    fbox(L, f, 0, f.l, -1, 0, 22.6, 24.4);
  };
  wing([-39.2, -87.3], [7.4, -87.3], 24, 11);
  wing([64.7, -87.4], [111.6, -87.4], 24, 11);
  // the short links beside the memorial, with a tall arched window each
  for (const [a, b, v] of [[7.3, 17.5, -92.7], [54.4, 64.8, -93.4]]) {
    const f = frame([a, v], [b, v]);
    L.mat('stone', GRANITE);
    const o = L.opening(f.l / 2, 3.6, 4, 13, 'round', 10);
    L.slab(f.a, f.b, 0.8, oblong(f.l, -0.8, 21), [o], { back: false });
    pane(L, 1);
    L.slab(f.p(0, -0.6), f.p(f.l, -0.6), 0, o, [], { back: false });
    L.mat('stone', GRANITE);
    L.prism([f.p(0, -0.8), f.p(f.l, -0.8), f.p(f.l, -30), f.p(0, -30)], -0.8, 21);
    hood(L, f, f.l / 2, 11.2, 1.8, 2.3, 0.12, 0.14, 10);
    fbox(L, f, -0.1, f.l + 0.1, -1, 0.5, 21, 22.4, true);
  }
  const tan = [158, 134, 112];
  L.facade('civic', GRANITE).prism(L.rect(36, -44, 38, 36), -0.5, 23, { base: 0 });
  L.facade('brick', tan, { seed: 20 }).prism(L.rect(9, 10, 100, 21), -1, 24, { base: 0, roof: false });
  L.mat('slate', [0, 0, 0], { seed: 207 }).gable(9, 10, 100, 21.6, 24, 31, 0, 0.1);
  L.facade('brick', [172, 150, 126], { seed: 90 });
  L.prism(L.rect(-16, -42, 47, 34), -1, 19, { base: 0 }).prism(L.rect(38, 45, 40, 48), -1, 22, { base: 0 }).prism(L.rect(-16, 48, 46, 36), -1, 17, { base: 0 });
  L.facade('blank', [186, 176, 164]).prism([[58, 50], [98.8, 49.8], [98.9, 69.5], [103, 69.5], [103, 60.8], [98.9, 60.8], [98.9, 75.7], [96.2, 84.5], [69.8, 84.4], [66.9, 69], [58, 69]].filter((_, i) => i < 3 || i > 5), -1.2, 15, { base: 0 });
  // plant on the roofs
  L.mat('metal', [138, 142, 144]);
  for (const [u, v, a, b, y] of [[-10, -45, 12, 8, 19], [34, 50, 10, 14, 22], [28, 40, 6, 5, 22], [-20, 52, 14, 9, 17], [36, -44, 16, 12, 23], [88, -74, 14, 9, 20.9], [80, 66, 10, 8, 15]]) L.box(u, v, a, b, y, y + 3);
  // Ross Terrace beside the glass cube
  L.mat('stone', [176, 172, 166]);
  L.prism([[60, -19], [114.5, -19.2], [114.4, -10.2], [112.6, -10.2], [112.5, 4.6], [113.7, 4.6], [113.2, 50], [60, 50]], -1.2, 4.6, { base: 0 });
  L.mat('concrete', [84, 104, 66]);
  for (let i = 0; i < 4; i++) L.box(78 + i * 8, 40 - i * 3, 4.6, 14, 4.6, 5.2);
  const g = frame([113.6, 5], [113.1, 50]);
  rail(L, g, 0, g.l, -0.3, 4.6);
  L.mat('stone', GRANITE).prism([[111.5, -82], [117.4, -82], [117.3, -74.6], [111.5, -74.6]], -0.8, 9);
}

// ---------- the pink-brown Romanesque front on 77th Street ----------
const E = 25.5; // eaves
const pk = (L) => L.mat('stone', PINK);
const pt = (L) => L.mat('stone', PINKTRIM);
const tiles = (L) => L.mat('slate', [0, 0, 0], { seed: 201 });
function roman(L, a, b, n, up = 0, ends = 0) {
  const f = frame(a, b),
    cell = f.l / n,
    h = [],
    W = Math.min(cell * 0.6, 3.1),
    e = E + up;
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * cell;
    h.push(L.opening(c, W * 0.8, 1.5, 4.3, 'segment', 2), L.opening(c, W * 0.86, 6.7, 10.3, 'flat'), L.opening(c, W, 12.1, 20, 'round', 6));
    for (const k of [-1, 1]) h.push(L.opening(c + k * cell * 0.17, cell * 0.2, 21.9, 24.2, 'round', 3));
  }
  pk(L);
  L.slab(f.a, f.b, 0.7, oblong(f.l, -1.4, e), h, { back: false, base: 0 });
  const g0 = f.p(0, -0.55),
    g1 = f.p(f.l, -0.55);
  h.forEach((r, i) => {
    pane(L, i % 5 > 2 ? 0.15 : 0.35);
    L.slab(g0, g1, 0, r, [], { back: false });
  });
  // piers between the bays, hoods, stone bars in the tall windows
  pk(L);
  for (let i = ends; i <= n - ends; i++) {
    const s = Math.max(0.45, Math.min(f.l - 0.45, i * cell));
    fbox(L, f, s - 0.45, s + 0.45, 0, 0.4, -1.4, 20.6);
  }
  pt(L);
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * cell;
    hood(L, f, c, 20 - W / 2, W / 2, W / 2 + 0.5, 0.14, 0.16);
    fbox(L, f, c - W / 2, c + W / 2, -0.55, -0.2, 15.4, 16.2, true);
    fquad(L, f, c - 0.12, c + 0.12, -0.3, 12.1, 19.9);
    fquad(L, f, c - W * 0.43 - 0.2, c + W * 0.43 + 0.2, 0.08, 10.3, 10.9);
  }
  fbox(L, f, 0, f.l, 0, 0.55, -1.4, 1);
  fbox(L, f, 0, f.l, 0, 0.5, 5.3, 5.8, true);
  fbox(L, f, 0, f.l, 0, 0.3, 11.3, 11.7, true);
  fbox(L, f, 0, f.l, 0, 0.5, 20.6, 21.1, true);
  fbox(L, f, 0, f.l, -0.6, 0.9, e - 0.6, e + 0.15, true);
  brackets(L, f, 0, f.l, 2.1, 0, 0.7, 0.6, e - 1.25, e - 0.6);
  return f;
}
function dormer(L, f, s, o, y, w, h, deep, wall, roof) {
  wall(L);
  fbox(L, f, s - w / 2, s + w / 2, o - deep, o, y, y + h);
  L.slab(f.p(s - w / 2, o), f.p(s + w / 2, o), 0.3, [[0, y + h], [w, y + h], [w / 2, y + h + w * 0.75]], [], { back: false });
  pane(L, 0.4);
  fquad(L, f, s - w * 0.3, s + w * 0.3, o + 0.04, y + 0.5, y + h - 0.1);
  roof(L);
  L.gable(...f.p(s, o - deep / 2 - 0.05), deep, w + 0.5, y + h - 0.15, y + h + w * 0.75 + 0.05, f.rot + Math.PI / 2);
}
function roundTower(L, u, v, r, a0, a1, eave, tip) {
  // only the faces that stand clear of the building get windows
  const n = Math.round((r * 6.283) / 2.75),
    P = L.ring(u, v, r, n);
  for (let i = 0; i < n; i++) {
    const mid = (((i + 0.5) / n) * 360) % 360,
      f = frame(P[i], P[(i + 1) % n]),
      open = a0 < a1 ? mid > a0 && mid < a1 : mid > a0 || mid < a1;
    pk(L);
    if (!open) {
      fquad(L, f, 0, f.l, 0, 18, eave);
      continue;
    }
    const c = f.l / 2,
      h = [[1.8, 4.2, 'flat'], [6.7, 10.2, 'flat'], [12.2, 20, 'round'], [22.2, 24.4, 'flat'], [eave - 3.6, eave - 1, 'round']].map(([p, q, k]) => L.opening(c, q > eave - 2 ? f.l * 0.62 : 1.15, p, q, k, 4));
    L.slab(f.a, f.b, 0.5, oblong(f.l, -1.4, eave), h, { back: false, base: 0 });
    for (const q of h) {
      pane(L, 0.3);
      L.slab(f.p(0, -0.4), f.p(f.l, -0.4), 0, q, [], { back: false });
    }
  }
  pt(L);
  for (const [y, h, o] of [[-1.4, 2.4, 0.5], [5.3, 0.5, 0.4], [11.3, 0.4, 0.25], [20.6, 0.5, 0.45], [eave - 4.6, 0.6, 0.6]]) L.lathe(u, v, [[y, r + o], [y + h, r + o], [y + h + 0.12, r - 0.1]], n);
  L.lathe(u, v, [[eave - 0.9, r], [eave, r + 0.9], [eave + 0.4, r + 0.9], [eave + 0.45, r]], n);
  // bell-cast cone with a finial
  const H = tip - eave;
  tiles(L);
  L.lathe(u, v, [[eave + 0.3, r + 1.1], [eave + H * 0.1, r * 0.93], [eave + H * 0.45, r * 0.52], [eave + H * 0.92, 0.22]], n);
  L.mat('copper', COPPER);
  L.rod([u, v, eave + H * 0.88], [u, v, tip + 1.6], 0.16, 6, 0.05);
  L.ball(u, v, tip - H * 0.05, 0.5, 8);
}
function seventySeventh(L) {
  // long range, its end pavilions and the return along both avenues
  roman(L, [-62.6, 103.4], [-62.6, 84], 0 + 4);
  roman(L, [-66.6, 103.6], [-66.6, 85], 4, 2);
  roman(L, [-62.6, 85], [-62.6, 35], 10, 0, 1);
  roman(L, [-62.6, -17], [-62.6, -67], 10, 0, 1);
  roman(L, [-66.8, -67], [-66.8, -86], 4, 2);
  roman(L, [-61, -91.3], [-39.1, -91.3], 5);
  roman(L, [-39, 109.2], [-61, 109.2], 5);
  roman(L, [9, 105.6], [-39, 105.6], 10);
  const HP = Math.PI / 2;
  // sides of the projecting parts, and plain walls to the courts
  pk(L);
  for (const [v, k] of [[85, -1], [-67, 1]]) {
    const q = k < 0 ? [[-62.6, v], [-66.6, v]] : [[-66.8, v], [-62.6, v]];
    L.slab(q[1], q[0], 0.3, oblong(4.2, -1.4, E + 2), [], {});
  }
  L.facade('brick', [168, 128, 106], { seed: 30 });
  L.prism(L.rect(-50.9, 9, 22.4, 196), -1.2, E - 0.05, { base: 0, roof: false }).prism(L.rect(-15.5, 95, 48, 20.4), -1.2, E - 0.05, { base: 0, roof: false }).prism(L.rect(-49.7, -83, 21.6, 15), -1.2, E - 0.05, { base: 0, roof: false });
  tiles(L);
  L.gable(-51, 9, 198, 24.2, E, 35, HP, 0.12);
  L.gable(-15, 95.4, 50, 22.4, E, 34.5, 0, 0.1);
  L.gable(-52, -80.5, 27, 22.6, E, 34.4, 0, 0.8);
  L.gable(-52, 98.4, 27, 22.6, E, 34.4, 0, 0.8);
  L.gable(-59, -76.5, 20.5, 17, E + 2, 37, HP, 0.7);
  L.gable(-59, 94.3, 20, 17, E + 2, 37, HP, 0.7);
  const S = frame([-62.6, 110], [-62.6, -92]);
  for (let i = 0; i < 10; i++) for (const c of [60, -42]) dormer(L, S, 110 - (c + (i - 4.5) * 4.9), -1.6, E + 0.4, 2.1, 2.2, 5, pk, tiles);
  const W = frame([9, 105.6], [-39, 105.6]);
  for (let i = 0; i < 6; i++) dormer(L, W, 4 + i * 8, -1.4, E + 0.4, 2.4, 2.4, 5, pk, tiles);
  L.mat('brick', [150, 92, 74]);
  for (const [u, v] of [[-51, 70], [-51, 48], [-51, -30], [-51, -56], [-15, 95], [-30, 95]]) {
    L.box(u + 2, v, 1.4, 2.6, 30, 38);
    L.box(u + 2, v, 1.8, 3, 38, 38.5, 0, true);
  }
  roundTower(L, -68, -93, 7.1, 100, 30, 30.5, 47);
  roundTower(L, -67.4, 110.5, 7.2, 340, 260, 30.5, 47);
  roundTower(L, -68.4, 30.6, 5.3, 80, 290, 31, 44);
  roundTower(L, -68.4, -12.4, 5.3, 70, 280, 31, 44);
  // centre block between its two towers
  roman(L, [-68.6, 25.6], [-68.6, -7.4], 7, 3);
  tiles(L);
  L.gable(-57.5, 9.1, 37, 23.4, E + 3, 40, HP, 0.55);
  const c = frame([-68.6, 25.6], [-68.6, -7.4]);
  dormer(L, c, c.l / 2, -0.6, E + 3, 5.4, 4, 7, pk, tiles);
  for (const k of [-1, 1]) dormer(L, c, c.l / 2 + k * 9, -1.4, E + 3.3, 2.6, 2.6, 5, pk, tiles);
  entrance(L);
}
// the carriage arch, the terrace over it and the stair that widens as it comes down to 77th Street
function entrance(L) {
  const V = 9.1,
    T = 5.6,
    u0 = -69.2,
    u1 = -78,
    lo = -1.1;
  pk(L);
  // two arched side walls let the carriages through, the front carries the stair
  for (const [a, b] of [[[u1, V - 11], [u0, V - 11]], [[u0, V + 11], [u1, V + 11]]]) {
    L.slab(a, b, 1.2, oblong(8.8, lo, T), [L.opening(4.4, 5.6, lo + 0.02, 4.4, 'round', 12)]);
    hood(L, frame(a, b), 4.4, 1.6, 2.8, 3.4, 0.12, 0.14, 12);
  }
  L.box(u1 + 0.6, V, 1.2, 22, lo, T);
  L.box((u0 + u1) / 2, V, 8.8, 22, T - 0.5, T, 0, true);
  // little arcade across the front, either side of the stair
  L.mat('metal', [30, 30, 32]);
  const f = frame([u1, V + 11], [u1, V - 11]);
  for (const s of [1.7, 20.3]) L.slab(f.p(0, 0.03), f.p(f.l, 0.03), 0, L.opening(s, 1.8, 0.2, 3.8, 'round', 8), [], { back: false });
  const n = 34,
    half = (t) => 7.2 + 5.6 * t * t; // t = 1 at the street
  L.mat('stone', [188, 150, 130]);
  for (let i = 0; i < n; i++) {
    const t = 1 - i / n,
      u = u1 - t * 14.5;
    L.box((u + u1) / 2, V, u1 - u, half(t) * 2, lo + 0.2 + ((T - lo - 0.2) * i) / n, lo + 0.2 + ((T - lo - 0.2) * (i + 1)) / n);
  }
  pt(L);
  for (const k of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const t = i / 8,
        w = (i + 1) / 8,
        y = (q) => T + 0.9 - (T - lo - 0.4) * q,
        a = [u1 - t * 14.5, V + k * (half(t) + 0.4)],
        b = [u1 - w * 14.5, V + k * (half(w) + 0.4)],
        P = (q, d, h) => [q[0], q[1] + k * d, h];
      const [A, B] = k > 0 ? [a, b] : [b, a],
        [ya, yb] = k > 0 ? [y(t), y(w)] : [y(w), y(t)];
      L.quad(P(A, 0.4, lo - 0.3), P(B, 0.4, lo - 0.3), P(B, 0.4, yb), P(A, 0.4, ya));
      L.quad(P(B, -0.4, lo - 0.3), P(A, -0.4, lo - 0.3), P(A, -0.4, ya), P(B, -0.4, yb));
      if (k > 0) L.quad(P(A, 0.4, ya), P(B, 0.4, yb), P(B, -0.4, yb), P(A, -0.4, ya));
      else L.quad(P(A, -0.4, ya), P(B, -0.4, yb), P(B, 0.4, yb), P(A, 0.4, ya));
    }
  for (const k of [-1, 1]) {
    const v = V + k * 13.2;
    pt(L);
    L.box(u1 - 14.8, v, 1.6, 1.6, lo - 0.3, 1.5);
    L.mat('metal', IRON).rod([u1 - 14.8, v, 1.5], [u1 - 14.8, v, 4], 0.09, 6);
    L.mat('glow', [255, 200, 120]).ball(u1 - 14.8, v, 4.3, 0.32, 8);
    L.light(u1 - 14.8, v, 9).bead(u1 - 14.8, v, 4.3);
    pt(L);
    fbox(L, f, k < 0 ? 0 : 18.6, k < 0 ? 3.4 : 22, -0.6, 0, T, T + 1);
    L.box((u0 + u1) / 2, V + k * 10.8, 8.8, 0.5, T, T + 1);
  }
  // three doors at the head of the stair
  const d = frame([-69.05, V + 6], [-69.05, V - 6]);
  for (const s of [2, 6, 10]) {
    lamplit(L);
    L.slab(d.p(0, 0.12), d.p(12, 0.12), 0, L.opening(s, 2.3, T, 10, 'round', 8), [], { back: false });
    pt(L);
    hood(L, d, s, 8.85, 1.12, 1.6, 0.25, 0.3, 8);
    for (const k of [-1, 1]) fbox(L, d, s + k * 1.4 - 0.25, s + k * 1.4 + 0.25, 0, 0.25, T, 8.85);
  }
  L.light(-72, V, 10);
}

// ---------- Gilder Center on Columbus Avenue: flowing pink granite with cave-like windows ----------
function gilder(L) {
  const P = [[62.8, 69], [59.6, 71.6], [58, 77], [52.4, 85.4], [46.7, 86.4], [38.8, 84.6], [35.8, 85.8], [33.3, 90.4], [32, 96.7], [27.3, 99.4], [23.3, 105], [18, 105.4], [9.1, 103.6]],
    H = 31,
    // the wall swells and draws in from floor to floor
    lean = (i, k) => Math.sin(i * 0.9 + k * 1.3) * 0.32 - (k === 0 ? 0.6 : 0),
    // the same line with its corners eased
    R = P.flatMap((p, i) => (i === 0 || i === P.length - 1 ? [p] : [P[i - 1], P[i + 1]].map((q) => [p[0] + (q[0] - p[0]) * 0.17, p[1] + (q[1] - p[1]) * 0.17]))),
    at = (i, k) => {
      const a = R[Math.max(0, i - 1)],
        b = R[Math.min(R.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        o = i === 0 || i === R.length - 1 ? 0 : lean(i, k);
      return [R[i][0] + ((b[1] - a[1]) / l) * o, R[i][1] - ((b[0] - a[0]) / l) * o];
    },
    Y = [-1.2, 5, 11, 17, 23, 28, H];
  const body = () => L.mat('stone', [206, 172, 156]);
  body();
  for (let k = 0; k + 1 < Y.length; k++)
    for (let i = 0; i + 1 < R.length; i++) L.quad([...at(i, k), Y[k]], [...at(i + 1, k), Y[k]], [...at(i + 1, k + 1), Y[k + 1]], [...at(i, k + 1), Y[k + 1]]);
  L.flat([...R.map((_, i) => at(i, 6)), [9.1, 70], [62.8, 66]], H, [150, 146, 140]);
  L.prism([[9.1, 70], [62.8, 66], [62.8, 69], [9.1, 103.6]], -1.2, H - 0.1, { base: 0, roof: false });
  // windows: rounded pebbles of different sizes, some two floors high
  const pebble = (c, y, w, h) => Array.from({ length: 14 }, (_, i) => {
    const t = (i / 14) * 6.2832, q = (z) => Math.sign(z) * Math.abs(z) ** 0.6;
    return [c + (w / 2) * q(Math.cos(t)), y + (h / 2) * q(Math.sin(t))];
  });
  for (const [i, c, y, w, h] of [[1, 0.5, 8, 3.4, 4], [1, 0.5, 20, 3.2, 6], [2, 0.5, 14, 6.4, 7], [2, 0.5, 24.5, 5.4, 4.4], [2, 0.5, 4, 6, 4.6], [3, 0.5, 20.5, 3.8, 5], [3, 0.5, 8.5, 3.6, 4.4], [4, 0.5, 14.5, 5.6, 6], [4, 0.45, 25, 4.8, 3.6], [6, 0.5, 21, 3.6, 9], [7, 0.5, 22, 4.6, 8], [8, 0.5, 14, 3.8, 6], [8, 0.5, 25, 3.6, 4], [9, 0.5, 19, 4.6, 6], [9, 0.5, 7.5, 4.4, 4.6], [10, 0.5, 13, 3.4, 5], [11, 0.5, 21, 6, 6], [11, 0.5, 8, 6.4, 5]]) {
    const f = frame(P[i], P[i + 1]),
      r = pebble(f.l * c, y, Math.min(w, f.l * 0.72), h);
    L.mat('stone', [226, 198, 184]);
    L.slab(f.p(0, 0.62), f.p(f.l, 0.62), 1.1, pebble(f.l * c, y, Math.min(w, f.l * 0.72) + 0.7, h + 0.7), [r], { back: false });
    pane(L, 0.6);
    L.slab(f.p(0, 0.42), f.p(f.l, 0.42), 0, r, [], { back: false });
  }
  // the entrance: a tall glass mouth in the fold of the wall
  const f = frame([39, 85.6], [32.6, 94.4]);
  L.mat('stone', [226, 198, 184]);
  L.slab(f.p(0, 1), f.p(f.l, 1), 1.6, L.opening(f.l / 2, 9.8, -1, 14.4, 'round', 12), [L.opening(f.l / 2, 8.6, -0.9, 13.6, 'round', 12)], { back: false });
  lamplit(L).slab(f.p(0, 0.4), f.p(f.l, 0.4), 0, L.opening(f.l / 2, 8.7, -1, 13.7, 'round', 12), [], { back: false });
  L.mat('metal', IRON);
  for (const s of [-2.6, 0, 2.6]) fbox(L, f, f.l / 2 + s - 0.08, f.l / 2 + s + 0.08, 0.4, 0.6, -1, 11.5);
  for (const y of [2.6, 6, 9.4]) fbox(L, f, f.l / 2 - 4.3, f.l / 2 + 4.3, 0.4, 0.58, y, y + 0.14, true);
  L.light(33, 99, 14, [0.8, 0.62, 0.4]);
}

// ---------- Rose Center for Earth and Space: a white sphere in a cube of clear glass ----------
function rose(L) {
  const U = 102.5,
    V = -42,
    h = 14.5, // half of the 29 m cube
    y0 = 1,
    y1 = y0 + 2 * h,
    Y = y0 + h + 0.1,
    R = 13.5,
    blue = [0.16, 0.36, 1];
  // granite plinth, low side wings, the solid wall the cube leans on
  L.mat('stone', [150, 150, 152]);
  L.prism(L.rect(U, V, 2 * h + 1, 2 * h + 1), -0.9, y0 - 0.04, { base: 0 });
  L.stairs([U + h + 3.2, V], [U + h + 0.5, V], 20, 0, y0 - 0.04, 6);
  for (const [a, b] of [[-65, V - h - 0.5], [V + h + 0.5, -19.3]]) {
    L.prism([[88, a], [116.9, a], [116.9, b], [88, b]], -0.9, 5.4, { base: 0 });
    L.box(102.5, (a + b) / 2, 29.4, b - a + 0.4, 5.4, 5.8, 0, true);
    L.mat('metal', [92, 106, 126], { flood: 1, tint: 'blue' }).box(116.95, (a + b) / 2, 0.06, b - a - 2, 1.6, 4.2);
    L.mat('metal', [130, 136, 142]);
    for (let i = 0; i < 4; i++) L.box(117, a + 1 + (i * (b - a - 2)) / 3, 0.2, 0.12, 1.6, 4.2);
    L.mat('stone', [150, 150, 152]);
  }
  L.mat('concrete', [196, 200, 206], { flood: 0.5, tint: 'blue' });
  L.box(U - h - 0.4, V, 0.8, 2 * h, -0.9, y1);
  L.flat(L.rect(U, V, 2 * h - 0.2, 2 * h - 0.2), y0, 'same');
  // the sphere, its panel joints, and the slim legs
  L.mat('trim', [238, 241, 246], { flood: 0.42, tint: 'cool' });
  L.lathe(U, V, Array.from({ length: 19 }, (_, i) => [Y - R * Math.cos((i / 18) * Math.PI), R * Math.sin((i / 18) * Math.PI)]), 36);
  L.mat('trim', [168, 176, 188], { flood: 0.35, tint: 'cool' });
  for (let i = 2; i < 17; i += 2) {
    const t = (i / 18) * Math.PI, w = i === 8 ? 0.012 : 0.004, r = R + 0.03;
    L.lathe(U, V, [[Y - r * Math.cos(t - w), r * Math.sin(t - w)], [Y - r * Math.cos(t + w), r * Math.sin(t + w)]], 36);
  }
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * 6.28319, r = R + 0.03,
      q = (t, s) => [U + r * Math.sin(t) * Math.cos(a) - s * Math.sin(a), V + r * Math.sin(t) * Math.sin(a) + s * Math.cos(a), Y - r * Math.cos(t)];
    for (let i = 2; i < 16; i++) {
      const t0 = (i / 18) * Math.PI, t1 = ((i + 1) / 18) * Math.PI;
      L.quad(q(t0, -0.045), q(t0, 0.045), q(t1, 0.045), q(t1, -0.045));
    }
  }
  L.mat('steel', [214, 220, 228], { flood: 0.4, tint: 'cool' });
  for (let k = 0; k < 6; k++) {
    const a = ((k + 0.5) / 6) * 6.28319, c = Math.cos(a), s = Math.sin(a), t = 0.86;
    L.rod([U + c * 11.6, V + s * 11.6, y0], [U + c * R * Math.cos(t), V + s * R * Math.cos(t), Y - R * Math.sin(t) + 0.2], 0.24, 8);
    L.rod([U + c * 11.6, V + s * 11.6, y0], [U + c * R * Math.cos(0.45), V + s * R * Math.cos(0.45), Y - R * Math.sin(0.45)], 0.14, 6);
  }
  // glass: fine frames on three sides, stiffened by tubes and rods inside; the glass itself is left clear
  const c = L.rect(U, V, 2 * h, 2 * h),
    sides = [frame(c[1], c[2]), frame(c[0], c[1]), frame(c[2], c[3])];
  for (const f of sides) {
    L.mat('steel', [196, 206, 216], { flood: 0.35, tint: 'blue' });
    for (let i = 0; i <= 12; i++) {
      const s = (i / 12) * f.l, w = i % 12 ? (i % 3 ? 0.028 : 0.05) : 0.13;
      L.beam(f.p(s, 0, y0), f.p(s, 0, y1), w);
    }
    for (let i = 1; i <= 12; i++) L.beam(f.p(0, 0, y0 + (i / 12) * 29), f.p(f.l, 0, y0 + (i / 12) * 29), i % 12 ? 0.028 : 0.14);
    for (const s of [0.08, 0.92]) {
      const m = s * f.l;
      L.rod(f.p(m, -0.75, y0), f.p(m, -0.75, y1), 0.1, 6);
      for (let i = 2; i < 12; i += 2) L.beam(f.p(m, 0, y0 + (i / 12) * 29), f.p(m, -0.75, y0 + (i / 12) * 29), 0.03);
    }
  }
  L.mat('concrete', [178, 184, 192], { flood: 0.4, tint: 'blue' });
  L.box(U, V, 2 * h + 0.3, 2 * h + 0.3, y1, y1 + 0.45, 0, true);
  L.mat('concrete', [164, 170, 176]).flat(L.rect(U, V, 2 * h, 2 * h), y1 + 0.5, 'same');
  // walkway round the sphere, and the ramp winding down from it
  const yw = 7.6, rw = 11.9, n = 28;
  L.mat('trim', [206, 212, 220], { flood: 0.4, tint: 'blue' });
  L.lathe(U, V, [[yw - 0.3, rw], [yw - 0.3, 14.2], [yw, 14.2], [yw, rw], [yw - 0.3, rw]], 28, { smooth: false });
  L.mat('trim', [150, 172, 215], { flood: 1, tint: 'blue' }).lathe(U, V, [[yw - 0.2, 14.23], [yw - 0.1, 14.23]], 28);
  L.mat('trim', [206, 212, 220], { flood: 0.4, tint: 'blue' });
  for (let i = 0; i < n; i++) {
    const g = (k) => [2.2 + (k / n) * 5.2, yw - ((yw - y0) * k) / n],
      [a, ya] = g(i),
      [b, yb] = g(i + 1),
      q = (r, t, y) => [U + r * Math.cos(t), V + r * Math.sin(t), y];
    L.quad(q(9.6, a, ya), q(11.4, a, ya), q(11.4, b, yb), q(9.6, b, yb));
    L.quad(q(9.6, b, yb - 0.25), q(11.4, b, yb - 0.25), q(11.4, a, ya - 0.25), q(9.6, a, ya - 0.25));
    L.quad(q(11.4, a, ya - 0.25), q(11.4, b, yb - 0.25), q(11.4, b, yb + 0.9), q(11.4, a, ya + 0.9));
  }
  // blue uplights along the glass
  L.mat('trim', [170, 190, 225], { flood: 1, tint: 'blue' });
  for (const f of sides) fbox(L, f, 0.6, f.l - 0.6, -0.5, -0.36, y0, y0 + 0.12);
  L.box(U - h + 0.12, V, 0.12, 2 * h - 1, y1 - 0.4, y1 - 0.28);
  // way in
  L.mat('metal', [120, 128, 136]);
  const d = sides[0];
  for (const s of [-4.8, -1.6, 1.6, 4.8]) fbox(L, d, d.l / 2 + s - 0.1, d.l / 2 + s + 0.1, 0, 0.35, y0, 4);
  fbox(L, d, d.l / 2 - 5, d.l / 2 + 5, 0, 1.8, 4, 4.25, true);
  L.light(U, V, 24, blue).light(U + 24, V, 22, [0.1, 0.24, 0.7]);
}

// ---------- the San Remo: a seventeen-storey base and two towers crowned by round temples ----------
function sanRemo(L) {
  const Q = SANREMO,
    fl = 3.35,
    U = -333.75;
  const brick = (o = {}) => L.facade('brownstone', CREAM, { seed: 180, ...o });
  L.facade('brownstone', LIME, { seed: 180 }).prism(Q, -0.6, fl * 3, { base: 0, top: 60, roof: false });
  brick().prism(Q, fl * 3, fl * 14, { base: 0, top: 70 });
  // terraces: the top floors of the base step back
  brick().prism(L.rect(U, -103.2, 59, 15), fl * 14, fl * 16, { base: 0 }).prism(L.rect(U, -103, 55, 13), fl * 16, fl * 17, { base: 0 });
  for (const u of [-355.2, -311.8]) brick().prism(L.rect(u, -84, 14, 24), fl * 14, fl * 16, { base: 0 });
  L.mat('stone', LIME);
  const F = frame([-364.5, -112.8], [-303, -112.8]),
    N = frame([-303, -112.8], [-303, -70.9]),
    S = frame([-364.5, -67.7], [-364.5, -112.8]);
  for (const f of [F, N, S]) {
    fbox(L, f, -0.1, f.l + 0.1, 0, 0.35, -0.6, 1);
    fbox(L, f, -0.3, f.l + 0.3, 0, 0.4, fl * 3 - 0.2, fl * 3 + 0.4, true);
    fbox(L, f, -0.2, f.l + 0.2, 0, 0.25, fl * 4 - 0.1, fl * 4 + 0.15, true);
    fbox(L, f, -0.4, f.l + 0.4, -0.3, 0.6, fl * 14 - 0.4, fl * 14 + 0.3, true);
    // balustrade with posts
        fquad(L, f, 0, f.l, 0.2, fl * 14 + 0.3, fl * 14 + 1.3);
    L.mat('stone', LIME);
    const n = Math.round(f.l / 6);
    for (let i = 0; i <= n; i++) fbox(L, f, (i * f.l) / n - 0.3, (i * f.l) / n + 0.3, -0.05, 0.4, fl * 14 + 0.3, fl * 14 + 1.6);
  }
  // quoins, window bays framed in stone, balconies on the park front
  for (const s of [0.45, 21.4, 40.1, 61.05]) fbox(L, F, s - 0.45, s + 0.45, 0, 0.14, fl * 3, fl * 14 - 0.4);
  for (const s of [10.5, 51])
    for (const y of [fl * 5, fl * 11]) {
      L.mat('stone', LIME);
      fbox(L, F, s - 3.2, s + 3.2, 0, 1.1, y - 0.35, y, true);
      for (const k of [-2.6, 2.6]) fbox(L, F, s + k - 0.2, s + k + 0.2, 0, 0.8, y - 1.1, y - 0.35, true);
      rail(L, F, s - 3.2, s + 3.2, 1.05, y);
    }
  // two doorways with awnings
  for (const s of [12, 49.5]) {
    L.mat('stone', [220, 212, 194]);
    fbox(L, F, s - 2.6, s - 1.6, 0, 0.6, 0, 5.4);
    fbox(L, F, s + 1.6, s + 2.6, 0, 0.6, 0, 5.4);
    fbox(L, F, s - 3, s + 3, 0, 0.9, 5.4, 6.4, true);
    lamplit(L);
    fquad(L, F, s - 1.6, s + 1.6, 0.15, 0, 4.6);
    L.mat('metal', BRONZE);
    for (const k of [-1.5, 0, 1.5]) fbox(L, F, s + k - 0.07, s + k + 0.07, 0.15, 0.25, 0, 4.6);
    fbox(L, F, s - 1.6, s + 1.6, 0.15, 0.25, 3, 3.15);
    L.mat('awning', [30, 58, 44]);
    L.gable(...F.p(s, 2.5), 3.8, 2.6, 2.9, 3.5, F.rot + Math.PI / 2);
    L.mat('metal', BRONZE);
    for (const k of [-1.2, 1.2]) L.rod(F.p(s + k, 4.2, 0), F.p(s + k, 4.2, 2.95), 0.04, 5);
    L.light(...F.p(s, 2.5), 7);
  }
  for (const u of [-354, -313.5]) remoTower(L, u, -101.5, fl);
}
function remoTower(L, u, v, fl) {
  const y0 = fl * 14,
    y1 = fl * 27,
    st = (f = 0.2) => L.mat('stone', [220, 208, 182], { flood: f, tint: 'warm' });
  L.facade('brownstone', CREAM, { seed: 180, flood: 0.08 }).prism(L.rect(u, v, 16.6, 18.4), y0, y1, { base: 0 });
  st(0.12);
  for (const a of [-1, 1]) for (const b of [-1, 1]) L.box(u + a * 7.95, v + b * 8.85, 1, 1, y0, y1 - 1);
  for (const y of [fl * 17, fl * 25]) L.box(u, v, 17.2, 19, y - 0.2, y + 0.3, 0, true);
  // stone frames round the two top floors, each face
  const c = L.rect(u, v, 16.6, 18.4);
  for (let i = 0; i < 4; i++) {
    const f = frame(c[i], c[(i + 1) % 4]);
    st(0.14);
    for (const s of [0.3, 0.5, 0.7]) for (const k of [-1, 1]) fbox(L, f, f.l * s + k * 1.05 - 0.2, f.l * s + k * 1.05 + 0.2, 0, 0.3, fl * 25 + 0.3, y1 - 0.9);
    fbox(L, f, f.l / 2 - 3, f.l / 2 + 3, 0, 1, fl * 18 - 0.3, fl * 18, true);
    rail(L, f, f.l / 2 - 3, f.l / 2 + 3, 0.95, fl * 18);
  }
  // cornice and roof balustrade
  st();
  L.box(u, v, 17.4, 19.2, y1 - 0.9, y1 - 0.2, 0, true);
  L.box(u, v, 18.4, 20.2, y1 - 0.2, y1 + 0.4, 0, true);
  const b = L.rect(u, v, 17.2, 19);
  for (let i = 0; i < 4; i++) {
    const f = frame(b[i], b[(i + 1) % 4]);
    st(0.16);
    fquad(L, f, 0, f.l, 0, y1 + 0.4, y1 + 1.4);
    L.box(...f.p(0), 1.2, 1.2, y1 + 0.4, y1 + 1.8);
    L.lathe(...f.p(0), [[y1 + 1.8, 0.25], [y1 + 2.3, 0.6], [y1 + 2.9, 0.5], [y1 + 3.4, 0.15], [y1 + 4.2, 0]], 8);
  }
  // square stage: corner piers, round-headed windows, broken pediments with scrolls
  const a0 = y1 + 0.4,
    a1 = a0 + 7;
  st();
  L.box(u, v, 10.4, 11.2, a0, a1);
  L.box(u, v, 11.4, 12.2, a1 - 0.5, a1 + 0.2, 0, true);
  const q = L.rect(u, v, 10.4, 11.2);
  for (let i = 0; i < 4; i++) {
    const f = frame(q[i], q[(i + 1) % 4]),
      m = f.l / 2;
    lamplit(L, [134, 112, 82]).slab(f.p(0, 0.05), f.p(f.l, 0.05), 0, L.opening(m, 1.9, a0 + 0.6, a0 + 4.8, 'round', 8), [], { back: false });
    st(0.26);
    hood(L, f, m, a0 + 3.85, 0.92, 1.4, 0.25, 0.3, 8);
    for (const k of [-1, 1]) {
      fbox(L, f, m + k * 2.2 - 0.45, m + k * 2.2 + 0.45, 0, 0.7, a0, a0 + 5.2);
      fbox(L, f, m + k * 4.5 - 0.5, m + k * 4.5 + 0.5, 0, 0.45, a0, a1 - 0.5);
      // half pediment
      L.slab(f.p(m, 0.9), f.p(f.l, 0.9), 0.9, [[k * 0.7, a0 + 7.2], [k * 0.8, a0 + 6.6], [k * 3.2, a0 + 5.2], [k * 3.2, a0 + 5.9], [k * 1.2, a0 + 7.4]]);
    }
    fbox(L, f, m - 3, m + 3, 0, 0.8, a0 + 5, a0 + 5.3, true);
    // big scroll standing on each corner
    const g = Math.atan2(q[i][1] - v, q[i][0] - u),
      w = [Math.cos(g), Math.sin(g)],
      p = (r) => [u + w[0] * r, v + w[1] * r];
    L.slab(p(4.6), p(7.5), 0.6, [[0, a1 + 0.2], [2.5, a1 + 0.2], [2.4, a1 + 0.9], [1.4, a1 + 1.4], [0.8, a1 + 3.2], [0, a1 + 3.4]]);
  }
  // round temple after the monument of Lysicrates, floodlit
  const t0 = a1 + 0.2,
    t1 = t0 + 1.6,
    t2 = t1 + 8.2;
  st(0.24);
  L.cyl(u, v, 5.2, t0, t0 + 0.9, 20);
  L.cyl(u, v, 4.8, t0 + 0.9, t1, 20);
  st(0.52); // the drum is lit from behind the columns, so they stand out against it
  L.cyl(u, v, 3.1, t1, t2, 16, 3.1, false);
  st(0.2);
  for (let i = 0; i < 12; i++) {
    const g = (i / 12) * 6.28319,
      x = u + Math.cos(g) * 4.1,
      y = v + Math.sin(g) * 4.1;
    L.box(x, y, 0.95, 0.95, t1, t1 + 0.35, g);
    L.lathe(x, y, [[t1 + 0.35, 0.4], [t2 - 0.9, 0.34], [t2 - 0.1, 0.56]], 8);
  }
  L.lathe(u, v, [[t2, 3], [t2, 4.75], [t2 + 0.8, 4.75], [t2 + 0.8, 4.65], [t2 + 1.3, 4.65], [t2 + 1.35, 5.3], [t2 + 1.8, 5.4], [t2 + 1.85, 3.9]], 16, { smooth: false });
  for (let i = 0; i < 12; i++) {
    const g = (i / 12) * 6.28319;
    L.lathe(u + Math.cos(g) * 4.7, v + Math.sin(g) * 4.7, [[t2 + 1.8, 0.35], [t2 + 2.9, 0]], 4);
  }
  // copper roof and lantern
  const r = t2 + 1.8;
  L.mat('copper', COPPER);
  L.lathe(u, v, [[r, 4], [r + 0.8, 3.5], [r + 2, 2.2], [r + 2.5, 1.7]], 16);
  L.lathe(u, v, [[r + 2.5, 1.9], [r + 2.8, 1.9]], 12);
  L.mat('glow', [255, 196, 110]).cyl(u, v, 0.85, r + 2.8, r + 5, 8);
  L.mat('copper', COPPER);
  for (let i = 0; i < 8; i++) {
    const g = (i / 8) * 6.28319;
    L.rod([u + Math.cos(g) * 1.35, v + Math.sin(g) * 1.35, r + 2.8], [u + Math.cos(g) * 1.35, v + Math.sin(g) * 1.35, r + 5], 0.16, 5);
  }
  L.lathe(u, v, [[r + 4.9, 1.75], [r + 5.3, 1.75], [r + 6, 1.35], [r + 7, 0.7], [r + 7.5, 0.25], [122, 0.05]], 12);
  L.bead(u, v, r + 3.9);
}

// ---------- the Dakota, 1884: yellow brick, sandstone, and a skyline of gables ----------
function dakota(L) {
  const [u0, u1, v0, v1] = DAK,
    EA = 30.6,
    P = 14.6, // corner pavilions
    brick = () => L.mat('brick', BUFF),
    sand = () => L.mat('stone', SAND),
    slate = () => L.mat('slate', [0, 0, 0], { seed: 28 }),
    low = [[1.7, 4.2]],
    rows = [[6, 8.7], [10.3, 12.9], [14.6, 17.1], [18.8, 21.2], [23, 25.3], [27, 29.1]];
  const S = frame([u0, v1], [u0, v0]),
    Ea = frame([u0, v0], [u1, v0]),
    N = frame([u1, v0], [u1, v1]),
    W = frame([u1, v1], [u0, v1]);
  const part = (f, s0, s1, off, cols, trim = SAND) => {
    grid(L, f, s0, s1, -0.8, 5.1, cols, low, sand, { off, lit: 0.45 });
    grid(L, f, s0, s1, 5.1, EA, cols, rows, brick, { off, trim, lit: 0.42 });
  };
  const spread = (s0, s1, n, w) => Array.from({ length: n }, (_, i) => [s0 + ((i + 0.5) * (s1 - s0)) / n, w]);
  for (const f of [S, Ea, N]) {
    const m = f.l / 2,
      G = 4.4, // half of the centre bay
      gate = f === S;
    part(f, P, m - G, 0, spread(P + 0.4, m - G - 0.2, 4, 1.3));
    part(f, m + G, f.l - P, 0, spread(m + G + 0.2, f.l - P - 0.4, 4, 1.3));
    for (const a of [-0.6, f.l - P]) {
      const c = a + (P + 0.6) / 2;
      part(f, a, a + P + 0.6, 0.6, [[c - 5.6, 1.2], [c - 3.8, 1.2], [c + 3.8, 1.2], [c + 5.6, 1.2]]);
      // three-sided bay running up four floors, with a balcony on its roof
      const q = [f.p(c - 2.7, 0.6), f.p(c - 1.6, 2.1), f.p(c + 1.6, 2.1), f.p(c + 2.7, 0.6)];
      for (let i = 0; i < 3; i++) {
        const g = frame(q[i], q[i + 1]);
        grid(L, g, 0, g.l, 5.1, 21.9, i === 1 ? [[0.85, 1.1], [2.35, 1.1]] : [[g.l / 2, 0.9]], rows.slice(0, 4), sand, { lit: 0.45, d: 0.25 });
      }
      sand();
      L.loft([f.p(c - 1.2, 0.6), f.p(c - 0.8, 0.7), f.p(c + 0.8, 0.7), f.p(c + 1.2, 0.6)], 3.9, q, 5.1);
      fbox(L, f, c - 2.9, c + 2.9, 0.5, 2.4, 21.9, 22.3, true);
      rail(L, f, c - 2.9, c + 2.9, 2.35, 22.3);
      // windows over the bay
      for (const [y, h] of [[23, 25.3], [27, 29.1]]) for (const k of [-1, 1]) {
        pane(L, 0.4);
        fquad(L, f, c + k * 1.1 - 0.6, c + k * 1.1 + 0.6, 0.64, y, h);
        sand();
        fquad(L, f, c + k * 1.1 - 0.8, c + k * 1.1 + 0.8, 0.68, h, h + 0.38);
        fquad(L, f, c + k * 1.1 - 0.8, c + k * 1.1 + 0.8, 0.68, y - 0.25, y);
      }
      // quoins and the short returns of the pavilion
      sand();
      for (let y = 5.6, i = 0; y < EA - 1; y += 1.25, i++) for (const [s, k] of [[a, 1], [a + P + 0.6, -1]]) {
        const w = i % 2 ? 0.55 : 0.95;
        fquad(L, f, k > 0 ? s : s - w, k > 0 ? s + w : s, 0.66, y, y + 0.95);
      }
      brick();
      const inner = a < 0 ? a + P + 0.6 : a;
      if (a < 0) L.quad(f.p(inner, 0.6, -0.8), f.p(inner, 0, -0.8), f.p(inner, 0, EA), f.p(inner, 0.6, EA));
      else L.quad(f.p(inner, 0, -0.8), f.p(inner, 0.6, -0.8), f.p(inner, 0.6, EA), f.p(inner, 0, EA));
      gableEnd(L, f, c, 0.6, 10.4, EA, 45.6, 3);
    }
    // centre bay; on 72nd Street it holds the arched gateway
    if (gate) {
      sand();
      const g = frame(f.p(m - G, 0.8), f.p(m + G, 0.8));
      L.slab(g.a, g.b, 1, oblong(2 * G, -0.8, 9.6), [L.opening(G, 5.6, -0.7, 8.6, 'round', 14)], { back: false });
      hood(L, g, G, 5.8, 2.8, 3.7, 0.2, 0.22, 14);
      hood(L, g, G, 5.8, 3.7, 3.95, 0.34, 0.36, 14);
      for (const k of [-1, 1]) {
        fbox(L, g, G + k * 3.6 - 0.45, G + k * 3.6 + 0.45, 0, 0.4, -0.8, 5.6);
        fbox(L, g, G + k * 3.6 - 0.6, G + k * 3.6 + 0.6, 0, 0.55, 5.3, 5.8, true);
      }
      fbox(L, g, -0.1, 2 * G + 0.1, 0, 0.5, 9.5, 10, true);
      grid(L, f, m - G, m + G, 9.6, EA, spread(m - 3.4, m + 3.4, 3, 1.3), rows.slice(1), brick, { off: 0.8, trim: SAND, lit: 0.45 });
      gateway(L, f, m, 18.4);
    } else {
      part(f, m - G, m + G, 0.8, spread(m - 3.4, m + 3.4, 3, 1.3));
    }
    brick();
    L.quad(f.p(m - G, 0, -0.8), f.p(m - G, 0.8, -0.8), f.p(m - G, 0.8, EA), f.p(m - G, 0, EA));
    L.quad(f.p(m + G, 0.8, -0.8), f.p(m + G, 0, -0.8), f.p(m + G, 0, EA), f.p(m + G, 0.8, EA));
    gableEnd(L, f, m, 0.8, 8.4, EA, 43.5, 2);
    // slim eight-sided turrets either side of the centre
    for (const k of [-1, 1]) {
      const [x, y] = f.p(m + k * (G + 2.2), 0.5);
      sand();
      L.lathe(x, y, [[8, 0.2], [10, 1.35]], 8);
      brick();
      L.prism(L.ring(x, y, 1.35, 8, 0.3927), 10, 33.6, { base: 0, roof: false });
      sand();
      for (const h of [13.6, 22.4, 33.4]) L.lathe(x, y, [[h - 0.2, 1.52], [h + 0.25, 1.52], [h + 0.3, 1.2]], 8);
      pane(L, 0.5);
      for (const h of [14.6, 19, 23, 27.4, 30.6]) fquad(L, f, m + k * (G + 2.2) - 0.35, m + k * (G + 2.2) + 0.35, 1.9, h, h + 2);
      slate();
      L.lathe(x, y, [[33.6, 1.75], [34.6, 1.25], [40, 0]], 8);
      L.mat('copper', COPPER).rod([x, y, 39.6], [x, y, 41.4], 0.08, 5);
    }
    // two tiers of dormers in the long roofs
    for (const k of [-1, 1]) for (const s of [9.6, 13]) dormer(L, f, m + k * s, -0.5, EA + 0.3, 2.3, 3.1, 4, brick, slate);
    for (const k of [-1, 1]) for (const s of [7.6, 11.3]) dormer(L, f, m + k * s, -3.2, EA + 5.1, 1.9, 2.3, 3.6, () => L.mat('copper', COPPER), slate);
    // stone courses and the main cornice with its iron rail
    for (const [a, b, o] of [[P, f.l - P, 0], [-0.6, P, 0.6], [f.l - P, f.l + 0.6, 0.6]]) {
      sand();
      for (const [p, q] of gate && !o ? [[a, m - 4.4], [m + 4.4, b]] : [[a, b]]) fbox(L, f, p, q, o, o + 0.3, 4.9, 5.35, true);
      if (o) fbox(L, f, a, b, o, o + 0.18, 22, 22.3, true);
      else fbox(L, f, a, b, o, o + 0.18, 17.9, 18.2, true);
      fbox(L, f, a - (o ? 0.5 : 0), b + (o ? 0.5 : 0), o - 0.4, o + 0.9, EA - 0.3, EA + 0.25, true);
      brackets(L, f, a, b, 2.6, o, o + 0.7, 0.55, EA - 0.95, EA - 0.3);
      rail(L, f, a, b, o + 0.8, EA + 0.25);
    }
    // the dry moat's iron railing, with sea gods' heads on its posts
    const cut = gate ? [[-0.6, m - 4.6], [m + 4.6, f.l + 0.6]] : [[-0.6, f.l + 0.6]];
    for (const [a, b] of cut) {
      sand();
      fbox(L, f, a, b, 2.5, 2.9, -0.8, 0.35);
      rail(L, f, a, b, 2.7, 0.35, true);
      const n = Math.round((b - a) / 7);
      for (let i = 0; i <= n; i++) {
        const [x, y] = f.p(a + ((b - a) * i) / n, 2.7);
        L.mat('metal', IRON);
        L.box(x, y, 0.22, 0.22, 0.35, 1.6);
        L.lathe(x, y, [[1.6, 0.12], [1.8, 0.24], [2.05, 0]], 5);
      }
    }
  }
  // plain back towards the next building
  L.facade('brownstone', BUFF, { seed: 60 });
  L.B.base = 0;
  L.B.top = 60;
  fquad(L, W, -0.6, W.l + 0.6, 0, -0.8, EA);
  // courtyard
  const D = 17.5,
    c = [[u0 + D, v0 + D], [u0 + D, v1 - D], [u1 - D, v1 - D], [u1 - D, v0 + D]];
  for (let i = 0; i < 4; i++) {
    const f = frame(c[i], c[(i + 1) % 4]);
    L.facade('brownstone', BUFF, { seed: 60 });
    L.B.base = 0;
    L.B.top = 60;
    fquad(L, f, 0, f.l, 0, 0, EA);
    sand();
    fbox(L, f, 0, f.l, 0, 0.6, EA - 0.3, EA + 0.2, true);
  }
  L.mat('stone', [150, 146, 138]).flat([...c].reverse(), 0.12, 'same');
  for (const k of [-6, 6]) {
    L.mat('stone', SAND).cyl((u0 + u1) / 2 + k, (v0 + v1) / 2, 1.9, 0.1, 0.7, 14);
    L.mat('copper', COPPER).lathe((u0 + u1) / 2 + k, (v0 + v1) / 2, [[0.7, 0.3], [1.9, 0.2], [2, 1], [2.2, 1], [2.3, 0.2], [3.2, 0.1], [3.4, 0]], 10);
  }
  // steep slate roofs: a ridge along each side, tall pyramids cut flat on the corners
  slate();
  for (const f of [S, Ea, N, W]) L.gable(...f.p(f.l / 2, -D / 2), f.l - 2 * P + 3, D, EA + 0.2, 45, f.rot);
  for (const u of [u0 + P / 2, u1 - P / 2]) for (const v of [v0 + P / 2, v1 - P / 2]) {
    slate();
    L.loft(L.rect(u, v, P + 2.4, P + 2.4), EA + 0.2, L.rect(u, v, 5, 5), 49, { roof: 'same' });
    L.mat('copper', COPPER).box(u, v, 5.3, 5.3, 48.8, 49.2, 0, true);
    const q = L.rect(u, v, 4.9, 4.9);
    for (let i = 0; i < 4; i++) {
      const g = frame(q[i], q[(i + 1) % 4]);
      rail(L, g, 0, g.l, 0, 49.2);
      L.mat('copper', COPPER).rod([...q[i], 49.2], [...q[i], 51.4], 0.09, 5, 0.03);
    }
    // chimneys
    const a = Math.sign((u0 + u1) / 2 - u), b = Math.sign((v0 + v1) / 2 - v);
    for (const [x, y] of [[u + a * 7.6, v + b * 2], [u + a * 1, v + b * 7.6]]) {
      brick();
      L.box(x, y, 1.5, 2.4, 32, 49.4);
      sand();
      L.box(x, y, 1.9, 2.8, 49.4, 50, 0, true);
      L.mat('brick', [168, 92, 62]).cyl(x, y - 0.5, 0.28, 50, 50.9, 6).cyl(x, y + 0.5, 0.28, 50, 50.9, 6);
    }
  }
}
// a big shaped gable of brick and stone standing on the cornice, with its own roof running back into the slope
function gableEnd(L, f, c, off, w, y0, y1, n) {
  const h = y1 - y0,
    k = w / 2,
    a = f.p(c - k, off + 0.05),
    b = f.p(c + k, off + 0.05),
    side = [[k, 0], [k, 0.3], [k - 0.8, 0.34], [k - 0.8, 0.42], [k * 0.42, 0.76], [k * 0.42, 0.84], [0.5, 0.97], [0.5, 1]],
    holes = [];
  for (let i = 0; i < n; i++) holes.push(L.opening(k + (i - (n - 1) / 2) * 2.4, 1.3, y0 + 1.1, y0 + 3.9, 'segment', 2));
  for (const e of [-1, 1]) holes.push(L.opening(k + e * 0.95, 1.1, y0 + h * 0.4, y0 + h * 0.4 + 2.5, 'round', 4));
  holes.push(L.opening(k, 0.9, y0 + h * 0.71, y0 + h * 0.71 + 1.6, 'round', 4));
  const out = [...side.map(([x, y]) => [k + x, y0 + y * h]), ...side.slice().reverse().map(([x, y]) => [k - x, y0 + y * h])];
  L.mat('brick', BUFF).slab(a, b, 0.7, out, holes, { base: 0 });
  for (const q of holes) {
    pane(L, 0.45);
    L.slab(f.p(c - k, off - 0.35), f.p(c + k, off - 0.35), 0, q, [], { back: false });
  }
  // stone copings, string courses and finials
  L.mat('stone', SAND);
  for (const e of [-1, 1]) {
    const p = (x, y) => f.p(c + e * x, off - 0.25, y0 + y * h + 0.1);
    L.beam(p(k - 0.8, 0.42), p(k * 0.42, 0.76), 0.24);
    L.beam(p(k * 0.42, 0.84), p(0.4, 0.98), 0.24);
    for (const [x, y] of [[k - 0.4, 0.33], [k * 0.42, 0.83]]) L.lathe(...f.p(c + e * x, off - 0.25), [[y0 + y * h, 0.32], [y0 + y * h + 0.9, 0.42], [y0 + y * h + 2, 0]], 5);
  }
  const g = frame(a, b);
  fbox(L, g, 0.1, w - 0.1, 0, 0.16, y0 + h * 0.34, y0 + h * 0.34 + 0.3, true);
  fbox(L, g, k * 0.4, w - k * 0.4, 0, 0.16, y0 + h * 0.65, y0 + h * 0.65 + 0.3, true);
  L.lathe(...f.p(c, off - 0.3), [[y1 - 0.1, 0.4], [y1 + 0.9, 0.6], [y1 + 2.4, 0]], 5);
  L.mat('slate', [0, 0, 0], { seed: 28 }).gable(...f.p(c, off - 4.6), 8, w - 1.6, y0 + 0.2, y1 - 1.2, f.rot + Math.PI / 2);
}
// barrel-vaulted passage from 72nd Street to the courtyard, with iron gates folded back and a pair of lamps
function gateway(L, f, m, deep) {
  const r = 2.86,
    n = 14,
    pts = [[r, -0.7], [r, 5.8]];
  for (let i = 1; i <= n; i++) pts.push([r * Math.cos((i / n) * Math.PI), 5.8 + r * Math.sin((i / n) * Math.PI)]);
  pts.push([-r, -0.7]);
  L.mat('stone', [176, 152, 116], { flood: 0.35 });
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, y] = pts[i],
      [b, z] = pts[i + 1];
    L.quad(f.p(m + a, -deep, y), f.p(m + a, -0.12, y), f.p(m + b, -0.12, z), f.p(m + b, -deep, z));
  }
  L.mat('stone', [130, 124, 114]);
  L.quad(f.p(m - r, 0.6, 0), f.p(m + r, 0.6, 0), f.p(m + r, -deep, 0.1), f.p(m - r, -deep, 0.1));
  // the far mouth opens on the courtyard wall
  L.mat('stone', [206, 196, 176], { flood: 0.5 });
  L.slab(f.p(0, -deep), f.p(f.l, -deep), 0, L.opening(m, 2 * r, 0.1, 8.6, 'round', 12), [], { back: false });
  L.mat('metal', IRON);
  for (let i = -5; i <= 5; i++) L.beam(f.p(m + i * 0.5, -2, 0), f.p(m + i * 0.5, -2, 5.8 + Math.sqrt(Math.max(0, r * r - i * i * 0.25)) - 0.1), 0.035);
  for (const y of [1.2, 3.4, 5.8]) L.beam(f.p(m - r, -2, y), f.p(m + r, -2, y), 0.05);
  for (const k of [-1, 1]) {
    const [x, y] = f.p(m + k * 4.9, 2.7);
    L.mat('metal', IRON).box(x, y, 0.5, 0.5, -0.2, 0.9).rod([x, y, 0.9], [x, y, 3], 0.09, 6);
    L.mat('glow', [255, 176, 84]).lathe(x, y, [[3, 0.14], [3.55, 0.27], [3.7, 0]], 6);
    L.light(x, y, 8, [1, 0.7, 0.35]).bead(x, y, 3.4);
  }
}
