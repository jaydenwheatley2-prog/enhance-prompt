// The Flatiron Building (1902) and the Metropolitan Life clock tower (1909) on Madison Square.
// Local axes are plain map axes: u east, v north. Floors are 3.95 m so the lit rooms behind the windows line up.
const F0 = [874, 3442.8],
  at = (x, n) => [x - F0[0], n - F0[1]],
  FL = 3.95;
// sharp corners of the Flatiron's triangle: Fifth Avenue & 22nd, Broadway & 22nd, and where the long sides would meet
const SW = at(854.5, 3428.8),
  SE = at(880.8, 3414),
  NO = at(883.8, 3481.8);
// Met Life Tower, counter-clockwise from its west corner. Sides: 0 south, 1 east (both against the block), 2 on 24th Street, 3 on Madison Avenue
const MET = [at(1051, 3468.6), at(1073.6, 3456.2), at(1084.4, 3476), at(1061.8, 3488.2)],
  METTOP = [at(1060.6, 3471), at(1070, 3465.8), at(1074.4, 3473.6), at(1064.8, 3478.8)],
  MC = at(1067.5, 3472.3);
const LIME = [192, 183, 164],
  LIMED = [104, 97, 85],
  TERRA = [203, 190, 163],
  TERRA2 = [182, 168, 141],
  COPPER = [112, 70, 46],
  GLASS = [62, 74, 82],
  MARBLE = [222, 217, 205],
  MARBLE2 = [196, 190, 177],
  GOLD = [226, 170, 62],
  INK = [22, 30, 52];

// seeds for which the shader draws a shop that is open and lit rather than shuttered (worked out from its hash)
const h21 = (a, b) => {
  const g = Math.fround, // in the same 32-bit steps as the graphics card
    f = (x) => g(x - Math.floor(x)),
    m = (x, y) => g(g(x) * g(y)),
    x = f(m(a, 0.1031)),
    y = f(m(b, 0.1031)),
    d = g(g(m(x, g(y + g(33.33))) + m(y, g(x + g(33.33)))) + m(x, g(x + g(33.33))));
  return f(m(g(g(x + d) + g(y + d)), g(x + d)));
};
const openShop = (s) => {
  while (h21(s * 3.1, s * 7.7) > 0.75 || h21(s, s) > 0.4) s = (s % 250) + 1;
  return s;
};
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// push a counter-clockwise polygon outwards with mitred corners
function offset(P, d) {
  return P.map((p, i) => {
    const a = P[(i + P.length - 1) % P.length],
      b = P[(i + 1) % P.length],
      n = (s, e) => {
        const l = Math.hypot(e[0] - s[0], e[1] - s[1]);
        return [(e[1] - s[1]) / l, (s[0] - e[0]) / l];
      },
      m = n(a, p),
      k = n(p, b),
      f = d / (1 + m[0] * k[0] + m[1] * k[1]);
    return [p[0] + (m[0] + k[0]) * f, p[1] + (m[1] + k[1]) * f];
  });
}
// a moulding swept round a polygon. rows: [[y, how far out], ...] from the bottom up
function mould(L, P, rows) {
  for (let i = 0; i + 1 < rows.length; i++) L.loft(offset(P, rows[i][1]), rows[i][0], offset(P, rows[i + 1][1]), rows[i + 1][0]);
}
const band = (L, P, y0, y1, o) =>
  mould(L, P, [
    [y0, 0],
    [y0, o],
    [y1, o],
    [y1, 0],
  ]);
// a stretch of wall from a to b, seen from outside. s runs along it, o is how far out, y up
function run(L, a, b, off = 0) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    dx = (b[0] - a[0]) / l,
    dy = (b[1] - a[1]) / l,
    P = (s, o, y) => [a[0] + dx * s + dy * (o + off), a[1] + dy * s - dx * (o + off), y];
  const W = {
    L,
    l,
    P,
    rot: Math.atan2(dy, dx),
    q: (p, q, r, t) => L.quad(P(...p), P(...q), P(...r), P(...t)),
    face(s0, s1, y0, y1, o = 0) {
      L.quad(P(s0, o, y0), P(s1, o, y0), P(s1, o, y1), P(s0, o, y1));
    },
    up(s0, s1, y, o0, o1) {
      L.quad(P(s0, o1, y), P(s1, o1, y), P(s1, o0, y), P(s0, o0, y));
    },
    down(s0, s1, y, o0, o1) {
      L.quad(P(s0, o0, y), P(s1, o0, y), P(s1, o1, y), P(s0, o1, y));
    },
    left(s, y0, y1, o0, o1) {
      L.quad(P(s, o0, y0), P(s, o1, y0), P(s, o1, y1), P(s, o0, y1));
    },
    right(s, y0, y1, o0, o1) {
      L.quad(P(s, o1, y0), P(s, o0, y0), P(s, o0, y1), P(s, o1, y1));
    },
    // a block standing out of the wall
    block(s0, s1, y0, y1, o0, o1, ends = true) {
      W.face(s0, s1, y0, y1, o1);
      W.up(s0, s1, y1, o0, o1);
      W.down(s0, s1, y0, o0, o1);
      if (ends) {
        W.left(s0, y0, y1, o0, o1);
        W.right(s1, y0, y1, o0, o1);
      }
    },
    // a course of rusticated stone: its front and the one edge you can see
    course(s0, s1, y0, y1, o) {
      W.face(s0, s1, y0, y1, o);
      y0 > 1.7 ? W.down(s0, s1, y0, 0, o) : W.up(s0, s1, y1, 0, o);
    },
    // an upright bar, open at both ends
    post(s0, s1, y0, y1, o0, o1) {
      W.face(s0, s1, y0, y1, o1);
      W.left(s0, y0, y1, o0, o1);
      W.right(s1, y0, y1, o0, o1);
    },
    // glass with rooms behind it. n panes across, one shader floor every 3.95 m
    pane(s0, s1, y0, y1, o, n, seed) {
      L.facade('glass', GLASS, { seed });
      pane(L, P(s0, o, y0), P(s1, o, y0), P(s1, o, y1), P(s0, o, y1), 1.55 * n, 0.06, 1.55 * n - 0.06);
    },
    shop(s0, s1, y1, o, seed) {
      L.facade('glass', [58, 50, 44], { shop: true, seed: openShop(seed) });
      const w = s1 - s0,
        t = Math.max(1.4, w / 0.85);
      pane(L, P(s0, o, 0), P(s1, o, 0), P(s1, o, y1), P(s0, o, y1), t, t * 0.075, t * 0.925);
    },
    ring(c, y, r0, r1, o, n = 32, a0 = 0, a1 = 6.28319) {
      const g = (r, i) => P(c + r * Math.cos(a0 + ((a1 - a0) * i) / n), o, y + r * Math.sin(a0 + ((a1 - a0) * i) / n));
      for (let i = 0; i < n; i++)
        r0 > 0 ? L.quad(g(r0, i), g(r1, i), g(r1, i + 1), g(r0, i + 1)) : L.tri(P(c, o, y), g(r1, i), g(r1, i + 1));
    },
    // the edge of a disc: from o0 out to o1, facing away from the centre, or towards it
    rim(c, y, r, o0, o1, n = 32, inward = false, a0 = 0, a1 = 6.28319) {
      const g = (o, i) => P(c + r * Math.cos(a0 + ((a1 - a0) * i) / n), o, y + r * Math.sin(a0 + ((a1 - a0) * i) / n));
      for (let i = 0; i < n; i++)
        inward ? L.quad(g(o0, i), g(o1, i), g(o1, i + 1), g(o0, i + 1)) : L.quad(g(o1, i), g(o0, i), g(o0, i + 1), g(o1, i + 1));
    },
    // wall over a round arch, with its soffit and jambs
    arch(c, w, y0, y1, top, d, n = 8) {
      const r = w / 2,
        ys = y1 - r,
        g = (i, o) => [c - r * Math.cos((i / n) * Math.PI), o, ys + r * Math.sin((i / n) * Math.PI)];
      for (let i = 0; i < n; i++) {
        const p = g(i, 0),
          q = g(i + 1, 0);
        W.q(p, q, [q[0], 0, top], [p[0], 0, top]);
        W.q(g(i, -d), g(i + 1, -d), q, p);
      }
      W.right(c - r, y0, ys, -d, 0);
      W.left(c + r, y0, ys, -d, 0);
      W.up(c - r, c + r, y0, -d, 0);
    },
  };
  return W;
}
function pane(L, a, b, c, d, len, u0, u1) {
  const B = L.B;
  B.base = 0;
  B.top = 80;
  B.len = len;
  B.quad(L.p(a), L.p(b), L.p(c), L.p(d), u0, u1);
}
// wall with a grid of windows. cols: [{ c, w, n: panes across, bars: [[from, to] stone mullions] }], rows: [[sill, head], ...]
// o: wall and frame call the material; depth of the reveal; rails: 0 for no meeting rail; panel: raised panels under the windows;
// open: sills and heads are left to the bands that run round the building
function windows(W, s0, s1, yA, yB, cols, rows, o) {
  const d = o.depth || 0.36,
    L = W.L;
  o.wall();
  let s = s0;
  for (const { c, w } of cols) {
    W.face(s, c - w / 2, yA, yB);
    s = c + w / 2;
    let y = yA;
    W.right(c - w / 2, rows[0][0], rows[rows.length - 1][1], -d, 0);
    W.left(c + w / 2, rows[0][0], rows[rows.length - 1][1], -d, 0);
    for (const [a, b] of rows) {
      W.face(c - w / 2, c + w / 2, y, a);
      if (!o.open) {
        W.up(c - w / 2, c + w / 2, a, -d, 0);
        W.down(c - w / 2, c + w / 2, b, -d, 0);
      }
      y = b;
    }
    W.face(c - w / 2, c + w / 2, y, yB);
  }
  for (const { bars } of cols) for (const [a, b] of bars || []) W.post(a, b, rows[0][0] - 0.3, rows[rows.length - 1][1] + 0.3, -d, 0.07);
  W.face(s, s1, yA, yB);
  if (o.panel)
    for (const { c, w } of cols)
      for (const [a] of rows) {
        const h = w / 2 - 0.12,
          y0 = a - 1.02,
          y1 = a - 0.3,
          i = 0.16,
          e = 0.1;
        o.panel();
        W.face(c - h + i, c + h - i, y0 + i, y1 - i, e);
        W.q([c - h, 0, y0], [c + h, 0, y0], [c + h - i, e, y0 + i], [c - h + i, e, y0 + i]);
        W.q([c - h + i, e, y1 - i], [c + h - i, e, y1 - i], [c + h, 0, y1], [c - h, 0, y1]);
        W.q([c - h, 0, y0], [c - h + i, e, y0 + i], [c - h + i, e, y1 - i], [c - h, 0, y1]);
        W.q([c + h - i, e, y0 + i], [c + h, 0, y0], [c + h, 0, y1], [c + h - i, e, y1 - i]);
      }
  o.frame();
  const t = 0.09,
    z = -d + 0.08;
  for (const { c, w } of cols) {
    const a = rows[0][0],
      b = rows[rows.length - 1][1];
    W.face(c - w / 2, c - w / 2 + t, a, b, z);
    W.face(c + w / 2 - t, c + w / 2, a, b, z);
    if (o.rails !== 0) for (const [y0, y1] of rows) W.face(c - w / 2 + t, c + w / 2 - t, (y0 + y1) / 2 - 0.05, (y0 + y1) / 2 + 0.05, z);
  }
  cols.forEach(({ c, w, n }, i) => W.pane(c - w / 2, c + w / 2, rows[0][0], rows[rows.length - 1][1], -d, n || 1, (o.seed + i * 37) % 251));
}
const rowsOf = (k0, k1, a = 0.95, b = 3.25) => Array.from({ length: k1 - k0 + 1 }, (_, i) => [(k0 + i) * FL + a, (k0 + i) * FL + b]);

// ---- Flatiron
// round off a corner of the triangle. parts are shares of the turn; the points come back in order
function fillet(a, c, b, r, parts) {
  const h1 = Math.atan2(c[1] - a[1], c[0] - a[0]),
    h2 = Math.atan2(b[1] - c[1], b[0] - c[0]),
    turn = (h2 - h1 + 12.56637) % 6.28319,
    t = r * Math.tan(turn / 2),
    s = [c[0] - Math.cos(h1) * t, c[1] - Math.sin(h1) * t],
    m = [s[0] - Math.sin(h1) * r, s[1] + Math.cos(h1) * r];
  let f = 0;
  return [0, ...parts].map((p) => {
    f += p;
    const g = h1 - Math.PI / 2 + turn * f;
    return [m[0] + r * Math.cos(g), m[1] + r * Math.sin(g)];
  });
}
// the outline as runs of wall: points, and for each the windows on the stretch that follows (as shares of its length)
function flatironPlan() {
  const sw = fillet(NO, SW, SE, 2.4, [0.28, 0.44, 0.28]),
    se = fillet(SW, SE, NO, 2.48, [0.17, 0.16, 0.34, 0.16, 0.17]),
    no = fillet(SE, NO, SW, 1.15, [0.072, 0.237, 0.072, 0.238, 0.072, 0.237, 0.072]),
    P = [],
    add = (p, kind, n = 0) => P.push({ p, kind, n });
  sw.forEach((p, i) => add(p, i === 3 ? 'S' : 'c', i === 3 ? 8 : i === 1 ? 1 : 0));
  se.forEach((p, i) => add(p, i === 5 ? 'E' : 'c', i === 5 ? 18 : i === 2 ? 1 : 0));
  no.forEach((p, i) => add(p, i === 7 ? 'W' : 'n', i === 7 ? 18 : i % 2 && i < 7 ? 1 : 0));
  return P;
}
// the same outline on the floors where three shallow bays swell out of each long side
function baysPlan(plan, out) {
  const R = [];
  plan.forEach((e, i) => {
    if (e.kind !== 'E' && e.kind !== 'W') return R.push(e);
    const a = e.p,
      b = plan[(i + 1) % plan.length].p,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = [((b[1] - a[1]) / l) * out, (-(b[0] - a[0]) / l) * out],
      g = (k, o) => {
        const p = lerp2(a, b, k / 18);
        return [p[0] + n[0] * o, p[1] + n[1] * o];
      };
    let k = 0;
    for (const c of e.kind === 'E' ? [3, 0, 2, 0, 2, 0, 2] : [2, 0, 2, 0, 2, 0, 3])
      if (c) (R.push({ p: g(k, 0), kind: 'f', n: c }), (k += c));
      else {
        R.push({ p: g(k, 0), kind: 'o', n: 1 }, { p: g(k + 1, 1), kind: 'o', n: 1 }, { p: g(k + 2, 1), kind: 'o', n: 1 });
        k += 3;
      }
  });
  return R;
}
const pts = (plan) => plan.map((e) => e.p);
const eachRun = (L, plan, off, f) => {
  const P = offset(pts(plan), off);
  plan.forEach((e, i) => f(run(L, P[i], P[(i + 1) % P.length]), e, i));
};
// evenly spaced windows on a run
const cols = (W, e, w) =>
  Array.from({ length: e.n }, (_, i) => ({ c: ((i + 0.5) / e.n) * W.l, w: Math.min(w, (W.l / e.n) * (e.kind === 'n' ? 0.8 : 0.72)) }));

function flatiron(L) {
  const plan = flatironPlan(),
    bays = baysPlan(plan, 0.85),
    P = pts(plan),
    B = pts(bays),
    lime = () => L.mat('stone', LIME, { flood: 0.12 }),
    limed = () => L.mat('stone', LIMED, { flood: 0.08 }),
    terra = () => L.mat('stone', TERRA, { flood: 0.1 }),
    terra2 = () => L.mat('stone', TERRA2, { flood: 0.1 }),
    crown = () => L.mat('stone', TERRA, { flood: 0.22 }),
    copper = () => L.mat('metal', COPPER);
  const base = 0.35,
    y3 = 3 * FL;
  // base: three floors of rusticated limestone. Shop windows two bays wide, with a tall window over each
  limed();
  L.foot(offset(P, base));
  eachRun(L, plan, base, (W, e, i) => {
    const big = e.n / 2,
      rust = (s0, s1, y0, y1) => {
        for (let y = y0; y < y1 - 0.3; y += 0.66) W.course(s0, s1, y + 0.07, Math.min(y1, y + 0.66), 0.09);
      };
    if (big < 4) {
      // corners and the prow
      const c = cols(W, e, 1.2);
      if (!e.n) (limed(), W.face(0, W.l, 0, y3), lime(), rust(0, W.l, 0.3, y3 - 0.3));
      else {
        windows(W, 0, W.l, 0, y3, c, [[0.7, 3.2], [4.75, 7.3], [8.75, 11.05]], { wall: lime, frame: copper, seed: i * 11 });
      }
      return;
    }
    const step = W.l / big,
      w = step * 0.7;
    let s = 0;
    for (let k = 0; k < big; k++) {
      const c = (k + 0.5) * step,
        a = c - w / 2,
        b = c + w / 2,
        door = k === 4 && e.kind !== 'S';
      limed();
      W.face(s, a, 0, 2 * FL);
      W.right(a, 0, 7.6, -0.6, 0);
      W.left(b, 0, 7.6, -0.6, 0);
      W.face(a, b, 7.6, 2 * FL);
      W.down(a, b, 7.6, -0.6, 0);
      lime();
      rust(s, a, 0.45, 2 * FL);
      W.block(s, a, 0, 0.45, 0, 0.14, false);
      s = b;
      if (door) portal(W, c, w);
      else {
        W.shop(a, b, 4.1, -0.6, (k * 29 + i * 7) % 251);
        copper();
        W.block(a, b, 0, 0.5, -0.6, -0.38, false);
        W.block(a, b, 3.12, 3.35, -0.6, -0.44, false);
        for (const t of [0.34, 0.66]) W.post(a + w * t - 0.05, a + w * t + 0.05, 0.5, 4.1, -0.6, -0.48);
      }
      // floor plate between shop and second floor, then three lights with a transom
      lime();
      W.block(a, b, 4.05, 4.75, -0.6, -0.12, false);
      W.pane(a, b, 4.7, 7.6, -0.6, 3, (k * 41 + i * 13) % 251);
      copper();
      for (const t of [0, 0.3, 0.7, 1]) W.post(a + w * t - 0.09, a + w * t + 0.09, 4.75, 7.6, -0.6, -0.42);
      W.face(a, b, 6.75, 6.9, -0.46);
      W.face(a, b, 7.45, 7.6, -0.46);
    }
    limed();
    W.face(s, W.l, 0, 2 * FL);
    lime();
    rust(s, W.l, 0.45, 2 * FL);
    W.block(s, W.l, 0, 0.45, 0, 0.14, false);
    // third floor: single windows
    const c3 = cols(W, e, 1.5);
    windows(W, 0, W.l, 2 * FL, y3, c3, [[8.75, 11.05]], { wall: limed, frame: copper, seed: i * 17 });
    lime();
    let q = 0;
    for (const { c, w } of [...c3, { c: W.l, w: 0 }]) {
      rust(q, c - w / 2, 2 * FL + 0.15, y3 - 0.3);
      q = c + w / 2;
    }
  });
  lime();
  band(L, offset(P, base), 2 * FL - 0.12, 2 * FL + 0.12, 0.18);
  mould(L, P, [[y3 - 0.35, base], [y3 - 0.3, 0.6], [y3 - 0.05, 0.7], [y3 + 0.1, 0.95], [y3 + 0.3, 0.95], [y3 + 0.42, 0]]);
  // fourth floor: the change from limestone to terracotta, with roundels between the windows
  const disc = (y, r) => (W, e) => {
    if (e.n < 2) return;
    for (let k = 1; k < e.n; k++) {
      const c = (k / e.n) * W.l;
      W.ring(c, y, r * 0.62, r, 0.12, 8);
      W.rim(c, y, r, 0, 0.12, 8);
      W.ring(c, y, 0, r * 0.4, 0.09, 6);
    }
  };
  eachRun(L, plan, 0, (W, e, i) => windows(W, 0, W.l, y3, 4 * FL, cols(W, e, 1.5), rowsOf(3, 3), { wall: terra, frame: copper, seed: i * 19 }));
  terra2();
  eachRun(L, plan, 0, disc(3 * FL + 2.3, 0.46));
  terra();
  mould(L, P, [[4 * FL - 0.35, 0], [4 * FL - 0.2, 0.3], [4 * FL + 0.1, 0.42], [4 * FL + 0.25, 0]]);
  // fifth to sixteenth floors, with the three bays on the seventh to fourteenth
  const b0 = 6 * FL - 0.55,
    b1 = 6 * FL + 0.25,
    b2 = 14 * FL - 0.3,
    b3 = 14 * FL + 0.25,
    flat0 = pts(baysPlan(plan, 0));
  const shaft = (pl, yA, yB, k0, k1) =>
    eachRun(L, pl, 0, (W, e, i) =>
      windows(W, 0, W.l, yA, yB, cols(W, e, 1.5), rowsOf(k0, k1), {
        wall: terra,
        frame: copper,
        seed: i * 23 + k0,
        open: true,
        panel: e.kind === 'o' && terra2,
      }),
    );
  shaft(plan, 4 * FL, b0, 4, 5);
  shaft(bays, b1, b2, 6, 13);
  shaft(plan, b3, 16 * FL, 14, 15);
  terra2();
  L.loft(flat0, b0, B, b1);
  L.loft(B, b2, flat0, b3);
  for (let k = 4; k < 16; k++) {
    const p = k > 5 && k < 14 ? B : P,
      y = k * FL;
    terra();
    mould(L, p, [[y + 0.76, 0], [y + 0.76, 0.13], [y + 0.95, 0.13], [y + 0.95, -0.36]]);
    terra2();
    mould(L, p, [[y + 3.25, -0.36], [y + 3.25, 0.08], [y + 3.5, 0.08]]);
  }
  // crown
  crown();
  mould(L, P, [[16 * FL - 0.3, 0], [16 * FL - 0.2, 0.3], [16 * FL + 0.1, 0.5], [16 * FL + 0.3, 0.5], [16 * FL + 0.4, 0]]);
  eachRun(L, plan, 0, (W, e, i) => windows(W, 0, W.l, 16 * FL, 17 * FL, cols(W, e, 1.4), rowsOf(16, 16, 1.0, 3.1), { wall: crown, frame: copper, seed: i * 29 }));
  L.mat('stone', TERRA2, { flood: 0.22 });
  eachRun(L, plan, 0, disc(16 * FL + 2.05, 0.5));
  // eighteenth and nineteenth floors: tall arches between half columns
  const a0 = 17 * FL,
    a1 = 19 * FL;
  eachRun(L, plan, 0, (W, e, i) => {
    crown();
    const c = cols(W, e, 2);
    let s = 0;
    for (const o of c) {
      const w = o.w;
      W.face(s, o.c - w / 2, a0, a1);
      W.face(o.c - w / 2, o.c + w / 2, a0, a0 + 0.8);
      W.arch(o.c, w, a0 + 0.8, a1 - 0.75, a1, 0.5, 6);
      s = o.c + w / 2;
    }
    W.face(s, W.l, a0, a1);
    for (const o of c) {
      const r = o.w / 2,
        ys = a1 - 0.75 - r;
      W.ring(o.c, ys, r, r + 0.24, 0.12, 6, 0, Math.PI);
      W.rim(o.c, ys, r + 0.24, 0, 0.12, 6, false, 0, Math.PI);
      if (e.n > 1) W.block(o.c - 0.17, o.c + 0.17, a1 - 0.85, a1 - 0.3, 0, 0.24);
    }
    if (e.n > 1)
      for (let k = 0; k <= e.n; k++) {
        const [u, v] = W.P(Math.min(W.l - 0.3, Math.max(0.3, (k / e.n) * W.l)), 0.05, 0),
          h = W.rot - Math.PI / 2;
        L.lathe(u, v, [[a0 + 0.45, 0.42], [a0 + 0.95, 0.29], [a1 - 2.1, 0.25], [a1 - 1.65, 0.46], [a1 - 1.6, 0]], 5, { arc: [h - 1.571, h + 1.571] });
      }
    copper();
    for (const o of c) {
      const r = o.w / 2;
      W.block(o.c - r, o.c + r, 18 * FL - 0.45, 18 * FL + 0.55, -0.5, -0.3, false);
      W.face(o.c - 0.05, o.c + 0.05, a0 + 0.8, a1 - 0.8, -0.4);
      W.face(o.c - r, o.c - r + 0.09, a0 + 0.8, a1 - 0.8 - r, -0.4);
      W.face(o.c + r - 0.09, o.c + r, a0 + 0.8, a1 - 0.8 - r, -0.4);
    }
    c.forEach((o, k) => W.pane(o.c - o.w / 2, o.c + o.w / 2, a0 + 0.8, a1 - 0.7, -0.5, 1, (k * 31 + i * 5) % 251));
  });
  crown();
  band(L, P, 17 * FL - 0.1, 17 * FL + 0.3, 0.32);
  mould(L, P, [[a1 - 0.05, 0], [a1, 0.25], [a1 + 0.25, 0.4], [a1 + 0.4, 0]]);
  // top two floors under the cornice
  eachRun(L, plan, 0, (W, e, i) => {
    windows(W, 0, W.l, a1, 20 * FL, cols(W, e, 1.4), [[a1 + 1.05, a1 + 3.1]], { wall: crown, frame: copper, seed: i * 7 });
    windows(W, 0, W.l, 20 * FL, 21 * FL, cols(W, e, 1), [[20 * FL + 0.75, 20 * FL + 2]], { wall: crown, frame: copper, seed: i * 3, rails: 0 });
  });
  crown();
  band(L, P, 20 * FL - 0.15, 20 * FL + 0.1, 0.2);
  // cornice on brackets, then the balustrade
  const c0 = 21 * FL - 0.55;
  crown();
  eachRun(L, plan, 0, (W, e) => {
    const n = e.n > 1 ? e.n * 2 : 1;
    for (let k = 0; k < n; k++) {
      const c = ((k + (e.n > 1 ? 0 : 0.5)) / n) * W.l + (e.n > 1 ? W.l / n / 2 : 0);
      if (W.l < 0.5) continue;
      W.face(c - 0.17, c + 0.17, c0 - 0.75, c0 - 0.1, 0.5);
      W.q([c - 0.17, 0.5, c0 - 0.1], [c + 0.17, 0.5, c0 - 0.1], [c + 0.17, 1.6, c0 + 0.5], [c - 0.17, 1.6, c0 + 0.5]);
      W.down(c - 0.17, c + 0.17, c0 - 0.75, 0, 0.5);
      for (const [s, f] of [[c - 0.17, 0], [c + 0.17, 1]]) {
        const p = [s, 0, c0 - 0.75],
          q = [s, 0.5, c0 - 0.75],
          r = [s, 0.5, c0 - 0.1],
          t = [s, 1.6, c0 + 0.5],
          z = [s, 0, c0 + 0.5];
        f ? (W.q(q, p, z, r), L.tri(W.P(...r), W.P(...z), W.P(...t))) : (W.q(p, q, r, z), L.tri(W.P(...r), W.P(...t), W.P(...z)));
      }
    }
    if (e.n > 1) {
      const m = Math.round(W.l);
      for (let k = 0; k < m; k++) {
        const s = ((k + 0.5) / m) * W.l;
        W.post(s - 0.22, s + 0.22, c0 + 0.62, c0 + 0.85, 1.6, 1.86);
        W.down(s - 0.22, s + 0.22, c0 + 0.62, 1.6, 1.86);
      }
    }
  });
  mould(L, P, [[c0 - 1.0, 0], [c0 - 0.95, 0.14], [c0 - 0.8, 0.14], [c0 - 0.75, 0]]);
  mould(L, P, [[c0 + 0.5, 0], [c0 + 0.5, 1.6], [c0 + 0.85, 1.6], [c0 + 0.85, 2], [c0 + 1.15, 2.05], [c0 + 1.5, 2.35], [c0 + 1.75, 2.4], [c0 + 1.95, 0.5]]);
  const r0 = c0 + 1.9;
  band(L, P, r0, r0 + 0.25, 0.55);
  mould(L, P, [[r0 + 1.15, 0.2], [r0 + 1.15, 0.58], [r0 + 1.4, 0.58], [r0 + 1.4, 0.15], [r0 + 1.15, 0.15]]);
  eachRun(L, plan, 0.38, (W, e) => {
    if (W.l < 0.5 && e.kind === 'c') return;
    const n = Math.max(1, Math.round(W.l / 0.66));
    for (let k = 0; k < n; k++) {
      const s = ((k + 0.5) / n) * W.l,
        big = e.n > 1 && k % 5 === 0,
        h = big ? 0.26 : 0.12,
        o = big ? 0.16 : 0.09;
      W.face(s - h, s + h, r0 + 0.2, r0 + 1.15, o);
      W.left(s - h, r0 + 0.2, r0 + 1.15, -o, o);
      W.right(s + h, r0 + 0.2, r0 + 1.15, -o, o);
    }
  });
  L.mat('roof', [70, 66, 62]);
  L.flat(P, r0 + 0.1, 'same');
  // the set-back penthouse at the wide end
  L.facade('brick', [168, 156, 134], { seed: 60 });
  L.prism([at(880, 3466.4), at(860.4, 3431.4), at(877.8, 3421.6), at(879.6, 3466.6)], r0, 88, { base: 0 });
  crown();
  band(L, [at(860.4, 3431.4), at(877.8, 3421.6), at(879.6, 3466.6), at(880, 3466.4)].slice(0, 3), 87.7, 88.05, 0.2);
  cowcatcher(L);
  // light from the shops on the pavement
  eachRun(L, plan, 3, (W, e) => {
    if (e.n < 2) return;
    for (let s = 6; s < W.l; s += 12) L.light(...W.P(s, 0, 0).slice(0, 2), 9, [0.5, 0.38, 0.22]);
  });
  function portal(W, c, w) {
    const a = c - w / 2,
      b = c + w / 2;
    lime();
    W.face(a, c - 1.15, 0, 4.1, -0.6);
    W.face(c + 1.15, b, 0, 4.1, -0.6);
    W.face(c - 1.15, c + 1.15, 3.3, 4.1, -0.6);
    W.right(c - 1.15, 0, 3.3, -1.3, -0.6);
    W.left(c + 1.15, 0, 3.3, -1.3, -0.6);
    W.down(c - 1.15, c + 1.15, 3.3, -1.3, -0.6);
    L.mat('glow', [106, 90, 66]);
    W.face(c - 1.15, c + 1.15, 0, 3.3, -1.3);
    copper();
    for (const t of [-1.1, 0, 1.1]) W.block(c + t - 0.07, c + t + 0.07, 0, 3.3, -1.3, -1.18);
    W.block(c - 1.15, c + 1.15, 2.45, 2.62, -1.3, -1.18, false);
    lime();
    for (const t of [-1, 1]) {
      const [u, v] = W.P(c + t * 1.75, 0.5, 0);
      L.column(u, v, 0.34, 0, 4.1, 12);
    }
    W.block(c - 2.35, c + 2.35, 4.1, 4.75, -0.1, 1.05);
    const p = [[c - 2.5, 1.12, 4.75], [c + 2.5, 1.12, 4.75], [c, 1.12, 5.75]];
    L.tri(...p.map((q) => W.P(...q)));
    W.q([c + 2.5, 1.12, 4.75], [c + 2.5, -0.1, 4.75], [c, -0.1, 5.75], [c, 1.12, 5.75]);
    W.q([c, 1.12, 5.75], [c, -0.1, 5.75], [c - 2.5, -0.1, 4.75], [c - 2.5, 1.12, 4.75]);
    W.down(c - 2.5, c + 2.5, 4.75, -0.1, 1.12);
    L.light(...W.P(c, 2.5, 0).slice(0, 2), 7, [0.8, 0.6, 0.35]);
  }
}
// the one-storey glass and iron shop wrapped round the prow
function cowcatcher(L) {
  const C = at(882.4, 3476.9),
    h = 1.296,
    c = Math.cos(h),
    s = Math.sin(h),
    g = (t, w) => [C[0] + c * t - s * w, C[1] + s * t + c * w],
    P = [[-1.6, -2.45], [0.2, -2.33], [1.95, -2.21], [3.6, -2.1]],
    iron = () => L.mat('metal', [58, 64, 54]);
  for (let i = 1; i < 8; i++) P.push([3.6 + 2.1 * Math.sin((i / 8) * Math.PI), -2.1 * Math.cos((i / 8) * Math.PI)]);
  P.push([3.6, 2.1], [1.95, 2.21], [0.2, 2.33], [-1.6, 2.45]);
  const G = P.map((p) => g(...p));
  // glass: one long shop window on each side and two round the front
  L.facade('glass', [58, 50, 44], { shop: true, seed: openShop(12) });
  const u = [0.42, 1.95, 3.5, 4.95, 0.45, 1.3, 2.1, 2.95, 3.75, 4.6, 0.45, 1.3, 0.42, 1.95, 3.5, 4.95];
  for (let i = 0; i + 1 < G.length; i++) {
    const a = G[i],
      b = G[i + 1],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      side = i < 3 || i > 10,
      k = i < 3 ? i : i - 11,
      u0 = side ? 0.42 + k * 1.52 : 0.45 + ((i - 3) % 4) * 1.0;
    pane(L, [...a, 0.3], [...b, 0.3], [...b, 3.2], [...a, 3.2], 5.4, u0, u0 + Math.min(side ? 1.5 : 1, len));
  }
  iron();
  const open = (rows) => {
    // a moulding along the open line of glass, not across the back
    const Q = [...G, g(-1.6, 0)];
    for (let i = 0; i + 1 < rows.length; i++) {
      const A = offset(Q, rows[i][1]),
        B = offset(Q, rows[i + 1][1]);
      for (let k = 0; k + 1 < G.length; k++) L.quad([...A[k], rows[i][0]], [...A[k + 1], rows[i][0]], [...B[k + 1], rows[i + 1][0]], [...B[k], rows[i + 1][0]]);
    }
  };
  open([[-0.3, 0.12], [0.45, 0.12], [0.55, 0.02]]);
  open([[2.5, 0], [2.5, 0.06], [2.6, 0.06], [2.6, 0]]);
  open([[3.05, 0], [3.05, 0.1], [3.65, 0.1], [3.7, 0.28], [3.85, 0.42], [4, 0.42], [4.02, 0]]);
  G.forEach((p, i) => L.rod([...p, 0.4], [...p, 3.1], i === 3 || i === 11 ? 0.11 : 0.07, 6));
  // iron cresting
  for (let i = 0; i + 1 < G.length; i++) {
    const n = i < 3 || i > 10 ? 4 : 2;
    for (let k = 0; k < n; k++) {
      const p = lerp2(G[i], G[i + 1], (k + 0.5) / n);
      L.beam([...p, 4], [...p, k % 2 ? 4.3 : 4.42], 0.035);
    }
    L.beam([...G[i], 4.26], [...G[i + 1], 4.26], 0.025);
  }
  L.flat([...G, g(-1.6, 0)], 4.02, 'same');
  // small lamps under the eaves light the sign board
  L.mat('glow', [230, 180, 110]);
  for (const i of [1, 4, 7, 10, 13]) L.box(...lerp2(G[i], C, -0.06), 0.16, 0.16, 3.55, 3.68, 0, true);
  L.light(...g(6, 0), 9, [0.9, 0.68, 0.4]);
  L.light(...g(2, 4.5), 7, [0.6, 0.45, 0.28]);
  L.light(...g(2, -4.5), 7, [0.6, 0.45, 0.28]);
}

// ---- Metropolitan Life Tower
const NUM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
function clock(W, c, y, far) {
  const L = W.L,
    n = far ? 14 : 40,
    R = 4.05,
    o = 0.42;
  if (!far) {
    // carved marble surround
    L.mat('stone', MARBLE2, { flood: 0.2 });
    W.block(c - 5.35, c + 5.35, y - 5.6, y + 5.6, 0, o - 0.1);
    W.block(c - 5.6, c + 5.6, y + 5.45, y + 5.95, 0, 0.75);
    W.block(c - 5.6, c + 5.6, y - 5.95, y - 5.45, 0, 0.7);
    for (const s of [-1, 1]) W.block(c + s * 5.05 - 0.3, c + s * 5.05 + 0.3, y - 5.45, y + 5.45, o - 0.1, 0.58);
    W.ring(c, y, R, R + 0.5, 0.72, n);
    W.rim(c, y, R + 0.5, o - 0.1, 0.72, n);
    W.rim(c, y, R, o, 0.72, n, true);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        // wreaths in the corners
        W.ring(c + a * 4.1, y + b * 4.55, 0.36, 0.62, 0.5, 8);
        W.rim(c + a * 4.1, y + b * 4.55, 0.62, o - 0.1, 0.5, 8);
        W.ring(c + a * 4.1, y + b * 4.55, 0, 0.2, 0.48, 6);
      }
  }
  // the dial shines at night
  L.mat('concrete', [246, 244, 236], { flood: 1 });
  W.ring(c, y, 0, R, o, n);
  const put = (a, x, r, z) => W.P(c + x * Math.cos(a) + r * Math.sin(a), z, y - x * Math.sin(a) + r * Math.cos(a)),
    stroke = (a, x0, r0, x1, r1, w, z) => {
      const l = Math.hypot(x1 - x0, r1 - r0),
        e = (-(r1 - r0) / l) * (w / 2),
        f = ((x1 - x0) / l) * (w / 2);
      L.quad(put(a, x0 - e, r0 - f, z), put(a, x1 - e, r1 - f, z), put(a, x1 + e, r1 + f, z), put(a, x0 + e, r0 + f, z));
    };
  L.mat('cable', INK);
  const z = o + 0.05;
  if (far) for (let i = 0; i < 12; i++) stroke((i / 12) * 6.28319, 0, 2.7, 0, 3.7, 0.4, z);
  else {
    NUM.forEach((t, i) => {
      const wd = { I: 0.27, V: 0.58, X: 0.6 };
      let x = -[...t].reduce((k, q) => k + wd[q], 0) / 2;
      const a = (i / 12) * 6.28319,
        r0 = 2.42,
        r1 = 3.5;
      for (const q of t) {
        const m = wd[q];
        if (q === 'I') stroke(a, x + m / 2, r0, x + m / 2, r1, 0.14, z);
        else if (q === 'V') (stroke(a, x + 0.07, r1, x + m / 2, r0, 0.15, z), stroke(a, x + m / 2, r0, x + m - 0.07, r1, 0.08, z));
        else (stroke(a, x + 0.06, r1, x + m - 0.06, r0, 0.15, z), stroke(a, x + 0.06, r0, x + m - 0.06, r1, 0.08, z));
        x += m;
      }
    });
    for (let i = 0; i < 60; i++) stroke((i / 60) * 6.28319, 0, i % 5 ? 3.74 : 3.68, 0, 3.92, i % 5 ? 0.07 : 0.18, z);
    L.mat('concrete', [56, 92, 150], { flood: 0.8 });
    W.ring(c, y, 3.58, 3.64, z, 36);
    W.ring(c, y, 2.2, 2.28, z, 28);
    W.ring(c, y, 0.95, 1.12, z, 24);
  }
  // hands at nine minutes past ten
  L.mat('cable', [18, 20, 28]);
  const hand = (a, len, tail, w, z) => {
    const p = [[-w * 0.35, -tail], [w * 0.35, -tail], [w / 2, len * 0.62], [0, len], [-w / 2, len * 0.62]];
    L.quad(...[0, 1, 2, 4].map((i) => put(a, ...p[i], z)));
    L.tri(...[4, 2, 3].map((i) => put(a, ...p[i], z)));
    if (!far) for (let i = 0; i < 5; i++) L.quad(put(a, ...p[i], z - 0.1), put(a, ...p[(i + 1) % 5], z - 0.1), put(a, ...p[(i + 1) % 5], z), put(a, ...p[i], z));
  };
  hand(((10 + 9 / 60) / 12) * 6.28319, 2.75, 1.2, 0.5, z + 0.16);
  hand((9 / 60) * 6.28319, 3.8, 1.35, 0.36, z + 0.3);
  if (!far) {
    W.ring(c, y, 0, 0.3, z + 0.36, 12);
    W.rim(c, y, 0.3, z, z + 0.36, 12);
  }
}
function metlife(L) {
  const flo = (f, m = MARBLE) => () => L.mat('stone', m, { flood: f }),
    marble = flo(0.14),
    shade = flo(0.14, MARBLE2),
    high = flo(0.42),
    frame = () => L.mat('metal', [54, 56, 56]),
    g0 = Math.min(...MET.map((p) => L.ground(...p))) - 0.5,
    side = (f, off = 0, P = MET) => {
      const Q = offset(P, off);
      for (let i = 0; i < 4; i++) f(run(L, Q[i], Q[(i + 1) % 4]), i);
    },
    // three groups of three windows between wide corner piers
    bay = (l, k) => [l * (0.127 + 0.268 * k), l * (0.337 + 0.268 * k)],
    trio = (s0, s1) => {
      const w = (s1 - s0) * 0.25,
        m = (s1 - s0 - 3 * w) / 4;
      return [0, 1, 2].map((i) => ({ c: s0 + m * (i + 1) + w * (i + 0.5), w }));
    },
    // the same three windows as one opening with two stone mullions, for the long runs of floors
    triple = (s0, s1) => {
      const w = (s1 - s0) * 0.25,
        m = (s1 - s0 - 3 * w) / 4;
      return [{ c: (s0 + s1) / 2, w: 3 * w + 2 * m, n: 3, bars: [0, 1].map((i) => [s0 + (m + w) * (i + 1), s0 + (m + w) * (i + 1) + m]) }];
    },
    rail = (P, y, out) => {
      // balustrade
      band(L, P, y, y + 0.22, out + 0.12);
      mould(L, P, [[y + 1.0, out - 0.2], [y + 1.0, out + 0.12], [y + 1.22, out + 0.12], [y + 1.22, out - 0.22], [y + 1.0, out - 0.22]]);
      side((W) => {
        const n = Math.round(W.l / 0.8);
        for (let k = 0; k < n; k++) {
          const s = ((k + 0.5) / n) * W.l,
            h = k % 6 === 0 || k === n - 1 ? 0.28 : 0.13;
          W.face(s - h, s + h, y + 0.2, y + 1.0, 0.05);
          W.left(s - h, y + 0.2, y + 1.0, -0.12, 0.05);
          W.right(s + h, y + 0.2, y + 1.0, -0.12, 0.05);
        }
      }, out, P);
    };
  // base on the two street fronts: tall arches, then two floors of windows
  side((W, i) => {
    if (i < 2) return (marble(), W.face(0, W.l, g0, 10 * FL));
    const c = [0, 1, 2].map((k) => (bay(W.l, k)[0] + bay(W.l, k)[1]) / 2),
      w = W.l * 0.155;
    marble();
    let s = 0;
    for (const x of c) {
      W.face(s, x - w / 2, g0, 9.2);
      W.face(x - w / 2, x + w / 2, g0, 0.3);
      W.arch(x, w, 0.3, 8.1, 9.2, 0.9, 10);
      s = x + w / 2;
    }
    W.face(s, W.l, g0, 9.2);
    const e = [0, ...c.flatMap((x) => [x - w / 2 - 0.35, x + w / 2 + 0.35]), W.l];
    for (let k = 0; k < 8; k += 2) for (let y = 0.7; y < 8.6; y += 0.72) W.course(e[k], e[k + 1], y, y + 0.63, 0.1);
    for (const x of c) {
      W.ring(x, 8.1 - w / 2, w / 2, w / 2 + 0.35, 0.14, 10, 0, Math.PI);
      W.rim(x, 8.1 - w / 2, w / 2 + 0.35, 0, 0.14, 10, false, 0, Math.PI);
    }
    frame();
    for (const x of c) {
      for (const t of [-0.17, 0.17]) W.post(x + w * t - 0.06, x + w * t + 0.06, 0.3, 7.6, -0.9, -0.75);
      W.block(x - w / 2, x + w / 2, 3.4, 4.2, -0.9, -0.7, false);
    }
    c.forEach((x, k) => {
      W.shop(x - w / 2, x + w / 2, 3.6, -0.9, 30 + k * 50 + i);
      W.pane(x - w / 2, x + w / 2, 3.6, 8.1, -0.9, 3, 90 + k * 50 + i);
      L.light(...W.P(x, 3, 0).slice(0, 2), 8, [0.6, 0.47, 0.3]);
    });
  }, 0.3);
  side((W, i) => {
    if (i < 2) return;
    windows(W, 0, W.l, 9.4, 4 * FL, [0, 1, 2].flatMap((k) => triple(...bay(W.l, k))), [[10.2, 11.5], [12.8, 15.1]], { wall: marble, frame, seed: 40 + i, rails: 0 });
  }, 0.42);
  marble();
  mould(L, MET, [[9.0, 0.3], [9.0, 0.6], [9.35, 0.7], [9.5, 0.42]]);
  mould(L, MET, [[4 * FL - 0.5, 0.42], [4 * FL - 0.3, 0.7], [4 * FL, 1.1], [4 * FL + 0.25, 1.1], [4 * FL + 0.4, 0]]);
  // shaft: piers run straight up, windows are set back between them
  const shaft = (yA, yB, k0, k1, wall, i, W) => {
    wall();
    let s = 0;
    for (let k = 0; k < 3; k++) {
      const [a, b] = bay(W.l, k);
      W.face(s, a, yA, yB);
      W.right(a, yA, yB, -0.4, 0);
      W.left(b, yA, yB, -0.4, 0);
      s = b;
    }
    W.face(s, W.l, yA, yB);
    const V = run(L, W.P(0, -0.4, 0).slice(0, 2), W.P(W.l, -0.4, 0).slice(0, 2));
    for (let k = 0; k < 3; k++) windows(V, ...bay(W.l, k), yA, yB, triple(...bay(W.l, k)), rowsOf(k0, k1, 1.0, 3.2), { wall: wall === marble ? shade : wall, frame, depth: 0.24, seed: i * 60 + k * 19 + k0 });
  };
  const k0 = 25 * FL,
    k1 = 28 * FL;
  side((W, i) => {
    const s = i < 2 ? 10 : 4;
    shaft(s * FL, k0, s, 24, marble, i, W);
    // clock floors: solid behind the dial, two windows left on either side
    const t = [...trio(...bay(W.l, 0)).slice(0, 2), ...trio(...bay(W.l, 2)).slice(1)];
    windows(W, 0, W.l, k0, k1, t, rowsOf(25, 27, 1.0, 3.2), { wall: marble, frame, seed: i * 31 });
    clock(W, W.l / 2, (k0 + k1) / 2);
    shaft(k1, 31 * FL, 28, 30, marble, i, W);
  });
  marble();
  for (const y of [k0, k1]) band(L, MET, y - 0.2, y + 0.2, 0.22);
  // balcony on brackets, and the loggia: five arches a side, three floors high
  const l0 = 31 * FL,
    l1 = 34 * FL + 1.6;
  high();
  const brackets = (P, y, n, h, out, w = 0.4) =>
    side((W) => {
      for (let k = 0; k < n; k++) {
        const s = 0.5 + ((W.l - 1) * k) / (n - 1);
        W.q([s - w / 2, 0.05, y - h], [s + w / 2, 0.05, y - h], [s + w / 2, out, y - h * 0.25], [s - w / 2, out, y - h * 0.25]);
        W.face(s - w / 2, s + w / 2, y - h * 0.25, y, out);
        for (const [x, f] of [[s - w / 2, 0], [s + w / 2, 1]]) {
          const p = [[x, 0, y - h], [x, out, y - h * 0.25], [x, out, y], [x, 0, y]].map((q) => W.P(...q));
          f ? L.quad(p[1], p[0], p[3], p[2]) : L.quad(...p);
        }
      }
    }, 0, P);
  brackets(MET, l0, 15, 1.5, 1.15);
  mould(L, MET, [[l0, 0], [l0, 1.35], [l0 + 0.4, 1.5], [l0 + 0.5, 0]]);
  rail(MET, l0 + 0.45, 1.2);
  side((W, i) => {
    high();
    const e = 1.7,
      st = (W.l - 2 * e) / 5,
      w = st * 0.72,
      y0 = l0 + 0.6,
      y1 = l1 - 1.5;
    let s = 0;
    for (let k = 0; k < 5; k++) {
      const c = e + (k + 0.5) * st;
      W.face(s, c - w / 2, l0, l1);
      W.arch(c, w, y0, y1, l1, 1.5, 10);
      W.ring(c, y1 - w / 2, w / 2, w / 2 + 0.32, 0.12, 10, 0, Math.PI);
      W.rim(c, y1 - w / 2, w / 2 + 0.32, 0, 0.12, 10, false, 0, Math.PI);
      W.block(c - 0.2, c + 0.2, y1 - 0.15, y1 + 0.6, 0, 0.28);
      s = c + w / 2;
    }
    W.face(s, W.l, l0, l1);
    for (let k = 0; k <= 5; k++) {
      const [u, v] = W.P(e + k * st, 0.12, 0),
        h = W.rot - Math.PI / 2,
        ys = y1 - w / 2;
      L.lathe(u, v, [[y0, 0.52], [y0 + 0.5, 0.52], [y0 + 0.7, 0.4], [ys - 0.9, 0.34], [ys - 0.35, 0.56], [ys - 0.3, 0]], 6, { arc: [h - 1.571, h + 1.571] });
    }
    // rooms at the back of the arcade
    shade();
    for (let k = 0; k < 5; k++) {
      const c = e + (k + 0.5) * st;
      for (const y of [32 * FL, 33 * FL]) W.block(c - w / 2, c + w / 2, y - 0.4, y + 0.4, -1.5, -1.25, false);
      W.post(c - 0.15, c + 0.15, y0, y1, -1.5, -1.3);
    }
    for (let k = 0; k < 5; k++) {
      const c = e + (k + 0.5) * st;
      W.pane(c - w / 2, c + w / 2, y0, y1, -1.5, 2, (i * 60 + k * 23) % 251);
    }
  });
  // two low floors, then the great cornice
  const h0 = 37 * FL;
  side((W, i) => {
    const n = 11;
    windows(W, 0, W.l, l1, h0 + 1.2, Array.from({ length: n }, (_, k) => ({ c: 1.6 + ((k + 0.5) * (W.l - 3.2)) / n, w: 1.05 })), [[35 * FL + 0.9, 35 * FL + 2.9], [36 * FL + 0.8, 36 * FL + 2.4]], { wall: high, frame, seed: i * 47, rails: 0 });
  });
  high();
  mould(L, MET, [[l1 - 0.1, 0], [l1 - 0.05, 0.3], [l1 + 0.3, 0.45], [l1 + 0.45, 0]]);
  brackets(MET, h0 + 1.2, 19, 1.7, 1.45, 0.45);
  mould(L, MET, [[h0 + 1.2, 0], [h0 + 1.2, 1.65], [h0 + 1.6, 1.7], [h0 + 2, 2.05], [h0 + 2.3, 2.1], [h0 + 2.5, -2]]);
  rail(MET, h0 + 2.4, 1.1);
  // set-back floors under the roof
  const T2 = offset(MET, -1.4),
    t0 = 38 * FL - 2.6,
    t1 = 41 * FL + 1.2;
  side((W, i) => {
    windows(W, 0, W.l, t0, t1, [0, 1, 2].flatMap((k) => triple(...bay(W.l, k))), rowsOf(38, 40, 0.9, 3.1), { wall: high, frame, seed: i * 53 });
  }, 0, T2);
  high();
  mould(L, T2, [[t1 - 0.2, 0], [t1, 0.3], [t1 + 0.4, 0.8], [t1 + 0.8, 0.85], [t1 + 1.3, -0.3]]);
  // pyramid with small round windows
  const p0 = t1 + 1.2,
    p1 = 190,
    A = offset(T2, -0.3),
    roof = flo(0.5, [208, 203, 190]);
  roof();
  L.loft(A, p0, METTOP, p1);
  for (let i = 0; i < 4; i++) L.beam([...A[i], p0], [...METTOP[i], p1], 0.28);
  for (let i = 0; i < 4; i++) {
    const a = A[i],
      b = A[(i + 1) % 4],
      c = METTOP[i],
      d = METTOP[(i + 1) % 4];
    [5, 4, 3, 2].forEach((n, r) => {
      const y = p0 + 2.1 + r * 5.6,
        t = (y - p0) / (p1 - p0),
        W = run(L, lerp2(a, c, t), lerp2(b, d, t)),
        z = 0.3;
      for (let k = 0; k < n; k++) {
        const s = W.l * (0.5 + (k - (n - 1) / 2) * (r > 2 ? 0.3 : 0.86 / n)),
          h = 0.78;
        roof();
        W.face(s - h, s + h, y, y + 1.75, z);
        W.left(s - h, y, y + 1.75, -0.6, z);
        W.right(s + h, y, y + 1.75, -0.6, z);
        L.tri(W.P(s - h - 0.15, z + 0.1, y + 1.7), W.P(s + h + 0.15, z + 0.1, y + 1.7), W.P(s, z + 0.1, y + 2.4));
        W.q([s + h + 0.15, z + 0.1, y + 1.7], [s + h + 0.15, -0.7, y + 1.7], [s, -0.7, y + 2.4], [s, z + 0.1, y + 2.4]);
        W.q([s, z + 0.1, y + 2.4], [s, -0.7, y + 2.4], [s - h - 0.15, -0.7, y + 1.7], [s - h - 0.15, z + 0.1, y + 1.7]);
        W.ring(s, y + 0.95, 0.46, 0.62, z + 0.08, 10);
        (k * 7 + r * 3 + i * 5) % 4 ? L.mat('glow', [118, 88, 46]) : L.mat('cable', [38, 44, 50]);
        W.ring(s, y + 0.95, 0, 0.47, z + 0.04, 10);
      }
    });
  }
  cupola(L, 12, high);
}
// lookout, gilded cupola and the lantern
function cupola(L, n, high) {
  const [u, v] = MC,
    gold = () => L.mat('metal', GOLD, { flood: 0.75, tint: 'gold' }),
    far = n < 10;
  high();
  mould(L, METTOP, [[189.3, 0], [189.6, 0.5], [190.1, 0.75], [190.5, 0.75], [190.55, -1.5]]);
  L.flat(METTOP, 190.5, 'same');
  if (!far) {
    // railing round the lookout
    const Q = offset(METTOP, 0.45);
    mould(L, Q, [[191.4, 0], [191.4, 0.12], [191.6, 0.12], [191.6, -0.12], [191.4, -0.12]]);
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 10; k++) L.box(...lerp2(Q[i], Q[(i + 1) % 4], k / 10), k ? 0.16 : 0.6, k ? 0.16 : 0.6, 190.4, k ? 191.45 : 192);
  }
  L.lathe(u, v, [[190.4, 4], [191.6, 4], [191.9, 3.7]], n, { smooth: false });
  L.flat(L.ring(u, v, 3.7, n), 191.9, 'same');
  if (!far)
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * 6.28319;
      L.column(u + Math.cos(a) * 3.1, v + Math.sin(a) * 3.1, 0.32, 191.9, 197.6, 8);
    }
  L.mat('glow', [120, 88, 44]);
  L.cyl(u, v, 2.1, 191.9, 197.6, far ? 8 : 16, 2.1, false);
  if (!far) {
    high();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.28319;
      L.box(u + Math.cos(a) * 2.12, v + Math.sin(a) * 2.12, 0.3, 0.75, 191.9, 197.6, a);
    }
  }
  high();
  L.lathe(u, v, [[197.5, 2], [197.5, 3.65], [198.2, 3.7], [198.6, 4.05], [198.9, 4.05], [199.1, 3.4]], n * (far ? 1 : 2));
  gold();
  L.lathe(u, v, [[199, 3.45], [200.2, 3.4], [201.6, 3.05], [203, 2.4], [204.2, 1.6], [204.9, 1.2]], far ? n : 24);
  if (!far)
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) / 8) * 6.28319,
        R = [[199, 3.5], [201.6, 3.1], [203.1, 2.42], [204.9, 1.25]];
      for (let i = 0; i < 3; i++) L.beam([u + Math.cos(a) * R[i][1], v + Math.sin(a) * R[i][1], R[i][0]], [u + Math.cos(a) * R[i + 1][1], v + Math.sin(a) * R[i + 1][1], R[i + 1][0]], 0.09);
    }
  L.lathe(u, v, [[204.8, 1.2], [204.9, 1.65], [205.3, 1.65], [205.35, 0]], n);
  L.mat('glow', [255, 214, 140]);
  L.cyl(u, v, far ? 1.05 : 0.85, 205.3, 208.2, far ? 6 : 12, far ? 1.05 : 0.85, false);
  gold();
  if (!far)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.28319;
      L.rod([u + Math.cos(a) * 1.25, v + Math.sin(a) * 1.25, 205.3], [u + Math.cos(a) * 1.25, v + Math.sin(a) * 1.25, 208.2], 0.13, 6);
    }
  L.lathe(u, v, [[208.1, 0.8], [208.2, 1.6], [208.6, 1.6], [209.5, 1.15], [210.4, 0.5], [211.2, 0.2], [213.4, 0.05]], far ? 6 : 16);
  if (!far) L.ball(u, v, 211.7, 0.42, 10);
  L.bead(u, v, 206.8);
}
function farModel(L) {
  // Flatiron
  const plan = flatironPlan(),
    P = pts(plan).filter((_, i) => ![1, 2, 5, 7, 8, 11, 13, 14, 16].includes(i));
  L.facade('deco', LIME, { seed: 11 });
  L.prism(offset(P, 0.35), 0, 3 * FL, { base: 0, roof: 'same' });
  L.facade('deco', TERRA, { seed: 11 });
  L.prism(P, 3 * FL, 82.4, { base: 0, roof: false });
  L.mat('stone', TERRA, { flood: 0.22 });
  mould(L, P, [[82.9, 0], [83.3, 1.8], [84.4, 2.4], [84.4, 0.4], [85.8, 0.4]]);
  L.flat(P, 85, 'same');
  L.facade('blank', [168, 156, 134]);
  L.prism([at(880, 3466.4), at(860.4, 3431.4), at(877.8, 3421.6)], 85, 88);
  // Met Life Tower: solid corner piers with window strips between
  const high = () => L.mat('stone', MARBLE, { flood: 0.42 }),
    low = () => L.mat('stone', MARBLE, { flood: 0.14 });
  low();
  L.prism(offset(MET, -0.4), -1, 122.4, { roof: false });
  for (let i = 0; i < 4; i++) {
    const W = run(L, MET[i], MET[(i + 1) % 4]);
    low();
    for (const [a, b] of [[0, 0.127], [0.337, 0.395], [0.605, 0.663], [0.873, 1]]) W.block(a * W.l, b * W.l, 0, 122.4, -0.4, 0);
    for (let k = 0; k < 3; k++) {
      const a = W.l * (0.127 + 0.268 * k),
        b = W.l * (0.337 + 0.268 * k);
      L.facade('deco', MARBLE2, { seed: 20 + i * 9 + k });
      L.B.base = 1;
      L.B.top = 150;
      if (k !== 1) W.face(a, b, 0, 122.4, -0.3);
      else (W.face(a, b, 0, 98.5, -0.3), W.face(a, b, 110.8, 122.4, -0.3));
    }
    low();
    W.block(W.l / 2 - 5.35, W.l / 2 + 5.35, 98.9, 110.5, -0.3, 0.32);
    clock(W, W.l / 2, 104.7, true);
    // loggia
    high();
    W.face(0, W.l, 122.4, 148, 0);
    L.mat('cable', [70, 62, 52], { flood: 0.3 });
    for (let k = 0; k < 5; k++) {
      const st = (W.l - 3.4) / 5,
        c = 1.7 + (k + 0.5) * st,
        r = st * 0.36;
      W.face(c - r, c + r, 124.3, 134.4 - r, 0.1);
      W.ring(c, 134.4 - r, 0, r, 0.1, 5, 0, Math.PI);
    }
  }
  high();
  mould(L, MET, [[121.6, 0], [122.4, 1.4], [124.2, 1.3], [124.2, 0]]);
  mould(L, MET, [[146.2, 0], [147.5, 1.6], [148.6, 2.1], [149.8, 1.2], [149.8, -1.4]]);
  const T2 = offset(MET, -1.4);
  L.facade('deco', MARBLE, { flood: 0.42, seed: 33 });
  L.prism(T2, 147, 163.4, { base: 0, roof: false });
  high();
  mould(L, T2, [[163, 0], [163.7, 0.8], [164.3, -0.3]]);
  L.mat('stone', [208, 203, 190], { flood: 0.5 });
  L.loft(offset(T2, -0.3), 164.3, METTOP, 190);
  cupola(L, 8, high);
}
landmark({
  name: 'Flatiron Building and Met Life Tower',
  at: F0,
  yaw: 0,
  clear: [
    [[854, 3428], [881, 3412], [889, 3473], [884, 3479], [878, 3476]],
    [[1050, 3468.5], [1073.8, 3455], [1085.5, 3476.2], [1061.5, 3489.3]],
  ],
  top: 213,
  look: 43,
  range: 1500,
  build(L) {
    flatiron(L);
    metlife(L);
  },
  far: farModel,
});
