// The heart of Times Square: One Times Square with its stack of screens and the New Year's Eve ball,
// and the red TKTS steps in Duffy Square, 330 m to the north. All pictures on the screens are made up.
const ONE = {
  SW: [1121.6, 5118.2],
  SE: [1138.2, 5108.8],
  E: [1143.4, 5129.2],
  NE: [1149.2, 5151.6],
  NW: [1143.4, 5155],
  W: [1131.8, 5134.6],
};
const STEPS = { SW: [1264, 5452.2], SE: [1273.2, 5447], NE: [1281.6, 5462.8], NW: [1268.6, 5470] };
const DUFFY = [1266.7, 5447.8]; // the statue, where the map has it: at the foot of the steps
const MAST = [1135, 5127];
const ROOF = 110.5,
  SHOULDER = 80,
  STACK = 97,
  BALL = 145;
landmark({
  name: 'Times Square',
  at: [1136, 5131],
  yaw: 1.18,
  clear: [
    [ONE.SW, ONE.SE, ONE.E, ONE.NE, ONE.NW, ONE.W],
    [STEPS.SW, STEPS.SE, STEPS.NE, STEPS.NW],
  ],
  top: 149,
  range: 1300,
  build(L) {
    tower(L);
    screens(L, 1);
    ticker(L);
    crown(L);
    steps(L);
    duffy(L);
    pools(L);
  },
  far(L) {
    tower(L);
    screens(L, 0);
    L.mat('steel', [120, 124, 130]);
    const m = L.local(MAST);
    L.rod([...m, ROOF], [...m, BALL], 0.6, 5, 0.3);
    [
      [-1.85, 0.3, 1],
      [-0.7, 1.75, 3],
      [0.7, 1.75, 5],
      [1.85, 0.3, 0],
    ].forEach(([y, r, h], i, a) => {
      if (!i) return;
      L.mat('glow', lin(hue(h / 6), 0.75));
      L.lathe(
        ...m,
        [
          [BALL + a[i - 1][0], a[i - 1][1]],
          [BALL + y, r],
        ],
        8,
      );
    });
    const [a, b, c, d] = [STEPS.SW, STEPS.SE, STEPS.NE, STEPS.NW].map((p) => L.local(p)),
      g = L.ground(...a);
    L.mat('glow', lin([0.22, 0.006, 0.005]));
    L.quad([...a, g + 0.2], [...b, g + 0.2], [...c, g + 4.9], [...d, g + 4.9]);
    L.mat('concrete', [70, 40, 40]).quad([...c, g], [...d, g], [...d, g + 4.9], [...c, g + 4.9]);
  },
});

// ---------- small helpers ----------
const mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// linear light to a 0..255 colour. The glow material shows about five times this at night
const lin = (c, k = 1) => c.map((v) => Math.round(255 * Math.pow(Math.max(0, Math.min(1, v * k)), 1 / 2.2)));
const hue = (h) => [0, 2 / 3, 1 / 3].map((o) => Math.max(0.015, Math.min(1, Math.abs(((((h + o) % 1) + 1) % 1) * 6 - 3) - 1)));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
const rnd = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
// a wall seen from outside, map points a (left) to b (right). at(s, out, y): s metres along it, out metres in front
function face(L, a, b) {
  const p = L.local(a),
    q = L.local(b),
    len = Math.hypot(q[0] - p[0], q[1] - p[1]),
    dx = (q[0] - p[0]) / len,
    dy = (q[1] - p[1]) / len;
  return {
    len,
    dir: Math.atan2(dy, dx),
    at: (s, o, y) => [p[0] + dx * s + dy * o, p[1] + dy * s - dx * o, y],
    xy: (s, o) => [p[0] + dx * s + dy * o, p[1] + dy * s - dx * o],
  };
}
const plate = (L, F, s0, s1, y0, y1, o) => L.quad(F.at(s0, o, y0), F.at(s1, o, y0), F.at(s1, o, y1), F.at(s0, o, y1));
const block = (L, F, s0, s1, y0, y1, o0, o1) =>
  L.prism([F.xy(s0, o1), F.xy(s1, o1), F.xy(s1, o0), F.xy(s0, o0)], y0, y1, { roof: 'same', bottom: true });

// ---------- pictures: (x 0..w, y 0..1 up, column, row, w = width over height) to linear light ----------
const NIGHT = [0.012, 0.014, 0.05];
const PICTURES = {
  sunset(x, y, i, j, w) {
    const d = Math.hypot(x - w / 2, y - 0.52);
    if (y < 0.36)
      return mix(
        [0.02, 0.05, 0.22],
        [0.42, 0.1, 0.1],
        Math.sin(y * 60 + Math.sin(x * 9) * 1.6) * 0.7 - Math.abs(x - w / 2) * 1.2,
      );
    if (d < Math.min(0.2, w * 0.36)) return mix([0.55, 0.12, 0.04], [0.55, 0.36, 0.06], (y - 0.36) * 3.4);
    return mix(mix([0.4, 0.07, 0.1], [0.16, 0.02, 0.26], (y - 0.36) * 3), [0.02, 0.03, 0.2], (y - 0.7) * 3.4);
  },
  stripes(x, y) {
    const k = Math.floor((x * 0.9 + y) * 7);
    return [
      [0.4, 0.03, 0.16],
      [0.02, 0.17, 0.42],
      [0.45, 0.23, 0.02],
      [0.03, 0.03, 0.09],
    ][((k % 4) + 4) % 4];
  },
  rings(x, y, i, j, w) {
    const d = Math.hypot(x - w / 2, y - 0.5) * 11;
    return Math.floor(d) % 2 ? NIGHT : mix([0.05, 0.36, 0.4], [0.42, 0.04, 0.32], d / 6);
  },
  wheel(x, y, i, j, w) {
    const a = Math.atan2(y - 0.5, x - w / 2) / 6.2832,
      d = Math.hypot(x - w / 2, y - 0.5);
    return hue(a + d * 0.9).map((v) => v * (Math.floor(a * 12 + 12) % 2 ? 0.36 : 0.13));
  },
  chevron(x, y, i, j, w) {
    const k = Math.floor((y + Math.abs(x - w / 2) * 0.8) * 8);
    return k % 3 === 0 ? [0.44, 0.27, 0.03] : k % 3 === 1 ? [0.3, 0.02, 0.05] : [0.05, 0.02, 0.09];
  },
  bars(x, y, i) {
    const h = 0.25 + 0.65 * rnd(i >> 1, 3);
    return i % 2 && y < h ? mix([0.03, 0.34, 0.16], [0.44, 0.08, 0.26], y * 1.2) : [0.012, 0.02, 0.045];
  },
  confetti(x, y, i, j) {
    const r = rnd(i, j);
    return r > 0.66
      ? hue(rnd(j, i)).map((v) => v * (0.18 + 0.5 * rnd(i + 9, j)))
      : mix([0.09, 0.012, 0.14], [0.012, 0.03, 0.13], y);
  },
  burst(x, y, i, j, w) {
    let c = mix([0.05, 0.015, 0.1], [0.008, 0.012, 0.05], y);
    [
      [0.32, 0.66, 0.26, 0.1],
      [0.7, 0.36, 0.22, 0.55],
      [0.3, 0.2, 0.15, 0.86],
    ].forEach(([cx, cy, r, h]) => {
      const dx = x - cx * w,
        dy = y - cy,
        d = Math.hypot(dx, dy) / r,
        ray = Math.cos(Math.atan2(dy, dx) * 11);
      if (d < 1 && (ray > 0.15 || d < 0.16))
        c = mix(
          [0.6, 0.5, 0.36],
          hue(h).map((v) => v * 0.5),
          d * 2.2,
        ).map((v) => v * (1.1 - d * 0.6));
    });
    return c;
  },
  argyle(x, y) {
    const a = Math.floor((x + y) * 6),
      b = Math.floor((x - y) * 6 + 60);
    return [
      [0.02, 0.1, 0.36],
      [0.03, 0.3, 0.3],
      [0.32, 0.04, 0.3],
      [0.42, 0.3, 0.05],
    ][(a % 2 ? 1 : 0) + (b % 2 ? 2 : 0)];
  },
  waves(x, y) {
    const k = Math.floor((y + 0.05 * Math.sin(x * 9) + 0.03 * Math.sin(x * 17 + 2)) * 9);
    return mix([0.01, 0.05, 0.3], [0.04, 0.42, 0.36], k / 9).map((v) => v * (k % 2 ? 0.55 : 1));
  },
  star(x, y, i, j, w) {
    const a = Math.atan2(y - 0.5, x - w / 2) - Math.PI / 2,
      f = Math.abs(((((a / 1.25664) % 1) + 1.5) % 1) - 0.5) * 2, // 0 on a point, 1 between two
      d = Math.hypot(x - w / 2, y - 0.5) / Math.min(0.42, w * 0.46);
    return d < 1 - 0.6 * Math.pow(f, 0.72) ? [0.55, 0.36, 0.06] : mix([0.34, 0.015, 0.06], [0.05, 0.01, 0.16], d * 0.6);
  },
  tiles(x, y, i, j) {
    const r = rnd(i >> 2, j >> 2);
    return i % 4 === 3 || j % 4 === 3
      ? [0.01, 0.01, 0.02]
      : hue(0.52 + r * 0.42).map((v) => v * (0.08 + 0.34 * rnd(j >> 2, i >> 2)));
  },
  moons(x, y, i, j, w) {
    const cy = (y * 3) % 1,
      k = Math.floor(y * 3),
      cx = (x - w / 2) * 3,
      inn = Math.hypot(cx, cy - 0.5) < 0.4,
      cut = Math.hypot(cx - 0.16 * (k - 1), cy - 0.56) < 0.32;
    return inn && !(cut && k !== 1)
      ? [
          [0.05, 0.4, 0.42],
          [0.5, 0.42, 0.3],
          [0.46, 0.08, 0.26],
        ][k]
      : mix([0.02, 0.02, 0.12], [0.1, 0.015, 0.16], y);
  },
};
// one screen on a face: a dark case with a picture in cells about `c` metres across. 'led' is the shader's own moving picture
let SEED = 1;
function screen(L, F, s0, s1, y0, y1, what, o = {}) {
  const out = o.out ?? 0.75,
    c = o.c || 0.62,
    full = o.full !== 0;
  SEED++;
  if (full) {
    L.mat('metal', [26, 27, 31]);
    block(L, F, s0 - 0.16, s1 + 0.16, y0 - 0.16, y1 + 0.16, 0.05, out - 0.06);
  }
  if (what === 'led') {
    L.mat('led', [255, 255, 255], { base: y0, top: y1, seed: (SEED * 53) % 255 });
    return plate(L, F, s0, s1, y0, y1, out);
  }
  const w = s1 - s0,
    h = y1 - y0,
    n = Math.max(1, Math.round(w / c)),
    m = Math.max(1, Math.round(h / c)),
    f = PICTURES[what];
  L.mat('glow', [0, 0, 0]);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const k = (full ? 0.8 + 0.4 * rnd(i + SEED * 7, j) : 1) * 0.78;
      L.B.rgb = lin(f((((i + 0.5) / n) * w) / h, (j + 0.5) / m, i, j, w / h), k); // much quicker than L.mat for thousands of cells
      plate(L, F, s0 + (w * i) / n, s0 + (w * (i + 1)) / n, y0 + (h * j) / m, y0 + (h * (j + 1)) / m, out);
    }
}
// neon words on a dark panel, centred
function words(L, F, s0, s1, y0, y1, lines, o = {}) {
  const out = o.out ?? 0.75;
  L.mat('metal', [18, 18, 24]);
  block(L, F, s0 - 0.16, s1 + 0.16, y0 - 0.16, y1 + 0.16, 0.05, out - 0.06);
  for (const [s, y, h, c, r] of lines) {
    L.mat('glow', lin(c));
    L.text(s, F.at((s0 + s1 - L.textWidth(s, h)) / 2, out + 0.1, y), F.dir, h, r || h * 0.055);
  }
}

// ---------- One Times Square ----------
function tower(L) {
  const P = (k) => k.map((n) => L.local(ONE[n])),
    south = P(['SW', 'SE', 'E', 'W']),
    north = P(['W', 'E', 'NE', 'NW']);
  if (!L.far) L.mat('stone', [92, 94, 98]).foot(P(['SW', 'SE', 'E', 'NE', 'NW', 'W']));
  L.facade('glass', [78, 96, 112], { shop: true, seed: 31 });
  L.prism(south, 0, ROOF, { base: 0, roof: [58, 60, 64] });
  L.prism(north, 0, SHOULDER, { base: 0, roof: [58, 60, 64] });
}
function screens(L, full) {
  const N = face(L, ONE.NE, ONE.NW),
    E = face(L, ONE.SE, ONE.NE),
    W = face(L, ONE.NW, ONE.SW),
    S = face(L, ONE.SW, ONE.SE),
    c = full ? 0 : 4.6,
    a = -1.2,
    b = N.len + 1.2; // the stack is wider than the wall behind it
  SEED = 1;
  // north: one tall stack of screens
  L.mat('metal', [22, 23, 27]);
  block(L, N, a - 0.3, b + 0.3, 8.6, STACK + 0.6, 0.02, 1.1);
  const n = { out: 1.4, c: c || 0.45, full };
  screen(L, N, a, b, 9.4, 27.4, 'sunset', n);
  screen(L, N, a, b, 28.2, 41.8, 'led', n);
  if (full)
    words(
      L,
      N,
      a,
      b,
      42.6,
      49.6,
      [
        ['TIMES', 46.5, 1.95, [0.6, 0.42, 0.2]],
        ['SQUARE', 43.6, 1.6, [0.05, 0.4, 0.6]],
      ],
      { out: 1.4 },
    );
  screen(L, N, a, b, 50.4, 64.4, 'star', n);
  screen(L, N, a, b, 65.2, 78.6, 'stripes', n);
  screen(L, N, a, b, 79.4, STACK, 'burst', n);
  // Seventh Avenue and Broadway: billboards, with the glass showing between them
  const side = (F, flip, list) => {
    for (const [t0, t1, y0, y1, what] of list) {
      if (!full && y1 - y0 < 14) continue;
      const [s0, s1] = flip ? [F.len - t1, F.len - t0] : [t0, t1];
      screen(L, F, s0, s1, y0, y1, what, { c: c || 0.62, full });
    }
  };
  side(E, true, [
    [0.8, 13, 10, 33, 'waves'],
    [14.2, 31, 10, 21.6, 'led'],
    [14.2, 22.4, 22.8, 33, 'chevron'],
    [23.6, 31, 22.8, 33, 'tiles'],
    [32.2, 42.6, 10, 33, 'moons'],
    [0.8, 13, 34.4, 57, 'wheel'],
    [14.2, 21, 34.4, 48, 'led'],
    [0.8, 9.4, 58.4, 74, 'confetti'],
  ]);
  side(W, false, [
    [0.8, 11, 10, 30, 'argyle'],
    [12.2, 30, 10, 22.4, 'led'],
    [31.2, 41.6, 10, 28, 'rings'],
    [12.2, 20, 23.6, 38, 'bars'],
    [21.2, 30, 23.6, 34, 'chevron'],
    [0.8, 11, 31.4, 55, 'moons'],
    [12.2, 19, 39.4, 54, 'led'],
    [0.8, 8.6, 56.4, 73, 'tiles'],
  ]);
  side(S, false, [
    [1.4, 11, 10, 30, 'rings'],
    [12.2, 17.4, 10, 30, 'bars'],
    [1.4, 17.4, 31.4, 41, 'led'],
  ]);
  if (!full) return;
  // the name running down the tall end, on both avenues
  for (const [F, s] of [
    [E, 7],
    [W, W.len - 7],
  ]) {
    L.mat('metal', [18, 18, 24]);
    block(L, F, s - 1.9, s + 1.9, 41.4, 92.4, 0.05, 0.6);
    L.mat('glow', lin([0.55, 0.05, 0.07]));
    for (const e of [s - 1.75, s + 1.6]) block(L, F, e, e + 0.15, 41.7, 92.1, 0.6, 0.75);
    L.mat('glow', lin([0.55, 0.42, 0.24]));
    L.text('TIMES', F.at(s - 1, 0.75, 88.6), F.dir, 3, 0.17, { vertical: true });
    L.text('SQUARE', F.at(s - 1, 0.75, 64.8), F.dir, 3, 0.17, { vertical: true });
  }
}
// the news ticker round the building above the shops
function ticker(L) {
  const k = [ONE.SW, ONE.SE, ONE.NE, ONE.NW],
    say = ['HAPPY NEW YEAR', 'TIMES SQUARE  HAPPY NEW YEAR  2027', 'HAPPY 2027', '2027  HAPPY NEW YEAR  TIMES SQUARE'];
  k.forEach((a, i) => {
    const F = face(L, a, k[(i + 1) % 4]),
      h = i === 2 ? 0.8 : 1.15;
    L.mat('steel', [96, 98, 104]);
    block(L, F, -1, F.len + 1, 5.3, 5.6, 0, 1.5); // canopy
    L.mat('metal', [14, 14, 17]);
    block(L, F, -0.7, F.len + 0.7, 5.7, 8.3, 0, 0.85);
    L.mat('glow', lin([0.3, 0.03, 0.03]));
    block(L, F, -0.7, F.len + 0.7, 5.72, 5.84, 0.85, 0.92);
    block(L, F, -0.7, F.len + 0.7, 8.16, 8.28, 0.85, 0.92);
    L.mat('glow', lin([0.6, 0.27, 0.02]));
    L.text(say[i], F.at((F.len - L.textWidth(say[i], h)) / 2, 0.95, 7 - h / 2), F.dir, h, h * 0.065);
    // lamps under the canopy
    L.mat('glow', lin([0.3, 0.24, 0.16]));
    for (let s = 1; s < F.len; s += 3) block(L, F, s - 0.3, s + 0.3, 5.24, 5.3, 0.6, 1.1);
  });
}
// frame behind the top screens, the year, roof edges, the mast and the ball
function crown(L) {
  const N = face(L, ONE.NE, ONE.NW),
    E = face(L, ONE.SE, ONE.NE),
    W = face(L, ONE.NW, ONE.SW);
  L.mat('steel', [104, 108, 114]);
  const legs = [N.xy(0.3, -0.4), N.xy(N.len - 0.3, -0.4), W.xy(6.4, -0.5), E.xy(E.len - 6.4, -0.5)];
  for (const p of legs) L.beam([...p, SHOULDER], [...p, STACK], 0.18);
  for (let y = SHOULDER; y < STACK - 1; y += 5.5)
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ]) {
      L.beam([...legs[a], y + 5.5], [...legs[b], y + 5.5], 0.1);
      L.beam([...legs[a], y], [...legs[b], y + 5.5], 0.08);
    }
  // the year, standing on the stack
  const w = L.textWidth('2027', 3);
  L.mat('steel', [70, 72, 78]);
  block(L, N, -1.4, N.len + 1.4, STACK + 0.6, STACK + 0.9, -0.6, 1.3);
  L.mat('glow', lin([0.62, 0.5, 0.3]));
  L.text('2027', N.at((N.len - w) / 2, 0.8, STACK + 1.4), N.dir, 3, 0.24);
  // roof edges, a line of light and the plant on the roof
  const edge = (keys, y) =>
    keys.forEach((k, i) => {
      const F = face(L, ONE[k], ONE[keys[(i + 1) % keys.length]]);
      L.mat('metal', [150, 156, 164]);
      block(L, F, -0.1, F.len + 0.1, y - 0.3, y + 1.2, -0.35, 0.12);
      L.mat('glow', lin(hue(0.55 + i * 0.12), 0.34));
      plate(L, F, 0, F.len, y + 0.3, y + 0.75, 0.16);
    });
  edge(['SW', 'SE', 'E', 'W'], ROOF);
  edge(['W', 'E', 'NE', 'NW'], SHOULDER);
  const m = L.local(MAST);
  L.mat('concrete', [120, 122, 126]);
  L.box(m[0], m[1], 8, 7, ROOF, ROOF + 3.4);
  L.mat('metal', [130, 134, 140]);
  L.box(m[0] - 6.4, m[1] - 2, 3, 4, ROOF, ROOF + 2.2);
  L.cyl(m[0] - 6, m[1] + 3.6, 1.3, ROOF, ROOF + 2, 10);
  // mast: a braced foot, then a pole with rings of light
  const y0 = ROOF + 3.4;
  L.mat('steel', [176, 180, 188]);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + 0.785,
      q = [m[0] + Math.cos(a) * 2.6, m[1] + Math.sin(a) * 2.6];
    L.beam([...q, y0], [...m, y0 + 9], 0.13);
  }
  L.cyl(m[0], m[1], 3, y0, y0 + 0.35, 16);
  L.cyl(m[0], m[1], 0.42, y0, BALL, 10, 0.2);
  for (let y = y0 + 3, i = 0; y < BALL - 3; y += 2.2, i++) {
    L.mat('glow', lin(hue(i * 0.09), 0.8));
    L.cyl(m[0], m[1], 0.5, y, y + 0.35, 10, 0.5, false);
  }
  L.mat('steel', [176, 180, 188]);
  L.cyl(m[0], m[1], 0.9, BALL - 2.3, BALL - 1.75, 12, 1.2);
  L.rod([...m, BALL + 1.8], [...m, BALL + 3.6], 0.09, 6, 0.03);
  ball(L, m, BALL, 1.85);
}
// 320 triangles over a dim core. One in four uses the moving-screen material held to one spot of its
// picture, so it keeps changing colour at its own time; the others are steady sparkles
function ball(L, m, yc, R) {
  const g = (1 + Math.sqrt(5)) / 2,
    V = [
      [-1, g, 0],
      [1, g, 0],
      [-1, -g, 0],
      [1, -g, 0],
      [0, -1, g],
      [0, 1, g],
      [0, -1, -g],
      [0, 1, -g],
      [g, 0, -1],
      [g, 0, 1],
      [-g, 0, -1],
      [-g, 0, 1],
    ],
    T = '0b5 051 017 07a 0ab 159 5b4 ba2 a76 718 394 342 326 368 389 495 24b 62a 867 981',
    unit = (p) => p.map((v) => v / Math.hypot(...p)),
    B = L.B;
  let tris = T.split(' ').map((t) => [...t].map((k) => unit(V[parseInt(k, 16)])));
  for (let n = 0; n < 2; n++)
    tris = tris.flatMap(([a, b, c]) => {
      const [d, e, f] = [
        [a, b],
        [b, c],
        [c, a],
      ].map(([p, q]) => unit(p.map((v, i) => v + q[i])));
      return [
        [a, d, f],
        [d, b, e],
        [f, e, c],
        [d, e, f],
      ];
    });
  const put = (t, r, s) => {
    const c = [0, 1, 2].map((i) => (t[0][i] + t[1][i] + t[2][i]) / 3);
    return t.map((p) => p.map((v, i) => (c[i] + (v - c[i]) * s) * r)).map((p) => [m[0] + p[0], m[1] + p[2], yc + p[1]]);
  };
  // this order runs clockwise once y and z are swapped, so turn each triangle round
  // hues sweep round the ball in a spiral, so from the street it still reads as many colours and not as grey
  const tone = (t) =>
    (Math.atan2(t[0][2] + t[1][2] + t[2][2], t[0][0] + t[1][0] + t[2][0]) / 6.2832) * 2 + (t[0][1] + t[1][1] + t[2][1]) * 0.22;
  for (const t of tris) {
    const [a, b, c] = put(t, R - 0.07, 1);
    L.mat('glow', lin(hue(tone(t)), 0.16));
    L.tri(a, c, b);
  }
  tris.forEach((t, i) => {
    const [a, b, c] = put(t, R, 0.9),
      r = rnd(i, 5);
    if (r < 0.74) {
      L.mat('glow', lin(mix(hue(tone(t) + rnd(i, 8) * 0.12), [1, 1, 1], r < 0.07 ? 0.7 : 0.02), 0.4 + 0.6 * rnd(i, 2)));
      L.tri(a, c, b);
      return;
    }
    const y = (a[2] + b[2] + c[2]) / 3;
    L.mat('led', [255, 255, 255], { base: y - 5.4, top: y + 0.6, seed: Math.floor(rnd(i, 3) * 255) });
    B.grow(3, 3);
    B.len = 6;
    const s = B.nv,
      n = L.p([...[0, 1].map((k) => (a[k] + b[k] + c[k]) / 3 - m[k]), y - yc]).map((v) => v / R);
    for (const p of [a, c, b]) B.v(...L.p(p), 5.4, ...n);
    B.tri(s, s + 1, s + 2);
  });
}

// ---------- the red steps ----------
function steps(L) {
  const C = ['SW', 'SE', 'NE', 'NW'].map((k) => L.local(STEPS[k])),
    [sw, se, ne, nw] = C,
    D = 17.9, // foot to back
    N = 27,
    going = 0.6,
    rise = 0.18,
    H = N * rise,
    g = Math.max(...C.map((p) => L.ground(...p))) + 0.04,
    pt = (t, x, y) => [...mid(mid(sw, nw, t / D), mid(se, ne, t / D), x), g + y]; // t metres back, x 0..1 from west to east
  L.mat('stone', [112, 110, 108]).foot(C, g + 0.02);
  // treads and risers in glass panels, each a little different
  for (let i = 0; i < N; i++) {
    const t = i * going,
      y = i * rise,
      n = 9;
    for (let k = 0; k < n; k++) {
      const a = k / n + 0.002,
        b = (k + 1) / n - 0.002,
        v = 0.82 + 0.36 * rnd(i, k);
      L.mat('glow', lin([0.18, 0.004, 0.004], v));
      L.quad(pt(t, a, y), pt(t, b, y), pt(t, b, y + rise - 0.035), pt(t, a, y + rise - 0.035));
      L.mat('glow', lin([0.075, 0.001, 0.002], v));
      L.quad(pt(t + 0.05, a, y + rise), pt(t + 0.05, b, y + rise), pt(t + going, b, y + rise), pt(t + going, a, y + rise));
    }
    L.mat('glow', lin([0.28, 0.014, 0.01])); // bright front edge
    L.quad(pt(t, 0, y + rise - 0.035), pt(t, 1, y + rise - 0.035), pt(t, 1, y + rise), pt(t, 0, y + rise));
    L.quad(pt(t, 0, y + rise), pt(t, 1, y + rise), pt(t + 0.05, 1, y + rise), pt(t + 0.05, 0, y + rise));
  }
  const land = N * going;
  L.mat('glow', lin([0.09, 0.002, 0.003]));
  L.quad(pt(land, 0, H), pt(land, 1, H), pt(D, 1, H), pt(D, 0, H));
  // glass sides: a lit booth behind them, redder towards the steps
  for (const x of [0, 1]) {
    const e = x ? 1 : -1,
      q = (t, y, o = 0) => {
        const p = pt(t, x, y),
          c = pt(t, 0.5, y),
          l = Math.hypot(p[0] - c[0], p[1] - c[1]);
        return [p[0] + ((p[0] - c[0]) / l) * o, p[1] + ((p[1] - c[1]) / l) * o, p[2]];
      },
      wall = (t0, t1, a0, a1, b0, b1, o) => {
        const f = [q(t0, a0, o), q(t1, a1, o), q(t1, b1, o), q(t0, b0, o)];
        x ? L.quad(...f) : L.quad(f[1], f[0], f[3], f[2]);
      },
      under = (t) => Math.max(0, Math.min(N, t / going)) * rise;
    for (let k = 0; k < 12; k++) {
      const t0 = (k * D) / 12,
        t1 = ((k + 1) * D) / 12;
      for (let j = 0; j < 8; j++) {
        const f = (j + 0.5) / 8;
        L.mat('glow', lin(mix([0.03, 0.014, 0.009], [0.1, 0.004, 0.003], f), 0.8 + 0.4 * rnd(k, 3 + e)));
        wall(
          t0 + 0.05,
          t1 - 0.05,
          (under(t0) * j) / 8,
          (under(t1) * j) / 8,
          (under(t0) * (j + 1)) / 8,
          (under(t1) * (j + 1)) / 8,
          0,
        );
      }
      L.mat('steel', [150, 152, 156]);
      if (k) L.beam(q(t0, 0), q(t0, under(t0)), 0.05);
    }
    L.mat('glow', lin([0.2, 0.005, 0.005])); // the glass edge of the flight
    wall(0, land, 0, H - 0.02, rise + 0.02, H + 0.2, 0.05);
    wall(land, D, H - 0.02, H - 0.02, H + 0.2, H + 0.2, 0.05);
    L.mat('steel', [168, 170, 174]);
    for (let k = 0; k <= 10; k++) {
      const t = (k * D) / 10;
      L.beam(q(t, under(t), -0.08), q(t, under(t) + 1.15, -0.08), 0.025);
    }
    L.rod(q(0, 1.15, -0.08), q(land, H + 1.15, -0.08), 0.035, 6);
    L.rod(q(land, H + 1.15, -0.08), q(D, H + 1.15, -0.08), 0.035, 6);
    // TKTS on each side, near the tall end
    const F = x ? q(13.4, 2.5, 0.12) : q(17.1, 2.5, 0.12),
      G = x ? q(17.1, 2.5, 0.12) : q(13.4, 2.5, 0.12);
    L.mat('glow', lin([0.62, 0.52, 0.46]));
    L.text('TKTS', F, Math.atan2(G[1] - F[1], G[0] - F[0]), 1, 0.075);
  }
  // two handrails up the middle, and a rail along the back
  L.mat('steel', [168, 170, 174]);
  for (const x of [0.34, 0.67]) {
    for (let k = 0; k <= 6; k++) L.beam(pt((k * land) / 6, x, (k * H) / 6), pt((k * land) / 6, x, (k * H) / 6 + 0.95), 0.025);
    L.rod(pt(0, x, 0.95), pt(land, x, H + 0.95), 0.03, 6);
  }
  for (let k = 0; k <= 8; k++) L.beam(pt(D - 0.08, k / 8, H), pt(D - 0.08, k / 8, H + 1.15), 0.03);
  L.rod(pt(D - 0.08, 0, H + 1.15), pt(D - 0.08, 1, H + 1.15), 0.04, 6);
  L.rod(pt(D - 0.08, 0, H + 0.6), pt(D - 0.08, 1, H + 0.6), 0.02, 5);
  // the booth's own front on 47th Street: ticket windows under a red band with the name
  const F = face(L, STEPS.NE, STEPS.NW),
    y = (v) => g + v;
  L.mat('trim', [196, 194, 190]);
  plate(L, F, 0, F.len, y(-0.1), y(1), 0);
  L.mat('metal', [58, 20, 22]);
  plate(L, F, 0, F.len, y(1), y(H), 0);
  const n = 10;
  for (let i = 0; i < n; i++) {
    const s0 = (F.len * i) / n + 0.18,
      s1 = (F.len * (i + 1)) / n - 0.18;
    L.mat('glow', lin([0.075, 0.05, 0.03], 0.75 + 0.5 * rnd(i, 4)));
    plate(L, F, s0, s1, y(1.1), y(2.4), 0.05);
    L.mat('glow', lin([0.16, 0.12, 0.08]));
    plate(L, F, s0, s1, y(2.22), y(2.4), 0.09);
    if (rnd(i, 6) < 0.75) {
      // a clerk behind the glass
      const c = (s0 + s1) / 2 + (rnd(i, 7) - 0.5) * 0.4;
      L.mat('glow', lin([0.012, 0.009, 0.01]));
      L.slab(
        F.xy(c - 0.3, 0.08),
        F.xy(c + 0.3, 0.08),
        0,
        [
          [0, 1.1],
          [0.6, 1.1],
          [0.56, 1.5],
          [0.4, 1.6],
          [0.41, 1.85],
          [0.3, 1.94],
          [0.19, 1.85],
          [0.2, 1.6],
          [0.04, 1.5],
        ].map(([a, b]) => [a, y(b)]),
        [],
        { back: false },
      );
    }
    L.mat('trim', [210, 208, 204]);
    block(L, F, s0, s1, y(0.98), y(1.05), 0, 0.35);
    L.mat('glow', lin([0.45, 0.2, 0.02])); // a show board over each window
    plate(L, F, s0 + 0.1, s1 - 0.1, y(2.52), y(2.74), 0.05);
  }
  L.mat('steel', [150, 152, 156]);
  block(L, F, 0, F.len, y(2.86), y(2.98), 0, 1.1);
  L.mat('glow', lin([0.1, 0.003, 0.004]));
  plate(L, F, 0.1, F.len - 0.1, y(3.02), y(H - 0.05), 0.05);
  L.mat('glow', lin([0.42, 0.36, 0.32]));
  L.text('TKTS', F.at((F.len - (3 * 9 + 4) * 0.2167) / 2, 0.24, y(3.25)), F.dir, 1.3, 0.1, { space: 9 });
}
// Father Duffy in bronze before a granite Celtic cross, looking south down the square
function duffy(L) {
  const F = face(L, STEPS.SW, STEPS.SE), // runs west to east, seen from the south
    p = L.local(DUFFY),
    o = F.xy(0, 0),
    s = (p[0] - o[0]) * Math.cos(F.dir) + (p[1] - o[1]) * Math.sin(F.dir),
    d = (p[0] - o[0]) * Math.sin(F.dir) - (p[1] - o[1]) * Math.cos(F.dir),
    g = L.ground(...p),
    xy = (a, b) => F.xy(s + a, d + b), // a to the east, b to the south
    box = (a, b, w, l, y0, y1) => L.box(...xy(a, b), w, l, g + y0, g + y1, F.dir);
  L.mat('stone', [104, 110, 104], { flood: 0.5 });
  box(0, 0, 3, 2.7, -0.3, 0.22);
  box(0, 0, 2.3, 2.1, 0.22, 1.35);
  box(0, 0, 2.5, 2.3, 1.35, 1.5);
  // the cross: shaft, arms and ring
  const y = 4.35,
    A = xy(-1, -0.42),
    B = xy(1, -0.42);
  L.slab(
    A,
    B,
    0.4,
    [
      [0.68, 1.5],
      [1.32, 1.5],
      [1.24, y - 0.2],
      [1.85, y - 0.26],
      [1.85, y + 0.26],
      [1.24, y + 0.2],
      [1.27, y + 0.95],
      [0.73, y + 0.95],
      [0.76, y + 0.2],
      [0.15, y + 0.26],
      [0.15, y - 0.26],
      [0.76, y - 0.2],
    ].map(([a, b]) => [a, g + b]),
  );
  const ring = (r) => L.ring(1, g + y, r, 20);
  L.slab(xy(-1, -0.52), xy(1, -0.52), 0.2, ring(0.68), [ring(0.5)]);
  // the figure in a long coat, hands together
  const c = xy(0, 0.35),
    r = (rows, n) =>
      L.lathe(
        ...c,
        rows.map(([h, q]) => [g + 1.5 + h, q]),
        n,
      );
  L.mat('metal', [80, 66, 48], { flood: 0.5 });
  r(
    [
      [0, 0.4],
      [0.1, 0.38],
      [0.9, 0.31],
      [1.35, 0.33],
      [1.75, 0.37],
      [1.95, 0.27],
      [2.02, 0.11],
      [2.1, 0.11],
    ],
    12,
  );
  r(
    [
      [2.08, 0.1],
      [2.16, 0.15],
      [2.27, 0.165],
      [2.38, 0.13],
      [2.44, 0],
    ],
    10,
  );
  for (const e of [-1, 1]) {
    L.rod([...xy(0.35 * e, 0.35), g + 3.24], [...xy(0.4 * e, 0.5), g + 2.76], 0.105, 7, 0.09);
    L.rod([...xy(0.4 * e, 0.5), g + 2.76], [...xy(0.05 * e, 0.74), g + 2.8], 0.09, 7, 0.07);
  }
  box(0, 0.76, 0.2, 0.09, 2.7, 2.94); // his book
}

// ---------- coloured light on the wet streets ----------
function pools(L) {
  const at = (x, n, r, c, k = 1) =>
      L.light(
        ...L.local([x, n]),
        r,
        c.map((v) => v * k),
      ),
    warm = [1, 0.5, 0.25],
    pink = [1, 0.16, 0.5],
    blue = [0.16, 0.42, 1],
    teal = [0.1, 0.85, 0.8],
    red = [1, 0.07, 0.05],
    gold = [1, 0.66, 0.2];
  // round the tower
  const N = face(L, ONE.NE, ONE.NW),
    E = face(L, ONE.SE, ONE.NE),
    W = face(L, ONE.NW, ONE.SW),
    S = face(L, ONE.SW, ONE.SE);
  const by = (F, s, o, r, c, k) =>
    L.light(
      ...F.xy(s, o),
      r,
      c.map((v) => v * k),
    );
  by(N, 3, 7, 18, warm, 0.8);
  by(N, 0, 20, 24, pink, 0.7);
  by(N, 7, 34, 28, blue, 0.65);
  by(N, 2, 52, 30, pink, 0.5);
  by(E, 38, 7, 18, teal, 0.75);
  by(E, 26, 9, 20, blue, 0.7);
  by(E, 12, 8, 18, pink, 0.7);
  by(E, 2, 10, 18, gold, 0.6);
  by(W, 5, 7, 18, blue, 0.75);
  by(W, 18, 9, 20, gold, 0.65);
  by(W, 32, 8, 20, teal, 0.7);
  by(W, 41, 10, 18, pink, 0.6);
  by(S, 5, 8, 18, pink, 0.65);
  by(S, 15, 9, 18, teal, 0.6);
  // the bow-tie between the tower and the steps
  at(1166, 5214, 17, blue, 0.42);
  at(1184, 5234, 15, gold, 0.3);
  at(1176, 5256, 14, pink, 0.3);
  at(1196, 5268, 15, blue, 0.32);
  at(1190, 5292, 15, teal, 0.32);
  at(1212, 5304, 16, pink, 0.3);
  at(1208, 5334, 16, gold, 0.3);
  at(1232, 5342, 16, blue, 0.35);
  at(1226, 5374, 16, teal, 0.3);
  at(1248, 5388, 16, pink, 0.3);
  at(1242, 5466, 16, pink, 0.35);
  at(1238, 5444, 16, blue, 0.4);
  at(1248, 5422, 16, gold, 0.3);
  at(1291, 5444, 14, teal, 0.35);
  // the red steps
  at(1266, 5443, 15, red, 0.85);
  at(1259, 5458, 14, red, 0.6);
  at(1284, 5452, 14, red, 0.6);
  at(1262, 5432, 22, red, 0.4);
  at(1277, 5472, 13, warm, 0.7);
}
