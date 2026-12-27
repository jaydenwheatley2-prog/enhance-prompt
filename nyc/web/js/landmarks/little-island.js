// Little Island, the Whitney Museum and the southern High Line (Gansevoort Street to 20th Street).
// Heights are metres above sea level (ground: 0). M() turns map metres (x east, n north) into local [u, v].
const O = [-720, 3620];
const M = (x, n, y) => (y === undefined ? [x - O[0], n - O[1]] : [x - O[0], n - O[1], y]);
const lerp = (a, b, t) => a + (b - a) * t;
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const smooth = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
// distance from (x, n) to a polyline, and the height of the nearest point on it
const nearLine = (P, x, n) => {
  let d = 1e9,
    y = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, an, ay] = P[i],
      [bx, bn, by] = P[i + 1],
      ex = bx - ax,
      en = bn - an,
      t = Math.max(0, Math.min(1, ((x - ax) * ex + (n - an) * en) / (ex * ex + en * en || 1))),
      q = Math.hypot(x - ax - ex * t, n - an - en * t);
    if (q < d) ((d = q), (y = lerp(ay, by, t)));
  }
  return [d, y];
};
// one mesh with smooth normals. rows[j][i] = [u, v, y]; anticlockwise from outside when i runs right and j runs up
const mesh = (L, rows, shade) => {
  const B = L.B,
    m = rows.length,
    n = rows[0].length,
    s = B.nv,
    rgb = B.rgb;
  B.grow(m * n, (m - 1) * (n - 1) * 6);
  B.len = 1;
  const wrap = Math.hypot(rows[1][0][0] - rows[1][n - 1][0], rows[1][0][1] - rows[1][n - 1][1]) < 0.01;
  for (let j = 0; j < m; j++) {
    if (shade) B.rgb = rgb.map((c) => c * shade[j]);
    for (let i = 0; i < n; i++) {
      const p = rows[j][i],
        a = rows[j][i ? i - 1 : wrap ? n - 2 : 0],
        b = rows[j][i < n - 1 ? i + 1 : wrap ? 1 : i],
        c = rows[Math.max(0, j - 1)][i],
        d = rows[Math.min(m - 1, j + 1)][i],
        e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        f = [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
        N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        l = Math.hypot(...N) || 1;
      B.v(p[0], p[2], -p[1], i, N[0] / l, N[2] / l, -N[1] / l);
    }
  }
  for (let j = 0; j + 1 < m; j++)
    for (let i = 0; i + 1 < n; i++) {
      const k = s + j * n + i;
      B.tri(k, k + 1, k + n + 1);
      B.tri(k, k + n + 1, k + n);
    }
  B.rgb = rgb;
};
// a tree: trunk, a dark heart and a loose shell of leaves
const tree = (L, R, u, v, y, h, r, rgb, leaves = 22, bark = [66, 54, 44]) => {
  L.mat('wood', bark);
  L.rod([u, v, y - 0.4], [u + (R() - 0.5) * 0.5, v + (R() - 0.5) * 0.5, y + h * 0.6], 0.04 + r * 0.05, 3);
  L.mat('awning', rgb.map((c) => c * 0.62));
  const mid = y + h * 0.66,
    hv = h * 0.36;
  L.lathe(u, v, [[mid - hv * 0.9, 0.01], [mid - hv * 0.35, r * 0.78], [mid + hv * 0.35, r * 0.74], [mid + hv * 0.92, 0.01]], 6);
  for (let k = 0; k < leaves; k++) {
    const g = k * 2.39996 + R(),
      z = 1 - ((k + 0.5) / leaves) * 1.75,
      q = Math.sqrt(Math.max(0, 1 - z * z)),
      d = [Math.cos(g) * q, Math.sin(g) * q, z],
      s = r * (0.34 + 0.3 * R()),
      f = 0.86 + 0.26 * R(),
      p = [u + d[0] * r * f, v + d[1] * r * f, mid + d[2] * hv * f],
      w = R() * 6.28,
      hl = Math.hypot(d[0], d[1]) || 1,
      a = [-d[1] / hl, d[0] / hl, 0],
      b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]],
      at = (t) => [0, 1, 2].map((i) => p[i] + s * (Math.cos(t) * a[i] + Math.sin(t) * b[i]));
    L.B.rgb = rgb.map((c) => Math.min(255, c * (0.75 + 0.55 * R())));
    L.tri(at(w), at(w + 2.1), at(w + 4.2));
  }
};
const shrub = (L, R, u, v, y, r, rgb) => {
  L.mat('awning', rgb);
  L.lathe(u, v, [[y - 0.3, r * 0.85], [y + r * 0.5, r], [y + r * 1.15, 0.01]], 5);
  for (let k = 0; k < 5; k++) {
    const g = k * 1.257 + R();
    tuft(L, u + Math.cos(g) * r * 0.7, v + Math.sin(g) * r * 0.7, y + r * 0.35, r * 1.1, r, g + 1.57, rgb.map((c) => c * (0.8 + 0.6 * R())));
  }
};
// a spray of grass: one triangle seen from both sides
const tuft = (L, u, v, y, h, w, dir, rgb, lean = 0) => {
  const c = (Math.cos(dir) * w) / 2,
    s = (Math.sin(dir) * w) / 2,
    a = [u - c, v - s, y],
    b = [u + c, v + s, y],
    t = [u + lean * c - lean * s, v + lean * s + lean * c, y + h];
  L.B.rgb = rgb;
  L.tri(a, b, t);
  L.tri(b, a, t);
};

// ---------- Little Island ----------
const IC = [-896, 3557],
  IA = 1.06,
  ic = Math.cos(IA),
  is = Math.sin(IA);
// island axes: a up the avenues, b towards the river
const I = (a, b) => [IC[0] + a * ic - b * is - O[0], IC[1] + a * is + b * ic - O[1]];
const Iab = (x, n) => [(x - IC[0]) * ic + (n - IC[1]) * is, -(x - IC[0]) * is + (n - IC[1]) * ic];
const inorm = (a, b) => (Math.abs(a) ** 9 + Math.abs(b) ** 9) ** (1 / 9);
const STAGE = [13, 45];
const GATES = [Iab(-866.2, 3591.6), Iab(-860.4, 3514.6)];
// centre lines of the real paths: half width, then points
const WALKS = [
  [2, [-866, 3592], [-870, 3585], [-872, 3580], [-875, 3568], [-878, 3556], [-882, 3548], [-884.6, 3536], [-883, 3528], [-876, 3523], [-866, 3518], [-860, 3514.6]],
  [1.35, [-879, 3553], [-888, 3559], [-889, 3567], [-892, 3569.4], [-897, 3566], [-900, 3557.6], [-906, 3555.6], [-918, 3565], [-920, 3568.5], [-932, 3569.6], [-937.5, 3567], [-933, 3564.4], [-925, 3563], [-919, 3550], [-910.5, 3537], [-911, 3525], [-914.8, 3518.4], [-920.4, 3518], [-923.8, 3524], [-923, 3535], [-930, 3550], [-934, 3555.4], [-942, 3557], [-947.5, 3550], [-945, 3546], [-934.4, 3542], [-934, 3534], [-940.6, 3529.6], [-948.8, 3540.2], [-953, 3541.8], [-956.3, 3535]],
  [1.35, [-919.8, 3568.6], [-909, 3572], [-902.2, 3581.6], [-902.4, 3593.4], [-906.8, 3601], [-900.4, 3600.4], [-897.4, 3591], [-892, 3592], [-896, 3604], [-904, 3607.4], [-912.5, 3616]],
  [1.3, [-875.8, 3512.6], [-861, 3524], [-868, 3532], [-863, 3535], [-856, 3533.6], [-864.8, 3541], [-861, 3544.4], [-852, 3542], [-852.8, 3548.6], [-868, 3548], [-871.8, 3543], [-877.4, 3541]],
  [1.3, [-875.8, 3512.6], [-881.6, 3514.6], [-887, 3516.4], [-897.6, 3512.8], [-900, 3510], [-901.8, 3505]],
  [1.4, [-877.2, 3551], [-867, 3555], [-856.8, 3556.2], [-853.2, 3564], [-855.2, 3572.4], [-871.6, 3580], [-882.8, 3583.6], [-896.4, 3585], [-902, 3584.6]],
  [1.5, [-885, 3528], [-895.2, 3528.8], [-906, 3524], [-911, 3525]],
];
const PLAZA = Iab(-900, 3545);
// height of the park. The corners lift, the south-west one highest; the amphitheatre dips to the river
const land = (a, b) => {
  const hill = (p, q, h, w) => h * Math.exp(-((a - p) ** 2 + (b - q) ** 2) / (w * w));
  let y = 6 + hill(-46, 46, 13, 27) + hill(46, 46, 6.6, 25) + hill(46, -46, 4, 24) + hill(-46, -46, 5.2, 24);
  const pl = Math.hypot(a - PLAZA[0], b - PLAZA[1]);
  y = lerp(y, 7, Math.exp(-((pl / 14) ** 4)));
  const r = Math.hypot(a - STAGE[0], b - STAGE[1]),
    bowl = 4.9 + Math.max(0, Math.min(r, 24) - 8) * 0.32,
    out = Math.max(y, 10 - Math.max(0, r - 24) * 0.42);
  y = lerp(bowl, out, smooth(22, 29, r));
  for (const g of GATES) y = lerp(y, 5.85, Math.exp(-((a - g[0]) ** 2 + (b - g[1]) ** 2) / 90));
  return y;
};
// below zero on a path, above on a lawn
const lawn = (a, b) => {
  const [u, v] = I(a, b),
    x = u + O[0],
    n = v + O[1];
  let f = Math.min(Math.hypot(a - PLAZA[0], b - PLAZA[1]) - 9, Math.hypot(a - STAGE[0], b - STAGE[1]) - 8.5);
  for (const [w, ...P] of WALKS) f = Math.min(f, nearLine(P, x, n)[0] - w);
  return f;
};
const GREEN = [[86, 112, 50], [98, 120, 56], [78, 104, 52], [112, 122, 60], [126, 118, 62]];
const LEAF = [[86, 106, 48], [70, 96, 46], [118, 116, 48], [156, 104, 40], [140, 72, 38], [96, 112, 56], [172, 132, 52]];
function pots() {
  const P = [],
    R = rng(11);
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 11; i++) {
      const a = -44.1 + i * 8.4 + (j % 2 ? 4.2 : 0),
        b = -44 + j * 8,
        rim = !i || !j || i === 10 || j === 11;
      let y = land(a, b);
      if (rim) y += 0.35 + (R() - 0.5) * 0.7;
      else for (let k = 0; k < 6; k++) y = Math.min(y, land(a + 5 * Math.cos(k * 1.047), b + 5 * Math.sin(k * 1.047)) - 0.35);
      P.push({ a, b, y, rim, ph: R() * 6.28 });
    }
  return P;
}
const CORE = 30;
function island(L) {
  const R = rng(5);
  // still water in the shade under the park, over the flat land of the map
  const ringAt = (r, y) =>
    Array.from({ length: 41 }, (_, k) => {
      const t = (k / 40) * 6.28319,
        s = r / inorm(Math.cos(t), Math.sin(t)),
        a = Math.cos(t) * s,
        b = Math.sin(t) * s,
        q = I(a, b);
      return [q[0], q[1], typeof y === 'function' ? y(a, b, q) : y];
    });
  const wet = (a, b, q) => Math.max(0, L.ground(q[0], q[1])) + 0.14;
  L.mat('metal', [17, 25, 29]);
  mesh(L, [ringAt(51.5, -0.4), ringAt(50.5, wet), ringAt(44, wet), ringAt(37, wet), ringAt(CORE - 0.5, wet)]);
  L.mat('awning', [13, 16, 17]);
  mesh(L, [ringAt(CORE, -1), ringAt(CORE, (a, b) => land(a, b) - 1.6)]);
  // the tulips
  for (const p of pots()) {
    if (!p.rim && inorm(p.a, p.b) < CORE) continue;
    const c = I(p.a, p.b),
      n = p.rim ? 15 : 10,
      rows = p.rim
        ? [[-4.9, 0.5], [-3.7, 0.72], [-2.6, 1.75], [-1.5, 3.35], [-0.55, 4.6], [0.1, 5.05], [0.1, 4.78], [-0.4, 4.7]]
        : [[-4.9, 0.5], [-3.3, 0.95], [-1.5, 3.35], [0, 5]],
      drop = Math.min(0, p.y - 0.6 - 4.9); // low pots sit nearly on the water
    L.mat('concrete', [196, 190, 178], { flood: p.rim ? 0.16 : 0.05, tint: 'warm' });
    mesh(
      L,
      rows.map(([y, r], j) =>
        Array.from({ length: n + 1 }, (_, k) => {
          const t = p.ph + (k / n) * 6.28319,
            pet = p.rim ? [0, 1, 1][k % 3] : 1,
            q = r * (1 - (1 - pet) * 0.15 * Math.min(1, j / 3)),
            yy = p.y + y + (j > 3 && p.rim ? (pet ? 0.14 : -0.3) : 0);
          return [c[0] + Math.cos(t) * q, c[1] + Math.sin(t) * q, yy];
        }),
      ),
      p.rim ? [0.62, 0.62, 0.7, 0.82, 0.95, 1.02, 1, 0.7] : [0.4, 0.42, 0.5, 0.55],
    );
    L.mat('concrete', p.rim ? [128, 124, 116] : [82, 81, 78]);
    L.cyl(c[0], c[1], 0.5, -1.5, p.y - 4.85, p.rim ? 7 : 5, 0.5, false);
    if (p.rim) {
      const lowStage = Math.hypot(p.a - STAGE[0], p.b - STAGE[1]) < 10,
        g = GREEN[(R() * 5) | 0];
      L.mat(lowStage ? 'concrete' : 'awning', lowStage ? [150, 142, 128] : g);
      L.flat(L.ring(c[0], c[1], 4.75, 10, p.ph), p.y - 0.16, 'same');
      if (!lowStage)
        for (let k = 0; k < 2; k++) {
          const t = R() * 6.28,
            q = 1.5 + R() * 2.4;
          if (GATES.every((e) => Math.hypot(p.a - e[0], p.b - e[1]) > 7))
            shrub(L, R, c[0] + Math.cos(t) * q, c[1] + Math.sin(t) * q, p.y - 0.1, 0.6 + R() * 0.6, LEAF[(R() * 7) | 0]);
        }
    }
  }
  // lawns and winding paths: one surface, cut along the path edges
  const S = 2.45,
    K = 17,
    IN = 40.6,
    B = L.B,
    has = (i, j) => inorm((i + 0.5) * S, (j + 0.5) * S) < IN,
    memo = new Map(),
    pt = (i, j) => {
      const k = i * 100 + j;
      let q = memo.get(k);
      if (!q) memo.set(k, (q = [i * S, j * S, lawn(i * S, j * S)]));
      return q;
    },
    put = (P, rgb) => {
      B.rgb = rgb;
      B.grow(P.length, P.length * 3);
      const s = B.nv;
      for (const [a, b] of P) {
        const [u, v] = I(a, b),
          ga = land(a + 0.6, b) - land(a - 0.6, b),
          gb = land(a, b + 0.6) - land(a, b - 0.6),
          nu = -(ga * ic - gb * is) / 1.2,
          nv = -(ga * is + gb * ic) / 1.2,
          l = Math.hypot(nu, nv, 1);
        B.v(u, land(a, b), -v, 0, nu / l, 1 / l, -nv / l);
      }
      for (let i = 1; i + 1 < P.length; i++) B.tri(s, s + i, s + i + 1);
    };
  L.mat('awning', [100, 116, 54]);
  B.len = 1;
  const shade = (a, b) => {
    const w = Math.sin(a * 0.21 + b * 0.13) + Math.sin(b * 0.27 - a * 0.09 + 1.7),
      g = GREEN[w > 0.9 ? 4 : w > 0.35 ? 3 : w > -0.3 ? 1 : w > -1 ? 0 : 2],
      k = 0.93 + R() * 0.14;
    return g.map((c) => c * k);
  };
  const cut2 = (P, sg) => {
    const o = [];
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      if (p[2] * sg >= 0) o.push(p);
      if (p[2] * sg >= 0 !== q[2] * sg >= 0) {
        const t = p[2] / (p[2] - q[2]);
        o.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t), 0]);
      }
    });
    return o;
  };
  for (let i = -K; i < K; i++)
    for (let j = -K; j < K; j++) {
      if (!has(i, j)) continue;
      const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)],
        rs = Math.hypot((i + 0.5) * S - STAGE[0], (j + 0.5) * S - STAGE[1]);
      for (const T of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
        const g = cut2(T, 1),
          w = cut2(T, -1);
        if (g.length > 2) put(g, shade(...T[0]));
        if (w.length > 2) put(w, rs < 11 ? [150, 140, 122] : [178, 168, 148]);
      }
      // retaining edge where the lawn ends behind the outer pots
      const e = (a, b) => {
        const [p, r] = [I(a[0], a[1]), I(b[0], b[1])],
          ya = land(a[0], a[1]),
          yb = land(b[0], b[1]);
        B.rgb = [112, 100, 82];
        L.quad([...p, ya - 3.4], [...r, yb - 3.4], [...r, yb], [...p, ya]);
      };
      if (!has(i + 1, j)) e(q[1], q[2]);
      if (!has(i, j + 1)) e(q[2], q[3]);
      if (!has(i - 1, j)) e(q[3], q[0]);
      if (!has(i, j - 1)) e(q[0], q[1]);
    }
  // the amphitheatre: curved wooden benches looking over the stage to the river
  for (let k = 0; k < 8; k++) {
    const r = 9.6 + k * 1.7,
      y = 4.9 + (r - 8) * 0.32,
      N = 7 + (k >> 1),
      at = (t, q, h) => {
        const g = -Math.PI / 2 - 1.05 + 2.1 * t;
        return [...I(STAGE[0] + Math.cos(g) * q, STAGE[1] + Math.sin(g) * q), h];
      };
    for (let i = 0; i < N; i++) {
      if (i === N >> 1 && k % 2) continue;
      const a = i / N + 0.012,
        b = (i + 1) / N - 0.012;
      L.mat('wood', [150, 112, 74], { flood: 0.2 });
      L.quad(at(a, r, y + 0.56), at(b, r, y + 0.56), at(b, r + 0.62, y + 0.56), at(a, r + 0.62, y + 0.56));
      L.mat('concrete', [156, 148, 134]);
      L.quad(at(b, r, y - 0.2), at(a, r, y - 0.2), at(a, r, y + 0.5), at(b, r, y + 0.5));
    }
  }
  L.mat('wood', [142, 116, 86], { flood: 0.25 });
  L.flat(L.ring(...I(STAGE[0], STAGE[1] - 2.2), 6, 18), 5.03, 'same');
  // trees
  const T = [];
  for (let k = 0; k < 2600 && T.length < 62; k++) {
    const a = (R() - 0.5) * 84,
      b = (R() - 0.5) * 84,
      m = inorm(a, b),
      edge = Math.hypot(a, b) / 46;
    if (m > 41 || R() > edge * edge * 0.9 || lawn(a, b) < 1.1) continue;
    if (Math.hypot(a - STAGE[0], b - STAGE[1]) < 26 || T.some((t) => Math.hypot(t[0] - a, t[1] - b) < 4.6)) continue;
    T.push([a, b]);
    const h = 4.2 + R() * 4.2;
    tree(L, R, ...I(a, b), land(a, b), h, h * 0.31, LEAF[(R() * 7) | 0], 20);
  }
  // lamps along the paths
  for (const [, ...P] of WALKS)
    for (let i = 1; i < P.length; i += 2) {
      const [a, b] = Iab(...P[i]);
      if (inorm(a, b) > 40) continue;
      const q = I(a + 1.7, b + 0.6),
        y = land(a + 1.7, b + 0.6);
      L.mat('steel', [52, 52, 50]);
      L.rod([...q, y - 0.2], [...q, y + 3.1], 0.045, 3);
      L.mat('glow', [255, 196, 118]);
      L.box(q[0], q[1], 0.24, 0.24, y + 3.1, y + 3.24);
      L.light(q[0], q[1], 13, [0.95, 0.68, 0.38]);
      if (i % 4 === 1) L.bead(q[0], q[1], y + 3.2);
    }
  for (const t of [-0.8, 0, 0.8]) L.light(...I(STAGE[0] + t * 14, STAGE[1] - 8), 14, [1, 0.72, 0.42]);
  // gangways, wrapped round the raised paths of the map
  for (const P of GANG) {
    strand(L, P, { side: 'steel', deck: [150, 146, 138], low: 0.75 });
    let s = 4;
    for (let i = 0; i + 1 < P.length; i++) {
      const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]),
        [dx, dn] = [(P[i + 1][0] - P[i][0]) / l, (P[i + 1][1] - P[i][1]) / l];
      for (; s < l; s += 11) {
        const x = P[i][0] + dx * s,
          n = P[i][1] + dn * s,
          y = lerp(P[i][2], P[i + 1][2], s / l),
          q = M(x, n);
        if (L.ground(...q) > 0.6) continue;
        L.mat('concrete', [132, 128, 120]);
        for (const o of [-1, 1]) L.cyl(q[0] - dn * o, q[1] + dx * o, 0.32, -1.5, y - 1, 7, 0.32, false);
        L.box(q[0], q[1], 0.8, 3.1, y - 1.1, y - 0.7, Math.atan2(dn, dx), true);
        L.light(...q, 9, [0.8, 0.58, 0.34]);
      }
      s -= l;
    }
  }
  // the old Pier 54 arch at the south gangway
  const g = L.ground(...M(-803, 3483)),
    d = [0.49, 0.87],
    A = (o, y) => M(-803 + d[0] * o, 3483 + d[1] * o, g + y),
    arch = (r, y0) => Array.from({ length: 9 }, (_, k) => A(-Math.cos((k / 8) * Math.PI) * r, y0 + Math.sin((k / 8) * Math.PI) * r * 0.62));
  L.mat('steel', [112, 72, 50], { flood: 0.15 });
  const [up, lo] = [arch(5.6, 6.6), arch(4.7, 6.4)];
  for (const s of [-1, 1]) for (const o of [4.7, 5.6]) L.beam(A(o * s, -0.4), A(o * s, 6.6), 0.13);
  for (let k = 0; k < 8; k++) {
    L.beam(up[k], up[k + 1], 0.12);
    L.beam(lo[k], lo[k + 1], 0.1);
    if (k) L.beam(up[k], lo[k], 0.06);
  }
  L.beam(A(-5.6, 6.5), A(5.6, 6.5), 0.12);
}

// ---------- High Line ----------
// raised paths of the map, so that the walkway lies exactly where people can walk: [x, n, y]
const PATHS = [[[-696,3314,14.51], [-699,3314,14.5], [-699.2,3312,14.51], [-700.2,3294.8,14.16], [-700.4,3293,14.13], [-692.4,3292.6,14.43], [-693.2,3276.8,13.9], [-691.2,3276.6,13.94], [-691.6,3268.8,13.95]],
  [[-700.2,3294.8,14.16], [-703.4,3295,14.19], [-706,3295.2,14.18], [-706.2,3294.4,14.18]],
  [[-685.6,3376.4,13.82], [-687.6,3367.6,13.87], [-690.8,3347.8,14.31], [-691.2,3346,14.32], [-694.2,3346,14.31], [-695.2,3324.2,14.47], [-696,3314,14.51]],
  [[-654.8,3535.6,12.07], [-657.2,3519.6,12.03], [-659.8,3503.6,12.16], [-663,3500,12.1], [-665.4,3497,11.87], [-666.2,3492.4,11.95], [-667.8,3482.2,11.83]],
  [[-667.8,3482.2,11.83], [-669,3474.2,11.92], [-671.8,3457.8,12.03], [-674.6,3441.6,11.99], [-676.6,3437.4,12.04], [-677.2,3436,12.05], [-679.6,3429.4,12.39]],
  [[-667.8,3482.2,11.83], [-677.2,3469,11.84], [-679.4,3455.6,12.05], [-681.8,3442.2,12.29], [-682,3441,12.3], [-683.2,3433.6,12.35], [-679.6,3429.4,12.39]],
  [[-679.6,3429.4,12.39], [-672,3420,12.42], [-672.6,3415.6,12.7], [-673.2,3412,13.08], [-676.4,3391.6,13.56], [-681.2,3378,13.86], [-685.6,3376.4,13.82]],
  [[-679.6,3429.4,12.39], [-681.2,3420,12.67], [-681.4,3419.4,12.67]],
  [[-681.4,3419.4,12.67], [-684.6,3402,13.55], [-687.8,3384.6,13.84], [-685.6,3376.4,13.82]],
  [[-559.6,3906.4,12.12], [-564.8,3902.2,11.51], [-571.2,3890.6,11.02], [-577.6,3879,11], [-577.6,3870.6,11.57], [-583.6,3859.6,12.4], [-588.4,3851,12.87], [-588.8,3848.8,12.87], [-590.8,3841,12.92], [-588.8,3835.8,13.03], [-591.8,3829.4,12.71], [-588.8,3818.4,12.86], [-588,3807.2,12.92], [-587.2,3796,12.95], [-589.6,3792.4,12.96], [-588.4,3773.6,13.31], [-588.8,3769.6,13.73], [-588.4,3762.8,13.76], [-582.8,3749,14.09], [-582,3747,14.1], [-582,3728.4,14.05], [-582,3710,14.42], [-588,3706,14.39], [-592.8,3696.8,14.69]],
  [[-596.2,3798.2,11.12], [-596.2,3797.4,11.52], [-597.4,3797.4,11.51], [-597.8,3800.6,12.08], [-596.8,3800.8,12.49], [-596.6,3798.6,12.81]],
  [[-596.6,3798.6,12.81], [-592.6,3798.8,12.85], [-587.2,3796,12.95]],
  [[-660,3546.6,10.8], [-657.8,3559,12.91]],
  [[-669.2,3544.4,11.98], [-666.8,3543,11.97], [-665.2,3542.4,11.97], [-665.8,3537,12.14], [-654.8,3535.6,12.07]],
  [[-592.8,3696.8,14.69], [-594.8,3693,14.1], [-604.4,3675.6,10.78], [-614.2,3658.4,11.43], [-623.8,3641,14.7]],
  [[-623.8,3641,14.7], [-633.6,3623.6,14.69], [-643.4,3606.4,14.65], [-646.2,3600.6,14.66], [-648,3594.6,14.34], [-649.8,3587,14.32], [-651,3578.4,14], [-652.6,3570.4,13.58], [-655,3561.6,12.94], [-651.2,3560.4,12.97], [-653,3549,12.21], [-654.6,3537.4,12.13], [-654.8,3535.6,12.07]],
  [[-594.8,3693,14.1], [-602.8,3693.6,12.65], [-611.6,3677,9.76], [-620.2,3660.6,11.71], [-628.8,3644.2,14.67]],
  [[-628.8,3644.2,14.67], [-639.2,3625,14.67], [-649.6,3606,14.61], [-652.8,3598.4,14.58], [-654.8,3592.4,14.24], [-657.4,3577.6,13.9], [-660,3563,13.21], [-657.2,3562.2,12.93]],
  [[-559.6,3906.4,12.12], [-552.8,3918.4,13.11], [-546,3930,13.69], [-542.6,3939.6,13.36], [-542.2,3953,13.34], [-534,3967.6,13.67], [-526,3982.2,13.78], [-517.8,3997,13.8], [-508.8,4013,13.03], [-500,4029.2,11.17], [-491,4045.4,10.97]]];
const GANG = [[[-860.4,3514.6,5.7], [-843.8,3505.6,5.7], [-827.2,3496.4,5.3], [-810.8,3487.4,5.3]],
  [[-790,3578.4,5.7], [-805.8,3587.4,5.3], [-821.8,3596.2,3.3], [-837.8,3605,4], [-853.8,3614,4.3], [-860.2,3602.8,5.7], [-866.2,3591.6,5.7]],
  [[-810.8,3487.4,5.3], [-799,3480.6,3.3]],
  [[-790,3578.4,5.7], [-782.6,3574.6,4.3]]];
// columns: x, n, foot height, heading of the viaduct
const COLS = [[-701.3,3268.4,3.06,1.57,1], [-688.9,3268.4,3.3,1.57,1], [-701.3,3279.9,3.17,1.57,12.5], [-688.9,3279.9,3.3,1.57,12.5], [-701.3,3291.4,3.4,1.57,24], [-688.9,3291.4,3.42,1.57,24], [-701.3,3302.9,3.53,1.57,35.5], [-688.9,3302.9,3.58,1.57,35.5], [-701,3314,3.48,1.46,47], [-688.8,3314.8,3.54,1.46,47], [-699.2,3323.9,3.45,1.52,58.5], [-688.3,3327.8,3.48,1.52,58.5], [-698.6,3336.5,3.36,1.52,70], [-687.8,3338.1,3.4,1.52,70], [-697.7,3348.7,3.27,1.43,81.5], [-686.9,3348.8,3.32,1.43,81.5], [-696.3,3359.8,3.18,1.43,93], [-685,3360.5,3.25,1.43,93], [-695.3,3365.7,3.13,1.2,99], [-691.3,3383.6,3.11,1.31,118], [-675.6,3384.5,3.23,1.31,118], [-689.8,3392.9,8.17,1.4,127.5], [-673.3,3393.8,3.29,1.4,127.5], [-687.7,3405,8.24,1.41,139], [-671.6,3404.3,8.34,1.41,139], [-686,3417.6,8.34,1.57,150.5], [-670.7,3414.5,8.4,1.57,150.5], [-686.2,3430.7,8.37,1.63,162], [-670.6,3424.4,8.45,1.63,162], [-685,3439.6,8.3,1.46,173.5], [-672.3,3438.4,3.21,1.46,173.5], [-683.4,3450.6,3.25,1.41,185], [-670.6,3450.2,3.04,1.41,185], [-667,3468.9,1.98,1.38,202], [-678.8,3470.9,2.47,1.19,208], [-665.9,3474.8,1.68,1.19,208], [-672.9,3482.9,2.13,1.29,219.5], [-663.8,3484.4,1.56,1.29,219.5], [-670.6,3494.7,1.9,1.32,231], [-659.8,3494.7,1.25,1.32,231], [-669.2,3506.3,2.19,1.43,242.5], [-656,3505.5,1.37,1.43,242.5], [-667.7,3518.2,2.36,1.47,254], [-654.2,3516.4,2.03,1.47,254], [-667.1,3529.6,2.62,1.47,265.5], [-652.5,3527.8,2.49,1.47,265.5], [-667.5,3537.1,2.83,1.53,273], [-651.6,3535.3,2.74,1.53,273], [-648.3,3557.3,3.29,1.51,294], [-662,3566.7,3.17,1.42,304], [-648,3566.8,8.82,1.42,304], [-660.8,3573.6,8.66,1.42,311.5], [-646.8,3574.8,8.85,1.42,311.5], [-658.8,3584.9,8.68,1.39,323], [-644.9,3586.2,8.88,1.39,323], [-656,3596.4,8.74,1.2,334.5], [-642.3,3596.9,8.91,1.2,334.5], [-651.8,3607.8,8.8,1.2,346], [-638.1,3606.9,8.91,1.2,346], [-646,3618.4,8.83,1.08,357.5], [-633,3616.6,8.9,1.08,357.5], [-640.4,3629,8.85,1.08,369], [-627.8,3626.3,3.42,1.08,369], [-632.2,3644.2,3.35,1.08,386], [-620,3641.1,8.92,1.08,386], [-630.2,3649.3,8.85,1.16,392], [-617.2,3647,8.92,1.16,392], [-626.2,3657.8,8.89,1.11,401.5], [-612.9,3655.6,8.94,1.11,401.5], [-616.9,3675.3,3.46,1.06,420.5], [-611.8,3684.4,3.4,1.07,430.5], [-599.5,3680,8.97,1.07,430.5], [-608.2,3690.9,8.86,1.07,438], [-595.9,3686.5,8.94,1.07,438], [-601.3,3700.4,8.81,0.87,449.5], [-590.3,3696.2,3.41,0.87,449.5], [-590.6,3713.1,3.36,1.51,466.5], [-579.7,3709.7,3.44,1.51,466.5], [-589.9,3718.5,3.36,1.51,472.5], [-579.6,3716.4,3.42,1.51,472.5], [-588.7,3728.9,3.31,1.57,484], [-579.5,3728.9,3.36,1.57,484], [-589.1,3736.4,3.2,1.57,491.5], [-579.1,3736.4,3.25,1.57,491.5], [-579.2,3746.3,3.1,1.78,501.5], [-594.3,3799.5,2.83,1.58,555], [-583.6,3799.5,2.96,1.58,555], [-594.8,3814.5,2.76,1.65,570], [-595.7,3825.9,2.65,1.63,581.5], [-595.8,3833.9,2.57,1.49,589.5], [-585.3,3833.9,10.33,1.49,589.5], [-594.9,3843.4,2.47,1.49,599], [-584.8,3843.4,10.25,1.49,599], [-591.7,3855.7,2.48,1.27,610.5], [-581.9,3853.2,2.75,1.27,610.5], [-586.7,3865,2.64,1.03,620], [-577.2,3860.2,2.88,1.03,620], [-581.7,3879,2.94,1.23,635.5], [-571.4,3875.2,2.99,1.23,635.5], [-578.9,3887.3,3.17,1.07,645], [-567.3,3884.6,6.71,1.07,645], [-573.1,3897.8,3.46,1,656.5], [-562,3894.3,3.47,1,656.5], [-566.6,3908.5,3.31,1,668], [-556.1,3902.9,3.55,1,668], [-560.8,3918.3,6.6,1.05,679.5], [-550.4,3913,6.79,1.05,679.5], [-554.9,3927.7,6.59,1.05,691], [-544.8,3923.5,6.55,1.05,691], [-537.9,3940.2,4.31,1.21,708], [-547.2,3948.2,9.79,1.49,714], [-537.2,3945.8,10.14,1.49,714], [-543.6,3959.4,9.79,1.09,725.5], [-533.7,3956.1,9.95,1.09,725.5], [-538.3,3969.8,10.11,1.07,737], [-528.3,3965.9,9.26,1.07,737], [-532.8,3980.1,4.21,1.07,748.5], [-522.9,3975.9,3.06,1.07,748.5], [-527.2,3990.3,3.11,1.05,760], [-517.2,3985.8,3.04,1.05,760], [-521.5,4000.4,2.62,1.06,771.5], [-511.5,3995.6,2.99,1.06,771.5], [-515.8,4010.6,2.13,1.06,783], [-506,4005.5,2.64,1.06,783], [-510.3,4020.7,6.39,1.07,794.5], [-500.4,4015.5,6.55,1.07,794.5], [-504.8,4030.8,6.26,1.07,806], [-494.8,4025.6,6.4,1.07,806]];
// edges of the viaduct, south to north: west x, n, east x, n
const DECK = [
  [-702.2, 3267.4, -688, 3267.4], [-702.2, 3294.4, -688, 3294.4], [-702.2, 3312.5, -688, 3312.5], [-700.2, 3321, -687.6, 3326],
  [-699, 3346, -686.4, 3346], [-696.6, 3364, -683.4, 3365], [-693.6, 3376, -678.2, 3374], [-691.8, 3386, -673.6, 3388],
  [-689.6, 3400, -671.2, 3400], [-686.8, 3414, -669.9, 3412], [-687.2, 3430, -669.4, 3422], [-686.2, 3437, -671.6, 3436],
  [-685.4, 3444, -671, 3442], [-683.4, 3456, -668.6, 3457], [-681.2, 3468, -665.4, 3473], [-677.4, 3474.5, -664.6, 3478],
  [-673.9, 3482, -663.2, 3484], [-671.6, 3494, -659.2, 3494], [-670.4, 3504, -655.4, 3503.4], [-668.6, 3518, -653.4, 3516],
  [-668, 3530, -651.6, 3528], [-668.4, 3538, -650.6, 3536], [-667.6, 3543.5, -649.6, 3546], [-664, 3556, -647.4, 3557],
  [-663, 3566, -647.2, 3566], [-661, 3578, -645.2, 3580], [-658.2, 3593, -642.6, 3594], [-652.6, 3608, -637.2, 3607],
  [-642.4, 3627, -628, 3624], [-633, 3644.6, -619, 3641], [-630, 3652, -614.8, 3650], [-624.2, 3664, -609.2, 3661],
  [-613.6, 3683, -599.6, 3678], [-605.6, 3697.5, -591.6, 3692.5], [-599, 3703.5, -587.6, 3699], [-591.5, 3713, -578.8, 3709],
  [-589.5, 3728, -578.6, 3728], [-590.4, 3744, -577.8, 3744], [-594, 3760, -581, 3760], [-595, 3775, -582.2, 3775],
  [-595.4, 3794, -582.4, 3794], [-595, 3806, -583, 3806], [-596.2, 3820, -584, 3820], [-597, 3831, -584.6, 3831],
  [-595.6, 3845, -583.8, 3845], [-592.6, 3856, -581, 3853], [-586.6, 3867, -575.6, 3861], [-583.2, 3877, -571.8, 3872],
  [-580.6, 3886, -567.2, 3883], [-574, 3898, -561.2, 3894], [-567, 3909.5, -555, 3903], [-560, 3921.5, -548, 3915.5],
  [-552.5, 3933, -541, 3929], [-548.6, 3943, -536.6, 3941], [-547.6, 3953.5, -536, 3950], [-540, 3968.5, -528.4, 3964],
  [-532, 3983.5, -520.4, 3978.5], [-523.6, 3998.5, -512, 3993], [-514.4, 4015, -503, 4009], [-503, 4036, -491.4, 4030],
];
const HL_GREEN = [66, 92, 78];
const GRASS = [[172, 148, 92], [150, 132, 78], [120, 122, 66], [100, 112, 58], [150, 98, 60], [186, 162, 108], [92, 104, 56]];
const pathAt = (x, n, not) => {
  let d = 1e9,
    y = 13;
  for (const P of PATHS) {
    if (P === not) continue;
    const q = nearLine(P, x, n);
    if (q[0] < d) [d, y] = q;
  }
  return [d, y];
};
// openings in the deck on the east side: the Gansevoort stair, and the sunken seats over 10th Avenue
const cutEast = (n) => (n > 3294.4 && n < 3312.5 ? -694.6 : n > 3775 && n < 3794 ? -586.7 : null);
const inside = (n) => (n > 3640 && n < 3700) || (n > 3502 && n < 3536);
// a walkway along a raised path: long planks with something growing, or built, over each parapet
function strand(L, P, o) {
  const R = rng(((P[0][0] * -31 + P[0][1] * 17) | 0) + 9),
    N = P.map((_, i) => {
      const a = P[Math.max(0, i - 1)],
        c = P[Math.min(P.length - 1, i + 1)],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l];
    });
  let run = 6;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i],
      b = P[i + 1],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.05) continue;
    const at = (t, w, h) => {
      const x = lerp(a[0] + N[i][0] * w, b[0] + N[i + 1][0] * w, t),
        n = lerp(a[1] + N[i][1] * w, b[1] + N[i + 1][1] * w, t);
      return M(x, n, lerp(a[2], b[2], t) + h);
    };
    const K = Math.max(1, Math.round(len / (o.side === 'grass' ? 4 : 8)));
    if (o.side === 'grass') {
      L.mat('concrete', [58, 56, 52]);
      L.quad(at(0, 1.15, 0.055), at(0, -1.15, 0.055), at(1, -1.15, 0.055), at(1, 1.15, 0.055));
    }
    for (let k = 0; k < K; k++) {
      const t0 = k / K,
        t1 = (k + 1) / K,
        tm = (t0 + t1) / 2,
        [cx, cn] = [lerp(a[0], b[0], tm), lerp(a[1], b[1], tm)];
      const W = o.side === 'grass' ? [-1.12, -0.58, 0, 0.55, 1.12] : [-1.12, 1.12];
      for (let w = 0; w + 1 < W.length; w++) {
        const g = 0.9 + R() * 0.2,
          e = 0.03 / len;
        L.mat('concrete', (o.deck || [176, 170, 158]).map((c) => c * g), { flood: 0.22 });
        const s = W.length > 2 ? (R() - 0.5) * 0.25 * (t1 - t0) : 0,
          p0 = k ? t0 + s + e : t0,
          p1 = k < K - 1 ? t1 + s : t1;
        L.quad(at(p0, W[w] + 0.015, 0.095), at(p0, W[w + 1] - 0.015, 0.095), at(p1, W[w + 1] - 0.015, 0.095), at(p1, W[w] + 0.015, 0.095));
        // at() puts positive offsets on the left, so this quad faces down: turn it over
        const B = L.B,
          n = B.ni;
        for (const j of [n - 6, n - 3]) [B.I[j + 1], B.I[j + 2]] = [B.I[j + 2], B.I[j + 1]];
        for (let j = B.nv - 4; j < B.nv; j++) for (let c = 0; c < 3; c++) B.N[j * 4 + c] *= -1;
      }
      for (const sg of [-1, 1]) {
        const [mx, mn] = [cx + N[i][0] * sg * 1.28, cn + N[i][1] * sg * 1.28];
        let kind = o.side;
        if (kind === 'grass') {
          if (pathAt(mx, mn, P)[0] < 1.15) kind = 'wood';
          else if (inside(cn)) kind = 'steel';
        }
        const q = (w0, h0, w1, h1) =>
          sg > 0
            ? L.quad(at(t0, w0, h0), at(t1, w0, h0), at(t1, w1, h1), at(t0, w1, h1))
            : L.quad(at(t1, -w0, h0), at(t0, -w0, h0), at(t0, -w1, h1), at(t1, -w1, h1));
        const lowY = kind === 'grass' ? -0.5 : o.toGround ? -Math.max(0.6, lerp(a[2], b[2], tm) - L.ground(...M(cx, cn)) + 0.4) : -(o.low || 0.5);
        const g = GRASS[(R() * 7) | 0],
          col = kind === 'grass' ? g.map((c) => c * 0.62) : kind === 'wood' ? [138, 106, 74] : o.steel || [104, 110, 108];
        L.mat(kind === 'grass' ? 'awning' : kind === 'wood' ? 'wood' : 'metal', col, { flood: 0.12 });
        q(1.07, 0.06, 1.07, 1.16);
        // top and outer faces
        L.B.rgb = kind === 'grass' ? g.map((c) => c * 0.8) : col;
        q(1.07, 1.16, 1.5, 1.16);
        if (sg > 0) L.quad(at(t1, 1.5, lowY), at(t0, 1.5, lowY), at(t0, 1.5, 1.16), at(t1, 1.5, 1.16));
        else L.quad(at(t0, -1.5, lowY), at(t1, -1.5, lowY), at(t1, -1.5, 1.16), at(t0, -1.5, 1.16));
        if (kind === 'grass') {
          const m = len * (t1 - t0),
            c = Math.max(2, Math.round(m / 0.62));
          for (let j = 0; j < c; j++) {
            const t = lerp(t0, t1, (j + R()) / c),
              p = at(t, sg * (1.12 + R() * 0.34), 1.0);
            tuft(L, p[0], p[1], p[2], 0.35 + R() * 0.5, 0.75 + R() * 0.4, Math.atan2(b[1] - a[1], b[0] - a[0]) + (R() - 0.5) * 0.9, g.map((v) => v * (0.8 + R() * 0.4)), (R() - 0.5) * 1.2);
          }
        }
        if (o.side !== 'grass' || kind === 'wood') continue;
        L.mat('glow', [112, 74, 36]);
        q(1.05, 0.13, 1.05, 0.19);
      }
      // benches that peel up from the planks
      run += len / K;
      if (o.side === 'grass' && run > 15 && len / K > 3 && pathAt(cx, cn, P)[0] > 3.5) {
        run = 0;
        const s = R() < 0.5 ? 1 : -1,
          h = Math.atan2(b[1] - a[1], b[0] - a[0]),
          p = at(tm, 0.8 * s, 0);
        L.mat('wood', [152, 116, 80], { flood: 0.2 });
        L.box(p[0], p[1], 2.8, 0.48, p[2] + 0.36, p[2] + 0.5, h, true);
        L.mat('concrete', [150, 144, 134]);
        L.box(p[0] + Math.cos(h) * 1.1, p[1] + Math.sin(h) * 1.1, 0.3, 0.4, p[2], p[2] + 0.37, h);
        L.box(p[0] - Math.cos(h) * 1.1, p[1] - Math.sin(h) * 1.1, 0.3, 0.4, p[2], p[2] + 0.37, h);
      }
    }
  }
}
// west and east edges cut into short lengths: [u, v, y]
function edges(step) {
  const W = [],
    E = [];
  DECK.forEach((s, i) => {
    const t = DECK[i + 1],
      K = t ? Math.max(1, Math.round(Math.hypot(t[0] - s[0], t[1] - s[1]) / step)) : 1;
    for (let k = 0; k < K; k++) {
      const f = t ? k / K : 0,
        q = [0, 1, 2, 3].map((j) => (t ? lerp(s[j], t[j], f) : s[j]));
      W.push(M(q[0], q[1], pathAt(q[0], q[1])[1]));
      E.push(M(q[2], q[3], pathAt(q[2], q[3])[1]));
    }
  });
  for (const P of [W, E]) {
    const y = P.map((p) => p[2]);
    P.forEach((p, i) => (p[2] = ((y[i - 1] ?? y[i]) + y[i] * 2 + (y[i + 1] ?? y[i])) / 4));
  }
  return [W, E];
}
function highLine(L) {
  const R = rng(77),
    [W, E] = edges(7.5),
    n = W.length,
    up = (p, h) => [p[0], p[1], p[2] + h],
    out = (P, i, sg, d) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [P[i][0] - ((b[1] - a[1]) / l) * sg * d, P[i][1] + ((b[0] - a[0]) / l) * sg * d, P[i][2]];
    };
  const steel = (k = 1) => L.mat('metal', HL_GREEN.map((c) => c * k), { flood: 0.07 });
  let acc = 0;
  for (let i = 0; i + 1 < n; i++) {
    const nm = (W[i][1] + W[i + 1][1] + E[i][1] + E[i + 1][1]) / 4 + O[1],
      cx = cutEast(nm),
      F = cx === null ? [E[i], E[i + 1]] : [i, i + 1].map((k) => [cx - O[0], E[k][1], W[k][2]]);
    // planting soil and the underside
    L.mat('awning', [88, 80, 54]);
    L.quad(up(W[i], -0.28), up(F[0], -0.28), up(F[1], -0.28), up(W[i + 1], -0.28));
    steel(0.45);
    L.quad(up(W[i + 1], -1.1), up(F[1], -1.1), up(F[0], -1.1), up(W[i], -1.1));
    if (cx !== null) L.quad(up(F[0], -1.1), up(F[1], -1.1), up(F[1], -0.1), up(F[0], -0.1));
    for (const [P, sg] of [[W, 1], [E, -1]]) {
      // plate girder with flanges, stiffeners and a railing. (a, b) runs left to right seen from outside
      const [ia, ib] = sg > 0 ? [i + 1, i] : [i, i + 1],
        a = P[ia],
        b = P[ib],
        [a2, b2] = [out(P, ia, sg, 0.17), out(P, ib, sg, 0.17)];
      steel();
      L.quad(up(a, -1.25), up(b, -1.25), up(b, 0.2), up(a, 0.2));
      steel(1.12);
      L.quad(up(a2, 0.08), up(b2, 0.08), up(b2, 0.2), up(a2, 0.2));
      L.quad(up(a2, 0.2), up(b2, 0.2), up(b, 0.2), up(a, 0.2));
      L.quad(up(a2, -1.27), up(b2, -1.27), up(b2, -1.15), up(a2, -1.15));
      L.quad(up(a2, -1.15), up(b2, -1.15), up(b, -1.15), up(a, -1.15));
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        dx = (b[0] - a[0]) / l,
        dy = (b[1] - a[1]) / l,
        K = Math.max(1, Math.round(l / 2.5));
      steel(0.92);
      for (let k = 0; k < K; k++) {
        const t = (k + 0.5) / K,
          p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
          c = (s, d, h) => [p[0] + dx * s + dy * d, p[1] + dy * s - dx * d, p[2] + h];
        L.quad(c(-0.06, 0.13, -1.15), c(0.06, 0.13, -1.15), c(0.06, 0.13, 0.08), c(-0.06, 0.13, 0.08));
        L.quad(c(-0.06, 0, -1.15), c(-0.06, 0.13, -1.15), c(-0.06, 0.13, 0.08), c(-0.06, 0, 0.08));
        L.quad(c(0.06, 0.13, -1.15), c(0.06, 0, -1.15), c(0.06, 0, 0.08), c(0.06, 0.13, 0.08));
      }
      if (sg < 0 && cx !== null) L.quad(up(b, -1.25), up(a, -1.25), up(a, 0.2), up(b, 0.2));
      const y = Math.min(a[2], b[2]) + 0.2;
      L.mat('bars', [58, 72, 64], { base: y, top: y + 1 });
      L.quad(up(a, 0.2), up(b, 0.2), up(b, 1.26), up(a, 1.26));
      L.quad(up(b, 0.2), up(a, 0.2), up(a, 1.26), up(b, 1.26));
    }
    // plants, old rails and trees in the beds
    const at = (s, t, h) => [0, 1, 2].map((k) => lerp(lerp(W[i][k], F[0][k], s), lerp(W[i + 1][k], F[1][k], s), t) + (k === 2 ? h : 0)),
      free = (p, m) => pathAt(p[0] + O[0], p[1] + O[1])[0] > m,
      len = Math.hypot(W[i + 1][0] - W[i][0], W[i + 1][1] - W[i][1]),
      wide = Math.hypot(F[0][0] - W[i][0], F[0][1] - W[i][1]);
    if (!inside(nm)) {
      const sun = nm > 3570 && nm < 3604;
      L.mat('awning', GRASS[0]);
      for (let k = 0, c = Math.round((len * wide) / 5.2); k < c; k++) {
        const s = R();
        if (sun && s > 0.55) continue;
        const p = at(0.03 + s * 0.94, R(), -0.3);
        if (!free(p, 1.75)) continue;
        const g = GRASS[(R() * 7) | 0],
          h = 0.7 + R() * 0.8,
          d = R() * 3.14;
        tuft(L, p[0], p[1], p[2], h, h * 1.1, d, g, R() - 0.5);
        tuft(L, p[0], p[1], p[2], h * 0.9, h * 1.1, d + 1.4, g.map((v) => v * 0.8), R() - 0.5);
      }
      const wood = nm < 3366 ? 0.55 : nm > 3930 ? 0.55 : nm > 3700 && nm < 3760 ? 0.5 : 0.22;
      for (let k = 0; k < 5; k++) {
        if (R() > wood || sun) continue;
        const p = at(0.1 + R() * 0.8, R(), -0.3);
        if (!free(p, 2.1)) continue;
        const birch = nm < 3366,
          h = 3 + R() * 2.4;
        tree(L, R, p[0], p[1], p[2], h, h * 0.27, birch ? [[196, 160, 66], [164, 148, 66]][(R() * 2) | 0] : LEAF[(R() * 7) | 0], 13, birch ? [196, 190, 178] : undefined);
      }
      // two lengths of rail and their sleepers, kept from the railway
      const s0 = 0.16,
        s1 = s0 + 1.45 / wide;
      for (const [f, g] of [[0.02, 0.98]]) {
        const p = at((s0 + s1) / 2, 0.1, 0),
          q = at((s0 + s1) / 2, 0.9, 0);
        if (!free(p, 2.5) || !free(q, 2.5) || cx !== null) continue;
        L.mat('metal', [104, 74, 56]);
        for (const s of [s0, s1]) L.beam(at(s, f, -0.08), at(s, g, -0.08), 0.055);
        L.mat('wood', [78, 66, 54]);
        for (let k = 0; k < 5; k++) L.beam(at(s0 - 0.04, (k + 0.5) / 5, -0.2), at(s1 + 0.04, (k + 0.5) / 5, -0.2), 0.1);
      }
      // the sundeck between 14th and 15th Streets
      if (sun) {
        L.mat('wood', [146, 116, 84], { flood: 0.16 });
        const e = (t) => {
          const p = at(1, t, 0),
            [d] = pathAt(p[0] + O[0], p[1] + O[1]);
          return 1 - (d - 1.6) / wide;
        };
        L.quad(at(e(0), 0, 0.02), at(1, 0, 0.02), at(1, 1, 0.02), at(e(1), 1, 0.02));
        for (const t of [0.22, 0.72]) {
          const s = (e(t) + 1) / 2,
            p = at(s, t, 0),
            h = Math.atan2(F[0][1] - W[i][1], F[0][0] - W[i][0]) - 0.1;
          L.mat('wood', [168, 130, 90]);
          L.box(p[0], p[1], 2, 1.5, p[2] + 0.05, p[2] + 0.42, h);
          const c = (a, b, y) => [p[0] + Math.cos(h) * a - Math.sin(h) * b, p[1] + Math.sin(h) * a + Math.cos(h) * b, p[2] + y];
          L.quad(c(0.5, 0.75, 0.42), c(0.5, -0.75, 0.42), c(1.25, -0.75, 1.05), c(1.25, 0.75, 1.05));
          L.quad(c(0.5, -0.75, 0.42), c(0.5, 0.75, 0.42), c(1.25, 0.75, 1.05), c(1.25, -0.75, 1.05));
        }
      }
    }
    acc += len;
    if (acc > 21) {
      acc = 0;
      const p = at(0.5, 0.5, 1);
      L.light(p[0], p[1], 12, [0.85, 0.58, 0.3]);
      L.bead(p[0], p[1], p[2]);
    }
  }
  // the two ends
  for (const [a, b] of [[W[0], E[0]], [E[n - 1], W[n - 1]]]) {
    steel();
    L.quad(up(a, -1.25), up(b, -1.25), up(b, 0.2), up(a, 0.2));
  }
  const y = Math.min(W[0][2], E[0][2]) + 0.2;
  L.mat('bars', [58, 72, 64], { base: y, top: y + 1 });
  L.quad(up(W[0], 0.2), up(E[0], 0.2), up(E[0], 1.26), up(W[0], 1.26));
  L.quad(up(E[0], 0.2), up(W[0], 0.2), up(W[0], 1.26), up(E[0], 1.26));
  // columns and cross girders
  const bents = new Map();
  for (const [x, m, g, h, id] of COLS) {
    const q = M(x, m),
      top = pathAt(x, m)[1] - 1.2,
      d = 0.2;
    if (!bents.has(id)) bents.set(id, []);
    bents.get(id).push([q, top]);
    L.mat('concrete', [140, 136, 128]);
    if (g < 5) L.box(q[0], q[1], 0.95, 0.95, g - 0.4, g + 0.35, h);
    steel();
    L.prism(L.rect(q[0], q[1], d * 2, d * 1.3, h), g, top, { roof: false });
    for (const s of [-1, 1]) L.prism(L.rect(q[0] + Math.cos(h) * d * s, q[1] + Math.sin(h) * d * s, 0.07, d * 2.7, h), g, top, { roof: false });
    // knee braces along the girder
    for (const s of [-1, 1]) L.beam([q[0], q[1], top - 1.5], [q[0] + Math.cos(h) * 1.3 * s, q[1] + Math.sin(h) * 1.3 * s, top], 0.08);
  }
  steel(0.8);
  for (const [k, P] of bents) {
    const [w0, e0] = BENT(k),
      a = pathAt(w0[0], w0[1])[1],
      b = pathAt(e0[0], e0[1])[1],
      y = Math.min(a, b);
    if (!P.length) continue;
    const p = M(w0[0], w0[1]),
      q = M(e0[0], e0[1]);
    L.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) - 0.5, 0.3, y - 1.75, y - 1.05, Math.atan2(q[1] - p[1], q[0] - p[0]), true);
  }
  for (const P of PATHS) strand(L, P, { side: 'grass' });
  // Gansevoort Street stair, up through the cut in the deck
  strand(L, STAIR, { side: 'steel', steel: [70, 84, 78], deck: [112, 108, 100], toGround: true });
  L.mat('concrete', [160, 154, 144], { flood: 0.2 });
  for (let i = 0; i + 1 < STAIR.length - 1; i++) {
    const [a, b] = [STAIR[i], STAIR[i + 1]],
      K = Math.max(1, Math.round((b[2] - a[2]) / 0.17)),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      px = (-(b[1] - a[1]) / l) * 1.05,
      pn = ((b[0] - a[0]) / l) * 1.05;
    for (let k = 0; k < K; k++) {
      const p = (t, s, y) => M(lerp(a[0], b[0], t) + px * s, lerp(a[1], b[1], t) + pn * s, y),
        y0 = lerp(a[2], b[2], k / K),
        y1 = lerp(a[2], b[2], (k + 1) / K) + 0.12;
      L.quad(p(k / K, 1, y0), p(k / K, -1, y0), p(k / K, -1, y1), p(k / K, 1, y1));
      L.quad(p(k / K, 1, y1), p(k / K, -1, y1), p((k + 1) / K, -1, y1), p((k + 1) / K, 1, y1));
    }
  }
  // 10th Avenue Square: wooden seats stepping down to windows over the street
  for (let k = 0; k < 4; k++) {
    const x0 = -586.7 + k * 1.05,
      y = 12.95 - k * 0.4,
      A = (x, m, h) => M(x, m, h);
    L.mat('wood', [150, 114, 78], { flood: 0.25 });
    L.quad(A(x0, 3775.4, y), A(x0 + 1.05, 3775.4, y), A(x0 + 1.05, 3793.6, y), A(x0, 3793.6, y));
    L.quad(A(x0 + 1.05, 3775.4, y - 0.4), A(x0 + 1.05, 3793.6, y - 0.4), A(x0 + 1.05, 3793.6, y), A(x0 + 1.05, 3775.4, y));
  }
}
const STAIR = [[-693.2,3268,6.22], [-693.2,3269,6.51], [-693,3274,7.2], [-692.8,3279.6,8.22], [-692.2,3289.6,9.67], [-691.8,3297.2,11.23], [-691.6,3302.6,11.88], [-691.2,3311.4,13.25], [-691,3313.6,13.54], [-696,3314,14.51]];
const HLINE = DECK.map((s) => [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2]);
// both ends of the cross girder a distance s along the viaduct
const BENT = (s) => {
  for (let i = 0; i + 1 < DECK.length; i++) {
    const l = Math.hypot(HLINE[i + 1][0] - HLINE[i][0], HLINE[i + 1][1] - HLINE[i][1]);
    if (s <= l || i === DECK.length - 2) {
      const q = [0, 1, 2, 3].map((j) => lerp(DECK[i][j], DECK[i + 1][j], s / l));
      return [[q[0], q[1]], [q[2], q[3]], Math.atan2(HLINE[i + 1][1] - HLINE[i][1], HLINE[i + 1][0] - HLINE[i][0])];
    }
    s -= l;
  }
};

// ---------- Whitney Museum ----------
const WG = 2.9; // its ground floor
const PANEL = [150, 167, 181];
const MASS = [
  // west x, east x, bottom, top of each gallery floor; the east side steps back into terraces
  [-798.8, -716, 19, 26.4],
  [-798.8, -730, 26.4, 32],
  [-796.2, -739.5, 32, 37.4],
  [-796.2, -748, 37.4, 43],
];
const southN = (x) => 3273.5 - ((x + 798.8) / 82.8) * 3.6;
const box4 = (x0, x1, n1 = 3291.5, d = 0) => [M(x0, southN(x0) + d), M(x1, southN(x1) + d), M(x1 + 0.7, n1), M(x0 + 0.6, n1)];
function whitney(L) {
  const Y = (y) => y + WG;
  // steel panels: thin dark joints on a wall from a to b (left to right seen from outside)
  const joints = (a, b, y0, y1, step = 1.7) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l,
      c = (s, y) => [a[0] + dx * s + dy * 0.045, a[1] + dy * s - dx * 0.045, y];
    L.mat('metal', PANEL.map((v) => v * 0.6));
    for (let s = step; s < l - 0.4; s += step) L.quad(c(s, y0), c(s + 0.07, y0), c(s + 0.07, y1), c(s, y1));
    L.quad(c(0, y1 - 0.12), c(l, y1 - 0.12), c(l, y1), c(0, y1));
  };
  // a big window, a little proud of the wall, with a steel frame
  const win = (a, b, s0, s1, y0, y1) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l,
      c = (s, y, d) => [a[0] + dx * s + dy * d, a[1] + dy * s - dx * d, y];
    L.mat('metal', [62, 70, 76]);
    L.quad(c(s0 - 0.25, y0 - 0.25, 0.07), c(s1 + 0.25, y0 - 0.25, 0.07), c(s1 + 0.25, y1 + 0.25, 0.07), c(s0 - 0.25, y1 + 0.25, 0.07));
    L.facade('glass', [120, 140, 150], { seed: 40 + ((s0 * 7 + y0 * 3) | 0) });
    L.B.base = y0;
    L.B.top = y1;
    L.quad(c(s0, y0, 0.12), c(s1, y0, 0.12), c(s1, y1, 0.12), c(s0, y1, 0.12));
  };
  const skin = (k = 1) => L.mat('metal', PANEL.map((v) => v * k), { flood: 0.1, tint: 'cool' });
  const rail = (a, b, y) => {
    L.mat('bars', [96, 104, 110], { base: y, top: y + 1 });
    L.quad([...a, y], [...b, y], [...b, y + 1.05], [...a, y + 1.05]);
    L.quad([...b, y], [...a, y], [...a, y + 1.05], [...b, y + 1.05]);
  };
  // glass lobby under the overhang
  const lob = [M(-789, 3280), M(-722.5, 3276.6), M(-721.8, 3293), M(-789, 3295)];
  L.mat('concrete', [150, 148, 142]);
  L.foot(lob, Y(0));
  L.facade('glass', [128, 146, 154], { seed: 90 });
  L.prism(lob, Y(0), Y(6.8), { roof: false });
  L.mat('concrete', [176, 176, 172]);
  for (const x of [-794, -776, -757, -738, -720]) L.cyl(...M(x, southN(x) + 2.2), 0.36, WG - 0.6, Y(x < -737 ? 7 : 16), 8, 0.36, false);
  // floors 2 to 4, set in at the south-east, with a tilted soffit
  const low = box4(-797, -742, 3291.5, 0.4),
    wide = box4(-798.6, -738, 3291.5, 0.1);
  skin(0.94);
  L.prism(low, Y(6.8), Y(12), { roof: false, bottom: true });
  L.loft(low, Y(12), wide, Y(16.1), {});
  joints(low[0], low[1], Y(6.8), Y(12));
  win(low[0], low[1], 6, 22, Y(8), Y(11));
  win(low[0], low[1], 34, 50, Y(8), Y(11));
  // the south-east shoulder leans out to carry the long gallery
  const sh0 = box4(-742, -727, 3291.5, 5),
    sh1 = box4(-742, -716.4, 3291.5, 0.1);
  skin(0.88);
  L.prism(sh0, Y(6.8), Y(10), { roof: false, bottom: true });
  L.loft(sh0, Y(10), sh1, Y(16.1), {});
  // galleries and terraces
  MASS.forEach(([x0, x1, a, b], i) => {
    const y0 = a - (i ? 0 : 0),
      P = box4(x0, x1),
      [sw, se, ne] = P,
      nw = P[3];
    skin(1 - i * 0.02);
    L.prism(P, Y(y0 - 2.9), Y(b - 2.9), { roof: [126, 124, 118], bottom: !i });
    joints(sw, se, Y(y0 - 2.9), Y(b - 2.9));
    joints(nw, sw, Y(y0 - 2.9), Y(b - 2.9), 2.2);
    const w = Math.hypot(ne[0] - se[0], ne[1] - se[1]);
    win(se, ne, 1.5, w - (i ? 5.5 : 1.5), Y(y0 - 2.9 + (i ? 0.1 : 1)), Y(b - 2.9 - 1.1));
    // parapets of the terrace made by the roof of this floor
    if (i < 3) {
      const nx = MASS[i + 1][1],
        y = Y(b - 2.9),
        A = M(nx, southN(nx) + 0.12),
        B2 = M(x1 - 0.1, southN(x1) + 0.12),
        C = M(x1 + 0.55, 3291.4),
        D = M(nx + 0.7, 3291.4);
      rail(A, B2, y + 0.02);
      rail(B2, C, y + 0.02);
      rail(C, D, y + 0.02);
      L.mat('wood', [128, 118, 104], { flood: 0.25 });
      L.flat([M(nx + 0.7, southN(nx) + 0.8), M(x1 - 0.7, southN(x1) + 0.8), M(x1 - 0.3, 3290.6), M(nx + 0.9, 3290.6)], y + 0.05, 'same');
      // outside stair up to the next terrace
      const up = Y(MASS[i + 1][3] - 2.9),
        s = i === 1 ? 3288.6 : southN(x1) + 2.1,
        run = Math.min(9.2, x1 - nx - 1.2) + 0.4,
        f = M(nx + run, s),
        h = M(nx - 0.2, s),
        K = Math.round((up - y) / 0.3);
      L.mat('metal', [92, 98, 104], { flood: 0.12 });
      for (let k = 0; k < K; k++) {
        const t = (k + 0.5) / K;
        L.box(lerp(f[0], h[0], t), f[1], run / K + 0.05, 1.7, lerp(y, up, k / K) + 0.02, lerp(y, up, (k + 1) / K), 0, true);
      }
      for (const o of [-0.88, 0.88]) {
        L.beam([f[0], f[1] + o, y + 0.1], [h[0], h[1] + o, up], 0.13);
        L.beam([f[0], f[1] + o, y + 1.15], [h[0], h[1] + o, up + 1.05], 0.045);
        for (let k = 0; k <= 5; k++) L.beam([lerp(f[0], h[0], k / 5), f[1] + o, lerp(y, up, k / 5)], [lerp(f[0], h[0], k / 5), f[1] + o, lerp(y, up, k / 5) + 1.1], 0.03);
      }
      L.light(...M((nx + x1) / 2, 3281), 12, [0.7, 0.66, 0.6]);
      L.bead(...M(x1 - 1, 3281), y + 1);
    }
  });
  // the great west window over the river, and others cut into the south wall
  const W5 = box4(...MASS[0].slice(0, 2)),
    W6 = box4(...MASS[1].slice(0, 2)),
    W8 = box4(...MASS[3].slice(0, 2));
  win(W5[3], W5[0], 1.6, 15.8, Y(17), Y(22.4));
  win(W5[0], W5[1], 66, 80.6, Y(17), Y(22.2));
  win(W6[0], W6[1], 4, 13, Y(24.6), Y(28));
  win(W8[3], W8[0], 6, 15, Y(35.6), Y(39));
  win(W6[3], W6[0], 9, 16, Y(24.6), Y(28));
  // north side: the concrete spine, offices and studios
  L.mat('concrete', [166, 168, 168], { flood: 0.06, tint: 'cool' });
  L.prism([M(-788, 3288), M(-744, 3288), M(-744, 3297), M(-788, 3297)], Y(6), Y(44), { roof: [120, 120, 118] });
  const nb = [M(-798, 3291.4), M(-738.6, 3291.4), M(-738.4, 3310.4), M(-782.4, 3311.4), M(-797.8, 3289.4)];
  const nb2 = [M(-798.2, 3288.6), M(-738.8, 3291.4), M(-738.4, 3310.6), M(-782.2, 3311.4)];
  void nb;
  L.mat('concrete', [150, 148, 142]);
  L.foot(nb2, Y(0));
  L.facade('modern', PANEL.map((v) => v * 0.95), { seed: 33 });
  L.prism(nb2, Y(0), Y(29.1), { roof: [118, 118, 114] });
  skin(0.92);
  L.prism([M(-790, 3291), M(-752, 3291), M(-752, 3306), M(-783, 3307)], Y(29.1), Y(35), { roof: [120, 120, 116] });
  L.facade('blank', [128, 138, 146], { seed: 12 });
  L.prism([M(-786, 3284), M(-756, 3283), M(-756, 3300), M(-786, 3300)], Y(40), Y(47.6), { roof: [104, 106, 106] });
  L.mat('metal', [168, 176, 182]);
  for (const x of [-781, -776.5, -772, -762]) L.cyl(...M(x, 3303), 0.9, Y(34.9), Y(50.5), 10, 0.9);
  // sawtooth skylights over the top gallery
  for (let k = 0; k < 6; k++) {
    const x = -793 + k * 6.6,
      a = southN(x) + 1.6,
      y = Y(40.1);
    skin(0.96);
    L.quad(M(x + 5.6, a, y), M(x + 5.6, 3282.6, y), M(x, 3282.6, y + 2.3), M(x, a, y + 2.3));
    L.tri(M(x, a, y), M(x + 5.6, a, y), M(x, a, y + 2.3));
    L.tri(M(x + 5.6, 3282.6, y), M(x, 3282.6, y), M(x, 3282.6, y + 2.3));
    L.mat('glow', [44, 50, 54]);
    L.quad(M(x, 3282.6, y), M(x, a, y), M(x, a, y + 2.3), M(x, 3282.6, y + 2.3));
  }
  // its name by the door
  L.mat('glow', [150, 150, 146]);
  L.text('WHITNEY', [...M(-757, southN(-757) + 0.24), Y(6.9)], Math.atan2(-3.6, 82.8), 1.15, 0.05);
  for (const x of [-784, -768, -752, -736, -722]) L.light(...M(x, southN(x) + 1), 12, [0.95, 0.85, 0.68]);
}
// 456 West 19th Street stands beside the High Line; the map runs it across the tracks, so it is rebuilt clear of them
function neighbour(L) {
  const P = [M(-525.4, 3967), M(-499.8, 3952.6), M(-486, 3977.8), M(-511.4, 3991.7)];
  L.foot(P, 2.9);
  L.facade('industrial', [138, 84, 66], { shop: true, seed: 61 });
  L.prism(P, 2.9, 23, {});
}

landmark({
  name: 'Little Island and the High Line',
  at: O,
  yaw: 0,
  ground: 0,
  top: 50,
  look: 12,
  range: 1500,
  clear: [
    [[-752, 3290], [-740, 3290], [-740, 3302], [-752, 3302]], // the Whitney
    [[-518, 3970], [-507, 3970], [-507, 3982], [-518, 3982]], // the building the map lays across the High Line
    [[-862, 3572], [-846, 3572], [-846, 3586], [-862, 3586]], // two huts on Little Island
    [[-914, 3572], [-898, 3572], [-898, 3587], [-914, 3587]],
  ],
  build(L) {
    const n = () => L.B.ni / 3;
    island(L);
    const a = n();
    highLine(L);
    const b = n();
    whitney(L);
    neighbour(L);
    this.count = [a, b - a, n() - b];
  },
  far(L) {
    const R = 24,
      ring = (r, y) =>
        Array.from({ length: R + 1 }, (_, k) => {
          const t = (k / R) * 6.28319,
            s = r / inorm(Math.cos(t), Math.sin(t)),
            a = Math.cos(t) * s,
            b = Math.sin(t) * s;
          return [...I(a, b), y === null ? land(a * 0.92, b * 0.92) : y];
        });
    L.mat('concrete', [150, 146, 138]);
    const rim = ring(48, null);
    mesh(L, [ring(43, -1), rim.map((p) => [p[0], p[1], p[2] - 3.4])]);
    L.B.rgb = [190, 184, 172];
    mesh(L, [ring(43, null).map((p) => [p[0], p[1], p[2] - 3.4]), rim]);
    L.mat('awning', [96, 108, 54]);
    mesh(L, [rim, ring(36, null).map((p) => [p[0], p[1], p[2] + 2]), ring(18, null), ring(0.5, null)]);
    const [W, E] = edges(30);
    for (let i = 0; i + 1 < W.length; i++) {
      const q = (p, h) => [p[0], p[1], p[2] + h];
      L.mat('metal', HL_GREEN);
      L.quad(q(W[i + 1], -1.2), q(W[i], -1.2), q(W[i], 1), q(W[i + 1], 1));
      L.quad(q(E[i], -1.2), q(E[i + 1], -1.2), q(E[i + 1], 1), q(E[i], 1));
      L.mat('awning', [128, 120, 68]);
      L.quad(q(W[i], 0.9), q(E[i], 0.9), q(E[i + 1], 0.9), q(W[i + 1], 0.9));
    }
    L.mat('metal', PANEL);
    for (const [x0, x1, a, b] of MASS) L.prism(box4(x0, x1), a, b, { roof: [126, 124, 118] });
    L.prism(box4(-797, -735), WG - 1, 19, {});
    L.prism([M(-798, 3289), M(-738.8, 3291.4), M(-738.4, 3310.6), M(-782.2, 3311.4)], WG - 1, 32, { roof: [118, 118, 114] });
    L.prism([M(-786, 3284), M(-756, 3283), M(-756, 3300), M(-786, 3300)], 32, 50.5, { roof: [104, 106, 106] });
    neighbour(L);
  },
});
