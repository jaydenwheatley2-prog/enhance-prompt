// Woolworth Building (Cass Gilbert, 1913), City Hall (Mangin and McComb, 1812) and the City Hall Park fountain.
// Local axes for the tower: u points out to Broadway, v runs north along Broadway, origin at the tower's centre.
const CREAM = [234, 223, 198],
  SPAN = [178, 166, 138],
  LIME = [214, 204, 182],
  GRANITE = [150, 144, 134],
  VERDE = [176, 202, 184],
  BRONZE = [74, 70, 56],
  GOLD = [206, 172, 96],
  DARK = [30, 35, 40],
  LIT = [
    [86, 70, 48],
    [76, 62, 44],
    [92, 78, 56],
  ],
  FLOOR = 3.75,
  FRONT = 13.4,
  T1 = 168.75, // top of the lower tower stage
  T2 = 191.25; // top of the upper stage

// move every edge of a polygon inwards by d (negative: outwards); w scales it edge by edge
const inset = (P, d, w) => {
  let s = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    s += p[0] * q[1] - q[0] * p[1];
  });
  const E = P.map((p, i) => {
    const q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      x = (q[0] - p[0]) / l,
      y = (q[1] - p[1]) / l,
      k = Math.sign(s) * d * (w ? w[i] : 1);
    return [p[0] - y * k, p[1] + x * k, x, y];
  });
  return P.map((_, i) => {
    const a = E[(i + P.length - 1) % P.length],
      b = E[i],
      c = a[2] * b[3] - a[3] * b[2];
    if (Math.abs(c) < 1e-6) return [b[0], b[1]];
    const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / c;
    return [a[0] + a[2] * t, a[1] + a[3] * t];
  });
};
// a moulding that runs round a polygon. rows: [[projection, y], ...] from the bottom up
const mould = (L, P, rows, w) => {
  for (let i = 0; i + 1 < rows.length; i++) L.loft(inset(P, -rows[i][0], w), rows[i][1], inset(P, -rows[i + 1][0], w), rows[i + 1][1]);
};
// a face of the building from a to b, left to right seen from outside: p(along, out, y)
const frame = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l;
  return { a, b, l, x, y, p: (s, d, h) => (h === undefined ? [a[0] + x * s + y * d, a[1] + y * s - x * d] : [a[0] + x * s + y * d, a[1] + y * s - x * d, h]) };
};
// bevelled shaft standing on a face, with a sloped cap
const shaft = (L, F, s, w, d, y0, y1, cap = 0.6) => {
  const q = [
    [s - w / 2, 0],
    [s - w * 0.24, d],
    [s + w * 0.24, d],
    [s + w / 2, 0],
  ];
  for (let i = 0; i < 3; i++) L.quad(F.p(...q[i], y0), F.p(...q[i + 1], y0), F.p(...q[i + 1], y1), F.p(...q[i], y1));
  if (cap) L.quad(F.p(...q[1], y1), F.p(...q[2], y1), F.p(...q[3], y1 + cap), F.p(...q[0], y1 + cap));
};
const pinnacle = (L, u, v, r, y0, y1) => {
  const h = y1 - y0;
  L.lathe(u, v, [[y0, r], [y0 + h * 0.42, r], [y0 + h * 0.5, r * 1.35], [y1, 0]], 4, { smooth: false, arc: [0.7854, 7.0686] });
};
// a run of pointed arches, open below: n bays from y0 to y1, standing d proud of the face
const arcade = (L, F, n, gap, y0, ya, y1, d, depth, s0 = 0, s1 = F.l, seg = 6, back = false) => {
  const c = (s1 - s0) / n,
    o = [];
  for (let i = 0; i < n; i++) {
    const q = L.opening(s0 + (i + 0.5) * c, c - gap, y0, ya, 'pointed', seg);
    o.push([s0 + i * c, y0], q[0], ...q.slice(2).reverse(), q[1]);
  }
  o.push([s1, y0], [s1, y1], [s0, y1]);
  L.slab(F.p(0, d), F.p(F.l, d), depth, o, [], { back });
};
// gothic canopy: a small steep gable with a pointed light in it
const canopy = (L, F, s, w, y, h, d) => {
  L.slab(F.p(s - w / 2, d), F.p(s + w / 2, d), d * 0.8, [[0, y], [w, y], [w / 2, y + h]], [L.opening(w / 2, w * 0.42, y + h * 0.08, y + h * 0.6, 'pointed', 4)], { back: false });
};
// windows drawn by the shader, with unbroken terracotta piers and set-back spandrels modelled on top
const wall = (L, a, b, y0, y1, o = {}) => {
  const F = frame(a, b),
    n = Math.max(1, Math.round(F.l / 2.35)),
    c = F.l / n,
    fl = o.flood || 0,
    top = o.top || y1 + 1;
  L.facade('deco', o.rgb || CREAM, { flood: fl, seed: o.seed || 118 });
  L.B.base = 0;
  L.B.top = top;
  L.quad([...a, y0], [...b, y0], [...b, y1], [...a, y1]);
  if (o.plain) return F;
  L.mat('stone', o.span || SPAN, { flood: fl * 0.8 });
  for (let k = Math.floor(y0 / FLOOR); (k + 0.9) * FLOOR < y1; k++) {
    const p = Math.max(y0, (k + 0.88) * FLOOR),
      q = Math.min(y1, (k + 1.18) * FLOOR);
    if (q > p + 0.2) L.quad(F.p(0, 0.08, p), F.p(F.l, 0.08, p), F.p(F.l, 0.08, q), F.p(0, 0.08, q));
  }
  L.mat('stone', CREAM, { flood: fl, tint: o.tint });
  const maj = o.major || ((i) => i % 2 === 0);
  for (let i = o.ends ? 0 : 1; i <= n - (o.ends ? 0 : 1); i++) {
    if (maj(i, n)) {
      shaft(L, F, i * c, 1.05, 0.55, y0, y1);
      shaft(L, F, i * c, 0.42, 0.82, y0, y1, 0);
    } else shaft(L, F, i * c, 0.6, 0.32, y0, y1, 0);
  }
  F.n = n;
  F.c = c;
  return F;
};
// pierced gothic parapet with a pinnacle on every other bay
const parapet = (L, F, y, h, o = {}) => {
  const n = Math.max(2, Math.round(F.l / 1.45)),
    d = o.d ?? 0.7;
  arcade(L, F, n, 0.4, y, y + h * 0.78, y + h, d, 0, 0, F.l, 4, true);
  const m2 = F.p(F.l / 2, d - 0.05);
  L.box(...m2, F.l, 0.3, y + h - 0.16, y + h + 0.04, Math.atan2(F.y, F.x), true);
  const m = Math.max(1, Math.round(F.l / (o.step || 4.67)));
  for (let i = o.ends ? 0 : 1; i <= m - (o.ends ? 0 : 1); i++) {
    const p = F.p((i * F.l) / m, d - 0.1);
    pinnacle(L, p[0], p[1], o.r || 0.42, y - 0.4, y + h + (o.up || 2.6));
  }
};
// pane of glass set into an opening: dark, or dimly lit
const pane = (L, F, d, hole, lit) => {
  if (lit) L.mat('glow', lit);
  else L.mat('metal', DARK);
  L.slab(F.p(0, d), F.p(F.l, d), 0, hole, [], { back: false });
};
const chance = (i) => {
  const v = Math.sin(i * 91.7 + 4.1) * 4375.5;
  return v - Math.floor(v);
};
const chamfer = (h, c) => [[-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c]];
const flip = (P) => P.map(([u, v]) => [u, -v]);
// a second site in the same file: its own origin, heading and ground level
const site = (L, at, yaw, gy, f) => {
  const B = L.B,
    D = L.def,
    k = [L.c, L.s, L.gy],
    nv = B.nv,
    nl = L.lights.length,
    nb = L.beads.length,
    x = at[0] - D.at[0],
    z = D.at[1] - at[1];
  L.def = { ...D, at, yaw };
  L.c = Math.cos(yaw);
  L.s = Math.sin(yaw);
  L.gy = B.gy = gy ?? Terrain.at(...at);
  f(L);
  for (let i = nv; i < B.nv; i++) {
    B.P[i * 4] += Math.round(x * L.q);
    B.P[i * 4 + 2] += Math.round(z * L.q);
  }
  for (let i = nl; i < L.lights.length; i += 6) ((L.lights[i] += x), (L.lights[i + 1] += z));
  for (let i = nb; i < L.beads.length; i += 3) ((L.beads[i] += x), (L.beads[i + 2] += z));
  L.def = D;
  [L.c, L.s, L.gy] = k;
  B.gy = L.gy;
};

// ---------- Woolworth Building ----------
const NORTH = [[-44.3, 5.9], [-14, 5.9], [-14, 14], [FRONT, 14], [FRONT, 22], [-44.3, 22]],
  NW = [1, 0, 0, 1, 1, 1],
  HALL = [[-44.3, -22], [FRONT, -22], [FRONT, 22], [-44.3, 22], [-44.3, 5.9], [-15.8, 5.9], [-15.8, -5.9], [-44.3, -5.9]];
const TOP = 108.75; // top of the 29-storey base

// ground to fourth floor: shopfronts, tall bronze-framed windows and a moulded band
function streetWall(L, a, b, bays, seed) {
  const F = frame(a, b),
    c = F.l / bays,
    holes = [];
  for (let i = 0; i < bays; i++) holes.push(L.opening((i + 0.5) * c, c - 1.25, 0.45, 4.25, 'flat'), L.opening((i + 0.5) * c, c - 1.45, 5.7, 12.7, 'segment', 6));
  L.mat('stone', LIME);
  L.slab(a, b, 0.6, [[0, 0], [F.l, 0], [F.l, 15], [0, 15]], holes, { back: false });
  for (let i = 0; i < bays; i++) {
    const q = [i * c, (i + 1) * c].map((s) => F.p(s, -0.5));
    L.facade('modern', [120, 112, 96], { shop: true, seed: (seed * 7 + i * 13) % 250 });
    L.B.base = 0;
    L.B.top = 60;
    L.quad([...q[0], 0], [...q[1], 0], [...q[1], 4.3], [...q[0], 4.3]);
    pane(L, F, -0.5, holes[i * 2 + 1], chance(seed + i) < 0.55 ? LIT[i % 3] : null);
    L.mat('metal', BRONZE);
    const m = (i + 0.5) * c,
      w = c - 1.45;
    for (const s of [-w / 6, w / 6]) shaft(L, F, m + s, 0.16, -0.3, 5.7, 12.6, 0);
    for (const y of [8.6, 9.6]) L.quad(F.p(m - w / 2, -0.36, y), F.p(m + w / 2, -0.36, y), F.p(m + w / 2, -0.36, y + (y < 9 ? 1 : 0.12)), F.p(m - w / 2, -0.36, y + (y < 9 ? 1 : 0.12)));
  }
  L.mat('stone', LIME);
  for (let i = 0; i <= bays; i++) {
    shaft(L, F, Math.max(0.5, Math.min(F.l - 0.5, i * c)), 1, 0.4, 0, 15, 0);
  }
  L.mat('stone', GRANITE);
  L.quad(F.p(0, 0.05, 0), F.p(F.l, 0.05, 0), F.p(F.l, 0.05, 0.45), F.p(0, 0.05, 0.45));
}

// the deep pointed doorway on Broadway
function portal(L) {
  const u = 14,
    a = [u, -4.2],
    b = [u, 4.2];
  let F;
  [[6.6, 12.4, 0.9, 0], [5.7, 11.5, 0.8, 0.9], [4.8, 10.5, 0.7, 1.7]].forEach(([w, y1, d, back], i) => {
    F = frame([u - back, -4.2], [u - back, 4.2]);
    L.mat('stone', i === 1 ? [204, 188, 156] : CREAM, { flood: 0.12 });
    L.slab(F.a, F.b, d, [[0, 0], [8.4, 0], [8.4, 15], [0, 15]], [L.opening(4.2, w, 0.02, y1, 'pointed', 14)], { back: false });
    // slim shafts and a roll moulding follow each arch
    const q = L.opening(4.2, w + 0.3, 0, y1 + 0.25, 'pointed', 14);
    const pts = [q[1], ...q.slice(2), q[0]];
    for (let k = 0; k + 1 < pts.length; k++) L.rod(F.p(pts[k][0], 0.02, pts[k][1]), F.p(pts[k + 1][0], 0.02, pts[k + 1][1]), 0.13, 5);
  });
  // glass, bronze doors and tracery
  F = frame([u - 2.3, -4.2], [u - 2.3, 4.2]);
  pane(L, F, 0, L.opening(4.2, 4.8, 0.05, 10.5, 'pointed', 14), [98, 76, 46]);
  L.mat('metal', GOLD, { flood: 0.25, tint: 'gold' });
  for (const s of [-2.4, -0.8, 0.8, 2.4]) L.box(u - 2.25, s, 0.16, 0.14, 0, 6.6);
  for (const y of [2.5, 3.5, 6.5]) L.box(u - 2.25, 0, 0.2, 4.8, y, y + (y === 2.5 ? 0.45 : 0.18));
  for (const s of [-1.6, 0, 1.6]) L.box(u - 2.25, s, 0.1, 0.05, 0, 2.5);
  for (const s of [-1.6, 0, 1.6]) {
    const q = L.opening(4.2 + s, 1.5, 6.6, 8.1, 'pointed', 6).slice(2);
    for (let k = 0; k + 1 < q.length; k++) L.beam(F.p(q[k][0], 0.06, q[k][1]), F.p(q[k + 1][0], 0.06, q[k + 1][1]), 0.06);
  }
  for (let k = 0; k < 12; k++) {
    const g = (i) => F.p(4.2 + Math.cos((i / 12) * 6.283) * 0.72, 0.06, 9 + Math.sin((i / 12) * 6.283) * 0.72);
    L.beam(g(k), g(k + 1), 0.06);
  }
  L.mat('stone', [160, 140, 104]);
  L.text('WOOLWORTH BUILDING', [u + 0.06, -L.textWidth('WOOLWORTH BUILDING', 0.42) / 2, 13.55], Math.PI / 2, 0.42, 0.035);
  // carved gable, niches and tall flanking pinnacles
  L.mat('stone', CREAM, { flood: 0.12 });
  F = frame(a, b);
  for (const s of [-0.1, 8.5]) {
    shaft(L, F, s, 1.5, 0.9, 0, 15.6, 1.2);
    for (const y of [4.2, 8.6]) {
      const p = F.p(s, 0.95);
      L.box(...p, 0.7, 0.9, y - 0.35, y);
      L.lathe(...p, [[y, 0.24], [y + 1, 0.2], [y + 1.35, 0.24], [y + 1.5, 0.12], [y + 1.75, 0.14], [y + 1.85, 0]], 6);
      canopy(L, F, s, 1.2, y + 2, 1.3, 1.35);
    }
    const p = F.p(s, 1.15);
    pinnacle(L, ...p, 0.55, 15.4, 21);
  }
  L.mat('concrete', [120, 116, 108]);
  L.flat([[u + 0.1, -3.3], [u + 0.1, 3.3], [u - 2.3, 3.3], [u - 2.3, -3.3]], 0.04, 'same');
}

// steep copper roof with dormers behind the parapet of each wing
function wingRoof(L, M) {
  const P = M(NORTH);
  L.mat('metal', VERDE, { flood: 0.1 });
  L.loft(inset(P, 1.5, NW), 110, inset(P, 4, NW), 119, { roof: 'same' });
  L.mat('stone', CREAM, { flood: 0.1 });
  mould(L, inset(P, 4, NW), [[0, 118.8], [0.25, 118.9], [0.25, 119.4], [0, 119.4]], NW);
  const E = [[P[4], P[5]], [P[3], P[4]], [P[5], P[0]]];
  for (const [i, [p, q]] of E.entries()) {
    const F = M === flip ? frame(q, p) : frame(p, q),
      n = Math.max(1, Math.round(F.l / 9.3));
    for (let k = 0; k < n; k++) dormer(L, F, ((k + 0.5) * F.l) / n, 2, 111.4, 3, -1.75, -0.28, 0.1, chance(i * 9 + k) < 0.4);
  }
}
// gabled dormer. d: how far out of the face its front stands at y, lean: slope of the roof behind it (out per metre up)
function dormer(L, F, s, w, y, h, d, lean, flood, lit) {
  const h1 = h * 0.62,
    hole = L.opening(s, w * 0.5, y + h * 0.12, y + h * 0.66, 'pointed', 4),
    out = d + 0.3,
    dep = 0.3 - lean * h + 0.1;
  L.mat('stone', CREAM, { flood, tint: 'gold' });
  L.slab(F.p(0, out), F.p(F.l, out), 0.25, [[s - w / 2, y], [s + w / 2, y], [s + w / 2, y + h1], [s, y + h], [s - w / 2, y + h1]], [hole], { back: false });
  L.quad(F.p(s + w / 2, out, y), F.p(s + w / 2, out - dep, y), F.p(s + w / 2, out - dep, y + h1), F.p(s + w / 2, out, y + h1));
  L.quad(F.p(s - w / 2, out - dep, y), F.p(s - w / 2, out, y), F.p(s - w / 2, out, y + h1), F.p(s - w / 2, out - dep, y + h1));
  pane(L, F, out - 0.2, hole, lit ? LIT[0] : null);
  L.mat('metal', VERDE, { flood: flood * 0.8, tint: 'gold' });
  const e = 0.18,
    o2 = out + 0.12;
  L.quad(F.p(s + w / 2 + e, o2, y + h1 - 0.1), F.p(s + w / 2 + e, out - dep, y + h1 - 0.1), F.p(s, out - dep, y + h + 0.12), F.p(s, o2, y + h + 0.12));
  L.quad(F.p(s - w / 2 - e, out - dep, y + h1 - 0.1), F.p(s - w / 2 - e, o2, y + h1 - 0.1), F.p(s, o2, y + h + 0.12), F.p(s, out - dep, y + h + 0.12));
}

// octagonal corner turret with lancets, a crown of small points and a spire
function tourelle(L, u, v, r, y0, y1, y2, o) {
  const f = o.flood || 0,
    ph = [0.3927, 6.6759],
    n = 8;
  L.mat('stone', CREAM, { flood: f, tint: o.tint });
  L.lathe(u, v, [[y0, r], [y1 - 0.9, r], [y1 - 0.4, r * 1.2], [y1 + 0.4, r * 1.24], [y1 + 0.4, r * 1.02], [y1 + 0.41, 0]], n, { smooth: false, arc: ph });
  for (let k = 0; k < n; k++) {
    const t = ph[0] + (k / n) * 6.28319,
      c = Math.cos(t),
      s = Math.sin(t);
    L.beam([u + c * r, v + s * r, y0], [u + c * r, v + s * r, y1 - 0.6], r * 0.075);
    L.lathe(u + c * r * 1.12, v + s * r * 1.12, [[y1 + 0.3, r * 0.13], [y1 + 0.4 + r * 1.1, 0]], 4, { smooth: false });
    if (!o.lancet || Math.cos(t + 0.39) * u + Math.sin(t + 0.39) * v < -r * 2) continue; // not on the sides against the roof
    const F = frame([u + c * r, v + s * r], [u + Math.cos(t + 0.7854) * r, v + Math.sin(t + 0.7854) * r]);
    for (const [q0, q1] of o.lancet) {
      pane(L, F, 0.03, L.opening(F.l / 2, F.l * 0.42, q0, q1, 'pointed', 4), k % 2 ? null : LIT[2]);
    }
    L.mat('stone', CREAM, { flood: f, tint: o.tint });
  }
  if (o.copper) L.mat('metal', VERDE, { flood: f * 0.85, tint: 'gold' });
  L.lathe(u, v, [[y1 + 0.4, r * 0.92], [y1 + (y2 - y1) * 0.35, r * 0.52], [y2, 0]], n, { smooth: false, arc: ph });
  L.mat('metal', GOLD, { flood: f, tint: 'gold' });
  L.rod([u, v, y2 - 0.6], [u, v, y2 + r * 0.9], r * 0.05, 5, 0.02);
  L.ball(u, v, y2 + 0.1, r * 0.13, 6);
}

function woolworth(L) {
  const id = (P) => P;
  L.mat('stone', GRANITE);
  L.foot(HALL);
  // street level
  streetWall(L, [FRONT, -22], [FRONT, -14], 2, 3);
  streetWall(L, [14, -14], [14, -4.2], 2, 11);
  portal(L);
  streetWall(L, [14, 4.2], [14, 14], 2, 17);
  streetWall(L, [FRONT, 14], [FRONT, 22], 2, 23);
  streetWall(L, [FRONT, 22], [-44.3, 22], 12, 31);
  streetWall(L, [-44.3, -22], [FRONT, -22], 12, 47);
  streetWall(L, [-44.3, 22], [-44.3, 5.9], 3, 61);
  streetWall(L, [-44.3, -5.9], [-44.3, -22], 3, 67);
  L.mat('stone', LIME);
  for (const s of [-14, 14]) L.box((14 + FRONT) / 2, s, 14 - FRONT, 0.02, 0, 15);
  const belt = [[FRONT, -22], [FRONT, 22], [-44.3, 22], [-44.3, -22]];
  mould(L, belt, [[0, 14.2], [0.75, 14.9], [0.75, 15.4], [0.1, 15.9]]);
  L.mat('stone', CREAM);
  mould(L, [[14, -13.9], [14, 13.9], [12, 13.9], [12, -13.9]], [[0, 14.2], [0.8, 14.9], [0.8, 15.4], [0.1, 15.9]], [1, 0, 0, 0]);

  // the 29-storey base: sides, back wings and the light court
  const c = 1.15,
    outer = [
      [[FRONT, 14], [FRONT, 22 - c]],
      [[FRONT, -22 + c], [FRONT, -14]],
      [[FRONT - c, 22], [-44.3 + c, 22]],
      [[-44.3 + c, -22], [FRONT - c, -22]],
      [[-44.3, 22 - c], [-44.3, 5.9 + c]],
      [[-44.3, -5.9 - c], [-44.3, -22 + c]],
    ];
  L.mat('stone', CREAM);
  for (const [i, [a, b]] of outer.entries()) {
    const F = wall(L, a, b, 15, TOP, { seed: 118, major: i < 2 ? (k) => k === (i ? 0 : 3) : undefined }),
      n = F.n;
    // two storeys of tracery under the cornice
    if (i < 4) arcade(L, F, n, 0.5, 93.75, 100.6, 101.6, 0.42, 0.42, 0, F.l, 4);
    arcade(L, F, n * 2, 0.4, 101.6, 103.4, 104.2, 0.6, 0, 0, F.l, 4);
    arcade(L, F, n, 0.42, 104.2, 108, TOP, 0.75, 0.6, 0, F.l, 4);
    L.mat('stone', [150, 160, 142]);
    L.quad(F.p(0, 0.2, 101.6), F.p(F.l, 0.2, 101.6), F.p(F.l, 0.2, 104.2), F.p(0, 0.2, 104.2));
    L.mat('stone', CREAM);
    for (let k = 1; k < n; k += 2) canopy(L, F, k * F.c, F.c * 1.5, 110, 3.6, 1.35);
    parapet(L, F, 110.4, 1.9, { d: 1.1 });
  }
  for (const [u, v] of [[FRONT, 22], [FRONT, -22], [-44.3, 22], [-44.3, -22], [-44.3, 5.9], [-44.3, -5.9]]) {
    const q = [u - Math.sign(u) * (c / 2 - 0.25), v - Math.sign(v) * (Math.abs(v) < 6 ? -1 : 1) * (c / 2 - 0.25)];
    L.box(...q, c + 0.5, c + 0.5, 15, 111);
    for (const e of [-0.45, 0.45]) for (const f of [-0.45, 0.45]) L.box(q[0] + e * 1.7, q[1] + f * 1.7, 0.34, 0.34, 15, 111.4);
    L.box(...q, c + 1.1, c + 1.1, 111, 112);
    pinnacle(L, ...q, 0.85, 112, 119.5);
  }
  for (const M of [id, flip]) {
    L.mat('stone', CREAM);
    mould(L, M(NORTH), [[0, TOP - 0.6], [0.9, TOP], [1.25, 109.4], [1.25, 110.4], [0.9, 110.4], [0, 110.3]], NW);
    L.flat(inset(M(NORTH), 0, NW), 110.3, [120, 116, 106]);
    wingRoof(L, M);
  }
  const court = [212, 206, 190];
  wall(L, [-44.3, 5.9], [-15.8, 5.9], 0, TOP, { plain: true, rgb: court });
  wall(L, [-15.8, -5.9], [-44.3, -5.9], 0, TOP, { plain: true, rgb: court });
  wall(L, [-15.8, 5.9], [-15.8, -5.9], 0, TOP + 1.6, { plain: true, rgb: court });
  L.mat('stone', CREAM);
  L.flat([[-15.8, -5.9], [-14, -5.9], [-14, 5.9], [-15.8, 5.9]], TOP + 1.55, 'same');

  // the tower
  const S = [[[14, -14], [14, 14]], [[14, 14], [-14, 14]], [[-14, 14], [-14, -14]], [[-14, -14], [14, -14]]],
    strong = (k, n) => k === 4 || k === n - 4 || k === 0 || k === n;
  S.forEach(([a, b], i) => {
    const F = wall(L, a, b, i ? 109.5 : 15, T1, { seed: 77, top: 169.8, major: strong, flood: 0 });
    for (const k of [1, 4, 8, 11]) shaft(L, F, k * F.c, 1.5, 0.75, i ? 109.5 : 15, T1 + 1);
    for (const [y, d] of i ? [[153.75, 0.45]] : [[93.75, 0.45], [153.75, 0.45]]) {
      arcade(L, F, 10, 0.5, y, y + 6.6, y + 7.6, d, d, F.c, F.l - F.c, 4);
      arcade(L, F, 20, 0.4, y + 7.6, y + 9.6, y + 10.4, d + 0.2, 0, F.c, F.l - F.c, 4);
      arcade(L, F, 10, 0.42, y + 10.4, y + 14.1, y + 15, d + 0.35, d + 0.35, F.c, F.l - F.c, 4);
      if (y > 100) for (const [s, w] of [[2.5, 6], [6, 8], [9.5, 6]]) canopy(L, F, s * F.c, w, T1 + 1.4, w * 0.85, 1.3);
    }
    if (!i) canopy(L, F, 14, 8.6, 109.6, 7, 1.3);
    parapet(L, F, T1 + 1.6, 1.7, { d: 0.9, up: 2 });
  });
  mould(L, [[-14, -14], [14, -14], [14, 14], [-14, 14]], [[0.4, T1 - 0.4], [1.1, T1 + 0.4], [1.1, T1 + 1.6], [0, T1 + 1.6]]);
  L.flat([[-14, -14], [14, -14], [14, 14], [-14, 14]], T1 + 1.5, 'same');
  for (const u of [-1, 1]) for (const v of [-1, 1]) tourelle(L, u * 13.1, v * 13.1, 1.75, u > 0 ? 15 : 109, 174, 183, { flood: 0.14, tint: 'gold' });

  // second stage, 42nd to 48th floors
  const G = chamfer(11.9, 2.6);
  for (let i = 0; i < 8; i++) {
    const F = wall(L, G[i], G[(i + 1) % 8], T1 + 1.5, T2, { seed: 78, top: 193, flood: 0.2, tint: 'gold', ends: true, major: i % 2 ? () => false : (k, n) => k % 2 === 1 - (n % 2) || k === 0 || k === n });
    if (i % 2) continue;
    arcade(L, F, F.n, 0.45, 182.6, 188.2, 189.2, 0.45, 0.45);
    arcade(L, F, F.n * 2, 0.36, 189.2, 190.6, T2, 0.6, 0, 0, F.l, 4);
    for (const s of [0.2, 0.5, 0.8]) canopy(L, F, s * F.l, s === 0.5 ? 6 : 4, T2 + 1, s === 0.5 ? 6 : 4, 1.1);
    parapet(L, F, T2 + 1.2, 1.5, { d: 0.75, up: 1.6, step: 3.4, r: 0.34 });
  }
  L.mat('stone', CREAM, { flood: 0.27, tint: 'gold' });
  mould(L, G, [[0.3, T2 - 0.4], [0.95, T2 + 0.3], [0.95, T2 + 1.2], [0, T2 + 1.2]]);
  L.flat(G, T2 + 1.1, 'same');

  crown(L);
  L.light(18, 0, 13, [1, 0.74, 0.4]);
  for (const v of [-18, 18]) L.light(17, v, 8, [0.6, 0.48, 0.3]);
}

const CROWN = { y0: 200.4, y1: 227, h0: 9.1, h1: 2.5 };
function crown(L) {
  const { y0, y1, h0, h1 } = CROWN,
    k = (h1 - h0) / (y1 - y0),
    flood = 0.34,
    W = chamfer(9.7, 3.3);
  // drum with tall pointed windows and a steep gable on each side
  for (let i = 0; i < 8; i++) {
    const F = frame(W[i], W[(i + 1) % 8]),
      n = i % 2 ? 1 : 4,
      c = F.l / n,
      holes = Array.from({ length: n }, (_, j) => L.opening((j + 0.5) * c, i % 2 ? 1.6 : 1.9, 193.4, 199, 'pointed', 6));
    L.mat('stone', CREAM, { flood, tint: 'gold' });
    L.slab(F.a, F.b, 0.5, [[0, T2 + 1], [F.l, T2 + 1], [F.l, y0], [0, y0]], holes, { back: false });
    holes.forEach((q, j) => pane(L, F, -0.4, q, j % 3 ? LIT[2] : LIT[0]));
    L.mat('stone', CREAM, { flood, tint: 'gold' });
    if (i % 2) continue;
    for (let j = 0; j <= n; j++) {
      shaft(L, F, Math.max(0.3, Math.min(F.l - 0.3, j * c)), 0.6, 0.45, T2 + 1, y0 + 0.4);
      const p = F.p(Math.max(0.3, Math.min(F.l - 0.3, j * c)), 0.35);
      pinnacle(L, ...p, 0.3, y0, y0 + 3.6);
    }
  }
  mould(L, W, [[0, y0 - 0.7], [0.55, y0 - 0.2], [0.55, y0 + 0.4], [-0.6, y0 + 0.4]]);
  // the copper pyramid
  L.mat('metal', VERDE, { flood: flood * 0.8, tint: 'gold' });
  const A = chamfer(h0, 3.1),
    Z = chamfer(h1, 0.95);
  L.loft(A, y0 + 0.3, Z, y1);
  const at = (t) => A.map((p, i) => [p[0] + (Z[i][0] - p[0]) * t, p[1] + (Z[i][1] - p[1]) * t]);
  // standing seams, ribs and bands
  for (let i = 0; i < 8; i += 2)
    for (let s = 1; s < 8; s++) {
      const g = (P, e) => {
        const a = P[i],
          b = P[(i + 1) % 8],
          F = frame(a, b);
        return F.p((F.l * s) / 8, 0.03, e);
      };
      L.beam(g(A, y0 + 0.4), g(Z, y1), 0.07);
    }
  L.mat('stone', CREAM, { flood, tint: 'gold' });
  for (let i = 0; i < 8; i++) L.beam([...A[i], y0], [...Z[i], y1], 0.24);
  for (const t of [0.3, 0.56, 0.78]) {
    const y = y0 + 0.3 + (y1 - y0 - 0.3) * t;
    mould(L, at(t), [[0, y], [0.25, y + 0.1], [0.25, y + 0.45], [-0.1, y + 0.55]]);
  }
  // rows of dormers, fewer as the roof narrows
  for (let i = 0; i < 8; i++)
    for (const [y, n, w, h] of i % 2 ? [[202.5, 1, 1.5, 3.4]] : [[201.4, 3, 2.2, 5.2], [209.2, 2, 1.7, 3.9], [216, 1, 1.7, 3.6], [221.8, 1, 1.1, 2.4]]) {
      const F = frame(...[i, (i + 1) % 8].map((j) => at((y - y0 - 0.3) / (y1 - y0 - 0.3))[j]));
      for (let j = 0; j < n; j++) dormer(L, F, ((j + 0.5) * F.l) / n, n === 3 && j === 1 ? w * 1.15 : w, y, n === 3 && j === 1 ? h * 1.2 : h, 0, k, flood, true);
    }
  // the four corner tourelles
  for (const u of [-1, 1]) for (const v of [-1, 1]) tourelle(L, u * 9.6, v * 9.6, 2.1, 184, 205.5, 216, { flood, tint: 'gold', copper: true, lancet: [[187.5, 192.5], [194.5, 199], [200.4, 203.8]] });
  // lantern
  const O = (r) => L.ring(0, 0, r, 8, 0.3927);
  L.mat('stone', CREAM, { flood: 0.47, tint: 'gold' });
  mould(L, O(2.6), [[0, y1 - 0.6], [0.7, y1 + 0.2], [0.7, y1 + 0.7], [-0.3, y1 + 0.7]]);
  L.flat(O(3.1), y1 + 0.68, 'same');
  const R = O(3.05),
    Q = O(1.95);
  for (let i = 0; i < 8; i++) {
    const F = frame(R[i], R[(i + 1) % 8]);
    arcade(L, F, 3, 0.28, y1 + 0.7, y1 + 1.5, y1 + 1.8, 0, 0.14, 0, F.l, 4, true);
    pinnacle(L, ...R[i], 0.2, y1 + 0.7, y1 + 3.4);
    const D = frame(Q[i], Q[(i + 1) % 8]);
    arcade(L, D, 1, 0.5, y1 + 0.7, y1 + 5, y1 + 5.8, 0.1, 0.3, 0, D.l, 8);
    L.beam([...Q[i], y1 + 0.7], [...Q[i], y1 + 6], 0.17);
    pinnacle(L, ...Q[i], 0.18, y1 + 6.2, y1 + 8.2);
  }
  mould(L, Q, [[0, y1 + 5.7], [0.45, y1 + 6], [0.45, y1 + 6.4], [-0.3, y1 + 6.4]]);
  L.mat('glow', [150, 112, 62]);
  L.lathe(0, 0, [[y1 + 0.7, 1.35], [y1 + 5.4, 1.35]], 8);
  L.mat('metal', VERDE, { flood: 0.34, tint: 'gold' });
  L.lathe(0, 0, [[y1 + 6.4, 1.9], [y1 + 7.4, 1.25], [y1 + 9.4, 0.7], [y1 + 12, 0.16]], 8, { smooth: false, arc: [0.3927, 6.6759] });
  L.mat('metal', GOLD, { flood: 0.6, tint: 'gold' });
  L.ball(0, 0, y1 + 12.2, 0.32, 8);
  L.rod([0, 0, y1 + 12], [0, 0, 241.4], 0.09, 6, 0.03);
}

// ---------- City Hall. u runs along the front from left to right, v into the building ----------
const SASH = [206, 200, 186],
  MARBLE = [226, 219, 202];
const balustrade = (L, a, b, y, h = 1.15, gap = 0.58) => {
  const F = frame(a, b),
    n = Math.max(1, Math.round(F.l / 3.9)),
    c = F.l / n,
    r = Math.atan2(F.y, F.x);
  for (const [y0, y1, w] of [[y, y + 0.2, 0.36], [y + h - 0.2, y + h, 0.4]]) L.box(...F.p(F.l / 2, -0.2), F.l, w, y0, y1, r, y1 > y + 0.5);
  for (let i = 0; i <= n; i++) L.box(...F.p(i * c, -0.2), 0.55, 0.5, y, y + h + 0.08, r);
  for (let i = 0; i < n; i++) {
    const m = Math.max(2, Math.floor((c - 0.6) / gap));
    for (let j = 0; j < m; j++) {
      const s = i * c + 0.3 + ((j + 0.5) * (c - 0.6)) / m,
        p = F.p(s, -0.2),
        q = L.rect(...p, 0.17, 0.17, r);
      L.prism(q, y + 0.2, y + h - 0.2, { roof: false });
    }
  }
};
function hallWall(L, a, b, bays, seed, o = {}) {
  const F = frame(a, b),
    c = F.l / bays,
    y1 = 12.2,
    H = [];
  for (let i = 0; i < bays; i++) {
    const s = (i + 0.5) * c;
    H.push(o.doors ? { s, w: 2, y0: 1.72, y1: 6.2, k: 'round', door: true } : { s, w: 1.55, y0: 2.6, y1: 5.9, k: 'flat' }, { s, w: 1.7, y0: 8.05, y1: 11.7, k: 'round' });
  }
  const holes = H.map((q) => L.opening(q.s, q.w, q.y0, q.y1, q.k, 6));
  L.mat('stone', MARBLE, { flood: 0.2 });
  L.slab(a, b, 0.45, [[0, 1.7], [F.l, 1.7], [F.l, y1], [0, y1]], holes, { back: false });
  H.forEach((q, i) => {
    pane(L, F, -0.36, holes[i], chance(seed + i * 1.7) < (q.door ? 0.9 : 0.4) ? LIT[i % 3] : null);
    // white sashes
    L.mat('trim', SASH);
    const bar = (s0, s1, y0, y) => L.quad(F.p(s0, -0.31, y0), F.p(s1, -0.31, y0), F.p(s1, -0.31, y), F.p(s0, -0.31, y)),
      hw = q.w / 2,
      sp = q.k === 'round' ? q.y1 - hw : q.y1;
    for (const e of [-hw / 3, hw / 3]) bar(q.s + e - 0.03, q.s + e + 0.03, q.y0, q.y1 - (q.k === 'round' ? 0.06 : 0));
    if (o.fine) for (const e of [-hw, hw - 0.08]) bar(q.s + e, q.s + e + 0.08, q.y0, sp);
    for (let y = q.y0; y < sp - 0.2; y += (sp - q.y0) / (o.fine ? 4 : 2)) bar(q.s - hw, q.s + hw, y, y + 0.06);
    bar(q.s - hw, q.s + hw, sp - 0.05, sp + 0.07);
    // sill, keystone or lintel
    L.mat('stone', [236, 230, 214], { flood: 0.2 });
    const r = Math.atan2(F.y, F.x);
    if (!q.door) L.box(...F.p(q.s, 0.08), q.w + 0.5, 0.34, q.y0 - 0.22, q.y0, r);
    if (q.k === 'round') {
      L.box(...F.p(q.s, 0.04), 0.34, 0.26, q.y1 - 0.12, q.y1 + 0.42, r, true);
      for (const e of [-1, 1]) L.box(...F.p(q.s + e * (hw + 0.22), 0), 0.44, 0.24, sp - 0.12, sp + 0.12, r);
      const R = L.opening(q.s, q.w + 0.36, q.y0, q.y1 + 0.18, 'round', 6).slice(2);
      if (o.fine) L.slab(F.p(0, 0.05), F.p(F.l, 0.05), 0, [...R, ...holes[i].slice(2).reverse()], [], { back: false });
    } else L.box(...F.p(q.s, 0.12), q.w + 0.6, 0.36, q.y1 + 0.2, q.y1 + 0.5, r, true);
  });
  // pilasters on both floors
  L.mat('stone', [234, 228, 212], { flood: 0.2 });
  const r = Math.atan2(F.y, F.x);
  for (let i = 0; i <= bays; i++) {
    const s = Math.max(0.34, Math.min(F.l - 0.34, i * c)),
      p = F.p(s, 0.04);
    for (const [y0, y] of [[1.7, 6.75], [7.55, y1]]) {
      const e = [[s - 0.28, 0], [s - 0.28, 0.14], [s + 0.28, 0.14], [s + 0.28, 0]];
      for (let k = 0; k < 3; k++) L.quad(F.p(...e[k], y0), F.p(...e[k + 1], y0), F.p(...e[k + 1], y), F.p(...e[k], y));
      L.box(...p, 0.74, 0.38, y - 0.42, y, r, true);
    }
  }
}
function cityHall(L) {
  // outline from the map: projecting wings, a recessed front and a shallow projection at the back
  const P = [[-33.3, -16.6], [-20.9, -16.6], [-20.9, -9.6], [20.9, -9.6], [20.9, -16.6], [33.3, -16.6], [33.3, 16.6], [9.1, 16.6], [9.1, 19.6], [-9.1, 19.6], [-9.1, 16.6], [-33.3, 16.6]],
    N = [3, 2, 0, 2, 3, 9, 6, 1, 5, 1, 6, 9];
  L.mat('stone', [150, 134, 118]);
  L.foot(P);
  L.prism(inset(P, -0.14), 0, 1.7, { roof: 'same' });
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length];
    if (N[i]) return hallWall(L, a, b, N[i], 5 + i * 31, { fine: i < 5 });
    hallWall(L, a, [-9.1, -9.6], 3, 200, { fine: true });
    hallWall(L, [-9.1, -9.6], [9.1, -9.6], 5, 230, { doors: true, fine: true });
    hallWall(L, [9.1, -9.6], b, 3, 260, { fine: true });
  });
  L.mat('stone', MARBLE, { flood: 0.25 });
  mould(L, P, [[0.02, 6.75], [0.25, 6.9], [0.25, 7.25], [0.1, 7.3], [0.1, 7.55], [0, 7.55]]);
  mould(L, P, [[0.05, 12.2], [0.05, 12.85], [0.55, 13.15], [0.7, 13.5], [0, 13.52]]);
  L.flat(P, 13.45, [128, 130, 126]);
  P.forEach((a, i) => balustrade(L, a, P[(i + 1) % P.length], 13.5, 1.15, i < 5 ? 0.58 : 0.85));
  // low copper roofs
  L.mat('metal', [150, 172, 158]);
  for (const s of [-1, 1]) {
    L.gable(s * 27.1, 0, 31.4, 10.6, 13.5, 16.4, Math.PI / 2, 0.36);
    L.gable(s * 14.6, 3.4, 15, 24, 13.5, 16.3, 0, 0);
  }
  L.gable(0, 17, 15, 4, 13.5, 14.8, 0, 0.2);
  // attic storey over the middle
  const a = [[-9.1, -9.3], [9.1, -9.3], [9.1, 15.4], [-9.1, 15.4]];
  a.forEach((p, i) => {
    const q = a[(i + 1) % 4],
      F = frame(p, q),
      n = i % 2 ? 6 : 5,
      c = F.l / n,
      H = Array.from({ length: n }, (_, j) => L.opening((j + 0.5) * c, 1.5, 14.9, 16.5, 'flat'));
    L.mat('stone', MARBLE, { flood: 0.25 });
    L.slab(p, q, 0.35, [[0, 13.4], [F.l, 13.4], [F.l, 17.1], [0, 17.1]], H, { back: false });
    H.forEach((h, j) => {
      pane(L, F, -0.28, h, chance(i * 7 + j) < 0.3 ? LIT[1] : null);
      L.mat('trim', SASH);
      const s = (j + 0.5) * c;
      L.quad(F.p(s - 0.04, -0.24, 14.9), F.p(s + 0.04, -0.24, 14.9), F.p(s + 0.04, -0.24, 16.5), F.p(s - 0.04, -0.24, 16.5));
      L.quad(F.p(s - 0.75, -0.24, 15.66), F.p(s + 0.75, -0.24, 15.66), F.p(s + 0.75, -0.24, 15.74), F.p(s - 0.75, -0.24, 15.74));
    });
    L.mat('stone', MARBLE, { flood: 0.25 });
    for (let j = 0; j <= n; j++) L.box(...F.p(Math.max(0.3, Math.min(F.l - 0.3, j * c)), 0.04), 0.5, 0.2, 13.5, 17.1, Math.atan2(F.y, F.x));
  });
  mould(L, a, [[0, 17], [0.45, 17.3], [0.45, 17.6], [0, 17.62]]);
  L.flat(a, 17.58, [128, 130, 126]);
  a.forEach((p, i) => balustrade(L, p, a[(i + 1) % 4], 17.6, 1));
  // skylight over the rotunda
  L.mat('metal', [150, 160, 156]);
  L.cyl(0, 7, 3, 17.5, 18.6, 16);
  L.dome(0, 7, 2.8, 18.6, 1.9, 16, 5);

  // portico of one storey with a terrace above and broad steps in front
  const fl = 1.7;
  L.mat('stone', [190, 184, 170]);
  L.box(0, -11.6, 19.4, 4.2, -0.3, fl);
  L.stairs([0, -17.9], [0, -13.7], 17.2, 0, fl, 10);
  for (const s of [-1, 1]) {
    L.box(s * 9.3, -15.6, 1.3, 4.6, -0.3, fl + 0.05);
    L.box(s * 9.3, -17.4, 1.5, 1.5, -0.3, fl + 0.35);
  }
  L.mat('stone', [236, 230, 214], { flood: 0.3 });
  for (const s of [-8.55, -7.35, -4.4, -1.55, 1.55, 4.4, 7.35, 8.55]) L.column(s, -12.75, 0.29, fl, 6.55, 12);
  for (const s of [-1, 1]) L.column(s * 8.55, -11.2, 0.29, fl, 6.55, 10);
  const top = [[-9.3, -13.2], [9.3, -13.2], [9.3, -9.6], [-9.3, -9.6]];
  mould(L, top, [[0, 6.5], [0, 7], [0.3, 7.2], [0.35, 7.5], [0, 7.52]], [1, 1, 0, 1]);
  L.flat(top, 7.5, 'same');
  L.flat(top, 6.52, 'same', true);
  balustrade(L, [-9.3, -13.2], [9.3, -13.2], 7.5, 1);
  balustrade(L, [9.3, -13.2], [9.3, -9.7], 7.5, 1);
  balustrade(L, [-9.3, -9.7], [-9.3, -13.2], 7.5, 1);
  cupola(L, 0, -1);
  for (const s of [-1, 1]) gasLamp(L, s * 9.3, -17.4, fl + 0.35, 3.4);
  L.light(0, -16, 12, [0.9, 0.7, 0.42]);
  for (const s of [-24, 24]) L.light(s, -20, 9, [0.5, 0.4, 0.26]);
}
function cupola(L, u, v) {
  const WHITE = [232, 228, 216],
    o = { flood: 0.45 };
  L.mat('stone', WHITE, o);
  // square base with clock faces
  L.box(u, v, 6.6, 6.6, 17.5, 18.6);
  L.box(u, v, 5.6, 5.6, 18.6, 21.6);
  mould(L, L.rect(u, v, 5.6, 5.6), [[0, 21.2], [0.4, 21.5], [0.4, 21.8], [-0.4, 21.85]]);
  L.flat(L.rect(u, v, 6, 6), 21.78, 'same');
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2,
      c = Math.cos(t),
      s = Math.sin(t),
      F = frame([u + c * 2.8 + s * 2.8, v + s * 2.8 - c * 2.8], [u + c * 2.8 - s * 2.8, v + s * 2.8 + c * 2.8]),
      disc = (r, d) => L.slab(F.p(0, d), F.p(5.6, d), 0, Array.from({ length: 16 }, (_, k) => [2.8 + Math.cos((k / 16) * 6.283) * r, 20 + Math.sin((k / 16) * 6.283) * r]), [], { back: false });
    L.mat('stone', WHITE, o);
    for (const e of [0.35, 5.25]) shaft(L, F, e, 0.6, 0.18, 18.6, 21.2, 0);
    L.mat('metal', [60, 64, 58]);
    disc(1.12, 0.05);
    L.mat('glow', [112, 104, 84]);
    disc(0.98, 0.09);
    L.mat('metal', [24, 24, 26]);
    for (let k = 0; k < 12; k++) {
      const g = (k * Math.PI) / 6;
      const m = [2.8 + Math.cos(g) * 0.84, 20 + Math.sin(g) * 0.84];
      L.quad(F.p(m[0] - 0.05, 0.12, m[1] - 0.05), F.p(m[0] + 0.05, 0.12, m[1] - 0.05), F.p(m[0] + 0.05, 0.12, m[1] + 0.05), F.p(m[0] - 0.05, 0.12, m[1] + 0.05));
    }
    L.beam(F.p(2.8, 0.13, 20), F.p(3.25, 0.13, 20.3), 0.04);
    L.beam(F.p(2.8, 0.13, 20), F.p(2.65, 0.13, 20.78), 0.03);
  }
  // round belvedere: arched openings between columns
  const O = (r) => L.ring(u, v, r, 8, 0.3927),
    R = O(2.05);
  L.mat('stone', WHITE, o);
  L.cyl(u, v, 2.6, 21.8, 22.4, 24);
  for (let i = 0; i < 8; i++) {
    const F = frame(R[i], R[(i + 1) % 8]),
      t = 0.3927 + (i * Math.PI) / 4;
    L.mat('stone', WHITE, o);
    const h = L.opening(F.l / 2, 0.86, 22.7, 26, 'round', 8);
    L.slab(F.a, F.b, 0.25, [[0, 22.4], [F.l, 22.4], [F.l, 26.9], [0, 26.9]], [h], { back: false });
    pane(L, F, -0.18, h, LIT[2]);
    L.mat('stone', WHITE, o);
    L.column(u + Math.cos(t) * 2.3, v + Math.sin(t) * 2.3, 0.17, 22.4, 26.8, 6);
  }
  L.lathe(u, v, [[26.8, 2.5], [27.1, 2.55], [27.4, 2.85], [27.65, 2.85], [27.7, 2.3], [28.3, 2.3], [28.35, 2.2]], 24);
  L.mat('metal', VERDE, { flood: 0.35 });
  L.dome(u, v, 2.25, 28.3, 2.5, 24, 7);
  for (let i = 0; i < 8; i++) {
    const g = (k) => [u + Math.cos(0.3927 + i * 0.7854) * 2.28 * Math.cos(k), v + Math.sin(0.3927 + i * 0.7854) * 2.28 * Math.cos(k), 28.3 + 2.53 * Math.sin(k)];
    for (let k = 0; k < 4; k++) L.beam(g(k * 0.35), g((k + 1) * 0.35), 0.05);
  }
  L.mat('stone', WHITE, o);
  L.lathe(u, v, [[30.6, 0.75], [30.9, 0.8], [31, 0.5], [32, 0.42], [32.15, 0.62], [32.35, 0.62], [32.36, 0]], 12);
  justice(L, u, v, 32.3);
}
// Justice: robed, scales held out in one hand and a sword in the other
function justice(L, u, v, y) {
  const o = { flood: 0.5 };
  L.mat('stone', [236, 232, 220], o);
  L.lathe(u, v, [[y, 0.52], [y + 0.5, 0.44], [y + 1.3, 0.36], [y + 1.75, 0.28], [y + 2.2, 0.36], [y + 2.6, 0.36], [y + 2.78, 0.14], [y + 2.9, 0.13]], 10);
  L.ball(u, v, y + 3.08, 0.22, 8);
  L.lathe(u, v, [[y + 3.14, 0.24], [y + 3.24, 0.24], [y + 3.36, 0]], 8);
  for (let k = 0; k < 7; k++) {
    const t = k * 0.9;
    L.rod([u + Math.cos(t) * 0.5, v + Math.sin(t) * 0.5, y], [u + Math.cos(t) * 0.3, v + Math.sin(t) * 0.3, y + 1.7], 0.05, 4);
  }
  L.rod([u - 0.3, v - 0.05, y + 2.55], [u - 0.85, v - 0.15, y + 2.75], 0.11, 6);
  L.rod([u - 0.85, v - 0.15, y + 2.75], [u - 1.2, v - 0.3, y + 3.15], 0.09, 6);
  L.rod([u + 0.32, v - 0.05, y + 2.5], [u + 0.62, v - 0.2, y + 1.8], 0.11, 6);
  L.rod([u + 0.62, v - 0.2, y + 1.8], [u + 0.6, v - 0.55, y + 1.5], 0.09, 6);
  L.mat('metal', GOLD, o);
  L.beam([u + 0.6, v - 0.55, y + 1.75], [u + 0.6, v - 0.55, y + 0.05], 0.04);
  L.beam([u + 0.42, v - 0.55, y + 1.45], [u + 0.78, v - 0.55, y + 1.45], 0.035);
  L.beam([u - 1.2, v - 0.3, y + 3.1], [u - 1.2, v - 0.3, y + 3.4], 0.03);
  L.beam([u - 1.75, v - 0.3, y + 3.3], [u - 0.65, v - 0.3, y + 3.3], 0.03);
  for (const e of [-1.75, -0.65]) {
    for (const d of [-0.14, 0.14]) L.beam([u + e, v - 0.3, y + 3.3], [u + e + d, v - 0.3, y + 2.62], 0.012);
    L.lathe(u + e, v - 0.3, [[y + 2.52, 0.05], [y + 2.62, 0.2], [y + 2.63, 0]], 8);
  }
}

// ---------- the park ----------
// cast-iron post with a four-sided gas lantern
function gasLamp(L, u, v, y, h = 3.7) {
  L.mat('metal', [34, 40, 36]);
  L.lathe(u, v, [[y, 0.24], [y + 0.2, 0.22], [y + 0.32, 0.14], [y + 0.85, 0.12], [y + 0.95, 0.075], [y + h - 0.4, 0.055], [y + h - 0.32, 0.12], [y + h, 0.06]], 7);
  L.beam([u - 0.3, v, y + h - 0.45], [u + 0.3, v, y + h - 0.45], 0.022);
  const q = [0.7854, 7.0686],
    s = { smooth: false, arc: q };
  L.lathe(u, v, [[y + h, 0.1], [y + h + 0.06, 0.2], [y + h + 0.08, 0.2]], 4, s);
  for (let k = 0; k < 4; k++) {
    const a = q[0] + (k * Math.PI) / 2;
    L.beam([u + Math.cos(a) * 0.18, v + Math.sin(a) * 0.18, y + h + 0.06], [u + Math.cos(a) * 0.3, v + Math.sin(a) * 0.3, y + h + 0.62], 0.016);
  }
  L.lathe(u, v, [[y + h + 0.6, 0.34], [y + h + 0.65, 0.34], [y + h + 0.82, 0.14], [y + h + 0.92, 0.12], [y + h + 1.08, 0]], 4, s);
  L.mat('glow', [255, 196, 112]);
  L.lathe(u, v, [[y + h + 0.1, 0.16], [y + h + 0.58, 0.27]], 4, s);
  L.light(u, v, 9, [0.85, 0.62, 0.34]);
  L.bead(u, v, y + h + 0.35);
}
// Jacob Wrey Mould's fountain of 1871, over the basin in the map
function fountain(L) {
  const water = [[-608.4, 243.8], [-608.8, 245.8], [-607.6, 247.2], [-605.4, 247.2], [-604.4, 246.2], [-602.6, 247.2], [-601.4, 245.2], [-599.8, 245.8], [-598.2, 244.8], [-597.8, 242.8], [-599.2, 241.4], [-597.8, 239.4], [-599.8, 238.2], [-599.4, 236.6], [-600.2, 235.2], [-602, 235], [-603.2, 236], [-605.6, 234.6], [-607, 236.6], [-608.2, 236.2], [-610, 237.2], [-610.4, 239], [-609.2, 240.6], [-610.4, 242.6]].map(([x, n]) => [x + 604.2, n - 241]),
    out = water.map(([x, y]) => [x * 1.09, y * 1.09]),
    lo = -0.4;
  L.mat('stone', [168, 160, 148]);
  L.loft(out, lo, out, 0.5);
  // the rim, and its inner face looking at the water
  water.forEach((a, i) => {
    const j = (i + 1) % water.length,
      b = water[j],
      c = out[j],
      d = out[i];
    L.quad([...c, 0.5], [...d, 0.5], [...a, 0.5], [...b, 0.5]);
    L.quad([...a, lo], [...b, lo], [...b, 0.5], [...a, 0.5]);
  });
  // tiers of carved granite with half-round bowls
  L.mat('stone', [186, 176, 158]);
  L.lathe(0, 0, [[-0.3, 2.5], [0.5, 2.5], [0.7, 2.7], [0.9, 2.7], [0.95, 1.6]], 8, { smooth: false });
  for (let k = 0; k < 4; k++) {
    const t = (k * Math.PI) / 2,
      x = Math.cos(t),
      y = Math.sin(t);
    L.lathe(x * 2.7, y * 2.7, [[-0.3, 0.35], [0.35, 0.3], [0.6, 0.9], [0.8, 1.1], [0.86, 1.1], [0.8, 0.95], [0.72, 0]], 14);
    // bronze candelabra with gas globes
    const u = Math.cos(t + 0.7854) * 1.9,
      v = Math.sin(t + 0.7854) * 1.9;
    L.mat('metal', [70, 78, 62]);
    L.lathe(u, v, [[0.9, 0.2], [1.1, 0.12], [2.8, 0.06], [2.9, 0.12], [3, 0.05]], 8);
    L.mat('glow', [255, 200, 120]);
    L.ball(u, v, 3.2, 0.2, 8);
    L.mat('stone', [186, 176, 158]);
  }
  L.lathe(0, 0, [[0.95, 1.05], [1.2, 0.75], [2.1, 0.55], [2.3, 0.9], [2.6, 1.7], [2.75, 1.75], [2.7, 1.5], [2.6, 0.5], [3.4, 0.32], [3.6, 0.55], [3.8, 0.9], [3.88, 0.92], [3.8, 0.7], [3.75, 0.2]], 16);
  L.mat('metal', [92, 104, 82]);
  L.lathe(0, 0, [[3.75, 0.2], [4.3, 0.13], [4.5, 0.25], [4.8, 0.1], [5.1, 0]], 10);
  // falling water and jets
  L.mat('cable', [186, 204, 212], { flood: 0.25, tint: 'cool' });
  L.lathe(0, 0, [[0.95, 1.95], [1.9, 1.88], [2.72, 1.74]], 20);
  L.lathe(0, 0, [[2.66, 1.08], [3.3, 1.02], [3.86, 0.92]], 14);
  for (let k = 0; k < 8; k++) {
    const t = 0.3927 + (k * Math.PI) / 4,
      g = (s) => [Math.cos(t) * (5.2 - s * 2.6), Math.sin(t) * (5.2 - s * 2.6), 0.1 + 4.6 * s * (1 - s) + s * 0.75];
    for (let i = 0; i < 5; i++) L.rod(g(i / 5), g((i + 1) / 5), 0.035 + i * 0.006, 3);
  }
  L.light(0, 0, 14, [0.8, 0.62, 0.38]);
}

landmark({
  name: 'Woolworth Building',
  at: [-691.4, 264.7],
  yaw: -0.5451,
  clear: [
    [[-742.1, 268.7], [-690.5, 237.1], [-666.5, 276.6], [-717.8, 308.2]],
    [[-545.6, 308.4], [-488.8, 270.4], [-469.3, 299.6], [-488.4, 316.2], [-504.5, 326.6], [-526.4, 337.6]],
  ],
  ground: 10.82,
  top: 241,
  range: 1700,
  build(L) {
    woolworth(L);
    site(L, [-507.6, 303.8], -0.5828, 13.25, cityHall);
    site(L, [-604.2, 241], 0, undefined, (L) => {
      fountain(L);
      for (let k = 0; k < 4; k++) gasLamp(L, Math.cos(0.55 + k * 1.5708) * 11.6, Math.sin(0.55 + k * 1.5708) * 11.6, L.ground(Math.cos(0.55 + k * 1.5708) * 11.6, Math.sin(0.55 + k * 1.5708) * 11.6) - 0.05);
    });
    // lamps along the walk from the fountain and round the plaza
    for (const p of [[-586.4, 249.2], [-574.2, 262.9], [-562.4, 263.6], [-550.6, 277.2], [-543.4, 289.4], [-527.6, 276.2], [-505.4, 264.6]]) site(L, p, 0, undefined, (L) => gasLamp(L, 0, 0, -0.05));
  },
  far(L) {
    const f = (P, y0, y1, o) => {
      L.facade('deco', CREAM, { flood: o.flood || 0, seed: o.seed || 118 });
      L.prism(P, y0, y1, { base: 0, top: o.top || y1 + 1, roof: [130, 126, 114] });
    };
    f(HALL, 0, 111, {});
    for (const M of [(P) => P, flip]) {
      L.mat('metal', VERDE, { flood: 0.1 });
      L.loft(inset(M(NORTH), 1.5, NW), 111, inset(M(NORTH), 4, NW), 119, { roof: 'same' });
    }
    f([[-14, -14], [14, -14], [14, 14], [-14, 14]], 0, T1 + 1.5, { seed: 77, top: 169.8 });
    f(chamfer(11.9, 2.6), T1 + 1.5, T2 + 1.2, { seed: 78, top: 193, flood: 0.2 });
    L.mat('stone', CREAM);
    // the strong piers still read from across the river
    for (const [u, v, x, y] of [[14, 0, 0, 1], [-14, 0, 0, 1], [0, 14, 1, 0], [0, -14, 1, 0]])
      for (const s of [-11.67, -4.67, 4.67, 11.67]) L.box(u + x * s, v + y * s, 1.5, 1.5, u === 14 ? 15 : 109, T1 + 3);
    for (const v of [22, -22]) for (let s = -44; s < 14; s += 9.55) L.box(s, v, 1.3, 1.3, 0, 113);
    const g = { flood: 0.34, tint: 'gold' },
      { y0, y1, h0, h1 } = CROWN;
    const spire = (u, v, r, a, b, c, fl) => {
      L.mat('stone', CREAM, { flood: fl, tint: 'gold' });
      L.lathe(u, v, [[a, r], [b, r], [b + 0.4, r * 1.2]], 6, { smooth: false });
      L.mat(fl > 0.2 ? 'metal' : 'stone', fl > 0.2 ? VERDE : CREAM, { flood: fl, tint: 'gold' });
      L.lathe(u, v, [[b + 0.4, r], [c, 0]], 6, { smooth: false });
    };
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        spire(u * 13.1, v * 13.1, 1.75, 109, 174, 183, 0.14);
        spire(u * 9.6, v * 9.6, 2.1, 184, 205.5, 216, 0.34);
      }
    L.mat('stone', CREAM, g);
    L.prism(chamfer(9.7, 3.3), T2, y0 + 0.4, { roof: 'same' });
    L.mat('metal', VERDE, { ...g, flood: 0.27 });
    L.loft(chamfer(h0, 3.1), y0 + 0.3, chamfer(h1, 0.95), y1);
    L.mat('stone', CREAM, g);
    for (let i = 0; i < 8; i++) L.beam([...chamfer(h0, 3.1)[i], y0], [...chamfer(h1, 0.95)[i], y1], 0.24);
    for (let i = 0; i < 4; i++)
      for (const [s, y, h, d] of [[-3, 201.4, 5, 9], [0, 201.4, 6.2, 9], [3, 201.4, 5, 9], [-1.8, 209.2, 3.9, 7.1], [1.8, 209.2, 3.9, 7.1], [0, 216, 3.6, 5.4]]) {
        const a = (i * Math.PI) / 2,
          c = Math.cos(a),
          z = Math.sin(a);
        L.gable(c * (d - 0.4) - z * s, z * (d - 0.4) + c * s, 1.8, 2, y + h * 0.6, y + h, a);
        L.box(c * (d - 0.4) - z * s, z * (d - 0.4) + c * s, 1.8, 2, y, y + h * 0.6, a);
      }
    L.lathe(0, 0, [[y1 - 0.4, 2.7], [y1, 3.2], [y1 + 0.7, 3.2], [y1 + 0.7, 1.9], [y1 + 6, 1.9], [y1 + 6.4, 2.3]], 8, { smooth: false });
    L.mat('metal', VERDE, g);
    L.lathe(0, 0, [[y1 + 6.4, 1.9], [y1 + 8, 1], [y1 + 14.4, 0]], 8, { smooth: false });
    site(L, [-507.6, 303.8], -0.5828, 13.25, (L) => {
      L.facade('civic', MARBLE);
      const P = [[-33.3, -16.6], [-20.9, -16.6], [-20.9, -9.6], [20.9, -9.6], [20.9, -16.6], [33.3, -16.6], [33.3, 16.6], [-33.3, 16.6]];
      L.prism(P, 0, 14.5, { base: 0, top: 15.5 });
      L.mat('stone', MARBLE, { flood: 0.2 });
      L.box(0, 3, 18.2, 24.7, 14.5, 18.6);
      L.box(0, -1, 5.8, 5.8, 18.6, 21.8);
      L.lathe(0, -1, [[21.8, 2.3], [28.3, 2.3]], 8);
      L.mat('metal', VERDE, { flood: 0.3 });
      L.dome(0, -1, 2.3, 28.3, 2.5, 8, 3);
      L.rod([0, -1, 30.8], [0, -1, 35.6], 0.4, 4, 0.2);
    });
  },
});
