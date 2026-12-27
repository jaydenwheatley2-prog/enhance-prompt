// Cathedral of St. John the Divine and, seven blocks up Amsterdam Avenue, Columbia's Low Library with its steps.
// u runs east along the nave, v north. y = 0 is the pavement at the west front.
const AT = [3233.9, 10409.4],
  YAW = -0.4946,
  onMap = (u, v) => [AT[0] + u * Math.cos(YAW) - v * Math.sin(YAW), AT[1] + u * Math.sin(YAW) + v * Math.cos(YAW)],
  area = (u0, u1, v0, v1) => [onMap(u0, v0), onMap(u1, v0), onMap(u1, v1), onMap(u0, v1)];
landmark({
  name: 'St. John the Divine and Low Library',
  at: AT,
  yaw: YAW,
  // the cathedral, Low Library, and the block that stands for the Alma Mater on the steps
  clear: [area(-94, 91, -24, 24), area(-285, -214, 397, 470), area(-250, -242, 376, 385)],
  ground: 36.4,
  top: 60,
  range: 1500,
  build(L) {
    westFront(L);
    nave(L);
    crossing(L);
    choir(L);
    library(L);
    steps(L);
    plaza(L);
  },
  far(L) {
    skyline(L);
  },
});

const LIME = [194, 185, 166],
  LIGHT = [208, 201, 186],
  GRANITE = [142, 132, 118],
  ROUGH = [120, 110, 98],
  LEAD = [104, 112, 110],
  TILE = [172, 128, 98],
  LOWSTONE = [212, 204, 188],
  LOWGRAN = [168, 163, 154],
  BRONZE = [84, 98, 80];
// stained glass: dim by day, glowing at night
const BLUES = [[40, 54, 118], [30, 42, 92], [52, 72, 134], [40, 54, 118], [104, 34, 36], [36, 78, 92], [122, 86, 40]],
  WARMS = [[104, 76, 42], [92, 64, 34], [112, 84, 48], [58, 52, 74], [96, 48, 34]],
  DARK = [[24, 24, 28]];
let seed = 1;
const pick = (p) => p[Math.floor((seed = (seed * 16807) % 2147483647) / 2147483647 * p.length)];
const stone = (L, c = LIME, flood = 0) => L.mat('stone', c, { flood });

// ends of a wall as seen from outside: north or south side at distance v, and west-facing walls
const flank = (s, u0, u1, v) => (s > 0 ? [[u1, v], [u0, v]] : [[u0, -v], [u1, -v]]);
const west = (u, c, h) => [[u, c + h], [u, c - h]];
const riseOf = (kind, w) => (kind === 'round' ? w / 2 : kind === 'pointed' ? w * 0.87 : 0);
const along = ([a, b], s, d) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l;
  return [a[0] + x * s - y * d, a[1] + y * s + x * d];
};
const circle = (c, y, r, n, ph = 0) => Array.from({ length: n }, (_, i) => [c + r * Math.cos(ph + (i / n) * 6.28319), y + r * Math.sin(ph + (i / n) * 6.28319)]);

// a front skin with window openings, standing `depth` in front of a solid body. Each window gets coloured panes and stone tracery
// windows: { c, w, y0, y1, kind, lights, pal, n }
function skin(L, e, y0, y1, depth, wins, rgb, flood = 0) {
  const l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]),
    hole = (o) => L.opening(o.c, o.w, o.y0, o.y1, o.kind || 'pointed', o.n || 8);
  stone(L, rgb, flood);
  L.slab(e[0], e[1], depth, [[0, y0], [l, y0], [l, y1], [0, y1]], wins.map(hole), { back: false });
  for (const o of wins) {
    const kind = o.kind || 'pointed',
      ys = o.y1 - riseOf(kind, o.w),
      k = o.lights || 1,
      d = depth - 0.06,
      rows = Math.max(1, Math.round((ys - o.y0) / 1.7)),
      cols = o.pal === DARK ? 1 : k > 1 ? k : o.w > 1.6 ? 2 : 1,
      p = (s, y) => [...along(e, s, d), y];
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < (o.pal === DARK ? 1 : rows); j++) {
        const m = o.pal === DARK ? 1 : rows,
          s0 = o.c - o.w / 2 + (o.w * i) / cols,
          s1 = s0 + o.w / cols,
          h0 = o.y0 + ((ys - o.y0) * j) / m,
          h1 = o.y0 + ((ys - o.y0) * (j + 1)) / m;
        L.mat('glow', pick(o.pal || BLUES));
        L.quad(p(s0, h0), p(s1, h0), p(s1, h1), p(s0, h1));
      }
    L.mat('glow', pick(o.pal || BLUES));
    if (kind !== 'flat') L.slab(along(e, 0, d), along(e, l, d), 0, L.opening(o.c, o.w, ys, o.y1, kind, 6), [], { back: false });
    if (k > 1) {
      const m = 0.2,
        lw = (o.w - m * (k + 1)) / k,
        r = o.w * (k > 2 ? 0.18 : 0.15),
        top = ys + lw * 0.87,
        H = [];
      for (let i = 0; i < k; i++) H.push(L.opening(o.c - o.w / 2 + m + lw / 2 + i * (lw + m), lw, o.y0 + 0.15, top, 'pointed', 4));
      H.push(circle(o.c, top + r + (k > 2 ? 0.15 : -0.1), r, 8));
      stone(L, rgb, flood);
      L.slab(along(e, 0, d - 0.35), along(e, l, d - 0.35), 0.28, hole(o), H, { back: false });
    }
  }
  return stone(L, rgb, flood);
}
// stepped buttress against a wall at p, pointing along angle t. tiers: [[top, depth], ...] from the bottom up, sloping back between them
function buttress(L, p, t, w, y0, tiers) {
  const dx = Math.cos(t),
    dy = Math.sin(t),
    a = [p[0] + (dy * w) / 2, p[1] - (dx * w) / 2],
    o = [[0, y0], [tiers[0][1], y0]];
  tiers.forEach(([y, d], i) => {
    const n = tiers[i + 1]?.[1] ?? 0;
    o.push([d, y], [n, y + (d - n) * 1.3]);
  });
  return L.slab(a, [a[0] + dx * 9, a[1] + dy * 9], w, o);
}
const pinnacle = (L, u, v, w, y0, y1) => L.box(u, v, w, w, y0, y0 + (y1 - y0) * 0.45).gable(u, v, w * 1.25, w * 1.25, y0 + (y1 - y0) * 0.45, y1, 0, 1);
const figure = (L, u, v, y, h) =>
  L.lathe(u, v, [[y, h * 0.15], [y + h * 0.35, h * 0.12], [y + h * 0.74, h * 0.15], [y + h * 0.84, h * 0.05], [y + h * 0.9, h * 0.085], [y + h, 0]], 6);

// a traceried wheel facing west: n petals round a hub, 2n roundels at the rim
function rose(L, u, v, y, R, n, rgb, flood) {
  const e = west(u, v, R * 1.06),
    c = R * 1.06,
    g = west(u + 0.5, v, R * 1.06),
    holes = [circle(c, y, R * 0.17, 14)],
    at = (r, t) => [c + r * R * Math.cos(t), y + r * R * Math.sin(t)],
    step = 6.28319 / n;
  for (let i = 0; i < n; i++) {
    const t = i * step + 0.26,
      w = step / 2;
    holes.push([at(0.24, t - w * 0.62), at(0.24, t + w * 0.62), at(0.6, t + w * 0.82), at(0.69, t + w * 0.62), at(0.74, t), at(0.69, t - w * 0.62), at(0.6, t - w * 0.82)].reverse());
  }
  for (let i = 0; i < 2 * n; i++) holes.push(circle(...at(0.865, (i * step) / 2 + 0.26 + step / 4), R * Math.min(0.09, 1.1 / n), 7));
  stone(L, rgb, flood);
  L.slab(e[0], e[1], 0.45, circle(c, y, R * 1.06, 32), holes, { back: false });
  const p = (r, t) => { const q = at(r, t); return [...along(g, q[0], 0), q[1]]; },
    ring = (r0, r1, k, ph, pal) => {
      for (let i = 0; i < k; i++) {
        const a = ph + (i * 6.28319) / k, b = a + 6.28319 / k;
        L.mat('glow', pal[i % pal.length]);
        L.quad(p(r0, a), p(r1, a), p(r1, b), p(r0, b));
      }
    };
  ring(0.02, 0.2, n, 0, [[150, 112, 52]]);
  ring(0.2, 0.46, n, 0.26 - step / 2, [[56, 74, 158], [128, 40, 40]]);
  ring(0.46, 0.79, n * 2, 0.26 - step / 2, [[40, 58, 140], [58, 84, 168], [44, 60, 136], [66, 60, 140]]);
  ring(0.79, 1.02, n * 2, 0.26, [[134, 92, 44], [46, 66, 148], [130, 44, 40], [46, 66, 148]]);
  return stone(L, rgb, flood);
}

// gabled porch with a stepped pointed doorway. Bay centre c, half width h, front at u0, back wall at u1
function portal(L, c, h, u0, u1, y0, w, spring, apex, orders, big) {
  const e = west(u0, c, h),
    W = 2 * h,
    dd = (u1 - u0) / (orders + 1),
    shape = (i) => {
      const q = w - i * (w * (big ? 0.085 : 0.1));
      return L.opening(h, q, y0 + 0.01 * i, spring + q * 0.87, 'pointed', big ? 14 : 10);
    };
  stone(L, LIME, 0.3);
  L.slab(e[0], e[1], u1 - u0, [[0, y0 - 2.6], [W, y0 - 2.6], [W, spring + w * 0.2], [h, apex], [0, spring + w * 0.2]], [shape(0)], { back: false });
  for (let i = 0; i < orders; i++) {
    stone(L, i % 2 ? LIME : LIGHT, 0.3);
    const f = west(u0 + dd * (i + 1), c, h);
    L.slab(f[0], f[1], dd, shape(i).map((p) => p), [shape(i + 1)], { back: false });
  }
  // coping and crockets on the gable, finial on top
  stone(L, LIGHT, 0.3);
  const lo = spring + w * 0.2;
  for (const s of [1, -1]) {
    L.beam([u0 - 0.1, c + s * h, lo + 0.1], [u0 - 0.1, c, apex + 0.15], 0.24);
    for (let i = 1; i < (big ? 7 : 4); i++) {
      const t = i / (big ? 7 : 4);
      L.box(u0 - 0.1, c + s * h * (1 - t), 0.45, 0.45, lo + (apex - lo) * t, lo + (apex - lo) * t + 0.75);
    }
  }
  L.box(u0 + 0.1, c, 0.35, 0.35, apex, apex + 1.7).box(u0 + 0.1, c, 0.3, 1.1, apex + 0.85, apex + 1.15);
  // doors, lintel and carved tympanum at the back
  const q = w * (1 - orders * (big ? 0.085 : 0.1)),
    ub = u1 - 0.08,
    doorTop = spring - (big ? 1.6 : 0.6),
    crown = spring + q * 0.87;
  stone(L, LIGHT, 0.25);
  const b = west(ub - 0.25, c, h);
  L.slab(b[0], b[1], 0.2, L.opening(h, q, doorTop, crown, 'pointed', 8), [], { back: false });
  L.box(ub - 0.25, c, 0.4, q, doorTop - 0.1, doorTop + 0.55);
  if (big) rose(L, ub - 0.8, c, spring + q * 0.3, q * 0.36, 8, LIGHT, 0.25);
  else for (let i = -1; i < 2; i++) figure(L, ub - 0.35, c + i * q * 0.2, doorTop + 0.6, i ? q * 0.3 : q * 0.42);
  L.mat(big ? 'metal' : 'wood', big ? [112, 88, 56] : [92, 58, 36]);
  for (const s of [1, -1]) {
    L.box(ub - 0.12, c + (s * q) / 4, 0.24, q / 2 - 0.35, y0, doorTop);
    for (let r = 0; big && r < 6; r++) for (const k of [-1, 1]) L.box(ub - 0.26, c + (s * q) / 4 + k * q * 0.11, 0.08, q * 0.17, y0 + 0.4 + r * 1.02, y0 + 1.2 + r * 1.02);
  }
  stone(L, LIGHT, 0.25);
  L.box(ub - 0.35, c, 0.55, 0.45, y0, doorTop);
  // saints standing in the jambs
  for (let i = 0; i < orders; i++)
    for (const s of [1, -1]) {
      const v = c + s * (w * (1 - (i + 0.5) * (big ? 0.085 : 0.1)) * 0.5 + 0.1);
      figure(L, u0 + dd * (i + 0.85), v, y0 + 1.7, big ? 2.9 : 2.1);
      L.box(u0 + dd * (i + 0.85), v, 0.5, 0.5, y0 + 0.02, y0 + 1.7);
    }
  L.light(u0 - 3, c, big ? 13 : 8, [1, 0.78, 0.5]);
}

function westFront(L) {
  const F = 2,
    F0 = -88,
    FL = 0.35;
  // steps down to Amsterdam Avenue
  L.mat('stone', [172, 165, 152]);
  L.box(-96.5, 0, 9.4, 61, -1.6, -0.3).stairs([-101, 0], [-92.4, 0], 61, -0.3, F, 14).box(-90, 0, 5, 61, -1.6, F - 0.01);
  // solid bodies behind the skins: two flanks and the centre
  stone(L, LIME, FL);
  for (const s of [1, -1]) L.prism(L.rect(-79.3, s * 17.7, 15.6, 20.2), -1.5, 45, { roof: [120, 118, 112] });
  L.prism(L.rect(-79, 0, 14.8, 15.4), -1.5, 45, { roof: false });
  // central bay: the great rose set in a deep pointed recess
  L.slab(...west(F0, 0, 7.6), 1.6, [[0, -1], [15.2, -1], [15.2, 45], [0, 45]], [L.opening(7.6, 13.7, 28, 44.4, 'pointed', 18)], { back: false });
  rose(L, -87.0, 0, 35.2, 6.1, 12, LIGHT, FL);
  for (const [i, d] of [[0, -0.25], [1, 0.55]]) {
    stone(L, LIGHT, FL);
    const o = L.opening(7.6, 14.3 - i * 0.6 , 27.9 + i * 0.12, 44.9 - i * 0.52, 'pointed', 18),
      q = L.opening(7.6, 13.7 - i * 0.6, 28 + i * 0.12, 44.4 - i * 0.52, 'pointed', 18);
    L.slab(...west(F0 + d, 0, 7.6), 0.5, o, [q], { back: false });
  }
  // west gable with its little wheel and cross
  stone(L, LIME, FL);
  L.slab(...west(F0, 0, 9.6), 1.4, [[0, 45], [19.2, 45], [19.2, 46], [9.6, 55.6], [0, 46]], [circle(9.6, 49, 1.5, 12)]);
  L.mat('glow', [46, 62, 130]).slab(...west(F0 + 0.7, 0, 9.6), 0, circle(9.6, 49, 1.5, 12), [], { back: false });
  stone(L, LIGHT, FL);
  for (const s of [1, -1]) L.beam([F0 + 0.6, s * 9.7, 46.1], [F0 + 0.6, 0, 55.9], 0.42);
  L.box(F0 + 0.6, 0, 0.45, 0.45, 55.6, 59).box(F0 + 0.6, 0, 0.4, 1.9, 57.3, 57.75);
  // side bays: arcades, tall lancets
  for (const s of [1, -1]) {
    const at = (v) => (s > 0 ? 28.7 - v : v - 7.6),
      e = s > 0 ? [[F0, 28.7], [F0, 7.6]] : [[F0, -7.6], [F0, -28.7]],
      lancet = (v, w, y0, y1) => ({ c: at(v), w, y0, y1, lights: 2 });
    skin(L, e, -1, 45, 0.9, [lancet(19.6, 3, 28, 42.6), lancet(23.7, 3, 28, 42.6), lancet(12.5, 3, 28, 41.6)], LIME, FL);
    skin(L, flank(s, F0, -71.5, 28.7), -1.5, 45, 0.9, [
      { c: 5.7, w: 3, y0: 28, y1: 42.6, lights: 2 }, { c: 10.8, w: 3, y0: 28, y1: 42.6, lights: 2 },
      { c: 5.7, w: 2.4, y0: 8, y1: 18 }, { c: 10.8, w: 2.4, y0: 8, y1: 18 }], LIME, FL);
    // galleries of saints above the doors
    for (const [c, h, n] of [[21.65, 4.25, 5], [12.5, 2.4, 3]]) {
      const w = (2 * h) / n;
      stone(L, LIGHT, FL);
      L.slab(...west(F0 - 0.7, s * c, h), 0.7, [[0, 21.8], [2 * h, 21.8], [2 * h, 26.6], [0, 26.6]],
        Array.from({ length: n }, (_, i) => L.opening((i + 0.5) * w, w * 0.72, 22.2, 26, 'pointed', 6)), { back: false });
      for (let i = 0; i < n; i++) figure(L, F0 - 0.32, s * c - h + (i + 0.5) * w, 22.2, 2.7);
    }
    stone(L, LIGHT, FL);
    portal(L, s * 21.65, 4.25, -91.2, F0, F, 7, 7.4, 20.4, 3);
    portal(L, s * 12.5, 2.4, -90.7, F0, F, 3.8, 7, 15.6, 2);
    // great buttresses between the bays, and on the corners
    stone(L, LIME, FL);
    const top = s < 0 ? [[19.5, 3.6], [33, 2.6], [44, 1.7], [57, 0.9]] : [[19.5, 3.6], [33, 2.6], [43, 1.5]];
    buttress(L, [F0, s * 8.85], Math.PI, 2.5, -1.6, [[20.5, 4], [33, 2.8], [44.2, 1.4]]);
    buttress(L, [F0, s * 16.15], Math.PI, 2.5, -1.6, top);
    buttress(L, [F0, s * 27.3], Math.PI, 2.8, -1.6, top);
    for (const u of [-86.6, -73]) buttress(L, [u, s * 28.7], (s * Math.PI) / 2, 2.8, -2, top.map(([y, d]) => [y, d * 0.62]));
    pinnacle(L, F0 - 0.2, s * 8.85, 1.9, 45, 53);
    // string courses
    stone(L, LIGHT, FL);
    for (const [y, d] of [[20.9, 0.5], [26.6, 0.5], [44.4, 0.6]]) L.box(-79.6 - d / 2, s * 18.2 + (s * d) / 2, 17 + d, 21.2 + d, y, y + 0.7);
    // canopied statues on the buttress faces
    for (const v of [8.85, 16.15]) {
      figure(L, F0 - 3.2, s * v, 22.6, 3.4);
      pinnacle(L, F0 - 3.2, s * v, 1.3, 26.4, 30.4);
    }
  }
  // north tower stops at a plain parapet
  stone(L, LIME, FL);
  for (const [u, v, lu, lv] of [[-87.6, 21.8, 0.8, 13.8], [-71.9, 21.8, 0.8, 13.8], [-79.7, 28.3, 15, 0.8], [-79.7, 15.3, 15, 0.8]]) L.box(u, v, lu, lv, 45, 46.7);
  for (const [u, v, h] of [[-86.8, 27.5, 48.6], [-72.8, 27.5, 47.7], [-86.8, 16.1, 48.2], [-72.8, 16.1, 47.4]]) L.cyl(u, v, 1.5, 45, h, 8);
  for (const s of [1, -1]) L.box(-87.6, s * 12.5, 0.8, 4.8, 45, 46.3);
  // south tower: one paler stage more, ending in bare corner stumps
  L.prism(L.rect(-79.7, -21.8, 14, 11.4), 45, 58.6, { roof: [128, 126, 120] });
  const T = { y0: 47.6, y1: 56.6, w: 3, lights: 2, pal: DARK },
    pair = (l) => [{ ...T, c: l / 2 - 2.2 }, { ...T, c: l / 2 + 2.2 }];
  for (const e of [west(-87.6, -21.8, 6.6), [[-71.8, -28.4], [-71.8, -15.2]], [[-87.6, -28.4], [-71.8, -28.4]], [[-71.8, -15.2], [-87.6, -15.2]]])
    skin(L, e, 45, 58.6, 0.9, pair(Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1])), LIGHT, FL);
  for (const [u, v, h] of [[-86.6, -27.4, 61], [-72.8, -27.4, 60], [-86.6, -16.2, 60.6], [-72.8, -16.2, 59.6]]) L.cyl(u, v, 1.7, 45, h, 8);
  for (const [u, v, lu, lv] of [[-87.4, -21.8, 0.7, 9], [-71.9, -21.8, 0.7, 6], [-79.7, -28.2, 10, 0.7]]) L.box(u, v, lu, lv, 58.6, 59.5);
  portal(L, 0, 7.6, -92.2, F0, F, 12, 9.8, 27.4, 5, true);
}

function nave(L) {
  const U0 = -72,
    U1 = -12,
    N = 8,
    B = (U1 - U0) / N,
    AI = 20,
    CL = 9.5;
  // bodies: aisles and the high vessel, closed at the crossing by a bare end wall
  stone(L, LIME);
  L.prism(L.rect((U0 + U1) / 2, 0, U1 - U0, AI * 2 - 1.6), -1.5, 21, { roof: false });
  L.prism(L.rect(-39, 0, 68, CL * 2 - 1.4), 20, 41.4, { roof: false });
  L.mat('concrete', [150, 142, 128]);
  L.quad([-4.9, -CL, 20], [-4.9, CL, 20], [-4.9, CL, 41.5], [-4.9, -CL, 41.5]).tri([-4.9, -CL, 41.5], [-4.9, CL, 41.5], [-4.9, 0, 53.6]);
  L.mat('metal', LEAD);
  L.gable(-46, 0, 81.6, 2 * CL + 0.9, 41.6, 54, 0, 0);
  for (const s of [1, -1]) {
    const g = [[U0, s * (AI - 0.3), 21.6], [U1, s * (AI - 0.3), 21.6], [U1, s * (CL - 0.2), 25.4], [U0, s * (CL - 0.2), 25.4]];
    s < 0 ? L.quad(...g) : L.quad(g[1], g[0], g[3], g[2]);
  }
  L.beam([-86.8, 0, 54.1], [-5, 0, 54.1], 0.25);
  for (const s of [1, -1]) {
    const bays = Array.from({ length: N }, (_, i) => (i + 0.5) * B);
    skin(L, flank(s, U0, U1, AI), -1.5, 21, 0.8, bays.map((c) => ({ c, w: 4.7, y0: 5, y1: 19, lights: 3 })), LIME);
    skin(L, flank(s, U0, -5, CL), 24, 41.4, 0.7, bays.map((c) => ({ c: s > 0 ? c + 7 : c, w: 4.4, y0: 26.6, y1: 39.6, lights: 3 })), LIME);
    stone(L, LIGHT);
    L.box((U0 + U1) / 2, s * (AI + 0.1), U1 - U0, 0.7, 20.9, 22.4).box(-38.5, s * (CL + 0.15), 67, 0.7, 40.9, 42.4);
    L.box((U0 + U1) / 2, s * (AI + 0.12), U1 - U0, 0.5, 3.6, 4.1);
    for (let i = 0; i <= N; i++) {
      const u = U0 + i * B + (i === 0 ? 0.9 : i === N ? -0.9 : 0),
        q = [u - 0.45, s * (AI + 0.6)];
      stone(L, LIME);
      buttress(L, [u, s * (AI - 0.6)], (s * Math.PI) / 2, 1.7, -2, [[11, 3.3], [20, 2.7], [29.4, 2.1]]);
      pinnacle(L, u, s * (AI + 0.3), 1.5, 29.6, 35);
      // two tiers of flying arches from the pier to the high wall
      for (const [y0, y1, dep] of [[22.4, 31, 2], [28, 38.4, 1.5]]) {
        const l = AI - CL + 0.6,
          o = [[0, y0 + dep + 0.4], [0, y0]];
        for (let k = 1; k <= 7; k++) o.push([(l * k) / 7, y0 + (y1 - y0 - dep * 0.55) * Math.sin(((k / 7) * Math.PI) / 2)]);
        o.push([l, y1 + dep * 0.5]);
        s > 0 ? L.slab([u + 0.4, q[1]], [u + 0.4, s * CL], 0.8, o) : L.slab([u - 0.4, q[1]], [u - 0.4, s * CL], 0.8, o);
      }
    }
  }
}

const CX = 14.5; // centre of the crossing
function crossing(L) {
  const H = 18.4;
  stone(L, ROUGH);
  L.prism(L.rect(CX, 0, 2 * H, 2 * H - 3), -2, 37, { roof: false });
  L.prism(L.rect(-8, 0, 9, 36), -1.5, 21, { roof: [120, 116, 108] });
  L.mat('concrete', [126, 120, 110]).flat(L.rect(CX, 0, 2 * H, 2 * H), 37.02, 'same');
  for (const s of [1, -1]) {
    const e = flank(s, CX - H, CX + H, H);
    // a great granite arch, walled up behind
    stone(L, GRANITE);
    L.slab(...e, 1.5, [[0, -2], [2 * H, -2], [2 * H, 37], [0, 37]], [L.opening(H, 25, 1, 32.5, 'round', 20)], { back: false });
    stone(L, [164, 152, 134]);
    const f = [along(e, 0, -0.4), along(e, 2 * H, -0.4)];
    L.slab(...f, 0.5, L.opening(H, 28.4, 6, 34.2, 'round', 20), [L.opening(H, 25, 6.05, 32.5, 'round', 20)], { back: false });
    const back = [along(e, 0, 1.15), along(e, 2 * H, 1.15)];
    skin(L, back, 1, 34, 0.34, [-2, -1, 0, 1, 2].map((i) => ({ c: H + i * 4.1, w: 2.1, y0: 15.5, y1: 28.6 - Math.abs(i) * 1.7, kind: 'round', n: 8 })), [134, 122, 106]);
  }
  // corner piers left at whatever height the money ran out
  stone(L, GRANITE);
  for (const [a, b, h] of [[1, 1, 41.5], [1, -1, 39.8], [-1, 1, 40.6], [-1, -1, 38.8]]) {
    L.box(CX + a * 16.2, b * 17.6, 6.4, 7.4, -3, h - 3).box(CX + a * 16.6, b * 17.8, 4.6, 5.4, h - 3, h);
    L.box(CX + a * 17.4, b * 18.6, 1.9, 2.2, h, h + 1.4);
  }
  // low tiled dome in shallow steps
  L.mat('concrete', [148, 134, 116]).cyl(CX, 0, 16.4, 37, 39.2, 32);
  L.mat('concrete', TILE);
  const rows = [[39.2, 15.8]];
  for (let i = 1; i <= 9; i++) {
    const t = i / 9,
      r = 15.8 * Math.cos(t * 1.5708),
      y = 39.2 + 10 * Math.sin(t * 1.5708);
    if (i < 5) rows.push([y - 0.25, r + 0.45], [y, r]);
    else rows.push([y, r]);
  }
  L.lathe(CX, 0, rows, 32);
  L.mat('metal', LEAD).cyl(CX, 0, 0.9, 49, 50, 10, 0.4);
  // north transept: only its lower walls were ever built
  stone(L, ROUGH);
  L.prism([[-9.4, 18], [33.3, 18], [33.3, 41.6], [-9.4, 41.6]], -1.5, 12.6, { roof: [112, 110, 106] });
  skin(L, flank(1, -9.4, 33.3, 42.6), -1.5, 13.4, 1, [[7, 6, 9.6], [21.35, 8, 11.6], [35.7, 6, 9.6]].map(([c, w, y1]) => ({ c, w, y0: 1, y1, pal: [[62, 52, 42]] })), GRANITE);
  for (const [u, h] of [[-8, 15.4], [4.6, 13], [19.4, 16.2], [31.9, 11.6]]) L.box(u, 44.6, 2.6, 4.6, -1.6, h).box(u, 43.4, 2, 2, h, h + 1.2);
  for (const u of [-9.4, 33.3]) for (const v of [25, 34]) L.box(u, v, 2.6, 2, -2, 11.5);
}

const AP = 62; // centre of the apse
function choir(L) {
  const Y0 = -7,
    R = 9.6,
    A = 18.6,
    polar = (r, t, c = [AP, 0]) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)],
    // a ring of straight walls round c, each with a round-headed window
    ringWall = (c, r, t0, t1, n, y0, y1, win, rgb = GRANITE) => {
      const body = [];
      for (let i = 0; i <= n; i++) body.push(polar(r - 0.6, t0 + ((t1 - t0) * i) / n, c));
      stone(L, rgb);
      for (let i = 0; i < n; i++) L.quad([...body[i], y0], [...body[i + 1], y0], [...body[i + 1], y1], [...body[i], y1]);
      for (let i = 0; i < n; i++) {
        const e = [polar(r, t0 + ((t1 - t0) * i) / n, c), polar(r, t0 + ((t1 - t0) * (i + 1)) / n, c)],
          l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]);
        skin(L, e, y0, y1, 0.5, win && (!win.only || win.only(i)) ? [{ kind: 'round', n: 6, pal: WARMS, ...win, c: l / 2, w: Math.min(win.w, l * 0.62) }] : [], rgb);
      }
    };
  stone(L, GRANITE);
  L.prism(L.rect(47.5, 0, 30, 2 * R - 1.2), -2, 35, { roof: false });
  L.prism(L.rect(47.5, 0, 30, 2 * A - 1.2), Y0, 17, { roof: false });
  L.prism(L.ring(AP, 0, A - 1, 24), 16, 16.9, { roof: 'same' });
  // choir windows by the pair, aisle windows below
  for (const s of [1, -1]) {
    skin(L, flank(s, 33, AP, R), 20, 35, 0.6, [0, 1, 2, 3].flatMap((i) => [-1.15, 1.15].map((d) => ({ c: 3.6 + i * 7.25 + d, w: 1.7, y0: 23.5, y1: 32.5, kind: 'round', n: 6, pal: WARMS }))), GRANITE);
    skin(L, flank(s, 33, AP, A), Y0, 17, 0.6, [4].map((c) => ({ c: s > 0 ? 29 - c : c, w: 2.4, y0: 5, y1: 13, kind: 'round', n: 8, pal: WARMS })), GRANITE);
    for (let i = 0; i < 5; i++) L.box(33.2 + i * 7.2, s * (R + 0.3), 1.1, 1.2, 18, 35.4);
    // the two chapels beside the choir
    const [v1, u0, u1] = s > 0 ? [31.4, 43, 62] : [33.6, 43, 64.2],
      um = (u0 + u1) / 2;
    stone(L, GRANITE);
    L.prism(L.rect(um, s * (v1 / 2 + 8.9), u1 - u0 - 1, v1 - 18.8), Y0, 13.5, { roof: false });
    const e = flank(s, u0, u1, v1),
      l = u1 - u0;
    skin(L, e, Y0, 13.5, 0.5, [-1, 0, 1].map((i) => ({ c: l / 2 + i * 5.4, w: 2.4, y0: 3, y1: 11 + (i ? 0 : 1), pal: WARMS, lights: 2 })), [160, 148, 130]);
    for (const [a, b] of s > 0 ? [[[u1, 18], [u1, v1]], [[u0, v1], [u0, 18]]] : [[[u1, -v1], [u1, -18]], [[u0, -18], [u0, -v1]]])
      skin(L, [a, b], Y0, 13.5, 0.5, [{ c: (v1 - 18) / 2, w: 2.4, y0: 3, y1: 11, pal: WARMS, lights: 2 }], [160, 148, 130]);
    for (const u of [u0 + 0.6, um - 2.7, um + 2.7, u1 - 0.6]) buttress(L, [u, s * (v1 - 0.2)], (s * Math.PI) / 2, 1.3, Y0, [[7, 1.8], [12.6, 1.1]]);
    L.mat('metal', LEAD).gable(um, s * (v1 / 2 + 8.6), l + 0.6, v1 - 16.6, 13.5, 18.6, 0, 0.35);
    // lean-to over the aisle
    const g = [[33, s * (A + 0.3), 17], [AP, s * (A + 0.3), 17], [AP, s * R, 21.5], [33, s * R, 21.5]];
    s < 0 ? L.quad(...g) : L.quad(g[1], g[0], g[3], g[2]);
    // stair turrets at the shoulders of the choir
    stone(L, GRANITE);
    L.cyl(35, s * 12.2, 2, 14, 41, 10);
    L.mat('metal', LEAD).lathe(35, s * 12.2, [[41, 2.4], [46.5, 0]], 10);
  }
  // apse and ambulatory
  const P = Math.PI / 2;
  ringWall([AP, 0], R, -P, P, 9, 18, 35, { w: 1.9, y0: 23, y1: 32.6 });
  ringWall([AP, 0], A, -P, P, 14, Y0, 17, null);
  stone(L, GRANITE);
  for (let i = 0; i <= 9; i++) {
    const t = -P + (i * Math.PI) / 9;
    L.box(...polar(R + 0.3, t), 1.2, 0.9, 18, 35.4, t);
  }
  L.lathe(AP, 0, [[34.6, R + 0.1], [35, R + 0.8], [36, R + 0.8], [36.2, R]], 18, { arc: [-P, P], smooth: false });
  for (const s of [1, -1]) L.box(47.5, s * (R + 0.3), 29, 1, 34.8, 36);
  L.mat('metal', LEAD);
  L.lathe(AP, 0, [[17, A + 0.4], [21.5, R - 0.2]], 28, { arc: [-P, P] });
  L.mat('metal', [104, 126, 112]);
  L.lathe(AP, 0, [[36, R + 0.4], [47, 0.05]], 18, { arc: [-P, P] });
  for (const s of [1, -1]) {
    const g = [[33, s * (R + 0.4), 36], [AP, s * (R + 0.4), 36], [AP, 0, 47], [33, 0, 47]];
    s < 0 ? L.quad(...g) : L.quad(g[1], g[0], g[3], g[2]);
  }
  stone(L, GRANITE).tri([33, R, 35], [33, -R, 35], [33, 0, 47]);
  // ring of chapels: four round ones and St. Saviour's on the axis
  for (const deg of [-73, -38, 38, 73]) {
    const t = (deg * Math.PI) / 180,
      c = polar(20, t);
    ringWall(c, 5.4, t - 1.75, t + 1.75, 7, Y0, 12.5, { w: 1.8, y0: 3.5, y1: 10.2, only: (i) => i > 0 && i < 6 });
    stone(L, [160, 148, 130]);
    L.lathe(...c, [[12.2, 5.4], [12.6, 5.9], [13.3, 5.9]], 14, { smooth: false });
    L.mat('metal', LEAD).lathe(...c, [[13.3, 6], [18, 0]], 14);
    stone(L, GRANITE);
    for (let i = 1; i < 7; i++) {
      const a = t - 1.75 + i * 0.5;
      L.box(...polar(5.6, a, c), 1.1, 0.7, Y0, 11.4, a);
    }
  }
  stone(L, GRANITE).prism(L.rect(82.4, 0, 12.8, 10), Y0, 14, { roof: false });
  skin(L, [[89.4, -5.6], [89.4, 5.6]], Y0, 14, 0.5, [{ c: 5.6, w: 5, y0: 2.6, y1: 12.4, lights: 3, pal: BLUES }], [160, 148, 130]);
  for (const s of [1, -1]) {
    skin(L, flank(s, 76, 89.4, 5.6), Y0, 14, 0.5, [{ c: s > 0 ? 3.4 : 10, w: 2.2, y0: 3.4, y1: 11, lights: 2 }], [160, 148, 130]);
    buttress(L, [88.6, s * 5.5], (s * Math.PI) / 2, 1.5, Y0, [[6, 1.7], [13, 1]]);
    buttress(L, [89.3, s * 4.7], 0, 1.5, Y0, [[6, 1.7], [13, 1]]);
  }
  L.slab([89.4, -5.6], [89.4, 5.6], 0.6, [[0, 14], [11.2, 14], [5.6, 19.4]]);
  L.mat('metal', LEAD).gable(79, 0, 20, 11.4, 14, 19, 0, 0);
  // Gabriel with his trumpet on the ridge, looking east
  L.mat('metal', [96, 120, 100]);
  L.cyl(AP, 0, 0.8, 46, 47.6, 8, 0.6);
  figure(L, AP, 0, 47.5, 3.2);
  L.rod([AP + 0.3, 0, 50.2], [AP + 2.3, 0, 51], 0.05, 5, 0.22);
  L.rod([AP, 0.3, 49.7], [AP + 0.9, 0.1, 50.3], 0.12, 5).rod([AP, -0.3, 49.7], [AP + 0.9, -0.1, 50.3], 0.12, 5);
  for (const s of [1, -1]) L.quad([AP - 0.2, s * 0.2, 48.6], [AP - 0.9, s * 1, 48.2], [AP - 0.9, s * 1.1, 50.9], [AP - 0.2, s * 0.2, 49.9]).quad([AP - 0.9, s * 1, 48.2], [AP - 0.2, s * 0.2, 48.6], [AP - 0.2, s * 0.2, 49.9], [AP - 0.9, s * 1.1, 50.9]);
}

// ---------- Low Library. a runs east and b north from the centre of the dome; its axis is turned a hair from the cathedral's
const LR = -0.0105,
  M = (a, b) => [-249.1 + a * Math.cos(LR) - b * Math.sin(LR), 433 + a * Math.sin(LR) + b * Math.cos(LR)],
  bx = (L, a, b, la, lb, y0, y1, r = 0) => L.box(...M(a, b), la, lb, y0, y1, LR + r),
  FLOOR = 12, // the portico floor; the plaza lies at about 6
  CROSS = [[-17.3, -25], [17.3, -25], [17.3, -21.8], [21.3, -17.5], [30, -17.5], [30, 17.3], [21, 17.3], [17, 21.2], [17, 30], [-17.3, 30], [-17.3, 21.2], [-21, 17.3], [-29.7, 17.3], [-29.7, -17.5], [-21.3, -17.5], [-17.3, -21.8]],
  grow = (P, d) => P.map(([a, b]) => M(a + Math.sign(a) * d, b + Math.sign(b) * d));
function library(L) {
  const FL = 0.35,
    C = FLOOR + 10.4, // top of the columns
    lit = [104, 78, 44];
  // granite basement, body, entablature, attic
  L.mat('stone', LOWGRAN, { flood: 0.2 }).prism(grow(CROSS, 0.5), 5.4, FLOOR, { roof: 'same' });
  stone(L, LOWSTONE, FL).prism(grow(CROSS, -0.5), FLOOR, C, { roof: false });
  const S = grow(CROSS, 0);
  CROSS.forEach((p, i) => {
    const q = CROSS[(i + 1) % CROSS.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      e = [S[i], S[(i + 1) % S.length]],
      n = l > 30 ? (i === 0 ? 9 : 7) : l > 11.5 ? 2 : l > 7 ? 1 : 0,
      wins = [];
    for (let k = 0; k < n; k++) {
      const c = ((k + 0.5) * (l - 1.8)) / n + 0.9;
      if (i === 0 && k > 2 && k < 6) wins.push({ c, w: 2.1, y0: FLOOR + 0.05, y1: FLOOR + (k === 4 ? 6 : 5.2), kind: 'flat', pal: [[132, 96, 50]] });
      else wins.push({ c, w: 1.9, y0: FLOOR + 1.6, y1: FLOOR + 6.2, kind: 'flat', pal: [lit, [88, 66, 38], [70, 56, 40]] });
      wins.push({ c, w: 1.7, y0: FLOOR + 7.4, y1: FLOOR + 9, kind: 'flat', pal: [[82, 62, 38], [60, 50, 40]] });
    }
    skin(L, e, FLOOR, C, 0.5, wins, LOWSTONE, FL);
    // flat pilasters between the windows, sills on them
    if (n && i !== 0)
      for (let k = 0; k <= n; k++) {
        const c = 0.7 + ((l - 1.4) * k) / n,
          o = along(e, c, -0.12),
          r = Math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]);
        L.box(...o, 1.25, 0.5, FLOOR + 0.6, C - 0.8, r).box(...o, 1.6, 0.8, C - 0.8, C, r).box(...o, 1.6, 0.8, FLOOR, FLOOR + 0.6, r);
      }
  });
  const full = CROSS.map(([a, b]) => [a, b === -25 ? -31 : b]);
  const ent = (d, y0, y1, c = LOWSTONE) => stone(L, c, FL).prism(grow(full, d), y0, y1, { roof: 'same', bottom: true });
  ent(0, C, C + 1.9);
  ent(0.55, C + 1.9, C + 2.3, [220, 213, 198]);
  ent(0.95, C + 2.3, C + 2.75, [220, 213, 198]);
  ent(-0.4, C + 2.75, FLOOR + 15);
  ent(-0.2, FLOOR + 15, FLOOR + 15.3, [220, 213, 198]);
  // ten Ionic columns
  for (let i = 0; i < 10; i++) {
    const a = -15.9 + i * 3.533,
      c = M(a, -29.9);
    stone(L, [220, 213, 198], FL).column(...c, 0.62, FLOOR, C, 16);
    for (const s of [1, -1]) L.rod([...M(a + s * 0.72, -30.72), C - 0.62], [...M(a + s * 0.72, -29.08), C - 0.62], 0.34, 10);
    for (const s of [1, -1]) for (const e of [-30.73, -29.07]) L.slab(...(e < -30 ? [M(a + s * 0.72 - 0.34, e), M(a + s * 0.72 + 0.34, e)] : [M(a + s * 0.72 + 0.34, e), M(a + s * 0.72 - 0.34, e)]), 0, circle(0.34, C - 0.62, 0.34, 8), [], { back: false });
  }
  L.mat('stone', [112, 104, 90], { flood: 0.3 });
  const words = 'THE LIBRARY OF COLUMBIA UNIVERSITY',
    w = L.textWidth(words, 0.85);
  L.text(words, [...M(-w / 2, -31.02), C + 0.55], LR, 0.85, 0.045);
  // portico floor and its soffit lamps
  L.mat('stone', LOWGRAN, { flood: 0.2 });
  bx(L, 0, -28.4, 36.6, 7.2, 5.4, FLOOR);
  for (const a of [-10.6, 0, 10.6]) L.mat('glow', [255, 205, 130]).ball(...M(a, -27.4), C - 2.2, 0.3, 8).mat('metal', [70, 62, 48]).rod([...M(a, -27.4), C - 1.9], [...M(a, -27.4), C], 0.04, 4);
  L.light(...M(0, -30), 18, [1, 0.8, 0.52]);
  // square drum with cut corners; a great half-round window looks out over each arm
  const oct = [[-11, -17], [11, -17], [17, -11], [17, 11], [11, 17], [-11, 17], [-17, 11], [-17, -11]],
    D0 = FLOOR + 14.6,
    D1 = FLOOR + 20;
  stone(L, LOWSTONE, 0.3).prism(grow(oct, -0.7), D0, D1, { roof: false });
  oct.forEach((p, i) => {
    const e = [M(...p), M(...oct[(i + 1) % 8])];
    skin(L, e, D0, D1, 0.7, i % 2 ? [] : [{ c: 11, w: 8.4, y0: D0 + 0.55, y1: D0 + 4.75, kind: 'round', n: 14, pal: [[118, 88, 48], [104, 78, 44]] }], LOWSTONE, 0.3);
    if (i % 2) return;
    for (const s of [-1.45, 1.45]) L.box(...along(e, 11 + s, 0.35), 0.3, 0.3, D0 + 0.5, D0 + 4.3, Math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]));
  });
  stone(L, [220, 213, 198], 0.3).prism(grow(oct, 0.5), D1, D1 + 0.6, { roof: 'same', bottom: true });
  // broad granite dome rising from three steps
  const c = M(0, 0),
    Y = D1 + 0.6;
  L.mat('stone', LOWGRAN, { flood: 0.35 });
  L.lathe(...c, [[Y, 16.2], [Y + 0.8, 16.2], [Y + 0.8, 15.4], [Y + 1.5, 15.4], [Y + 1.5, 14.6], [Y + 2.2, 14.6], [Y + 2.2, 13.9]], 40, { smooth: false });
  L.lathe(...c, Array.from({ length: 9 }, (_, i) => [Y + 2.2 + 4.6 * Math.sin((i / 8) * 1.5708), 13.9 * Math.cos((i / 8) * 1.5708)]), 40);
}

function steps(L) {
  const S0 = 6.2,
    S1 = 8.2,
    S2 = 10,
    G = [176, 171, 162],
    st = (b0, b1, w, y0, y1) => L.stairs(M(0, b0), M(0, b1), w, y0, y1);
  L.mat('stone', G, { flood: 0.1 });
  bx(L, 0, -48, 46, 24, 5.2, S0);
  st(-60, -54, 44, S0, S1);
  bx(L, 0, -48.2, 44, 11.6, S0, S1);
  st(-48, -42, 44, S1, S2);
  bx(L, 0, -36.5, 44, 11, S1, S2);
  st(-37.4, -31.6, 36.6, S2, FLOOR);
  // terrace to left and right of the portico, held by granite walls with grass on top
  for (const s of [1, -1]) {
    L.mat('stone', LOWGRAN);
    bx(L, s * 29.4, -31.3, 14.8, 25.4, 5, S2);
    bx(L, s * 29.4, -43.7, 14.8, 0.6, S2, S2 + 0.75);
    bx(L, s * 36.5, -31.3, 0.6, 25.4, S2, S2 + 0.75);
    L.mat('concrete', [62, 84, 44]).flat(L.rect(...M(s * 29.6, -34.6), 12.4, 16.4, LR), S2 + 0.06, 'same');
    // cheek walls that step down beside the stairs, with urns and lamps
    L.mat('stone', LOWGRAN);
    bx(L, s * 22.7, -45, 1.4, 6.6, 5.2, S2 + 0.7);
    bx(L, s * 22.7, -51, 1.4, 6, 5.2, S1 + 0.8);
    bx(L, s * 22.7, -57.4, 1.4, 7, 5.2, S0 + 1.1);
    bx(L, s * 18.9, -34.4, 1.3, 6.4, S2, FLOOR + 0.3);
    for (const [a, b, y] of [[22.7, -60, S0 + 1.1], [18.9, -37, FLOOR + 0.3]]) {
      const p = M(s * a, b);
      L.mat('stone', LOWGRAN).box(...p, 2, 2, 5.2, y + 0.15, LR);
      L.mat('metal', [66, 72, 62]).lathe(...p, [[y + 0.15, 0.42], [y + 0.5, 0.18], [y + 2.4, 0.1], [y + 2.6, 0.3]], 8);
      L.mat('glow', [255, 214, 150]).ball(...p, y + 2.95, 0.36, 8);
      L.light(...p, 9, [1, 0.8, 0.52]).bead(...p, y + 2.95);
    }
    L.light(...M(s * 9, -44), 10, [0.7, 0.58, 0.4]);
  }
  alma(L, ...M(0, -52), S1);
}
// Alma Mater: a bronze woman on a throne, arms open, a sceptre in her right hand and a book in her lap. She faces south
function alma(L, u, v, y) {
  const p = (a, b, h) => [u + a, v + b, y + h]; // a: east, b: north, h: up from the landing
  L.mat('stone', [178, 172, 162], { flood: 0.3 });
  L.box(u, v, 4.4, 5, y, y + 0.35).box(u, v, 3.5, 4.2, y + 0.35, y + 2.1).box(u, v, 3.9, 4.6, y + 2.1, y + 2.4);
  L.mat('metal', BRONZE, { flood: 0.45 });
  const q = 2.4;
  L.box(u, v - 0.2, 2.5, 3.2, y + q, y + q + 0.2);
  // throne with a tall rounded back and lamps on its arms
  L.box(u, v + 0.35, 2.1, 1.5, y + q, y + q + 1.15);
  L.slab([u - 0.95, v + 0.85], [u + 0.95, v + 0.85], 0.3, L.opening(0.95, 1.9, y + q, y + q + 3.05, 'round', 10));
  for (const s of [1, -1]) {
    L.box(u + s * 0.98, v + 0.1, 0.26, 1.7, y + q, y + q + 1.65);
    L.lathe(u + s * 0.98, v - 0.75, [[y + q, 0.2], [y + q + 1.65, 0.16], [y + q + 1.8, 0.1], [y + q + 2.1, 0.22], [y + q + 2.35, 0.05]], 8);
  }
  // robe: lap, knees and the fall of the skirt to the feet
  const lap = (b, w, h) => [p(-w, b, h), p(w, b, h)],
    prof = [[0.75, 0.62, q + 1.2], [0.72, 0.62, q + 1.75], [-0.55, 0.66, q + 1.85], [-0.85, 0.62, q + 1.65], [-1.0, 0.68, q + 0.9], [-1.25, 0.8, q + 0.2]].map((r) => lap(...r));
  for (let i = 0; i + 1 < prof.length; i++) {
    const [a, b] = prof[i],
      [c, d] = prof[i + 1];
    L.quad(c, d, b, a);
    L.tri(c, a, [u - 0.6, v + 0.1, y + q + 0.2]).tri(b, d, [u + 0.6, v + 0.1, y + q + 0.2]);
  }
  for (const s of [1, -1]) {
    L.rod(p(s * 0.36, 0.3, q + 1.55), p(s * 0.4, -0.75, q + 1.6), 0.34, 8, 0.3);
    L.ball(...[u + s * 0.4, v - 0.78], y + q + 1.58, 0.31, 8);
    L.rod(p(s * 0.4, -0.85, q + 1.55), p(s * 0.42, -1.1, q + 0.2), 0.29, 8, 0.36);
    for (let i = -1; i < 2; i++) L.rod(p(s * 0.4 + i * 0.2, -1.12, q + 1.35), p(s * 0.44 + i * 0.26, -1.42, q + 0.2), 0.07, 5);
    L.box(u + s * 0.36, v - 1.5, 0.26, 0.5, y + q + 0.2, y + q + 0.4);
  }
  // body, neck, head with its wreath
  L.lathe(u, v + 0.3, [[y + q + 1.6, 0.5], [y + q + 2, 0.4], [y + q + 2.45, 0.47], [y + q + 2.72, 0.42], [y + q + 2.88, 0.15], [y + q + 3.02, 0.13]], 12);
  L.ball(u, v + 0.24, y + q + 3.24, 0.26, 10);
  L.ball(u, v + 0.42, y + q + 3.26, 0.2, 8);
  L.lathe(u, v + 0.27, [[y + q + 3.3, 0.27], [y + q + 3.36, 0.33], [y + q + 3.44, 0.24]], 10);
  // open arms, sleeves hanging from them
  for (const s of [1, -1]) {
    const sh = p(s * 0.42, 0.28, q + 2.62),
      el = p(s * 1.02, 0.02, q + 2.22),
      ha = p(s * 1.5, -0.42, q + 2.72);
    L.rod(sh, el, 0.2, 7, 0.17).rod(el, ha, 0.16, 7, 0.08);
    L.ball(ha[0], ha[1], ha[2], 0.11, 6);
    const lo = p(s * 0.98, 0.1, q + 1.5);
    L.tri(sh, el, lo).tri(el, sh, lo).tri(el, p(s * 1.28, -0.2, q + 2.48), lo).tri(p(s * 1.28, -0.2, q + 2.48), el, lo);
  }
  // she faces south, so her right hand is to the west
  L.rod(p(-1.5, -0.42, q + 1.75), p(-1.5, -0.42, q + 3.75), 0.045, 6).ball(u - 1.5, v - 0.42, y + q + 3.85, 0.15, 6);
  L.box(u, v - 0.42, 0.95, 0.62, y + q + 1.9, y + q + 2.02);
  L.light(u, v - 3, 7, [1, 0.82, 0.55]);
}

function plaza(L) {
  // brick paving between stone bands, laid on the real slope from College Walk to the foot of the steps
  const A = 31,
    B0 = -97,
    B1 = -60,
    NA = 8,
    NB = 5,
    at = (a, b, up) => { const m = M(a, b); return [...m, L.ground(...m) + up]; },
    pave = (a0, a1, b0, b1, up) => L.quad(at(a0, b0, up), at(a1, b0, up), at(a1, b1, up), at(a0, b1, up)),
    sa = (2 * A) / NA,
    sb = (B1 - B0) / NB;
  for (let i = 0; i < NA; i++)
    for (let j = 0; j < NB; j++) {
      L.mat('stone', (i + j) % 2 ? [132, 74, 60] : [142, 82, 66]);
      pave(-A + i * sa, -A + (i + 1) * sa, B0 + j * sb, B0 + (j + 1) * sb, 0.1);
    }
  L.mat('stone', [176, 170, 160]);
  for (let i = 0; i <= NA; i++) for (let j = 0; j < NB; j++) pave(-A + i * sa - 0.45, -A + i * sa + 0.45, B0 + j * sb, B0 + (j + 1) * sb, 0.14);
  for (let j = 0; j <= NB; j++) for (let i = 0; i < NA; i++) pave(-A + i * sa, -A + (i + 1) * sa, B0 + j * sb - 0.45, B0 + j * sb + 0.45, 0.17);
  // two granite fountains
  for (const s of [1, -1]) {
    const c = M(s * 19.4, -80),
      y = L.ground(...c) + 0.1;
    L.mat('stone', [182, 177, 168], { flood: 0.15 });
    L.lathe(...c, [[y - 0.4, 5.6], [y + 0.18, 5.6], [y + 0.18, 5]], 28, { smooth: false });
    L.lathe(...c, [[y + 0.18, 4.9], [y + 0.5, 4.7], [y + 0.8, 5], [y + 0.8, 4.4], [y + 0.3, 4.4]], 28, { smooth: false });
    L.lathe(...c, [[y + 0.2, 1], [y + 0.5, 0.6], [y + 1.3, 0.45], [y + 1.6, 1], [y + 1.95, 2.1], [y + 2.1, 2.15], [y + 2.1, 1.9], [y + 1.95, 1.8]], 20, { smooth: false });
    L.mat('metal', [96, 122, 128], { flood: 0.3, tint: 'cool' });
    L.flat(L.ring(...c, 4.42, 28), y + 0.62, 'same').flat(L.ring(...c, 1.92, 20), y + 2.02, 'same');
    // water: a central plume and thin jets falling back into the pool
    L.mat('concrete', [214, 226, 232], { flood: 0.6, tint: 'cool' });
    L.lathe(...c, [[y + 2, 0.24], [y + 2.9, 0.16], [y + 3.8, 0.1], [y + 4.2, 0]], 7);
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * 6.28319,
        q = (r, h) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), y + h];
      L.rod(q(2.1, 2.04), q(2.6, 1.7), 0.035, 3).rod(q(2.6, 1.7), q(2.95, 0.62), 0.035, 3);
    }
    L.light(...c, 11, [0.7, 0.85, 1]);
  }
}

// the shape of both from kilometres away
function skyline(L) {
  stone(L, LIME, 0.3);
  L.prism(L.rect(-79.7, 21.8, 16.4, 13.8), -2, 46.5).prism(L.rect(-79.7, -21.8, 16.4, 13.8), -2, 60);
  L.box(-79.7, 0, 16, 30, -2, 45).slab(...west(-88, 0, 9.6), 1.4, [[0, 45], [19.2, 45], [9.6, 55.6]]);
  L.mat('glow', [64, 70, 130]).slab(...west(-88.2, 0, 6.1), 0, circle(6.1, 35.2, 6.1, 16), [], { back: false });
  stone(L, LIME);
  L.box(-42, 0, 60, 42, -2, 22).box(-39, 0, 68, 19, 20, 41.5);
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) L.box(-72 + i * 7.5, s * 21.2, 1.7, 3, -2, 32);
  L.mat('metal', LEAD).gable(-46, 0, 81.6, 19.9, 41.6, 54, 0, 0);
  stone(L, GRANITE);
  L.box(CX, 0, 37, 40, -3, 37).box(12, 31, 42.7, 24, -2, 13).box(47.5, 0, 30, 19, -2, 36).box(47.5, 0, 30, 37, -7, 17);
  L.box(53, -26, 21, 15, -7, 15).box(52, 25, 19, 13, -7, 15).box(82, 0, 14.8, 11, -7, 16);
  L.cyl(AP, 0, 9.6, 16, 36, 14).cyl(AP, 0, 18.6, -7, 17, 14);
  for (const d of [-1.27, -0.66, 0.66, 1.27]) L.cyl(AP + 20 * Math.cos(d), 20 * Math.sin(d), 5.4, -7, 14, 8);
  L.mat('metal', LEAD).lathe(AP, 0, [[17, 19], [21.5, 9.4]], 14);
  L.mat('metal', [104, 126, 112]).lathe(AP, 0, [[36, 10], [47, 0]], 14).gable(47.5, 0, 29.4, 20, 36, 47, 0, 0);
  L.mat('concrete', TILE).dome(CX, 0, 16, 37, 12, 18, 4);
  stone(L, LOWSTONE, 0.3).prism(grow(CROSS.map(([a, b]) => [a, b === -25 ? -31 : b]), 0), 5.4, FLOOR + 15, { roof: 'same' });
  L.prism(L.ring(...M(0, 0), 17.8, 8, 0.3927), FLOOR + 14, FLOOR + 20.6, { roof: 'same' });
  L.mat('stone', LOWGRAN, { flood: 0.35 }).lathe(...M(0, 0), [[FLOOR + 20.6, 16.2], [FLOOR + 22.6, 14.6], [FLOOR + 25.6, 9.5], [FLOOR + 27.4, 0]], 18);
  L.mat('stone', LOWGRAN);
  bx(L, 0, -38, 73, 24, 5, 9.8);
}
