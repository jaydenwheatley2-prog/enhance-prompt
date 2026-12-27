// The Oculus (World Trade Center transportation hub, Santiago Calatrava, 2016) and St. Paul's Chapel (1766) across Church Street.
// Oculus: u runs along the spine towards Church Street, v towards Fulton Street. The chapel has its own axes, see chapelKit.
const HALF = 54.8, // half length of the eye
  WIDE = 17, // half width
  END = 51, // where the ribs stop and the flat ends stand
  FLOOR = 5.6; // height of our floor above sea level; the site falls 3 m from Church Street to Greenwich Street
const CHAPEL = [-778.3, 147],
  CHAPEL_YAW = 2.5655,
  CHAPEL_FLOOR = 10.7;
const YARD = [[-746, 156], [-773, 114], [-869, 172.4], [-849, 217.6]];
const PATHS = [
  [[-794, 164.8], [-804.2, 173.4], [-814, 179], [-825.2, 190.4], [-843.8, 201.8], [-850.4, 203.2], [-855.2, 198.8], [-859.8, 185], [-858, 179], [-845.4, 169.6], [-833.8, 161.2], [-822.8, 159], [-808, 160], [-800.4, 154.6]],
  [[-838.4, 198.4], [-846.6, 186.6], [-852.4, 174.4]],
  [[-798.2, 167.6], [-804.4, 160], [-800.4, 154.6], [-810.4, 138.8]],
  [[-786, 178.4], [-794, 164.8]],
  [[-784, 181.2], [-786, 178]],
  [[-790.8, 170], [-752.8, 145.2]],
  [[-768.8, 126.4], [-804, 149]],
  [[-857.6, 193.8], [-866, 197.6]],
  [[-857.6, 193.8], [-866, 187.2]],
];

landmark({
  name: "The Oculus and St. Paul's Chapel",
  at: [-964.6, 172.1],
  yaw: -0.673,
  ground: FLOOR,
  top: 50,
  range: 1100,
  look: 20,
  clear: [
    [[-975.8, 198.2], [-1003, 208.4], [-1010, 200], [-987.6, 170.8], [-964.6, 151.6], [-931.4, 134.6], [-920.4, 141], [-942.4, 174.6]],
    [[-767.4, 124], [-752, 146.6], [-792.4, 164.8], [-797.6, 163.8], [-801.6, 157.4]],
  ],
  build(L) {
    oculus(L);
    chapel(chapelKit(L));
  },
  far(L) {
    oculusFar(L);
    chapelFar(chapelKit(L));
  },
});

// ---- the Oculus
const eye = (u) => Math.sqrt(Math.max(0, 1 - (u / HALF) ** 2));
const spineY = (u) => 11.5 + 18.5 * (1 - (u / 56) ** 2); // 30 m in the middle, falling to each end
const spineV = (u) => 0.5 + 2.7 * eye(u); // half the width of the skylight
const bez = (p, t) => {
  const s = 1 - t;
  return [0, 1].map((i) => s * s * s * p[0][i] + 3 * s * s * t * p[1][i] + 3 * s * t * t * p[2][i] + t * t * t * p[3][i]);
};
// one rib in cross section, as [distance from the axis, height]: from the pavement up to the spine
const ribAt = (u, y0, inset = 0) => {
  const w = WIDE * eye(u) - inset,
    g = spineV(u),
    H = spineY(u) - inset * 0.6;
  return [[w, y0], [w * 1.03, H * 0.42], [g + (w - g) * 0.36, H * 0.78], [g, H]];
};
// the wing that springs from the spine above it
const wingAt = (u) => {
  const s = Math.abs(u) / END,
    k = 1 - 0.8 * s ** 2.3,
    g = spineV(u),
    H = spineY(u),
    R = 20 * k,
    rise = 20.5 * k;
  return [[g, H - 0.3], [g + R * 0.12, H + rise * 0.42], [g + R * 0.55, H + rise * 0.74], [g + R, H + rise]];
};
const lean = (u) => 7 * Math.sign(u) * Math.abs(u / END) ** 2.4; // the end feathers reach out past the hall

// a flat curved bar: P is a list of [u, v, y], thick(i) is half its width along u, deep(i) half its depth
function bar(L, P, thick, deep, tip) {
  const R = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(P.length - 1, i + 1)],
      l = Math.hypot(b[1] - a[1], b[2] - a[2]) || 1,
      nv = (b[2] - a[2]) / l,
      ny = -(b[1] - a[1]) / l,
      t = thick(i),
      d = deep(i);
    return [
      [p[0] - t, p[1] - nv * d, p[2] - ny * d],
      [p[0] + t, p[1] - nv * d, p[2] - ny * d],
      [p[0] + t, p[1] + nv * d, p[2] + ny * d],
      [p[0] - t, p[1] + nv * d, p[2] + ny * d],
    ];
  });
  for (let i = 0; i + 1 < R.length; i++)
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      L.quad(R[i][k], R[i][j], R[i + 1][j], R[i + 1][k]);
    }
  if (tip) L.quad(...R[R.length - 1]);
}

const WHITE = [250, 250, 248];
function oculus(L) {
  const N = 100,
    BODY = 8,
    WING = 7,
    gnd = (u, v) => L.ground(u, v) - 0.4;
  // ribs and wings
  for (let i = 0; i < N; i++) {
    const u = -END + (2 * END * i) / (N - 1);
    for (const s of [-1, 1]) {
      const y0 = gnd(u, s * WIDE * eye(u)),
        r = ribAt(u, y0),
        w = wingAt(u),
        small = 0.55 + 0.45 * eye(u);
      L.mat('trim', WHITE, { flood: 0.34, tint: 'cool' });
      bar(
        L,
        Array.from({ length: BODY + 1 }, (_, k) => {
          const [v, y] = bez(r, k / BODY);
          return [u, s * v, y];
        }),
        () => 0.17,
        (k) => (0.62 - 0.24 * (k / BODY)) * small,
      );
      L.mat('trim', WHITE, { flood: 0.42, tint: 'cool' });
      bar(
        L,
        Array.from({ length: WING + 1 }, (_, k) => {
          const t = k / WING,
            [v, y] = bez(w, t);
          return [u + lean(u) * t ** 1.5, s * v, y];
        }),
        (k) => 0.17 - 0.1 * (k / WING),
        (k) => (0.62 * (1 - k / WING) ** 0.8 + 0.05) * small,
        true,
      );
    }
  }
  // glass between the ribs: dark by day, warm white at night
  const G = 34;
  for (let i = 0; i < G; i++) {
    const a = -END + (2 * END * i) / G,
      b = -END + (2 * END * (i + 1)) / G;
    for (const s of [-1, 1]) {
      const A = ribAt(a, gnd(a, s * WIDE * eye(a)), 0.3),
        B = ribAt(b, gnd(b, s * WIDE * eye(b)), 0.3);
      for (let k = 0; k < BODY; k++) {
        const t = (k + 0.5) / BODY,
          j = 1 - 0.1 * ((i * 7 + k * 3) % 4) * 0.33,
          q = (P, u, e) => {
            const [v, y] = bez(P, e / BODY);
            return [u, s * v, y];
          },
          c = [q(A, a, k), q(B, b, k), q(B, b, k + 1), q(A, a, k + 1)];
        L.mat('glow', [104, 97, 82].map((x) => x * j * (1.06 - 0.16 * t)));
        s < 0 ? L.quad(...c) : L.quad(c[1], c[0], c[3], c[2]);
      }
    }
    // skylight
    const g = spineV(a) - 0.2,
      h = spineV(b) - 0.2;
    L.mat('glow', [98, 95, 86]);
    L.quad([a, -g, spineY(a) + 0.1], [b, -h, spineY(b) + 0.1], [b, h, spineY(b) + 0.1], [a, g, spineY(a) + 0.1]);
    L.mat('trim', WHITE, { flood: 0.34, tint: 'cool' });
    L.beam([a, -g, spineY(a) + 0.16], [a, g, spineY(a) + 0.16], 0.09);
    // the two arches that carry ribs and wings
    for (const s of [-1, 1]) L.beam([a, s * (g + 0.2), spineY(a)], [b, s * (h + 0.2), spineY(b)], 0.42);
  }
  // white kerb round the foot of the ribs
  L.mat('trim', [226, 226, 222]);
  for (let i = 0; i < 28; i++) {
    const a = -END + (2 * END * i) / 28,
      b = -END + (2 * END * (i + 1)) / 28;
    for (const s of [-1, 1]) {
      const p = (u, o) => [u, s * (WIDE * eye(u) + o)],
        q = [p(a, 0.75), p(b, 0.75), p(b, -0.3), p(a, -0.3)],
        y = Math.max(L.ground(...q[0]), L.ground(...q[1])) + 0.32;
      L.prism(q, y - 1.1, y, { roof: 'same' });
    }
  }
  for (const s of [-1, 1]) end(L, s);
  // light spilling on the plaza
  for (const u of [-40, -20, 0, 20, 40]) for (const s of [-1, 1]) L.light(u, s * (WIDE * eye(u) + 5), 15, [0.62, 0.54, 0.4]);
  for (const s of [-1, 1]) L.light(s * 60, 0, 13, [0.85, 0.74, 0.55]);
}
// a flat white end: the arch-shaped wall that closes the ribs, with a glazed entrance under a plain hood
function end(L, s) {
  const g = L.ground(s * 55, 0),
    u = s * (END + 0.25),
    c = ribAt(s * END, g - 0.4),
    side = Array.from({ length: 9 }, (_, k) => bez(c, k / 8)),
    W = 8,
    // seen from outside, left is -v at the Church Street end and +v at the other
    a = [u, -s * W],
    b = [u, s * W],
    out = [...side.map(([v, y]) => [W + v + 0.25, y]), ...side.reverse().map(([v, y]) => [W - v - 0.25, y])];
  L.mat('trim', WHITE, { flood: 0.3, tint: 'cool' });
  L.slab(a, b, 0.6, out, [], {});
  // tall narrow panes above the hood, following the ribs
  for (const x of [-2.55, -1.7, -0.85, 0, 0.85, 1.7, 2.55]) {
    const top = 10.4 + (g + 0) - Math.abs(x) * 1.5 - 0.6;
    L.mat('glow', [104, 97, 82]);
    const e = s * (END + 0.3);
    const q = [[e, -s * (0.26 - s * x), g + 5.4], [e, s * (0.26 + s * x), g + 5.4], [e, s * (0.26 + s * x), top], [e, -s * (0.26 - s * x), top]];
    L.quad(...q);
  }
  // hood
  const d = 3.7,
    m = s * (END + 0.25 + d / 2),
    f = s * (END + 0.25 + d);
  L.mat('trim', WHITE, { flood: 0.34, tint: 'cool' });
  for (const t of [-1, 1]) L.box(m, t * 5.0, d, 0.8, g - 0.5, g + 4.3);
  L.slab([f + s * 0.02, -s * 5.4], [f + s * 0.02, s * 5.4], d, [[0, g + 3.7], [10.8, g + 3.7], [10.8, g + 4.4], [8.6, g + 5.1], [5.4, g + 5.35], [2.2, g + 5.1], [0, g + 4.4]]);
  // doors, set back
  const r = s * (END + 2.1);
  L.mat('glow', [150, 128, 92]);
  L.quad([r, -s * 4.6, g - 0.3], [r, s * 4.6, g - 0.3], [r, s * 4.6, g + 3.7], [r, -s * 4.6, g + 3.7]);
  L.mat('metal', [190, 192, 194]);
  const x = r + s * 0.08;
  for (let i = 0; i <= 8; i++) L.beam([x, -4.6 + i * 1.15, g - 0.3], [x, -4.6 + i * 1.15, g + (i % 2 ? 2.6 : 3.7)], 0.05);
  L.beam([x, -4.6, g + 2.6], [x, 4.6, g + 2.6], 0.07);
  L.bead(f + s * 0.4, 0, g + 3.4);
}
function oculusFar(L) {
  const S = 12,
    K = 4,
    C = Array.from({ length: S + 1 }, (_, i) => {
      const u = -END + (2 * END * i) / S;
      return [u, ribAt(u, -1.2)];
    });
  for (let i = 0; i < S; i++)
    for (const s of [-1, 1])
      for (let k = 0; k < K; k++) {
        const q = ([u, P], e) => {
            const [v, y] = bez(P, e / K);
            return [u, s * v, y];
          },
          c = [q(C[i], k), q(C[i + 1], k), q(C[i + 1], k + 1), q(C[i], k + 1)];
        L.mat('trim', [196, 198, 200], { flood: 0.9 });
        s < 0 ? L.quad(...c) : L.quad(c[1], c[0], c[3], c[2]);
      }
  L.mat('trim', WHITE, { flood: 0.5, tint: 'cool' });
  const N = 60;
  for (let i = 0; i < N; i++) {
    const u = -END + (2 * END * i) / (N - 1),
      w = wingAt(u);
    for (const s of [-1, 1]) {
      const p = [0, 0.5, 1].map((t) => [t, ...bez(w, t)]),
        e = [0.45, 0.32, 0.12];
      for (let k = 0; k < 2; k++) {
        const c = (j, d) => [u + lean(u) * p[j][0] ** 1.5 + d * e[j], s * p[j][1], p[j][2]];
        L.quad(c(k, -1), c(k, 1), c(k + 1, 1), c(k + 1, -1));
      }
    }
  }
}

// ---- St. Paul's Chapel. a runs from Broadway (portico) to Church Street (steeple), b towards Fulton Street
function chapelKit(L) {
  const K = Object.create(L),
    c = Math.cos(CHAPEL_YAW),
    s = Math.sin(CHAPEL_YAW),
    dx = CHAPEL[0] - L.def.at[0],
    dn = CHAPEL[1] - L.def.at[1],
    dy = CHAPEL_FLOOR - L.gy;
  K.def = { ...L.def, at: CHAPEL, yaw: CHAPEL_YAW };
  K.c = c;
  K.s = s;
  K.dy = dy;
  K.p = ([u, v, y = 0]) => [u * c - v * s + dx, y + dy, -(u * s + v * c + dn)];
  K.ground = (u, v) => Terrain.at(CHAPEL[0] + u * c - v * s, CHAPEL[1] + u * s + v * c) - CHAPEL_FLOOR;
  return K;
}
const SCHIST = [124, 106, 84],
  BROWN = [146, 98, 70],
  CREAM = [232, 226, 212],
  PANE = [66, 55, 38];
const schist = (K) => K.mat('stone', SCHIST, { flood: 0.12 }),
  brown = (K, f = 0.15) => K.mat('stone', BROWN, { flood: f }),
  cream = (K, f = 0.3) => K.mat('trim', CREAM, { flood: f });

// a wall with sash windows: brownstone surrounds outside, white glazing bars inside
function sashWall(K, a, b, y0, y1, list) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    dx = (b[0] - a[0]) / l,
    dy = (b[1] - a[1]) / l,
    at = (x, y, d) => [a[0] + dx * x - dy * d, a[1] + dy * x + dx * d, y];
  schist(K);
  K.wall(a, b, y0, y1, 0.5, list.map((o) => ({ glass: PANE, ...o })));
  for (const o of list) {
    brown(K);
    const f = (p) => p.slice(0, 2),
      e = 0.32;
    K.slab(f(at(0, 0, -0.1)), f(at(l, 0, -0.1)), 0.12, K.opening(o.c, o.w + e * 2, o.y0 - e * 0.7, o.y1 + e, o.kind), [K.opening(o.c, o.w, o.y0, o.y1, o.kind)], { back: false });
    if (o.y0 > 1) K.quad(at(o.c - o.w / 2 - 0.45, o.y0 - 0.42, -0.2), at(o.c + o.w / 2 + 0.45, o.y0 - 0.42, -0.2), at(o.c + o.w / 2 + 0.45, o.y0 - 0.2, -0.2), at(o.c - o.w / 2 - 0.45, o.y0 - 0.2, -0.2));
    if (o.door) continue;
    cream(K, 0);
    const n = o.w > 2.4 ? 5 : o.w < 1.3 ? 2 : 4,
      rise = o.kind === 'round' ? o.w / 2 : o.kind === 'segment' ? o.w * 0.18 : 0;
    for (let i = 1; i < n; i++) {
      const x = -o.w / 2 + (o.w * i) / n,
        h = o.kind === 'round' ? Math.sqrt(Math.max(0, rise * rise - x * x)) : rise * 0.8;
      K.beam(at(o.c + x, o.y0, 0.24), at(o.c + x, o.y1 - rise + h, 0.24), 0.03);
    }
    const m = Math.max(2, Math.round((o.y1 - rise - o.y0) / 0.5));
    for (let i = 0; i <= m; i++) {
      const y = o.y0 + ((o.y1 - rise - o.y0) * i) / m;
      K.beam(at(o.c - o.w / 2, y, 0.24), at(o.c + o.w / 2, y, 0.24), i === m >> 1 || !i ? 0.06 : 0.03);
    }
  }
}
// long and short brownstone blocks up a corner. sa, sb: which way the corner points
function quoins(K, a, b, sa, sb, y0, y1) {
  const n = Math.round((y1 - y0) / 0.55),
    h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const p = i % 2 ? 1.05 : 0.6,
      q = i % 2 ? 0.6 : 1.05;
    K.box(a - sa * (p / 2 - 0.07), b - sb * (q / 2 - 0.07), p, q, y0 + i * h + 0.03, y0 + (i + 1) * h - 0.02);
  }
}
const urn = (K, a, b, y, s = 1) =>
  K.lathe(a, b, [[y, 0.2 * s], [y + 0.12 * s, 0.09 * s], [y + 0.3 * s, 0.12 * s], [y + 0.6 * s, 0.26 * s], [y + 0.72 * s, 0.2 * s], [y + 1.05 * s, 0]], 8);

function chapel(K) {
  const A = 17.4,
    B = 11.6,
    EAVE = 10.9;
  const bays = Array.from({ length: 6 }, (_, i) => 2.9 + i * 5.8),
    pair = (c) => [
      { c, w: 1.6, y0: 1.5, y1: 3.7, kind: 'segment' },
      { c, w: 1.75, y0: 5, y1: 9.4, kind: 'round' },
    ];
  brown(K);
  K.prism(K.rect(0, 0, 2 * A + 0.3, 2 * B + 0.3), -1.2, 0.55, { roof: 'same' });
  sashWall(K, [-A, -B], [A, -B], 0.5, EAVE, bays.flatMap(pair));
  sashWall(K, [A, B], [-A, B], 0.5, EAVE, bays.flatMap(pair));
  sashWall(K, [A, -B], [A, B], 0.5, EAVE, [...pair(3.6), ...pair(19.6)]);
  // Broadway end: the great Venetian window between two doors
  const door = { w: 1.9, y0: 0.6, y1: 3.9, kind: 'flat', door: 1, glass: [34, 20, 12] };
  sashWall(K, [-A, B], [-A, -B], 0.5, EAVE, [
    { ...door, c: 4 },
    { ...door, c: 19.2 },
    { c: 4, w: 1.7, y0: 5.2, y1: 9.2, kind: 'round' },
    { c: 19.2, w: 1.7, y0: 5.2, y1: 9.2, kind: 'round' },
    { c: 11.6, w: 3, y0: 2.4, y1: 8.8, kind: 'round' },
    { c: 9, w: 1.2, y0: 2.4, y1: 6.8, kind: 'flat' },
    { c: 14.2, w: 1.2, y0: 2.4, y1: 6.8, kind: 'flat' },
  ]);
  brown(K);
  for (const a of [-1, 1]) for (const b of [-1, 1]) quoins(K, a * A, b * B, a, b, 0.55, EAVE - 0.7);
  // cornice with brackets, balustrade with urns, slate roof
  for (const s of [-1, 1]) {
    K.box(0, s * (B + 0.12), 2 * A + 0.5, 0.36, EAVE - 0.75, EAVE - 0.1);
    K.box(0, s * (B + 0.3), 2 * A + 1.1, 1, EAVE - 0.1, EAVE + 0.3, 0, true);
    for (let i = 0; i < 44; i++) K.box(-A + 0.4 + i * 0.79, s * (B + 0.5), 0.24, 0.42, EAVE - 0.34, EAVE - 0.1, 0, true);
    for (let i = 0; i < 7; i++) {
      const a = -A + i * 5.8;
      cream(K, 0.1);
      K.box(a, s * (B + 0.3), 0.42, 0.42, EAVE + 0.3, EAVE + 1.4);
      urn(K, a, s * (B + 0.3), EAVE + 1.4, 0.9);
      if (i === 6) break;
      K.box(a + 2.9, s * (B + 0.3), 5.4, 0.26, EAVE + 1.18, EAVE + 1.34, 0, true);
      for (let k = 0; k < 13; k++) K.beam([a + 0.45 + k * 0.41, s * (B + 0.3), EAVE + 0.3], [a + 0.45 + k * 0.41, s * (B + 0.3), EAVE + 1.18], 0.07);
    }
    brown(K);
  }
  K.mat('slate', [92, 90, 88], { seed: 60 });
  K.gable(0, 0, 2 * A + 0.6, 2 * B + 0.5, EAVE + 0.3, 16.9);
  schist(K);
  K.slab([A + 0.34, -B], [A + 0.34, B], 0.3, [[0, EAVE - 0.05], [2 * B, EAVE - 0.05], [2 * B, EAVE + 0.35], [B, 16.8], [0, EAVE + 0.35]]);
  brown(K);
  for (const s of [-1, 1]) K.beam([A + 0.4, s * (B + 0.4), EAVE + 0.35], [A + 0.4, 0, 16.95], 0.24);
  portico(K, A);
  steeple(K);
  yard(K);
  // light at the doors and up the tower
  K.light(-24, 0, 11, [0.6, 0.44, 0.24]);
  K.light(25, 0, 9, [0.5, 0.36, 0.2]);
}
function portico(K, A) {
  const F = 22.3,
    P = 10.3,
    top = 9.4,
    mid = -(A + F) / 2;
  brown(K, 0.25);
  K.box(mid, 0, F - A, 2 * P + 0.2, -1, 0.55);
  // four tall columns, with scrolls at the top
  for (const b of [-9.2, -3.2, 3.2, 9.2]) {
    brown(K, 0.35);
    K.column(-F + 0.85, b, 0.56, 0.55, top, 16);
    for (const s of [-1, 1]) K.rod([-F + 0.1, b + s * 0.62, top - 0.55], [-F + 1.6, b + s * 0.62, top - 0.55], 0.25, 8);
    K.box(-A - 0.14, b, 0.28, 0.9, 0.55, top);
  }
  // entablature
  K.box(mid - 0.1, 0, F - A + 0.2, 2 * P + 0.2, top, top + 0.95, 0, true);
  K.box(mid - 0.3, 0, F - A + 0.7, 2 * P + 1, top + 0.95, top + 1.4, 0, true);
  for (let i = 0; i < 28; i++) K.box(-F - 0.32, -P + 0.3 + i * 0.741, 0.3, 0.24, top + 0.72, top + 0.95, 0, true);
  // pediment with a niche for the figure of St. Paul
  const y0 = top + 1.4,
    y1 = 15.9,
    f = -F - 0.05;
  K.slab([f, P], [f, -P], 0.7, [[0, y0], [2 * P, y0], [P, y1 - 0.3]], [K.opening(P, 1.7, y0 + 0.5, y0 + 3.4, 'round')]);
  K.mat('stone', [84, 58, 42]);
  K.quad([f + 0.6, 1, y0 + 0.3], [f + 0.6, -1, y0 + 0.3], [f + 0.6, -1, y0 + 3.6], [f + 0.6, 1, y0 + 3.6]);
  cream(K, 0.5);
  K.lathe(f + 0.32, 0, [[y0 + 0.5, 0.34], [y0 + 0.75, 0.3], [y0 + 1.5, 0.27], [y0 + 2.1, 0.34], [y0 + 2.4, 0.12], [y0 + 2.5, 0.17], [y0 + 2.75, 0.16], [y0 + 2.9, 0]], 10);
  K.beam([f + 0.1, -0.42, y0 + 0.55], [f + 0.1, -0.42, y0 + 2.1], 0.04);
  brown(K, 0.25);
  for (const s of [-1, 1]) {
    K.beam([f - 0.05, s * (P + 0.5), y0 + 0.16], [f - 0.05, 0, y1 + 0.02], 0.3);
    K.beam([f + 0.4, s * (P + 0.5), y0 + 0.1], [f + 0.4, 0, y1 - 0.04], 0.24);
  }
  K.mat('slate', [92, 90, 88], { seed: 60 });
  K.gable(mid + 0.6, 0, F - A + 1.2, 2 * P + 0.9, y0 + 0.1, y1);
  K.bead(-F + 1, 0, 7);
  // lantern
  K.mat('glow', [255, 200, 120]);
  K.cyl(mid, 0, 0.2, 6.6, 7.2, 8);
  K.mat('metal', [40, 38, 36]);
  K.beam([mid, 0, 7.2], [mid, 0, top], 0.03);
}
function steeple(K) {
  const c = 16,
    v = 0.1,
    H = 3.6;
  // stone tower
  const S = 21.6,
    q = [[c - H, v - H], [c + H, v - H], [c + H, v + H], [c - H, v + H]],
    dark = [30, 25, 20];
  for (let i = 0; i < 4; i++) {
    const a = q[i],
      b = q[(i + 1) % 4],
      east = i === 3;
    schist(K);
    const o = east ? [{ c: H, w: 1.5, y0: 18, y1: 20.2, kind: 'round', glass: dark }] : [
      { c: H, w: 1.5, y0: 8, y1: 10.4, kind: 'round', glass: PANE },
      { c: H, w: 1.9, y0: 13.4, y1: 18.8, kind: 'round', glass: PANE },
    ];
    K.wall(a, b, east ? 11 : -1, S, 0.5, o);
    brown(K, 0.2);
    const l = 2 * H,
      dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l,
      f = (d) => [[a[0] - dy * d, a[1] + dx * d], [b[0] - dy * d, b[1] + dx * d]];
    for (const w of o) {
      K.slab(...f(-0.1), 0.12, K.opening(w.c, w.w + 0.7, w.y0 - 0.3, w.y1 + 0.35), [K.opening(w.c, w.w, w.y0, w.y1)], { back: false });
      for (let y = w.y0 + 0.4; y < w.y1 - 0.5; y += 0.5) {
        const m = f(0.2);
        K.beam([m[0][0] + dx * (w.c - w.w / 2), m[0][1] + dy * (w.c - w.w / 2), y], [m[0][0] + dx * (w.c + w.w / 2), m[0][1] + dy * (w.c + w.w / 2), y], 0.05);
      }
    }
    const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i];
    quoins(K, a[0], a[1], ...s, s[0] < 0 ? 12.4 : 0.6, S - 0.9);
  }
  brown(K, 0.25);
  K.box(c, v, 2 * H + 0.4, 2 * H + 0.4, 11.8, 12.3, 0, true);
  K.box(c, v, 2 * H + 0.3, 2 * H + 0.3, S - 0.8, S - 0.25, 0, true);
  K.box(c, v, 2 * H + 1.1, 2 * H + 1.1, S - 0.25, S + 0.25, 0, true);
  // clock stage: brownstone with white pilasters and a pediment on each side
  const C = 29.2;
  brown(K, 0.35);
  K.box(c, v, 6, 6, S + 0.25, C);
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2,
      x = Math.cos(t),
      z = Math.sin(t),
      at = (f, r) => [c + x * f - z * r, v + z * f + x * r];
    cream(K, 0.4);
    for (const r of [-2.75, -1.95, 1.95, 2.75]) K.column(...at(3.2, r), 0.24, S + 0.25, C - 0.9, 8);
    K.box(...at(3.1, 0), 0.8, 6.4, C - 0.9, C - 0.3, t, true);
    K.box(...at(3.2, 0), 1.2, 7, C - 0.3, C, t, true);
    K.slab(at(3.55, -3.4), at(3.55, 3.4), 1.6, [[0, C], [6.8, C], [3.4, C + 1.7]]);
    urn(K, ...at(3.3, 3.3), C, 1.3);
    // clock
    const y = 26.6;
    const disc = (r, n = 24) => Array.from({ length: n }, (_, k) => [3 + r * Math.cos((k / n) * 6.28319), y + r * Math.sin((k / n) * 6.28319)]);
    brown(K, 0.35);
    K.slab(at(3.16, -3), at(3.16, 3), 0.2, disc(1.35), [], { back: false });
    K.mat('glow', [118, 108, 86]);
    K.slab(at(3.2, -3), at(3.2, 3), 0, disc(1.12), [], { back: false });
    K.mat('metal', [24, 22, 20]);
    K.beam([...at(3.24, 0), y], [...at(3.24, 0.42), y + 0.42], 0.05);
    K.beam([...at(3.24, 0), y], [...at(3.24, -0.5), y + 0.78], 0.035);
    for (let k = 0; k < 12; k++) {
      const g = (k / 12) * 6.28319;
      K.beam([...at(3.23, Math.cos(g) * 0.88), y + Math.sin(g) * 0.88], [...at(3.23, Math.cos(g) * 1.04), y + Math.sin(g) * 1.04], 0.03);
    }
    // louvred arch under the clock
    K.mat('stone', [46, 36, 30]);
    K.slab(at(3.04, -3), at(3.04, 3), 0, K.opening(3, 1.7, S + 0.7, 25, 'round', 8), [], { back: false });
  }
  // two eight-sided stages with columns at the corners, then a round lantern and the spire
  const oct = (r) => K.ring(c, v, r, 8, Math.PI / 8);
  const stage = (r, y0, y1, w, rc) => {
    brown(K, 0.35);
    K.prism(oct(r + 0.75), y0, y0 + 0.7, { roof: 'same' });
    K.prism(oct(r), y0 + 0.7, y1 - 0.7, { roof: false });
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4,
        x = Math.cos(t),
        z = Math.sin(t),
        ap = r * Math.cos(Math.PI / 8),
        at = (f, q) => [c + x * f - z * q, v + z * f + x * q];
      cream(K, 0.4);
      const o = K.opening(1, w + 0.36, y0 + 0.9, y1 - 1.35, 'round', 8);
      K.slab(at(ap + 0.05, -1), at(ap + 0.05, 1), 0.05, o, [K.opening(1, w, y0 + 1.1, y1 - 1.55, 'round', 8)], { back: false });
      K.mat('stone', [44, 35, 30]);
      K.slab(at(ap + 0.02, -1), at(ap + 0.02, 1), 0, K.opening(1, w, y0 + 1.1, y1 - 1.55, 'round', 8), [], { back: false });
      cream(K, 0.45);
      const g = t + Math.PI / 8;
      K.column(c + Math.cos(g) * (r + 0.32), v + Math.sin(g) * (r + 0.32), rc, y0 + 0.7, y1 - 0.7, 8);
    }
    K.prism(oct(r + 0.62), y1 - 0.7, y1 - 0.25, { roof: 'same', bottom: true });
    K.prism(oct(r + 0.9), y1 - 0.25, y1, { roof: 'same', bottom: true });
  };
  brown(K, 0.35);
  K.prism(oct(3.3), C, C + 2, { roof: 'same' });
  stage(2.4, C + 2, 40, 1.05, 0.23);
  cream(K, 0.4);
  for (let i = 0; i < 8; i++) urn(K, c + Math.cos((i + 0.5) * 0.7854) * 2.95, v + Math.sin((i + 0.5) * 0.7854) * 2.95, 40, 1.05);
  stage(1.75, 40, 48, 0.75, 0.18);
  brown(K, 0.4);
  K.cyl(c, v, 1.95, 48, 48.6, 16);
  K.cyl(c, v, 0.95, 48.6, 52.8, 12);
  cream(K, 0.5);
  for (let i = 0; i < 8; i++) K.column(c + Math.cos(i * 0.7854) * 1.32, v + Math.sin(i * 0.7854) * 1.32, 0.14, 48.6, 52.6, 6);
  K.lathe(c, v, [[52.6, 1.5], [53, 1.5], [53.05, 1.75], [53.35, 1.8]], 16);
  brown(K, 0.4);
  K.lathe(c, v, [[53.35, 1.8], [53.6, 1.45], [54.2, 1.2], [55.4, 0.85], [57.2, 0.55], [59.5, 0.33], [62, 0.17]], 16);
  K.mat('metal', [214, 170, 84], { flood: 0.6, tint: 'gold' });
  K.ball(c, v, 62.4, 0.42, 12);
  K.rod([c, v, 62.7], [c, v, 66], 0.05, 6, 0.03);
  K.beam([c - 0.9, v, 64.6], [c + 0.9, v, 64.6], 0.05);
  K.slab([c + 0.5, v - 0.02], [c + 1.2, v - 0.02], 0.04, [[0, 64.6], [0.7, 64.25], [0.7, 64.95]]);
  // west porch
  const D = 23.6,
    W = 3.5;
  schist(K);
  K.wall([D, v - W], [D, v + W], -1.4, 5, 0.5, [{ c: W, w: 2, y0: 0.3, y1: 3.9, kind: 'round', glass: [40, 26, 16] }]);
  K.wall([D, v + W], [c + H, v + W], -1.4, 5, 0.4);
  K.wall([c + H, v - W], [D, v - W], -1.4, 5, 0.4);
  K.slab([D, v - W], [D, v + W], 0.4, [[0, 5], [2 * W, 5], [W, 6.9]]);
  brown(K);
  K.slab([D + 0.1, v - W], [D + 0.1, v + W], 0.12, K.opening(W, 2.8, -1, 4.35), [K.opening(W, 2, 0.3, 3.9)], { back: false });
  for (const s of [-1, 1]) {
    quoins(K, D, v + s * W, 1, s, 0, 4.7);
    K.beam([D + 0.1, v + s * (W + 0.35), 5], [D + 0.1, v, 7.05], 0.2);
  }
  K.box((D + c + H) / 2 + 0.1, v, D - c - H + 0.5, 2 * W + 0.5, 4.7, 5, 0, true);
  K.stairs([D + 1.3, v], [D, v], 3, K.ground(D + 1.3, v) - 0.1, 0.3, 3);
  K.mat('slate', [92, 90, 88], { seed: 60 });
  K.gable((D + c + H) / 2, v, D - c - H + 0.3, 2 * W + 0.6, 5, 7);
}

// ---- churchyard: headstones in rows, two larger monuments, iron railings on a stone kerb
function yard(K) {
  const loc = ([x, n]) => {
    const a = x - CHAPEL[0],
      b = n - CHAPEL[1];
    return [a * K.c + b * K.s, -a * K.s + b * K.c];
  };
  const Y = YARD.map(loc),
    ways = PATHS.map((p) => p.map(loc));
  const seg = (p, a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
  };
  const near = (p, L) => L.reduce((m, q, i) => (i ? Math.min(m, seg(p, L[i - 1], q)) : m), 1e9),
    way = (p) => ways.reduce((m, w) => Math.min(m, near(p, w)), 1e9),
    edge = [...Y, Y[0]];
  const big = [[-13, 20.5, 0], [52, 4, 1]];
  let r = 4711;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const tones = [[132, 92, 70], [120, 84, 64], [146, 140, 128], [164, 158, 146], [108, 98, 86], [138, 104, 82]];
  for (let a = -30; a < 105; a += 2.9)
    for (let b = -40; b < 40; b += 1.45) {
      const p = [a + (rnd() - 0.5) * 0.35, b + (rnd() - 0.5) * 0.3],
        k = rnd(),
        s = rnd();
      if (k < 0.36 || !inPoly(Y, ...p) || near(p, edge) < 1.8 || way(p) < 2.1) continue;
      if (p[0] > -24 && p[0] < 26 && Math.abs(p[1]) < 13.6) continue;
      if (big.some((m) => Math.hypot(p[0] - m[0], p[1] - m[1]) < 3)) continue;
      const w = 0.5 + s * 0.32,
        h = 0.55 + rnd() * 0.75,
        g = K.ground(...p),
        t = (rnd() - 0.5) * 0.12,
        q = w / 2,
        dx = -Math.sin(t) * q,
        dy = Math.cos(t) * q;
      K.mat('stone', tones[(k * 97) % 6 | 0]);
      K.slab([p[0] - dx, p[1] - dy], [p[0] + dx, p[1] + dy], 0.11, k > 0.75 ? [[0, g - 0.2], [w, g - 0.2], [w, g + h]  , [0, g + h]] : [[0, g - 0.2], [w, g - 0.2], [w, g + h * 0.82], [w * 0.78, g + h * 0.86], [w * 0.5, g + h], [w * 0.22, g + h * 0.86], [0, g + h * 0.82]]);
    }
  for (const [a, b, urnTop] of big) {
    const g = K.ground(a, b);
    K.mat('stone', [206, 200, 188]);
    K.box(a, b, 2.4, 2.4, g - 0.5, g + 0.35);
    K.box(a, b, 1.8, 1.8, g + 0.35, g + 0.7);
    if (urnTop) {
      K.box(a, b, 1.15, 1.15, g + 0.7, g + 2.2);
      K.box(a, b, 1.45, 1.45, g + 2.2, g + 2.4, 0, true);
      urn(K, a, b, g + 2.4, 1.5);
    } else {
      K.box(a, b, 1.3, 1.3, g + 0.7, g + 2.2);
      K.loft(K.rect(a, b, 0.95, 0.95), g + 2.2, K.rect(a, b, 0.6, 0.6), g + 8.3);
      K.loft(K.rect(a, b, 0.6, 0.6), g + 8.3, K.rect(a, b, 0.02, 0.02), g + 9);
    }
  }
  // railings, open where the paths come in and along the portico
  for (let i = 0; i < 4; i++) {
    const p = Y[i],
      q = Y[(i + 1) % 4],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.round(l / 3),
      at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    let last = false;
    for (let k = 0; k < n; k++) {
      const a = at(k / n),
        b = at((k + 1) / n),
        m = at((k + 0.5) / n),
        gap = way(m) < 1.7 || (i === 0 && Math.abs(m[1]) < 12);
      if (gap && !last) continue;
      const y = Math.max(K.ground(...a), K.ground(...b)),
        big = k % 6 === 0;
      K.mat('stone', [118, 104, 90]);
      if (big || gap || !last) K.box(...a, 0.5, 0.5, y - 0.6, y + 2.25);
      else {
        K.mat('metal', [26, 28, 28]);
        K.beam([...a, y], [...a, y + 2.2], 0.045);
      }
      last = !gap;
      if (gap) continue;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      K.mat('stone', [118, 104, 90]);
      K.box(...m, l / n, 0.36, y - 0.7, y + 0.3, ang);
      for (const h of [0.3, 1.3]) {
        const t = y + h + (h > 1 ? 0.5 : 1);
        K.mat('bars', [22, 24, 24], { base: y + h + K.dy, top: t + K.dy });
        K.quad([...a, y + h], [...b, y + h], [...b, t], [...a, t]);
      }
      K.mat('metal', [26, 28, 28]);
      K.beam([...a, y + 1.8], [...b, y + 1.8], 0.03);
    }
  }
}
function chapelFar(K) {
  K.mat('stone', SCHIST, { flood: 0.1 });
  K.prism(K.rect(0, 0, 34.8, 23.2), -1, 11.2, { roof: false });
  K.mat('stone', BROWN, { flood: 0.25 });
  K.box(-20, 0, 4.8, 20.6, 9.4, 10.9, 0, true);
  for (const b of [-9.2, -3.2, 3.2, 9.2]) K.box(-21.5, b, 1.1, 1.1, 0, 9.4);
  K.gable(-19.8, 0, 6, 21.4, 10.9, 15.9);
  K.mat('slate', [92, 90, 88], { seed: 60 });
  K.gable(0, 0, 35.4, 23.7, 11.2, 16.9);
  K.mat('stone', SCHIST, { flood: 0.2 });
  K.box(16, 0.1, 7.2, 7.2, 0, 21.6);
  K.mat('stone', BROWN, { flood: 0.4 });
  K.box(16, 0.1, 6.4, 6.4, 21.6, 29.2);
  K.lathe(16, 0.1, [[29.2, 3.3], [31.2, 3.3], [31.3, 2.6], [39.2, 2.6]], 8);
  K.lathe(16, 0.1, [[40, 2.1], [47.2, 2.1]], 8);
  K.lathe(16, 0.1, [[48, 1.4], [52.8, 1.4], [53.3, 1.8], [54.2, 1.2], [57.2, 0.55], [62, 0.17], [66, 0.03]], 8);
  K.mat('trim', CREAM, { flood: 0.4 });
  K.lathe(16, 0.1, [[39.2, 2.6], [39.5, 3.3], [40, 3.3], [40, 2.1]], 8);
  K.lathe(16, 0.1, [[47.2, 2.1], [47.5, 2.6], [48, 2.6], [48, 1.4]], 8);
  K.box(16, 0.1, 7.2, 7.2, 28.3, 29.2, 0, true);
}
