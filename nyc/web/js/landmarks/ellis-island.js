// Ellis Island main building (Boring & Tilton, 1900), its canopy, ferry slip and the Wall of Honor.
// u runs south-east along the building, v north-east. The front faces the slip, at -v. The sea is at y = -3.5.
const BRICK = [158, 80, 62],
  LIME = [204, 194, 172],
  TILE = [146, 86, 66],
  COPPER = [104, 152, 134],
  SEA = -3.5;
const HALL = [118, 92, 56], // panes of the great hall, always lit after dark
  LIT = [92, 68, 38],
  DIM = [24, 29, 33];
landmark({
  name: 'Ellis Island Main Building',
  at: [-3337.7, -1205.4],
  yaw: -0.778,
  clear: [
    [[-3336.2, -1177.6], [-3365.2, -1149], [-3400.2, -1184.6], [-3370.8, -1212.8], [-3366.6, -1208.6], [-3339.8, -1234.6], [-3344.8, -1239.8], [-3316, -1267.6], [-3281, -1231.8], [-3309.8, -1203.8], [-3298.2, -1192], [-3325, -1166]],
  ],
  ground: 3.5,
  top: 43,
  look: 15,
  build(L) {
    for (const s of [-1, 1]) wing(L, s);
    hall(L);
    tickets(L);
    for (const u of [-1, 1]) for (const v of [-1, 1]) tower(L, u * 22.6, v === -1 ? -25.2 : 17, v, u);
    forecourt(L);
    canopy(L);
    slip(L);
    ferry(L, 17, -83.6);
    honor(L);
    grounds(L);
  },
  far(L) {
    const f = { flood: 0.25 };
    L.facade('civic', BRICK, f);
    for (const s of [-1, 1]) L.prism(wingPlan(s), -1.5, 15.6);
    L.mat('brick', BRICK, f);
    L.box(0, -4, 37, 37, 0, 17.4);
    L.box(0, -4, 52, 34, 14, 19);
    L.box(0, 25.6, 37, 22.6, -1, 7.8);
    L.mat('stone', LIME, f);
    for (const s of [-1, 1]) L.prism(grow(wingPlan(s), 0.3), 14, 14.9, { roof: false });
    L.box(0, -4, 54, 38.6, 17.4, 19.4);
    hallRoof(L);
    for (const v of [-22.5, 14.5])
      for (const c of [-12.2, 0, 12.2]) {
        L.mat('stone', LIME, f);
        const a = [v < 0 ? -18.4 : 18.4, v],
          b = [-a[0], v];
        L.slab(a, b, 0, L.opening(18.4 + c, 11.8, v < 0 ? 0 : 8, 16.8, 'round', 8), [], { back: false });
        L.mat('glow', HALL);
        const k = v < 0 ? -0.1 : 0.1;
        L.slab([a[0], v + k], [b[0], v + k], 0, L.opening(18.4 + c, 9.4, v < 0 ? 5.8 : 8.6, 15.7, 'round', 8), [], { back: false });
      }
    for (const u of [-22.6, 22.6])
      for (const v of [-25.2, 17]) {
        L.mat('brick', BRICK, f);
        L.box(u, v, 8.4, 8.4, -1, 28.4);
        L.mat('stone', LIME, f);
        L.box(u, v, 9.4, 9.4, 21.6, 22.6);
        L.box(u, v, 8.8, 8.8, 28.4, 29.6);
        L.mat('copper', COPPER);
        L.lathe(u, v, DOME.filter((_, i) => i % 2 === 0 || i > 8), 8);
      }
    L.mat('metal', [150, 166, 168]);
    L.quad([-5, -64, 0.6], [3, -64, 0.6], [3, -32, 4.4], [-5, -32, 4.4]);
  },
});
// bulbous copper dome, lantern and spire on each tower
const DOME = [[29.6, 3.25], [30.5, 3.3], [30.9, 3.12], [31.7, 3.6], [32.6, 3.66], [33.6, 3.3], [34.5, 2.6], [35.3, 1.75], [36, 1.15], [36.2, 0.95], [37.7, 0.95], [37.9, 1.25], [38.5, 1], [39.3, 0.42], [40.2, 0.2], [43.3, 0.03]];
const mirror = (P, s) => (s > 0 ? P : P.map(([u, v]) => [-u, v]).reverse());
// lower wing with a pavilion at each outer corner, counter-clockwise from the end by the front tower
const wingPlan = (s) =>
  mirror([[26.6, -28.2], [47.4, -28.2], [47.4, -29], [59, -29], [59, -17.6], [58.2, -17.6], [58.2, 9.6], [59, 9.6], [59, 21], [47.4, 21], [47.4, 20.2], [26.6, 20.2]], s);
// push every side of a right-angled counter-clockwise outline out by d
function grow(P, d) {
  const n = P.length;
  return P.map((p, i) => {
    const a = P[(i + n - 1) % n],
      b = P[(i + 1) % n],
      e = Math.hypot(p[0] - a[0], p[1] - a[1]),
      f = Math.hypot(b[0] - p[0], b[1] - p[1]);
    return [p[0] + (d * (p[1] - a[1])) / e + (d * (b[1] - p[1])) / f, p[1] - (d * (p[0] - a[0])) / e - (d * (b[0] - p[0])) / f];
  });
}
const band = (L, P, y0, y1, d) => L.prism(grow(P, d), y0, y1, { roof: 'same', bottom: true });
const rnd = (i) => (((Math.sin(i * 127.1 + 11.7) * 43758.5) % 1) + 1) % 1;
let pane = 0;
// brick wall a to b with rows of real windows, stone sills and keystones, and sashes. rows: [y0, y1, width, kind]
function bays(L, a, b, y0, y1, n, rows, warm) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    rot = Math.atan2(d[1], d[0]),
    at = (s, k, y) => [a[0] + d[0] * s - d[1] * k, a[1] + d[1] * s + d[0] * k, y],
    O = [];
  for (let i = 0; i < n; i++)
    for (const [w0, w1, w, kind] of rows) {
      const lit = warm || rnd(++pane) < 0.42;
      O.push({ c: ((i + 0.5) * l) / n, w, y0: w0, y1: w1, kind, glass: lit ? LIT : DIM });
    }
  L.mat('brick', BRICK, { flood: 0.2 });
  L.wall(a, b, y0, y1, 0.5, O);
  L.mat('stone', LIME, { flood: 0.25 });
  for (const o of O) {
    const p = at(o.c, 0.02);
    L.box(p[0], p[1], o.w + 0.5, 0.36, o.y0 - 0.22, o.y0, rot, true);
    if (o.kind === 'flat') L.box(p[0], p[1], o.w + 0.5, 0.24, o.y1, o.y1 + 0.34, rot, true);
    else L.box(p[0], p[1], 0.5, 0.32, o.y1 - 0.12, o.y1 + 0.55, rot, true);
  }
  L.mat('trim', [92, 100, 92]);
  for (const o of O) {
    const k = 0.24,
      s = o.kind === 'round' ? o.y1 - o.w / 2 : o.y1 - (o.y1 - o.y0) * 0.32;
    L.beam(at(o.c, k, o.y0), at(o.c, k, o.y1), 0.05);
    L.beam(at(o.c - o.w / 2, k, s), at(o.c + o.w / 2, k, s), 0.07);
  }
}
// corner stones, long and short by turns. (su, sv) points away from the building
function quoins(L, u, v, su, sv, y0, y1) {
  for (let i = 0, y = y0; y + 0.55 < y1; i++, y += 0.66) {
    const a = i % 2 ? 1.05 : 0.62,
      b = i % 2 ? 0.62 : 1.05;
    L.box(u + su * (0.07 - a / 2), v + sv * (0.07 - b / 2), a, b, y, y + 0.56);
  }
}
function wing(L, s) {
  const P = wingPlan(s),
    R3 = [
      [1.5, 4.9, 2.2, 'segment'],
      [6.6, 10.2, 2.1, 'round'],
      [11.5, 13.4, 1.7, 'flat'],
    ];
  L.mat('stone', LIME, { flood: 0.2 });
  L.foot(P, 0.02);
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (Math.abs(a[0]) < 27 && Math.abs(b[0]) < 27) continue; // against the central block
    if (l < 1) {
      L.mat('brick', BRICK, { flood: 0.2 });
      L.quad([...a, 0], [...b, 0], [...b, 15.6], [...a, 15.6]);
    } else bays(L, a, b, 0, 15.6, Math.round(l / (l < 12 ? 3.7 : 4.15)), R3);
  }
  L.mat('stone', LIME, { flood: 0.25 });
  band(L, P, 0, 1, 0.14);
  band(L, P, 5.55, 5.95, 0.12);
  band(L, P, 10.85, 11.15, 0.1);
  // cornice and coping are open rings, so the flat roof and light courts stay visible
  L.prism(grow(P, 0.28), 13.9, 14.2, { roof: false, bottom: true });
  L.prism(grow(P, 0.55), 14.2, 14.7, { roof: false, bottom: true });
  L.loft(grow(P, 0.55), 14.7, grow(P, 0.02), 14.85);
  ringTop(L, P, 15.6, 15.85, 0.12, 0.6);
  for (const v of [-29, 21]) quoins(L, s * 59, v, s, Math.sign(v), 1.05, 13.8);
  for (const v of [-29, 21]) quoins(L, s * 47.4, v, -s, Math.sign(v), 1.05, 13.8);
  for (const v of [-17.6, 9.6]) quoins(L, s * 59, v, s, v < 0 ? 1 : -1, 1.05, 13.8);
  // roof with two light courts
  const C = [[-20.6, -11.4], [2.3, 11.7]],
    [c0, c1] = [30.4, 50.6],
    y = 14.8,
    f = (u0, u1, v0, v1) => L.flat(L.rect((s * (u0 + u1)) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0), y, [112, 108, 102]);
  L.mat('concrete', [112, 108, 102]);
  f(26.6, c0, -28.2, 20.2);
  f(c1, 58.4, -28.4, 20.4);
  f(c0, c1, -28.4, C[0][0]);
  f(c0, c1, C[0][1], C[1][0]);
  f(c0, c1, C[1][1], 20.4);
  for (const [v0, v1] of C) {
    const q = L.rect(s * 40.5, (v0 + v1) / 2, c1 - c0, v1 - v0);
    L.facade('brick', [150, 92, 74]);
    L.prism(q, 4.5, y + 0.5, { roof: false, base: 1 });
    L.mat('concrete', [96, 94, 90]);
    L.flat(q, 4.5, 'same');
    skylight(L, s * 40.5, (v0 + v1) / 2, 12, 4.6, 4.5, 1.5);
  }
  skylight(L, s * 40.5, -4.6, 13, 6, y, 2);
  L.mat('copper', COPPER);
  for (const [u, v] of [[34, -24.5], [53.5, 15], [54, -8], [35, 16]]) {
    L.cyl(s * u, v, 0.55, y, y + 1.6, 10);
    L.cyl(s * u, v, 0.95, y + 1.6, y + 2.3, 10, 0.1);
  }
}
// coping: the top and both faces of a strip along an outline
function ringTop(L, P, y0, y1, out, inw) {
  const A = grow(P, out),
    B = grow(P, -inw);
  L.prism(A, y0, y1, { roof: false });
  L.prism(B, y0 - 0.9, y1, { roof: false });
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    L.quad([...A[i], y1], [...A[j], y1], [...B[j], y1], [...B[i], y1]);
  }
}
function skylight(L, u, v, lu, lv, y, h) {
  L.mat('trim', [120, 126, 122]);
  L.box(u, v, lu + 0.4, lv + 0.4, y, y + 0.5);
  L.mat('glow', [46, 48, 44]);
  L.gable(u, v, lu, lv, y + 0.5, y + 0.5 + h, 0, 0.4);
  L.mat('trim', [120, 126, 122]);
  for (let i = 0; i <= 6; i++) {
    const x = u + (i / 6 - 0.5) * (lu * 0.6);
    for (const s of [-1, 1]) L.beam([x, v + (s * lv) / 2, y + 0.55], [x, v, y + 0.55 + h], 0.05);
  }
}
function hallRoof(L) {
  L.mat('slate', TILE);
  L.loft(L.rect(0, -4, 53.4, 38), 19.4, L.rect(0, -4, 24.6, 9), 26, {});
  L.mat('copper', COPPER);
  L.box(0, -4, 25, 9.4, 25.9, 26.4);
}
function hall(L) {
  const R = [-12.2, 0, 12.2],
    stone = () => L.mat('stone', LIME, { flood: 0.35 }),
    brick = () => L.mat('brick', BRICK, { flood: 0.25 });
  // v of the wall plane, which way is out, foot of the arches
  for (const [v, o, y0] of [[-22.4, -1, 0], [14.4, 1, 8.4]]) {
    const a = [o * 18.4, v],
      b = [-o * 18.4, v];
    brick();
    L.wall(a, b, 0, 17.4, 1.4, R.map((c) => ({ c: 18.4 + c, w: 9.4, y0, y1: 15.7, kind: 'round' })));
    stone();
    const w = v + o * 0.35,
      A = [a[0], w],
      B = [b[0], w];
    for (const c of R) {
      // stone archivolt with banded piers below the springing
      L.slab(A, B, 0.35, arc(L, 18.4 + c, 5.75, 11), []);
      for (const s of [-1, 1])
        for (let y = y0 + 0.05, i = 0; y < 10.9; y += 0.92, i++)
          L.box(c + s * 5.4, v + o * 0.16, i % 2 ? 1.75 : 1.3, 0.5, y, Math.min(y + 0.62, 11.05));
      // keystone and shield
      L.slab([A[0], w + o * 0.3], [B[0], w + o * 0.3], 0.6, [[17.8 + c, 15.2], [19 + c, 15.2], [19.4 + c, 17.3], [17.4 + c, 17.3]]);
      L.lathe(c, w + o * 0.3, [[15.7, 0.05], [16, 0.42], [16.6, 0.5], [17, 0.34], [17.15, 0]], 8);
      window(L, c, v, o, y0 ? y0 : 5.9);
    }
    // cornice, blocking course and balustrade between the towers
    stone();
    L.box(0, v + o * 0.2, 36.8, 1, 17.4, 17.9, 0, true);
    for (let u = -17.6; u <= 17.7; u += 1.1) L.box(u, v + o * 0.95, 0.42, 0.5, 17.9, 18.3, 0, true);
    L.box(0, v + o * 0.5, 36.8, 1.9, 18.3, 18.9, 0, true);
    L.box(0, v + o * 0.6, 36.8, 0.5, 18.9, 19.15);
    L.box(0, v + o * 0.6, 36.8, 0.5, 20, 20.25, 0, true);
    for (let u = -18; u <= 18.1; u += 0.6)
      if (R.every((c) => Math.abs(Math.abs(u - c) - 6.1) > 0.5)) L.cyl(u, v + o * 0.6, 0.13, 19.15, 20, 5, 0.13, false);
    for (const u of [-18.1, -6.1, 6.1, 18.1]) L.box(u, v + o * 0.6, 1, 0.7, 18.9, 20.6);
    if (o < 0) for (const u of [-6.1, 6.1]) eagle(L, u, v - 0.75, 12);
  }
  // entrance storey inside the three front arches
  for (const c of R) {
    stone();
    L.wall([c - 4.75, -21.75], [c + 4.75, -21.75], 0, 5.9, 0.5, [-3, 0, 3].map((k) => ({ c: 4.75 + k, w: 2.1, y0: 0.04, y1: 4.5, kind: 'segment', glass: LIT })));
    L.box(c, -21.8, 9.4, 0.75, 5.3, 5.9, 0, true);
    L.mat('trim', [70, 60, 48]);
    for (const k of [-3, 0, 3]) {
      L.beam([c + k, -21.55, 0], [c + k, -21.55, 4.4], 0.07);
      L.beam([c + k - 1, -21.55, 3], [c + k + 1, -21.55, 3], 0.09);
      L.box(c + k, -21.55, 2, 0.1, 0, 0.9);
    }
  }
  // clerestory over the wings, with a lunette for each bay of the hall
  for (const s of [-1, 1]) {
    const a = [s * 25.8, s > 0 ? -21 : 12.8],
      b = [s * 25.8, s > 0 ? 12.8 : -21];
    brick();
    L.wall(a, b, 14, 17.9, 0.6, [5.6, 16.9, 28.2].map((c) => ({ c, w: 5, y0: 15, y1: 17.5, kind: 'round', glass: HALL })));
    stone();
    L.box(s * 26, -4.1, 1, 33.8, 17.9, 18.6, 0, true);
    L.box(s * 26.2, -4.1, 1.6, 33.8, 18.6, 19.3, 0, true);
    L.mat('trim', [92, 100, 92]);
    for (const c of [-15.4, -4.1, 7.2]) for (const k of [-0.8, 0.8]) L.beam([s * 25.55, c + k, 15], [s * 25.55, c + k, 17.3], 0.09);
  }
  hallRoof(L);
  // glazed lantern and copper cresting along the ridge
  skylight(L, 0, -4, 20, 5.4, 26.4, 1.6);
  L.mat('copper', COPPER);
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.beam([u * 26.7, -4 + v * 19, 19.45], [u * 12.3, -4 + v * 4.5, 26], 0.16);
}
// half ring over an arch, drawn as one strip: outer radius r, inner radius 4.7, springing at y
function arc(L, c, r, y) {
  const P = [];
  for (let i = 0; i <= 16; i++) P.push([c + r * Math.cos((i / 16) * Math.PI), y + r * Math.sin((i / 16) * Math.PI)]);
  for (let i = 16; i >= 0; i--) P.push([c + 4.7 * Math.cos((i / 16) * Math.PI), y + 4.7 * Math.sin((i / 16) * Math.PI)]);
  return P;
}
// the great arched window: lit glass, two heavy stone mullions, a transom and thin steel bars
function window(L, c, v, o, y0) {
  const g = v - o * 0.95,
    a = [c + o * 4.8, g],
    b = [c - o * 4.8, g],
    top = (x) => 11 + Math.sqrt(Math.max(0, 4.7 * 4.7 - x * x)),
    k = g + o * 0.12;
  L.mat('glow', HALL);
  L.slab(a, b, 0, L.opening(4.8, 9.4, y0, 15.7, 'round', 16), [], { back: false });
  L.mat('stone', LIME, { flood: 0.3 });
  for (const x of [-1.7, 1.7]) L.box(c + x, k, 0.42, 0.4, y0, top(x) + 0.1);
  L.box(c, k, 9.4, 0.36, 10.8, 11.15, 0, true);
  L.mat('trim', [84, 92, 84]);
  for (let x = -3.95; x < 4; x += 0.79) if (Math.abs(Math.abs(x) - 1.7) > 0.3) L.beam([c + x, k, y0], [c + x, k, top(x)], 0.045);
  for (let y = y0 + 1.2; y < 15; y += 1.2) {
    const h = y < 11 ? 4.7 : Math.sqrt(4.7 * 4.7 - (y - 11) ** 2);
    if (Math.abs(y - 11) > 0.35) L.beam([c - h, k, y], [c + h, k, y], 0.045);
  }
}
// stone eagle with raised wings on a corbel
function eagle(L, u, v, y) {
  L.lathe(u, v + 0.1, [[y - 0.9, 0.12], [y - 0.4, 0.45], [y, 0.8]], 8);
  L.box(u, v + 0.1, 1.7, 1.1, y, y + 0.3, 0, true);
  L.lathe(u, v, [[y + 0.3, 0.35], [y + 1, 0.55], [y + 1.7, 0.5], [y + 2.15, 0.26], [y + 2.4, 0.27], [y + 2.65, 0.05]], 8);
  L.beam([u, v - 0.2, y + 2.42], [u, v - 0.5, y + 2.3], 0.08);
  for (const s of [-1, 1]) {
    const P = [[0.3, 0.7], [0.7, 0.35], [1.15, 0.9], [1.5, 1.7], [1.55, 2.6], [1.2, 2.5], [0.75, 2], [0.3, 1.9]].map(([x, h]) => [2 + s * x, y + h]);
    L.slab([u - 2, v + 0.05], [u + 2, v + 0.05], 0.3, P);
  }
}
// former railroad ticket office behind the hall
function tickets(L) {
  const P = [[18.6, 14.4], [18.6, 36.9], [-18.6, 36.9], [-18.6, 14.4]],
    R = [[1.4, 5.8, 2.6, 'round']];
  L.mat('stone', LIME, { flood: 0.2 });
  L.foot(P, 0.02);
  bays(L, P[0], P[1], 0, 7.4, 5, R, true);
  bays(L, P[1], P[2], 0, 7.4, 7, R, true);
  bays(L, P[2], P[3], 0, 7.4, 5, R, true);
  L.mat('stone', LIME, { flood: 0.25 });
  band(L, P, 0, 0.9, 0.12);
  L.prism(grow(P, 0.35), 6.5, 7, { roof: false, bottom: true });
  L.loft(grow(P, 0.35), 7, grow(P, 0.02), 7.12);
  ringTop(L, P, 7.4, 7.6, 0.1, 0.5);
  quoins(L, 18.6, 36.9, 1, 1, 0.95, 6.4);
  quoins(L, -18.6, 36.9, -1, 1, 0.95, 6.4);
  L.mat('concrete', [112, 108, 102]);
  L.flat(grow(P, -0.3), 6.9, 'same');
  skylight(L, 0, 26.4, 24, 9, 6.9, 1.7);
}
// 30 m corner tower. sv: which way its outer face looks, su: which side of the building it is on
function tower(L, u, v, sv, su) {
  const h = 4.2,
    sq = (r) => L.rect(u, v, r * 2, r * 2),
    stone = () => L.mat('stone', LIME, { flood: 0.4 }),
    brick = () => L.mat('brick', BRICK, { flood: 0.3 });
  L.mat('stone', LIME, { flood: 0.2 });
  L.foot(sq(h), 0.02);
  const a = [u + sv * h, v + sv * h],
    b = [u - sv * h, v + sv * h],
    O = [[1.6, 4.9, 2, 'segment'], [6.7, 10.2, 2, 'round'], [12, 16.6, 1.9, 'round']];
  bays(L, a, b, 0, 21.6, 1, O, true);
  brick();
  L.quad([u + sv * h, v - sv * h, 0], [...a, 0], [...a, 21.6], [u + sv * h, v - sv * h, 21.6]);
  L.quad([...b, 0], [u - sv * h, v - sv * h, 0], [u - sv * h, v - sv * h, 21.6], [...b, 21.6]);
  L.quad([u - sv * h, v - sv * h, 14], [u + sv * h, v - sv * h, 14], [u + sv * h, v - sv * h, 21.6], [u - sv * h, v - sv * h, 21.6]);
  stone();
  band(L, sq(h), 0, 1.1, 0.2);
  band(L, sq(h), 5.55, 6, 0.18);
  band(L, sq(h), 10.8, 11.2, 0.16);
  band(L, sq(h), 17.6, 18.3, 0.25);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const out = z === sv;
      quoins(L, u + x * h, v + z * h, x, z, out ? 1.15 : 15, 21.4);
    }
  // round panel under the main cornice
  L.slab([a[0], a[1] + sv * 0.12], [b[0], b[1] + sv * 0.12], 0.14, L.opening(h, 1.9, 18.95, 20.85, 'round').slice(0, 0).concat(circle(h, 20, 1.05)), [circle(h, 20, 0.6)]);
  band(L, sq(h), 21.3, 21.9, 0.3);
  band(L, sq(h), 21.9, 22.6, 0.75);
  // open belvedere with an arch on each side
  const r = 3.75,
    C = sq(r);
  for (let i = 0; i < 4; i++) {
    brick();
    L.wall(C[i], C[(i + 1) % 4], 22.6, 28.4, 0.8, [{ c: r, w: 3.3, y0: 23.6, y1: 27.5, kind: 'round' }]);
    stone();
    const n = [[0, -1], [1, 0], [0, 1], [-1, 0]][i],
      k = 0.14,
      p = C[i].map((q, j) => q + n[j] * k),
      e = C[(i + 1) % 4].map((q, j) => q + n[j] * k);
    L.slab(p, e, 0.16, L.opening(r, 4.4, 23.6, 28.05), [L.opening(r, 3.3, 23.62, 27.5)]);
    L.box(u + n[0] * (r + 0.15), v + n[1] * (r + 0.15), n[0] ? 0.5 : 0.7, n[0] ? 0.7 : 0.5, 27.2, 28.4, 0, true);
    // curved hood with an oculus at the foot of the dome
    const m = C[i].map((q, j) => q + n[j] * 0.35),
      w = C[(i + 1) % 4].map((q, j) => q + n[j] * 0.35);
    L.slab(m, w, 1.4, L.opening(r, 3, 29.6, 31.9), [circle(r, 30.7, 0.55)]);
    // balustrade in each opening
    L.box(u + n[0] * (r - 0.35), v + n[1] * (r - 0.35), n[0] ? 0.3 : 3.3, n[0] ? 3.3 : 0.3, 24.4, 24.6, 0, true);
    for (let q = -1.35; q < 1.4; q += 0.45) L.cyl(u + n[0] * (r - 0.35) + (n[0] ? 0 : q), v + n[1] * (r - 0.35) + (n[0] ? q : 0), 0.09, 23.6, 24.4, 4, 0.09, false);
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) quoins(L, u + x * r, v + z * r, x, z, 22.65, 28.4);
  L.mat('glow', [150, 112, 62]); // lamplight inside the belvedere
  L.lathe(u, v, [[27, 0], [27.15, 0.5], [27.6, 0.35], [27.75, 0]], 8);
  stone();
  L.flat(sq(r - 0.5), 28.2, 'same', true);
  band(L, C, 28.4, 28.9, 0.3);
  band(L, C, 28.9, 29.6, 0.7);
  L.mat('copper', COPPER);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) L.lathe(u + x * 3.7, v + z * 3.7, [[29.6, 0.5], [30.2, 0.5], [30.3, 0.25], [30.7, 0.45], [31.1, 0.4], [31.6, 0.12], [32.3, 0]], 8);
  L.lathe(u, v, DOME, 20);
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * 6.28319;
    for (let j = 2; j < 8; j++) {
      const g = ([y, q]) => [u + Math.cos(t) * q, v + Math.sin(t) * q, y];
      L.beam(g(DOME[j]), g(DOME[j + 1]), 0.09);
    }
  }
  L.ball(u, v, 40.4, 0.36, 8);
  L.mat('glow', [120, 88, 48]);
  for (let i = 0; i < 4; i++) L.box(u + Math.cos(i * 1.5708) * 0.93, v + Math.sin(i * 1.5708) * 0.93, i % 2 ? 0.5 : 0.1, i % 2 ? 0.1 : 0.5, 36.4, 37.5);
}
const circle = (c, y, r) => Array.from({ length: 14 }, (_, i) => [c + r * Math.cos((i / 14) * 6.28319), y + r * Math.sin((i / 14) * 6.28319)]);
// granite landing and steps before the front doors
function forecourt(L) {
  L.mat('stone', [166, 160, 150]);
  const P = [[-18.2, -28.5], [18.2, -28.5], [18.2, -21], [-18.2, -21]];
  L.prism(P, -1.6, 0, { roof: 'same' });
  L.stairs([0, -30.7], [0, -28.4], 30, -0.96, 0, 6);
  L.box(0, -30, 30, 3, -1.9, -0.96);
  for (const s of [-1, 1]) {
    L.box(s * 15.6, -29.7, 1.2, 2.8, -1.9, 0.5);
    L.mat('trim', [40, 48, 44]);
    lamp(L, s * 15.6, -29.7, 0.5, 3.2);
    L.mat('stone', [166, 160, 150]);
  }
}
function lamp(L, u, v, y, h) {
  L.mat('trim', [38, 46, 42]);
  L.lathe(u, v, [[y, 0.2], [y + 0.5, 0.16], [y + 0.6, 0.07], [y + h, 0.06]], 6);
  L.mat('glow', [255, 206, 140]);
  L.lathe(u, v, [[y + h, 0.08], [y + h + 0.2, 0.2], [y + h + 0.42, 0.14], [y + h + 0.5, 0]], 6);
  L.light(u, v, 11, [0.9, 0.68, 0.4]).bead(u, v, y + h + 0.3);
}
// steel and glass canopy from the doors down to the slip, over a paved walk
const CU = -1.4,
  roofY = (v) => 4.5 + ((v + 30) * 3.4) / 36 * (v < -30 ? 1 : 0);
function canopy(L) {
  L.mat('concrete', [150, 146, 138]);
  for (let v = -31.4; v > -65.5; v -= 1.7) {
    const g = (u, w) => [u, w, Math.max(L.ground(u, w), SEA + 0.35) + 0.07];
    L.quad(g(CU - 4.6, v - 1.7), g(CU, v - 1.7), g(CU, v), g(CU - 4.6, v));
    L.quad(g(CU, v - 1.7), g(CU + 4.6, v - 1.7), g(CU + 4.6, v), g(CU, v));
  }
  const W = 4.1,
    P = [[-W, 0], [-W * 0.72, 0.85], [-W * 0.38, 1.38], [0, 1.55], [W * 0.38, 1.38], [W * 0.72, 0.85], [W, 0]],
    N = 9,
    V = (i) => -23.6 - (i * 41.4) / N;
  for (let i = 0; i <= N; i++) {
    const v = V(i),
      y = roofY(v);
    L.mat('steel', [196, 200, 198]);
    for (let j = 0; j < 6; j++) L.beam([CU + P[j][0], v, y + P[j][1]], [CU + P[j + 1][0], v, y + P[j + 1][1]], 0.08);
    L.beam([CU - W, v, y], [CU + W, v, y], 0.05);
    for (const s of [-1, 1]) {
      const g = v > -28.5 ? 0 : L.ground(CU + s * 3.7, v);
      L.rod([CU + s * 3.7, v, g - 0.2], [CU + s * 3.7, v, y + 0.2], 0.13, 8);
      L.beam([CU + s * 3.7, v, y - 0.9], [CU + s * 2.5, v, y], 0.05);
    }
    if (i === N) break;
    const w = V(i + 1),
      z = roofY(w);
    for (const s of [-1, 1]) L.beam([CU + s * W, v, y], [CU + s * W, w, z], 0.1);
    L.beam([CU, v, y + 1.6], [CU, w, z + 1.6], 0.06);
    // panes, with a slim bar every quarter bay
    for (let j = 0; j < 6; j++) {
      L.mat('metal', j % 2 ? [150, 172, 176] : [164, 184, 186]);
      const [a, b] = [P[j], P[j + 1]];
      L.quad([CU + a[0], w, z + a[1] + 0.05], [CU + b[0], w, z + b[1] + 0.05], [CU + b[0], v, y + b[1] + 0.05], [CU + a[0], v, y + a[1] + 0.05]);
      L.mat('steel', [206, 208, 204]);
      for (let k = 1; k < 4; k++) {
        const t = k / 4,
          q = v + (w - v) * t,
          e = y + (z - y) * t + 0.07;
        L.beam([CU + a[0], q, e + a[1]], [CU + b[0], q, e + b[1]], 0.03);
      }
    }
    L.mat('glow', [230, 186, 120]);
    L.box(CU, (v + w) / 2, 0.24, 1.5, (y + z) / 2 + 0.75, (y + z) / 2 + 0.85, 0, true);
    L.light(CU, (v + w) / 2, 8, [0.8, 0.62, 0.38]);
  }
}
// timber quay, fender piles and the pile racks of the ferry slip
function slip(L) {
  const Q = -2.35;
  L.mat('wood', [128, 112, 92]);
  L.box(8, -70.8, 56, 12.6, Q - 0.35, Q, 0, true);
  L.mat('wood', [92, 78, 62]);
  for (let u = -19; u <= 35.5; u += 4.5) for (const v of [-76.5, -71, -66]) L.rod([u, v, SEA - 1.5], [u, v, Q - 0.3], 0.2, 6);
  L.box(8, -77.2, 56.4, 0.3, Q - 0.5, Q + 0.3, 0, true);
  pile(L, -20.4, -77.4);
  pile(L, 36.4, -77.4);
  for (let u = -16; u <= 34; u += 5) if (Math.abs(u - 14) > 3) L.rod([u, -77.6, SEA - 1.5], [u, -77.6, Q + 1.1], 0.17, 6);
  // rows of piles along both sides of the basin
  for (let u = -118; u <= 74; u += 6) {
    if (u < -24 || u > 40) L.rod([u, -76, SEA - 1.5], [u, -76, SEA + 1.7 + rnd(u) * 0.5], 0.19, 6);
    L.rod([u, -132, SEA - 1.5], [u, -132, SEA + 1.7 + rnd(u + 3) * 0.5], 0.19, 6);
  }
  for (const [a, b] of [[-118, -24], [44, 74]]) L.beam([a, -75.8, SEA + 1.1], [b, -75.8, SEA + 1.1], 0.14);
  L.beam([-118, -132.2, SEA + 1.1], [74, -132.2, SEA + 1.1], 0.14);
  for (const u of [-60, -24, 48, 76]) pile(L, u, -132);
  pile(L, 76, -78);
  // handrail on the land side, bollards on the water side
  L.mat('trim', [60, 68, 66]);
  for (const [a, b] of [[-19.6, -7], [4.5, 35.6]]) {
    for (let u = a; u <= b + 0.1; u += (b - a) / Math.round((b - a) / 2.1)) L.beam([u, -64.8, Q], [u, -64.8, Q + 1.05], 0.03);
    for (const h of [0.55, 1.05]) L.beam([a, -64.8, Q + h], [b, -64.8, Q + h], 0.03);
  }
  for (const u of [-12, 0, 24, 33]) L.cyl(u, -76.3, 0.18, Q, Q + 0.6, 8, 0.24);
  for (const u of [-18, 8, 34]) lamp(L, u, -65.4, Q, 3.8);
}
// cluster of piles bound together
function pile(L, u, v) {
  L.mat('wood', [84, 70, 56]);
  for (let i = 0; i < 7; i++) {
    const a = i * 1.0472,
      r = i ? 0.42 : 0;
    L.rod([u + Math.cos(a) * r * 1.5, v + Math.sin(a) * r * 1.5, SEA - 1.5], [u + Math.cos(a) * r, v + Math.sin(a) * r, SEA + (i ? 3.1 : 3.7)], 0.21, 6, 0.19);
    L.flat(L.ring(u + Math.cos(a) * r, v + Math.sin(a) * r, 0.19, 6), SEA + (i ? 3.1 : 3.7), 'same');
  }
  L.mat('trim', [52, 50, 46]);
  L.lathe(u, v, [[SEA + 2.3, 0.68], [SEA + 2.5, 0.68]], 10);
}
// three-deck harbour ferry lying alongside, bow towards the harbour (+u)
function ferry(L, u, v) {
  const S = SEA,
    // half beam along the hull, stern to bow
    H = [[-20, 3.9], [-18.6, 4.8], [-10, 5.2], [6, 5.2], [12, 4.5], [16.5, 2.9], [19.6, 1], [20.6, 0]],
    hull = (k, f = 1) => [...H.map(([x, w]) => [u + x * f, v - w * k]), ...H.slice(0, -1).reverse().map(([x, w]) => [u + x * f, v + w * k])],
    white = [226, 226, 220];
  L.mat('trim', [34, 54, 78]);
  L.loft(hull(0.86, 0.95), S - 0.8, hull(0.97, 0.985), S + 1.2);
  L.mat('trim', white);
  L.loft(hull(0.97, 0.985), S + 1.2, hull(1), S + 2.3);
  L.mat('wood', [120, 124, 122]);
  L.flat(hull(1), S + 2.25, 'same');
  L.mat('trim', [96, 70, 50]);
  for (let i = 0; i < 12; i++) L.beam([u - 18 + i * 2, v + 5.12 - (i > 9 ? 0.02 : 0), S + 1.75], [u - 16 + i * 2, v + 5.14, S + 1.75], 0.12);
  // deck houses: [stern, bow, half beam, floor, height]
  const D = [[-17, 11.5, 4.5, 2.25, 2.6], [-15, 9, 4.4, 5, 2.5]];
  for (const [a, b, w, y, h] of D) {
    const y0 = S + y,
      l = b - a,
      m = u + (a + b) / 2;
    L.mat('trim', white);
    L.box(m, v, l, w * 2, y0, y0 + h);
    L.box(m, v, l + 2.4, w * 2 + 0.8, y0 + h, y0 + h + 0.18, 0, true);
    let i = 0;
    for (let x = a + 1.1; x < b - 0.8; x += 1.75, i++) {
      const lit = i % 7 !== 3;
      L.mat('glow', lit ? [124, 98, 62] : DIM);
      for (const s of [-1, 1]) {
        const z = v + s * (w + 0.03),
          p = [u + x - 0.68, z, y0 + 0.95],
          q = [u + x + 0.68, z, y0 + 0.95];
        const [e, f] = s < 0 ? [p, q] : [q, p];
        L.quad(e, f, [f[0], z, y0 + 2.1], [e[0], z, y0 + 2.1]);
      }
    }
    L.mat('glow', [124, 98, 62]);
    for (let z = -w + 0.9; z < w - 0.8; z += 1.5) L.quad([u + b + 0.03, v + z, y0 + 0.95], [u + b + 0.03, v + z + 1.2, y0 + 0.95], [u + b + 0.03, v + z + 1.2, y0 + 2.1], [u + b + 0.03, v + z, y0 + 2.1]);
    L.mat('trim', [44, 84, 128]);
    for (const s of [-1, 1]) L.beam([u + a, v + s * (w + 0.02), y0 + 0.5], [u + b, v + s * (w + 0.02), y0 + 0.5], 0.09);
  }
  // open top deck: rails, benches, pilot house, stack and mast
  const T = S + 7.7;
  L.mat('trim', white);
  for (const s of [-1, 1]) {
    for (const h of [0.55, 1.05]) L.beam([u - 16, v + s * 4.6, T + h], [u + 10, v + s * 4.6, T + h], 0.03);
    for (let x = -16; x <= 10; x += 2) L.beam([u + x, v + s * 4.6, T], [u + x, v + s * 4.6, T + 1.05], 0.03);
    for (const h of [0.55, 1.05]) {
      L.beam([u + 11.5, v + s * 4.55, S + 2.25 + h], [u + 16.4, v + s * 2.8, S + 2.25 + h], 0.03);
      L.beam([u + 16.4, v + s * 2.8, S + 2.25 + h], [u + 20, v + s * 0.4, S + 2.25 + h], 0.03);
    }
  }
  L.mat('wood', [150, 112, 74]);
  for (let x = -13; x < 3; x += 1.6) L.box(u + x, v, 0.45, 6.4, T + 0.35, T + 0.47, 0, true);
  L.mat('trim', white);
  L.box(u + 6.6, v, 3.6, 4, T, T + 2.5);
  L.box(u + 6.6, v, 4.4, 4.8, T + 2.5, T + 2.65, 0, true);
  L.mat('glow', [40, 50, 54]);
  L.box(u + 6.6, v, 3.66, 3.5, T + 1.2, T + 2.1);
  L.box(u + 6.6, v, 3.1, 4.06, T + 1.2, T + 2.1);
  L.mat('trim', [44, 84, 128]);
  for (const s of [-1, 1]) L.cyl(u - 14.6, v + s * 2.2, 0.5, T, T + 2.4, 10, 0.42);
  L.mat('steel', [200, 200, 196]);
  L.rod([u + 5.4, v, T + 2.6], [u + 5.2, v, T + 6.4], 0.08, 6);
  L.beam([u + 5.3, v - 1, T + 4.8], [u + 5.3, v + 1, T + 4.8], 0.04);
  L.bead(u + 5.2, v, T + 6.5);
  L.light(u, v, 14, [0.5, 0.4, 0.26]);
  // gangway and mooring lines
  L.mat('steel', [170, 174, 172]);
  L.beam([14, -77, -2.3], [14, -78.7, SEA + 2.35], 0.05);
  L.quad([13, -78.9, SEA + 2.38], [15, -78.9, SEA + 2.38], [15, -76.6, -2.3], [13, -76.6, -2.3]);
  for (const s of [13, 15]) L.beam([s, -78.9, SEA + 3.4], [s, -76.6, -1.3], 0.04);
  L.mat('cable', [150, 140, 116]);
  L.rod([0, -76.3, -1.9], [u - 18.4, v + 4.6, SEA + 2.4], 0.05, 4);
  L.rod([33, -76.3, -1.9], [u + 16.4, v + 2.8, SEA + 2.4], 0.05, 4);
}
// American Immigrant Wall of Honor: low steel panels on a granite kerb, between the two curved walks
function honor(L) {
  const c = [48, 76],
    r = 40.2,
    n = 72,
    a0 = 1.95,
    a1 = 5.05,
    p = (t, q) => [c[0] + Math.cos(t) * q, c[1] + Math.sin(t) * q];
  for (let i = 0; i < n; i++) {
    const t = a0 + ((a1 - a0) * (i + 0.5)) / n,
      [u, v] = p(t, r),
      g = L.ground(u, v),
      l = ((a1 - a0) / n) * r;
    L.mat('stone', [120, 116, 112]);
    L.box(u, v, l + 0.03, 0.8, g - 0.4, g + 0.28, t + 1.5708);
    L.mat('metal', i % 2 ? [178, 184, 188] : [170, 176, 181]);
    L.loft(L.rect(u, v, l - 0.06, 0.62, t + 1.5708), g + 0.28, L.rect(u, v, l - 0.06, 0.2, t + 1.5708), g + 1.15, { roof: 'same' });
  }
  for (let i = 0; i < 6; i++) {
    const [u, v] = p(a0 + ((a1 - a0) * i) / 5, 36.4);
    lamp(L, u, v, L.ground(u, v), 3.6);
  }
}
function flag(L, u, v, h) {
  const g = L.ground(u, v);
  L.mat('concrete', [170, 166, 156]);
  L.cyl(u, v, 1, g - 0.3, g + 0.35, 12);
  L.mat('trim', [222, 222, 216]);
  L.rod([u, v, g], [u, v, g + h], 0.15, 8, 0.07);
  L.mat('trim', [206, 170, 84]);
  L.ball(u, v, g + h + 0.15, 0.2, 6);
  const A = 5.7,
    B = 3,
    y = g + h - 0.4,
    // the cloth ripples along its length
    at = (s, k) => [u + 0.12 + s * 0.97, v + Math.sin(s * 1.5) * 0.28 * Math.min(1, s * 0.6), y - k - s * 0.07];
  for (let i = 0; i < 13; i++) {
    L.mat('trim', i % 2 ? [226, 224, 216] : [168, 40, 48]);
    for (let j = i < 7 ? 2 : 0; j < 5; j++) L.quad(at((j * A) / 5, ((i + 1) * B) / 13), at(((j + 1) * A) / 5, ((i + 1) * B) / 13), at(((j + 1) * A) / 5, (i * B) / 13), at((j * A) / 5, (i * B) / 13));
  }
  L.mat('trim', [40, 50, 96]);
  for (let j = 0; j < 2; j++) L.quad(at((j * A) / 5, (7 * B) / 13), at(((j + 1) * A) / 5, (7 * B) / 13), at(((j + 1) * A) / 5, 0), at((j * A) / 5, 0));
}
function grounds(L) {
  flag(L, -26, -46, 24);
  flag(L, 23, -46, 24);
  for (const u of [-56, -36, 44, 64]) lamp(L, u, -34.4, L.ground(u, -34.4), 3.8);
  // clipped hedges along the front
  L.mat('concrete', [54, 78, 44]);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const u = s * (29.4 + i * 4.8),
        g = L.ground(u, -30.6);
      L.box(u, -30.6, 4.4, 0.9, g - 0.4, g + 0.85);
    }
}
