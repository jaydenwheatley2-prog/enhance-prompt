// 30 Rockefeller Plaza with the skating rink, Prometheus, the flags, the December tree and the Channel Gardens.
// u runs east along the axis from 30 Rock to Fifth Avenue, v north. The slab follows the setbacks of the surveyed footprint.
const AT = [1812, 5407],
  YAW = -0.506,
  toMap = (u, v) => [AT[0] + u * Math.cos(YAW) - v * Math.sin(YAW), AT[1] + u * Math.sin(YAW) + v * Math.cos(YAW)];
const LIME = [204, 194, 172],
  SPAN = [92, 90, 86], // cast aluminium spandrels between the piers
  GRANITE = [150, 146, 138],
  BRONZE = [92, 70, 42],
  GILT = [250, 186, 66],
  PINE = [30, 58, 36];
// column lines of the slab: 2.44 m apart, counted east from the west end of the shoulders
const U = (k) => -108.8 + 2.44 * k,
  VN = 9.65,
  VS = 15.6;
// [roof height, last column line of the thin slab, last column line of the shoulders]
const STEPS = [[45, 34, 32], [125, 34, 30], [133, 34, 28], [175, 33, 28], [190, 33, 25], [220, 32, 25], [235, 32, 22], [245, 30, 22]],
  TOP = 257;
const FLOOR = 3.6;

landmark({
  name: '30 Rockefeller Plaza',
  at: AT,
  yaw: YAW,
  clear: [[toMap(-190, -12), toMap(-22, -12), toMap(-22, 12), toMap(-190, 12)]],
  ground: 20.4,
  top: 260,
  range: 1400,
  build(L) {
    slab(L);
    podium(L);
    portal(L);
    crown(L);
    rink(L);
    prometheus(L);
    flags(L);
    tree(L, 46, 1);
    gardens(L);
  },
  far(L) {
    const box = (a, b, c, d, y0, y1, f) => {
      L.facade('deco', LIME, { flood: f, seed: 9 });
      L.prism([[a, c], [b, c], [b, d], [a, d]], y0, y1, { base: 0 });
    };
    box(-168.5, -27.7, -28, 29.3, -2.5, 11, 0.2);
    box(-188.8, -163, -23, 23, -2.5, 70, 0.2);
    box(-163, -90.9, -23.4, 24.6, 11, 43, 0.2);
    box(-90.9, -65.5, -23.4, 24.6, 11, 40, 0.2);
    box(-65.5, -41.1, -24, 24.6, 11, 20, 0.2);
    let y0 = 11;
    for (const [y1, e, w] of STEPS) {
      const f = Math.max(0.27, 0.6 - y1 / 500);
      L.facade('deco', LIME, { flood: f, seed: 9 });
      L.prism(
        [[U(-7), -VN], [U(0), -VN], [U(0), -VS], [U(w), -VS], [U(w), -VN], [U(e), -VN], [U(e), VN], [U(w), VN], [U(w), VS], [U(0), VS], [U(0), VN], [U(-7), VN]],
        y0, y1, { base: 0, top: y1 });
      y0 = y1;
    }
    box(U(1), U(30), -VN, VN, 245, TOP, 0.45);
    L.mat('stone', LIME, { flood: 0.5 }).box(-71, 0, 54, 9, TOP, 260);
    L.mat('trim', [226, 226, 222], { flood: 0.4 }).ball(-94, 0, 262.6, 2.4, 8);
    tree(L, 9, 0);
  },
});

// ---------- walls of limestone piers with dark window strips between them ----------
// flood light fades upwards from the setback at yb where the lamps stand
const lampFade = (y, yb) => 0.16 + 0.42 * Math.exp(-Math.max(0, y - yb) / 48);
const cuts = (y0, y1, step = FLOOR * 5) => {
  const c = [y0];
  for (let y = (Math.floor(y0 / step) + 1) * step; y < y1 - 4; y += step) if (y > y0 + 4) c.push(y);
  c.push(y1);
  return c;
};
// a to b left to right seen from outside, k window strips
function strips(L, a, b, k, y0, y1, yb = y0, o = {}) {
  const c = o.dim ? [y0, y1] : cuts(y0, y1);
  for (let i = 0; i + 1 < c.length; i++) {
    L.facade('modern', SPAN, { flood: o.dim ?? lampFade((c[i] + c[i + 1]) / 2, yb), seed: 60 + (o.seed || 0) });
    L.B.base = 0;
    L.B.top = y1;
    L.quad([...a, c[i]], [...b, c[i]], [...b, c[i + 1]], [...a, c[i + 1]], 3.1 * k);
  }
}
// n: outward direction. sides: 3 both, 1 left only, 2 right only
function pier(L, p, n, w, d, y0, y1, yb, sides = 3, dim) {
  const t = [-n[1], n[0]],
    at = (s, q, y) => [p[0] + t[0] * s + n[0] * q, p[1] + t[1] * s + n[1] * q, y],
    h = w / 2,
    c = dim ? [y0, y1] : cuts(y0, y1);
  for (let i = 0; i + 1 < c.length; i++) {
    const e = c[i],
      f = c[i + 1];
    L.mat('stone', LIME, { flood: dim ?? lampFade((e + f) / 2, yb) });
    L.quad(at(-h, d, e), at(h, d, e), at(h, d, f), at(-h, d, f));
    if (sides & 1) L.quad(at(-h, -0.1, e), at(-h, d, e), at(-h, d, f), at(-h, -0.1, f));
    if (sides & 2) L.quad(at(h, d, e), at(h, -0.1, e), at(h, -0.1, f), at(h, d, f));
  }
  L.quad(at(-h, d, y1), at(h, d, y1), at(h, -0.5, y1), at(-h, -0.5, y1));
}
const D = 0.42; // how far piers stand out
// a whole face: windows, a pier on every column line, wide corner piers, parapet
function face(L, a, b, k, y0, y1, yb = y0, o = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    n = [t[1], -t[0]],
    on = (s) => [a[0] + t[0] * s, a[1] + t[1] * s];
  strips(L, a, b, k, y0, y1, yb, o);
  for (let i = 0; i <= k; i++) {
    const left = i === 0 && o.left !== false,
      right = i === k && o.right !== false;
    if ((i === 0 && !left) || (i === k && !right)) continue;
    const w = left || right ? 1.75 : (l / k) * 0.47,
      s = left ? w / 2 - D : right ? l - w / 2 + D : (l * i) / k;
    pier(L, on(s), n, w, D, y0, y1 + 1.5, yb, left ? 2 : right ? 1 : 3, o.dim);
  }
  parapet(L, a, b, y1, n, o.dim ?? 0.25);
}
function parapet(L, a, b, y, n, f) {
  const m = [(a[0] + b[0]) / 2 - n[0] * 0.12, (a[1] + b[1]) / 2 - n[1] * 0.12];
  L.mat('stone', LIME, { flood: f });
  L.box(m[0], m[1], Math.hypot(b[0] - a[0], b[1] - a[1]), 0.6, y - 0.9, y + 1.1, Math.atan2(b[1] - a[1], b[0] - a[0]));
}
const deck = (L, u0, u1, v0, v1, y) => L.mat('roof', [110, 108, 104]).flat([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y);

function slab(L) {
  const shoulder = (k) => Math.max(0, ...STEPS.filter((s) => s[2] >= k).map((s) => s[0])),
    thin = (k) => (k >= 2 && k <= 30 ? TOP : Math.max(0, ...STEPS.filter((s) => s[1] >= k).map((s) => s[0]))),
    pod = (k) => (U(k) < -92 ? 43 : U(k) < -65.5 ? 40 : U(k) < -41 ? 20 : 11);
  for (const s of [1, -1]) {
    const n = [0, s],
      run = (v, from, to, bottom, top, foot) => {
        // merge neighbouring strips of equal height into one wall
        for (let k = from; k < to; ) {
          let e = k + 1;
          while (e < to && bottom(e + 1) === bottom(k + 1) && top(e + 1) === top(k + 1)) e++;
          const a = [U(s > 0 ? e : k), v * s],
            b = [U(s > 0 ? k : e), v * s],
            y0 = bottom(k + 1),
            y1 = top(k + 1);
          strips(L, a, b, e - k, y0, y1, foot(k + 1), { seed: s });
          parapet(L, a, b, y1, n, 0.25);
          k = e;
        }
      };
    // the pier on column line k. Where the wall ends it turns into a wide corner pier above the next setback
    const edge = (k, v, lo, hi, next, west, foot) => {
      if (!west && next >= hi) return pier(L, [U(k), v * s], n, 1.15, D, lo, hi + 1.5, foot);
      const from = west ? lo : Math.max(lo, next),
        inner = west === s > 0 ? 1 : 2;
      if (from > lo + 1) pier(L, [U(k), v * s], n, 1.15, D, lo, from, foot);
      pier(L, [U(k) + (west ? 0.875 - D : D - 0.875), v * s], n, 1.75, D, from, hi + 1.5, foot, inner);
    };
    // shoulders
    run(VS, 0, 32, pod, shoulder, () => 40);
    for (let k = 0; k <= 32; k++)
      edge(k, VS, pod(k), shoulder(k), k < 32 ? shoulder(k + 1) : 0, k === 0, 40);
    // the thin slab: west tail, east nose and everything above the shoulders
    run(VN, -7, 0, () => 43, () => 245, () => 43);
    run(VN, 0, 34, (k) => shoulder(k) || 11, (k) => thin(k), (k) => shoulder(k) || 11);
    for (let k = -7; k <= 34; k++) {
      const lo = k <= 0 ? (k < 0 ? 43 : 245) : k > 32 ? 11 : shoulder(k + 1) || 11,
        hi = k <= 0 ? 245 : k === 1 ? TOP : thin(k);
      if (k === 0 || hi - lo < 1) continue;
      edge(k, VN, lo, hi, k > 1 ? thin(k + 1) : hi, k === -7 || k === 1, lo);
    }
    // east and west ends of the shoulders
    let y = 11;
    for (const [w, y1] of [[32, 45], [30, 125], [28, 175], [25, 220], [22, 245]]) {
      const a = [U(w), s > 0 ? VN : -VS],
        b = [U(w), s > 0 ? VS : -VN];
      face(L, a, b, 2, y, y1, y, s > 0 ? { left: false } : { right: false });
      y = y1;
    }
    face(L, [U(0), s > 0 ? VS : -VN], [U(0), s > 0 ? VN : -VS], 2, 43, 245, 43, s > 0 ? { right: false } : { left: false });
    // terraces on the shoulders
    for (const [a, b, h] of [[30, 32, 45], [28, 30, 125], [25, 28, 175], [22, 25, 220], [0, 22, 245]])
      deck(L, U(a), U(b), Math.min(VN * s, VS * s), Math.max(VN * s, VS * s), h);
  }
  // the narrow ends
  let y = 11;
  for (const [e, y1] of [[34, 133], [33, 190], [32, 235], [30, TOP]]) {
    face(L, [U(e), -VN], [U(e), VN], 8, y, y1);
    y = y1;
  }
  face(L, [U(-7), VN], [U(-7), -VN], 8, 43, 245);
  face(L, [U(1), VN], [U(1), -VN], 8, 245, TOP);
  for (const [a, b, h] of [[33, 34, 133], [32, 33, 190], [30, 32, 235], [-7, 1, 245], [1, 30, TOP]]) deck(L, U(a), U(b), -VN, VN, h);
}

// ---------- the low wings and the block on Sixth Avenue ----------
function podium(L) {
  const block = (u0, u1, v0, v1, y0, y1, w, o = {}) => {
    const k = (l) => Math.max(1, Math.round(l / w));
    if (o.s !== 0) face(L, [u0, v0], [u1, v0], k(u1 - u0), y0, y1, y0, { dim: 0.2, seed: 2 });
    if (o.n !== 0) face(L, [u1, v1], [u0, v1], k(u1 - u0), y0, y1, y0, { dim: 0.2, seed: 3 });
    if (o.e !== 0) face(L, [u1, v0], [u1, v1], k(v1 - v0), y0, y1, y0, { dim: 0.2, seed: 4 });
    if (o.w !== 0) face(L, [u0, v1], [u0, v0], k(v1 - v0), y0, y1, y0, { dim: 0.2, seed: 5 });
    deck(L, u0, u1, v0, v1, y1);
  };
  block(-188.8, -163, -23, 23, 3.6, 70, 2.6, { e: 0 });
  face(L, [-163, -23], [-163, 23], 18, 43, 70, 43, { dim: 0.2 });
  block(-163, -90.9, -23.4, 24.6, 11, 43, 2.5, { w: 0 });
  block(-90.9, -65.5, -23.4, 24.6, 11, 40, 2.5, { w: 0 });
  block(-65.5, -41.1, -24, 24.6, 11, 20, 2.5, { w: 0 });
  // three-storey base: shops on the street, two floors of windows over them
  const wall = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      n = [t[1], -t[0]],
      k = Math.max(1, Math.round(l / 5.6));
    face(L, a, b, k * 2, 3.8, 11, 3.8, { dim: 0.2, seed: 6 });
    L.mat('stone', LIME, { flood: 0.2 });
    let lo = 0;
    for (const p of [a, b]) lo = Math.min(lo, L.ground(...p));
    L.quad([...a, lo - 0.5], [...b, lo - 0.5], [...b, 3.8], [...a, 3.8]);
    L.box((a[0] + b[0]) / 2 + n[0] * 0.2, (a[1] + b[1]) / 2 + n[1] * 0.2, l, 0.75, 3.6, 4.05, Math.atan2(t[1], t[0]), true);
    for (let i = 0; i < k; i++) shop(L, a, t, n, ((i + 0.5) * l) / k, l / k - 1, i);
  };
  const S = -28.2,
    N = 29.3,
    E = -27.7,
    F = -25.9,
    W = -168.4;
  wall([W, S], [E, S]);
  wall([E, S], [E, -16]);
  wall([F, -16], [F, -9.6]);
  wall([F, 9.6], [F, 16.2]);
  wall([E, 16.2], [E, N]);
  wall([E, N], [W, N]);
  wall([-188.8, 23], [-188.8, -23]);
  L.mat('stone', LIME, { flood: 0.2 });
  for (const v of [-16, 16.2]) L.box((E + F) / 2, v + (v < 0 ? 0.2 : -0.2), 1.8, 0.4, -0.6, 11.8);
  L.quad([W, N, -3], [W, 23, -3], [W, 23, 11], [W, N, 11]);
  L.quad([W, -23, -3], [W, S, -3], [W, S, 11], [W, -23, 11]);
  deck(L, W, E, S, N, 10.98);
  deck(L, E, F, -16, 16.2, 11);
  // the marquee of the observation deck on 50th Street
  const mu = -63;
  L.mat('metal', BRONZE).box(mu, N + 1.7, 11, 3.4, 4.3, 5.5, 0, true);
  L.mat('glow', [255, 196, 110]);
  L.box(mu, N + 1.7, 11.1, 3.5, 4.36, 4.44);
  L.text('OBSERVATION DECK', [mu + 4.95, N + 3.47, 4.68], Math.PI, 0.62, 0.035);
  L.light(mu, N + 2, 9, [0.9, 0.65, 0.35]);
}
// one shop window standing on the real pavement, which falls 2 m towards Sixth Avenue
function shop(L, a, t, n, s, w, i) {
  const at = (x, d, y) => [a[0] + t[0] * (s + x) + n[0] * d, a[1] + t[1] * (s + x) + n[1] * d, y],
    p = at(0, 0, 0),
    g = L.ground(p[0], p[1]),
    y0 = g + 0.35,
    y1 = g + 3.35,
    h = w / 2,
    q = (x0, x1, d, e, f) => L.quad(at(x0, d, e), at(x1, d, e), at(x1, d, f), at(x0, d, f)),
    r = (i * 7919 + Math.round(Math.abs(a[0] * 3 + a[1] * 5))) % 10;
  L.mat('metal', BRONZE).box(p[0] + n[0] * 0.05, p[1] + n[1] * 0.05, w, 0.3, y0 - 0.1, y1 + 0.1, Math.atan2(t[1], t[0]));
  L.mat('glow', r < 2 ? [58, 50, 40] : r < 5 ? [112, 82, 46] : r < 8 ? [96, 76, 52] : [84, 88, 88]);
  q(-h + 0.12, h - 0.12, 0.24, y0 + 0.05, y1 - 0.55);
  // a few dark shapes on show, and the bars of the window
  L.mat('awning', [44, 34, 30], { seed: 0 });
  for (let j = 0; j < 4; j++) {
    const x = -h + 0.6 + ((w - 1.2) * (j + 0.3 + ((r * (j + 3)) % 5) / 10)) / 4,
      e = 0.7 + ((r * 3 + j * 5) % 7) * 0.14;
    q(x - 0.16, x + 0.16, 0.27, y0 + 0.05, y0 + e);
  }
  L.mat('metal', [74, 58, 38]);
  for (const x of [-w / 6, w / 6]) q(x - 0.04, x + 0.04, 0.3, y0, y1 - 0.5);
  L.mat('awning', r % 3 ? [40, 34, 30] : [96, 26, 30], { seed: 0 });
  q(-h + 0.05, h - 0.05, 0.3, y1 - 0.5, y1 + 0.05);
}

// ---------- entrance: three tall bays, coloured reliefs over screens of cast glass ----------
function portal(L) {
  const F = -24,
    H = 13.4,
    bays = [[-6.35, 4.2], [0, 5.2], [6.35, 4.2]];
  L.mat('stone', LIME, { flood: 0.5 });
  L.wall([F, -9.6], [F, 9.6], -0.7, H, 1.95, bays.map(([c, w]) => ({ c: c + 9.6, w, y0: -0.6, y1: 11.9, kind: 'flat' })));
  L.box(F + 0.1, 0, 0.5, 19.8, H - 0.5, H + 0.3, 0, true);
  L.box(-24.95, 0, 2.2, 19.3, H - 0.1, H + 0.1);
  L.box(F + 0.75, 0, 1.6, 19, -0.7, 0);
  L.box(F + 1.25, 0, 1.4, 19, -0.7, -0.08);
  // fluted jambs
  for (const v of [-9, -8.75, -3.65, -3.2, 3.2, 3.65, 8.75, 9]) L.box(F + 0.06, v, 0.2, 0.16, 0, 11.9);
  for (const [c, w] of bays) {
    const x = -25.1,
      h = w / 2;
    // lit doors
    L.mat('glow', [104, 74, 40]).quad([x, c - h, 0], [x, c + h, 0], [x, c + h, 3.1], [x, c - h, 3.1]);
    L.mat('metal', BRONZE);
    for (let i = 0; i <= 4; i++) L.box(x + 0.12, c - h + (w * i) / 4, 0.16, 0.14, 0, 3.1);
    L.cyl(x + 0.7, c, 1.05, 2.5, 3.1, 14);
    for (let i = 0; i < 4; i++) L.box(x + 0.7 + Math.cos(i * 1.571 + 0.78) * 1, c + Math.sin(i * 1.571 + 0.78) * 1, 0.1, 0.1, 0, 2.5);
    L.box(x + 0.6, c, 1.3, w, 3.1, 3.55, 0, true);
    // the glass screen
    L.mat('glow', [150, 104, 48]).quad([x, c - h, 3.5], [x, c + h, 3.5], [x, c + h, 7.3], [x, c - h, 7.3]);
    L.mat('metal', [120, 92, 56]);
    for (let i = 1; i < 7; i++) L.box(x + 0.06, c - h + (w * i) / 7, 0.1, 0.07, 3.5, 7.3);
    for (let i = 1; i < 6; i++) L.box(x + 0.06, c, 0.1, w, 3.5 + (3.8 * i) / 6 - 0.035, 3.5 + (3.8 * i) / 6 + 0.035);
    L.mat('stone', [196, 178, 146], { flood: 0.6 });
    L.box(x + 0.15, c, 0.5, w, 7.3, 7.7, 0, true);
    L.quad([x, c - h, 7.6], [x, c + h, 7.6], [x, c + h, 12], [x, c - h, 12]);
    relief(L, x, c, h, c < 0 ? -1 : c > 0 ? 1 : 0);
  }
  L.mat('metal', GILT, { flood: 0.6, tint: 'gold' });
  L.text('30 ROCKEFELLER PLAZA', [F + 0.1, -L.textWidth('30 ROCKEFELLER PLAZA', 0.62) / 2, 12.12], Math.PI / 2, 0.62, 0.06);
  L.light(-21, 0, 13, [1, 0.72, 0.4]);
  // clipped trees in tubs either side of the door
  for (const v of [-11.2, -14.4, 11.2, 14.4]) shrub(L, -24.4, v, L.ground(-24.4, v), 3.4);
}
// painted stone figures: a bearded giant with a compass in the middle, light and sound on either side
function relief(L, x, c, h, who) {
  const put = (rgb, d, pts, f = 0.6) => {
    L.mat('trim', rgb, { flood: f });
    L.slab([x + d, c], [x + d, c + 1], d - 0.02, pts, [], { back: false });
  };
  const fan = (y, r0, r1, a0, a1, n, rgb, d) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.2)) / n,
        b = a0 + ((a1 - a0) * (i + 0.8)) / n;
      put(rgb, d, [[Math.cos(a) * r0, y + Math.sin(a) * r0], [Math.cos(a) * r1, y + Math.sin(a) * r1], [Math.cos(b) * r1, y + Math.sin(b) * r1], [Math.cos(b) * r0, y + Math.sin(b) * r0]]);
    }
  };
  const e = h - 0.15;
  if (!who) {
    fan(10.6, 0.9, 1.55, -0.1, 3.24, 11, [222, 164, 58], 0.12);
    put([70, 104, 116], 0.14, [[-e, 7.75], [e, 7.75], [e, 8.5], [1.6, 8.9], [0.9, 8.4], [0, 8.8], [-0.9, 8.4], [-1.6, 8.9], [-e, 8.5]]);
    put([188, 122, 82], 0.24, [[-1.5, 8.6], [-0.8, 8.2], [0.8, 8.2], [1.4, 8.7], [1.25, 9.9], [0.45, 10.3], [-0.45, 10.3], [-1.25, 9.9]]);
    put([188, 122, 82], 0.32, [[0.9, 9.9], [1.35, 9.7], [2.1, 8.9], [1.2, 7.8], [0.85, 7.95], [1.45, 8.85]]);
    put([188, 122, 82], 0.3, [[-0.9, 9.9], [-2.3, 10.3], [-2.35, 9.95], [-1.2, 9.4]]);
    put([198, 134, 92], 0.36, [[-0.38, 10.2], [0.38, 10.2], [0.44, 11], [0.3, 11.35], [-0.3, 11.35], [-0.44, 11]]);
    put([226, 208, 170], 0.42, [[-0.42, 10.7], [-0.3, 9.8], [0, 9.2], [0.3, 9.8], [0.42, 10.7], [0.15, 10.5], [-0.15, 10.5]]);
    put([226, 170, 62], 0.4, [[-0.5, 11.2], [0.5, 11.2], [0.55, 11.75], [0.25, 11.45], [0, 11.8], [-0.25, 11.45], [-0.55, 11.75]]);
    put([232, 178, 66], 0.44, [[1, 8], [1.12, 8], [1.9, 6.9], [1.75, 6.9], [1.06, 7.8], [0.3, 6.9], [0.15, 6.9]], 0.8);
  } else {
    if (who < 0) fan(9.2, 0.7, 1.95, 0.1, 3.04, 9, [224, 168, 62], 0.1);
    else for (const r of [0.8, 1.2, 1.6, 2]) fan(9.2, r, r + 0.17, 0.05, 3.09, 9, [94, 132, 142], 0.1);
    put([170, 78, 58], 0.16, [[-e, 7.75], [e, 7.75], [e, 8.1], [0.7, 8.5], [-0.7, 8.5], [-e, 8.1]]);
    put([192, 130, 92], 0.24, [[-0.45, 8.2], [0.5, 8.2], [0.62, 9.6], [0.3, 9.95], [-0.3, 9.95], [-0.62, 9.6]]);
    put([192, 130, 92], 0.3, [[-0.55, 9.75], [-1.5, 10.9], [-1.3, 11.05], [-0.3, 9.95]]);
    put([192, 130, 92], 0.3, [[0.3, 9.95], [1.3, 11.05], [1.5, 10.9], [0.55, 9.75]]);
    put([200, 138, 100], 0.32, [[-0.24, 9.9], [0.24, 9.9], [0.3, 10.4], [0, 10.7], [-0.3, 10.4]]);
  }
}

// ---------- observation deck and roof ----------
function crown(L) {
  L.mat('stone', LIME, { flood: 0.4 });
  L.box(-71, 0, 54, 9.2, TOP, 259.6);
  L.box(-71, 0, 55, 10.2, 259.1, 259.6, 0, true);
  const rail = (u0, u1, v0, v1, y) => {
    const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (let i = 0; i < 4; i++) {
      const a = P[i],
        b = P[(i + 1) % 4],
        n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      L.mat('metal', [168, 176, 180], { flood: 0.3, tint: 'cool' });
      L.beam([...a, y + 1.35], [...b, y + 1.35], 0.05);
      for (let j = 0; j < n; j++) {
        const u = a[0] + ((b[0] - a[0]) * j) / n,
          v = a[1] + ((b[1] - a[1]) * j) / n;
        L.beam([u, v, y], [u, v, y + 1.35], 0.04);
      }
    }
  };
  rail(-97.6, -44.4, -4.7, 4.7, 259.6);
  // glass screens round the lower decks
  rail(U(1) + 0.9, U(30) - 0.9, -VN + 0.9, VN - 0.9, TOP + 0.4);
  // plant rooms on the shoulders, the weather radar ball and whip aerials
  L.mat('stone', LIME, { flood: 0.3 });
  for (const s of [-1, 1]) L.box(-86, s * 12.5, 18, 4, 245, 249.5);
  L.mat('steel', [150, 154, 156]);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.beam([-101.5 + a * 1.4, b * 1.4, TOP], [-101.5 + a, b, 260.5], 0.09);
  L.mat('trim', [232, 232, 228], { flood: 0.45 }).ball(-101.5, 0, 262.6, 2.5, 14);
  L.mat('cable', [150, 150, 150]);
  for (const [u, v, h] of [[-90, 0, 269], [-84, 2, 266], [-55, -2, 267.5], [-50, 1.5, 265]]) L.rod([u, v, 259.6], [u, v, h], 0.09, 5, 0.03);
  L.mat('glow', [255, 40, 26]).ball(-90, 0, 269.1, 0.22, 6);
  L.bead(-90, 0, 269.2);
  // warm light from the top floors
  L.mat('glow', [120, 90, 50]);
  for (const s of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const u = -95 + i * 4.3,
        v = s * 4.64,
        a = s > 0 ? u + 2.4 : u,
        b = s > 0 ? u : u + 2.4;
      L.quad([a, v, 257.7], [b, v, 257.7], [b, v, 258.9], [a, v, 258.9]);
    }
}

// ---------- the lower plaza ----------
const V0 = 0.3, // axis of the Channel Gardens and the tree
  ICE = 0.72;
function rink(L) {
  // a floor of grey granite closed by a parapet; it hides the slope of the real ground
  const u0 = -6.3,
    u1 = 26.2,
    hv = 19.7,
    top = 1.62;
  L.mat('stone', [124, 120, 114]).flat([[u0, V0 - hv], [u1, V0 - hv], [u1, V0 + hv], [u0, V0 + hv]], ICE - 0.1, 'same');
  const run = (a, b, t = top) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      r = Math.atan2(b[1] - a[1], b[0] - a[0]),
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    L.mat('stone', GRANITE, { flood: 0.13 }).box(m[0], m[1], l, 0.45, -0.8, t, r);
    L.mat('stone', [178, 172, 162], { flood: 0.13 }).box(m[0], m[1], l + 0.14, 0.62, t, t + 0.12, r, true);
  };
  const a = V0 - hv,
    b = V0 + hv;
  run([u0, a], [u1, a]);
  run([u0, b], [u1, b]);
  run([u1, a], [u1, V0 - 3.4]);
  run([u1, V0 + 3.4], [u1, b]);
  run([u0, a], [u0, V0 - 13]);
  run([u0, V0 + 13], [u0, b]);
  // the opening on the garden side: two steps and a bronze rail
  L.mat('stone', [168, 162, 152]);
  L.box(u1 + 0.35, V0, 1, 6.8, 0, ICE - 0.18);
  L.mat('metal', [150, 112, 58], { flood: 0.2, tint: 'gold' });
  for (let i = 0; i <= 14; i++) L.beam([u1 - 0.2, V0 - 3.4 + i * 0.486, ICE - 0.1], [u1 - 0.2, V0 - 3.4 + i * 0.486, ICE + 0.95], 0.025);
  L.beam([u1 - 0.2, V0 - 3.4, ICE + 0.95], [u1 - 0.2, V0 + 3.4, ICE + 0.95], 0.05);
  // the ice: 37 x 18 m with rounded corners
  const cu = 12.6,
    r = 3.2,
    line = (g) => {
      const o = [];
      for (const [su, sv, p] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]])
        for (let i = 0; i <= 5; i++) {
          const t = ((p + i / 5) * Math.PI) / 2;
          o.push([cu + su * (9 - r) + Math.cos(t) * (r + g), V0 + sv * (18.5 - r) + Math.sin(t) * (r + g)]);
        }
      return o;
    },
    ice = line(0);
  L.mat('cable', [222, 232, 240], { flood: 1, tint: 'cool' }).flat(ice, ICE, 'same');
  // faint marks of the skates
  L.mat('cable', [196, 212, 226], { flood: 1, tint: 'cool' });
  for (let k = 0; k < 9; k++) {
    const R = 3 + k * 0.62,
      sv = 1.95 + (k % 3) * 0.1;
    for (let i = 0; i < 16; i++) {
      const p = (t, q) => [cu + Math.cos(t) * q, V0 + (k - 4) * 0.5 + Math.sin(t) * q * sv, ICE + 0.035],
        t0 = (i / 16) * 6.283 + k,
        t1 = t0 + 0.3;
      L.quad(p(t0, R), p(t0, R + 0.09), p(t1, R + 0.09), p(t1, R));
    }
  }
  // boards and rail
  const out = line(0.22);
  for (let i = 0; i < ice.length; i++) {
    const p = ice[i],
      q = ice[(i + 1) % ice.length],
      P = out[i],
      Q = out[(i + 1) % ice.length];
    L.mat('trim', [214, 216, 216], { flood: 0.13 });
    L.quad([...q, ICE], [...p, ICE], [...p, ICE + 0.62], [...q, ICE + 0.62]);
    L.quad([...P, ICE - 0.1], [...Q, ICE - 0.1], [...Q, ICE + 0.62], [...P, ICE + 0.62]);
    L.quad([...P, ICE + 0.62], [...Q, ICE + 0.62], [...q, ICE + 0.62], [...p, ICE + 0.62]);
    L.mat('metal', [168, 128, 66], { flood: 0.3, tint: 'gold' });
    L.beam([...P, ICE + 1.02], [...Q, ICE + 1.02], 0.045);
    L.beam([...P, ICE + 0.6], [...P, ICE + 1.02], 0.03);
  }
  // little lit firs in tubs between the rink and the parapet
  for (const v of [-17.6, -13.2, -8.8, 8.8, 13.2, 17.6]) shrub(L, 24, V0 + v, ICE - 0.1, 2.3);
  for (const v of [-17, -13.6, 13.6, 17]) shrub(L, -3.6, V0 + v, ICE - 0.1, 3);
  for (const v of [-13, 0, 13]) L.light(13, V0 + v, 10, [0.7, 0.8, 1]);
}
// a clipped fir in a stone tub with white lights
function shrub(L, u, v, y, h) {
  const r = h * 0.27;
  L.mat('stone', [160, 154, 144]).cyl(u, v, r * 0.8, y - 0.2, y + 0.55, 8, r * 0.95);
  L.mat('awning', PINE, { flood: 0.45, seed: 0 });
  L.lathe(u, v, [[y + 0.5, r * 0.7], [y + 0.75, r], [y + h, 0.02]], 9, { smooth: false });
  L.mat('glow', [255, 214, 140]);
  const n = Math.round(h * 13);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      a = i * 2.4,
      q = r * (1 - t) + 0.05;
    dot(L, u + Math.cos(a) * q, v + Math.sin(a) * q, y + 0.75 + (h - 0.8) * t, Math.cos(a), Math.sin(a), 0.02);
  }
}
// a small square light facing (c, s) on plan
const dot = (L, u, v, y, c, s, r) =>
  L.quad([u + s * r, v - c * r, y - r], [u - s * r, v + c * r, y - r], [u - s * r - c * r * 0.6, v + c * r - s * r * 0.6, y + r], [u + s * r - c * r * 0.6, v - c * r - s * r * 0.6, y + r]);

// ---------- Prometheus, gilded, in his ring, before the red granite wall ----------
function prometheus(L) {
  // wall in upright panels, stepping down to the parapet
  for (let i = -6; i <= 6; i++) {
    const h = Math.abs(i) < 4 ? 4.5 : Math.abs(i) < 5.5 ? 3.5 : 2.6,
      c = [[134, 62, 50], [126, 58, 48], [142, 68, 54]][(i + 9) % 3];
    L.mat('stone', c, { flood: 0.38 }).box(-6, V0 + i * 2, 0.9, 1.96, -0.8, h);
    L.mat('stone', [112, 52, 44], { flood: 0.4 }).box(-6.02, V0 + i * 2, 0.8, 2.02, -0.8, h - 0.06);
    L.mat('stone', [168, 86, 68], { flood: 0.4 }).box(-6, V0 + i * 2, 1.1, 2, h, h + 0.16, 0, true);
  }
  // basin
  const u = -2.1,
    y0 = ICE - 0.1;
  L.mat('stone', [120, 58, 48], { flood: 0.3 });
  L.box(1.3, V0, 0.5, 13.4, y0, y0 + 0.6);
  for (const s of [-1, 1]) L.box(-2.1, V0 + s * 6.5, 6.9, 0.5, y0, y0 + 0.6);
  L.mat('cable', [40, 66, 74], { flood: 0.5, tint: 'cool' }).flat([[-5.5, V0 - 6.3], [1.1, V0 - 6.3], [1.1, V0 + 6.3], [-5.5, V0 + 6.3]], y0 + 0.4, 'same');
  // jets of water against the wall
  L.mat('trim', [206, 224, 232], { flood: 0.7, tint: 'cool' });
  for (let i = -5; i <= 5; i++) if (i) L.rod([-4.9, V0 + i * 1.12, y0 + 0.4], [-5.15, V0 + i * 1.12, y0 + 2.4 + (5 - Math.abs(i)) * 0.16], 0.07, 5, 0.02);
  // the mountain
  L.mat('metal', [150, 108, 46], { flood: 0.35, tint: 'gold' });
  L.lathe(u, V0, [[y0 + 0.3, 1.9], [y0 + 0.9, 1.5], [y0 + 1.5, 0.95], [y0 + 2, 0.7], [y0 + 2.3, 0]], 7, { smooth: false });
  L.lathe(u, V0 + 1.3, [[y0 + 0.3, 1.2], [y0 + 1, 0.7], [y0 + 1.6, 0]], 6, { smooth: false });
  // the ring of the zodiac
  const cy = y0 + 4.05,
    R = 2.55,
    circle = (r, n) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * r, cy + Math.sin((i / n) * 6.2832) * r]);
  L.mat('metal', GILT, { flood: 0.42, tint: 'gold' });
  L.slab([u - 0.05, V0], [u - 0.05, V0 + 1], 0.34, circle(R, 40), [circle(R - 0.36, 40)]);
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * 0.5236;
    L.ball(u - 0.02, V0 + Math.cos(a) * (R - 0.18), cy + Math.sin(a) * (R - 0.18), 0.13, 6);
  }
  // the figure, seen from the rink: head to the left, legs trailing to the right. p(across, up, towards you)
  const k = 1.12,
    p = (x, y, d = 0) => [u + 0.55 + d * k, V0 + x * k, cy + y * k],
    limb = (...q) => {
      for (let i = 0; i + 1 < q.length; i++) {
        L.rod(p(...q[i][0]), p(...q[i + 1][0]), q[i][1] * k, 9, q[i + 1][1] * k);
        const j = p(...q[i + 1][0]);
        L.ball(j[0], j[1], j[2], q[i + 1][1] * k, 8);
      }
    };
  limb([[0.75, -0.72, 0], 0.4], [[0.2, -0.42, 0.05], 0.33], [[-0.4, 0.12, 0.1], 0.5], [[-0.68, 0.4, 0.1], 0.36]); // hips, waist, chest, shoulders
  limb([[-0.75, 0.45, 0.12], 0.16], [[-0.98, 0.78, 0.16], 0.17]);
  const head = p(-1.1, 1, 0.2);
  L.ball(head[0], head[1], head[2], 0.33 * k, 10);
  for (let i = 0; i < 6; i++) L.rod(p(-1, 1.12, 0.12), p(-0.72 + i * 0.06, 1.1 + i * 0.09 - 0.12, -0.05 + (i % 2) * 0.2), 0.15, 5, 0.02); // blown hair
  limb([[-0.85, 0.4, 0.2], 0.2], [[-1.65, 0.5, 0.3], 0.16], [[-1.95, 1.3, 0.35], 0.11], [[-1.98, 1.5, 0.35], 0.13]); // the arm with the fire
  limb([[-0.3, 0.6, 0.05], 0.2], [[0.55, 0.92, 0.1], 0.15], [[1.4, 0.7, 0.2], 0.1], [[1.62, 0.62, 0.2], 0.11]); // the arm held out
  limb([[0.8, -0.7, 0.2], 0.3], [[1.75, -0.35, 0.4], 0.24], [[2.35, -1.25, 0.25], 0.14], [[2.75, -1.35, 0.3], 0.09]); // legs
  limb([[0.8, -0.8, -0.1], 0.3], [[1.9, -1.05, 0], 0.23], [[2.95, -0.75, -0.1], 0.13], [[3.35, -0.7, -0.05], 0.08]);
  // cloak flying behind him
  const cl = [[-0.5, 0.75], [0.3, 0.25], [1.1, 0.15], [1.9, 0.45], [2.6, 0.25]];
  for (let i = 0; i + 1 < cl.length; i++) {
    const [a, b] = [cl[i], cl[i + 1]],
      w = [0.25, 0.5, 0.62, 0.55, 0.12];
    L.quad(p(a[0], a[1] - w[i], -0.2), p(b[0], b[1] - w[i + 1], -0.25), p(b[0], b[1], -0.15 + (i % 2) * 0.2), p(a[0], a[1], -0.15 + ((i + 1) % 2) * 0.2));
  }
  L.mat('glow', [255, 170, 60]);
  const f = p(-2, 1.62, 0.35);
  for (let i = 0; i < 5; i++) L.rod([f[0], f[1], f[2]], [f[0] + Math.cos(i * 1.3) * 0.16, f[1] + Math.sin(i * 1.3) * 0.22, f[2] + 0.5 + (i % 2) * 0.22], 0.13, 5, 0.01);
  L.light(1, V0, 8, [1, 0.75, 0.35]);
}

// ---------- flags ----------
const CLOTH = [[186, 32, 40], [28, 62, 140], [238, 236, 228], [30, 120, 66], [240, 190, 40], [226, 110, 30], [70, 150, 206], [120, 34, 60], [24, 36, 74], [40, 146, 130], [206, 60, 90]];
function flags(L) {
  const P = [],
    row = (a, b, n) => {
      for (let i = 0; i < n; i++) P.push([a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1)]);
    };
  row([26.2, V0 - 19.7], [26.2, V0 - 3.4], 9);
  row([26.2, V0 + 3.4], [26.2, V0 + 19.7], 9);
  for (const s of [-1, 1]) {
    row([-6.3, V0 + s * 19.7], [24.1, V0 + s * 19.7], 16);
    row([-6.3, V0 + s * 24.6], [28.6, V0 + s * 24.6], 17);
    row([-6.3, V0 + s * 13.6], [-6.3, V0 + s * 17.7], 3);
  }
  P.forEach(([u, v], i) => {
    const g = L.ground(u, v),
      rim = Math.abs(v - V0) < 20,
      y = rim ? 1.74 : g - 0.1,
      h = 9.4;
    L.mat('metal', [196, 198, 200], { flood: 0.25 });
    if (!rim) L.box(u, v, 0.5, 0.5, y, y + 0.35);
    L.rod([u, v, y], [u, v, h], 0.055, 5, 0.035);
    L.mat('metal', GILT, { flood: 0.4, tint: 'gold' }).ball(u, v, h + 0.06, 0.1, 5);
    const c = CLOTH[(i * 7 + ((i * i) % 5)) % CLOTH.length],
      c2 = i % 3 ? c : CLOTH[(i * 5 + 2) % CLOTH.length],
      n = 4,
      dir = 0.55 + Math.sin(i * 1.7) * 0.16,
      q = (t, e) => {
        const w = Math.sin(t * 5.5 + i * 1.9) * 0.13 * t,
          x = 0.05 + t * 1.75;
        return [u + Math.cos(dir) * x - Math.sin(dir) * w, v + Math.sin(dir) * x + Math.cos(dir) * w, h - 0.12 - e * 1.15 - t * t * 0.42];
      };
    for (let j = 0; j < n; j++) {
      const a = j / n,
        b = (j + 1) / n;
      if (c2 === c) L.mat('awning', c, { flood: 0.4, seed: 0 }).quad(q(a, 1), q(b, 1), q(b, 0), q(a, 0));
      else {
        L.mat('awning', c, { flood: 0.4, seed: 0 }).quad(q(a, 0.5), q(b, 0.5), q(b, 0), q(a, 0));
        L.mat('awning', c2, { flood: 0.4, seed: 0 }).quad(q(a, 1), q(b, 1), q(b, 0.5), q(a, 0.5));
      }
    }
  });
}

// ---------- the Christmas tree: a 23 m Norway spruce with a star ----------
function tree(L, tiers, fine) {
  const u = -9.5,
    v = V0,
    g = -0.1,
    y0 = 2.9,
    H = 22.6;
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647,
    lights = [[], [], [], [], [], []],
    R = (t) => 6.1 * Math.pow(1 - t, 0.88) * (0.62 + 0.38 * Math.min(1, t * 9));
  if (fine) {
    L.mat('wood', [84, 62, 44]).rod([u, v, g - 0.4], [u, v, 6], 0.62, 10, 0.5);
    L.mat('stone', [150, 146, 138]).cyl(u, v, 1.5, g - 0.4, g + 0.35, 12);
  }
  L.mat('awning', [20, 38, 25], { flood: 0.3, seed: 0 });
  L.lathe(u, v, fine ? [[y0 + 0.4, 0.5], [y0 + 0.3, R(0.05) * 0.62], [y0 + 4, R(0.2) * 0.72], [H - 1, 0.1]] : [[y0, 3], [y0 + 1, 5.6], [H, 0.1]], fine ? 14 : 8);
  for (let i = 0; i < tiers; i++) {
    const t = Math.pow((i + 0.3) / tiers, 0.95),
      y = y0 + (H - y0) * t,
      r = R(t),
      n = Math.max(5, Math.round((r * 6.28) / (fine ? 1.15 : 3))),
      ph = rnd() * 6;
    for (let j = 0; j < n; j++) {
      const a = ph + ((j + rnd() * 0.5) / n) * 6.2832,
        q = r * (0.86 + rnd() * 0.24),
        w = (3.6 / n) * (0.9 + rnd() * 0.4),
        dy = 0.35 + 0.17 * q,
        at = (b, m, z) => [u + Math.cos(b) * m, v + Math.sin(b) * m, z],
        A = at(a, q * 0.2, y + 0.75 + dy * 0.4),
        M = at(a, q * 0.68, y + 0.25 + dy * 0.1),
        T = at(a, q, y - dy * 0.45),
        P = at(a + w, q * 0.7, y - dy * 0.55),
        Q = at(a - w, q * 0.7, y - dy * 0.55),
        c = 0.8 + rnd() * 0.5;
      L.mat('awning', [PINE[0] * c, PINE[1] * c, PINE[2] * c], { flood: 0.5, seed: 0 });
      if (fine) {
        L.tri(A, Q, M);
        L.tri(Q, T, M);
        L.tri(M, T, P);
        L.tri(A, M, P);
      } else L.tri(A, Q, T).tri(A, T, P);
      const put = (z, e) => lights[(rnd() * 6) | 0].push([z[0] + Math.cos(a) * e, z[1] + Math.sin(a) * e, z[2] + 0.06, Math.cos(a), Math.sin(a)]);
      put(T, 0.05);
      if (fine) {
        put([(T[0] + P[0]) / 2, (T[1] + P[1]) / 2, (T[2] + P[2]) / 2], 0.05);
        put([(M[0] + T[0]) / 2, (M[1] + T[1]) / 2, (M[2] + T[2]) / 2], 0.05);
        if (rnd() < 0.6) put(M, 0.06);
        if (rnd() < 0.6) put([(Q[0] + T[0]) / 2, (Q[1] + T[1]) / 2, (Q[2] + T[2]) / 2], 0.05);
      }
    }
  }
  [[236, 46, 34], [60, 220, 84], [66, 110, 255], [255, 178, 60], [255, 226, 170], [226, 70, 190]].forEach((c, i) => {
    L.mat('glow', c);
    for (const p of lights[i]) dot(L, ...p, fine ? 0.075 : 0.3);
  });
  // the star
  L.mat('glow', [255, 236, 190]);
  const y = H + 0.9;
  if (!fine) return L.ball(u, v, y, 1, 5);
  L.ball(u, v, y, 0.3, 8);
  const G = 2.39996;
  for (let i = 0; i < 26; i++) {
    const z = 1 - (2 * (i + 0.5)) / 26,
      q = Math.sqrt(1 - z * z),
      l = i % 2 ? 1.35 : 0.95;
    L.rod([u, v, y], [u + Math.cos(i * G) * q * l, v + Math.sin(i * G) * q * l, y + z * l], 0.13, 4, 0.01);
  }
  L.bead(u, v, y);
  for (const [a, b, c] of [[1, 0.35, 0.3], [0.35, 0.9, 0.45], [0.4, 0.5, 1], [1, 0.8, 0.45]]) {
    const t = a * 7 + b * 3;
    L.light(u + Math.cos(t) * 5, v + Math.sin(t) * 5, 11, [a * 0.7, b * 0.7, c * 0.7]);
  }
}

// ---------- Channel Gardens: raised beds down the middle, herald angels on both sides ----------
function gardens(L) {
  const beds = [[33, 43.6], [44.8, 51.2], [52.6, 58.8], [62.4, 68.6], [70.6, 80.6]],
    herald = [36.8, 44.2 + 3.4, 55.6, 65.4, 73.6, 77];
  for (const [a, b] of beds) {
    const c = (a + b) / 2,
      g = Math.min(L.ground(a, V0), L.ground(b, V0)),
      hi = Math.max(L.ground(a, V0), L.ground(b, V0)),
      l = b - a;
    // granite kerb, clipped hedge, dark bed with white flowers
    L.mat('stone', GRANITE, { flood: 0.15 });
    for (const s of [-1, 1]) {
      L.box(c, V0 + s * 3.35, l, 0.45, g - 0.4, hi + 0.5);
      L.box(c + (s * (l - 0.45)) / 2, V0, 0.45, 6.4, g - 0.4, hi + 0.5);
    }
    L.mat('awning', [36, 34, 26], { seed: 0 }).flat([[a + 0.3, V0 - 3.2], [b - 0.3, V0 - 3.2], [b - 0.3, V0 + 3.2], [a + 0.3, V0 + 3.2]], hi + 0.36, 'same');
    for (const s of [-1, 1]) {
      L.mat('awning', [36, 66, 36], { flood: 0.35, seed: 0 });
      L.box(c, V0 + s * 2.95, l - 0.9, 0.34, hi + 0.3, hi + 0.86);
      L.mat('awning', [44, 78, 42], { flood: 0.3, seed: 0 });
      L.box(c, V0 + s * 0.9, l - 1.4, 1.1, hi + 0.3, hi + 0.66);
      // strings of small white lights in the hedge
      L.mat('glow', [255, 220, 150]);
      for (let i = 0; i < l * 2.4; i++) dot(L, a + 0.7 + i / 2.4 - 0.1, V0 + s * 3.14, hi + 0.5 + ((i * 5) % 7) * 0.05, 0, s, 0.028);
    }
    for (const e of [a + 0.9, b - 0.9]) shrubBare(L, e, V0, hi + 0.3, 2);
    L.light(c, V0, l * 0.8, [0.9, 0.75, 0.5]);
  }
  for (const u of herald) for (const s of [-1, 1]) angel(L, u, V0 + s * 2.3, L.ground(u, V0) + 0.45, -s);
  // the pool at the Fifth Avenue end with its bronze fountain head
  const u = 86,
    g = L.ground(u, V0);
  L.mat('stone', GRANITE, { flood: 0.15 });
  L.lathe(u, V0, [[g - 0.4, 2.9], [g + 0.5, 2.9], [g + 0.5, 2.5], [g + 0.2, 2.5]], 20, { smooth: false });
  L.mat('cable', [40, 66, 74], { flood: 0.5, tint: 'cool' }).flat(L.ring(u, V0, 2.5, 20), g + 0.34, 'same');
  L.mat('metal', [104, 128, 104], { flood: 0.4 });
  L.lathe(u, V0, [[g + 0.3, 0.7], [g + 0.7, 0.5], [g + 0.9, 0.2], [g + 1.3, 0.3], [g + 1.6, 0.16], [g + 1.75, 0.2], [g + 1.95, 0]], 8);
  L.mat('trim', [206, 224, 232], { flood: 0.6, tint: 'cool' });
  for (let i = 0; i < 6; i++) {
    const c = Math.cos(i * 1.047),
      n = Math.sin(i * 1.047);
    for (let j = 0; j < 4; j++) {
      const q = (t) => [u + c * (0.2 + t * 1.7), V0 + n * (0.2 + t * 1.7), g + 1.5 + t * 1.1 - t * t * 2.2];
      L.beam(q(j / 4), q((j + 1) / 4), 0.025);
    }
  }
}
function shrubBare(L, u, v, y, h) {
  L.mat('awning', PINE, { flood: 0.45, seed: 0 }).lathe(u, v, [[y, 0.55], [y + 0.2, 0.62], [y + h, 0.02]], 8, { smooth: false });
  L.mat('glow', [255, 214, 140]);
  for (let i = 0; i < 14; i++) {
    const t = (i + 0.5) / 14,
      a = i * 2.4,
      q = 0.6 * (1 - t) + 0.05;
    dot(L, u + Math.cos(a) * q, v + Math.sin(a) * q, y + 0.2 + (h - 0.3) * t, Math.cos(a), Math.sin(a), 0.028);
  }
}
// a white angel of wire and gauze, 2.6 m tall, blowing a long horn up over the beds. f: +1 looks north, -1 looks south
function angel(L, u, v, y, f) {
  const p = (x, z, h) => [u + x, v + z * f, y + h],
    white = [246, 244, 236],
    // wing outline: leading edge from the shoulder up and out, trailing tips falling back towards the waist
    edge = (s, t) => p(s * (0.1 + 1.05 * Math.pow(t, 0.8)), -0.12 - 0.34 * t, 1.55 + 1.05 * Math.sin(t * 2.05)),
    tip = (s, t) => p(s * (0.16 + 1.12 * t), -0.24 - 0.3 * t, 0.92 + 0.72 * t * t);
  // gown and head
  L.mat('trim', white, { flood: 0.3 });
  L.lathe(u, v, [[y + 0.06, 0.5], [y + 0.5, 0.36], [y + 1.05, 0.2], [y + 1.25, 0.16], [y + 1.5, 0.2], [y + 1.68, 0.13], [y + 1.8, 0.06]], 11, { smooth: false });
  const h = p(0, 0.05, 1.93);
  L.ball(h[0], h[1], h[2], 0.14, 8);
  for (const s of [-1, 1]) {
    L.rod(p(s * 0.16, 0, 1.58), p(s * 0.3, 0.32, 1.42), 0.07, 5, 0.06);
    L.rod(p(s * 0.3, 0.32, 1.42), p(s * 0.04, 0.6, 1.98), 0.06, 5, 0.03);
    L.mat('trim', white, { flood: 0.55 });
    for (let i = 0; i < 4; i++) L.beam(edge(s, i / 4), edge(s, (i + 1) / 4), 0.022);
    L.mat('trim', white, { flood: 0.38 });
    for (let i = 0; i < 9; i++) {
      const a = i / 9,
        b = (i + 0.78) / 9;
      L.quad(tip(s, a), tip(s, b), edge(s, b), edge(s, a));
    }
  }
  L.mat('metal', GILT, { flood: 0.5, tint: 'gold' });
  L.lathe(h[0], h[1], [[h[2] + 0.17, 0.2], [h[2] + 0.2, 0.2], [h[2] + 0.2, 0.16]], 10, { smooth: false }); // halo
  L.rod(p(0, 0.22, 1.93), p(0, 1.5, 2.75), 0.022, 5, 0.03);
  L.rod(p(0, 1.5, 2.75), p(0, 1.72, 2.89), 0.03, 7, 0.17);
  // points of light on wings and hem
  L.mat('glow', [255, 232, 190]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283,
      q = p(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.12);
    dot(L, q[0], q[1], q[2], Math.cos(a), Math.sin(a) * f, 0.025);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const q = edge(s, (i + 0.5) / 7);
      dot(L, q[0], q[1] + 0.04 * f, q[2], 0, f, 0.025);
    }
}
