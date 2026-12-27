// The best-known structures of Central Park: Bethesda Terrace and Fountain, Bow Bridge, Belvedere Castle and Gapstow Bridge.
// The origin is the fountain; u runs north along the Mall's axis to the lake, v west, and y = 0 is the lake.
const YAW = 1.28,
  AT = [2462.4, 7142.7],
  LAKE = 16.69;
landmark({
  name: 'Bethesda Terrace and Fountain',
  at: AT,
  yaw: YAW,
  ground: LAKE,
  q: 38,
  top: 9,
  look: 3,
  range: 1700,
  // Belvedere Castle and its pavilions
  clear: [
    [
      [2595, 7688],
      [2634, 7688],
      [2634, 7729],
      [2595, 7729],
    ],
  ],
  build(L) {
    terrace(L);
    plaza(L);
    fountain(L);
    bow(L);
    belvedere(L);
    gapstow(L);
  },
  far(L) {
    const F = frame(L, 2628, 7697, -0.517, 15);
    L.mat('stone', [112, 108, 102]);
    F.box(1.1, -0.7, 5.2, 6.9, -1, 8.6);
    F.box(-0.5, 1.45, 2.3, 2.3, 8, 11);
    F.cyl(4.2, -3.4, 2, -1, 12.6, 8);
    L.mat('slate', [80, 84, 88]);
    F.lathe(4.2, -3.4, [[12.6, 1.8], [16.2, 0]], 8);
    F.gable(-5.8, 2.9, 8.8, 5.6, 3.3, 5, 0, 0.5);
    F.gable(-24.8, 14.6, 11.4, 7, 3.3, 5, 0, 0.5);
    F.gable(-29.9, -2.2, 6, 5, 3.3, 5, 0, 0.6);
    L.mat('stone', SAND);
    L.box(-60.6, 0, 15.2, 46, 2, 5.1);
    L.box(-46.5, 0, 13, 22.8, 0.8, 5.1);
    L.mat('trim', CREAM);
    const B = frame(L, 2394.6, 7283.8, 2.115);
    B.box(22.2, 0, 44, 3.2, 4.2, 5.7);
    L.mat('stone', SCHIST);
    const G = frame(L, 2209.6, 6322.2, 0.4717, 7.44 - LAKE);
    G.box(-14, 0.6, 14, 4, 0, 7.6);
    G.box(14, 0, 14, 4, 0, 7.8);
    G.box(0, 0, 14, 4, 6.6, 9.1);
  },
});
const SAND = [182, 160, 116],
  SAND2 = [198, 178, 134],
  BRICK = [158, 92, 66],
  SCHIST = [122, 116, 106],
  GRANITE = [172, 166, 154],
  CREAM = [232, 220, 190],
  BRONZE = [74, 98, 84],
  GREEN = [66, 84, 40];
const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const lerp = (a, b, t) => a + (b - a) * t;
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k)));

// local axes for one structure: a along `yaw` (map heading), b to its left, y up from height Y above the lake
function frame(L, x, n, yaw, Y = 0) {
  const [ou, ov] = L.local([x, n]),
    r = yaw - YAW,
    c = Math.cos(r),
    s = Math.sin(r),
    p = (a, b) => [ou + a * c - b * s, ov + a * s + b * c],
    F = {
      r,
      Y,
      p,
      q: (a, b, y) => [...p(a, b), y + Y],
      ground: (a, b) => L.ground(...p(a, b)) - Y,
      // map position to this frame
      of(m) {
        const [u, v] = L.local(m);
        return [(u - ou) * c + (v - ov) * s, -(u - ou) * s + (v - ov) * c];
      },
      box: (a, b, la, lb, y0, y1, bottom) => L.box(...p(a, b), la, lb, y0 + Y, y1 + Y, r, bottom),
      cyl: (a, b, d, y0, y1, n, r1, cap) => L.cyl(...p(a, b), d, y0 + Y, y1 + Y, n, r1, cap),
      lathe: (a, b, rows, n, o) => L.lathe(...p(a, b), rows.map(([y, d]) => [y + Y, d]), n, o && o.arc ? { ...o, arc: o.arc.map((t) => t + r) } : o),
      gable: (a, b, la, lb, y0, y1, rot = 0, hip = 0) => L.gable(...p(a, b), la, lb, y0 + Y, y1 + Y, r + rot, hip),
      rod: (e, f, d, n, d1) => L.rod(F.q(...e), F.q(...f), d, n, d1),
      beam: (e, f, d) => L.beam(F.q(...e), F.q(...f), d),
      quad: (a, b, c, d) => L.quad(F.q(...a), F.q(...b), F.q(...c), F.q(...d)),
      slab: (a, b, d, o, h = [], k) => L.slab(p(...a), p(...b), d, o.map(([s, y]) => [s, y + Y]), h.map((i) => i.map(([s, y]) => [s, y + Y])), k),
      wall: (a, b, y0, y1, d, o = []) => L.wall(p(...a), p(...b), y0 + Y, y1 + Y, d, o.map((i) => ({ ...i, y0: i.y0 + Y, y1: i.y1 + Y }))),
      ball: (a, b, y, d, n) => L.ball(...p(a, b), y + Y, d, n),
    };
  return F;
}
// flat ring on a vertical face: q(s, y) gives the point
function hoop(L, q, s, y, r0, r1, n = 12, a0 = 0, a1 = 6.28319) {
  for (let i = 0; i < n; i++) {
    const t = a0 + ((a1 - a0) * i) / n,
      w = a0 + ((a1 - a0) * (i + 1)) / n,
      g = (t, r) => q(s + Math.cos(t) * r, y + Math.sin(t) * r);
    L.quad(g(t, r0), g(t, r1), g(w, r1), g(w, r0));
  }
}
// an old park lamp: fluted post and a bell-shaped lantern
function lamp(L, u, v, y = L.ground(u, v)) {
  L.mat('metal', [44, 52, 46]);
  L.lathe(u, v, [[y - 0.2, 0.24], [y + 0.25, 0.2], [y + 0.6, 0.11], [y + 0.75, 0.075], [y + 3.1, 0.055], [y + 3.25, 0.15], [y + 3.32, 0.15]], 7);
  L.mat('glow', [255, 196, 116]);
  L.lathe(u, v, [[y + 3.32, 0.13], [y + 3.6, 0.23], [y + 3.88, 0.19]], 8);
  L.mat('metal', [44, 52, 46]);
  L.lathe(u, v, [[y + 3.86, 0.27], [y + 4, 0.17], [y + 4.12, 0.05], [y + 4.32, 0]], 7);
  L.light(u, v, 12, [1, 0.78, 0.48]);
  L.bead(u, v, y + 3.65);
}
// stone rail on turned balusters from a to b, whose feet are at ya and yb
function balustrade(L, a, b, ya, yb, col = SAND) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(2, Math.round(l / 0.42)),
    r = Math.atan2(b[1] - a[1], b[0] - a[0]),
    x = -Math.sin(r),
    z = Math.cos(r),
    bar = (y0, y1, w) => {
      const e = (p, y, s) => [p[0] + x * w * s, p[1] + z * w * s, y];
      L.quad(e(a, ya + y0, -1), e(b, yb + y0, -1), e(b, yb + y1, -1), e(a, ya + y1, -1));
      L.quad(e(b, yb + y0, 1), e(a, ya + y0, 1), e(a, ya + y1, 1), e(b, yb + y1, 1));
      L.quad(e(a, ya + y1, -1), e(b, yb + y1, -1), e(b, yb + y1, 1), e(a, ya + y1, 1));
      L.quad(e(a, ya + y0, 1), e(b, yb + y0, 1), e(b, yb + y0, -1), e(a, ya + y0, -1));
    };
  L.mat('stone', col, { flood: 0.25 });
  bar(-0.05, 0.16, 0.2);
  bar(0.86, 1.04, 0.22);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      y = lerp(ya, yb, t);
    L.lathe(lerp(a[0], b[0], t), lerp(a[1], b[1], t), [[y + 0.14, 0.07], [y + 0.4, 0.125], [y + 0.88, 0.06]], 5);
  }
}
// carved post with a cap; o.top adds a finial
function post(L, u, v, w, y0, y1, o = {}) {
  const r = o.rot || 0;
  L.mat('stone', o.col || SAND, { flood: 0.3 });
  L.box(u, v, w, w, y0, y1, r);
  L.mat('stone', o.cap || SAND2, { flood: 0.3 });
  L.box(u, v, w + 0.2, w + 0.2, y1, y1 + 0.16, r);
  if (o.panel) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.box(u + (a * w) / 2, v + (b * w) / 2, a ? 0.08 : w * 0.6, b ? 0.08 : w * 0.6, y1 - 0.95, y1 - 0.15, r);
  if (o.top) L.lathe(u, v, [[y1 + 0.16, w * 0.3], [y1 + 0.3, w * 0.2], [y1 + 0.46, w * 0.42], [y1 + 0.66, w * 0.34], [y1 + 0.95, 0]], 8);
}

// ---------- Bethesda Terrace ----------
const TOP = 5.1; // the upper terrace, level with the 72nd Street road
function terrace(L) {
  const flood = { flood: 0.3 },
    stone = () => L.mat('stone', SAND, flood);
  // upper terrace: retaining walls, paving, steps down to the road
  stone();
  for (const s of [-1, 1]) {
    L.box(-60.6, 22.55 * s, 15.2, 0.9, 1.5, TOP);
    L.box(-53.3, 22.05 * s, 0.6, 1.9, 1.2, TOP);
    L.box(-68, 13 * s, 0.6, 20, 3.4, TOP);
  }
  L.mat('concrete', BRICK);
  L.flat(L.rect(-60.6, 0, 15, 45.4), TOP, 'same');
  L.flat(L.rect(-46.6, 0, 13, 22.8), TOP, 'same');
  L.mat('concrete', [150, 142, 124]);
  for (let v = -21; v <= 21; v += 4.2) L.quad([-68.1, v - 0.2, TOP + 0.03], [-53.1, v - 0.2, TOP + 0.03], [-53.1, v + 0.2, TOP + 0.03], [-68.1, v + 0.2, TOP + 0.03]);
  for (const u of [-67.8, -63, -58, -53.4, -47, -40.9]) {
    const w = u > -53 ? 11 : 22.4;
    L.quad([u - 0.2, -w, TOP + 0.05], [u + 0.2, -w, TOP + 0.05], [u + 0.2, w, TOP + 0.05], [u - 0.2, w, TOP + 0.05]);
  }
  L.stairs([-69.5, 0], [-68.2, 0], 46, TOP - 0.7, TOP, 4);
  // rails round the top
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) balustrade(L, [-67.4 + k * 4.75, 22.5 * s], [-63.4 + k * 4.75, 22.5 * s], TOP, TOP);
    for (let k = 0; k < 4; k++) post(L, -68 + k * 4.75, 22.5 * s, 0.8, TOP - 0.1, TOP + 1.12, { panel: true, top: true });
    // rail over the arcade's flank
    balustrade(L, [-52.4, 11.5 * s], [-47.4, 11.5 * s], TOP, TOP);
    balustrade(L, [-46.4, 11.5 * s], [-41, 11.5 * s], TOP, TOP);
    post(L, -46.9, 11.5 * s, 0.8, TOP, TOP + 1.12, { top: true });
    sideStair(L, s);
  }
  // ---- the arcade under the terrace: seven arches towards the fountain
  const W = 11.4,
    U = -40,
    n = 7,
    bay = (2 * W - 2) / n,
    holes = [];
  for (let i = 0; i < n; i++) holes.push({ c: 1 + bay * (i + 0.5), w: 2.2, y0: 0.5, y1: 4.0, kind: 'round' });
  stone();
  L.wall([U, -W], [U, W], 0.4, TOP - 0.05, 0.8, holes);
  for (const s of [-1, 1]) L.box(-46.6, (W - 0.35) * s, 12, 0.7, 0.4, TOP - 0.05);
  L.mat('stone', SAND2, flood);
  L.box(U + 0.1, 0, 0.55, 2 * W + 0.7, 4.52, 4.7, 0, true);
  L.box(U + 0.2, 0, 0.8, 2 * W + 1, 4.7, 4.92, 0, true);
  for (let i = 0; i < n; i++) {
    const v = -W + 1 + bay * (i + 0.5);
    hoop(L, (s, y) => [U + 0.07, s, y], v, 2.9, 1.1, 1.36, 12, 0, Math.PI);
  }
  for (let i = 0; i <= n; i++) {
    const v = -W + 1 + bay * i;
    // clustered shafts, and a carved roundel between the arches
    L.mat('stone', SAND2, flood);
    for (const d of [-0.2, 0.2]) L.lathe(U + 0.12, v + d, [[0.7, 0.16], [1.5, 0.16], [1.55, 0.11], [2.65, 0.11], [2.75, 0.18], [2.92, 0.2]], 7);
    L.mat('stone', shade(SAND, 0.72), flood);
    if (i && i < n) hoop(L, (s, y) => [U + 0.05, s, y], v, 3.92, 0, 0.3, 10);
    L.mat('stone', SAND2, flood);
    if (i && i < n) hoop(L, (s, y) => [U + 0.08, s, y], v, 3.92, 0.26, 0.36, 12);
  }
  for (let k = 0; k < 4; k++) balustrade(L, [U - 0.3, -W + 0.6 + k * 5.65], [U - 0.3, -W + 5.25 + k * 5.65], TOP, TOP);
  for (let k = 0; k < 5; k++) post(L, U - 0.3, -W + 0.1 + k * 5.65, 0.85, TOP - 0.2, TOP + 1.12, { panel: true, top: true });
  // inside: columns, back wall with painted niches, and the Minton tile ceiling
  const depth = 11.2,
    ub = U - depth;
  L.mat('stone', SAND, { flood: 0.45 });
  const niche = [];
  for (let i = 0; i < n; i++) niche.push({ c: 1 + bay * (i + 0.5), w: 2, y0: 1.9, y1: 3.95, kind: 'round' });
  L.wall([ub, -W], [ub, W], 1.2, 4.6, 0.5, niche);
  for (let i = 0; i < n; i++) {
    L.mat('stone', i % 2 ? [128, 70, 52] : [96, 96, 76], { flood: 0.4 });
    L.box(ub - 0.45, -W + 1 + bay * (i + 0.5), 0.1, 2.3, 1.2, 4.1);
  }
  L.mat('stone', SAND2, { flood: 0.45 });
  for (let i = 1; i < n; i++)
    for (const u of [U - 4.1, U - 7.6]) {
      const v = -W + 1 + bay * i;
      L.lathe(u, v, [[0.8, 0.24], [1.9, 0.2], [3.5, 0.2], [3.65, 0.32], [4.36, 0.4]], 8);
    }
  ceiling(L, U - 0.8, ub, -W + 0.7, W - 0.7, 4.36);
  for (const v of [-7.4, 0, 7.4]) {
    L.mat('glow', [255, 190, 110]);
    L.ball(U - 5.8, v, 3.85, 0.14, 6);
    L.light(U - 5.8, v, 9, [1, 0.74, 0.42]);
    L.light(U + 1, v, 8, [0.8, 0.58, 0.32]);
  }
  // the stair from the Mall, south of the road, going down under it
  const ty = (u, v) => L.ground(u, v) + 0.06;
  for (let k = 0; k < 24; k++) {
    const u = -98 + k * 0.66,
      d = 1 - k / 26;
    L.mat('stone', shade([168, 152, 118], (k % 2 ? 0.95 : 0.7) * (0.25 + 0.75 * d)));
    L.quad([u, -5, ty(u, -5)], [u + 0.66, -5, ty(u + 0.66, -5)], [u + 0.66, 3, ty(u + 0.66, 3)], [u, 3, ty(u, 3)]);
  }
  const g = (u, v) => L.ground(u, v);
  for (const v of [-5.3, 3.3]) {
    for (let k = 0; k < 3; k++) balustrade(L, [-97.6 + k * 5.4, v], [-93 + k * 5.4, v], g(-97.6 + k * 5.4, v), g(-93 + k * 5.4, v));
    for (let k = 0; k < 4; k++) post(L, -98 + k * 5.4, v, 0.85, g(-98 + k * 5.4, v) - 0.3, g(-98 + k * 5.4, v) + 1.15, { panel: true, top: true });
  }
  balustrade(L, [-81.8, -4.8], [-81.8, 2.8], g(-81.8, -4.8), g(-81.8, 2.8));
  for (const v of [-24.6, 24.6]) (lamp(L, -58, v), lamp(L, -70, v * 0.62));
  for (const v of [-9, 7]) lamp(L, -96, v);
}
// one of the two great side stairs, s = 1 west, -1 east: two flights with a landing
function sideStair(L, s) {
  const v = 16.9 * s,
    w = 7.7,
    foot = L.ground(-41, v) - 0.05,
    mid = lerp(foot, TOP, 0.5);
  L.mat('stone', [176, 164, 136], { flood: 0.2 });
  L.stairs([-41, v], [-45.7, v], w, foot, mid, 11);
  L.box(-49.4, v, 7.4, w, foot - 0.5, mid);
  L.stairs([-48.4, v], [-53.1, v], w, mid, TOP, 11);
  // solid ramps either side with a sloping rail and carved panels
  for (const c of [12.25 * s, 21.5 * s]) {
    const o = [
      [0, foot - 0.8],
      [12.6, foot - 0.8],
      [12.6, TOP],
      [12.1, TOP],
      [7.4, mid],
      [4.7, mid],
      [0, foot],
    ].map(([a, y]) => [a, Math.max(foot - 0.8, y)]);
    L.mat('stone', SAND, { flood: 0.3 });
    L.slab([-41, c - 0.65], [-53.6, c - 0.65], -1.3, o);
    balustrade(L, [-41.5, c], [-45.4, c], foot + 0.25, mid);
    balustrade(L, [-49, c], [-52.8, c], mid + 0.2, TOP);
    post(L, -40.9, c, 1.35, foot - 0.8, foot + 1.5, { panel: true, top: true });
    post(L, -47.1, c, 1.5, foot - 0.8, mid + 1.35, { panel: true, top: true });
    post(L, -53.2, c, 1.3, foot - 0.5, TOP + 1.3, { panel: true, top: true });
  }
}
// tiles seen from below: gold frames, blue and rust fields with a star in each
function ceiling(L, u0, u1, v0, v1, y) {
  const nu = 4,
    nv = 7,
    du = (u1 - u0) / nu,
    dv = (v1 - v0) / nv,
    fl = { flood: 0.9 },
    sq = (u, v, a, b, h) => L.quad([u - a, v - b, h], [u - a, v + b, h], [u + a, v + b, h], [u + a, v - b, h]);
  L.mat('trim', [150, 108, 52], fl);
  sq((u0 + u1) / 2, (v0 + v1) / 2, Math.abs(u1 - u0) / 2, (v1 - v0) / 2, y + 0.02);
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const u = u0 + du * (i + 0.5),
        v = v0 + dv * (j + 0.5),
        a = Math.abs(du) * 0.41,
        b = dv * 0.41;
      L.mat('trim', [212, 188, 136], fl);
      sq(u, v, a, b, y - 0.01);
      L.mat('trim', (i + j) % 2 ? [66, 88, 122] : [150, 72, 46], fl);
      sq(u, v, a * 0.84, b * 0.84, y - 0.04);
      L.mat('trim', [214, 180, 112], fl);
      L.quad([u - a * 0.7, v, y - 0.07], [u, v + b * 0.7, y - 0.07], [u + a * 0.7, v, y - 0.07], [u, v - b * 0.7, y - 0.07]);
      L.mat('trim', (i + j) % 2 ? [150, 72, 46] : [66, 88, 122], fl);
      sq(u, v, a * 0.27, b * 0.27, y - 0.1);
    }
  L.mat('stone', SAND2, { flood: 0.5 });
  for (let i = 1; i < nu; i++) L.box(u0 + du * i, 0, 0.22, v1 - v0, y - 0.2, y - 0.02, 0, true);
  for (let j = 1; j < nv; j++) L.box((u0 + u1) / 2, v0 + dv * j, Math.abs(u1 - u0), 0.22, y - 0.22, y - 0.02, 0, true);
}
// the lower plaza: brick panels in stone frames, laid on the ground
function plaza(L) {
  const S = 3.7,
    edge = [[2440, 7107.6], [2428, 7111.2], [2436.6, 7139.4], [2435.2, 7146], [2436, 7150.4], [2438, 7154.4], [2442.2, 7157.8], [2446.6, 7173], [2460.4, 7169.2], [2466, 7170.4], [2475, 7167.6], [2479.4, 7163.6], [2491.6, 7159.4], [2487.8, 7145], [2489.4, 7138.2], [2489, 7134], [2486.6, 7129.2], [2481.8, 7125.4], [2473.4, 7097.6]].map((p) => L.local(p)),
    g = (u, v, h) => [u, v, L.ground(u, v) + h];
  for (let i = -11; i < 8; i++)
    for (let j = -7; j < 7; j++) {
      const u = i * S,
        v = j * S,
        C = [[u, v], [u + S, v], [u + S, v + S], [u, v + S]];
      if (u < -40.8 || C.some((p) => Math.hypot(...p) < 16 || !inPoly(edge, ...p))) continue;
      const k = 0.92 + 0.16 * hash(i, j);
      L.mat('concrete', shade(BRICK, k));
      L.quad(...C.map((p) => g(...p, 0.06)));
      L.mat('concrete', [168, 158, 138]);
      const e = 0.2;
      L.quad(g(u, v, 0.09), g(u + S, v, 0.09), g(u + S, v + e, 0.09), g(u, v + e, 0.09));
      L.quad(g(u, v, 0.09), g(u + e, v, 0.09), g(u + e, v + S, 0.09), g(u, v + S, 0.09));
      L.mat('concrete', shade(BRICK, k * 1.2));
      L.quad(g(u + S / 2 + 0.1, v + 0.7, 0.09), g(u + S - 0.5, v + S / 2 + 0.1, 0.09), g(u + S / 2 + 0.1, v + S - 0.5, 0.09), g(u + 0.7, v + S / 2 + 0.1, 0.09));
    }
  // stone ring round the fountain
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * 6.28319,
      b = ((k + 1) / 40) * 6.28319,
      e = (t, r) => g(Math.cos(t) * r, Math.sin(t) * r, 0.1);
    L.mat('concrete', k % 4 ? [158, 148, 128] : [142, 88, 66]);
    L.quad(e(a, 15), e(a, 17), e(b, 17), e(b, 15));
  }
  for (const [u, v] of [[-31, 19.5], [-31, -19.5], [-14, 21.5], [-14, -20.5], [4, 23], [4, -22.5], [16.5, 16], [16.5, -17]]) lamp(L, u, v);
  // the two tall banner masts by the water
  for (const s of [-1, 1]) {
    const v = 11.5 * s,
      u = 21.5,
      y = L.ground(u, v);
    L.mat('stone', SAND2);
    L.lathe(u, v, [[y - 0.3, 0.75], [y + 0.3, 0.75], [y + 0.35, 0.5], [y + 1.2, 0.42], [y + 1.25, 0.55], [y + 1.4, 0.5], [y + 1.4, 0]], 8, { smooth: false });
    L.mat('wood', [126, 60, 48]);
    L.rod([u, v, y + 1.3], [u, v, y + 13], 0.13, 8, 0.07);
    L.beam([u, v - 0.95, y + 12], [u, v + 0.95, y + 12], 0.05);
    L.mat('trim', [206, 164, 72]);
    L.ball(u, v, y + 13.1, 0.17, 6);
    L.mat('awning', [38, 66, 118]);
    L.slab([u + 0.16, v - 0.8], [u + 0.16, v + 0.8], 0.04, [[0, y + 6.6], [0.8, y + 5.6], [1.6, y + 6.6], [1.6, y + 11.95], [0, y + 11.95]]);
    L.mat('awning', [204, 168, 84]);
    hoop(L, (a, h) => [u + 0.2, a, h], v, y + 9.6, 0.36, 0.52, 14);
    hoop(L, (a, h) => [u + 0.08, a, h], v, y + 9.6, 0.36, 0.52, 14);
  }
}

// ---------- the fountain and the Angel of the Waters ----------
function fountain(L) {
  const st = { flood: 0.3 };
  L.mat('stone', [176, 164, 136], st);
  L.lathe(0, 0, [[-0.5, 15.2], [0.22, 15.2], [0.28, 14.95], [0.6, 14.95], [0.66, 15.25], [0.84, 15.25], [0.84, 14.25], [0.6, 14.2], [-0.5, 14.2]], 48);
  // stone foot and the wide lower bowl
  L.lathe(0, 0, [[-0.5, 3.9], [0.25, 3.9], [0.25, 3.3], [0.55, 3.3], [0.55, 2.3], [0.95, 2.1]], 8, { smooth: false });
  L.mat('stone', [150, 146, 128], st);
  L.lathe(0, 0, [[0.95, 1.7], [1.35, 1.3], [1.7, 1.9], [2.05, 3.15], [2.25, 3.4], [2.42, 3.4], [2.42, 3.2], [2.3, 3.1]], 24);
  L.mat('metal', [126, 156, 170]);
  L.flat(L.ring(0, 0, 3.15, 24), 2.34, 'same');
  L.mat('stone', [150, 146, 128], st);
  L.lathe(0, 0, [[2.3, 1.2], [2.65, 1.1], [2.75, 0.62], [4.3, 0.5]], 8);
  const bz = () => L.mat('metal', BRONZE, { flood: 0.4 });
  bz();
  // four cherubs under the small upper bowl
  for (let k = 0; k < 4; k++) {
    const t = 0.785 + k * 1.5708,
      c = Math.cos(t),
      z = Math.sin(t),
      p = (r, s, y) => [c * r - z * s, z * r + c * s, y];
    L.lathe(c * 0.86, z * 0.86, [[2.65, 0.26], [3.05, 0.17], [3.35, 0.2], [3.62, 0.19], [3.72, 0.07]], 7);
    L.ball(c * 0.88, z * 0.88, 3.86, 0.15, 6);
    L.rod(p(0.88, 0.17, 3.6), p(1.1, 0.24, 3.25), 0.055, 5);
    L.rod(p(0.88, -0.17, 3.6), p(1, -0.3, 4.1), 0.055, 5);
  }
  L.lathe(0, 0, [[4.15, 0.5], [4.35, 0.75], [4.6, 1.55], [4.78, 1.78], [4.9, 1.78], [4.9, 1.6], [4.8, 1.5], [4.85, 0.85], [5.05, 0.7], [5.4, 0.62], [5.62, 0.5]], 18);
  L.flat(L.ring(0, 0, 0.5, 18), 5.62, 'same');
  // water falling from bowl to bowl
  L.mat('trim', [206, 220, 226], { flood: 0.25 });
  for (let k = 0; k < 28; k++) {
    const t = (k / 28) * 6.28319,
      c = Math.cos(t),
      z = Math.sin(t);
    L.rod([c * 1.8, z * 1.8, 4.82], [c * 2.05, z * 2.05, 2.36], 0.022, 3, 0.04);
    L.rod([c * 3.42, z * 3.42, 2.3], [c * 3.75, z * 3.75, 0.02], 0.022, 3, 0.05);
  }
  angel(L, 5.62, 1.06);
  for (const [u, v] of [[4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5]]) L.light(u, v, 8, [0.5, 0.42, 0.28]);
}
// she faces the terrace: f forward (south), s to her left (east), y up
function angel(L, y0, k) {
  const p = (f, s, y) => [-f * k, -s * k, y0 + y * k];
  L.mat('metal', BRONZE, { flood: 0.5 });
  const rows = [[0, 0.46], [0.12, 0.44], [0.5, 0.35], [1, 0.27], [1.25, 0.2], [1.45, 0.215], [1.68, 0.24], [1.8, 0.17], [1.88, 0.08], [1.98, 0.075]];
  L.lathe(0, 0, rows.map(([y, r]) => [y0 + y * k, r * k]), 12);
  // folds of the robe, blown back as she steps
  for (let i = 0; i < 9; i++) {
    const t = 0.35 + i * 0.7;
    L.rod(p(Math.cos(t) * 0.42, Math.sin(t) * 0.42, 0.02), p(Math.cos(t) * 0.19, Math.sin(t) * 0.19, 1.22), 0.06, 4, 0.025);
  }
  L.rod(p(0.26, 0.1, 0.05), p(0.14, 0.08, 1.05), 0.14, 6, 0.12);
  L.ball(-0.03 * k, 0, y0 + 2.12 * k, 0.15 * k, 9);
  L.ball(0.06 * k, 0, y0 + 2.15 * k, 0.14 * k, 7);
  // right hand held out over the water, left arm with the lily
  L.rod(p(0, -0.22, 1.7), p(0.18, -0.44, 1.42), 0.075, 6, 0.06);
  L.rod(p(0.18, -0.44, 1.42), p(0.56, -0.5, 1.36), 0.06, 6, 0.045);
  L.rod(p(0, 0.22, 1.7), p(0.08, 0.42, 1.36), 0.075, 6, 0.06);
  L.rod(p(0.08, 0.42, 1.36), p(0.36, 0.28, 1.46), 0.06, 6, 0.045);
  L.rod(p(0.38, 0.26, 1.15), p(0.32, 0.3, 1.95), 0.025, 4);
  L.ball(-0.32 * k, -0.3 * k, y0 + 1.98 * k, 0.07, 5);
  // wings, spread and swept back
  for (const s of [-1, 1]) {
    const at = (o, y, d) => p(-0.12 - o * 0.5 - d, s * (0.06 + o * 0.86), y),
      lead = [[0, 1.62], [0.3, 2.06], [0.72, 2.44], [1.15, 2.6], [1.5, 2.48], [1.66, 2.16]],
      tip = [[0.06, 0.98], [0.34, 0.62], [0.7, 0.62], [1.06, 0.88], [1.4, 1.3], [1.66, 1.8]];
    for (let i = 0; i < 5; i++) {
      const [a, b, c, d] = [lead[i], lead[i + 1], tip[i + 1], tip[i]];
      L.quad(at(...a, 0), at(...b, 0), at(...c, 0.05), at(...d, 0.05));
      L.quad(at(...a, 0.1), at(...b, 0.1), at(...c, 0.07), at(...d, 0.07));
      L.rod(at(...a, 0.05), at(...b, 0.05), 0.07, 5);
      // long feathers
      for (const t of [0.15, 0.6]) L.rod(at(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 0.1, 0.03), at(lerp(d[0], c[0], t), lerp(d[1], c[1], t) - 0.06, 0.06), 0.05, 4, 0.035);
    }
  }
}

// ---------- banks and rock: a rough surface over the ground, height hf(u, v) above the lake ----------
function land(L, u0, u1, v0, v1, st, hf, look) {
  const nu = Math.ceil((u1 - u0) / st),
    nv = Math.ceil((v1 - v0) / st),
    P = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const u = u0 + (i + (hash(i, j + 7) - 0.5) * 0.55) * st,
        v = v0 + (j + (hash(i + 31, j) - 0.5) * 0.55) * st,
        g = L.ground(u, v),
        h = hf(u, v);
      P.push([u, v, Math.max(h, g - 0.5), h - g]);
    }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = P[i * (nv + 1) + j],
        b = P[(i + 1) * (nv + 1) + j],
        c = P[(i + 1) * (nv + 1) + j + 1],
        d = P[i * (nv + 1) + j + 1];
      for (const [p, q, r] of (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
        if (Math.max(p[3], q[3], r[3]) < 0.03) continue;
        look((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, Math.max(p[2], q[2], r[2]) - Math.min(p[2], q[2], r[2]), i, j);
        L.tri(p, q, r);
      }
    }
}
const paint = (L, rocky) => (u, v, dz, i, j) => {
  const k = hash(i * 3.1, j * 1.7);
  if (hash(Math.floor(u / 3), Math.floor(v / 3)) < rocky || dz > 1.5) L.mat('stone', shade([128, 124, 114], 0.8 + 0.4 * k));
  else L.mat('concrete', shade(GREEN, 0.85 + 0.35 * k));
};
// earth heaped against a raised path. lines: [[u, v, deck], ...]
const berm = (lines, slope, lift) => (u, v) => {
  let inn = 1e9,
    out = -99;
  for (const l of lines)
    for (let i = 0; i + 1 < l.length; i++) {
      const [a, b] = [l[i], l[i + 1]],
        x = b[0] - a[0],
        z = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((u - a[0]) * x + (v - a[1]) * z) / (x * x + z * z))),
        d = Math.hypot(u - a[0] - x * t, v - a[1] - z * t),
        y = lerp(a[2], b[2], t);
      if (d < 1.6) inn = Math.min(inn, y - 0.7);
      else out = Math.max(out, y + lift - (d - 1.6) * slope);
    }
  return inn < 1e8 ? inn : out;
};
const shrub = (L, u, v, y, r, k) => {
  L.mat('concrete', shade([58, 80, 38], 0.75 + 0.6 * hash(k, 3)));
  L.lathe(u, v, [[y - 0.3, r * 0.7], [y + r * 0.4, r], [y + r * 1.0, r * 0.75], [y + r * 1.35, 0]], 6, { smooth: false });
};

// ---------- Bow Bridge ----------
function bow(L) {
  const F = frame(L, 2394.6, 7283.8, 2.115),
    LEN = 44.42,
    M = LEN / 2,
    d = (s) => Math.abs(s - M),
    map = (s) => 4.33 + 0.67 * Math.max(0, (d(s) - 7.4) / 14.8), // the path in the map data, which people walk on
    fl = (s) => Math.max(map(s) + 0.04, d(s) < 13 ? 4.72 - 0.13 * (d(s) / 12) ** 2 : 0),
    rt = (s) => Math.max(map(s) + 1.17, d(s) < 13 ? fl(s) + 1.12 + 0.2 * (1 - (d(s) / 12) ** 2) : 0),
    R = 9.15, // half the 18.3 m span
    arch = (e) => 1.05 + 2.7 * Math.sqrt(Math.max(0, 1 - (e / R) ** 2)) ** 1.15,
    cream = (k = 1) => L.mat('trim', shade(CREAM, k), { flood: 0.3 }),
    N = 24,
    strip = (s0, s1, n, f) => {
      for (let i = 0; i < n; i++) f(lerp(s0, s1, i / n), lerp(s0, s1, (i + 1) / n));
    };
  // hardwood deck
  L.mat('wood', [150, 92, 66]);
  strip(0, LEN, N, (a, b) => F.quad([a, -1.12, fl(a)], [b, -1.12, fl(b)], [b, 1.12, fl(b)], [a, 1.12, fl(a)]));
  for (const z of [-1, 1]) {
    // parapet: dark backing, then interlaced circles in relief on both faces
    L.mat('trim', [84, 86, 74]);
    strip(0, LEN, N, (a, b) => {
      const t = (s) => map(s) + 1.13;
      F.quad([a, 1.46 * z, fl(a) - 0.1], [b, 1.46 * z, fl(b) - 0.1], [b, 1.46 * z, t(b)], [a, 1.46 * z, t(a)]);
      F.quad([a, 1.1 * z, fl(a)], [b, 1.1 * z, fl(b)], [b, 1.1 * z, t(b)], [a, 1.1 * z, t(a)]);
      F.quad([a, 1.1 * z, t(a)], [b, 1.1 * z, t(b)], [b, 1.46 * z, t(b)], [a, 1.46 * z, t(a)]);
    });
    cream(1.05);
    const n = 86;
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n) * LEN,
        lo = fl(s) + 0.1,
        hi = rt(s) - 0.06,
        r = (hi - lo) / 2;
      for (const b of [1.5, 1.06]) hoop(L, (x, y) => F.q(x, b * z, y), s, (lo + hi) / 2, r - 0.075, r, 12);
    }
    // handrail, foot rail and cornice
    strip(0, LEN, N, (a, b) => {
      const bar = (p, q, y0, y1, f) => {
        F.quad([a, q, f(a) + y0], [b, q, f(b) + y0], [b, q, f(b) + y1], [a, q, f(a) + y1]);
        F.quad([a, p, f(a) + y0], [b, p, f(b) + y0], [b, p, f(b) + y1], [a, p, f(a) + y1]);
        F.quad([a, p, f(a) + y1], [b, p, f(b) + y1], [b, q, f(b) + y1], [a, q, f(a) + y1]);
        F.quad([a, p, f(a) + y0], [b, p, f(b) + y0], [b, q, f(b) + y0], [a, q, f(a) + y0]);
      };
      bar(1.0 * z, 1.58 * z, -0.07, 0.05, rt);
      bar(1.04 * z, 1.54 * z, -0.06, 0.12, fl);
      bar(1.46 * z, 1.74 * z, -0.32, -0.08, fl);
    });
    // the bow: an iron face with rosettes that shrink towards the crown
    const top = [],
      und = [],
      q = 26;
    for (let i = 0; i <= 12; i++) {
      const s = M - 12.8 + (25.6 * i) / 12;
      top.push([s, fl(s) - 0.1]);
    }
    for (let i = 0; i <= q; i++) {
      const e = -R * Math.cos((i / q) * Math.PI);
      und.push([M + e, arch(e)]);
    }
    cream(0.92);
    F.slab([0, z < 0 ? -1.62 : 1.62], [LEN, z < 0 ? -1.62 : 1.62], z < 0 ? 0.12 : -0.12, [[M - 12.8, -0.6], [M - R, -0.6], ...und, [M + R, -0.6], [M + 12.8, -0.6], ...top.reverse()]);
    cream(1.06);
    for (let i = 0; i < q; i++) F.beam([und[i][0], 1.66 * z, und[i][1] + 0.1], [und[i + 1][0], 1.66 * z, und[i + 1][1] + 0.1], 0.09);
    for (const g of [-1, 1]) {
      let e = 8.6;
      for (let k = 0; k < 11 && e > 1.2; k++) {
        let r = 0.2;
        for (let t = 0; t < 8; t++) r = Math.max(0.08, (fl(M + e - r) - 0.42 - (arch(Math.min(R, e - r * 1.2)) + 0.2)) / 2);
        r = Math.min(r, 1.05);
        const y = fl(M + e - r) - 0.4 - r;
        const f = (x, h) => F.q(x, 1.65 * z, h);
        hoop(L, f, M + g * (e - r), y, r * 0.78, r * 0.97, 14);
        if (r > 0.3) {
          hoop(L, f, M + g * (e - r), y, 0, r * 0.2, 8);
          for (let m = 0; m < 5; m++) hoop(L, f, M + g * (e - r) + Math.cos(m * 1.2566 + 1.57) * r * 0.48, y + Math.sin(m * 1.2566 + 1.57) * r * 0.48, r * 0.14, r * 0.27, 7);
        }
        e -= r * 2.05;
      }
    }
  }
  // underside
  cream(0.78);
  strip(0, 1, 18, (a, b) => {
    const e = (t) => -R * Math.cos(t * Math.PI);
    F.quad([M + e(a), -1.6, arch(e(a))], [M + e(b), -1.6, arch(e(b))], [M + e(b), 1.6, arch(e(b))], [M + e(a), 1.6, arch(e(a))]);
  });
  // stone abutments and piers with their eight urns
  for (const g of [-1, 1]) {
    L.mat('stone', [156, 148, 130]);
    F.box(M + g * 11.1, 0, 3.8, 3.1, -0.8, 4.1);
    F.box(M + g * 9.45, 0, 0.7, 3.9, -0.8, 1.1);
    F.box(M + g * 16, 0, 12, 2.9, -0.5, 4.0);
    for (const z of [-1, 1])
      for (const [e, w] of [[12.7, 0.8], [21.6, 0.7]]) {
        const s = M + g * e,
          y = rt(s) + 0.12,
          b = 1.46 * z;
        cream(1);
        F.box(s, b, w, w, e < 13 ? -0.6 : 3, y);
        F.box(s, b, w + 0.18, w + 0.18, y, y + 0.12);
        F.box(s, b, w + 0.1, w + 0.1, fl(s) - 0.1, fl(s) + 0.12);
        F.lathe(s, b, [[y + 0.12, 0.2], [y + 0.2, 0.1], [y + 0.34, 0.1], [y + 0.46, 0.27], [y + 0.72, 0.38], [y + 0.86, 0.34], [y + 0.94, 0.46], [y + 0.99, 0.42]], 10);
        L.mat('concrete', [84, 108, 52]);
        F.lathe(s, b, [[y + 0.96, 0.42], [y + 1.2, 0.4], [y + 1.42, 0.2], [y + 1.5, 0]], 7, { smooth: false });
      }
  }
  // banks at both ends: the paths climb up them to the bridge
  const line = (l) => l.map(([x, n, h]) => [...L.local([x, n]), h + L.ground(...L.local([x, n]))]),
    S = [
      line([[2391.4, 7289.2, 4.7], [2394.6, 7283.8, 5], [2398.4, 7276.4, 3.67], [2406, 7265.4, 0.67], [2408.6, 7262.8, 0]]),
      line([[2398.4, 7276.4, 3.67], [2394.6, 7274.2, 3], [2389, 7270.4, 1.67], [2380.6, 7266, 0.33], [2377, 7265, 0]]),
    ],
    T = [
      line([[2374.8, 7316.4, 4.7], [2371.6, 7321.8, 5], [2371.2, 7325.8, 4.33], [2371.2, 7328, 4], [2371.6, 7332.2, 3.33], [2373, 7335.8, 2.67], [2374.6, 7338.8, 2.33], [2377, 7342, 1.67], [2380, 7345.2, 1], [2383.2, 7349.8, 0]]),
      line([[2380, 7345.2, 1], [2384.4, 7339, 0]]),
    ];
  for (const [ls, sgn] of [[S, 1], [T, -1]]) {
    const h0 = berm(ls, 0.62, 0.3),
      h = (u, v) => {
        // stop short of the arch, and roughen
        const [a, b] = [(u - F.p(0, 0)[0]) * Math.cos(F.r) + (v - F.p(0, 0)[1]) * Math.sin(F.r), 0],
          e = M - sgn * (a - M) - M, // metres out over the water from this end
          over = Math.max(0, e - 5.5);
        return h0(u, v) - over * 0.85 + (hash(Math.round(u * 2), Math.round(v * 2)) - 0.6) * 0.45 + b;
      },
      us = ls.flat().map((p) => p[0]),
      vs = ls.flat().map((p) => p[1]);
    land(L, Math.min(...us) - 9, Math.max(...us) + 9, Math.min(...vs) - 9, Math.max(...vs) + 9, 1.45, h, paint(L, 0.33));
    for (let k = 0; k < 34; k++) {
      const l = ls[k % 2],
        i = Math.floor(hash(k, 1) * (l.length - 1)),
        t = hash(k, 2),
        o = (hash(k, 5) < 0.5 ? -1 : 1) * (2.7 + hash(k, 4) * 3.4),
        [p, q] = [l[i], l[i + 1]],
        w = Math.hypot(q[0] - p[0], q[1] - p[1]),
        u = lerp(p[0], q[0], t) - ((q[1] - p[1]) / w) * o,
        v = lerp(p[1], q[1], t) + ((q[0] - p[0]) / w) * o,
        y = h(u, v);
      let near = 1e9;
      for (const m of ls) for (const z of m) near = Math.min(near, Math.hypot(z[0] - u, z[1] - v));
      if (h0(u, v) > L.ground(u, v) + 0.5 && near > 2.2) shrub(L, u, v, y, 0.5 + hash(k, 6) * 0.5, k);
    }
  }
  for (const m of [[2401.5, 7279], [2404.5, 7262.5], [2388, 7265.8], [2374.6, 7327], [2368.6, 7336], [2384.2, 7345]]) {
    const p = L.local(m);
    lamp(L, ...p, Math.max(L.ground(...p), berm([...S, ...T], 0.62, 0.3)(...p)) - 0.1);
  }
}

// ---------- rough masonry ----------
// stones of uneven size standing proud of a wall. q(s, y, d) gives the point, keep(s, y) says where there is wall
function rubble(L, q, s0, s1, y0, y1, keep, col, size = 1, seed = 1) {
  let y = y0,
    row = 0;
  while (y < y1) {
    const h = (0.38 + 0.22 * hash(row, seed)) * size;
    let s = s0 - hash(row, seed + 9) * 0.6,
      i = 0;
    while (s < s1) {
      const w = (0.5 + 0.75 * hash(i, row + seed * 31)) * size,
        a = Math.max(s0, s) + 0.03,
        b = Math.min(s1, s + w) - 0.03,
        t = y + h - 0.05;
      if (b - a > 0.15 && keep(a, y) && keep(b, y) && keep(a, t) && keep(b, t)) {
        const d = 0.05 + 0.1 * hash(i + 5, row + seed * 7),
          j = (k) => (hash(i * 4 + k, row * 3 + seed) - 0.5) * 0.09 * size,
          A = [a, y + 0.02 + j(1)],
          B = [b + j(2) * 0.4, y + 0.02 + j(1)],
          C = [b, t + j(3)],
          D = [a - j(4) * 0.4, t + j(3) * 0.5],
          m = 0.05;
        L.mat('stone', shade(col, 0.76 + 0.5 * hash(i, row * 5 + seed)));
        const f = [q(A[0] + m, A[1] + m, d), q(B[0] - m, B[1] + m, d), q(C[0] - m, C[1] - m, d), q(D[0] + m, D[1] - m, d)],
          k = [q(...A, 0), q(...B, 0), q(...C, 0), q(...D, 0)];
        L.quad(...f);
        for (let e = 0; e < 4; e++) L.quad(k[e], k[(e + 1) % 4], f[(e + 1) % 4], f[e]);
      }
      s += w;
      i++;
    }
    y += h;
    row++;
  }
}

// ---------- Gapstow Bridge ----------
function gapstow(L) {
  const F = frame(L, 2209.6, 6322.2, 0.4717, 7.44 - LAKE),
    path = [[2183.8, 6314, 5], [2189.6, 6314, 6], [2199.6, 6317, 7.67], [2209.6, 6322.2, 8], [2219.6, 6327.2, 8], [2224.6, 6329.8, 7], [2229.6, 6332.2, 4.67]].map(([x, n, h]) => {
      const [a, b] = F.of([x, n]);
      return [a, b, h + F.ground(a, b)];
    }),
    R = 6.75,
    SPR = 1.7,
    CR = 6.75,
    arch = (e) => SPR + (CR - SPR) * Math.sqrt(Math.max(0, 1 - (e / R) ** 2)),
    OUT = 2.05,
    at = (a, f) => {
      let i = 0;
      while (i + 2 < path.length && path[i + 1][0] < a) i++;
      const p = path[i],
        q = path[i + 1];
      return lerp(p[f], q[f], (a - p[0]) / (q[0] - p[0]));
    },
    a0 = path[0][0],
    a1 = path[path.length - 1][0],
    cap = (a) => at(a, 2) + 1.18,
    dark = () => L.mat('stone', [84, 80, 74]);
  const strip = (s0, s1, n, f) => {
    for (let i = 0; i < n; i++) f(lerp(s0, s1, i / n), lerp(s0, s1, (i + 1) / n));
  };
  // height of the banks against the walls: low at the arch, up to the path further out
  const foot = (a) => {
    const e = Math.abs(a);
    return e < R ? -9 : Math.min(at(Math.max(a0, Math.min(a1, a)), 2) + 0.2, 1.5 + (e - R) * 0.42);
  };
  for (const z of [-1, 1]) {
    const B = (a, o) => at(a, 1) + o * z,
      face = (s, y, d) => F.q(s, B(s, OUT + d), y);
    dark();
    // wall behind the stones, in three parts so that the arch stays open
    const seg = (a, b, y0a, y0b) => F.quad([a, B(a, OUT), y0a], [b, B(b, OUT), y0b], [b, B(b, OUT), cap(b)], [a, B(a, OUT), cap(a)]);
    strip(a0, -R, 8, (a, b) => seg(a, b, -0.8, -0.8));
    strip(R, a1, 8, (a, b) => seg(a, b, -0.8, -0.8));
    strip(-1, 1, 20, (a, b) => seg(Math.sin(a * 1.5708) * R, Math.sin(b * 1.5708) * R, arch(Math.sin(a * 1.5708) * R), arch(Math.sin(b * 1.5708) * R)));
    strip(a0, a1, 14, (a, b) => {
      F.quad([a, B(a, 1.08), at(a, 2) - 0.3], [b, B(b, 1.08), at(b, 2) - 0.3], [b, B(b, 1.08), cap(b)], [a, B(a, 1.08), cap(a)]);
      F.quad([a, B(a, 1.08), cap(a)], [b, B(b, 1.08), cap(b)], [b, B(b, OUT), cap(b)], [a, B(a, OUT), cap(a)]);
    });
    const ring = 0.85;
    rubble(
      L,
      face,
      a0,
      a1,
      0,
      9.2,
      (s, y) => y < cap(s) - 0.02 && y > foot(s) - 0.8 && (Math.abs(s) > R + ring || y > SPR + (CR + ring - SPR) * Math.sqrt(Math.max(0, 1 - (s / (R + ring)) ** 2)) + 0.03),
      SCHIST,
      1.12,
      z + 3,
    );
    // rough inner face of the parapets
    rubble(L, (s, y, d) => F.q(s, B(s, 1.08 - d * 0.6), at(s, 2) + y), a0, a1, 0.02, 1.1, () => true, SCHIST, 1.05, z + 8);
    // the ring of long stones round the arch
    const n = 27;
    for (let i = 0; i < n; i++) {
      const t0 = Math.PI * (1 - (i + 0.06) / n),
        t1 = Math.PI * (1 - (i + 0.94) / n),
        o = ring + 0.3 * (hash(i, z + 4) - 0.4),
        d = 0.14 + 0.08 * hash(i, 9),
        g = (t, r) => [Math.cos(t) * (R + r), SPR + Math.sin(t) * (CR - SPR + r)],
        c = [g(t0, 0), g(t1, 0), g(t1, o), g(t0, o)];
      L.mat('stone', shade([134, 126, 114], 0.8 + 0.4 * hash(i, z + 6)));
      L.quad(...c.map((p) => face(...p, d)));
      for (let e = 0; e < 4; e++) L.quad(face(...c[e], -0.05), face(...c[(e + 1) % 4], -0.05), face(...c[(e + 1) % 4], d), face(...c[e], d));
    }
    // jagged coping
    let s = a0,
      i = 0;
    while (s < a1 - 0.3) {
      const w = 0.7 + 0.7 * hash(i, z + 12),
        c = Math.min(a1, s + w),
        m = (s + c) / 2;
      L.mat('stone', shade(SCHIST, 0.9 + 0.45 * hash(i, z + 14)));
      L.box(...F.p(m, B(m, (1.04 + OUT + 0.1) / 2)), c - s - 0.05, OUT - 1.04 + 0.12, cap(m) - 0.08 + F.Y, cap(m) + 0.14 + 0.14 * hash(i, z + 15) + F.Y, F.r + Math.atan2(at(c, 1) - at(s, 1), c - s));
      s = c;
      i++;
    }
  }
  // the vault, and the walls it springs from
  strip(-1, 1, 18, (a, b) => {
    const e = Math.sin(a * 1.5708) * R,
      f = Math.sin(b * 1.5708) * R;
    L.mat('stone', shade([104, 99, 90], 0.85 + 0.3 * hash(Math.round(a * 50), 3)));
    F.quad([e, -OUT - 0.1, arch(e)], [f, -OUT - 0.1, arch(f)], [f, OUT + 0.1, arch(f)], [e, OUT + 0.1, arch(e)]);
  });
  dark();
  for (const z of [-1, 1]) F.quad([R * z, -OUT - 0.1, -0.8], [R * z, OUT + 0.1, -0.8], [R * z, OUT + 0.1, SPR], [R * z, -OUT - 0.1, SPR]);
  // banks: long slopes under the approaches, boulders at the water
  const west = [[2160, 6324.6, 0], [2164.6, 6318.4, 1], [2168.4, 6316.4, 2.67], [2173.2, 6315, 3.33], [2179.4, 6314.2, 4.33], [2183.8, 6314, 5], [2189.6, 6314, 6], [2199.6, 6317, 7.67]],
    east = [[2219.6, 6327.2, 8], [2224.6, 6329.8, 7], [2229.6, 6332.2, 4.67], [2235.6, 6335.2, 1.67], [2244, 6340.4, 0]],
    line = (l) => l.map(([x, n, h]) => [...F.of([x, n]), 0].slice(0, 2).concat(h + F.ground(...F.of([x, n])))),
    W = line(west),
    E = line(east);
  const inv = (u, v) => {
    const o = F.p(0, 0),
      c = Math.cos(F.r),
      s = Math.sin(F.r);
    return [(u - o[0]) * c + (v - o[1]) * s, -(u - o[0]) * s + (v - o[1]) * c];
  };
  for (const l of [W, E]) {
    const h0 = berm([l], 0.6, 0.25),
      h = (u, v) => {
        const [a, b] = inv(u, v),
          e = Math.abs(a),
          r = (hash(Math.round(u * 2), Math.round(v * 2)) - 0.5) * 0.6;
        let y = h0(a, b);
        if (e < 19) y = Math.min(y, 1.5 + (e - R) * 0.42 - Math.max(0, Math.abs(b) - 4) * 0.4);
        if (e < R + 0.6) y = Math.abs(b) < 6 ? (R + 0.6 - e) * -2.5 + 0.9 : y - (R + 0.6 - e) * 1.2;
        return y + F.Y + (y < 3 ? r : r * 0.4);
      },
      pts = l.map((p) => F.p(p[0], p[1])),
      us = pts.map((p) => p[0]),
      vs = pts.map((p) => p[1]),
      R0 = F.p(l === W ? -5 : 5, 0);
    land(L, Math.min(...us, R0[0]) - 11, Math.max(...us, R0[0]) + 11, Math.min(...vs, R0[1]) - 11, Math.max(...vs, R0[1]) + 11, 1.7, h, paint(L, 0.3));
    for (let k = 0; k < 26; k++) {
      const i = Math.floor(hash(k, 21) * (l.length - 1)),
        t = hash(k, 22),
        o = (hash(k, 25) < 0.5 ? -1 : 1) * (3.4 + hash(k, 24) * 5),
        a = lerp(l[i][0], l[i + 1][0], t),
        b = lerp(l[i][1], l[i + 1][1], t) + o;
      const p = F.p(a, b);
      if (Math.abs(a) > 11 && h(...p) > L.ground(...p) + 0.5) shrub(L, ...p, h(...p), 0.5 + 0.7 * hash(k, 26), k + 50);
    }
  }
  for (const [a, b] of [[-24, 5.4], [-39, 5], [27, 3.6], [35, -3.4]]) {
    const p = F.p(a, b);
    lamp(L, ...p, Math.max(L.ground(...p), berm([W, E], 0.6, 0.25)(a, b) + F.Y) - 0.15);
  }
}

// ---------- Belvedere Castle on Vista Rock ----------
function belvedere(L) {
  const F = frame(L, 2628, 7697, -0.517, 15), // a towards the east-south-east, b towards the pond
    wall = [116, 112, 106],
    st = () => L.mat('stone', wall, { flood: 0.4 }),
    gr = () => L.mat('stone', GRANITE, { flood: 0.4 }),
    lit = [96, 68, 34],
    win = (c, w, y0, y1) => ({ c, w, y0, y1, kind: 'round', glass: lit }),
    H = 8.4;
  // main block, 5.2 x 6.9 m
  const [x0, x1, z0, z1] = [-1.5, 3.7, -4.2, 2.7];
  st();
  F.wall([x0, z0], [x1, z0], -1, H, 0.5, [win(1.3, 0.75, 1, 3), win(2.9, 0.75, 1, 3), win(1.1, 0.6, 4.6, 6.6), win(2.1, 0.6, 4.6, 6.6), win(3.1, 0.6, 4.6, 6.6)]);
  F.wall([x1, z0], [x1, z1], -1, H, 0.5, [win(5.2, 0.7, 1.2, 3), win(5.2, 0.7, 4.6, 6.6)]);
  F.wall([x1, z1], [x0, z1], -1, H, 0.5, [win(1.2, 0.7, 4.6, 6.6), win(2.3, 0.7, 4.6, 6.6), win(1.7, 0.9, 1.4, 3.2)]);
  F.wall([x0, z1], [x0, z0], -1, H, 0.5, [{ c: 4.5, w: 1.35, y0: -0.2, y1: 2.8, kind: 'round', glass: [70, 48, 24] }, win(4, 0.6, 4.6, 6.6), win(5.1, 0.6, 4.6, 6.6)]);
  // rough stones standing proud of the walls between the windows
  const clear = (o) => (s, y) => o.every(([c, w, a, b]) => Math.abs(s - c) > w / 2 + 0.12 || y < a - 0.2 || y > b + 0.2) && y < H - 0.1;
  rubble(L, (s, y, d) => F.q(x0 + s, z0 - d * 0.7, y), 0.3, 4.9, 0, H, clear([[1.3, 0.75, 1, 3], [2.9, 0.75, 1, 3], [2.1, 2.7, 4.6, 6.6], [2.6, 9, 3.5, 3.9]]), wall, 1.15, 21);
  rubble(L, (s, y, d) => F.q(x1 - s, z1 + d * 0.7, y), 0.3, 4.9, 0, H, clear([[1.75, 1.9, 4.6, 6.6], [1.7, 0.9, 1.4, 3.2], [2.6, 9, 3.5, 3.9]]), wall, 1.15, 22);
  L.mat('roof', [90, 88, 84]);
  F.quad([x0, z0, H - 0.5], [x1, z0, H - 0.5], [x1, z1, H - 0.5], [x0, z1, H - 0.5]);
  const band = (y, h, o) => {
    F.box(1.1, z0 - o / 2, x1 - x0 + 2 * o, o + 0.1, y, y + h, true);
    F.box(1.1, z1 + o / 2, x1 - x0 + 2 * o, o + 0.1, y, y + h, true);
    F.box(x0 - o / 2, -0.75, o + 0.1, z1 - z0, y, y + h, true);
    F.box(x1 + o / 2, -0.75, o + 0.1, z1 - z0, y, y + h, true);
  };
  gr();
  band(3.6, 0.24, 0.12);
  band(H - 0.95, 0.22, 0.18);
  // battlements
  const merlons = (a0, b0, a1, b1, y, n) => {
    const r = Math.abs(a1 - a0) > Math.abs(b1 - b0),
      l = Math.hypot(a1 - a0, b1 - b0) / (n * 2 - 1);
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5,
        a = lerp(a0, a1, t),
        b = lerp(b0, b1, t);
      st();
      F.box(a, b, r ? l : 0.45, r ? 0.45 : l, y, y + 0.5);
      gr();
      F.box(a, b, r ? l + 0.1 : 0.56, r ? 0.56 : l + 0.1, y + 0.5, y + 0.62);
    }
  };
  merlons(x0 + 0.4, z0 + 0.22, x1 - 0.4, z0 + 0.22, H, 4);
  merlons(x0 + 0.4, z1 - 0.22, x1 - 0.4, z1 - 0.22, H, 4);
  merlons(x0 + 0.22, z0 + 1.6, x0 + 0.22, z1 - 1.6, H, 3);
  merlons(x1 - 0.22, z0 + 1.6, x1 - 0.22, z1 - 1.6, H, 3);
  // square stair turret
  st();
  F.box(-0.45, 1.45, 2.35, 2.5, H - 1, 11);
  gr();
  F.box(-0.45, 1.45, 2.65, 2.8, 10.6, 10.85, true);
  merlons(-1.35, 0.42, 0.45, 0.42, 11, 2);
  merlons(-1.35, 2.48, 0.45, 2.48, 11, 2);
  L.mat('glow', lit);
  F.box(-0.45, 1.45, 2.42, 0.4, 8.9, 10.1);
  F.box(-0.45, 1.45, 0.4, 2.57, 8.9, 10.1);
  // the round-cornered tower: shaft, corbelled parapet, conical cap, flag
  const [ta, tb, tr] = [4.15, -3.4, 1.9];
  st();
  F.lathe(ta, tb, [[-1.5, tr + 0.35], [0.6, tr + 0.1], [0.8, tr], [11.2, tr]], 18);
  for (let k = 0; k < 9; k++)
    rubble(L, (s, y, d) => F.q(ta + Math.cos(s / tr) * (tr + d * 0.7 - 0.03), tb + Math.sin(s / tr) * (tr + d * 0.7 - 0.03), y), -3.4 + k * 0.95, -2.45 + k * 0.95, 1, 11.1, (s, y) => !(Math.abs(y - 3.9) < 0.3 || Math.abs(y - 7.6) < 0.25), wall, 1.25, 40 + k);
  gr();
  F.lathe(ta, tb, [[3.7, tr], [3.72, tr + 0.16], [3.96, tr + 0.16], [4, tr]], 18);
  F.lathe(ta, tb, [[11, tr], [11.45, tr + 0.38], [11.7, tr + 0.38]], 18);
  st();
  F.lathe(ta, tb, [[11.7, tr + 0.3], [12.3, tr + 0.3], [12.3, tr - 0.05], [11.6, tr - 0.05]], 18);
  for (let k = 0; k < 9; k++) {
    const t = (k / 9) * 6.28319;
    L.box(...F.p(ta + Math.cos(t) * (tr + 0.13), tb + Math.sin(t) * (tr + 0.13)), 0.36, 0.8, 12.3 + F.Y, 12.8 + F.Y, F.r + t);
  }
  F.lathe(ta, tb, [[11.6, tr - 0.35], [13, tr - 0.35]], 14);
  for (let k = 0; k < 7; k++) {
    const t = -2.5 + k * 0.78;
    for (const [y, h] of [[1.7, 1.5], [5.2, 1.6], [8.6, 1.5]]) {
      if ((k + Math.round(y)) % 2) continue;
      gr();
      L.box(...F.p(ta + Math.cos(t) * tr, tb + Math.sin(t) * tr), 0.36, 0.66, y - 0.15 + F.Y, y + h + 0.15 + F.Y, F.r + t);
      L.mat('glow', lit);
      L.box(...F.p(ta + Math.cos(t) * (tr + 0.06), tb + Math.sin(t) * (tr + 0.06)), 0.3, 0.34, y + F.Y, y + h + F.Y, F.r + t);
    }
  }
  L.mat('trim', [104, 106, 108], { flood: 0.3 });
  F.lathe(ta, tb, [[12.95, tr], [13.1, tr - 0.05], [14.6, 0.95], [16.3, 0.08]], 16);
  L.mat('metal', [190, 188, 180]);
  F.rod([ta, tb, 16.2], [ta, tb, 21.4], 0.06, 6, 0.04);
  F.ball(ta, tb, 21.45, 0.11, 6);
  flag(L, F, ta, tb, 21.2);
  // open loggia between the castle and the terrace, and two pavilions of painted wood
  pavilion(L, F, -10, -1.6, 0.4, 5.5, 4, 3, true);
  pavilion(L, F, -27, -19.6, 11.5, 17.8, 4, 3, false);
  pavilion(L, F, -32.6, -27.2, -4.4, 0, 3, 3, false);
  belfry(L, F, -28.7, 14.6);
  // terrace walls with granite caps
  const rail = (a, b) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)),
      r = F.r + Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const p = [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)],
        q = [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)],
        m = F.p((p[0] + q[0]) / 2, (p[1] + q[1]) / 2),
        g = Math.max(L.ground(...F.p(...p)), L.ground(...F.p(...q)), L.ground(...m)),
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      st();
      L.box(...m, l + 0.02, 0.45, g - 1.2, g + 0.95, r);
      gr();
      L.box(...m, l + 0.06, 0.62, g + 0.95, g + 1.1, r);
    }
  };
  for (const [a, b] of [
    [[-27, -4.6], [-20, -4.6]],
    [[-20, -4.6], [-20, -10]],
    [[-11.3, -10], [-11.3, -4.6]],
    [[-11.3, -4.6], [-1.7, -4.4]],
    [[-19.2, 11.4], [-17.8, 11.4]],
    [[-17.8, 11.4], [-18, 7.5]],
    [[-18, 7.5], [-14, 5.6]],
    [[-14, 5.6], [-10, 5.6]],
    [[-32.8, 0], [-32.8, 3.4]],
    [[-30.2, 5.6], [-30.2, 11.2]],
  ])
    rail(a, b);
  for (const [a, b] of [[-20, -10.1], [-11.3, -10.1], [-32.8, 3.6], [-30.2, 5.4]]) {
    const g = F.ground(a, b);
    st();
    F.box(a, b, 0.9, 0.9, g - 0.5, g + 1.35);
    gr();
    F.box(a, b, 1.1, 1.1, g + 1.35, g + 1.5);
  }
  // stone flags on the terrace
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 6; j++) {
      const a = -27 + i * 2.75,
        b = -4.2 + j * 2.75;
      if ((a > -4.3 && b > -1) || (a > -12.7 && b > -2.6 && a > -12) || (a > -19 && b > 4.6)) continue;
      L.mat('concrete', shade([142, 136, 124], 0.88 + 0.24 * hash(i, j + 3)));
      F.quad([a, b, F.ground(a, b) + 0.05], [a + 2.68, b, F.ground(a + 2.68, b) + 0.05], [a + 2.68, b + 2.68, F.ground(a + 2.68, b + 2.68) + 0.05], [a, b + 2.68, F.ground(a, b + 2.68) + 0.05]);
    }
  // Vista Rock: bare schist falling from the walls to Turtle Pond
  const back = [[-33, 19], [-19.3, 19], [-19.2, 11.7], [-18, 11.7], [-18.2, 7.9], [-14, 6], [-9.9, 5.9], [-1.7, 5.7], [-1.6, 3], [3.6, 3], [3.8, -1.4], [6, -1.6], [6.4, -4.4], [4.6, -5.8], [4.4, -9], [18, -9], [18, 40], [-33, 40]],
    seg = (p, a, b) => {
      const x = b[0] - a[0],
        z = b[1] - a[1],
        t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z)));
      return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - z * t);
    },
    crag = (u, v) => {
      const o = F.p(0, 0),
        c = Math.cos(F.r),
        s = Math.sin(F.r),
        a = (u - o[0]) * c + (v - o[1]) * s,
        b = -(u - o[0]) * s + (v - o[1]) * c;
      let d = 1e9;
      for (let i = 0; i < 14; i++) d = Math.min(d, seg([a, b], back[i], back[i + 1]));
      const g = L.ground(u, v);
      if (!inPoly(back, a, b)) return d < 0.9 ? g + 0.5 : -99;
      const reach = a > 3 ? 9 : 12.5,
        t = d / reach,
        crest = a > -3 ? 3.2 : a > -11 ? 2.4 : a > -19 ? 1.7 : 1.3,
        n = hash(Math.floor(a / 2.3), Math.floor(b / 2.3)),
        y = crest * (1 - t) + (n - 0.45) * 1.7 * (1 - t * 0.6);
      return t > 1.05 ? -99 : g + (d < 1 ? Math.min(y, crest) : y);
    };
  const c = [[-33, 6], [9, -9], [9, 22], [-33, 34]].map((p) => F.p(...p));
  land(L, Math.min(...c.map((p) => p[0])), Math.max(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1])), Math.max(...c.map((p) => p[1])), 1.35, crag, (u, v, dz, i, j) => {
    const k = hash(i * 2.3, j * 1.9);
    if (dz < 0.35 && k < 0.3) L.mat('concrete', shade(GREEN, 0.8 + k));
    else L.mat('stone', shade([130, 126, 118], 0.68 + 0.5 * k), { flood: 0.12 });
  });
  for (const [a, b] of [[-15.6, -4], [-24, 5.8], [-13, 0.6], [-3, -5.6], [-22, -11]]) lamp(L, ...F.p(a, b));
  L.light(...F.p(1, -8), 14, [0.7, 0.55, 0.34]);
  L.light(...F.p(8, -3), 14, [0.6, 0.48, 0.3]);
  L.light(...F.p(-1, 9), 16, [0.6, 0.48, 0.3]);
}
function flag(L, F, a, b, y) {
  const w = 2.5,
    h = 1.35,
    q = (s, t) => F.q(a - 0.06 - s * w * 0.95, b + Math.sin(s * 5) * 0.16, y - t * h - s * 0.12);
  for (let k = 0; k < 13; k++) {
    L.mat('awning', k % 2 ? [236, 234, 228] : [176, 34, 44], { flood: 0.5 });
    for (let i = 0; i < 4; i++) {
      const s0 = Math.max(i / 4, k < 7 ? 0.4 : 0),
        s1 = (i + 1) / 4;
      if (s1 > s0) L.quad(q(s0, (k + 1) / 13), q(s1, (k + 1) / 13), q(s1, k / 13), q(s0, k / 13));
    }
  }
  L.mat('awning', [38, 48, 98], { flood: 0.5 });
  for (const [s0, s1] of [[0, 0.2], [0.2, 0.4]]) L.quad(q(s0, 7 / 13), q(s1, 7 / 13), q(s1, 0), q(s0, 0));
}
const TIMBER = [142, 82, 62],
  TRIMC = [86, 112, 100];
// an open timber shelter on a stone kerb. na, nb: posts each way
function pavilion(L, F, a0, a1, b0, b1, na, nb, stone) {
  let g = -9;
  for (const a of [a0, a1]) for (const b of [b0, b1]) g = Math.max(g, F.ground(a, b));
  const am = (a0 + a1) / 2,
    bm = (b0 + b1) / 2,
    y = g + 3.1;
  L.mat('concrete', [138, 132, 120]);
  F.box(am, bm, a1 - a0, b1 - b0, g - 1.4, g + 0.12);
  // wall on the pond side
  L.mat('stone', [116, 112, 106], { flood: 0.3 });
  F.box(am, b1 - 0.2, a1 - a0, 0.4, g - 1.4, g + 1);
  L.mat('stone', GRANITE, { flood: 0.3 });
  F.box(am, b1 - 0.2, a1 - a0 + 0.1, 0.55, g + 1, g + 1.14);
  for (let i = 0; i < na; i++)
    for (let j = 0; j < nb; j++) {
      if (i && i < na - 1 && j && j < nb - 1) continue;
      const a = lerp(a0 + 0.25, a1 - 0.25, i / (na - 1)),
        b = lerp(b0 + 0.25, b1 - 0.25, j / (nb - 1));
      if (stone) (L.mat('stone', [124, 120, 112], { flood: 0.35 }), F.box(a, b, 0.42, 0.42, g, y));
      else {
        L.mat('stone', GRANITE);
        F.box(a, b, 0.42, 0.42, g, g + 0.7);
        L.mat('trim', TIMBER);
        F.box(a, b, 0.2, 0.2, g + 0.7, y);
      }
      L.mat('trim', TRIMC);
      for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const e = a + x * 0.7,
          f = b + z * 0.7;
        if (e > a0 && e < a1 && f > b0 && f < b1) F.beam([a, b, y - 0.8], [e, f, y - 0.06], 0.05);
      }
    }
  L.mat('trim', TIMBER);
  for (const b of [b0 + 0.25, b1 - 0.25]) F.box(am, b, a1 - a0, 0.24, y - 0.08, y + 0.2, true);
  for (const a of [a0 + 0.25, a1 - 0.25]) F.box(a, bm, 0.24, b1 - b0, y - 0.08, y + 0.2, true);
  L.mat('trim', TRIMC);
  F.box(am, bm, a1 - a0 + 1.1, b1 - b0 + 1.1, y + 0.2, y + 0.32, true);
  L.mat('trim', [92, 96, 102]);
  F.gable(am, bm, a1 - a0 + 1.2, b1 - b0 + 1.2, y + 0.32, y + 2, 0, 0.62);
  L.mat('glow', [255, 190, 110]);
  F.ball(am, bm, y - 0.2, 0.12, 6);
  L.light(...F.p(am, bm), 9, [1, 0.76, 0.46]);
}
// the painted wood tower at the north-west corner
function belfry(L, F, a, b) {
  const g = Math.max(F.ground(a - 1.5, b), F.ground(a + 1.5, b)),
    w = 2.7;
  L.mat('stone', [116, 112, 106], { flood: 0.3 });
  F.box(a, b, w + 0.5, w + 0.5, g - 1.4, g + 1);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    L.mat('trim', TIMBER);
    F.box(a + (i * w) / 2, b + (j * w) / 2, 0.24, 0.24, g + 1, g + 7);
    L.mat('trim', TRIMC);
    for (const y of [3.4, 6.9]) {
      F.beam([a + (i * w) / 2, b + (j * w) / 2, g + y - 0.9], [a + i * (w / 2 - 0.8), b + (j * w) / 2, g + y], 0.05);
      F.beam([a + (i * w) / 2, b + (j * w) / 2, g + y - 0.9], [a + (i * w) / 2, b + j * (w / 2 - 0.8), g + y], 0.05);
    }
  }
  L.mat('trim', TIMBER);
  F.box(a, b, w + 0.5, w + 0.5, g + 3.4, g + 3.75, true);
  F.box(a, b, w + 0.5, w + 0.5, g + 6.9, g + 7.2, true);
  L.mat('trim', TRIMC);
  for (const y of [4.2, 4.7]) for (const s of [-1, 1]) (F.box(a, b + (s * w) / 2, w, 0.08, g + y, g + y + 0.1), F.box(a + (s * w) / 2, b, 0.08, w, g + y, g + y + 0.1));
  F.box(a, b, w + 1.3, w + 1.3, g + 7.2, g + 7.32, true);
  L.mat('trim', [92, 96, 102]);
  F.gable(a, b, w + 1.4, w + 1.4, g + 7.32, g + 10, 0, 1);
  L.mat('trim', [206, 164, 72]);
  F.rod([a, b, g + 9.9], [a, b, g + 11], 0.05, 5, 0.02);
}
