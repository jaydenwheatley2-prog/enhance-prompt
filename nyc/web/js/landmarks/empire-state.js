// Empire State Building (Shreve, Lamb & Harmon, 1931). u points at Fifth Avenue, v at 34th Street; the origin is the axis of the tower.
// Setback outlines follow the map footprints, squared up; heights are spread evenly over the floors: roof 381 m, antenna 443 m.
const STONE = [201, 192, 176],
  DARK = [74, 75, 80],
  ALU = [176, 180, 186],
  FLOOR = 3.6, // floor height of the 'modern' facade
  W = 1.5, // one window
  S0 = -27.25, // building line on 33rd Street
  N0 = 32.3, // on 34th Street
  E0 = 64.8, // on Fifth Avenue
  BRIGHT = [238, 239, 238], // nickel steel and aluminium of the mast
  PANE = [80, 84, 86],
  LAMP = [146, 141, 126],
  MID = (S0 + N0) / 2; // middle of the Fifth Avenue front

// window strips as [start, windows] along a face, for the positive half; both() mirrors them
const both = (a) => [...a.map(([s, k]) => [-s - k * W, k]).reverse(), ...a],
  CORE = [[-8.15, 3], [-2.25, 3], [3.65, 3]],
  WING = [[10.6, 2], [14.9, 2], [19.2, 2], [23.5, 2]],
  LONG = [...both(WING).slice(0, 4), ...CORE, ...WING],
  END = [-17.8, -13.35, -8.9, -4.45, 0, 4.45, 8.9, 13.35, 17.8].map((c) => [c - W, 2]);

landmark({
  name: 'Empire State Building',
  at: [1209.94, 4266.81],
  yaw: -0.5057,
  clear: [[[1168.6, 4327.2], [1139.2, 4274.2], [1253.4, 4210.8], [1283.2, 4263.8]]],
  top: 443,
  look: 200,
  build(L) {
    tower(L, false);
    base(L);
    deck(L);
    mast(L);
  },
  far(L) {
    L.facade('deco', STONE).prism([[-E0, S0], [E0, S0], [E0, N0], [-E0, N0]], 0, 18.5);
    tower(L, true);
    farTop(L);
  },
});

let strips = 0;
// One face of the tower: limestone piers, and between them recessed strips of windows and dark spandrels edged with steel.
// (nu, nv) points out of the wall, `at` is its plane, s0..s1 its extent along the other axis.
// o: flat (skyline model), flood, open (more wall above: no parapet), crown (metal fans on the strips), shop
function face(L, nu, nv, at, s0, s1, y0, y1, pat, o = {}) {
  const dir = nv ? -nv : nu,
    P = (s, d, y) => (nv ? [s, at - nv * d, y] : [at - nu * d, s, y]),
    front = (a, b, d, ya, yb) => (dir > 0 ? L.quad(P(a, d, ya), P(b, d, ya), P(b, d, yb), P(a, d, yb)) : L.quad(P(b, d, ya), P(a, d, ya), P(a, d, yb), P(b, d, yb))),
    // side of a pier, looking along +s (k = 1) or -s
    side = (s, k, d0, d1, ya, yb) => (k * dir > 0 ? L.quad(P(s, d0, ya), P(s, d1, ya), P(s, d1, yb), P(s, d0, yb)) : L.quad(P(s, d1, ya), P(s, d0, ya), P(s, d0, yb), P(s, d1, yb))),
    level = (a, b, d0, d1, y, up) => ((dir > 0) === up ? L.quad(P(a, d0, y), P(b, d0, y), P(b, d1, y), P(a, d1, y)) : L.quad(P(b, d0, y), P(a, d0, y), P(a, d1, y), P(b, d1, y))),
    D = o.flat ? 0 : 0.5,
    yt = o.shop ? 4.3 : o.open ? y1 : Math.floor((y1 - 1.6) / FLOOR + 0.02) * FLOOR + 0.3,
    st = pat.filter(([s, k]) => s > s0 + 0.2 && s + k * W < s1 - 0.2);
  L.mat(o.metal ? 'metal' : 'stone', o.rgb || STONE, { flood: o.flood });
  let q = s0;
  for (const [s, k] of [...st, [s1, 0]]) {
    if (s - q > 0.02) front(q, s, 0, y0, o.flat && st.length ? yt : y1);
    q = s + k * W;
  }
  if (o.flat && st.length && yt < y1) front(s0, s1, 0, yt, y1);
  else if (!o.flat) for (const [s, k] of st) {
    const e = s + k * W;
    if (yt < y1 - 0.02) front(s, e, 0, yt, y1);
    side(s, 1, 0, D, y0, yt);
    side(e, -1, 0, D, y0, yt);
    if (yt < y1 - 0.02) level(s, e, 0, D, yt, false);
  }
  if (!o.open && !o.flat && !o.shop) {
    level(s0, s1, 0, 0.55, y1, true);
    L.quad(...(dir > 0 ? [P(s1, 0.55, y1 - 1.2), P(s0, 0.55, y1 - 1.2), P(s0, 0.55, y1), P(s1, 0.55, y1)] : [P(s0, 0.55, y1 - 1.2), P(s1, 0.55, y1 - 1.2), P(s1, 0.55, y1), P(s0, 0.55, y1)]));
    // piers run on past the coping as low blocks
    if (o.crest !== 0) {
      let p = s0;
      for (const [s, k] of [...st, [s1, 0]]) {
        const m = (p + s) / 2,
          w = Math.min(2.6, s - p) - 0.25,
          c = P(m, 0.32, 0);
        if (w > 0.4) L.box(c[0], c[1], nv ? w : 0.5, nv ? 0.5 : w, y1, y1 + (o.crest || 0.7));
        p = s + k * W;
      }
    }
  }
  L.facade('modern', o.glass || DARK, { shop: o.shop, flood: (o.flood || 0) * 0.6, seed: o.shop ? 60 : 23 });
  for (const [s, k] of st) {
    // windows are counted across the whole building, so that whole floors light up together
    const a = P(dir > 0 ? s : s + k * W, D, y0),
      b = P(dir > 0 ? s + k * W : s, D, y0),
      w = o.shop ? k * W : W,
      u = o.shop ? strips * w : strips * 3 * W;
    strips++;
    L.B.len = w;
    L.B.base = 0;
    L.B.top = y1 + 4;
    L.B.quad(L.p(a), L.p(b), L.p([b[0], b[1], yt]), L.p([a[0], a[1], yt]), u, u + k * W);
  }
  if (o.flat) return;
  L.mat('metal', ALU, { flood: (o.flood || 0) * 0.8 });
  for (const [s, k] of st) {
    for (let i = 0; i <= k; i++) {
      const c = Math.min(s + k * W - 0.09, Math.max(s + 0.09, s + i * W)),
        t = i === 0 || i === k ? 0.09 : 0.08;
      if (o.shop && i && i < k) continue;
      front(c - t, c + t, D - 0.2, y0, yt);
      if (i) side(c - t, -1, D - 0.2, D, y0, yt);
      if (i < k) side(c + t, 1, D - 0.2, D, y0, yt);
    }
    if (o.crown) {
      // sunburst of overlapping metal leaves at the head of the strip
      const w = k * W,
        h = o.crown,
        n = 2 * k + 1;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / n,
          g = h * (0.45 + 0.55 * (1 - Math.abs(x * 2 - 1))),
          a = s + (i / n) * w,
          b = s + ((i + 1) / n) * w,
          m = (a + b) / 2,
          lo = yt - g;
        front(a, b, D - 0.26, lo + 0.4, yt);
        L.tri(...(dir > 0 ? [P(m, D - 0.26, lo - 0.3), P(b, D - 0.26, lo + 0.4), P(a, D - 0.26, lo + 0.4)] : [P(m, D - 0.26, lo - 0.3), P(a, D - 0.26, lo + 0.4), P(b, D - 0.26, lo + 0.4)]));
      }
    }
  }
}

function tower(L, flat) {
  strips = 0;
  const o = { flat },
        // the same face on all sides: north and south (at v = +-p) or east and west (at u = +-p). s0 < 0 means it spans the axis
    ns = (p, s0, s1, y0, y1, pat, q = o, n = 1) => {
      for (const v of [1, -1]) {
        face(L, 0, v * n, v * p, s0, s1, y0, y1, pat, q);
        if (s0 >= 0) face(L, 0, v * n, v * p, -s1, -s0, y0, y1, pat, q);
      }
    },
    ew = (p, s0, s1, y0, y1, pat, q = o, n = 1) => {
      for (const u of [1, -1]) {
        face(L, u * n, 0, u * p, s0, s1, y0, y1, pat, q);
        if (s0 >= 0) face(L, u * n, 0, u * p, -s1, -s0, y0, y1, pat, q);
      }
    },
    roof = (P, y) => L.mat('concrete', [112, 108, 102]).flat(P, y, 'same'),
    // a cross-shaped or stepped outline from its corner in the first quarter
    four = (q) => [...q, ...q.map(([u, v]) => [-u, v]).reverse(), ...q.map(([u, v]) => [-u, -v]), ...q.map(([u, v]) => [u, -v]).reverse()],
    open = { ...o, open: true },
    thin = (p) => (flat ? [] : both(p)), // the skyline model leaves the short returns plain
    b0 = 17.3;
  // floors 6 to 20 and the shoulders to 24
  ew(47, -20.6, 20.6, b0, 74, END, o);
  ns(20.6, 35.5, 47, b0, 74, thin([[37.3, 2], [42, 2]]), o);
  ns(25.3, 14.2, 35.5, b0, 88.4, both([[16, 2], [20.9, 2], [25.8, 2], [30.7, 2]]), o);
  ew(14.2, 20.6, 25.3, b0, 88.4, thin([[21.45, 2]]), o, -1);
  ew(35.5, 20.6, 25.3, b0, 72.8, thin([[21.05, 2]]), open);
  roof([[-47, -20.6], [47, -20.6], [47, 20.6], [-47, 20.6]], 72.8);
  ew(35.5, 7.2, 25.3, 72.8, 88.4, both([[8.45, 2], [12.65, 2], [16.85, 2], [21.05, 2]]), o);
  ns(7.2, 34, 35.5, 72.8, 88.4, [], o, -1);
  roof(four([[35.5, 7.2], [35.5, 25.3], [14.2, 25.3], [14.2, 20.6]]), 87.2);
  // floors 25 to 29
  ew(34, -7.2, 7.2, 72.8, 87.2, END, open);
  ew(34, -14.1, 14.1, 87.2, 110, [...both([[11.7, 1]]).slice(0, 1), ...END.slice(2, 7), [11.7, 1]], o);
  ns(14.1, 27.9, 34, 87.2, 110, thin([[29.4, 2]]), o);
  ns(20.6, -14.2, 14.2, b0, 87.2, LONG, open);
  ns(20.6, -9.1, 9.1, 87.2, 110, CORE, o);
  roof(four([[34, 14.1], [27.9, 14.1], [27.9, 20.6]]), 108.8);
  // the shaft, floors 30 to 71, with its deep recess on the 33rd and 34th Street sides
  const s = { ...o, crown: 4 };
  ns(20.6, 9.1, 27.9, 87.2, 261.2, both(WING), s);
  ew(27.9, 14.1, 20.6, 87.2, 108.8, END, open);
  ew(27.9, -20.6, 20.6, 108.8, 261.2, END, s);
  ew(9.1, 14.4, 20.6, 108.8, 261.2, both([[16, 2]]), o, -1);
  ns(14.4, -9.1, 9.1, 108.8, 260, CORE, open);
  roof(four([[27.9, 20.6], [9.1, 20.6], [9.1, 14.4]]), 260);
  // the floodlit crown, floors 72 to 85
  const f1 = { ...o, flood: 0.48, crown: 4 },
    f2 = { ...o, flood: 0.56, crown: 4.5 },
    side = [[9.55, 2], [13.95, 2]];
  ns(18.6, 11.1, 25.9, 260, 293.6, both([[12.6, 2], [16.9, 2], [21.2, 2]]), f1);
  ew(25.9, -18.6, 18.6, 260, 293.6, [...both(side), ...CORE].sort((a, b) => a[0] - b[0]), f1);
  ew(11.1, 14.4, 18.6, 260, 293.6, thin([[15, 2]]), { ...f1, crown: 0 }, -1);
  ns(14.4, -11.1, 11.1, 260, 292.4, CORE, { ...f1, open: true, crown: 0 });
  roof(four([[25.9, 18.6], [11.1, 18.6], [11.1, 14.4]]), 292.4);
  const top = [...both([[10.1, 2], [14.6, 2]]), ...CORE].sort((a, b) => a[0] - b[0]),
    tend = [[-11.1, 1], ...CORE, [9.6, 1]],
    cut8 = (u, v, c, y0, y1, f) => {
      L.mat('stone', STONE, { flood: f });
      for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const p = [a * u, b * (v - c)],
          q = [a * (u - c), b * v];
        a * b > 0 ? L.quad([...p, y0], [...q, y0], [...q, y1], [...p, y1]) : L.quad([...q, y0], [...p, y0], [...p, y1], [...q, y1]);
      }
    };
  ns(14.4, -20.6, 20.6, 292.4, 311.6, top, f2);
  ew(22.6, -12.4, 12.4, 292.4, 311.6, tend, f2);
  cut8(22.6, 14.4, 2, 292.4, 311.6, 0.56);
  roof(four([[22.6, 12.4], [20.6, 14.4]]), 310.4);
  const f3 = { ...o, flood: 0.64, crown: 1.6 };
  ns(13.3, -20, 20, 310.4, 321.1, top, { ...f3, crest: 0 });
  ew(21.6, -11.7, 11.7, 310.4, 321.1, tend, { ...f3, crest: 0 });
  cut8(21.6, 13.3, 1.6, 310.4, 321.1, 0.64);
  roof(four([[21.6, 11.7], [20, 13.3]]), 320);
}

function base(L) {
  const bays = Array.from({ length: 20 }, (_, i) => [(i - 9.5) * 6.2 - 2.25, 3]),
    east = [-24.5, -18.3, -12.1, 12.1, 18.3, 24.5].map((c) => [MID + c - 2.25, 3]),
    out = [[-E0, S0], [E0, S0], [E0, N0], [-E0, N0]],
    cr = { crest: 1 };
  L.mat('stone', [92, 88, 84]).foot(out);
  const sides = [[0, 1, N0, -E0, E0, bays], [0, -1, S0, -E0, E0, bays], [1, 0, E0, S0, N0, east]];
  for (const [a, b, p, s0, s1, pat] of sides) {
    face(L, a, b, p, s0, s1, 0, 5.2, pat, { shop: true });
    face(L, a, b, p, s0, s1, 5.2, 18.5, pat, cr);
  }
  face(L, -1, 0, -E0, S0, N0, 0, 18.5, [], cr); // party wall
  L.mat('concrete', [112, 108, 102]).flat(out, 17.3, 'same');
  // string courses over the shops and under the parapet
  L.mat('stone', [214, 204, 184]);
  for (const [y, h, d] of [[5.08, 0.7, 0.22], [16.2, 0.35, 0.16]]) {
    L.box(0, N0, E0 * 2 + d * 2, d * 2, y, y + h, 0, true);
    L.box(0, S0, E0 * 2 + d * 2, d * 2, y, y + h, 0, true);
    L.box(E0, MID, d * 2, N0 - S0 + d * 2, y, y + h, 0, true);
  }
  // plant on the low roofs
  L.mat('metal', [128, 130, 132]);
  for (const [u, v, a, b, h] of [[-56, 20, 8, 5, 2.6], [-55, -14, 6, 9, 3.2], [56, 23, 5, 7, 2], [30, 29, 9, 3, 1.8], [-24, 29, 12, 3, 2.2]]) L.box(u, v, a, b, 17.3, 17.3 + h);
  // steel marquees over the side-street entrances
  for (const [v, n] of [[N0, 1], [S0, -1]])
    for (const u of [-21.7, 21.7]) {
      L.mat('metal', [190, 194, 198]);
      L.box(u, v + n * 1.5, 7.4, 3, 4.35, 5.1, 0, true);
      L.box(u, v + n * 1.4, 6.6, 2.6, 5.1, 5.35);
      L.mat('glow', [150, 118, 74]).box(u, v + n * 1.5, 6.4, 2.2, 4.25, 4.33, 0, true);
      L.mat('glow', [112, 92, 62]);
      L.text('EMPIRE STATE', [u + n * L.textWidth('EMPIRE STATE', 0.5) / 2, v + n * 3.03, 4.48], n > 0 ? Math.PI : 0, 0.5, 0.035);
      L.light(u, v + n * 2.5, 9, [0.9, 0.72, 0.46]);
    }
  for (const u of [-52, -36, -6, 6, 36, 52]) L.light(u, N0 + 2, 8, [0.45, 0.36, 0.24]).light(u, S0 - 2, 8, [0.4, 0.32, 0.22]);
  for (const v of [-22, -12, 12, 22]) L.light(E0 + 2, MID + v, 8, [0.45, 0.36, 0.24]);
  entrance(L);
}

// Fifth Avenue: three tall windows over the doors, between pylons that carry a pair of stone eagles
function entrance(L) {
  const F = E0 + 0.9,
    a = MID - 8.6,
    b = MID + 8.6,
    lit = { glass: [94, 74, 46], kind: 'flat' },
    c = [5.3, 8.6, 11.9],
    st = { flood: 0.02 };
  L.mat('stone', STONE, st);
  L.wall([F, a], [F, b], 0, 19.6, 0.9, [
    ...c.map((x) => ({ c: x, w: 2.6, y0: 5.6, y1: 14.2, ...lit })),
    ...c.map((x) => ({ c: x, w: 2.6, y0: 0.03, y1: 4.1, ...lit, glass: [104, 82, 52] })),
  ]);
  L.box(E0 + 0.1, MID, 1.6, 17.2, 19.5, 19.9);
  L.box(E0 + 0.1, MID, 1.4, 12, 19.9, 20.9);
  L.box(E0 + 0.1, MID, 1.2, 7, 20.9, 21.8);
  // metalwork in the openings
  L.mat('metal', [184, 176, 158], { flood: 0.2 });
  for (const x of c) {
    const v = a + x;
    for (const d of [-0.43, 0.43]) L.beam([F - 0.3, v + d, 5.6], [F - 0.3, v + d, 14.2], 0.06);
    for (const y of [8.2, 10.9]) L.box(F - 0.3, v, 0.14, 2.6, y, y + 0.7);
    for (const d of [-1.25, 0, 1.25]) L.beam([F - 0.3, v + d, 0], [F - 0.3, v + d, 4.1], 0.06);
    L.box(F - 0.3, v, 0.16, 2.6, 2.75, 2.95);
    L.box(F - 0.3, v, 0.12, 2.6, 0, 0.3);
    for (const d of [-0.18, 0.18]) L.beam([F - 0.18, v + d, 0.9], [F - 0.18, v + d, 1.6], 0.025);
  }
  L.box(F + 0.45, MID, 0.9, 10.4, 4.35, 4.75, 0, true);
  L.mat('glow', [190, 146, 86]).box(F + 0.45, MID, 0.7, 9.8, 4.28, 4.34, 0, true);
  // pylons with three flutes
  for (const k of [-1, 1]) {
    const v = MID + k * 6.75;
    L.mat('stone', STONE, st);
    L.box(F + 0.35, v, 0.9, 2.7, 0, 1.3);
    L.box(F + 0.3, v, 0.6, 2.4, 1.3, 14.6);
    for (const d of [-0.8, 0, 0.8]) L.box(F + 0.65, v + d, 0.24, 0.5, 1.3, 14);
    L.box(F + 0.35, v, 0.95, 2.7, 14.6, 15.2, 0, true);
    eagle(L, F + 0.4, v, 15.2);
  }
  L.mat('metal', [96, 84, 60], { flood: 0.3 });
  const h = 0.92;
  L.text('EMPIRE STATE', [F + 0.05, MID - L.textWidth('EMPIRE STATE', h) / 2, 15.55], Math.PI / 2, h, 0.06);
  L.light(F + 3, MID, 11, [0.34, 0.27, 0.18]);
}
function eagle(L, u, v, y) {
  L.mat('stone', [222, 212, 192], { flood: 0.35 });
  L.box(u, v, 0.9, 1.5, y, y + 0.35);
  // body leaning out over the street, hooked head, legs and tail
  L.lathe(u + 0.05, v, [[y + 0.7, 0.3], [y + 1.2, 0.56], [y + 1.9, 0.6], [y + 2.5, 0.42], [y + 2.8, 0.27]], 8);
  L.ball(u + 0.18, v, y + 3, 0.31, 8);
  L.rod([u + 0.4, v, y + 3.02], [u + 0.72, v, y + 2.86], 0.12, 5, 0.02);
  for (const k of [-1, 1]) {
    L.rod([u + 0.12, v + k * 0.26, y + 0.35], [u + 0.1, v + k * 0.28, y + 1.1], 0.13, 6, 0.24);
    // raised wing in three rows of feathers
    const P = [[0.3, 0.75], [0.95, 0.35], [1.1, 1.2], [1.42, 1.5], [1.6, 2.5], [1.72, 3.5], [1.3, 3.35], [0.85, 2.9], [0.35, 2.5]];
    for (const [i, d] of [[1, -0.2], [0.78, -0.06], [0.55, 0.08]]) L.slab([u + d, v], [u + d, v + 1], 0.2, P.map(([s, q]) => [k * (0.3 + (s - 0.3) * i), y + 2.5 + (q - 2.5) * i]));
  }
}

// 86th floor: the open-air promenade behind its curved fence, and the glazed observatory
function deck(L) {
  const y = 321.1,
    o = { flood: 0.7, metal: true, rgb: [226, 227, 226], glass: [120, 124, 130], crest: 0 };
  L.mat('metal', [150, 152, 156], { flood: 0.4 });
  const P = [[21.3, -11.6], [21.3, 11.6], [19.8, 13], [-19.8, 13], [-21.3, 11.6], [-21.3, -11.6], [-19.8, -13], [19.8, -13]];
  P.forEach((a, i) => {
    const b = P[(i + 1) % 8],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / 1.5)),
      m = [(-(b[1] - a[1]) / l) * 0.5, ((b[0] - a[0]) / l) * 0.5];
    for (let k = 0; k < n; k++) {
      const c = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      L.beam([...c, y], [...c, y + 1.7], 0.04);
      L.beam([...c, y + 1.7], [c[0] + m[0], c[1] + m[1], y + 2.4], 0.035);
    }
    for (const h of [0.45, 0.9, 1.3, 1.7]) L.beam([...a, y + h], [...b, y + h], 0.022);
    L.beam([a[0] + m[0], a[1] + m[1], y + 2.4], [b[0] + m[0], b[1] + m[1], y + 2.4], 0.03);
  });
  for (const [n, v, p, h, pat] of [
    [0, 1, 10.3, 18.6, [-16.8, -13, -9.2, -5.4, -1.5, 2.4, 6.2, 10, 13.8].map((s) => [s, 2])],
    [1, 0, 18.6, 10.3, [-8.6, -5, -1.5, 2, 5.6].map((s) => [s, 2])],
  ])
    for (const k of [1, -1]) face(L, n * k, v * k, k * p, -h, h, 320, 326.4, pat, o);
  L.mat('concrete', [120, 118, 114], { flood: 0.4 }).flat(L.rect(0, 0, 37.2, 20.6), 325.8, 'same');
  // stepped, ribbed metal plinth of the mast
  L.mat('metal', BRIGHT, { flood: 0.38, tint: 'cool' });
  L.box(0, 0, 25, 17, 325.8, 328.6);
  L.box(0, 0, 20, 15.6, 328.6, 331);
  for (const k of [1, -1]) {
    for (let i = -5; i <= 5; i++) L.box(i * 2.2, k * 8.5, 0.5, 0.5, 325.8, 329);
    for (let i = -3; i <= 3; i++) L.box(k * 12.5, i * 2.3, 0.5, 0.5, 325.8, 329);
  }
}

// the mooring mast: a glazed shaft between four stepped metal wings, the 101st and 102nd floors, and the antenna
function mast(L) {
  const M = { flood: 0.2, tint: 'cool' },
    metal = BRIGHT,
    glass = PANE,
    oct = [[5.1, -2.9], [5.1, 2.9], [2.9, 5.1], [-2.9, 5.1], [-5.1, 2.9], [-5.1, -2.9], [-2.9, -5.1], [2.9, -5.1]];
  L.mat('metal', metal, M).prism(oct, 331, 362, { roof: false });
  for (let k = 0; k < 4; k++) {
    const r = (k * Math.PI) / 2,
      c = Math.cos(r),
      s = Math.sin(r),
      at = (o, t) => [o * c - t * s, o * s + t * c];
    // tall window on each face, crossed by fine bars
    L.mat('glow', glass).quad([...at(5.16, -2.2), 331.5], [...at(5.16, 2.2), 331.5], [...at(5.16, 2.2), 360.5], [...at(5.16, -2.2), 360.5]);
    L.mat('metal', metal, M);
    for (const t of [-2.3, -0.75, 0.75, 2.3]) L.box(...at(5.25, t), 0.34, 0.24, 331, 361.4, r);
    for (let y = 334.6; y < 360; y += 3.6) L.box(...at(5.2, 0), 0.2, 4.5, y, y + 0.55, r);
    for (let i = 0; i < 3; i++) L.box(...at(5.3 + i * 0.12, 0), 0.5, 4.8 - i * 1.4, 360.4 + i * 0.5, 361.6 + i * 0.9, r);
    // wings on the corners: three leaves, the thin one reaching furthest
    const g = r + Math.PI / 4,
      d = [Math.cos(g), Math.sin(g)];
    for (const [w, x0, x1, h, f] of [[0.9, 9.6, 7.5, 360, 0.62], [2.1, 8.5, 6.8, 356, 0.46], [3.3, 7.5, 6.2, 351.5, 0.33]]) {
      L.mat('metal', metal, { flood: f, tint: 'cool' });
      const o = [-d[1] * (w / 2), d[0] * (w / 2)],
        a = [d[0] * 3 - o[0], d[1] * 3 - o[1]],
        q = (t) => x0 + (x1 - x0) * t - 3,
        out = [[0, 328.6], [q(0), 328.6], [q(0), 337], [q(0.35), 337.8], [q(0.45), h - 9], [q(0.8), h - 7.6]];
      for (let i = 0; i <= 5; i++) {
        const t = (i / 5) * 1.5708;
        out.push([q(1) - 2.4 + 2.4 * Math.cos(t), h - 2.6 + 2.6 * Math.sin(t)]);
      }
      out.push([0, h]);
      L.slab(a, [a[0] + d[0], a[1] + d[1]], w, out);
    }
  }
  M.flood = 0.42;
  L.mat('metal', metal, M).lathe(0, 0, [[361.8, 5.6], [363, 6.1], [363.6, 6.1], [363.6, 5.6]], 24, { smooth: false });
  // 101st floor
  L.mat('glow', glass).cyl(0, 0, 5.3, 363.6, 366.8, 24, 5.3, false);
  L.mat('metal', metal, M);
  posts(L, 5.36, 363.6, 366.8, 16, 0.14);
  L.lathe(0, 0, [[366.8, 5.6], [367.4, 6.3], [368.6, 6.3], [368.6, 5.9], [367.9, 5.9], [367.9, 4.9], [370.4, 4.9], [371, 5.25], [371.5, 5.25], [371.5, 4.6]], 24, { smooth: false });
  // 102nd floor: a drum of light
  L.mat('glow', LAMP).cyl(0, 0, 4.7, 371.5, 375, 24, 4.7, false);
  L.mat('metal', metal, M);
  posts(L, 4.76, 371.5, 375, 16, 0.1);
  L.lathe(0, 0, [[375, 4.7], [375.1, 5.2], [375.7, 5.2], [375.7, 4.7], [377, 4.4], [378.2, 3.6], [379, 2.7], [379, 2.3], [380.2, 2.1], [381, 1.6], [381, 0]], 24, { smooth: false });
  antenna(L, 10);
  L.mat('metal', [150, 153, 158], { flood: 0.8 });
  // broadcast panels, rings and dipoles
  for (let y = 383; y < 404; y += 2.4) {
    const q = y < 392 ? 1.75 : 1.35;
    for (let k = 0; k < 4; k++) L.box(Math.cos(k * 1.5708 + 0.785) * q, Math.sin(k * 1.5708 + 0.785) * q, 0.3, 0.9, y, y + 1.8, k * 1.5708 + 0.785, true);
  }
  for (const y of [382, 392.6, 404.6, 418]) L.cyl(0, 0, y < 400 ? 2.2 : 1.3, y, y + 0.25, 12);
  for (let y = 407; y < 431; y += 2) L.beam([-1.1, 0, y], [1.1, 0, y], 0.06).beam([0, -1.1, y + 1], [0, 1.1, y + 1], 0.06);
  L.mat('glow', [255, 40, 26]);
  L.ball(0, 0, 442.9, 0.28, 6);
  for (const y of [404.9, 418.4]) for (const k of [1, -1]) L.ball(k * 1.1, 0, y, 0.22, 6);
}
function posts(L, r, y0, y1, n, w) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.28319;
    L.box(Math.cos(a) * r, Math.sin(a) * r, w, w * 1.4, y0, y1, a);
  }
}
function antenna(L, n) {
  L.mat('metal', [226, 227, 228], { flood: 0.7 });
  L.lathe(0, 0, [[381, 1.5], [392, 1.3], [392, 0.95], [404.8, 0.85], [404.8, 0.6], [418, 0.5], [418, 0.34], [431, 0.26], [431, 0.16], [442.8, 0.08]], n);
}

// the top as seen from miles away
function farTop(L) {
  const M = { flood: 0.46, tint: 'cool' };
  L.mat('metal', BRIGHT, { flood: 0.5 });
  L.box(0, 0, 37.2, 20.6, 320, 326);
  L.box(0, 0, 25, 17, 326, 331);
  L.mat('metal', BRIGHT, M);
  L.cyl(0, 0, 5.4, 331, 363.6, 8, 5.4, false);
  for (let k = 0; k < 4; k++) {
    const g = (k * Math.PI) / 2,
      c = Math.cos(g + Math.PI / 4),
      s = Math.sin(g + Math.PI / 4),
      a = [c * 3 + s * 0.9, s * 3 - c * 0.9];
    L.mat('metal', BRIGHT, M).slab(a, [a[0] + c, a[1] + s], 1.8, [[0, 328], [6.2, 328], [6.2, 337], [5.2, 338], [4.4, 354], [2.4, 358.5], [0, 359]]);
    L.mat('glow', PANE);
    const q = (t) => [Math.cos(g) * 5.45 - Math.sin(g) * t, Math.sin(g) * 5.45 + Math.cos(g) * t];
    L.quad([...q(-2.2), 331.5], [...q(2.2), 331.5], [...q(2.2), 360.5], [...q(-2.2), 360.5]);
  }
  L.mat('glow', PANE).cyl(0, 0, 5.3, 363.6, 366.8, 10, 5.3, false);
  L.mat('metal', BRIGHT, M).lathe(0, 0, [[366.8, 6.2], [368.6, 6.2], [368.6, 4.9], [371.5, 4.9]], 10);
  L.mat('glow', LAMP).cyl(0, 0, 4.8, 371.5, 375, 10, 4.8, false);
  L.mat('metal', BRIGHT, M).lathe(0, 0, [[375, 5.1], [376, 4.7], [378.4, 3.4], [381, 1.5]], 10);
  L.mat('metal', [226, 227, 228], { flood: 0.7 });
  L.rod([0, 0, 381], [0, 0, 405], 1.6, 4, 1).rod([0, 0, 405], [0, 0, 443], 0.7, 4, 0.15);
}
