// The 1962 Flight Center at JFK (Eero Saarinen), its two hotel wings and parked propliner, and the airport control tower.
// u runs from the entrance (-) to the apron (+), v to the north. The four roof shells meet over the origin.
const WHITE = [226, 224, 216],
  UNDER = [214, 210, 200],
  MAP = {
    hall: [[18839.4, -7103.8], [18839.2, -7099.6], [18835.2, -7089], [18829.4, -7079.2], [18824.8, -7072.8], [18807.2, -7060.8], [18789.2, -7043.2], [18779.8, -7037.2], [18769.2, -7033], [18760, -7031.6], [18749, -7033.8], [18764.6, -7054], [18771.6, -7066.6], [18777.8, -7082.2], [18781.4, -7085.8], [18781.6, -7091.6], [18772, -7107.6], [18777.8, -7115], [18784.4, -7122], [18785.2, -7126.4], [18782.6, -7130.6], [18779.4, -7147.6], [18774.6, -7161.8], [18763, -7183.2], [18771.2, -7185.2], [18782.8, -7180.4], [18799.6, -7175.8], [18811, -7174.8], [18825.2, -7164], [18834, -7154], [18819.4, -7143], [18828.4, -7134.2], [18835.4, -7121.2]],
    tubeS: [[18831.4, -7129.8], [18828.4, -7134.2], [18885.4, -7177.8], [18887.4, -7172.6]],
    tubeN: [[18868.2, -7037], [18822.4, -7070.8], [18826.2, -7075], [18870.8, -7041.6]],
    wingS: [[18810.4, -7186.6], [18791.2, -7193.2], [18794.8, -7209], [18803.2, -7207.2], [18812.2, -7204.4], [18821.6, -7199.4], [18840, -7186.6], [18848.8, -7178], [18860.4, -7162.4], [18857.6, -7160.2], [18859.2, -7158], [18856.4, -7155.8], [18854.8, -7158], [18847.2, -7152.2], [18841.2, -7161], [18835, -7168.6], [18827.4, -7175.8], [18819.4, -7181.6]],
    wingN: [[18795.8, -7009.4], [18774.4, -7005.6], [18759.4, -7005.4], [18760.4, -7022], [18768.8, -7021.4], [18785.6, -7023.4], [18802.4, -7029.2], [18818.6, -7038.8], [18825, -7044.6], [18836, -7056], [18843.4, -7050.8], [18845.6, -7053.6], [18848.6, -7051.4], [18846.4, -7048.6], [18849.2, -7046.6], [18835.2, -7031.6], [18826.4, -7024.2], [18816.6, -7018], [18806.4, -7013]],
  },
  TOWER = [18414.7, -7406.3];

const mix = (a, b, t) => a + (b - a) * t,
  mix3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t)),
  step01 = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

// A smooth curved surface: f(a, b) gives [u, v, y] for a, b in 0..1. It faces the da x db side, or the other with `flip`
function surf(L, f, na, nb, flip) {
  const B = L.B,
    g = [];
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nb; j++) g.push(f(i / na, j / nb));
  const at = (i, j) => g[i * (nb + 1) + j],
    d = (p, q) => [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    shut = (p, q) => Math.hypot(...d(p, q)) < 1e-4,
    loop = shut(at(na >> 1, 0), at(na >> 1, nb));
  B.grow((na + 1) * (nb + 1), na * nb * 6);
  B.len = 1;
  const s = B.nv;
  for (let i = 0; i <= na; i++)
    for (let j = 0; j <= nb; j++) {
      const p = at(i, j);
      // at a pole the row shrinks to a point, so take the direction round it from the next row
      const row = shut(at(i, 0), at(i, nb >> 1)) ? (i ? i - 1 : 1) : i,
        A = d(at(Math.max(0, i - 1), j), at(Math.min(na, i + 1), j)),
        C = loop ? d(at(row, j ? j - 1 : nb - 1), at(row, j < nb ? j + 1 : 1)) : d(at(row, Math.max(0, j - 1)), at(row, Math.min(nb, j + 1))),
        k = flip ? -1 : 1,
        n = [A[1] * C[2] - A[2] * C[1], A[2] * C[0] - A[0] * C[2], A[0] * C[1] - A[1] * C[0]],
        l = k / (Math.hypot(...n) || 1),
        w = L.p(p);
      B.v(w[0], w[1], w[2], 0, (n[0] * L.c - n[1] * L.s) * l, n[2] * l, -(n[0] * L.s + n[1] * L.c) * l);
    }
  for (let i = 0; i < na; i++)
    for (let j = 0; j < nb; j++) {
      const a = s + i * (nb + 1) + j,
        b = a + nb + 1;
      if (flip) (B.tri(a, b + 1, b), B.tri(a, a + 1, b + 1));
      else (B.tri(a, b, b + 1), B.tri(a, b + 1, a + 1));
    }
  return L;
}
// egg shape with half sizes a, b along u and v (turned by rot) and c upwards
function egg(L, u, v, y, a, b, c, rot = 0, n = 12, m = 8, y0 = 0, y1 = 1) {
  const co = Math.cos(rot),
    si = Math.sin(rot);
  return surf(L, (i, j) => {
    const e = (mix(y0, y1, i) - 0.5) * Math.PI,
      t = j * 2 * Math.PI,
      p = Math.cos(e) * Math.cos(t) * a,
      q = Math.cos(e) * Math.sin(t) * b;
    return [u + p * co - q * si, v + p * si + q * co, y + Math.sin(e) * c];
  }, m, n, true);
}

// ---------- the roof ----------
// piers, counter-clockwise from the back right. Every shell spans from one pier to the next
const PIER = [[17.5, -17], [17.5, 17], [-19, 16], [-19, -16]],
  TOP = 14.2, // height where the shells meet
  FOOT = 6.4, // height of the shell edges at the piers
  SHELL = [
    { tip: [33.5, 0], y: 10.8, hump: 1.7, bulge: 13, n: 2.4, m: 2.1, k: 2 }, // apron
    { tip: [-1.5, 48], y: 22.6, hump: 0.6, bulge: 27, n: 2.9, m: 2.3, k: 2.1 }, // north wing
    { tip: [-34, 0], y: 7.9, hump: 2.4, bulge: 7, n: 1.75, m: 1.7, k: 2.2 }, // the beak
    { tip: [-1.5, -48], y: 22.6, hump: 0.6, bulge: 27, n: 2.9, m: 2.3, k: 2.1 }, // south wing
  ].map((o, i) => {
    const gap = (K, d) => {
        const l = Math.hypot(...K);
        return [K[0] - (K[1] / l) * d, K[1] + (K[0] / l) * d];
      },
      a = gap(PIER[i], 0.75),
      b = gap(PIER[(i + 1) % 4], -0.75),
      mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      ax = [o.tip[0] - mid[0], o.tip[1] - mid[1]],
      l = Math.hypot(...ax),
      w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { ...o, a, b, ax, c0: [(ax[0] / l) * 0.7, (ax[1] / l) * 0.7], ac: [(b[0] - a[0]) / w, (b[1] - a[1]) / w] };
  });
const edgeY = (s) => TOP - (TOP - FOOT) * s ** 2.3;
// the shell's upper face: s from the centre (0) to the lip (1), t from pier to pier (-1..1)
function roof(o, s, t) {
  const q = Math.abs(t),
    f = 1 - q ** o.n,
    g = o.bulge * t * (1 - t * t),
    p = [0, 1].map((i) => mix(o.c0[i], (o.a[i] * (1 - t) + o.b[i] * (1 + t)) / 2 + o.ax[i] * f + o.ac[i] * g, s)),
    ridge = TOP + o.hump * Math.sin(Math.PI * s) + (o.y - TOP) * s ** o.k,
    e = edgeY(s);
  return [p[0], p[1], e + (ridge - e) * (1 - q ** o.m) + 0.3 * step01(0.95, 1, s) * (1 - q ** 6)];
}
const thick = (s) => 1.05 - 0.5 * s;
function under(o, s, t) {
  const h = 0.004,
    s1 = Math.max(0.02, s),
    p = roof(o, s, t),
    a = roof(o, s1 + h, t),
    b = roof(o, s1 - h, t),
    c = roof(o, s1, Math.min(1, t + h)),
    d = roof(o, s1, Math.max(-1, t - h)),
    A = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    C = [c[0] - d[0], c[1] - d[1], c[2] - d[2]],
    n = [A[1] * C[2] - A[2] * C[1], A[2] * C[0] - A[0] * C[2], A[0] * C[1] - A[1] * C[0]],
    l = thick(s) / Math.hypot(...n);
  return [p[0] - n[0] * l, p[1] - n[1] * l, p[2] - n[2] * l];
}
// a rounded rim from the upper to the lower face, along one edge of a shell
const rim = (o, st) => (i, j) => {
  const [s, t, out] = st(i),
    a = roof(o, s, t),
    b = under(o, s, t),
    r = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2,
    g = Math.PI * j,
    k = Math.sin(g) * r * 0.7;
  return [0, 1, 2].map((x) => mix(a[x], b[x], (1 - Math.cos(g)) / 2) + (out[x] || 0) * k);
};
function shells(L) {
  SHELL.forEach((o, i) => {
    const big = i % 2,
      nt = big ? 40 : 26,
      ns = big ? 20 : 14,
      S = (a) => 0.03 + a * 0.97;
    L.mat('awning', WHITE, { flood: 0.1 });
    surf(L, (a, b) => roof(o, S(a), b * 2 - 1), ns, nt);
    L.mat('awning', UNDER, { flood: 0.34 });
    surf(L, (a, b) => under(o, S(a), b * 2 - 1), ns, nt, true);
    L.mat('awning', WHITE, { flood: 0.16 });
    const lip = (a) => {
      const t = a * 2 - 1,
        p = roof(o, 1, Math.min(1, t + 0.01)),
        q = roof(o, 1, Math.max(-1, t - 0.01)),
        l = Math.hypot(p[0] - q[0], p[1] - q[1]);
      return [1, t, [(p[1] - q[1]) / l, -(p[0] - q[0]) / l]];
    };
    surf(L, rim(o, lip), nt, 5, true);
    for (const e of [-1, 1]) {
      const K = e < 0 ? o.a : o.b,
        l = Math.hypot(...K);
      surf(L, rim(o, (a) => [S(a), e, [(-K[1] / l) * e, (K[0] / l) * e]]), ns, 4, e > 0);
    }
  });
  // glazed slits between the shells, with thin bars across
  SHELL.forEach((o, i) => {
    const q = SHELL[(i + 1) % 4],
      A = (s) => roof(o, s, 1),
      C = (s) => roof(q, s, -1),
      low = (p) => [p[0], p[1], p[2] - 0.35];
    L.mat('glow', [74, 60, 42]);
    for (let k = 0; k < 9; k++) {
      const a = 0.05 + k * 0.1,
        b = a + 0.1;
      L.quad(low(A(a)), low(A(b)), low(C(b)), low(C(a)));
    }
    L.mat('metal', [70, 70, 68]);
    for (let k = 1; k < 18; k++) L.beam(low(A(k * 0.052 + 0.03)), low(C(k * 0.052 + 0.03)), 0.05);
  });
  L.mat('awning', WHITE, { flood: 0.2 });
  L.lathe(0, 0, [[TOP - 2.1, 0], [TOP - 1.7, 1.2], [TOP - 0.9, 1.7], [TOP, 1.75], [TOP + 0.22, 1.35], [TOP + 0.3, 0]], 24);
}
// Y-shaped piers: one foot, two arms that run up into the edges of the shells on either side
function piers(L) {
  L.mat('awning', WHITE, { flood: 0.22 });
  PIER.forEach((K, i) => {
    const l = Math.hypot(...K),
      r = [K[0] / l, K[1] / l],
      e = [-r[1], r[0]];
    for (const d of [-1, 1]) {
      const o = SHELL[d > 0 ? i : (i + 3) % 4],
        T = (s, t) => under(o, s, -d * t),
        lip = T(0.97, 0.9),
        in_ = T(0.84, 0.97),
        end = [(lip[0] + in_[0]) / 2, (lip[1] + in_[1]) / 2, (lip[2] + in_[2]) / 2 + 0.5],
        P = [
          [r[0] * (l + 1.2), r[1] * (l + 1.2), -0.3],
          [r[0] * (l + 0.9) + e[0] * d * 0.12, r[1] * (l + 0.9) + e[1] * d * 0.12, 1.6],
          [r[0] * (l + 0.2) + e[0] * d * 0.7, r[1] * (l + 0.2) + e[1] * d * 0.7, 3.6],
          end,
        ],
        W = [[1.75, 0.95], [1.35, 0.72], [1.5, 0.72], [2.3, 0.62]];
      const bez = (Q, t) => Q[0].map((_, x) => (1 - t) ** 3 * Q[0][x] + 3 * t * (1 - t) ** 2 * Q[1][x] + 3 * t * t * (1 - t) * Q[2][x] + t ** 3 * Q[3][x]);
      surf(L, (a, b) => {
        const c = bez(P, a),
          w = bez(W, a),
          g = b * 2 * Math.PI,
          x = Math.cos(g) * w[0],
          z = Math.sin(g) * w[1];
        return [c[0] + r[0] * x + e[0] * z, c[1] + r[1] * x + e[1] * z, c[2] - x * 0.35 * a];
      }, 10, 14, true);
    }
  });
}
// leaning glass walls under the lips: the panes are left open so the lit hall shows through the mullions
const GLASS = [0.7, 0.8];
function glass(L) {
  for (const o of SHELL) {
    const base = (t) => {
        const p = roof(o, GLASS[0], t);
        return [p[0], p[1], 0.6];
      },
      top = (t) => under(o, GLASS[1], t),
      N = 240,
      stops = [-0.985];
    // even spacing along the curve
    let run = 0,
      last = base(-0.985),
      len = 0;
    for (let k = 1; k <= N; k++) {
      const p = base(-0.985 + (1.97 * k) / N);
      len += Math.hypot(p[0] - last[0], p[1] - last[1]);
      last = p;
    }
    const n = Math.round(len / 1.7);
    last = base(-0.985);
    for (let k = 1; k <= N; k++) {
      const t = -0.985 + (1.97 * k) / N,
        p = base(t);
      run += Math.hypot(p[0] - last[0], p[1] - last[1]);
      last = p;
      if (run >= (len / n) * stops.length - 1e-6) stops.push(t);
    }
    L.mat('cable', [58, 58, 56]);
    stops.forEach((t, k) => {
      const a = base(t),
        b = top(t);
      L.beam(a, b, 0.055);
      if (!k) return;
      const c = base(stops[k - 1]),
        d = top(stops[k - 1]);
      for (const y of [3.2, 6.2, 10, 14.2]) {
        const f = (y - a[2]) / (b[2] - a[2]),
          g = (y - c[2]) / (d[2] - c[2]);
        if (f < 0.97 && g < 0.97) L.beam(mix3(c, d, g), mix3(a, b, f), 0.035);
      }
    });
    L.mat('awning', WHITE, { flood: 0.15 });
    surf(L, (a, b) => {
      const t = -1 + 2 * a,
        p = roof(o, GLASS[0] + 0.012, t),
        q = roof(o, GLASS[0] - 0.012, t);
      return [[p[0], p[1], -0.3], [p[0], p[1], 0.62], [q[0], q[1], 0.62], [q[0], q[1], 0.2]][Math.round(b * 3)];
    }, 24, 3, true);
  }
}
function interior(L) {
  const floor = [];
  for (const o of SHELL) for (let k = 0; k <= 12; k++) floor.push(roof(o, GLASS[0], -1 + k / 6).slice(0, 2));
  L.mat('awning', [186, 180, 168], { flood: 0.34 });
  L.flat(floor, 0.35, 'same');
  // balconies on both sides and the bridge between them
  L.mat('awning', [220, 216, 206], { flood: 0.36 });
  for (const d of [-1, 1]) {
    surf(L, (a, b) => {
      const x = mix(-15, 15, a),
        e = d * (15.5 + 2.4 * Math.cos((a - 0.5) * Math.PI)) - d * 4;
      return [[x, e + d * 3, 4.1], [x, e, 4.4], [x, e - d * 0.35, 5.1], [x, e, 5.9], [x, e + d * 0.22, 5.9], [x, e + d * 0.3, 4.95], [x, d * 27, 4.95]][Math.round(b * 6)];
    }, 14, 6, d < 0);
  }
  L.box(-1, 0, 3.4, 24, 4.3, 4.95, 0, true);
  for (const x of [-2.6, 0.6]) L.box(x, 0, 0.16, 24, 4.95, 5.9);
  // stairs from the entrance, and the curved information desk with its hood
  L.stairs([-14, 0], [-4, 0], 5, 0.35, 2.3, 10);
  for (const d of [-1, 1]) L.stairs([-4, d * 5], [-1.5, d * 11], 2.4, 2.3, 4.9, 10);
  L.box(-3, 0, 3, 14, 0.35, 2.3);
  egg(L, -19.5, -8, 0.4, 2.6, 1.3, 1.1, 0.5);
  egg(L, -20.5, -8.4, 2.9, 1.7, 0.7, 0.55, 0.5);
  L.rod([-19.4, -7.8, 0.6], [-20.4, -8.3, 2.7], 0.22, 6, 0.4);
  // the red lounge that looks out over the apron
  L.mat('awning', [168, 34, 30], { flood: 0.5 });
  L.flat(L.ring(13, 0, 7.4, 28), 0.42, 'same');
  L.lathe(13, 0, [[0.4, 6.2], [0.9, 6.2], [0.92, 7], [1.35, 7.1], [1.38, 7.35], [0.4, 7.4]], 28, { arc: [0.5, 5.78] });
  L.lathe(13, 0, [[0.4, 2.4], [0.85, 2.4], [0.88, 1.5], [0.4, 1.4]], 18);
  for (const d of [-1, 1]) L.box(4, d * 30, 7, 2, 4.95, 5.5);
  // hanging globe clock and the lamps
  L.mat('glow', [255, 216, 160]);
  L.ball(-1, 0, 9.6, 0.55, 12);
  for (const [u, v] of [[-14, 13], [-14, -13], [8, 13], [8, -13], [-20, 0], [21, 0]]) L.ball(u, v, 3.4, 0.16, 8);
  L.mat('cable', [60, 60, 60]);
  L.rod([-1, 0, 10], [-0.3, 0, TOP - 1.9], 0.04, 4);
}

// ---------- the low arms, the way in and the tubes to the gates ----------
const ARM = {
  front: [[-19.5, 17], [-25, 25], [-29.9, 40.7], [-35.7, 53.9], [-41.4, 64.1], [-49, 75]],
  back: [[21, 17], [20.4, 32], [6.1, 43.3], [-9, 61], [-24, 72.2], [-42.7, 77]],
};
const along = (P, t) => {
  const x = Math.min(P.length - 1.0001, Math.max(0, t * (P.length - 1))),
    i = x | 0,
    f = x - i,
    g = (k) => P[Math.max(0, Math.min(P.length - 1, k))],
    [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
  return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3));
};
function arms(L, n = 22) {
  for (const d of [1, -1]) {
    const F = (t) => along(ARM.front, t),
      K = (t) => along(ARM.back, t),
      at = (t, w, y) => {
        const a = F(t),
          b = K(t),
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          s = w >= 0 ? w / l : 1 + w / l;
        return [mix(a[0], b[0], s), d * mix(a[1], b[1], s), y];
      },
      deep = (t) => Math.hypot(K(t)[0] - F(t)[0], K(t)[1] - F(t)[1]),
      h = (t) => 4.9 - 1.1 * t * t;
    // roof with a rounded edge, falling gently to the tip
    const row = [[0.5, -1.5], [0.12, -1.35], [0, -0.8], [0.15, -0.25], [0.6, 0], [3, 0.22]];
    L.mat('awning', WHITE, { flood: 0.13 });
    surf(L, (a, b) => {
      const k = Math.round(b * 11),
        q = row[k < 6 ? k : 11 - k],
        w = Math.min(q[0], deep(a) * 0.3 * (q[0] / 3));
      return at(a, k < 6 ? w : -w - 1e-6, h(a) + q[1]);
    }, n, 11, d < 0);
    // glass front and back, white end
    L.facade('glass', [120, 126, 124], { shop: true, seed: 3 });
    const wall = [];
    for (let k = 0; k <= 12; k++) wall.push(at(k / 12, 0.95, 0).slice(0, 2));
    for (let k = 12; k >= 0; k--) wall.push(at(k / 12, -0.95, 0).slice(0, 2));
    L.prism(wall, -0.2, 3.7, { roof: false, base: 0, top: 4.3 });
    L.mat('awning', WHITE, { flood: 0.2 });
    const e = at(0.99, 0.2, 0),
      g = at(0.99, -0.2, 0);
    L.beam([e[0], e[1], 1.5], [g[0], g[1], 1.5], 1.7);
    // slim posts along the kerb side
    for (let k = 1; k < 11; k++) {
      const p = at(k / 11.5, 0.5, 0);
      L.rod(p, [p[0], p[1], h(k / 11.5) - 1.3], 0.16, 8, 0.26);
      if (k % 2) {
        const q = at(k / 11.5, -3, 0);
        L.light(q[0], q[1] - d * 6, 9, [0.5, 0.38, 0.24]);
      }
    }
  }
}
function entrance(L) {
  // canopy under the beak, doors and steps
  L.mat('awning', WHITE, { flood: 0.3 });
  egg(L, -27.6, 0, 3.35, 3.4, 8.2, 0.3, 0, 26, 6);
  for (const d of [-1, 1]) L.rod([-28.4, d * 5.4, 0], [-28.4, d * 5.4, 3.2], 0.2, 8, 0.34);
  L.mat('concrete', [168, 164, 156]);
  surf(L, (a, b) => {
    const t = mix(-0.8, 0.8, a),
      k = [[0.98, 0.02], [0.98, 0.17], [0.88, 0.17], [0.88, 0.33], [0.7, 0.33]][Math.round(b * 4)],
      p = roof(SHELL[2], k[0], t);
    return [p[0], p[1], k[1]];
  }, 16, 4, true);
  L.mat('cable', [48, 48, 46]);
  const X = -24.6;
  for (let k = -4; k <= 4; k++) L.box(X, k * 1.25, 0.14, 0.12, 0.33, 2.9);
  L.box(X, 0, 0.16, 10.2, 2.8, 2.95);
  for (let k = -4; k < 4; k++) L.box(X, k * 1.25 + 0.62, 0.06, 1.1, 1.3, 1.36);
  L.light(-31, 0, 16, [0.9, 0.68, 0.42]);
  L.light(38, 0, 20, [0.75, 0.56, 0.34]);
  L.mat('glow', [255, 214, 158]);
  for (let k = -3; k <= 3; k++) L.ball(-28.6, k * 1.9, 3.06, 0.1, 6);
}
const TUBE = [[[17, 23.5], [70.3, 59.2]], [[17, -26.5], [75, -77.8]]];
function tubes(L, n = 16) {
  for (const [a, b] of TUBE) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l,
      y = (t) => 5.4 + 1.5 * t + 0.5 * Math.sin(t * Math.PI);
    L.mat('awning', WHITE, { flood: 0.14 });
    surf(L, (i, j) => {
      const t = i,
        g = j * 2 * Math.PI,
        c = Math.sign(Math.cos(g)) * Math.abs(Math.cos(g)) ** 0.85 * 2.65,
        s = Math.sign(Math.sin(g)) * Math.abs(Math.sin(g)) ** 0.85 * 1.95;
      return [mix(a[0], b[0], t) - dy * c, mix(a[1], b[1], t) + dx * c, y(t) + s];
    }, 10, n, true);
    if (L.far) continue;
    // joints and flared supports
    L.mat('awning', [150, 148, 142]);
    for (let k = 1; k < 7; k++) {
      const t = k / 7,
        c = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
      surf(L, (i, j) => {
        const g = j * 2 * Math.PI,
          q = Math.sign(Math.cos(g)) * Math.abs(Math.cos(g)) ** 0.85 * 2.68,
          s = Math.sign(Math.sin(g)) * Math.abs(Math.sin(g)) ** 0.85 * 1.98,
          o = (i - 0.5) * 0.12;
        return [c[0] + dx * o - dy * q, c[1] + dy * o + dx * q, y(t) + s];
      }, 1, n, true);
    }
    L.mat('awning', WHITE, { flood: 0.1 });
    for (const t of [0.36, 0.6, 0.84]) {
      const c = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
      surf(L, (i, j) => {
        const g = j * 2 * Math.PI,
          w = mix(0.9, 1.9, i ** 2.2),
          e = mix(0.55, 0.8, i),
          p = Math.cos(g) * w,
          q = Math.sin(g) * e;
        return [c[0] - dy * p + dx * q, c[1] + dx * p + dy * q, mix(-0.3, y(t) - 1.5, i)];
      }, 6, 12, true);
      L.light(c[0], c[1], 8, [0.4, 0.32, 0.22]);
    }
  }
}
function hotel(L) {
  for (const [key, h] of [['wingN', 19.75], ['wingS', 19.75]]) {
    const P = MAP[key].map((q) => L.local(q));
    L.mat('concrete', [96, 96, 94]).foot(P);
    L.facade('glass', [54, 62, 68], { seed: key === 'wingN' ? 11 : 23 });
    L.prism(P, 0, h, { roof: [92, 92, 90] });
    if (L.far) continue;
    L.mat('metal', [44, 46, 48]);
    for (const [a, b] of P.map((q, i) => [q, P[(i + 1) % P.length]])) L.beam([...a, h + 0.3], [...b, h + 0.3], 0.34);
    // plant on the roof, kept back from the edge
    const c = P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]),
      m = key === 'wingN' ? [20, 75] : [22, -76];
    L.mat('metal', [120, 122, 122]);
    L.box(m[0], m[1], 9, 5, h, h + 2.4, c[1] > 0 ? -0.65 : 0.65);
  }
}

// ---------- the airliner: 35 m long, four engines, three fins. x forward, y left, z up ----------
function airliner(L, U, V, yaw) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    T = ([x, y, z]) => [U + x * c - y * s, V + x * s + y * c, z],
    skin = (rgb, o) => L.mat('awning', rgb, o),
    W = [232, 232, 228],
    R = [178, 30, 32],
    M = [158, 162, 166],
    // [x, height of the centre line, radius]
    F = [[17.3, 2.95, 0.02], [17, 2.96, 0.42], [16.2, 3.02, 0.82], [15, 3.14, 1.18], [13.2, 3.34, 1.5], [10.5, 3.56, 1.7], [7, 3.7, 1.75], [2, 3.78, 1.75], [-3, 3.84, 1.72], [-7, 3.94, 1.56], [-10.5, 4.12, 1.24], [-13.5, 4.34, 0.86], [-16, 4.56, 0.48], [-17.6, 4.7, 0.18], [-18, 4.74, 0.02]],
    st = (a) => {
      const x = a * (F.length - 1),
        i = Math.min(F.length - 2, x | 0),
        f = x - i;
      return F[i].map((v, k) => mix(v, F[i + 1][k], f));
    },
    hull = (g0, g1, rgb, o) => {
      skin(rgb, o);
      for (const d of [-1, 1])
        surf(L, (a, b) => {
          const [x, z, r] = st(a),
            g = mix(g0, g1, b);
          return T([x, d * Math.sin(g) * r, z + Math.cos(g) * r]);
        }, 28, Math.max(1, Math.round((g1 - g0) / 0.28)), d > 0);
    };
  hull(0, 1.02, W, { flood: 0.12 });
  hull(1.02, 1.1, R, { flood: 0.12 });
  hull(1.1, 1.5, W, { flood: 0.12 });
  hull(1.5, 1.68, R, { flood: 0.12 });
  hull(1.68, Math.PI, M);
  // cabin windows, cockpit glass
  L.mat('glow', [96, 74, 46]);
  for (const d of [-1, 1])
    for (let k = 0; k < 17; k++) {
      const x = 10.6 - k * 1.12,
        q = (dx, g) => {
          let i = 0;
          while (i < F.length - 2 && F[i + 1][0] > x + dx) i++;
          const f = (F[i][0] - x - dx) / (F[i][0] - F[i + 1][0]),
            z = mix(F[i][1], F[i + 1][1], f),
            r = mix(F[i][2], F[i + 1][2], f) + 0.025;
          return T([x + dx, d * Math.sin(g) * r, z + Math.cos(g) * r]);
        },
        w = [q(-d * 0.2, 1.42), q(d * 0.2, 1.42), q(d * 0.2, 1.18), q(-d * 0.2, 1.18)];
      L.quad(w[1], w[0], w[3], w[2]);
    }
  L.mat('cable', [26, 30, 34]);
  for (const d of [-1, 1])
    surf(L, (a, b) => {
      const x = mix(14.9, 13.7, a),
        f = (15 - x) / 1.8,
        g = mix(0.05, 1.15, b) * d,
        r = mix(1.18, 1.5, f) + 0.035;
      return T([x, Math.sin(g) * r, mix(3.14, 3.34, f) + Math.cos(g) * r]);
    }, 1, 6, d > 0);
  // a tapering wing or tailplane, one side
  const wing = (d, x0, z0, y0, y1, c0, c1, th, rise, rgb) => {
    skin(rgb);
    surf(L, (a, b) => {
      const y = mix(y0, y1, a),
        e = a > 0.94 ? Math.sqrt(Math.max(0, 1 - ((a - 0.94) / 0.06) ** 2)) * 0.6 + 0.4 : 1,
        ch = mix(c0, c1, a) * e,
        g = b * 2 * Math.PI,
        x = Math.cos(g),
        t = th * mix(1, 0.35, a) * (a > 0.999 ? 0.02 : 1);
      return T([x0 - a * 0.5 + (x * ch) / 2, d * y, z0 + (y - y0) * rise + Math.sin(g) * t * (0.72 + 0.4 * x)]);
    }, 16, 14, d > 0);
  };
  for (const d of [-1, 1]) {
    wing(d, 1.6, 2.75, 0.6, 22.8, 5.9, 1.9, 0.46, 0.105, M);
    wing(d, -15.6, 5, 0.1, 7.3, 2.9, 2, 0.17, 0.06, M);
    // engines
    for (const [y, x] of [[6.1, 6.3], [12, 5.6]]) {
      const z = 2.95 + (y - 0.6) * 0.105,
        N = [[0, 0.5], [0.05, 0.78], [0.2, 0.84], [0.5, 0.78], [0.78, 0.5], [1, 0.05]];
      skin(M);
      surf(L, (a, b) => {
        const k = Math.min(4, (a * 5) | 0),
          f = a * 5 - k,
          g = b * 2 * Math.PI,
          r = mix(N[k][1], N[k + 1][1], f);
        return T([x - mix(N[k][0], N[k + 1][0], f) * 6.6, d * y + Math.cos(g) * r, z + Math.sin(g) * r]);
      }, 5, 14);
      skin([40, 40, 42]);
      surf(L, (a, b) => T([x + 0.01, d * y + Math.cos(b * 6.28319) * 0.5 * a, z + Math.sin(b * 6.28319) * 0.5 * a]), 1, 12);
      skin(R);
      surf(L, (a, b) => {
        const r = 0.27 * Math.sqrt(1 - a * a);
        return T([x + 0.05 + a * 0.75, d * y + Math.cos(b * 6.28319) * r, z + Math.sin(b * 6.28319) * r]);
      }, 4, 10, true);
      for (let k = 0; k < 3; k++) {
        const g = k * 2.0944 + y * d,
          e = [Math.cos(g), Math.sin(g)],
          P = (r, w, h) => T([x + 0.35 + h, d * y + e[0] * r - e[1] * w, z + e[1] * r + e[0] * w]);
        for (const [r0, r1, col] of [[0.2, 2.2, [52, 54, 56]], [2.2, 2.5, [196, 160, 40]]]) {
          skin(col);
          L.quad(P(r0, -0.17, -0.06), P(r1, -0.2, -0.02), P(r1, 0.2, 0.02), P(r0, 0.17, 0.06));
        }
      }
    }
    // main wheels under the inner engines
    skin([120, 122, 124]);
    L.rod(T([1.9, d * 6.1, 3.2]), T([1.7, d * 6.1, 0.6]), 0.13, 8);
    L.rod(T([0.2, d * 6.1, 3]), T([1.7, d * 6.1, 1.2]), 0.07, 6);
    for (const w of [-0.45, 0.45]) {
      const a = T([1.7, d * 6.1 + w, 0.62]);
      skin([30, 30, 32]);
      egg(L, a[0], a[1], 0.62, 0.62, 0.2, 0.62, yaw, 14, 8);
    }
  }
  // three fins, red above white
  for (const [y, z, h] of [[0, 5.35, 1.55], [-6.3, 5.4, 1.62], [6.3, 5.4, 1.62]]) {
    const p = T([-16.1, y, z]);
    skin(W, { flood: 0.2 });
    egg(L, p[0], p[1], z, 1.45, 0.1, h, yaw, 16, 5, 0, 0.5);
    egg(L, p[0], p[1], z, 1.45, 0.1, h, yaw, 16, 1, 0.55, 0.62);
    skin(R, { flood: 0.25 });
    egg(L, p[0], p[1], z, 1.45, 0.1, h, yaw, 16, 1, 0.5, 0.55);
    egg(L, p[0], p[1], z, 1.45, 0.1, h, yaw, 16, 4, 0.62, 1);
  }
  // nose leg
  skin([120, 122, 124]);
  L.rod(T([13.6, 0, 2.3]), T([13.9, 0, 0.5]), 0.1, 8);
  skin([30, 30, 32]);
  for (const w of [-0.25, 0.25]) {
    const a = T([13.9, w, 0.45]);
    egg(L, a[0], a[1], 0.45, 0.45, 0.13, 0.45, yaw, 12, 6);
  }
  // steps to the lounge door at the back
  const a = T([-6.6, 7.4, 0]),
    b = T([-6.6, 2.9, 0]),
    m = T([-6.6, 2.15, 0]);
  L.mat('metal', [206, 206, 202]);
  L.stairs([a[0], a[1]], [b[0], b[1]], 1.4, 0, 2.75, 13);
  L.box(m[0], m[1], 1.9, 1.5, 2.6, 2.75, yaw, true);
  for (const x of [-0.7, 0.7]) {
    const p = T([-6.6 + x, 7.4, 0.95]),
      q = T([-6.6 + x, 2.9, 3.7]),
      r = T([-6.6 + x, 1.6, 3.7]);
    L.beam(p, q, 0.035).beam(q, r, 0.035);
  }
  L.light(a[0], a[1], 9, [0.7, 0.5, 0.3]);
  L.light(U, V, 24, [0.32, 0.27, 0.2]);
}

// ---------- the control tower, 98 m ----------
function tower(L) {
  const [u, v] = L.local(TOWER),
    g = L.ground(u, v),
    far = L.far,
    n = far ? 10 : 32,
    pale = [196, 190, 178];
  // two rounded concrete halves with a dark glazed slot between them
  if (far) {
    L.mat('awning', pale, { flood: 0.12 });
    L.lathe(u, v, [[g, 4.5], [77, 4.5]], n);
  } else {
    L.mat('concrete', [150, 146, 138]);
    L.prism(L.ring(u, v, 9, 24), g - 0.5, 6, { roof: [120, 118, 112] });
    L.mat('awning', pale, { flood: 0.13 });
    const slot = 0.24;
    for (const k of [0, 1]) {
      const a0 = 0.6 + k * Math.PI + slot,
        a1 = 0.6 + (k + 1) * Math.PI - slot;
      L.lathe(u, v, [[g - 0.5, 4.75], [30, 4.6], [77, 4.6]], 18, { arc: [a0, a1] });
      for (const a of [a0, a1]) {
        const c = Math.cos(a),
          s = Math.sin(a),
          e = a === a0 ? 1 : -1,
          P = (r, y) => [u + c * r, v + s * r, y];
        const q = [P(3.6, g - 0.5), P(4.62, g - 0.5), P(4.6, 77), P(3.6, 77)];
        e > 0 ? L.quad(...q) : L.quad(q[1], q[0], q[3], q[2]);
      }
      // slot glazing, lit at the landings
      const m = 0.6 + (k + 1) * Math.PI,
        c = Math.cos(m) * 4.05,
        s = Math.sin(m) * 4.05,
        tx = -Math.sin(m) * 1.05,
        ty = Math.cos(m) * 1.05;
      for (let y = 6; y < 76; y += 3.5) {
        L.mat('metal', [44, 48, 52]);
        L.quad([u + c - tx, v + s - ty, y], [u + c + tx, v + s + ty, y], [u + c + tx, v + s + ty, y + 2.3], [u + c - tx, v + s - ty, y + 2.3]);
        L.mat('glow', [84, 66, 40]);
        L.quad([u + c - tx, v + s - ty, y + 2.3], [u + c + tx, v + s + ty, y + 2.3], [u + c + tx, v + s + ty, y + 3.2], [u + c - tx, v + s - ty, y + 3.2]);
        L.mat('awning', pale);
        L.quad([u + c - tx, v + s - ty, y + 3.2], [u + c + tx, v + s + ty, y + 3.2], [u + c + tx, v + s + ty, y + 3.5], [u + c - tx, v + s - ty, y + 3.5]);
      }
      // pour joints
      L.mat('awning', [158, 153, 142]);
      for (let y = 9; y < 77; y += 4) L.lathe(u, v, [[y, 4.63], [y + 0.1, 4.63]], 18, { arc: [a0, a1] });
    }
  }
  // the flare
  L.mat('awning', pale, { flood: 0.3 });
  const fl = far ? [[76, 4.5], [82, 5.6], [86.9, 8.4]] : [[75.5, 4.55], [78, 4.75], [80.2, 5.2], [82.2, 5.9], [84, 6.8], [85.4, 7.7], [86.4, 8.5], [86.9, 8.8]];
  surf(L, (a, b) => {
    const x = a * (fl.length - 1),
      i = Math.min(fl.length - 2, x | 0),
      f = x - i,
      t = b * 2 * Math.PI,
      r = mix(fl[i][1], fl[i + 1][1], f);
    return [u + Math.cos(t) * r, v + Math.sin(t) * r, mix(fl[i][0], fl[i + 1][0], f)];
  }, fl.length - 1, far ? 12 : 40, true);
  // offices, catwalk, cab: glass leaning outwards
  const lit = [104, 80, 48],
    band = (y0, r0, y1, r1, m) => {
      const P = (k, r, y) => [u + Math.cos((k / m) * 6.28319) * r, v + Math.sin((k / m) * 6.28319) * r, y];
      for (let k = 0; k < m; k++) {
        L.mat('cable', [22, 28, 32]);
        const h = mix(y0, y1, 0.42),
          rh = mix(r0, r1, 0.42);
        if (far) {
          L.mat('glow', [64, 50, 32]);
          L.quad(P(k, r0, y0), P(k + 1, r0, y0), P(k + 1, r1, y1), P(k, r1, y1));
          continue;
        }
        L.quad(P(k, rh, h), P(k + 1, rh, h), P(k + 1, r1, y1), P(k, r1, y1));
        L.mat('glow', lit);
        L.quad(P(k, r0, y0), P(k + 1, r0, y0), P(k + 1, rh, h), P(k, rh, h));
        L.mat('awning', [206, 204, 196]);
        L.beam(P(k, r0 + 0.03, y0), P(k, r1 + 0.03, y1), 0.075);
      }
    };
  band(86.9, 8.3, 89.6, 8.3, far ? 10 : 28);
  L.mat('awning', pale, { flood: 0.3 });
  L.cyl(u, v, 9.7, 89.6, 90.2, far ? 12 : 40);
  if (!far) L.flat(L.ring(u, v, 9.7, 40), 89.6, 'same', true);
  band(90.2, 6.9, 94, 8, far ? 10 : 24);
  L.mat('awning', [214, 210, 200], { flood: 0.2 });
  if (far) L.cyl(u, v, 8.5, 94, 94.9, 12);
  else {
    L.lathe(u, v, [[93.95, 7.8], [94, 8.5], [94.5, 8.7], [94.9, 8.4], [95.1, 6], [95.2, 0]], 40);
    L.mat('cable', [90, 92, 94]);
    const R = L.ring(u, v, 9.5, 28);
    R.forEach((q, i) => {
      const r = R[(i + 1) % R.length];
      L.beam([...q, 90.2], [...q, 91.3], 0.03);
      for (const y of [90.75, 91.3]) L.beam([...q, y], [...r, y], 0.03);
    });
    L.mat('awning', [200, 200, 196]);
    L.lathe(u + 1.5, v - 1, [[95.1, 1.5], [95.9, 1.5], [96.6, 1.25], [97.1, 0.7], [97.3, 0]], 18);
    L.box(u - 3, v + 1.5, 2.2, 1.6, 95.1, 96.2, 0.4);
    L.mat('cable', [120, 122, 124]);
    for (const [a, r, h] of [[0.3, 6.2, 97.6], [1.5, 6.6, 97], [2.7, 6, 98], [3.9, 6.6, 97.2], [5.1, 6.3, 97.8]])
      L.rod([u + Math.cos(a) * r, v + Math.sin(a) * r, 94.9], [u + Math.cos(a) * r, v + Math.sin(a) * r, h], 0.05, 6, 0.025);
  }
  L.mat('cable', [130, 132, 134]);
  L.rod([u - 0.8, v + 0.4, 95], [u - 0.8, v + 0.4, 98], 0.12, far ? 3 : 8, 0.04);
  // red obstruction lights
  L.mat('glow', [255, 40, 26]);
  if (far) L.box(u - 0.8, v + 0.4, 0.7, 0.7, 97.6, 98.2);
  else {
    L.ball(u - 0.8, v + 0.4, 98, 0.22, 8);
    for (let k = 0; k < 4; k++) L.ball(u + Math.cos(k * 1.5708) * 8.6, v + Math.sin(k * 1.5708) * 8.6, 95, 0.17, 8);
  }
}

landmark({
  name: 'Flight Center and JFK control tower',
  at: [18805, -7104.5],
  yaw: 0.09,
  clear: [MAP.hall, MAP.tubeS, MAP.tubeN, MAP.wingS, MAP.wingN],
  top: 98,
  look: 9,
  range: 1300,
  build(L) {
    shells(L);
    piers(L);
    glass(L);
    interior(L);
    arms(L);
    entrance(L);
    tubes(L);
    hotel(L);
    airliner(L, 60, -3, 2.45);
    tower(L);
  },
  far(L) {
    SHELL.forEach((o, i) => {
      L.mat('awning', WHITE, { flood: 0.14 });
      surf(L, (a, b) => roof(o, 0.03 + a * 0.97, b * 2 - 1), 5, i % 2 ? 12 : 8);
      L.mat('glow', [52, 40, 26]);
      surf(L, (a, b) => (a ? under(o, GLASS[1], b * 2 - 1) : [...roof(o, GLASS[0], b * 2 - 1).slice(0, 2), 0]), 1, 10, true);
    });
    arms(L, 5);
    tubes(L, 6);
    hotel(L);
    tower(L);
  },
});
