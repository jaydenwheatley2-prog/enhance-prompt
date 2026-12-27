// The heart of Hudson Yards: the Vessel, 30 Hudson Yards with the Edge deck, 10 Hudson Yards and the Shed.
// Local axes follow the street grid: u runs uptown, v runs west to the river. The origin is the middle of the Vessel.
// The outlines below come from the map's footprints, turned into these axes.
landmark({
  name: 'Hudson Yards',
  at: [-182.3, 4864.4],
  yaw: 1.064,
  ground: 2.8,
  top: 387,
  look: 60,
  range: 1500,
  clear: [
    // the Vessel
    { poly: [[-190, 4857], [-174, 4857], [-174, 4872], [-190, 4872]], open: true },
    // 30 Hudson Yards, tower and base
    [[-104, 4883], [-88, 4874], [-48, 4850], [-8, 4840], [10, 4873], [4, 4884], [-28, 4902], [-80, 4926], [-100, 4896]],
    // 10 Hudson Yards
    [[-168, 4744], [-168, 4736], [-116, 4712], [-98, 4742], [-96, 4750], [-119, 4763], [-154, 4763]],
    // the Shed: whole, moving shell, and the low wing on 30th Street
    [[-226, 4788], [-216, 4788], [-216, 4797], [-226, 4797]],
    [[-207, 4790], [-198, 4790], [-198, 4798], [-207, 4798]],
    [[-262, 4786], [-255, 4786], [-255, 4793], [-262, 4793]],
  ],
  build(L) {
    plaza(L);
    vessel(L);
    thirty(L, true);
    ten(L, true);
    shed(L);
  },
  far(L) {
    thirty(L, false);
    ten(L, false);
    L.mat('cable', [192, 128, 98], { flood: 0.13 });
    L.lathe(0, 0, [0, 0.12, 0.35, 0.65, 1].map((t) => [t * 45, foot(t * 45)]), 12, { smooth: false });
    L.mat('awning', [240, 244, 248], { flood: 0.2, tint: 'cool' });
    const a = L.rect(-71.5, -8.6, 44.2, 47.8);
    L.prism(a, 0, 27, { roof: false }).loft(a, 27, L.rect(-71.5, -8.6, 32, 36), 37, { roof: 'same' });
    L.facade('glass', [92, 100, 106]).prism(L.rect(-72, 32.7, 41, 34.6), 0, 31);
  },
});

// ---------- small vector helpers. Points are [u, v, y] ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mean3 = (p) => [0, 1, 2].map((i) => p.reduce((s, q) => s + q[i], 0) / p.length);
// four corners in order; faces the side that `out` points to
function skin(L, a, b, c, d, out) {
  dot(cross(sub(c, a), sub(d, b)), out) < 0 ? L.quad(d, c, b, a) : L.quad(a, b, c, d);
}
function skin3(L, a, b, c, out) {
  dot(cross(sub(b, a), sub(c, a)), out) < 0 ? L.tri(c, b, a) : L.tri(a, b, c);
}
// one vertex with its own normal
function vert(L, p, n, u) {
  const w = L.p(p),
    m = L.p(n);
  return L.B.v(w[0], w[1], w[2], u, m[0], m[1], m[2]);
}
// a flat convex panel of any shape whose window grid stays upright and level
function pane(L, pts, n) {
  const t = Math.hypot(n[0], n[1]) > 0.05 ? unit([-n[1], n[0], 0]) : [1, 0, 0],
    us = pts.map((p) => dot(p, t)),
    lo = Math.min(...us),
    B = L.B;
  B.len = Math.max(...us) - lo;
  B.grow(pts.length, pts.length * 3);
  const s = B.nv;
  pts.forEach((p, i) => vert(L, p, n, us[i] - lo));
  for (let i = 1; i + 1 < pts.length; i++) B.tri(s, s + i, s + i + 1);
}

// ---------- faceted towers: a solid cut out of space by planes ----------
// a plane through three points, facing away from `core`
function plane(a, b, c, core) {
  let n = unit(cross(sub(b, a), sub(c, a)));
  if (dot(n, sub(core, a)) > 0) n = n.map((x) => -x);
  return { n, d: dot(n, a) };
}
function clip(poly, { n, d }, off = 0) {
  const o = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      x = dot(n, a) - d - off,
      y = dot(n, b) - d - off;
    if (x <= 0) o.push(a);
    if (x < 0 !== y < 0 && Math.abs(x - y) > 1e-9) o.push(mix(a, b, x / (x - y)));
  }
  return o.filter((p, i) => Math.hypot(...sub(p, o[(i + 1) % o.length])) > 0.02);
}
// the polygon each plane shows once all the others have cut it
function facets(planes) {
  return planes.map((q) => {
    const s = unit(Math.abs(q.n[2]) > 0.9 ? cross(q.n, [1, 0, 0]) : cross([0, 0, 1], q.n)),
      t = cross(q.n, s),
      c = q.n.map((x) => x * q.d);
    let p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => c.map((x, k) => x + (s[k] * i + t[k] * j) * 900));
    for (const r of planes) if (r !== q) p = p.length > 2 ? clip(p, r) : [];
    return p;
  });
}
// level cut through the solid, for floors and bands
function slice(planes, y, off = 0) {
  let p = [[-900, -900, y], [900, -900, y], [900, 900, y], [-900, 900, y]];
  for (const q of planes) if (Math.abs(q.n[2]) < 0.99) p = clip(p, q, off);
  return p.map((a) => [a[0], a[1]]);
}
const FLOOR = { n: [0, 0, -1], d: 1.5 }; // the foot goes a little below the ground floor
function tower(L, planes, crown, look, near) {
  const F = facets(planes);
  L.facade('glass', look.glass, { seed: look.seed });
  L.B.base = 0;
  L.B.top = 400;
  F.forEach((p, i) => p.length > 2 && planes[i] !== FLOOR && planes[i] !== crown && pane(L, p, planes[i].n));
  const top = F[planes.indexOf(crown)];
  L.mat('metal', look.roof);
  pane(L, top, crown.n);
  if (!near) return top;
  // bright mullions along every fold of the glass
  const seen = new Set(),
    key = (p) => p.map((x) => Math.round(x * 5)).join();
  L.mat('metal', look.trim);
  F.forEach((p, i) => {
    if (planes[i] === FLOOR) return;
    p.forEach((a, j) => {
      const b = p[(j + 1) % p.length],
        k = [key(a), key(b)].sort().join('|');
      if (seen.has(k) || Math.max(a[2], b[2]) < 0) return;
      seen.add(k);
      L.beam(a, b, planes[i] === crown || Math.abs(a[2] - b[2]) < 1 ? 0.4 : 0.22);
    });
  });
  return top;
}
// louvred plant floors: a dark band wrapped round the glass
function band(L, planes, y0, y1, rgb) {
  const a = slice(planes, y0, 0.12),
    b = slice(planes, y1, 0.12);
  if (a.length !== b.length) return;
  L.facade('metal', rgb);
  L.loft(a, y0, b, y1, { base: y0, top: y1 });
}
// ribs and a line of light on a sloping crown
function crownLines(L, top, n, rows, rgb) {
  const lo = Math.min(...top.map((p) => p[2])),
    hi = Math.max(...top.map((p) => p[2])),
    lift = (p, h) => p.map((x, i) => x + n[i] * h);
  L.mat('metal', [150, 158, 164]);
  for (let k = 1; k < rows; k++) {
    const y = lo + ((hi - lo) * k) / rows,
      hit = [];
    top.forEach((a, i) => {
      const b = top[(i + 1) % top.length];
      if (a[2] < y !== b[2] < y) hit.push(mix(a, b, (y - a[2]) / (b[2] - a[2])));
    });
    if (hit.length === 2) L.beam(lift(hit[0], 0.25), lift(hit[1], 0.25), 0.22);
  }
  L.mat('glow', rgb);
  top.forEach((a, i) => L.beam(lift(a, 0.55), lift(top[(i + 1) % top.length], 0.55), 0.14));
}

// ---------- 30 Hudson Yards: north and west faces upright, south and east faces leaning in; the crown falls towards the city ----------
function thirty(L, near) {
  const H = 335,
    C = [88, -80, 100],
    look = { glass: [150, 170, 186], roof: [118, 130, 140], trim: [186, 196, 204], seed: 61 },
    // the crown: 387 m at the north-west corner, falling south and east
    crown = plane([105.4, -52.6, 387], [64.6, -52.6, 353], [105.4, -100, 372], C),
    P = [
      FLOOR,
      plane([49.2, -58.3, 0], [49.2, -125.7, 0], [64.6, -88, H], C), // south
      plane([49.2, -125.7, 0], [64.6, -86, H], [74, -100, H], C), // south-east fold
      plane([49.2, -125.7, 0], [105.4, -125.7, 0], [105.4, -100, H], C), // east
      plane([105.4, -125.7, 0], [105.4, -52.6, 0], [105.4, -80, H], C), // north
      plane([62, -52.6, 0], [105.4, -52.6, 0], [105.4, -52.6, H], C), // west
      plane([62, -52.6, 0], [49.2, -58.3, 0], [64.6, -52.6, H], C), // south-west fold
      crown,
    ],
    top = tower(L, P, crown, look, near),
    // the wide lower floors on 10th Avenue
    c2 = [78, -140, 60],
    roof = plane([49.3, -120, 134], [105.6, -120, 140], [49.3, -160, 128], c2),
    Q = [
      FLOOR,
      plane([49.35, -100, 0], [49.35, -160, 0], [50.6, -130, 130], c2),
      plane([49, -163.5, 0], [105, -163.5, 0], [80, -159, 130], c2),
      plane([90.5, -163.5, 0], [105.6, -149, 0], [105.6, -146, 130], c2),
      plane([105.55, -100, 0], [105.55, -160, 0], [105.55, -130, 130], c2),
      { n: [0, 1, 0], d: -110 },
      roof,
    ];
  tower(L, Q, roof, { ...look, seed: 88 }, near);
  if (near) {
    band(L, P, 140, 146, [140, 150, 158]);
    band(L, P, 312, 318, [140, 150, 158]);
    crownLines(L, top, crown.n, 9, [112, 124, 146]);
    // entrance canopy on 10th Avenue
    L.mat('metal', [196, 200, 204]).prism([[88, -163], [104, -148], [109, -153], [109, -164], [98, -169]], 9.4, 10.2, { bottom: true });
    L.mat('glow', [120, 100, 72]).box(97, -161, 9, 0.4, 9.25, 9.38, -0.75, true);
  }
  edge(L, near);
}

// ---------- Edge: a triangle of deck 335 m up. Its long side looks south-west over the Shops, its point hangs out over the corner ----------
function edge(L, near) {
  const y = 335,
    A = [58.6, -61.6],
    T = [58.6, -118.3],
    B = [91, -99],
    lo = y - 1.5,
    ka = [66.5, -64, y - 5],
    kt = [70, -91, y - 10],
    kb = [84, -96, y - 6];
  L.mat('steel', [196, 202, 208]);
  L.flat([A, T, B, [72, -90], [66, -62]], y, 'same');
  for (const [p, q] of [[A, T], [T, B]]) L.quad([...p, lo], [...q, lo], [...q, y + 0.15], [...p, y + 0.15]);
  L.quad([66, -61.6, lo], [...A, lo], [...A, y], [66, -61.6, y]);
  // underside: folded triangular steel plates
  const net = (p, q, r, s, m) => {
    // p-q is the outer edge, s-r the line where it meets the tower
    for (let i = 0; i < m; i++) {
      const at = (e, f) => mix(mix(p, q, e), mix(s, r, e), f),
        a = at(i / m, 0),
        b = at((i + 1) / m, 0),
        c = at((i + 0.5) / m, 0.5),
        d = at(i / m, 1),
        e = at((i + 1) / m, 1);
      c[2] -= near ? 0.7 : 0;
      for (const [x, z] of [[a, b], [b, e], [e, d], [d, a]]) skin3(L, x, z, c, [0, 0, -1]);
    }
  };
  net([...A, lo], [...T, lo], kt, ka, near ? 6 : 1);
  net([...T, lo], [...B, lo], kb, kt, near ? 4 : 1);
  skin3(L, [66, -61.6, lo], [...A, lo], ka, [0, 1, 0]);
  if (!near) return;
  // leaning glass panels with open joints, and the raised steps at the west end
  for (const [p, q, n] of [[A, T, [-1, 0]], [T, B, [0.51, -0.86]]]) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      m = Math.round(l / 1.45),
      at = (i, h) => [p[0] + ((q[0] - p[0]) * i) / m + n[0] * h * 0.12, p[1] + ((q[1] - p[1]) * i) / m + n[1] * h * 0.12, y + h];
    L.mat('metal', [176, 200, 210]);
    for (let i = 0; i <= m; i++) L.beam(at(i, 0.1), at(i, 2.7), 0.035);
    L.beam(at(0, 2.7), at(m, 2.7), 0.05);
    L.mat('bars', [170, 196, 206]);
    L.B.base = y + 0.1;
    L.B.top = y + 1.1;
    L.quad(at(0, 0.1), at(m, 0.1), at(m, 1.1), at(0, 1.1));
    L.mat('glow', [150, 160, 176]);
    L.beam([...at(0, -0.1).slice(0, 2), y - 0.35], [...at(m, -0.1).slice(0, 2), y - 0.35], 0.1);
  }
  L.mat('concrete', [150, 152, 152]);
  for (let i = 0; i < 7; i++) L.box(60.6 + i * 0.35 + 1.4, -66, 4.2 - i * 0.7 + 0.1, 7, y + i * 0.45, y + i * 0.45 + 0.45);
  L.mat('steel', [40, 52, 60]);
  L.flat([[60, -101], [60, -107], [64, -104]], y + 0.04, 'same'); // the glass floor
}

// ---------- 10 Hudson Yards: the crown slopes the other way, highest at the south-east and falling to the river ----------
function ten(L, near) {
  const look = { glass: [142, 164, 180], roof: [112, 124, 134], trim: [182, 192, 200], seed: 143 },
    C = [-88, -122, 100],
    crown = plane([-109.8, -147.2, 268], [-69, -147.2, 238], [-109.8, -106, 250], C),
    P = [
      FLOOR,
      plane([-109.8, -90, 0], [-109.8, -140, 0], [-109.8, -110, 268], C), // south
      plane([-91.4, -147.2, 0], [-109.8, -128.7, 0], [-109.8, -145, 205], C), // undercut corner over 30th Street
      plane([-90, -147.2, 0], [-56, -147.2, 0], [-70, -147.2, 260], C), // east
      plane([-56, -100, 0], [-56, -147, 0], [-68.8, -120, 250], C), // north
      plane([-60, -90, 0], [-109, -90, 0], [-90, -106, 250], C), // west
      plane([-56, -147.2, 70], [-56, -141, 0], [-68.8, -128, 250], C), // north-east fold
      crown,
    ],
    top = tower(L, P, crown, look, near),
    c2 = [-80, -84, 60],
    wingRoof = plane([-56, -100, 168], [-103, -100, 162], [-56, -68, 152], c2),
    wing = [
      FLOOR,
      plane([-103.2, -80, 0], [-103.2, -100, 0], [-103.2, -90, 100], c2),
      plane([-55.8, -80, 0], [-55.8, -100, 0], [-57.5, -90, 150], c2),
      plane([-60, -67.5, 0], [-100, -67.5, 0], [-80, -72, 150], c2),
      { n: [0, -1, 0], d: 112 },
      wingRoof,
    ],
    c3 = [-95, -78, 40],
    lowRoof = plane([-110, -90, 108], [-82, -90, 106], [-90, -60, 99], c3),
    low = [
      FLOOR,
      plane([-109.85, -80, 0], [-109.85, -100, 0], [-109.85, -90, 90], c3),
      plane([-109.7, -71.8, 0], [-82.5, -58.3, 0], [-95, -67, 100], c3),
      plane([-82.3, -60, 0], [-82.3, -90, 0], [-82.3, -70, 90], c3),
      { n: [0, -1, 0], d: 98 },
      lowRoof,
    ];
  tower(L, wing, wingRoof, { ...look, seed: 27 }, near);
  tower(L, low, lowRoof, { ...look, seed: 190 }, near);
  if (!near) return;
  band(L, P, 170, 175, [140, 150, 158]);
  crownLines(L, top, crown.n, 8, [112, 124, 146]);
}

// ---------- the Vessel ----------
// Thirteen rows of six landings. From each landing one flight climbs clockwise in the outer lane and one the other way in the
// inner lane, so every opening is a honeycomb cell: 154 flights in all, with a gap at the foot to walk in through.
const ROWS = 13,
  RISE = 3.46,
  LANE = 1.05,
  HALF = 0.97;
const foot = (y) => 7.5 + 15.5 * Math.pow(Math.max(0, y) / 45, 0.72); // outside radius at height y
function vessel(L) {
  const COPPER = [196, 130, 100],
    DARK = [58, 54, 54],
    RAIL = [150, 156, 160];
  const node = (k, i) => {
    const g = -Math.PI / 2 + ((i + (k % 2) / 2) * Math.PI) / 3,
      r = foot(k * RISE) - 2.15,
      n = [Math.cos(g), Math.sin(g)],
      hl = Math.max(0.45, Math.min(3, (r * 0.5236 - 5) / 2)),
      y = k * RISE;
    // a = along the ring, b = outwards, h = up
    return { g, n, hl, y, at: (a, b, h = 0) => [n[0] * (r + b) - n[1] * a, n[1] * (r + b) + n[0] * a, y + h] };
  };
  let flights = 0;
  for (let k = 0; k <= ROWS; k++)
    for (let i = 0; i < 6; i++) {
      const N = node(k, i);
      if (k) landing(L, N, COPPER, DARK, RAIL);
      if (k === ROWS || (!k && !i)) continue;
      for (const s of [1, -1]) {
        flight(L, N, node(k + 1, k % 2 ? i + (s > 0 ? 1 : 0) : i + (s > 0 ? 0 : -1)), s, COPPER, DARK, RAIL);
        flights++;
      }
    }
  // round base
  L.mat('stone', [120, 116, 112]).cyl(0, 0, 7.9, -1.2, 0.02, 36);
  L.mat('cable', COPPER, { flood: 0.13 }).lathe(0, 0, [[-1, 8.05], [0.12, 8.05], [0.12, 7.75], [0, 7.75]], 36);
  L.light(0, 0, 17, [1, 0.62, 0.36]);
}
function landing(L, N, copper, dark, rail) {
  const w = 2.1,
    q = N.hl,
    P = [[-q, -w], [0, -w - 0.5], [q, -w], [q, w], [0, w + 0.7], [-q, w]],
    at = (p, h) => N.at(p[0], p[1], h),
    up = [0, 0, 1],
    keel = N.at(0, 0.1, -1.5);
  L.mat('concrete', dark);
  L.flat(P.map((p) => at(p, 0).slice(0, 2)), N.y, 'same');
  const lit = (f) => L.mat('cable', copper, { flood: f });
  P.forEach((p, i) => {
    const r = P[(i + 1) % 6],
      o = sub(at([(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], 0), at([0, 0], 0));
    lit(0.07);
    skin(L, at(p, -0.75), at(r, -0.75), at(r, 0.14), at(p, 0.14), o);
    lit(0.2);
    skin3(L, at(p, -0.75), at(r, -0.75), keel, [0, 0, -1]);
  });
  for (const e of [[0, 1], [1, 2], [3, 4], [4, 5]]) {
    const [a, b] = e.map((i) => P[i]);
    L.mat('bars', rail);
    L.B.base = Math.round((N.y + 0.1) * 10) / 10;
    L.B.top = L.B.base + 1;
    L.quad(at(a, 0.08), at(b, 0.08), at(b, 1.08), at(a, 1.08));
    L.quad(at(b, 0.08), at(a, 0.08), at(a, 1.08), at(b, 1.08));
    L.mat('metal', rail).beam(at(a, 1.12), at(b, 1.12), 0.045);
  }
}
function flight(L, A, B, s, copper, dark, rail) {
  const STEPS = 16,
    a = (o, h) => A.at(s * A.hl, s * LANE + o, h),
    b = (o, h) => B.at(-s * B.hl, s * LANE + o, h),
    at = (f, o, h) => mix(a(o, h), b(o, h), f),
    back = sub(a(0, 0), b(0, 0)),
    rise = B.y - A.y;
  back[2] = 0;
  L.mat('concrete', dark);
  for (let j = 0; j < STEPS; j++) {
    const f = j / STEPS,
      g = (j + 1) / STEPS,
      h = rise / STEPS,
      p = at(f, -HALF, 0),
      q = at(f, HALF, 0);
    skin(L, p, q, [q[0], q[1], q[2] + h], [p[0], p[1], p[2] + h], back);
    skin(L, at(f, -HALF, h), at(f, HALF, h), [...at(g, HALF, 0).slice(0, 2), q[2] + h], [...at(g, -HALF, 0).slice(0, 2), p[2] + h], [0, 0, 1]);
  }
  for (const o of [-1, 1]) {
    const out = [A.n[0] * o, A.n[1] * o, 0];
    L.mat('cable', copper, { flood: 0.07 });
    skin(L, at(0, o * HALF, -0.68), at(1, o * HALF, -0.68), at(1, o * HALF, 0.34), at(0, o * HALF, 0.34), out);
    L.mat('cable', copper, { flood: 0.2 });
    skin(L, at(0, o * HALF, -0.68), at(1, o * HALF, -0.68), at(1, 0, -1.15), at(0, 0, -1.15), [0, 0, -1]);
  }
  L.mat('metal', rail);
  for (const o of [-1, 1]) {
    L.beam(at(0, o * HALF, 1.18), at(1, o * HALF, 1.18), 0.045);
    for (let i = 1; i < 7; i++) {
      const p = at(i / 7, o * HALF, 0.34),
        q = at(i / 7 + 0.012, o * HALF, 0.34);
      L.quad(p, q, [q[0], q[1], q[2] + 0.84], [p[0], p[1], p[2] + 0.84]);
      L.quad(q, p, [p[0], p[1], p[2] + 0.84], [q[0], q[1], q[2] + 0.84]);
    }
  }
}

// ---------- paving that swirls out from the Vessel, and planted beds ----------
function plaza(L) {
  const S = 60,
    R = [8, 11, 15, 20, 26, 33],
    at = (r, i) => {
      const g = (i / S) * 6.28319 + (r - 8) * 0.022,
        u = Math.cos(g) * r,
        v = Math.sin(g) * r;
      return [u, v, L.ground(u, v) + 0.08];
    };
  for (let i = 0; i < S; i++) {
    L.mat('concrete', i % 4 < 2 ? [126, 124, 120] : i % 4 === 2 ? [92, 92, 92] : [108, 106, 103]);
    for (let k = 0; k + 1 < R.length; k++) skin(L, at(R[k], i), at(R[k + 1], i), at(R[k + 1], i + 1), at(R[k], i + 1), [0, 0, 1]);
  }
  let h = 5;
  const rr = () => (h = (h * 16807) % 2147483647) / 2147483647;
  // [from, to] headings of each bed; open to the Shops, the Shed and the subway
  for (const [a, b] of [[0.35, 1.0], [1.25, 1.95], [2.2, 2.85], [3.35, 3.95], [5.15, 5.8]]) {
    const n = 8,
      ring = [],
      gy = L.ground(Math.cos((a + b) / 2) * 29.5, Math.sin((a + b) / 2) * 29.5);
    for (let i = 0; i <= n; i++) ring.push([Math.cos(a + ((b - a) * i) / n) * 32, Math.sin(a + ((b - a) * i) / n) * 32]);
    for (let i = n; i >= 0; i--) ring.push([Math.cos(a + ((b - a) * i) / n) * 27.4, Math.sin(a + ((b - a) * i) / n) * 27.4]);
    L.mat('stone', [146, 142, 134]).prism(ring, gy - 1, gy + 0.55, { roof: 'same' });
    const c = [Math.cos((a + b) / 2) * 29.7, Math.sin((a + b) / 2) * 29.7];
    L.mat('awning', [58, 74, 40]).prism(ring.map((p) => [c[0] + (p[0] - c[0]) * 0.93, c[1] + (p[1] - c[1]) * 0.93]), gy + 0.5, gy + 0.75, { roof: 'same' });
    for (let i = 0; i < 16; i++) {
      const g = a + 0.05 + (b - a - 0.1) * ((i + 0.5) / 16),
        r = 28.4 + rr() * 2.6,
        z = 0.5 + rr() * 0.6;
      L.mat('awning', [[64, 92, 44], [84, 108, 52], [98, 92, 58], [112, 84, 110]][(rr() * 4) | 0]);
      L.dome(Math.cos(g) * r, Math.sin(g) * r, z, gy + 0.6, z * (0.8 + rr() * 0.7), 7, 3);
    }
  }
}

// ---------- the Shed ----------
// a cushion of clear film blown up between the steel: the edge sits on `n`, the middle bulges out
function puff(L, pts, n, bulge) {
  const c = mean3(pts),
    edge = [];
  pts.forEach((p, i) => {
    edge.push(p, mix(p, pts[(i + 1) % pts.length], 0.5));
  });
  const m = edge.length,
    B = L.B,
    lift = (p, h) => p.map((x, i) => x + n[i] * h),
    ringAt = (t, h, k) =>
      edge.map((p) => {
        const d = unit(sub(p, c));
        return vert(L, lift(mix(p, c, t), h), unit(n.map((x, i) => x + d[i] * k)), 0);
      });
  B.len = 1;
  B.grow(m * 2 + 1, m * 9);
  const a = ringAt(0.03, 0, 1.15),
    b = ringAt(0.36, bulge * 0.78, 0.5),
    mid = vert(L, lift(c, bulge), n, 0);
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m;
    B.tri(a[i], a[j], b[j]);
    B.tri(a[i], b[j], b[i]);
    B.tri(b[i], b[j], mid);
  }
}
function shed(L) {
  const U0 = -93.6,
    U1 = -49.4,
    V0 = -32.4,
    V1 = 15.3,
    Y = [0, 9, 18, 27, 37],
    IN = 6.2,
    N = 4,
    FILM = [250, 252, 254],
    STEEL = [182, 188, 194],
    bars = [];
  // the wall seen from outside runs left to right from a to b; the top row leans in to the roof
  const side = (a, b, n) => {
    const d = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])],
      at = (lv, s) => {
        const p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
        if (lv < 4) return [...p, Y[lv]];
        const k = IN * (1 - 2 * s);
        return [p[0] + d[0] * k - n[0] * IN, p[1] + d[1] * k - n[1] * IN, Y[4]];
      },
      nw = [n[0], n[1], 0],
      ns = unit([n[0] * (Y[4] - Y[3]), n[1] * (Y[4] - Y[3]), IN]),
      cell = (pts, m, h) => {
        L.mat('awning', FILM, { flood: h > 1 ? 0.2 : 0.13, tint: 'cool' });
        puff(L, pts, m, h);
        puff(L, pts.slice().reverse(), m.map((x) => -x), h * 0.4);
      },
      j = (i) => (i + 0.5) / N,
      g = (i) => i / N;
    for (let i = 0; i < N; i++) {
      cell([at(1, g(i)), at(1, g(i + 1)), at(2, j(i))], nw, 0.7);
      cell([at(3, g(i)), at(2, j(i)), at(3, g(i + 1))], nw, 0.7);
      cell([at(3, g(i)), at(3, g(i + 1)), at(4, j(i))], ns, 0.8);
      if (i) {
        cell([at(1, g(i)), at(2, j(i)), at(3, g(i)), at(2, j(i - 1))], nw, 1.1);
        cell([at(4, j(i)), at(4, j(i - 1)), at(3, g(i))], ns, 0.8);
      }
      bars.push([at(0, j(i)), at(1, g(i)), 0.42], [at(0, j(i)), at(1, g(i + 1)), 0.42], [at(1, g(i)), at(1, g(i + 1)), 0.4]);
      for (const e of [0, 1]) bars.push([at(1, g(i + e)), at(2, j(i)), 0.3], [at(3, g(i + e)), at(2, j(i)), 0.3], [at(3, g(i + e)), at(4, j(i)), 0.3]);
      bars.push([at(3, g(i)), at(3, g(i + 1)), 0.3], [at(4, i ? j(i - 1) : 0), at(4, j(i)), 0.34]);
    }
    cell([at(1, 0), at(2, j(0)), at(3, 0)], nw, 0.5);
    cell([at(1, 1), at(3, 1), at(2, j(N - 1))], nw, 0.5);
    cell([at(4, j(0)), at(4, 0), at(3, 0)], ns, 0.6);
    cell([at(4, 1), at(4, j(N - 1)), at(3, 1)], ns, 0.6);
    bars.push([at(4, j(N - 1)), at(4, 1), 0.34], [at(1, 0), at(3, 0), 0.36], [at(3, 0), at(4, 0), 0.34], [at(0, 0), at(1, 0), 0.36]);
    // the big glass doors behind the legs, lit from the hall inside
    L.facade('glass', [168, 178, 184], { seed: 33 });
    const o = (p) => [p[0] - n[0] * 0.7, p[1] - n[1] * 0.7];
    L.B.base = 0;
    L.B.top = 9;
    L.quad([...o(a), -1.5], [...o(b), -1.5], [...o(b), 9], [...o(a), 9]);
  };
  side([U0, V0], [U1, V0], [0, -1]); // east, to the plaza
  side([U1, V0], [U1, V1], [1, 0]); // north
  side([U0, V1], [U0, V0], [-1, 0]); // south, 30th Street
  L.mat('steel', STEEL);
  for (const [a, b, r] of bars) L.beam(a, b, r);
  // roof with its ribs, and the back wall above the fixed building
  const rf = [[U0 + IN, V0 + IN], [U1 - IN, V0 + IN], [U1 - IN, V1], [U0 + IN, V1]];
  L.mat('concrete', [186, 190, 192]).flat(rf, Y[4] - 0.1, 'same');
  L.mat('steel', STEEL);
  for (let i = 1; i < 6; i++) L.beam([U0 + IN, V0 + IN + i * 7, Y[4]], [U1 - IN, V0 + IN + i * 7, Y[4]], 0.3);
  L.mat('awning', [225, 229, 232], { flood: 0.13, tint: 'cool' });
  L.slab([U1, V1], [U0, V1], 0.4, [[0, 9], [44.2, 9], [44.2, 27], [44.2 - IN, 37], [IN, 37], [0, 27]]);
  // wheels 1.8 m across on rails beside the hall
  for (const u of [U0, U1]) {
    L.mat('steel', [96, 100, 104]).beam([u, V0 - 1, L.ground(u, V0) + 0.05], [u, 50, L.ground(u, 50) + 0.05], 0.12);
    for (let i = 0; i < N; i++) {
      const v = V0 + ((i + 0.5) / N) * (V1 - V0),
        y = Math.max(0, L.ground(u, v)) + 1;
      L.mat('metal', [70, 74, 80]).rod([u - 0.35, v, y], [u + 0.35, v, y], 0.92, 14);
      for (const e of [-0.36, 0.36]) L.slab(e < 0 ? [u + e, v + 0.92] : [u + e, v - 0.92], e < 0 ? [u + e, v - 0.92] : [u + e, v + 0.92], 0, L.ring(0.92, y, 0.92, 14), [], { back: false });
      L.mat('steel', STEEL).box(u, v, 1.1, 1.7, y + 0.7, y + 1.7);
    }
  }
  // the fixed building the shell rolls back over, and its low wing on 30th Street
  const base = L.rect(-71.9, 32.8, 41.6, 34.2);
  L.facade('glass', [92, 100, 106], { seed: 19, shop: true }).foot(base).prism(base, 0, 31, { roof: [128, 130, 132] });
  L.mat('metal', [108, 114, 120]);
  for (const y of [4.4, 13.2, 22, 30.8]) L.prism(L.rect(-71.9, 32.8, 42.2, 34.3), y - 0.35, y + 0.35, { roof: 'same', bottom: true });
  for (let i = 0; i < 6; i++) for (const u of [-93, -50.8]) L.beam([u, 17 + i * 6.4, 0], [u, 17 + i * 6.4, 31], 0.3);
  L.mat('concrete', [138, 140, 140]).box(-72, 34, 20, 14, 31, 34);
  const low = [[-94, 50.3], [-111, 50.3], [-111, 10.7], [-94, 10.7]];
  L.facade('modern', [120, 124, 126], { shop: true }).foot(low).prism(low, 0, 5.5, { roof: [120, 124, 118] });
  L.light(-71, -40, 22, [0.75, 0.85, 1]).light(-42, -8, 18, [0.75, 0.85, 1]);
}
