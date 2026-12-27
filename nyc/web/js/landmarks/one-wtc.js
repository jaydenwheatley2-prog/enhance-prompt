// One World Trade Center with 3, 4 and 7 World Trade Center. Outlines come from the map; heights are the published ones.
// Local axes: u runs along West Street to the north, v towards the Hudson. The origin is the middle of One WTC.
const OUT = {
  one: [[-1158.6, 319.2], [-1100.4, 289.4], [-1070.4, 347], [-1128.6, 377]],
  seven: [[-1049, 359], [-1004, 332.8], [-992, 395.2], [-1037, 421.6]],
  // 3 WTC: a podium on Greenwich Street, the full-height middle, and a lower slab on either side of it
  threePod: [[-984.8, 135.6], [-987.6, 137], [-985.8, 140.4], [-1018.2, 157], [-1033.2, 100.8], [-1011.8, 89.8], [-1004.8, 96]],
  threeMid: [[-989, 127], [-1004.8, 96], [-953.2, 71.2], [-937, 102.4]],
  threeS: [[-1008.4, 85.6], [-958.6, 60.4], [-953.2, 71.2], [-1004.8, 96], [-1008.2, 90], [-1006.6, 89.2]],
  threeN: [[-989, 127], [-937, 102.4], [-935, 116.4], [-980.6, 139.8], [-982.4, 136.2], [-984, 137]],
  // 4 WTC: a parallelogram below, a trapezoid above, notched at the sharp corners
  fourLow: [[-1040.2, 78.4], [-1054.4, 28.8], [-1050.2, 27.2], [-1053.2, 21.6], [-1003.4, -6.2], [-989.4, 45.2], [-993.6, 46.4], [-991.2, 50.6]],
  fourTop: [[-1014.6, 64], [-1054.4, 28.8], [-1050.2, 27.2], [-1053.2, 21.6], [-1003.4, -6.2], [-989.4, 45.2], [-993.6, 46.4], [-991.2, 50.6]],
  fourPod: [[-1029.4, 72.2], [-991.2, 50.6], [-993.6, 46.4], [-989.4, 45.2], [-1003.4, -6.2], [-994, -11.8], [-966, 44], [-1026.2, 78.2]],
};
const GLASS1 = [196, 218, 236],
  GLASS3 = [168, 192, 212],
  GLASS4 = [214, 224, 234],
  GLASS7 = [186, 210, 230],
  STEEL = [224, 230, 236];
const GY = 0.8; // metres above the sea; everything below is measured from here, so no wall starts below zero

landmark({
  name: 'One World Trade Center',
  at: [-1114.5, 333.1],
  yaw: 1.094,
  clear: [
    OUT.one,
    OUT.seven,
    [[-1035.5, 101], [-1010, 82], [-957, 58], [-932.5, 117], [-981, 142], [-1019, 159]],
    [[-1041, 80], [-1057.5, 22], [-1003, -8], [-994, -13.5], [-964, 44.5], [-1027, 80]],
  ],
  ground: GY,
  top: 545,
  look: 270,
  range: 2200,
  build(L) {
    one(L, false);
    seven(L, false);
    three(L, false);
    four(L, false);
  },
  far(L) {
    one(L, true);
    seven(L, true);
    three(L, true);
    four(L, true);
  },
});

// ---------- small helpers ----------
const mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
  dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// lowest and highest ground along the line a-b
function span(L, a, b, out = 0) {
  let lo = 1e9,
    hi = -1e9;
  const l = dist(a, b) || 1,
    n = Math.max(2, Math.ceil(l / 4));
  for (let i = 0; i <= n; i++) {
    const p = mid(a, b, i / n),
      g = L.ground(p[0] + ((b[1] - a[1]) / l) * out, p[1] - ((b[0] - a[0]) / l) * out);
    lo = Math.min(lo, g);
    hi = Math.max(hi, g);
  }
  return [lo, hi];
}
const under = (L, P) => Math.max(0.02, Math.min(...P.map((p, i) => span(L, p, P[(i + 1) % P.length])[0])) - 0.4);
// one wall, a to b left to right seen from outside. k shifts the window pattern so that no two sides are lit alike
function pane(L, a, b, y0, y1, k = 0) {
  const l = dist(a, b),
    u = k * l;
  if (l < 0.05) return;
  L.B.len = l;
  L.B.quad(L.p([...a, y0]), L.p([...b, y0]), L.p([...b, y1]), L.p([...a, y1]), u, u + l);
}
function walls(L, P, y0, y1, base, skip) {
  L.B.base = base;
  L.B.top = y1;
  P.forEach((p, i) => i !== skip && pane(L, p, P[(i + 1) % P.length], y0, y1, i));
}
const shrink = (P, d) => {
  const c = [0, 1].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length);
  return P.map((p) => mid(p, c, d / dist(p, c)));
};
// roof set down behind a parapet
function crown(L, P, y, top, rgb = [120, 126, 130]) {
  const Q = shrink(P, 0.6);
  L.mat('metal', STEEL);
  P.forEach((p, i) => {
    const j = (i + 1) % P.length;
    L.quad([...p, top], [...P[j], top], [...Q[j], top], [...Q[i], top]);
    L.quad([...Q[j], y], [...Q[i], y], [...Q[i], top], [...Q[j], top]);
  });
  L.mat('concrete', rgb).flat(Q, y, 'same');
}
// coordinates along a wall: s metres from a, d metres out from it
function along(L, a, b) {
  const l = dist(a, b),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l,
    at = (s, d) => [a[0] + x * s + y * d, a[1] + y * s - x * d];
  return {
    l,
    a,
    b,
    rot: Math.atan2(y, x),
    at,
    p: (s, d, h) => [...at(s, d), h],
    box(s, d, ls, ld, y0, y1) {
      L.box(...at(s, d), ls, ld, y0, y1, Math.atan2(y, x), true);
    },
  };
}
// a lit hall behind a clear glass front: stone walls, ceiling lights, cable-net glazing, revolving doors, a canopy
function hall(L, F, c, w, y0, y1, D, o = {}) {
  const s0 = c - w / 2,
    s1 = c + w / 2,
    p = F.p;
  L.mat('stone', o.stone || [226, 224, 218], { flood: 0.35 });
  L.quad(p(s0, -D, y0), p(s1, -D, y0), p(s1, -D, y1), p(s0, -D, y1));
  L.quad(p(s0, 0, y0), p(s0, -D, y0), p(s0, -D, y1), p(s0, 0, y1));
  L.quad(p(s1, -D, y0), p(s1, 0, y0), p(s1, 0, y1), p(s1, -D, y1));
  L.quad(p(s0, -D, y1), p(s1, -D, y1), p(s1, 0, y1), p(s0, 0, y1));
  L.mat('stone', [150, 148, 146], { flood: 0.2 });
  L.quad(p(s0, 0.6, y0), p(s1, 0.6, y0), p(s1, -D, y0), p(s0, -D, y0));
  L.mat('glow', [178, 160, 132]);
  const n = Math.max(2, Math.round(w / 5));
  for (let i = 0; i < n; i++) F.box(s0 + (w * (i + 0.5)) / n, -D / 2, 0.5, D * 0.7, y1 - 0.16, y1 - 0.04);
  F.box(c, -D + 0.12, w * 0.94, 0.08, y0 + 3.4, y0 + 3.55);
  L.mat('wood', [120, 88, 60]).mat('stone', [70, 72, 76]);
  F.box(c, -D + 1.7, Math.min(7, w * 0.4), 0.9, y0, y0 + 1.15);
  // glazing bars
  L.mat('metal', [196, 202, 208], { flood: 0.2, tint: 'cool' });
  const m = Math.max(4, Math.round(w / 2.6)),
    r = Math.max(2, Math.round((y1 - y0 - 3) / 2.8));
  for (let i = 0; i <= m; i++) L.beam(p(s0 + (w * i) / m, -0.25, y0), p(s0 + (w * i) / m, -0.25, y1), i % m ? 0.045 : 0.12);
  for (let i = 0; i <= r; i++) L.beam(p(s0, -0.25, y0 + 3 + ((y1 - y0 - 3) * i) / r), p(s1, -0.25, y0 + 3 + ((y1 - y0 - 3) * i) / r), i ? 0.04 : 0.1);
  // doors and canopy
  for (const s of w > 14 ? [c - 4.2, c, c + 4.2] : [c]) {
    const q = F.at(s, -0.3);
    L.cyl(...q, 1.25, y0 + 2.45, y0 + 2.95, 12);
    for (let k = 0; k < 6; k++) {
      const g = L.ring(...q, 1.2, 6)[k];
      L.beam([...g, y0], [...g, y0 + 2.5], 0.05);
    }
  }
  if (o.canopy !== false) {
    F.box(c, 1.3, Math.min(w, 15), 2.8, y0 + 3.3, y0 + 3.55);
    L.mat('glow', [170, 150, 120]);
    F.box(c, 1.3, Math.min(w, 15) - 1, 0.2, y0 + 3.24, y0 + 3.3);
  }
  const g = F.at(c, 4),
    h = F.at(c, -D / 2);
  L.light(...g, Math.max(9, w * 0.75), [0.9, 0.82, 0.66]).light(...h, w * 0.6, [1, 0.92, 0.78]);
}
// a landing with steps on three sides, down to whatever the ground is
function landing(L, F, c, w, y0) {
  const lo = span(L, F.at(c - w / 2 - 3, 0), F.at(c + w / 2 + 3, 0), 5)[0],
    n = Math.min(26, Math.ceil((y0 - lo) / 0.16) + 1);
  L.mat('stone', [168, 166, 162]);
  for (let i = 0; i < n; i++) F.box(c, (3.4 + i * 0.32) / 2, w + 1.5 + i * 0.64, 3.4 + i * 0.32, Math.max(0.02, y0 - (i + 1) * 0.16), y0 - i * 0.16 - 0.01);
}
// a wall with one big opening, in whatever material is set
function frontWall(L, F, lo, hi, c, w, y0, y1, base) {
  L.slab(
    F.a,
    F.b,
    0.4,
    [[0, lo], [F.l, lo], [F.l, hi], [0, hi]],
    [[[c - w / 2, y0], [c + w / 2, y0], [c + w / 2, y1], [c - w / 2, y1]]],
    { back: false, base, top: hi },
  );
}

// ---------- One World Trade Center ----------
function one(L, far) {
  const H = 30.5,
    F = 4.3,
    P = F + 57,
    T = F + 417,
    C = [[-H, -H], [H, -H], [H, H], [-H, H]],
    M = [[0, -H], [H, 0], [0, H], [-H, 0]],
    B = L.B;
  // the shaft: four triangles standing on the base and four hanging from the turned square, each mapped flat so floors stay level
  L.facade('glass', GLASS1, { seed: 55 });
  B.base = F;
  B.top = T;
  const q = (a, b, c, d, u0, u1) => B.quad(L.p(a), L.p(b), L.p(c), L.p(d), u0, u1);
  for (let i = 0; i < 4; i++) {
    const a = [...C[i], P],
      b = [...C[(i + 1) % 4], P],
      t = [...M[i], T],
      t2 = [...M[(i + 1) % 4], T],
      m = [...mid(a, b), P],
      n = [...mid(t, t2), T];
    let l = dist(a, b),
      u = i * l;
    B.len = l;
    q(a, m, t, a, u, u + l / 2);
    q(m, b, b, t, u + l / 2, u + l);
    l = dist(t, t2);
    u = (i + 5) * l;
    B.len = l;
    q(t, b, n, t, u, u + l / 2);
    q(b, t2, t2, n, u + l / 2, u + l);
  }
  // stainless edges
  L.mat('metal', [236, 241, 246], { flood: 0.14, tint: 'cool' });
  const e = far ? 0.62 : 0.4;
  for (let i = 0; i < 4; i++) {
    const c = [...C[(i + 1) % 4], P];
    L.beam(c, [...M[i], T], e).beam(c, [...M[(i + 1) % 4], T], e);
    L.beam([...M[i], T], [...M[(i + 1) % 4], T], e + 0.1);
    L.beam([...C[i], P], c, 0.55);
  }
  podium(L, C, F, P, far);
  // parapet inside and the roof behind it
  const R = M.map(([u, v]) => [u * 0.965, v * 0.965]);
  L.mat('metal', [150, 160, 170], { flood: 0.25, tint: 'cool' });
  R.forEach((p, i) => {
    const r = R[(i + 1) % 4];
    L.quad([...r, T - 10], [...p, T - 10], [...p, T], [...r, T]);
    L.quad([...M[i], T + 0.02], [...M[(i + 1) % 4], T + 0.02], [...r, T + 0.02], [...p, T + 0.02]);
  });
  L.mat('concrete', [120, 124, 128]).flat(R, T - 10, 'same');
  spire(L, T, F + 541.3, far);
}
function podium(L, C, F, P, far) {
  const lo = under(L, C);
  if (far) {
    L.mat('metal', [172, 188, 202], { flood: 0.4, tint: 'cool' });
    C.forEach((c, i) => L.quad([...c, lo], [...C[(i + 1) % 4], lo], [...C[(i + 1) % 4], P], [...c, P]));
    return;
  }
  const ROW = 4.06,
    N = 70;
  for (let i = 0; i < 4; i++) {
    const S = along(L, C[i], C[(i + 1) % 4]),
      c = S.l / 2,
      w = 18,
      y0 = span(L, S.at(c - 10, 0), S.at(c + 10, 0), 3)[1] + 0.15,
      y1 = Math.min(F + 21, y0 + 20),
      low = span(L, C[i], C[(i + 1) % 4], 1)[0];
    // steel slats behind the fins
    L.mat('metal', [112, 124, 136], { flood: 0.45, tint: 'cool' });
    frontWall(L, S, lo, P, c, w, y0, y1, F);
    L.mat('metal', [176, 184, 192], { flood: 0.3, tint: 'cool' });
    // 13 rows of glass fins, 4 m tall and 60 cm deep, each turned a little differently so the wall ripples
    L.mat('metal', [206, 222, 234], { flood: 0.5, tint: 'cool' });
    for (let r = -1; r < 13; r++) {
      const a = F + 3.9 + r * ROW,
        b = a + ROW - 0.12;
      if (a < low - 0.5) continue;
      for (let k = 0; k < N; k++) {
        const s = ((k + 0.5) / N) * S.l;
        if (Math.abs(s - c) < w / 2 + 0.5 && a < y1 + 0.3) continue;
        const g = 0.62 * Math.sin(k * 0.19 + r * 0.55 + i) * Math.cos(r * 0.42 - k * 0.05),
          x = Math.sin(g) * 0.61,
          d = Math.cos(g) * 0.61,
          A = S.p(s, 0.1, a),
          D = S.p(s + x, 0.1 + d, a),
          E2 = S.p(s + x, 0.1 + d, b),
          G = S.p(s, 0.1, b);
        L.quad(A, D, E2, G);
        L.quad(D, A, G, E2);
      }
    }
    // stone foot, door surround, hall
    L.mat('metal', STEEL, { flood: 0.3, tint: 'cool' });
    for (const s of [c - w / 2 - 0.3, c + w / 2 + 0.3]) S.box(s, 0.35, 0.6, 0.9, y0 - 0.5, y1 + 0.6);
    S.box(c, 0.35, w, 0.9, y1, y1 + 0.6);
    hall(L, S, c, w, y0, y1, 8);
    landing(L, S, c, w, y0);
    if (i === 2) {
      const s = 'ONE WORLD TRADE CENTER',
        h = 0.62;
      L.mat('metal', STEEL, { flood: 1, tint: 'cool' });
      L.text(s, S.p(c - L.textWidth(s, h) / 2, 2.76, y0 + 3.62), S.rot, h, 0.045);
    }
    // bollards
    L.mat('steel', [176, 180, 184]);
    for (let k = 0; k < 16; k++) {
      const p = S.at(((k + 0.5) / 16) * S.l, 15);
      L.cyl(...p, 0.14, Math.max(0.02, L.ground(...p) - 0.3), L.ground(...p) + 0.95, 6);
    }
  }
}
// three-level ring for antennas, and the stayed mast that brings the tower to 1,776 feet
function spire(L, T, top, far) {
  const mast = [
    [T - 10, 3.1],
    [T + 14, 2.9],
    [T + 14.1, 2.35],
    [T + 40, 2.1],
    [T + 40.1, 1.75],
    [T + 62, 1.6],
    [T + 62.1, 1.3],
    [T + 82, 1.15],
    [T + 82.1, 0.9],
    [T + 101, 0.75],
    [T + 101.1, 0.55],
    [top - 4, 0.4],
  ];
  if (far) {
    L.mat('metal', [226, 232, 238], { flood: 1, tint: 'cool' });
    L.lathe(0, 0, [[T - 10, 3.2], [T + 40, 2.7], [T + 82, 1.8], [top - 4, 1]], 6);
    L.mat('metal', [170, 178, 186], { flood: 0.5, tint: 'cool' });
    L.lathe(0, 0, [[T + 3, 18], [T + 3, 21.6], [T + 15, 21.6], [T + 15, 18]], 16);
    for (let k = 0; k < 8; k++) L.beam([Math.cos(k * 0.7854) * 20, Math.sin(k * 0.7854) * 20, T + 15], [0, 0, T + 62], 0.14);
    L.mat('glow', [255, 255, 255]);
    L.lathe(0, 0, [[top - 4, 1.3], [top - 0.4, 1.3], [top, 0]], 6);
    L.bead(0, 0, top - 2);
    return;
  }
  L.mat('metal', [230, 236, 242], { flood: 1, tint: 'cool' });
  L.lathe(0, 0, mast, 12);
  // working platforms and antenna sleeves up the mast
  for (let y = T + 18, k = 0; y < top - 9; y += 5.6, k++) {
    const r = mast.reduce((m, [h, w]) => (h <= y ? w : m), 3);
    L.mat('metal', [198, 206, 214], { flood: 0.9, tint: 'cool' });
    L.lathe(0, 0, [[y, r], [y, r + 0.75], [y + 0.28, r + 0.75], [y + 0.28, r]], 12, { smooth: false });
    if (k % 2 === 0)
      for (let j = 0; j < 4; j++) {
        const a = j * 1.5708 + k * 0.4;
        L.beam([Math.cos(a) * (r + 0.6), Math.sin(a) * (r + 0.6), y], [Math.cos(a) * (r + 0.6), Math.sin(a) * (r + 0.6), y + 4.4], 0.09);
      }
  }
  // the ring: lattice drums at 17.6 m and 21.6 m
  const N = 24,
    at = (k, r, y) => [Math.cos((k / N) * 6.28319) * r, Math.sin((k / N) * 6.28319) * r, y];
  L.mat('metal', [190, 198, 206], { flood: 0.55, tint: 'cool' });
  for (const y of [T + 3, T + 7, T + 11, T + 15]) {
    for (let k = 0; k < N; k++) {
      L.beam(at(k, 21.6, y), at(k + 1, 21.6, y), 0.2);
      L.beam(at(k, 17.6, y), at(k + 1, 17.6, y), 0.16);
      L.beam(at(k, 17.6, y), at(k, 21.6, y), 0.1);
    }
  }
  for (let k = 0; k < N; k++) {
    L.beam(at(k, 21.6, T + 3), at(k, 21.6, T + 15), 0.14);
    L.beam(at(k, 17.6, T + 3), at(k, 17.6, T + 15), 0.12);
    for (let j = 0; j < 3; j++) L.beam(at(k + (j % 2), 21.6, T + 3 + j * 4), at(k + 1 - (j % 2), 21.6, T + 7 + j * 4), 0.08);
  }
  L.mat('concrete', [150, 154, 158]);
  for (const y of [T + 3.1, T + 7.1, T + 11.1])
    for (let k = 0; k < N; k++) {
      L.quad(at(k, 17.7, y), at(k, 21.5, y), at(k + 1, 21.5, y), at(k + 1, 17.7, y));
      L.quad(at(k + 1, 17.7, y - 0.1), at(k + 1, 21.5, y - 0.1), at(k, 21.5, y - 0.1), at(k, 17.7, y - 0.1));
    }
  for (let k = 0; k < 8; k++) {
    // legs, spokes and stays
    const g = k * 3;
    L.mat('metal', [190, 198, 206], { flood: 0.4, tint: 'cool' });
    L.beam(at(g, 16, T - 10), at(g, 17.6, T + 3), 0.3);
    L.beam(at(g, 17.6, T + 7), at(g, 2.6, T + 7), 0.22);
    L.mat('cable', [205, 210, 216]);
    L.rod(at(g, 19.6, T + 15), at(g, 1.5, T + 62), 0.13, 5);
  }
  // microwave dishes
  L.mat('metal', [236, 238, 240], { flood: 0.4, tint: 'cool' });
  for (const k of [2, 5, 9, 14, 17, 21]) {
    const a = at(k, 21.8, T + 9 + (k % 3) * 2),
      b = at(k, 22.5, T + 9 + (k % 3) * 2);
    L.rod(a, b, 0.7, 10, 1).rod(b, a, 1, 10, 0.7);
  }
  // plant on the roof
  L.mat('metal', [140, 148, 156]);
  for (const [u, v, a, b, h] of [[11, 0, 6, 10, 5], [-11, 3, 6, 8, 4], [2, 12, 9, 5, 4.5], [-1, -12, 10, 5, 5.5]]) L.box(u, v, a, b, T - 10, T - 10 + h, 0.7854);
  // the beacon
  L.mat('glow', [255, 255, 255]);
  L.lathe(0, 0, [[top - 4, 0.75], [top - 0.9, 0.75], [top, 0]], 10);
  for (const y of [T + 40.2, T + 62.2, T + 82.2, T + 101.2]) L.mat('glow', [150, 175, 205]).cyl(0, 0, 1.95 - (y - T) * 0.011, y, y + 0.3, 12);
  L.bead(0, 0, top - 2).bead(0, 0, top - 1);
}

// ---------- 7 World Trade Center ----------
function seven(L, far) {
  const P = OUT.seven.map((p) => L.local(p)),
    F = 2.5,
    Y = F + 30,
    T = F + 226,
    lo = under(L, P);
  L.facade('glass', GLASS7, { seed: 34 });
  walls(L, P, Y, T, F);
  if (far) {
    L.mat('metal', [168, 180, 194], { flood: 0.8, tint: 'blue' });
    walls(L, P, lo, Y, F);
    L.mat('concrete', [120, 126, 130]).flat(P, T - 0.5, 'same');
    return;
  }
  crown(L, P, T - 4, T);
  L.mat('metal', [150, 158, 166]).prism([[-1013.6, 383.4], [-1013.2, 394.6], [-1028, 397.6], [-1030.2, 386.8]].map((p) => L.local(p)), T - 4, T + 2.5, { roof: 'same' });
  L.box(...L.local([-1018, 362]), 16, 12, T - 4, T - 0.6, -0.5);
  // the base hides an electricity substation behind a screen of steel prisms, lit blue at night
  for (let i = 0; i < 4; i++) {
    const S = along(L, P[i], P[(i + 1) % 4]),
      door = i === 1,
      c = S.l * 0.5,
      w = 40,
      y0 = span(L, S.at(c - w / 2, 0), S.at(c + w / 2, 0), 2)[1] + 0.15,
      y1 = y0 + 13.5;
    L.mat('metal', [150, 164, 182], { flood: 0.75, tint: 'blue' });
    if (door) frontWall(L, S, lo, Y, c, w, y0, y1, F);
    else pane(L, P[i], P[(i + 1) % 4], lo, Y);
    const n = Math.round(S.l / 1.55);
    L.mat('metal', [206, 214, 224], { flood: 0.6, tint: 'blue' });
    for (let k = 0; k <= n; k++) {
      const s = (k / n) * S.l;
      const bot = door && Math.abs(s - c) < w / 2 + 0.3 ? y1 + 0.4 : lo;
      L.beam(S.p(s, 0.12, bot), S.p(s, 0.12, Y), 0.1);
    }
    L.mat('metal', STEEL, { flood: 0.3, tint: 'cool' });
    for (const y of [Y, F + 16.5]) L.beam(S.p(0, 0.15, y), S.p(S.l, 0.15, y), 0.22);
    if (door) {
      hall(L, S, c, w, y0, y1, 9);
      landing(L, S, c, w, y0);
      const s = '7 WORLD TRADE CENTER',
        h = 0.7;
      L.mat('metal', STEEL, { flood: 1, tint: 'cool' });
      L.text(s, S.p(c - L.textWidth(s, h) / 2, 2.76, y0 + 3.62), S.rot, h, 0.05);
      // words of light scrolling along the lobby wall
      L.mat('glow', [120, 140, 170]);
      for (let k = 0; k < 26; k++) S.box(c - 18 + k * 1.42, -8.7, 0.5 + ((k * 7) % 5) * 0.17, 0.06, y0 + 6, y0 + 7.1);
    }
  }
}

// ---------- 3 World Trade Center ----------
// steel load-sharing frame on the outside of the glass: a post up the middle and Ks reaching to the corners
function braces(L, a, b, y0, y1, n, r) {
  const S = along(L, a, b),
    d = r + 0.2,
    h = (y1 - y0) / n,
    c = S.l / 2;
  L.beam(S.p(c, d, y0), S.p(c, d, y1), r);
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h;
    for (const s of [0, S.l]) L.beam(S.p(s, d, y), S.p(c, d, y + h / 2), r).beam(S.p(c, d, y + h / 2), S.p(s, d, y + h), r);
    L.beam(S.p(0, d, y + h), S.p(S.l, d, y + h), r * 0.7);
  }
}
function three(L, far) {
  const loc = (P) => P.map((p) => L.local(p)),
    A = loc(OUT.threeMid),
    S = loc(OUT.threeS),
    N = loc(OUT.threeN),
    D = loc(OUT.threePod),
    F = 6.7,
    T = F + 329,
    yS = F + 221,
    yN = F + 285,
    yP = F + 76,
    lo = Math.min(under(L, A), under(L, S), under(L, N), under(L, D));
  L.facade('glass', GLASS3, { seed: 27 });
  walls(L, A, lo, T, lo);
  walls(L, S, lo, yS, lo);
  walls(L, N, lo, yN, lo);
  if (far) {
    walls(L, D, lo, yP, lo);
    L.mat('concrete', [122, 128, 132]);
    for (const [P, y] of [[A, T], [S, yS], [N, yN], [D, yP]]) L.flat(P, y - 0.4, 'same');
    L.mat('metal', STEEL, { flood: 0.3, tint: 'cool' });
    braces(L, A[0], A[1], yP, T, 7, 0.7);
    braces(L, A[2], A[3], yP, T, 7, 0.7);
    return;
  }
  // the podium's long glass front on Greenwich Street, with the lobby in it
  const G = along(L, D[3], D[4]),
    c = G.l * 0.5,
    y0 = span(L, G.at(c - 14, 0), G.at(c + 14, 0), 2)[1] + 0.15;
  walls(L, D, lo, yP, lo, 3);
  frontWall(L, G, lo, yP, c, 28, y0, y0 + 14, lo);
  hall(L, G, c, 28, y0, y0 + 14, 9);
  landing(L, G, c, 28, y0);
  // shops towards Church Street
  const E2 = along(L, A[2], A[3]),
    yE = span(L, A[2], A[3], 2)[1] + 0.15;
  L.mat('metal', STEEL, { flood: 0.25, tint: 'cool' });
  E2.box(E2.l / 2, 1.5, E2.l - 2, 3, yE + 5.4, yE + 5.8);
  for (let k = 0; k <= 8; k++) E2.box(1.5 + (k / 8) * (E2.l - 3), 0.25, 0.3, 0.5, lo, yE + 5.4);
  L.mat('glow', [150, 128, 96]);
  for (let k = 0; k < 8; k++) E2.box(1.5 + ((k + 0.5) / 8) * (E2.l - 3), 0.1, 3.2, 0.1, yE + 0.5, yE + 4.6);
  L.light(...E2.at(E2.l / 2, 5), 16, [0.9, 0.78, 0.55]);
  // roofs, and terraces on floors 17, 60 and 76
  crown(L, D, yP - 1.2, yP, [168, 164, 154]);
  crown(L, S, yS - 1.2, yS, [168, 164, 154]);
  crown(L, N, yN - 1.2, yN, [168, 164, 154]);
  crown(L, A, T - 5, T);
  L.mat('metal', [146, 154, 162]);
  L.prism(shrink(A, 8), T - 5, T - 0.8, { roof: 'same' });
  L.mat('stone', [74, 104, 60]);
  for (let k = 0; k < 9; k++) G.box(5 + k * 6, -3, 3.6, 1.3, yP - 1.2, yP - 0.1 + (k % 3) * 0.35);
  // stainless frame
  L.mat('metal', STEEL, { flood: 0.32, tint: 'cool' });
  braces(L, A[0], A[1], yP, T, 7, 0.5);
  braces(L, A[2], A[3], yP, T, 7, 0.5);
  braces(L, A[2], A[3], yE + 5.8, yP, 2, 0.5);
  for (const [P, i, y] of [[S, 0, yS], [S, 5, yS], [N, 2, yN]]) L.beam([...P[i], yP], [...P[i], y], 0.16);
}

// ---------- 4 World Trade Center ----------
function four(L, far) {
  const loc = (P) => P.map((p) => L.local(p)),
    A = loc(OUT.fourLow),
    U = loc(OUT.fourTop),
    D = loc(OUT.fourPod),
    F = 5.6,
    T = F + 298,
    Y = F + 221,
    yP = F + 25,
    lo = Math.min(under(L, A), under(L, D));
  L.facade('glass', GLASS4, { seed: 101 });
  walls(L, U, Y, T, lo);
  walls(L, A, far ? lo : yP, Y, lo);
  if (far) {
    walls(L, D, lo, yP, lo);
    L.mat('concrete', [128, 134, 138]);
    for (const [P, y] of [[A, Y], [U, T], [D, yP]]) L.flat(P, y - 0.4, 'same');
    return;
  }
  walls(L, A, lo, yP, lo, 0);
  walls(L, D, lo, yP, lo, 6);
  // the lobby looks at the memorial
  const G = along(L, A[0], A[1]),
    c = G.l / 2,
    y0 = span(L, G.at(c - 16, 0), G.at(c + 16, 0), 2)[1] + 0.15;
  frontWall(L, G, lo, yP, c, 32, y0, y0 + 14, lo);
  hall(L, G, c, 32, y0, y0 + 14, 9, { stone: [84, 86, 90] });
  landing(L, G, c, 32, y0);
  const E2 = along(L, D[6], D[7]),
    H = along(L, D[5], D[6]),
    yE = span(L, H.at(H.l / 2 - 9, 0), H.at(H.l / 2 + 9, 0), 2)[1] + 0.15;
  L.facade('glass', GLASS4, { seed: 101 });
  pane(L, D[6], D[7], lo, yP, 6);
  L.mat('metal', STEEL, { flood: 0.25, tint: 'cool' });
  for (const S of [E2, H]) S.box(S.l / 2, 1.1, S.l - 3, 2.2, yE + 5.2, yE + 5.5);
  L.mat('glow', [150, 130, 100]);
  for (let k = 0; k < 10; k++) H.box(4 + ((k + 0.5) / 10) * (H.l - 8), 0.08, 4, 0.08, yE + 0.4, yE + 4.7);
  L.light(...H.at(H.l / 2, 5), 20, [0.9, 0.8, 0.6]);
  // roofs: the step where the parallelogram turns into a trapezoid, and the top
  crown(L, D, yP - 1, yP);
  crown(L, [A[0], A[1], U[0]], Y - 1.2, Y, [150, 152, 150]);
  crown(L, U, T - 5, T);
  L.mat('metal', [150, 158, 166]).prism(shrink(U, 9), T - 5, T - 0.8, { roof: 'same' });
}
