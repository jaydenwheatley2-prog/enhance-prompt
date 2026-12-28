// Coney Island: the Cyclone (1927), the Wonder Wheel (1920), the Parachute Jump (1939) and the boardwalk front.
// u runs east along the boardwalk, v north towards Surf Avenue. Rides sit on the real sites taken from the map data.
const YAW = 0.1474,
  AT = [1610, -15210.2],
  WHEEL = [1769.7, -15091],
  JUMP = [1320.7, -15215.8],
  WHITE = [250, 247, 238],
  RED = [196, 34, 30],
  DARK = [44, 42, 42],
  BULB = [255, 206, 138];
landmark({
  name: 'Coney Island',
  at: AT,
  yaw: YAW,
  ground: 2,
  top: 76,
  look: 14,
  range: 1700,
  open: true,
  clear: [
    [[1883, -14972], [1900, -14972], [1900, -15006], [1883, -15006]], // the coaster's station
    [[1877, -15094.5], [1886.5, -15094.5], [1886.5, -15103.5], [1877, -15103.5]], // shed inside its south turn
    [[1762, -15080.5], [1773, -15080.5], [1773, -15089.5], [1762, -15089.5]], // wheel machinery house
    [[1752, -15092.5], [1779, -15092.5], [1779, -15109.5], [1752, -15109.5]], // wheel boarding house
    [[1311, -15206], [1331, -15206], [1331, -15225.5], [1311, -15225.5]], // the Parachute Jump, a solid tower on the map
  ],
  build(L) {
    boardwalk(L);
    cyclone(L);
    wonderWheel(L);
    parachuteJump(L);
    dropTower(L, L.local([1567, -15185]));
    carousel(L, L.local([1824, -15138]));
    swings(L, L.local([1826, -15098]));
  },
  far(L) {
    farJump(L);
    farWheel(L);
    farCyclone(L);
  },
});

// ---------- small tools ----------
const paint = (L, c, flood = 0, tint = 'warm') => L.mat('awning', c, { flood, tint }); // plain matt paint
const both = (L, a, b, c, d) => L.quad(a, b, c, d).quad(d, c, b, a);
// flat bar between two points, w tall, seen from both sides
const bar = (L, a, b, w) => both(L, [a[0], a[1], a[2] - w], [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w], [a[0], a[1], a[2] + w]);
// lettering centred on (u, v), readable by someone looking along dir + 90 degrees
function sign(L, s, u, v, y, dir, h, r) {
  const w = L.textWidth(s, h) / 2;
  L.text(s, [u - Math.cos(dir) * w, v - Math.sin(dir) * w, y], dir, h, r);
}

// ---------- the Cyclone ----------
// Plan in the coaster's own axis: s north along West 10th Street, t east, h above the ground. Three laps, six fan turns.
const C0 = [1888.1, -15035],
  TRACK = [
    // out of the station, dipping under the others to the low south turn
    [48, -2.2, 3.1], [36, -1.6, 3], [24, -1.4, 3], [12, -1.5, 2.6], [0, -2, 1.5], [-14, -3.2, 1.5], [-28, -4.8, 1.3], [-44, -6.6, 1.3],
    [-60, -8, 1.3], [-66.4, -5.4, 1.3], [-69, 1, 1.3], [-66.4, 7.4, 1.4], [-60, 10, 1.6],
    // chain lift
    [-50, 9.6, 2.2], [-38, 9, 3.7], [-20, 8.5, 7.9], [0, 8.5, 12.6], [20, 8.5, 17.3], [40, 8.5, 22], [54, 8.5, 25.3],
    [60, 8.5, 26.1], [64.8, 6.5, 26.3], [66.75, 1.75, 26.3], [64.8, -3, 26.2], [60, -5, 25.6],
    // first drop, 58 degrees
    [56, -5, 23.4], [51, -5, 16.6], [45, -5, 7.2], [40.5, -5.2, 2.6], [35.5, -5.2, 1.6], [30, -5.2, 3.2], [22, -5, 9], [12, -5, 15], [2, -5, 18],
    [-8, -5, 17.2], [-18, -5, 15.6], [-30, -5, 18], [-42, -5, 19], [-48.2, -2.4, 19], [-50.75, 3.75, 18.8], [-48.2, 9.9, 18.6], [-42, 12.5, 18],
    // second lap, north along the outside
    [-34, 12.5, 14.5], [-26, 12.5, 7], [-19, 12.5, 3], [-11, 12.5, 5], [0, 12.5, 12], [8, 12.5, 13.6], [16, 12.5, 10.5], [24, 12.5, 5.5],
    [31, 12.5, 5.6], [40, 12.5, 10.6], [46, 12.5, 10.4], [52, 12.5, 8.4], [59, 12.5, 9.6], [66.6, 9.35, 11.5], [69.75, 1.75, 12],
    [66.6, -5.85, 11.6], [59, -9, 10.6],
    // third lap
    [51, -9, 6.4], [43, -9, 2.6], [36, -9, 2.8], [28, -9, 7], [20, -9, 9.2], [13, -9, 8], [5, -9, 4.6], [-2, -9, 5.2], [-11, -9, 8], [-20, -9, 9],
    [-30, -9, 9], [-34.8, -7, 8.9], [-36.75, -2.25, 8.7], [-34.8, 2.5, 8.4], [-30, 4.5, 7.4], [-23, 4.5, 4], [-16, 4.5, 1.8], [-8, 4.5, 3],
    [0, 4.5, 6.4], [6, 4.5, 6.6], [14, 4.5, 3], [21, 4.5, 1.6], [29, 4.5, 4], [35, 4.5, 5.2], [42, 4.9, 4], [48, 5.6, 2.7],
    [54, 5.8, 2.7], [57, 4.6, 3.3], [58.2, 1.6, 3.6], [57, -1.4, 3.5], [54, -2.6, 3.3],
  ];
const coasterAt = (L, s, t) => L.local([C0[0] + 0.1142 * s + 0.9935 * t, C0[1] + 0.9935 * s - 0.1142 * t]);
// closed centripetal Catmull-Rom curve, resampled every ds metres
function coasterCurve(L, ds) {
  const P = TRACK.map(([s, t, h]) => {
      const [u, v] = coasterAt(L, s, t);
      return [u, v, L.ground(u, v) + h];
    }),
    n = P.length,
    raw = [];
  for (let i = 0; i < n; i++) {
    const q = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]],
      k = [0];
    for (let j = 0; j < 3; j++) k.push(k[j] + Math.sqrt(Math.hypot(q[j + 1][0] - q[j][0], q[j + 1][1] - q[j][1], q[j + 1][2] - q[j][2])));
    for (let m = 0; m < 12; m++) {
      const t = k[1] + ((k[2] - k[1]) * m) / 12,
        mix = (a, b, x, y) => a.map((c, j) => (c * (y - t) + b[j] * (t - x)) / (y - x)),
        a1 = mix(q[0], q[1], k[0], k[1]),
        a2 = mix(q[1], q[2], k[1], k[2]),
        a3 = mix(q[2], q[3], k[2], k[3]);
      raw.push(mix(mix(a1, a2, k[0], k[2]), mix(a2, a3, k[1], k[3]), k[1], k[2]));
    }
  }
  let len = 0;
  const cum = raw.map((p, i) => {
      const q = raw[(i + 1) % raw.length],
        c = len;
      len += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      return c;
    }),
    N = Math.round(len / ds / 2) * 2,
    R = [];
  for (let i = 0, j = 0; i < N; i++) {
    const d = (i / N) * len;
    while (j + 1 < raw.length && cum[j + 1] <= d) j++;
    const a = raw[j],
      b = raw[(j + 1) % raw.length],
      f = (d - cum[j]) / ((j + 1 < raw.length ? cum[j + 1] : len) - cum[j]);
    R.push({ p: a.map((c, k) => c + (b[k] - c) * f) });
  }
  R.forEach((r, i) => {
    const a = R[(i + N - 1) % N].p,
      b = R[(i + 1) % N].p,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    r.t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    r.d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]].map((c) => c / Math.hypot(l, b[2] - a[2]));
    r.l = l;
  });
  R.forEach((r, i) => {
    const a = R[(i + N - 2) % N].t,
      b = R[(i + 2) % N].t;
    r.roll = Math.max(-0.38, Math.min(0.38, (-(a[0] * b[1] - a[1] * b[0]) / (r.l * 2)) * 2.6)); // fan turns lean inwards
  });
  R.len = len;
  return R;
}
// a point beside the track: off metres to the left, dy above the running surface
const beside = (r, off, dy) => [r.p[0] - r.t[1] * off, r.p[1] + r.t[0] * off, r.p[2] + off * Math.sin(r.roll) + dy];
function cyclone(L) {
  const R = coasterCurve(L, 1.55),
    N = R.length;
  // running surface: drawn in long pieces where it is straight
  const keep = [0];
  for (let i = 1; i < N; i++) {
    const a = R[keep[keep.length - 1]],
      b = R[i],
      dot = a.d[0] * b.d[0] + a.d[1] * b.d[1] + a.d[2] * b.d[2];
    if (dot < 0.9935 || Math.abs(a.roll - b.roll) > 0.12 || i - keep[keep.length - 1] >= 5) keep.push(i);
  }
  keep.forEach((k, j) => {
    const a = R[k],
      b = R[keep[(j + 1) % keep.length]],
      q = (o0, y0, o1, y1) => L.quad(beside(a, o0, y0), beside(b, o0, y0), beside(b, o1, y1), beside(a, o1, y1));
    L.mat('wood', [178, 156, 128]);
    q(-1.05, 0, 1.05, 0);
    paint(L, [150, 146, 138]);
    q(1.05, -0.3, -1.05, -0.3);
    paint(L, RED, 0.5, 'red');
    q(-1.08, -0.36, -1.08, 0.1);
    q(1.08, 0.1, 1.08, -0.36);
    for (const o of [-0.55, 0.55]) {
      q(o - 0.09, 0.2, o + 0.09, 0.2);
      q(o - 0.09, 0, o - 0.09, 0.2);
      q(o + 0.09, 0.2, o + 0.09, 0);
    }
    paint(L, WHITE, 0.4);
    for (const o of [-1.45, 1.45]) {
      q(o, 0.86, o, 0.98);
      q(o, 0.98, o, 0.86);
    }
  });
  // trestle bents every 3.1 m, legs kept clear of any track that passes below
  const W = 1.45,
    legs = [];
  for (let i = 0; i < N; i += 2) {
    const r = R[i],
      pair = [-1, 1].map((side) => {
        let o = W,
          foot = null;
        for (; o < 4.6; o += 0.45) {
          const c = beside(r, side * o, 0),
            hit = R.some((q) => q.p[2] < r.p[2] - 1.5 && Math.hypot(q.p[0] - c[0], q.p[1] - c[1]) < 1.75);
          if (!hit) {
            foot = [c[0], c[1], L.ground(c[0], c[1]) - 0.2];
            break;
          }
        }
        const top = beside(r, side * W, 0.95);
        return foot ? { top, foot, o } : { top, foot: null };
      });
    legs.push(pair);
  }
  const at = (g, y) => {
    const f = Math.max(0, Math.min(1, (y - g.foot[2]) / (g.knee - g.foot[2])));
    return [g.foot[0] + (g.top[0] - g.foot[0]) * f * g.lean, g.foot[1] + (g.top[1] - g.foot[1]) * f * g.lean, y];
  };
  legs.forEach((pair) =>
    pair.forEach((g) => {
      if (!g.foot) return;
      g.lean = 1;
      g.knee = g.top[2] - 0.95;
    }),
  );
  paint(L, WHITE, 0.45);
  const STEP = 4.4;
  legs.forEach((pair, i) => {
    const [a, b] = pair,
      r = R[i * 2],
      deck = r.p[2] - 0.36;
    bar(L, beside(r, -1.6, -0.45), beside(r, 1.6, -0.45), 0.14);
    for (const g of pair) {
      if (!g.foot) {
        L.beam([g.top[0], g.top[1], deck - 0.6], g.top, 0.09); // over a lower track the walkway is only bracketed out
        continue;
      }
      if (g.o > W) L.beam(g.foot, at(g, g.knee), 0.12).beam(at(g, g.knee), g.top, 0.07);
      else L.beam(g.foot, g.top, 0.12);
    }
    if (a.foot && b.foot) {
      const base = Math.max(a.foot[2], b.foot[2]) + 0.2,
        n = Math.max(1, Math.round((deck - base) / STEP));
      if (deck - base > 1.4)
        for (let k = 0; k < n; k++) {
          const y0 = base + ((deck - base) * k) / n,
            y1 = base + ((deck - base) * (k + 1)) / n;
          // leave the gap open where another track runs through this bent
          const m = [(at(a, y0)[0] + at(b, y0)[0]) / 2, (at(a, y0)[1] + at(b, y0)[1]) / 2],
            w = Math.hypot(a.foot[0] - b.foot[0], a.foot[1] - b.foot[1]) / 2;
          if (w > 1.6 && R.some((q) => q.p[2] < deck - 1.2 && q.p[2] + 2.4 > y0 && q.p[2] - 0.6 < y1 && Math.hypot(q.p[0] - m[0], q.p[1] - m[1]) < w)) continue;
          bar(L, at(a, y0), at(b, y1), 0.09);
          bar(L, at(b, y0), at(a, y1), 0.09);
          if (k) bar(L, at(a, y0), at(b, y0), 0.1);
        }
    }
    // along the track: a rail at each storey and one diagonal
    const next = legs[(i + 1) % legs.length];
    for (const s of [0, 1]) {
      const g = pair[s],
        h = next[s];
      if (!g.foot || !h.foot || Math.hypot(g.foot[0] - h.foot[0], g.foot[1] - h.foot[1]) > 4.2) continue;
      const lo = Math.max(g.foot[2], h.foot[2]) + 0.3,
        hi = Math.min(g.knee, h.knee) - 0.4;
      for (let k = 0, y = lo; y + 1.6 < hi; k++, y += STEP) {
        const y1 = Math.min(hi, y + STEP);
        bar(L, (k + i) % 2 ? at(g, y) : at(g, y1), (k + i) % 2 ? at(h, y1) : at(h, y), 0.08);
        if (k) bar(L, at(g, y), at(h, y), 0.09);
      }
    }
  });
  // running lights along both edges, denser on the lift and the first drop
  L.mat('glow', BULB);
  for (let i = 0; i < N; i++) {
    const r = R[i];
    if (i % 2 && r.p[2] < 11) continue;
    for (const s of [-1, 1]) {
      const c = beside(r, s * 1.53, 0.92),
        x = r.t[0] * 0.11 * s,
        z = r.t[1] * 0.11 * s;
      L.quad([c[0] + x, c[1] + z, c[2] - 0.11], [c[0] - x, c[1] - z, c[2] - 0.11], [c[0] - x, c[1] - z, c[2] + 0.11], [c[0] + x, c[1] + z, c[2] + 0.11]);
    }
    if (i % 10 === 0) L.bead(r.p[0], r.p[1], r.p[2] + 1.1);
  }
  // the train, just over the top of the first drop
  const J = (s, t) => coasterAt(L, s, t),
    top = J(59, -5);
  let i0 = 0,
    best = 1e9;
  R.forEach((r, i) => {
    const d = Math.hypot(r.p[0] - top[0], r.p[1] - top[1]) + (r.p[2] < 20 ? 99 : 0);
    if (d < best) ((best = d), (i0 = i));
  });
  for (let c = 0; c < 3; c++) train(L, R, i0 + 1 - c * 3.1, c);
  // station: platform between the outgoing and the last returning track, under a long roof
  const G = (s, t) => L.ground(...J(s, t)),
    rot = Math.atan2(J(1, 0)[1] - J(0, 0)[1], J(1, 0)[0] - J(0, 0)[0]),
    [su, sv] = J(34, 0.8),
    g = G(34, 0.8);
  L.mat('wood', [150, 128, 100]).box(su, sv, 27, 2.6, g - 0.5, g + 3, rot);
  for (const s of [22, 28, 34, 40, 46]) {
    paint(L, WHITE);
    L.beam([...J(s, 1.8), g + 3], [...J(s, 1.8), g + 6.6], 0.1);
    L.mat('glow', BULB).ball(...J(s, 0.2), g + 6.1, 0.16, 5);
    L.light(...J(s, 0), 9, [0.9, 0.7, 0.42]);
  }
  paint(L, RED).box(...J(34, 0.1), 28, 5.4, g + 6.6, g + 6.9, rot, true);
  paint(L, WHITE).box(...J(34, 0.1), 28.3, 5.7, g + 6.9, g + 7.1, rot, true);
  // ticket booth on West 10th Street
  const [bu, bv] = J(47, -15.5),
    bg = L.ground(bu, bv);
  paint(L, WHITE).box(bu, bv, 4.4, 3.2, bg - 0.4, bg + 2.7, rot);
  paint(L, RED).box(bu, bv, 5, 3.9, bg + 2.7, bg + 3, rot, true);
  L.mat('glow', [96, 72, 38]).box(...J(47, -17.12), 2.6, 0.06, bg + 1.1, bg + 2.1, rot);
  L.mat('glow', [255, 70, 50]);
  sign(L, 'TICKETS', ...J(47, -17.3), bg + 3.05, rot + Math.PI, 0.7, 0.05);
  L.light(bu, bv, 10, [1, 0.72, 0.42]);
  // big letters: along the lift hill towards West 10th Street, and round the high turn towards Surf Avenue
  const letters = (s, t, y, dir, h) => {
    const [u, v] = J(s, t),
      w = L.textWidth('CYCLONE', h) / 2 + 0.7,
      c = [Math.cos(dir), Math.sin(dir)],
      b = [-c[1] * 0.35, c[0] * 0.35];
    paint(L, WHITE, 0.6);
    for (const f of [-0.35, h / 2, h + 0.35])
      L.beam([u - c[0] * w + b[0], v - c[1] * w + b[1], y + f], [u + c[0] * w + b[0], v + c[1] * w + b[1], y + f], 0.09);
    for (let k = -4; k <= 4; k++)
      L.beam([u + (c[0] * w * k) / 4 + b[0], v + (c[1] * w * k) / 4 + b[1], y - 0.9], [u + (c[0] * w * k) / 4 + b[0], v + (c[1] * w * k) / 4 + b[1], y + h + 0.4], 0.07);
    L.mat('glow', [255, 44, 34]);
    sign(L, 'CYCLONE', u, v, y, dir, h, h * 0.062);
  };
  letters(27, 6.6, G(27, 6) + 10.4, rot + Math.PI, 4);
  letters(69.2, 1.75, G(69, 2) + 20.2, rot + Math.PI / 2, 2.7);
  letters(16, 14.6, G(16, 14) + 15.2, rot, 3.2);
  for (const s of [-60, -40, -20, 0, 60]) L.light(...J(s, 1), 16, [0.55, 0.42, 0.26]);
  L.light(...J(27, -9), 17, [0.8, 0.12, 0.08]).light(...J(74, 2), 15, [0.8, 0.12, 0.08]);
}
function train(L, R, f, c) {
  const n = R.length,
    g = (k) => {
      const i = Math.floor(k),
        a = R[(i + n) % n],
        b = R[(i + 1 + n) % n];
      return a.p.map((q, j) => q + (b.p[j] - q) * (k - i));
    },
    a = g(f - 1.25),
    b = g(f + 1.25),
    l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    d = b.map((q, j) => (q - a[j]) / l),
    h = Math.hypot(d[0], d[1]),
    s = [-d[1] / h, d[0] / h, 0],
    up = [-d[2] * s[1], d[2] * s[0], h],
    upv = [-(d[2] * d[0]) / h, -(d[2] * d[1]) / h, h];
  void up;
  const P = (x, y, z) => [0, 1, 2].map((j) => (a[j] + b[j]) / 2 + d[j] * x + s[j] * y + upv[j] * z),
    block = (x0, x1, y0, y1, z0, z1) => {
      const q = (x, y, z) => P(x, y, z);
      L.quad(q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1));
      L.quad(q(x1, y1, z0), q(x0, y1, z0), q(x0, y1, z1), q(x1, y1, z1));
      L.quad(q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1), q(x1, y0, z1));
      L.quad(q(x0, y1, z0), q(x0, y0, z0), q(x0, y0, z1), q(x0, y1, z1));
      L.quad(q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1));
    };
  paint(L, c === 1 ? [224, 178, 44] : [206, 30, 28], 0.4);
  block(-1.75, 1.75, -0.85, 0.85, 0.32, 0.85);
  if (!c) block(1.75, 2.1, -0.6, 0.6, 0.35, 0.75);
  for (let r = 0; r < 3; r++) {
    const x = 1.05 - r * 1.1;
    paint(L, DARK);
    block(x - 0.55, x - 0.42, -0.8, 0.8, 0.85, 1.5);
    for (const y of [-0.38, 0.38]) {
      paint(L, [[52, 92, 168], [222, 214, 200], [60, 130, 84], [214, 120, 40]][(r * 2 + c + (y > 0 ? 1 : 0)) % 4]);
      block(x - 0.35, x - 0.05, y - 0.23, y + 0.23, 0.85, 1.42);
      paint(L, [[196, 146, 116], [120, 84, 62]][(r + c + (y > 0 ? 1 : 0)) % 2]);
      block(x - 0.3, x - 0.08, y - 0.12, y + 0.12, 1.45, 1.72);
      L.beam(P(x - 0.15, y - 0.22, 1.35), P(x + 0.12, y - 0.24, 1.95), 0.045); // arms up
      L.beam(P(x - 0.15, y + 0.22, 1.35), P(x + 0.12, y + 0.24, 1.95), 0.045);
    }
  }
}

// ---------- the Wonder Wheel ----------
const HUB = 25.4, // the top of the rim is 46 m up
  RIM = 20.4,
  TEAL = [58, 128, 118];
function wheelFrame(L) {
  const [cu, cv] = L.local(WHEEL),
    d = -0.107 - YAW, // along the footprints either side of it
    c = Math.cos(d),
    s = Math.sin(d),
    g = L.ground(cu, cv);
  return {
    d,
    g,
    at: (a, y, z) => [cu + a * c - z * s, cv + a * s + z * c, g + y],
    on: (r, t, z) => [cu + r * Math.cos(t) * c - z * s, cv + r * Math.cos(t) * s + z * c, g + HUB + r * Math.sin(t)],
  };
}
function wonderWheel(L) {
  const F = wheelFrame(L),
    { at, on, d, g } = F,
    TAU = 6.28319,
    hoop = (r, n, z, w) => {
      for (let k = 0; k < n; k++) L.beam(on(r, (k / n) * TAU, z), on(r, ((k + 1) / n) * TAU, z), w);
    },
    // a strip of neon lying on the face of the wheel; side -1 faces the sea
    neon = (p, q, side, w) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6,
        pt = (r, t, o) => on(r + o, t, side * 2.12),
        A = pt(p[0], p[1], 0),
        B = pt(q[0], q[1], 0),
        T = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
        m = Math.hypot(...T),
        nrm = [-Math.sin(d) * side, Math.cos(d) * side, 0],
        W = [T[1] * nrm[2] - T[2] * nrm[1], T[2] * nrm[0] - T[0] * nrm[2], T[0] * nrm[1] - T[1] * nrm[0]].map((x) => (x / m) * w);
      void l;
      const add = (P, k) => P.map((x, i) => x + W[i] * k);
      L.quad(add(A, 1), add(B, 1), add(B, -1), add(A, -1));
    };
  for (const z of [-1.9, 1.9]) {
    paint(L, TEAL, 0.5, 'cool');
    hoop(RIM, 40, z, 0.17);
    hoop(RIM - 1.5, 40, z, 0.11);
    hoop(8.8, 24, z, 0.14);
    hoop(1.7, 8, z, 0.2);
    for (let k = 0; k < 40; k++) {
      const a = on(RIM, (k / 40) * TAU, z),
        b = on(RIM - 1.5, ((k + (k % 2 ? -0 : 1)) / 40) * TAU, z);
      L.beam(a, b, 0.05);
    }
    for (let k = 0; k < 16; k++) L.beam(on(1.7, (k / 16) * TAU, z), on(RIM, (k / 16) * TAU, z), 0.12);
    L.mat('glow', [150, 255, 214]);
    for (let k = 0; k < 40; k++) neon([RIM, (k / 40) * TAU], [RIM, ((k + 1) / 40) * TAU], Math.sign(z), 0.13);
    L.mat('glow', [255, 60, 96]);
    for (let k = 0; k < 24; k++) neon([8.8, (k / 24) * TAU], [8.8, ((k + 1) / 24) * TAU], Math.sign(z), 0.11);
    L.mat('glow', [70, 120, 255]);
    for (let k = 0; k < 16; k++) neon([8.9, (k / 16) * TAU], [RIM - 1.5, (k / 16) * TAU], Math.sign(z), 0.07);
  }
  paint(L, TEAL, 0.5, 'cool');
  for (let k = 0; k < 20; k++) L.beam(on(RIM, (k / 20) * TAU, -1.9), on(RIM, (k / 20) * TAU, 1.9), 0.09);
  for (let k = 0; k < 12; k++) L.beam(on(8.8, (k / 12) * TAU, -1.9), on(8.8, (k / 12) * TAU, 1.9), 0.08);
  // 24 cars: 8 white ones fixed to the rim, 16 coloured ones that roll along curved tracks as the wheel turns
  const PH = 0.13;
  for (let k = 0; k < 8; k++) car(L, F, on(RIM - 0.9, PH + (k / 8) * TAU, 0), [240, 238, 230]);
  const tint = [[204, 36, 32], [38, 84, 176], [204, 36, 32], [40, 132, 78]];
  for (let k = 0; k < 16; k++) {
    const mid = PH + (Math.floor(k / 2) / 8) * TAU + TAU / 16 + (k % 2 ? 0.17 : -0.17),
      way = k % 2 ? 1 : -1,
      path = (q) => [10.2 + 7.2 * q, mid + way * (0.12 * Math.sin(q * 3.1416) - 0.06)],
      off = 0.75;
    for (const z of [-1.75, 1.75]) {
      paint(L, [236, 232, 214], 0.5);
      for (const o of [-off, off])
        for (let j = 0; j < 7; j++) {
          const e = (m) => {
            const [r, t] = path(m / 7);
            return on(r, t + (o / r) * (m === 0 || m === 7 ? 0.35 : 1), z);
          };
          bar(L, e(j), e(j + 1), 0.07);
        }
    }
    let q = 0,
      lo = 1e9;
    for (let j = 0; j <= 20; j++) {
      const [r, t] = path(j / 20),
        y = r * Math.sin(t);
      if (y < lo) ((lo = y), (q = j / 20));
    }
    const [r, t] = path(0.1 + q * 0.8);
    car(L, F, on(r, t, 0), tint[k % 4]);
  }
  // axle and the four lattice legs that carry it
  L.mat('steel', [70, 76, 78]).rod(at(0, HUB, -5.2), at(0, HUB, 5.2), 0.6, 10);
  for (const z of [-1, 1])
    for (const a of [-1, 1]) {
      paint(L, [226, 224, 214], 0.6);
      const p = (f, o) => at(a * (11.5 * (1 - f) + 0.5 * f + o), HUB * f, z * (6.4 - 2 * f));
      L.beam(p(0, 0.75), p(1, 0.3), 0.18).beam(p(0, -0.75), p(1, -0.3), 0.18);
      for (let k = 0; k < 9; k++) L.beam(p(k / 9, k % 2 ? 0.7 : -0.7), p((k + 1) / 9, k % 2 ? -0.7 : 0.7), 0.06);
      L.mat('concrete', [150, 146, 138]).box(...at(a * 11.5, 0, z * 6.4).slice(0, 2), 3.2, 2, g - 0.6, g + 0.5, d);
    }
  paint(L, [226, 224, 214], 0.6);
  for (const z of [-1, 1])
    for (const f of [0.3, 0.62]) {
      const e = 11.5 * (1 - f) + 0.5 * f;
      L.beam(at(-e, HUB * f, z * (6.4 - 2 * f)), at(e, HUB * f, z * (6.4 - 2 * f)), 0.1);
    }
  // the name across the middle, on a frame that stays still, readable from the sea and from Surf Avenue
  for (const z of [-1, 1]) {
    const dir = z < 0 ? d : d + Math.PI;
    paint(L, [226, 224, 214], 0.6);
    for (const y of [2.05, 5.05, -4.65, -1.65]) L.beam(at(-7, HUB + y, z * 4.95), at(7, HUB + y, z * 4.95), 0.07);
    for (const a of [-6.4, -2.2, 2.2, 6.4]) L.beam(at(a, HUB - 4.7, z * 4.95), at(a, HUB + 5.1, z * 4.95), 0.07);
    L.mat('glow', [255, 46, 38]);
    for (const [w, y] of [['WONDER', 2.3], ['WHEEL', -4.4]]) {
      const p = at(0, HUB + y, z * 5.2);
      sign(L, w, p[0], p[1], p[2], dir, 2.5, 0.15);
    }
  }
  // loading platform under the wheel and the boarding house on the sea side
  L.mat('wood', [140, 116, 88]).box(...at(0, 0, 0).slice(0, 2), 9, 3.2, g - 0.5, g + 2.1, d);
  const [bu, bv] = L.local([1765.5, -15101]),
    f = (a, z) => [bu + a * Math.cos(d) - z * Math.sin(d), bv + a * Math.sin(d) + z * Math.cos(d)];
  L.mat('stone', [232, 226, 208]).box(bu, bv, 23, 11.6, g - 0.6, g + 3.9, d);
  for (const z of [-1, 1])
    for (let k = 0; k < 12; k++) {
      paint(L, k % 2 ? [40, 92, 178] : WHITE, 0.2);
      const a = -11.6 + (k * 23.2) / 12,
        b = a + 23.2 / 12,
        q = [[...f(a, z * 7.4), g + 2.7], [...f(b, z * 7.4), g + 2.7], [...f(b, z * 5.82), g + 3.6], [...f(a, z * 5.82), g + 3.6]];
      both(L, ...q);
    }
  L.mat('glow', [104, 78, 42]);
  for (let k = 0; k < 5; k++) for (const z of [-1, 1]) L.box(...f(-9 + k * 4.5, z * 5.82), 3.2, 0.06, g + 0.95, g + 2.5, d);
  paint(L, [40, 92, 178], 0.3).box(...f(0, -5.2), 14, 0.3, g + 3.9, g + 5.7, d);
  L.mat('glow', [255, 214, 120]);
  sign(L, 'WONDER WHEEL', ...f(0, -5.45), g + 4.25, d, 1.1, 0.07);
  for (const [a, z, c] of [[0, -14, [0.75, 0.9, 0.8]], [-12, -4, [0.6, 0.75, 0.9]], [12, -4, [0.6, 0.75, 0.9]], [0, 8, [0.8, 0.3, 0.35]], [-8, -10, [1, 0.75, 0.45]], [8, -10, [1, 0.75, 0.45]]])
    L.light(...at(a, 0, z).slice(0, 2), 15, c);
  for (let k = 0; k < 16; k++) L.bead(...on(RIM + 0.3, (k / 16) * TAU, 0));
}
// an enclosed cabin hanging from p
function car(L, F, p, rgb) {
  const [u, v, y] = p;
  paint(L, rgb, 0.5);
  L.box(u, v, 2.3, 1.7, y - 2.3, y - 1.35, F.d, true);
  L.box(u, v, 2.5, 1.9, y - 0.45, y - 0.25, F.d, true);
  L.gable(u, v, 2.5, 1.9, y - 0.25, y + 0.25, F.d, 0.9);
  const c = Math.cos(F.d),
    s = Math.sin(F.d);
  for (const [a, z] of [[-1.08, -0.78], [1.08, -0.78], [1.08, 0.78], [-1.08, 0.78], [0, -0.8], [0, 0.8]])
    L.beam([u + a * c - z * s, v + a * s + z * c, y - 1.35], [u + a * c - z * s, v + a * s + z * c, y - 0.45], 0.07);
  L.mat('glow', [86, 66, 36]).prism(L.rect(u, v, 2.06, 1.46, F.d), y - 1.35, y - 0.45, { roof: false });
}

// ---------- the Parachute Jump ----------
const JUMPRED = [186, 48, 38],
  FLARE = [[0, 7.4], [4, 6.4], [9, 5.3], [15, 4.3], [22, 3.5], [30, 2.95], [40, 2.6], [52, 2.4], [62, 2.4]],
  girth = (y) => {
    for (let i = 0; i + 1 < FLARE.length; i++)
      if (y <= FLARE[i + 1][0]) return FLARE[i][1] + ((FLARE[i + 1][1] - FLARE[i][1]) * (y - FLARE[i][0])) / (FLARE[i + 1][0] - FLARE[i][0]);
    return 2.4;
  },
  RAINBOW = [[255, 40, 40], [255, 150, 30], [255, 226, 70], [50, 235, 110], [50, 150, 255], [170, 70, 255], [255, 70, 180]];
function parachuteJump(L) {
  const [cu, cv] = L.local(JUMP),
    g = L.ground(cu, cv),
    pt = (r, t, y) => [cu + r * Math.cos(t), cv + r * Math.sin(t), g + y],
    leg = (k, y) => pt(girth(y), (k / 6) * 6.28319, y),
    LV = [0, 4, 9, 14, 18.5, 22.5, 26.5, 30.5, 34.5, 38.5, 42.5, 46.5, 50.5, 54.5, 58.5, 62.5, 66.5, 70.5, 74.5],
    // a bulb facing straight out from the mast
    bulb = (r, t, y, w) => {
      const a = [-Math.sin(t) * w, Math.cos(t) * w],
        c = pt(r, t, y);
      L.quad([c[0] - a[0], c[1] - a[1], c[2] - w], [c[0] + a[0], c[1] + a[1], c[2] - w], [c[0] + a[0], c[1] + a[1], c[2] + w], [c[0] - a[0], c[1] - a[1], c[2] + w]);
    };
  // low round base
  L.mat('concrete', [168, 160, 148]).cyl(cu, cv, 8.4, g - 0.6, g + 0.45, 24);
  paint(L, JUMPRED, 0.7, 'red');
  for (let k = 0; k < 6; k++) {
    for (let i = 0; i + 1 < LV.length; i++) {
      const [a, b] = [LV[i], LV[i + 1]];
      L.beam(leg(k, a), leg(k, b), 0.24 - i * 0.004);
      L.beam(leg(k, b), leg(k + 1, b), 0.1);
      L.beam(leg(k, a), leg(k + 1, b), 0.06).beam(leg(k + 1, a), leg(k, b), 0.06);
    }
  }
  // twelve cantilevered arms, a pair of trusses each, carrying the ring
  const RT = 13.4,
    under = [[2.4, 61], [3.6, 65], [6, 68.6], [9.4, 71.8], [RT, 74.4]],
    over = [[2.4, 74.6], [5, 75.2], [9, 75.7], [RT, 75.6]],
    N = 24,
    ring = (r, y, w) => {
      for (let k = 0; k < N; k++) L.beam(pt(r, (k / N) * 6.28319, y), pt(r, ((k + 1) / N) * 6.28319, y), w);
    };
  for (let k = 0; k < 12; k++)
    for (const o of [-0.42, 0.42]) {
      const t = ((k + 0.5) / 12) * 6.28319,
        q = ([r, y]) => {
          const p = pt(r, t, y);
          return [p[0] - Math.sin(t) * o, p[1] + Math.cos(t) * o, p[2]];
        };
      for (let i = 0; i + 1 < under.length; i++) L.beam(q(under[i]), q(under[i + 1]), 0.14);
      for (let i = 0; i + 1 < over.length; i++) L.beam(q(over[i]), q(over[i + 1]), 0.13);
      L.beam(q(over[1]), q(under[2]), 0.07).beam(q(under[2]), q(over[2]), 0.07).beam(q(over[2]), q(under[3]), 0.07);
      L.beam(q(over[1]), q(under[1]), 0.07);
    }
  ring(RT, 75.6, 0.17);
  ring(RT, 74.4, 0.17);
  ring(8, 75.55, 0.11);
  ring(9.4, 71.8, 0.1);
  for (let k = 0; k < N; k++) L.beam(pt(RT, (k / N) * 6.28319, 74.4), pt(RT, ((k + 1) / N) * 6.28319, 75.6), 0.07);
  L.cyl(cu, cv, 2.7, g + 74.5, g + 74.8, 6).lathe(cu, cv, [[g + 74.8, 0.5], [g + 78, 0.25], [g + 80, 0.05]], 6);
  // lights: bands of colour climb the mast and burst along the arms
  for (let y = 2, i = 0; y < 74; y += 1.45, i++) {
    L.mat('glow', RAINBOW[Math.floor(y / 5.2) % 7]);
    for (let k = 0; k < 6; k++) {
      bulb(girth(y) + 0.32, (k / 6) * 6.28319, y, 0.15);
      if (i % 2) {
        const h = girth(y) * 0.866 + 0.2;
        bulb(h, ((k + 0.5) / 6) * 6.28319, y, 0.13);
      }
    }
  }
  for (let k = 0; k < 12; k++) {
    const t = ((k + 0.5) / 12) * 6.28319;
    for (let i = 0; i < 12; i++) {
      const f = (i + 0.5) / 12,
        j = Math.min(3, Math.floor(f * 4)),
        m = f * 4 - j,
        r = under[j][0] + (under[j + 1][0] - under[j][0]) * m,
        y = under[j][1] + (under[j + 1][1] - under[j][1]) * m;
      L.mat('glow', RAINBOW[(5 + Math.floor(i / 3)) % 7]);
      bulb(r + 0.3, t, y - 0.2, 0.17);
    }
  }
  for (let k = 0; k < 72; k++) {
    L.mat('glow', RAINBOW[Math.floor(k / 6) % 2 ? 4 : 6]);
    bulb(RT + 0.24, (k / 72) * 6.28319, 75, 0.19);
    if (k % 6 === 0) L.bead(...pt(RT, (k / 72) * 6.28319, 75.8));
  }
  for (let y = 12; y < 74; y += 8) L.bead(...pt(0, 0, y));
  L.light(...pt(0, 0, 0).slice(0, 2), 20, [0.85, 0.25, 0.35]);
  for (let k = 0; k < 4; k++) L.light(...pt(13, k * 1.571 + 0.6, 0).slice(0, 2), 12, k % 2 ? [0.35, 0.4, 0.95] : [0.8, 0.25, 0.7]);
}

// ---------- the boardwalk ----------
const WEST = -374,
  EAST = 352,
  HALF = 12; // the Riegelmann Boardwalk is 24 m wide
function boardwalk(L) {
  // the deck lies just above the sand, level across its sea half, so walkers stay on it
  const ST = 11,
    n = Math.round((EAST - WEST) / ST),
    U = (i) => WEST + ((EAST - WEST) * i) / n,
    row = Array.from({ length: n + 1 }, (_, i) => {
      let c = -9,
        h = -9;
      for (const d of [-7, 0, 7]) {
        c = Math.max(c, L.ground(U(i) + d, 0), L.ground(U(i) + d, -HALF), L.ground(U(i) + d, -HALF / 2));
        h = Math.max(h, L.ground(U(i) + d, HALF), L.ground(U(i) + d, HALF / 2));
      }
      return [c + 0.14, Math.max(c, h) + 0.14];
    }),
    deck = (u, v) => {
      const f = Math.max(0, Math.min(n - 0.001, ((u - WEST) / (EAST - WEST)) * n)),
        i = Math.floor(f),
        a = row[i],
        b = row[i + 1],
        c = a[0] + (b[0] - a[0]) * (f - i),
        h = a[1] + (b[1] - a[1]) * (f - i);
      return c + (h - c) * Math.max(0, v / HALF);
    },
    X = (x) => (x - AT[0]) / Math.cos(YAW); // u of a map x on the centre line
  const strips = [[-12, -11.5, [104, 82, 60]], [-11.5, -5, [150, 124, 94]], [-5, -4.5, [112, 88, 64]], [-4.5, 0, [140, 115, 87]], [0, 4.5, [140, 115, 87]], [4.5, 5, [112, 88, 64]], [5, 12, [152, 127, 97]]];
  for (let i = 0; i < n; i++) {
    const a = U(i),
      b = U(i + 1);
    for (const [v0, v1, c] of strips) L.mat('wood', c).quad([a, v0, deck(a, v0)], [b, v0, deck(b, v0)], [b, v1, deck(b, v1)], [a, v1, deck(a, v1)]);
    L.mat('wood', [92, 74, 56]);
    L.quad([a, -HALF, L.ground(a, -HALF) - 0.5], [b, -HALF, L.ground(b, -HALF) - 0.5], [b, -HALF, deck(b, -HALF)], [a, -HALF, deck(a, -HALF)]);
    L.quad([b, HALF, L.ground(b, HALF) - 0.5], [a, HALF, L.ground(a, HALF) - 0.5], [a, HALF, deck(a, HALF)], [b, HALF, deck(b, HALF)]);
  }
  for (const [u, s] of [[WEST, 1], [EAST, -1]])
    L.quad([u, HALF * s, -1], [u, -HALF * s, -1], [u, -HALF * s, deck(u, -HALF * s)], [u, HALF * s, deck(u, HALF * s)]);
  // steel railing on the sea side, open at the pier, the beach pavilions and the steps
  const gaps = [[1268, 7], [1356, 6], [1427, 9], [1464, 7], [1540, 2.5], [1628, 12], [1735, 2.5], [1850, 2.5], [1940, 12]].map(([x, w]) => [X(x), w]),
    open = (u) => gaps.some(([c, w]) => Math.abs(u - c) < w),
    P = (EAST - WEST) / n / 4,
    m = n * 4;
  paint(L, [92, 100, 104]);
  for (let i = 0; i <= m; i++) {
    const u = WEST + i * P,
      y = deck(u, -11.8);
    if (open(u)) continue;
    L.beam([u, -11.8, y - 0.1], [u, -11.8, y + 1.08], 0.04);
    // rails run over two bays unless a gap is near
    const k = i % 2 === 0 && !open(u + P) && !open(u + 2 * P) ? 2 : i % 2 && !(i > 0 && !open(u - P) && !open(u + P)) ? 1 : i % 2 === 0 && !open(u + P) ? 1 : 0;
    if (!k || i + k > m) continue;
    const w = u + k * P,
      e = deck(w, -11.8);
    L.beam([u, -11.8, y + 1.08], [w, -11.8, e + 1.08], 0.045);
    for (const h of [0.38, 0.72]) bar(L, [u, -11.8, y + h], [w, -11.8, e + h], 0.025);
  }
  for (const [c, w] of gaps)
    if (w < 3) {
      const y = deck(c, -12),
        q = L.ground(c, -13.5);
      L.mat('wood', [128, 104, 78]).stairs([c, -13.4], [c, -12.02], w * 2 - 0.4, q - 0.1, y, 3);
    }
  // benches facing the sea
  for (let u = WEST + 14; u < EAST - 8; u += 15.5) {
    if (open(u - 2) || open(u + 2)) continue;
    const y = deck(u, -9.6);
    paint(L, [86, 88, 90]);
    for (const s of [-0.95, 0.95]) L.box(u + s, -9.55, 0.09, 0.62, y, y + 0.44);
    L.mat('wood', [134, 96, 62]).box(u, -9.62, 2.3, 0.5, y + 0.44, y + 0.5, 0, true);
    L.quad([u - 1.15, -9.32, y + 0.6], [u + 1.15, -9.32, y + 0.6], [u + 1.15, -9.2, y + 1.02], [u - 1.15, -9.2, y + 1.02]);
    L.quad([u + 1.15, -9.28, y + 0.6], [u - 1.15, -9.28, y + 0.6], [u - 1.15, -9.16, y + 1.02], [u + 1.15, -9.16, y + 1.02]);
  }
  // lamps with a pair of globes, down both sides in turn
  for (let i = 0, u = WEST + 6; u < EAST; u += 21, i++) {
    const v = i % 2 ? 7.6 : -7.6,
      y = deck(u, v);
    L.mat('metal', [52, 66, 62]).cyl(u, v, 0.2, y, y + 0.7, 6, 0.12).cyl(u, v, 0.08, y + 0.7, y + 5.2, 5, 0.06);
    L.beam([u - 0.75, v, y + 4.85], [u + 0.75, v, y + 4.85], 0.05);
    L.mat('glow', [255, 214, 150]);
    for (const s of [-0.75, 0.75]) L.lathe(u + s, v, [[y + 4.9, 0.08], [y + 5.07, 0.25], [y + 5.28, 0.25], [y + 5.45, 0.02]], 6);
    L.light(u, v, 13, [1, 0.78, 0.5]).bead(u, v, y + 5.2);
  }
  // food stands along the park side
  const S = [
    [1343, 'HOT DOGS', [206, 34, 30]],
    [1360, 'ICE CREAM', [226, 92, 146]],
    [1557, 'CLAMS', [34, 100, 178]],
    [1575, 'HOT DOGS', [206, 34, 30]],
    [1738, 'CORN DOGS', [232, 156, 30]],
    [1755, 'CLAMS', [34, 100, 178]],
    [1806, 'LEMONADE', [226, 178, 34]],
    [1853, 'FRIES', [206, 34, 30]],
  ];
  for (const [x, w, c] of S) stand(L, X(x), HALF + 2.9, w, c, deck);
}
function stand(L, u, v, word, c, deck) {
  const y = deck(u, HALF) + 0.02,
    lo = L.ground(u, v) - 0.6,
    W = 8.4,
    D = 4.6,
    f = v - D / 2;
  paint(L, WHITE).box(u, v, W, D, Math.min(lo, y - 0.3), y + 3);
  paint(L, c).box(u, f - 0.12, W, 0.22, y + 0.02, y + 1.02);
  L.mat('metal', [190, 190, 186]).box(u, f - 0.2, W - 0.4, 0.5, y + 1.02, y + 1.09, 0, true);
  L.mat('glow', [122, 92, 50]).quad([u - W / 2 + 0.5, f - 0.03, y + 1.1], [u + W / 2 - 0.5, f - 0.03, y + 1.1], [u + W / 2 - 0.5, f - 0.03, y + 2.45], [u - W / 2 + 0.5, f - 0.03, y + 2.45]);
  // things on the shelves behind the counter
  for (let i = 0; i < 6; i++) paint(L, [c, WHITE, [60, 120, 70], [240, 190, 60]][i % 4]).box(u - 3 + i * 1.2, f - 0.06, 0.5, 0.05, y + 1.1, y + 1.5 + (i % 3) * 0.15);
  for (let i = 0; i < 10; i++) {
    paint(L, i % 2 ? WHITE : c, 0.25);
    const a = u - W / 2 - 0.2 + (i * (W + 0.4)) / 10,
      b = a + (W + 0.4) / 10;
    both(L, [a, f - 1.7, y + 2.35], [b, f - 1.7, y + 2.35], [b, f - 0.02, y + 2.95], [a, f - 0.02, y + 2.95]);
    both(L, [a, f - 1.7, y + 2.1], [b, f - 1.7, y + 2.1], [b, f - 1.7, y + 2.35], [a, f - 1.7, y + 2.35]);
  }
  paint(L, c, 0.3).box(u, f + 0.15, W, 0.2, y + 3, y + 4.35);
  L.mat('glow', [255, 224, 140]);
  sign(L, word, u, f - 0.02, y + 3.25, 0, 0.88, 0.06);
  L.light(u, f - 2, 9, [1, 0.78, 0.48]);
}

// ---------- the small rides ----------
function dropTower(L, [u, v]) {
  const g = L.ground(u, v),
    H = 34,
    w = 0.8,
    q = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, b]) => [u + a, v + b]);
  L.mat('concrete', [150, 148, 142]).box(u, v, 7, 7, g - 0.5, g + 0.4);
  paint(L, [236, 232, 220], 0.7, 'blue');
  for (let i = 0; i < 4; i++) {
    const a = q[i],
      b = q[(i + 1) % 4];
    L.beam([...a, g], [...a, g + H], 0.11);
    for (let k = 0; k < 12; k++) {
      const y = g + 0.6 + (k * (H - 0.6)) / 12,
        y1 = y + (H - 0.6) / 12;
      L.beam([...(k % 2 ? a : b), y], [...(k % 2 ? b : a), y1], 0.05);
      if (k % 2) L.beam([...a, y1], [...b, y1], 0.05);
    }
  }
  // gondola part of the way up, seats all round
  const y = g + 23;
  paint(L, [230, 120, 24], 0.6).lathe(u, v, [[y, 1.5], [y + 0.4, 1.8], [y + 1.7, 1.7], [y + 1.9, 1.3]], 12);
  for (let k = 0; k < 12; k++) {
    const t = (k / 12) * 6.28319;
    paint(L, k % 2 ? [36, 96, 186] : [214, 40, 36], 0.4).box(u + Math.cos(t) * 2.05, v + Math.sin(t) * 2.05, 0.5, 0.6, y, y + 1.5, t, true);
  }
  paint(L, [230, 120, 24], 0.7).box(u, v, 3, 3, g + H, g + H + 1.1, 0, true);
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 17; k++) {
      L.mat('glow', RAINBOW[(k + i) % 7]);
      const a = (i * Math.PI) / 2 + Math.PI / 4,
        c = [u + Math.cos(a) * 1.32, v + Math.sin(a) * 1.32],
        s = [-Math.sin(a) * 0.13, Math.cos(a) * 0.13],
        z = g + 1.5 + k * 2;
      L.quad([c[0] - s[0], c[1] - s[1], z - 0.6], [c[0] + s[0], c[1] + s[1], z - 0.6], [c[0] + s[0], c[1] + s[1], z + 0.6], [c[0] - s[0], c[1] - s[1], z + 0.6]);
    }
  L.bead(u, v, g + H + 1.4).light(u, v, 12, [0.4, 0.5, 1]);
}
function carousel(L, [u, v]) {
  const g = Math.max(L.ground(u, v), L.ground(u + 7, v), L.ground(u - 7, v)) + 0.1,
    R = 8.2;
  L.mat('wood', [150, 116, 82]).cyl(u, v, 7.6, g - 0.6, g + 0.45, 24);
  paint(L, [232, 214, 170], 0.5).cyl(u, v, 2, g + 0.45, g + 4.6, 12);
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * 6.28319,
      b = ((k + 1) / 24) * 6.28319,
      p = (r, t, y) => [u + Math.cos(t) * r, v + Math.sin(t) * r, y];
    paint(L, k % 2 ? WHITE : [204, 34, 36], 0.4);
    L.tri(p(R, a, g + 4.9), p(R, b, g + 4.9), [u, v, g + 7.8]);
    L.tri(p(R, b, g + 4.9), p(R, a, g + 4.9), [u, v, g + 5]);
    paint(L, k % 2 ? [226, 176, 52] : [36, 96, 168], 0.5);
    both(L, p(R, a, g + 4.1), p(R, b, g + 4.1), p(R, b, g + 4.95), p(R, a, g + 4.95));
    L.mat('glow', BULB);
    for (const y of [4.15, 4.9]) L.quad(p(R + 0.06, a + 0.1, g + y - 0.09), p(R + 0.06, a + 0.125, g + y - 0.09), p(R + 0.06, a + 0.125, g + y + 0.09), p(R + 0.06, a + 0.1, g + y + 0.09));
  }
  L.mat('glow', BULB).ball(u, v, g + 8, 0.3, 6);
  for (let k = 0; k < 14; k++) {
    const t = (k / 14) * 6.28319,
      r = k % 2 ? 6.4 : 4.4,
      y = g + 1.15 + 0.35 * Math.sin(k * 2.1),
      c = [u + Math.cos(t) * r, v + Math.sin(t) * r],
      f = [-Math.sin(t), Math.cos(t)],
      P = (a, h) => [c[0] + f[0] * a, c[1] + f[1] * a, y + h];
    L.mat('copper', [214, 170, 70]).beam(P(0, -0.7), P(0, g + 4.4 - y), 0.035);
    paint(L, [[240, 236, 226], [122, 76, 48], [48, 44, 46], [206, 190, 168]][k % 4], 0.4);
    L.box(...c, 1.15, 0.4, y, y + 0.5, t + Math.PI / 2, true);
    L.beam(P(0.5, 0.35), P(0.85, 0.95), 0.14).beam(P(0.8, 0.95), P(1.15, 0.72), 0.1);
    for (const a of [0.45, -0.45]) L.beam(P(a, 0.1), P(a + 0.3 * Math.sign(a), -0.5), 0.06);
    paint(L, [[204, 34, 36], [36, 96, 168], [226, 176, 52]][k % 3]).box(...c, 0.45, 0.46, y + 0.12, y + 0.56, t + Math.PI / 2);
  }
  L.light(u, v, 14, [1, 0.76, 0.44]);
}
function swings(L, [u, v]) {
  const g = L.ground(u, v);
  L.mat('concrete', [150, 148, 142]).cyl(u, v, 4, g - 0.5, g + 0.4, 16);
  paint(L, [240, 200, 60], 0.6).lathe(u, v, [[g + 0.4, 1], [g + 2.4, 0.65], [g + 11, 0.6], [g + 11.6, 1.6]], 10);
  paint(L, [36, 96, 186], 0.6).lathe(u, v, [[g + 11.5, 1.6], [g + 11.9, 5.4], [g + 12.9, 5.4]], 16, { smooth: false });
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * 6.28319,
      b = ((k + 1) / 16) * 6.28319,
      p = (r, t, y) => [u + Math.cos(t) * r, v + Math.sin(t) * r, g + y];
    paint(L, k % 2 ? WHITE : [226, 92, 40], 0.5).tri(p(5.4, a, 12.9), p(5.4, b, 12.9), p(0, 0, 14.6));
    L.mat('glow', k % 2 ? [255, 206, 138] : [90, 170, 255]);
    L.quad(p(5.44, a + 0.08, 12.15), p(5.44, b - 0.08, 12.15), p(5.44, b - 0.08, 12.45), p(5.44, a + 0.08, 12.45));
    const h = p(5, a, 11.8),
      s = p(7.7, a, 5.4);
    L.mat('cable', [150, 150, 150]).beam(h, s, 0.03);
    paint(L, k % 2 ? [204, 34, 36] : [240, 236, 226]).box(s[0], s[1], 0.5, 0.55, s[2] - 0.45, s[2] - 0.3, a, true);
    L.box(s[0] + Math.cos(a) * 0.25, s[1] + Math.sin(a) * 0.25, 0.08, 0.55, s[2] - 0.3, s[2] + 0.3, a, true);
  }
  L.light(u, v, 13, [0.6, 0.6, 0.9]);
}

// ---------- seen from the other side of the bay ----------
function farJump(L) {
  const [u, v] = L.local(JUMP),
    g = L.ground(u, v),
    p = (r, t, y) => [u + r * Math.cos(t), v + r * Math.sin(t), g + y];
  paint(L, JUMPRED, 0.7, 'red');
  L.lathe(u, v, [[g, 6], [g + 9, 4], [g + 22, 2.6], [g + 40, 1.9], [g + 62, 1.8], [g + 75, 1.9]], 6);
  for (let k = 0; k < 12; k++) {
    const t = ((k + 0.5) / 12) * 6.28319,
      a = ((k - 0.5) / 12) * 6.28319;
    L.beam(p(2, t, 63), p(13.4, t, 75), 0.32).beam(p(2, t, 75.4), p(13.4, t, 75.4), 0.25);
    L.beam(p(13.4, a, 75), p(13.4, t, 75), 0.5);
  }
  for (let i = 0; i < 9; i++) {
    L.mat('glow', RAINBOW[i % 7]);
    const y = 4 + i * 7.6;
    L.lathe(u, v, [[g + y, girth(y) + 0.1], [g + y + 1.3, girth(y) + 0.1]], 6);
  }
  L.mat('glow', RAINBOW[6]).lathe(u, v, [[g + 74.6, 13.9], [g + 75.4, 13.9]], 16);
  for (let k = 0; k < 6; k++) L.bead(...p(13.4, k * 1.047, 75.8));
}
function farWheel(L) {
  const { at, on } = wheelFrame(L),
    n = 20;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.28319,
      b = ((k + 1) / n) * 6.28319;
    paint(L, TEAL, 0.5, 'cool').beam(on(RIM, a, 0), on(RIM, b, 0), 0.5);
    L.mat('glow', [150, 255, 214]);
    both(L, on(RIM + 0.55, a, 0), on(RIM + 0.55, b, 0), on(RIM + 1.1, b, 0), on(RIM + 1.1, a, 0));
  }
  paint(L, TEAL, 0.5, 'cool');
  for (let k = 0; k < 8; k++) L.beam(on(1, (k / 8) * 6.28319, 0), on(RIM, (k / 8) * 6.28319, 0), 0.22);
  for (let k = 0; k < 12; k++) L.beam(on(8.8, (k / 12) * 6.28319, 0), on(8.8, ((k + 1) / 12) * 6.28319, 0), 0.25);
  paint(L, WHITE, 0.6);
  for (const a of [-1, 1]) L.beam(at(a * 11.5, 0, -5), at(0, HUB, -4), 0.45).beam(at(a * 11.5, 0, 5), at(0, HUB, 4), 0.45);
  L.mat('glow', [255, 46, 38]);
  for (const y of [2.4, -4.2]) both(L, at(-6, HUB + y, -5), at(6, HUB + y, -5), at(6, HUB + y + 1.6, -5), at(-6, HUB + y + 1.6, -5));
}
function farCyclone(L) {
  const R = coasterCurve(L, 14);
  R.forEach((r, i) => {
    const q = R[(i + 1) % R.length];
    paint(L, WHITE, 0.45).beam(r.p, q.p, 0.4);
    if (r.p[2] > 12) L.beam([r.p[0], r.p[1], L.ground(r.p[0], r.p[1])], r.p, 0.3);
    if (i % 3 === 0) L.bead(...r.p);
  });
}
