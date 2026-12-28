// Radio City Music Hall, 1932. Origin at the corner of Sixth Avenue and 50th Street: u runs east along 50th, v north along Sixth.
// The map keeps 1270 Sixth Avenue, whose lower floors hold the entrance: here it only gets a new limestone front, the marquee and the signs.
// The theatre itself, east of it, is replaced.
const PI = Math.PI,
  STONE = [200, 192, 168],
  DARK = [30, 31, 38],
  STEEL = [150, 152, 156],
  BRONZE = [104, 78, 48],
  // neon is drawn five times brighter at night, so the tubes start dark to keep their colour
  RED = [196, 17, 9],
  BLUE = [24, 62, 208],
  GOLD = [186, 118, 34],
  LIT = { flood: 0.07 };
const SKIN = 0.65, // the new front stands this far off the map's walls, enough to cover their cornices
  N = 61.2, // north end of the front, at 51st Street
  E = 38, // where the theatre starts
  TH = [E, 108.55, 0, 60.85], // theatre: u0, u1, v0, v1
  SOF = 4.4; // underside of the marquee

landmark({
  name: 'Radio City Music Hall',
  at: [1671.2, 5541.2],
  yaw: -0.505,
  clear: [
    [
      [1766.2, 5488.6],
      [1795.6, 5542],
      [1734, 5576],
      [1704.4, 5522.8],
    ],
  ],
  ground: 18.7,
  top: 36,
  look: 12,
  range: 1100,
  build(L) {
    const six = side(L, [0, 0], [0, 1], [-1, 0]),
      fif = side(L, [0, 0], [1, 0], [0, -1]);
    theatre(L);
    front(L, six, fif);
    entrance(L, six, N - 0.6);
    entrance(L, fif, E);
    marquee(L, six, fif);
    blade(L, 1);
    blade(L, 59.9);
    december(L);
    lights(L);
  },
  far(L) {
    L.facade('blank', STONE);
    L.prism(L.rect((TH[0] + TH[1]) / 2, TH[3] / 2, TH[1] - TH[0], TH[3]), -0.5, 31);
    L.prism(L.rect((TH[0] + TH[1]) / 2, TH[3] / 2, TH[1] - TH[0], 50.4), 31, 36);
    for (const [c, y0, y1] of [
      [GOLD, 4.3, 4.7],
      [RED, 4.9, 5.4],
      [BLUE, 5.6, 6.1],
      [RED, 6.5, 7],
    ]) {
      L.mat('glow', c);
      ribbon(L, 0, y0, y1);
    }
    for (const v of [1, 59.9]) {
      L.mat('steel', DARK);
      L.box(-2, v, 2.1, 0.5, 7.6, 27);
      L.mat('glow', RED);
      for (const s of [-1, 1]) L.box(-2, v + s * 0.3, 1, 0.08, 11, 26);
    }
  },
});

// one wall: s along it, d out from it, whichever way it faces
function side(L, o, e, n) {
  const flip = e[1] * n[0] - e[0] * n[1] < 0,
    at = (s, d) => [o[0] + e[0] * s + n[0] * d, o[1] + e[1] * s + n[1] * d];
  return {
    at,
    flip,
    box: (s0, s1, d0, d1, y0, y1, bottom) =>
      L.prism([at(s0, d0), at(s1, d0), at(s1, d1), at(s0, d1)], y0, y1, { roof: 'same', bottom }),
    pane(s0, s1, d, y0, y1) {
      const a = at(flip ? s1 : s0, d),
        b = at(flip ? s0 : s1, d);
      L.B.base = y0;
      L.B.top = y1;
      L.quad([...a, y0], [...b, y0], [...b, y1], [...a, y1]);
    },
    // outline is [[along, y], ...] with along counted to the viewer's right from s
    slab(s, d, depth, outline, holes) {
      const k = flip ? -1 : 1;
      L.slab(at(s, d), at(s + k * 10, d), depth, outline, holes);
    },
    text(str, s, d, y, h, r) {
      const k = flip ? -1 : 1,
        w = L.textWidth(str, h);
      L.text(str, [...at(s - (k * w) / 2, d), y], Math.atan2(e[1] * k, e[0] * k), h, r);
    },
  };
}

// limestone piers with tall window strips between them, s0 to s1, up to top(s)
function ribs(F, L, s0, s1, pitch, d0, d1, y0, top, seed) {
  const n = Math.max(1, Math.round((s1 - s0) / pitch)),
    w = (s1 - s0) / n,
    p = w * 0.44;
  for (let i = 0; i < n; i++) {
    const a = s0 + i * w + p / 2,
      b = s0 + (i + 1) * w - p / 2,
      t = top((a + b) / 2);
    L.facade('modern', [104, 101, 94], { seed: seed + (i >> 2) * 23 });
    F.pane(a, b, d0, y0, t - 2.2);
    L.mat('stone', STONE, LIT);
    // pier with a raised spine, then the frieze over the strip
    F.box(b, b + p, d0 - 0.3, d1, y0, t);
    F.box(b + p * 0.32, b + p * 0.68, d1 - 0.02, d1 + 0.14, y0 + 0.4, t - 0.7);
    F.box(a, b, d0 - 0.3, d1 - 0.05, t - 2.2, t);
    if (!i) F.box(a - p, a, d0 - 0.3, d1, y0, t);
  }
}

function front(L, six, fif) {
  const top6 = (s) => (s > 10.3 && s < 50.5 ? 30.6 : 26.6),
    top5 = (s) => (s > 20.3 ? 30.6 : 26.6);
  L.mat('stone', STONE, LIT);
  // the solid corners that carry the vertical signs
  L.prism([[-SKIN, -SKIN], [2.6, -SKIN], [2.6, 0], [0, 0], [0, 2.6], [-SKIN, 2.6]], SOF, 27, { roof: 'same' });
  six.box(58.4, N, 0, SKIN, SOF, 27);
  // band behind the marquee, washed by its neon
  L.mat('stone', STONE, { flood: 0.2, tint: 'red' });
  six.box(2.6, 58.4, 0, SKIN, SOF, 9);
  fif.box(2.6, E, 0, SKIN, SOF, 9);
  ribs(six, L, 2.6, 58.4, 2.79, 0.3, SKIN, 9, top6, 20);
  ribs(fif, L, 2.6, E, 2.72, 0.3, SKIN, 9, top5, 130);
  L.mat('stone', [212, 205, 184], LIT);
  for (const [F, a, b, t] of [
    [six, 10.2, 50.6, 30.6],
    [fif, 20.2, E, 30.6],
    [six, 2.6, 10.2, 26.6],
    [six, 50.6, 58.4, 26.6],
    [fif, 2.6, 20.2, 26.6],
  ])
    F.box(a, b, -0.3, SKIN + 0.12, t, t + 0.3, true);
}

// the street floor under the marquee: bronze doors in dark granite, with a lit steel hood over them
function entrance(L, F, end) {
  const n = Math.round((end - 2) / 3.3),
    w = (end - 2) / n,
    op = [],
    six = F.flip,
    D = SKIN;
  for (let i = 0; i < n; i++) {
    const c = 2 + (i + 0.5) * w,
      g = L.ground(...F.at(c, 1.2)) + 0.03;
    op.push([c, g, i]);
  }
  const s0 = -SKIN,
    a = F.at(six ? end + 0.6 : s0, D),
    b = F.at(six ? s0 : end, D);
  L.mat('stone', [52, 47, 46]);
  L.wall(
    a,
    b,
    -0.7,
    2.75,
    D - 0.02,
    op.map(([c, g]) => ({ c: six ? end + 0.6 - c : c - s0, w: 2.5, y0: g, y1: 2.56, kind: 'flat' })),
  );
  for (const [c, g, i] of op) {
    const l = c - 1.25,
      r = c + 1.25,
      d = D - 0.34,
      doors = six ? i < 8 || i > 13 : i < 9;
    // lobby seen through the glass: floor, warm wall, bright ceiling
    for (const [y0, y1, col] of [
      [g, g + 0.5, [40, 18, 11]],
      [g + 0.5, 1.75, [78, 47, 26]],
      [1.75, 2.3, [100, 66, 38]],
      [2.3, 2.56, [170, 126, 76]],
    ]) {
      L.mat('glow', col);
      F.pane(l, r, d, y0, y1);
    }
    if (doors) {
      // red drapes, a dark column and wall lamps further in
      const m = i % 2 ? -0.55 : 0.6;
      L.mat('glow', [62, 12, 9]);
      F.pane(l, l + 0.36, d + 0.03, g + 0.3, 2.3);
      F.pane(r - 0.36, r, d + 0.03, g + 0.3, 2.3);
      L.mat('glow', [44, 26, 16]);
      F.pane(c + m - 0.13, c + m + 0.13, d + 0.03, g + 0.4, 2.44);
      L.mat('glow', [196, 148, 88]);
      for (const k of [m > 0 ? -0.55 : 0.55, m + 0.36 * Math.sign(-m), 0.12 * Math.sign(m)])
        F.pane(c + k - 0.035, c + k + 0.035, d + 0.035, 1.5, 1.95);
      L.mat('metal', [168, 132, 78]);
      F.box(l, l + 0.09, d, d + 0.12, g, 2.56);
      F.box(r - 0.09, r, d, d + 0.12, g, 2.56);
      F.box(c - 0.07, c + 0.07, d, d + 0.12, g, 2.56);
      for (const [p, q] of [
        [l, c],
        [c, r],
      ]) {
        F.box(p, q, d, d + 0.08, g, g + 0.28);
        F.box(p, q, d, d + 0.08, 2.22, 2.3);
        F.box(p + 0.15, q - 0.15, d + 0.1, d + 0.16, g + 1, g + 1.07, true);
      }
    } else {
      // show windows with framed bills
      L.mat('metal', STEEL);
      F.box(l, r, d, d + 0.2, g, g + 0.45);
      for (const [k, col] of [
        [-0.62, [150, 26, 24]],
        [0.62, [30, 56, 130]],
      ]) {
        L.mat('metal', [190, 160, 96]);
        F.box(c + k - 0.5, c + k + 0.5, d, d + 0.08, g + 0.6, 2.4, true);
        L.mat('glow', col.map((v) => v * 0.8));
        F.pane(c + k - 0.43, c + k + 0.43, d + 0.1, g + 0.67, 2.33);
        L.mat('glow', [190, 150, 80]);
        F.pane(c + k - 0.3, c + k + 0.3, d + 0.13, 1.55, 1.72);
        F.pane(c + k - 0.2, c + k + 0.2, d + 0.13, 1.2, 1.3);
        F.pane(c + k - 0.24, c + k + 0.24, d + 0.13, 0.98, 1.06);
      }
    }
  }
  L.mat('metal', [190, 160, 96]);
  F.box(-0.1, 1.6, D - 0.05, D + 0.07, 0.35, 2.4, true);
  L.mat('glow', [116, 18, 14]);
  F.pane(0, 1.5, D + 0.1, 0.45, 2.3);
  L.mat('glow', [150, 104, 46]);
  F.text('MUSIC', 0.75, D + 0.15, 1.75, 0.27, 0.026);
  F.text('HALL', 0.75, D + 0.15, 1.35, 0.27, 0.026);
  F.pane(0.3, 1.2, D + 0.12, 1.02, 1.08);
  F.pane(0.45, 1.05, D + 0.12, 0.82, 0.88);
  // hood: reaches past the map's shop awnings and signs, so none of them show
  const h0 = six ? -1.45 : -SKIN,
    h1 = six ? end + 0.6 : end;
  L.mat('metal', [126, 122, 116]);
  F.box(h0, h1, D - 0.1, 1.45, 2.66, SOF, true);
  // a cove where the hood meets the ceiling, deep enough for the shops' hanging signs
  if (six) {
    F.box(1.9, h1, 1.4, 1.95, 4, SOF, true);
    // ticket sign at the corner end of the hood
    L.mat('steel', DARK);
    F.box(-1.45, 1.9, 1.4, 1.95, 2.9, SOF, true);
    L.mat('glow', GOLD);
    F.text('TICKETS', 0.22, 2.02, 3.4, 0.46, 0.026);
    F.box(-1.3, 1.75, 1.93, 1.99, 3.1, 3.15, true);
    F.box(-1.3, 1.75, 1.93, 1.99, 4.1, 4.15, true);
  }
  L.mat('glow', [170, 104, 40]);
  F.box(h0 + 0.1, h1 - 0.1, 1.4, 1.5, 2.72, 2.8, true);
  F.box(h0 + 0.1, h1 - 0.1, 1.4, 1.5, 4.2, 4.28, true);
  // back-lit glass over each bay, with steel fins between
  for (const [c] of op) {
    L.mat('glow', [84, 56, 26]);
    F.pane(c - 1.3, c + 1.3, 1.48, 2.95, 4.05);
    L.mat('metal', [190, 160, 96]);
    for (const k of [-1.4, -0.45, 0.45, 1.4]) F.box(c + k - 0.05, c + k + 0.05, 1.45, 1.56, 2.82, 4.18, true);
  }
}

// outline of the marquee, set in by k: down Sixth Avenue, round the corner, along 50th Street
const MW = 5,
  MZ = 2.35,
  MR = 2.3;
function edge(k, ends = true) {
  const P = [[-MW + k, N - k]],
    r = MR - k * 0.8;
  for (let i = 0; i <= 8; i++) {
    const t = PI + (i / 8) * (PI / 2);
    P.push([-MW + k + r + r * Math.cos(t), -MZ + k + r + r * Math.sin(t)]);
  }
  P.push([E - k, -MZ + k]);
  return ends ? [[-SKIN, N - k], ...P, [E - k, -SKIN]] : P;
}
// a vertical face all the way along that outline
function ribbon(L, k, y0, y1) {
  const P = edge(k);
  L.B.base = y0;
  L.B.top = y1;
  for (let i = 0; i + 1 < P.length; i++) L.quad([...P[i], y0], [...P[i + 1], y0], [...P[i + 1], y1], [...P[i], y1]);
}
// a tube along it: front, top and bottom
function tube(L, k, y, r) {
  const A = edge(k),
    B = edge(k - r * 2);
  ribbon(L, k - r * 2, y - r, y + r);
  for (let i = 0; i + 1 < A.length; i++) {
    L.quad([...B[i], y + r], [...B[i + 1], y + r], [...A[i + 1], y + r], [...A[i], y + r]);
    L.quad([...A[i], y - r], [...A[i + 1], y - r], [...B[i + 1], y - r], [...B[i], y - r]);
  }
}
const deck = (k) => [...edge(k), [-SKIN, -SKIN]];

function marquee(L, six, fif) {
  // two tiers of dark steel
  L.mat('steel', DARK);
  ribbon(L, 0, SOF - 0.1, 6);
  ribbon(L, 0.85, 6, 7.25);
  L.mat('metal', [120, 122, 128]);
  L.flat(deck(0), 6, 'same');
  L.flat(deck(0.85), 7.25, 'same');
  L.mat('metal', [168, 142, 98]);
  L.flat(deck(0), SOF - 0.1, 'same', true);
  // polished rims
  L.mat('metal', [214, 208, 196]);
  for (const [k, y] of [
    [0, SOF - 0.04],
    [0, 5.98],
    [0.85, 7.23],
  ])
    tube(L, k, y, 0.07);
  // enamel bands, then the neon on them, from the bottom up
  for (const [k, y0, y1, c] of [
    [-0.01, 4.42, 4.72, [150, 108, 44]],
    [-0.01, 4.78, 5.26, [146, 20, 16]],
    [-0.01, 5.32, 5.62, [22, 44, 126]],
    [0.84, 6.24, 6.54, [22, 44, 126]],
    [0.84, 6.6, 6.92, [146, 20, 16]],
  ]) {
    L.mat('metal', c, { flood: 0.3 });
    ribbon(L, k, y0, y1);
  }
  for (const [k, y, r, c] of [
    [0, 4.57, 0.045, GOLD],
    [0, 4.88, 0.04, RED],
    [0, 5.02, 0.04, RED],
    [0, 5.16, 0.04, RED],
    [0, 5.41, 0.04, BLUE],
    [0, 5.53, 0.04, BLUE],
    [0, 5.76, 0.045, GOLD],
    [0.85, 6.33, 0.04, BLUE],
    [0.85, 6.45, 0.04, BLUE],
    [0.85, 6.69, 0.04, RED],
    [0.85, 6.83, 0.04, RED],
    [0.85, 7.04, 0.045, GOLD],
  ]) {
    L.mat('glow', c);
    tube(L, k, y, r);
  }
  // letter boards let into the lower tier
  for (const [F, s, w, d, str] of [
    [six, 14, 10.6, MW, 'HAPPY HOLIDAYS'],
    [six, 47, 10.6, MW, 'HAPPY HOLIDAYS'],
    [fif, 13, 6, MZ, 'ON STAGE'],
  ]) {
    L.mat('metal', [214, 208, 196]);
    F.box(s - w / 2 - 0.12, s + w / 2 + 0.12, d - 0.05, d + 0.16, 4.42, 5.88, true);
    L.mat('glow', [112, 92, 62]);
    F.pane(s - w / 2, s + w / 2, d + 0.19, 4.54, 5.76);
    L.mat('cable', [26, 6, 6]);
    F.text(str, s, d + 0.28, 4.76, 0.76, 0.06);
  }
  // name in neon standing on the upper tier
  const name = (F, str, s, d, h) => {
    L.mat('metal', [150, 26, 20]);
    F.text(str, s, d - 0.1, 7.55, h, h * 0.075);
    L.mat('glow', [226, 24, 13]);
    F.text(str, s, d + 0.06, 7.55, h, h * 0.034);
    L.mat('steel', DARK);
    const w = L.textWidth(str, h) / 2 + 0.4;
    for (const y of [7.5, 7.55 + h * 0.5]) F.box(s - w, s + w, d - 0.36, d - 0.28, y - 0.05, y + 0.05, true);
    for (let i = 0; i <= 8; i++) F.box(s - w + (i * w) / 4 - 0.04, s - w + (i * w) / 4 + 0.04, d - 0.36, d - 0.28, 7.2, 7.5 + h);
  };
  name(six, 'RADIO CITY MUSIC HALL', 35.5, MW - 1.15, 1.85);
  name(fif, 'MUSIC HALL', 20, MZ - 0.95, 1.5);
  // lit ceiling: gold bars across, and a line round the edge
  L.mat('glow', [190, 128, 60]);
  const y = SOF - 0.14,
    dn = (u0, u1, v0, v1) => L.quad([u0, v1, y], [u1, v1, y], [u1, v0, y], [u0, v0, y]);
  for (let v = 0.6; v < N - 0.6; v += 1.6) dn(-MW + 0.6, -1.7, v, v + 0.16);
  for (let u = 0.6; u < E - 0.6; u += 1.6) dn(u, u + 0.16, -MZ + 0.3, -1.6);
  L.mat('glow', [130, 84, 36]);
  dn(-MW + 0.22, -MW + 0.36, 0, N - 0.4);
}

// a tall sign standing out from the front at right angles: RADIO CITY down it, MUSIC HALL across its foot
function blade(L, v) {
  const T = 0.28,
    u0 = -3.05,
    u1 = -0.95,
    f0 = -4.75;
  L.mat('steel', DARK);
  L.box((u0 + u1) / 2, v, u1 - u0, T * 2, 9.9, 27.2);
  L.box((f0 + u1) / 2, v, u1 - f0, T * 2, 7.6, 9.9, 0, true);
  // stepped crown and struts to the wall
  L.box((u0 + u1) / 2 + 0.15, v, 1.5, 0.42, 27.2, 27.8);
  L.box((u0 + u1) / 2 + 0.3, v, 0.9, 0.3, 27.8, 28.5);
  L.mat('metal', STEEL);
  for (let y = 8.4; y < 27; y += 3.6) L.box(-0.8, v, 0.4, 0.3, y, y + 0.3, 0, true);
  L.box((u0 + u1) / 2, v, u1 - u0 + 0.12, T * 2 + 0.12, 27.14, 27.26, 0, true);
  L.box((f0 + u1) / 2, v, u1 - f0 + 0.12, T * 2 + 0.12, 9.84, 9.96, 0, true);
  L.box((f0 + u1) / 2, v, u1 - f0 + 0.12, T * 2 + 0.12, 7.54, 7.66, 0, true);
  for (const s of [-1, 1]) {
    const z = v + s * (T + 0.05),
      word = (str, h, y, r, d) => {
        const w = L.textWidth(str, h),
          uc = str.length > 1 ? (f0 + u1) / 2 : (u0 + u1) / 2;
        L.text(str, [uc + (s * w) / 2, v + s * (T + d), y], s < 0 ? 0 : PI, h, r);
      };
    // letters: red channels with a tube down the middle
    for (const pass of [0, 1]) {
      pass ? L.mat('glow', [226, 24, 13]) : L.mat('metal', [150, 26, 20]);
      [...'RADIO CITY'].forEach((c, i) => {
        if (c !== ' ') word(c, 1.38, 25.35 - i * 1.68 + (i > 5 ? 0.62 : 0), pass ? 0.055 : 0.11, pass ? 0.16 : 0.04);
      });
      pass ? L.mat('glow', GOLD) : L.mat('metal', [150, 108, 40]);
      word('MUSIC', 0.78, 8.84, pass ? 0.035 : 0.06, pass ? 0.1 : 0.03);
      word('HALL', 0.78, 7.84, pass ? 0.035 : 0.06, pass ? 0.1 : 0.03);
    }
    // borders
    L.mat('glow', BLUE);
    for (const u of [u0 + 0.12, u1 - 0.12]) L.beam([u, z, 10.1], [u, z, 27], 0.045);
    L.beam([u0 + 0.12, z, 27], [u1 - 0.12, z, 27], 0.045);
    L.beam([f0 + 0.1, z, 9.76], [u1 - 0.1, z, 9.76], 0.045);
    L.beam([f0 + 0.1, z, 7.72], [u1 - 0.1, z, 7.72], 0.045);
  }
  // the narrow edge towards the avenue
  L.mat('glow', GOLD);
  for (const s of [-0.14, 0.14]) {
    L.beam([u0 - 0.05, v + s, 10], [u0 - 0.05, v + s, 27.1], 0.045);
    L.beam([f0 - 0.05, v + s, 7.7], [f0 - 0.05, v + s, 9.8], 0.045);
  }
  L.mat('glow', RED);
  L.beam([u0 - 0.05, v, 10], [u0 - 0.05, v, 27.1], 0.045);
}

function theatre(L) {
  const [a, b, c, d] = TH,
    P = [
      [a, c],
      [b, c],
      [b, d],
      [a, d],
    ],
    S = side(L, [0, c], [1, 0], [0, -1]),
    M = side(L, [0, d], [1, 0], [0, 1]),
    X = side(L, [b, 0], [0, 1], [1, 0]);
  L.mat('stone', STONE, LIT);
  L.foot(P);
  L.prism(P, 0, 31, { roof: [92, 90, 86] });
  L.mat('stone', [212, 205, 184], LIT);
  for (const [F, s0, s1] of [
    [S, a, b],
    [M, a, b],
    [X, c, d],
  ]) {
    F.box(s0, s1, -0.4, 0.5, 31, 31.35, true);
    F.box(s0, s1, -0.02, 0.18, 28.4, 28.7, true);
  }
  // 50th Street: window strips between three blank panels that carry the plaques
  const flat = () => 28.4;
  for (const [s0, s1, seed] of [
    [38.4, 43.6, 61],
    [51.6, 57, 84],
    [65, 70.4, 107],
    [78.4, 86.6, 130],
    [90.2, 98.4, 153],
  ])
    ribs(S, L, s0, s1, 2.7, 0.04, 0.42, 8, flat, seed);
  for (const [s0, s1, seed] of [
    [40, 62, 33],
    [70, 98, 66],
  ])
    ribs(M, L, s0, s1, 2.8, 0.04, 0.42, 9, flat, seed);
  L.mat('stone', STONE, LIT);
  for (let v = 4; v < 58; v += 4.5) X.box(v, v + 1.2, -0.02, 0.3, 2, 28);
  // granite base
  L.mat('stone', [74, 68, 64]);
  S.box(a, b, -0.1, 0.12, -0.5, 2.3);
  M.box(a, b, -0.1, 0.12, -0.5, 2.3);
  plaque(L, S, 47.6, 0);
  plaque(L, S, 61, 1);
  plaque(L, S, 74.4, 2);
  // exits and show cases on 50th, stage doors on 51st
  for (const [F, list] of [
    [S, [42, 47.6, 54.3, 61, 67.7, 74.4, 82.5, 94.3]],
    [M, [44, 52, 74, 90]],
  ])
    list.forEach((s, i) => {
      const g = Math.max(-0.4, L.ground(...F.at(s, 1))) + 0.03,
        cs = F === S && i % 2 === 1;
      L.mat('metal', cs ? [190, 160, 96] : BRONZE);
      F.box(s - 1.5, s + 1.5, 0, 0.3, g + (cs ? 0.6 : 0), g + 2.75, true);
      if (cs) {
        for (const [k, col] of [
          [-0.7, [120, 22, 20]],
          [0.7, [24, 46, 108]],
        ]) {
          L.mat('glow', col);
          F.pane(s + k - 0.6, s + k + 0.6, 0.33, g + 0.75, g + 2.6);
          L.mat('glow', [170, 130, 66]);
          F.pane(s + k - 0.42, s + k + 0.42, 0.36, g + 1.75, g + 1.95);
          F.pane(s + k - 0.3, s + k + 0.3, 0.36, g + 1.35, g + 1.45);
        }
        return;
      }
      L.mat('glow', [96, 62, 32]);
      for (const k of [-0.68, 0.68]) F.pane(s + k - 0.45, s + k + 0.45, 0.33, g + 1, g + 2.3);
      L.mat('metal', STEEL);
      F.box(s - 1.8, s + 1.8, 0, 1.1, g + 2.85, g + 3.1, true);
      L.mat('glow', [255, 178, 88]);
      F.box(s - 1.7, s + 1.7, 1.08, 1.14, g + 2.93, g + 3.01, true);
    });
  // upper house, set back, and the garden laid on its roof in 2021
  const U = [
    [a + 0.1, 4.6],
    [b - 0.1, 4.6],
    [b - 0.1, 55],
    [a + 0.1, 55],
  ];
  L.mat('stone', STONE);
  L.prism(U, 31, 36, { roof: [120, 114, 104] });
  L.box((a + b) / 2, 4.7, b - a, 0.4, 35.9, 37, 0, true);
  L.box((a + b) / 2, 54.9, b - a, 0.4, 35.9, 37, 0, true);
  L.box(b - 0.3, 29.8, 0.4, 50, 35.9, 37, 0, true);
  L.box(a + 0.3, 29.8, 0.4, 50, 35.9, 37, 0, true);
  const beds = [
    [50, 16, 18, 15],
    [50, 42, 18, 17],
    [71, 17, 17, 17],
    [71, 42.5, 17, 16],
  ];
  for (const [u, v, l, w] of beds) {
    L.mat('stone', [150, 144, 132]);
    L.box(u, v, l + 0.6, w + 0.6, 36, 36.35);
    L.mat('trim', [62, 82, 44]);
    L.flat(L.rect(u, v, l, w), 36.4, 'same');
    for (const [p, q] of [
      [-0.38, -0.36],
      [0.36, -0.3],
      [-0.3, 0.36],
      [0.38, 0.34],
      [0, 0],
    ]) {
      const x = u + p * l,
        z = v + q * w;
      L.mat('wood', [80, 62, 46]);
      L.rod([x, z, 36.3], [x, z, 38.4], 0.09, 5);
      L.mat('trim', [54 + p * 20, 74 + q * 16, 40]);
      L.lathe(x, z, [[37.7, 0.3], [38.6, 1.5], [39.6, 1.6], [40.7, 0.9], [41.2, 0]], 7);
    }
  }
  L.mat('concrete', [128, 124, 116]);
  L.box(94, 18, 16, 12, 36, 40.5);
  L.box(95, 42, 12, 16, 36, 39.5);
  L.mat('metal', [130, 132, 134]);
  for (let i = 0; i < 4; i++) L.cyl(90 + i * 3, 42, 1.1, 39.5, 40.6, 12);
}

// round plaques of metal and enamel, 5.5 m across: dance, drama and song, as plain shapes
function plaque(L, F, s, kind) {
  const R = 2.75,
    Y = 21.4,
    M = (name, c) => L.mat(name, c, { flood: 0.55 }),
    put = (d, depth, P, H = []) => {
      const g = (r) => r.map(([x, y]) => [x * R, Y + y * R]);
      F.slab(s, d, depth, g(P), H.map(g));
    },
    ell = (x, y, a, b = a, n = 14, t = 0) =>
      Array.from({ length: n }, (_, i) => {
        const g = (i / n) * 2 * PI,
          p = a * Math.cos(g),
          q = b * Math.sin(g);
        return [x + p * Math.cos(t) - q * Math.sin(t), y + p * Math.sin(t) + q * Math.cos(t)];
      }),
    // tapering limb with rounded ends
    limb = (x0, y0, x1, y1, a, b) => {
      const t = Math.atan2(y1 - y0, x1 - x0),
        P = [];
      for (let i = 0; i < 5; i++) P.push([x0 + a * Math.cos(t + PI / 2 + (i * PI) / 4), y0 + a * Math.sin(t + PI / 2 + (i * PI) / 4)]);
      for (let i = 0; i < 5; i++) P.push([x1 + b * Math.cos(t - PI / 2 + (i * PI) / 4), y1 + b * Math.sin(t - PI / 2 + (i * PI) / 4)]);
      return P;
    },
    // curved band
    arc = (x, y, r, w, a, b, n = 12) => {
      const o = [],
        q = [];
      for (let i = 0; i <= n; i++) {
        const t = a + ((b - a) * i) / n;
        o.push([x + (r + w) * Math.cos(t), y + (r + w) * Math.sin(t)]);
        q.unshift([x + (r - w) * Math.cos(t), y + (r - w) * Math.sin(t)]);
      }
      return [...o, ...q];
    };
  const field = [
      [38, 66, 128],
      [138, 34, 30],
      [28, 104, 98],
    ][kind],
    gold = [226, 178, 88],
    silver = [206, 208, 212],
    copper = [196, 116, 74];
  M('metal', silver);
  put(0.42, 0.42, ell(0, 0, 1, 1, 32), [ell(0, 0, 0.91, 0.91, 32)]);
  M('metal', gold);
  put(0.34, 0.2, ell(0, 0, 0.91, 0.91, 32), [ell(0, 0, 0.86, 0.86, 32)]);
  M('trim', field);
  put(0.16, 0.16, ell(0, 0, 0.88, 0.88, 32));
  if (kind === 0) {
    M('trim', [200, 48, 36]);
    put(0.24, 0.08, arc(0.02, 0.1, 0.62, 0.07, -0.1, PI * 0.98, 16));
    put(0.24, 0.08, arc(-0.72, -0.02, 0.2, 0.05, -PI * 0.7, 0.4, 8));
    M('metal', gold);
    for (const l of [
      [0.03, 0.34, -0.05, 0, 0.14, 0.11],
      [-0.05, -0.02, 0.36, -0.24, 0.12, 0.08],
      [0.36, -0.24, 0.24, -0.66, 0.08, 0.045],
      [-0.05, -0.02, -0.38, -0.36, 0.12, 0.075],
      [-0.38, -0.36, -0.68, -0.3, 0.07, 0.035],
      [0.08, 0.38, 0.4, 0.42, 0.065, 0.05],
      [0.4, 0.42, 0.6, 0.24, 0.05, 0.035],
      [-0.03, 0.38, -0.34, 0.44, 0.065, 0.05],
      [-0.34, 0.44, -0.58, 0.28, 0.05, 0.035],
    ])
      put(0.38, 0.2, limb(...l));
    M('metal', copper);
    put(0.42, 0.2, ell(0.07, 0.62, 0.11, 0.14));
    put(0.44, 0.16, limb(-0.16, -0.06, 0.14, -0.1, 0.1, 0.1));
  } else if (kind === 1) {
    M('metal', copper);
    put(0.24, 0.08, limb(-0.62, -0.58, 0.62, 0.58, 0.035, 0.035));
    put(0.24, 0.08, limb(0.62, -0.58, -0.62, 0.58, 0.035, 0.035));
    // the sad mask behind, the glad one in front
    M('metal', silver);
    put(0.32, 0.14, ell(0.28, -0.12, 0.36, 0.48, 18, -0.2), [
      ell(0.17, 0.05, 0.085, 0.05, 8, 0.35),
      ell(0.43, 0, 0.085, 0.05, 8, -0.75),
      arc(0.26, -0.46, 0.15, 0.04, 0.35, 2.4, 8),
    ]);
    M('metal', gold);
    put(0.46, 0.2, ell(-0.27, 0.17, 0.37, 0.48, 18, 0.2), [
      ell(-0.45, 0.28, 0.09, 0.05, 8, 0.5),
      ell(-0.18, 0.33, 0.09, 0.05, 8, -0.1),
      arc(-0.25, 0.1, 0.2, 0.05, PI + 0.4, PI * 2, 8),
    ]);
    M('trim', [36, 60, 120]);
    for (const x of [-0.2, 0, 0.2]) put(0.24, 0.08, limb(x * 1.6 + 0.1, -0.6, x * 2.4 + 0.1, -0.74, 0.04, 0.02));
  } else {
    M('trim', [214, 150, 50]);
    for (const r of [0.5, 0.64, 0.78]) put(0.22, 0.06, arc(0, 0.02, r, 0.018, 0.3, PI - 0.3, 14));
    M('metal', gold);
    put(0.4, 0.2, arc(0.16, 0.12, 0.44, 0.055, PI * 0.72, PI * 1.32, 10));
    put(0.4, 0.2, arc(-0.16, 0.12, 0.44, 0.055, -PI * 0.32, PI * 0.28, 10));
    put(0.42, 0.24, limb(-0.2, -0.32, 0.2, -0.32, 0.12, 0.12));
    put(0.42, 0.24, limb(-0.32, 0.4, 0.32, 0.4, 0.05, 0.05));
    put(0.42, 0.24, limb(0, -0.4, 0, -0.68, 0.08, 0.13));
    M('metal', silver);
    for (let i = -2; i < 3; i++) put(0.36, 0.05, limb(i * 0.075, -0.24, i * 0.085, 0.4, 0.013, 0.013));
    M('metal', copper);
    put(0.44, 0.2, ell(-0.36, 0.44, 0.075, 0.075, 8));
    put(0.44, 0.2, ell(0.36, 0.44, 0.075, 0.075, 8));
  }
  // small lamps above, on arms
  for (const k of [-1.3, 0, 1.3]) {
    const [u, v] = F.at(s + k, 1.3),
      [p, q] = F.at(s + k, 0);
    L.mat('steel', DARK);
    L.beam([p, q, Y + 3.25], [u, v, Y + 3.45], 0.035);
    L.mat('glow', [255, 214, 150]);
    L.box(u, v, 0.26, 0.14, Y + 3.3, Y + 3.42, 0, true);
  }
}

function december(L) {
  // garland in swags along the lip of the lower tier, with small lamps
  const P = edge(-0.1, false),
    lamp = [GOLD, RED, [60, 220, 110], [90, 130, 255]];
  let k = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / 2.6)) * 4;
    for (let j = 0; j < (l < 1 ? 1 : n); j++) {
      const m = l < 1 ? 1 : n,
        g = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 6.2 - (l < 1 ? 0 : 0.26 * Math.sin((((t * n) % 4) / 4) * PI))];
      L.mat('trim', k % 2 ? [30, 78, 40] : [40, 96, 48]);
      L.beam(g(j / m), g((j + 1) / m), 0.13);
      L.mat('glow', lamp[k++ % 4]);
      const [u, v, y] = g((j + 0.5) / m);
      L.box(u - (Math.abs(b[1] - a[1]) > 0.1 ? 0.14 : 0), v - (Math.abs(b[0] - a[0]) > 0.1 ? 0.14 : 0), 0.09, 0.09, y - 0.02, y + 0.07, 0, true);
    }
  }
  // tree of lights on the marquee
  const u = -2.5,
    v = 9,
    y = 7.25,
    H = 7.4;
  L.mat('trim', [22, 62, 34]);
  L.cyl(u, v, 0.9, y, y + 0.5, 10);
  for (let i = 0; i < 5; i++) {
    const t = i / 5;
    L.lathe(u, v, [[y + 0.5 + t * H, 1.55 * (1 - t) + 0.1], [y + 0.5 + (t + 0.27) * H, Math.max(0, 1.05 * (1 - t) - 0.2)]], 12);
  }
  for (let i = 0; i < 110; i++) {
    const t = Math.pow(i / 110, 1.25),
      a = i * 2.39996,
      r = 1.62 * (1 - t) + 0.08;
    L.mat('glow', i % 3 ? GOLD : lamp[(i / 3) % 4 | 0]);
    L.box(u + r * Math.cos(a), v + r * Math.sin(a), 0.1, 0.1, y + 0.55 + t * H, y + 0.66 + t * H, a, true);
  }
  L.mat('glow', [255, 226, 150]);
  const top = y + H + 0.95;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI,
      s = i % 2 ? 0.3 : 0.55;
    L.beam([u, v - s * Math.cos(a), top - s * Math.sin(a)], [u, v + s * Math.cos(a), top + s * Math.sin(a)], 0.05);
    L.beam([u - s * Math.cos(a), v, top - s * Math.sin(a)], [u + s * Math.cos(a), v, top + s * Math.sin(a)], 0.05);
  }
}

function lights(L) {
  const warm = [1, 0.7, 0.38],
    col = [
      [1, 0.13, 0.08],
      [0.16, 0.32, 1],
      [1, 0.6, 0.2],
    ];
  for (let v = 2, i = 0; v < N; v += 6, i++) {
    L.light(-2.8, v, 5.5, warm.map((c) => c * 0.75));
    L.light(-8.2, v + 1.5, 7.5, col[i % 3].map((c) => c * 0.85));
  }
  for (let u = 3, i = 1; u < E; u += 6, i++) {
    L.light(u, -1.8, 4.5, warm.map((c) => c * 0.75));
    L.light(u, -5.4, 6.5, col[i % 3].map((c) => c * 0.75));
  }
  L.light(-7, -4, 10, [1, 0.16, 0.1]);
  for (const s of [42, 54.3, 67.7, 82.5, 94.3]) L.light(s, -1.5, 4, warm.map((c) => c * 0.5));
  for (const s of [44, 52, 74, 90]) L.light(s, 62.5, 4, warm.map((c) => c * 0.4));
  for (const v of [1, 59.9]) L.bead(-3.2, v, 27.4);
}
