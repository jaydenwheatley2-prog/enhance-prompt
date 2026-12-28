// Lincoln Center's main plaza (Metropolitan Opera House, David H. Koch Theater, David Geffen Hall, the fountain) and,
// five blocks south, Columbus Circle (the column, the Maine Monument, the Deutsche Bank Center towers).
// Local axes: the origin is the plaza fountain, u runs from the Met's front towards Columbus Avenue, v towards 65th Street.
// The floor is set at 20 m above the sea, below all of the site, so every height here is positive.
const CC = [1528.5, 6448.7]; // Columbus Circle, middle of the column
const TRAV = [214, 204, 184]; // travertine
const around = ([x, n], r) => Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(i * 0.7854), n + r * Math.sin(i * 0.7854)]);
const polar = (deg, r) => [CC[0] + r * Math.cos((deg * Math.PI) / 180), CC[1] + r * Math.sin((deg * Math.PI) / 180)];
const sweep = (d0, d1, r, n) => Array.from({ length: n + 1 }, (_, i) => polar(d0 + ((d1 - d0) * i) / n, r));

// Deutsche Bank Center, from the map outlines. G is the pavement there.
const G = 3.9;
const NET = [[1457.6, 6472.8], [1471, 6496.4]], // foot of the cable-net wall, on the axis of 59th Street
  BACK = [[1447.2, 6478.7], [1460.6, 6502.3]];
const ARC_S = sweep(219.9, 163, 65, 11),
  ARC_N = sweep(138.6, 126, 67, 3);
const PODIUM = [[1356, 6463.6], [1480.6, 6395.4], [1482.8, 6398.8], ...ARC_S, NET[0], BACK[0], BACK[1], NET[1], ...ARC_N, [1489, 6537], [1427.8, 6571.6], [1422.8, 6562.4], [1410.6, 6565], [1367, 6487], [1368.6, 6486]];
const LOW = [[1422.8, 6562.4], [1427.8, 6571.6], [1413.2, 6579.8], [1350.4, 6466.8], [1356, 6463.6], [1368.6, 6486], [1367, 6487], [1410.6, 6565], [1417.8, 6561], [1419.4, 6564.4]]; // the service side
const UPPER = [
  [[[1459.2, 6410.4], ...sweep(216, 163.5, 68, 10), NET[0], BACK[0], [1440.6, 6476.2], [1441.6, 6471.2], [1447.8, 6438]], 41],
  [[BACK[1], NET[1], ...sweep(138, 127, 70, 3), [1486, 6534], [1454.6, 6511.6]], 41],
  [[[1365, 6477], [1358.8, 6466], [1459.2, 6410.4], [1449, 6438.2], [1449.2, 6430.6]], 54],
  [[[1395.2, 6537.8], [1382.2, 6514.2], [1413.8, 6497], [1435.6, 6484.6], [1447.4, 6508.4], [1413.6, 6527.4]], 55],
  [[[1454.6, 6511.6], [1484.6, 6533.2], [1425, 6566.4], [1422.8, 6562.4], [1438.8, 6554], [1474.6, 6534.2]], 80],
  [[[1449.2, 6430.6], [1441.6, 6471.2], [1440.6, 6471.2], [1441.4, 6441.4], [1420, 6453.2], [1419.6, 6458.4], [1369.6, 6485.4], [1365, 6477]], 105],
  [[[1413, 6563.6], [1410.6, 6565], [1395.2, 6537.8], [1413.6, 6527.4]], 105],
  [[[1438.8, 6554], [1439.8, 6520.6], [1437, 6520.4], [1437, 6514.2], [1449.4, 6507.4], [1474.6, 6534.2]], 105],
  [[[1414.8, 6461.2], [1413.8, 6497], [1382.2, 6514.2], [1367, 6487]], 125],
  [[[1419.6, 6458.4], [1420, 6453.2], [1441.4, 6441.4], [1440.6, 6476.2], [1438, 6477.4], [1438.2, 6447.8]], 191],
  [[[1437, 6520.4], [1439.8, 6520.6], [1438.8, 6554], [1419.4, 6564.4], [1417.8, 6561], [1436, 6550.8]], 191],
];
const CORES = [
  [[1414.8, 6461.2], [1438.2, 6447.8], [1438, 6483.4], [1413.8, 6497]],
  [[1413.6, 6527.4], [1437, 6514.2], [1436, 6550.8], [1413, 6563.6]],
];

landmark({
  name: 'Lincoln Center and Columbus Circle',
  at: [1402, 6920],
  yaw: -0.508,
  ground: 20,
  top: 229,
  range: 1700,
  clear: [
    [[1219.4, 6989.8], [1272.4, 6961.2], [1339.4, 6924], [1364.8, 6969.6], [1297, 7007.4], [1244.8, 7036.2]], // the Met
    [[1363.8, 6911], [1325.2, 6841.6], [1377, 6813], [1415.6, 6882.4]], // Koch
    [[1427, 7025.2], [1388.6, 6956.2], [1440.8, 6927.8], [1479, 6996.4]], // Geffen
    [[1350.4, 6466.8], [1480.6, 6395.4], [1482.8, 6398.8], [1474.8, 6404], [1478.4, 6406.8], [1470.2, 6420.2], [1464.6, 6436.4], [1463.8, 6454.8], [1466, 6468.6], [1478, 6493], [1489.2, 6503.4], [1489, 6537], [1413.2, 6579.8]], // the twin towers
    around(CC, 4), // the map's block for the Columbus column
  ],
  build(L) {
    plaza(L);
    met(L);
    geffen(L);
    koch(L);
    towers(L);
    podium(L);
    circle(L);
    column(L);
    maine(L);
  },
  far(L) {
    towers(L, true);
    L.facade('glass', [84, 90, 98]).prism(PODIUM.map((p) => L.local(p)), 0, G + 35, { base: 0 });
    L.mat('stone', TRAV);
    L.box(-68, -0.9, 23, 52.2, 1, 31.6).box(-133, -0.9, 121, 52, 0, 25).box(-153.8, -1.6, 43.5, 32.7, 25, 40);
    L.box(0.5, 64.8, 59.4, 78.7, 1, 26.6).box(0.6, -66.1, 59.2, 79.6, 1, 27);
    const c = L.local(CC);
    L.cyl(...c, 1.4, 3, 10, 6).cyl(...c, 0.7, 10, 24, 6);
  },
});

// ---------- small helpers ----------
// thin sheets that can be seen from both sides
const sheet = (L, a, b, c, d) => (d ? L.quad(a, b, c, d).quad(d, c, b, a) : L.tri(a, b, c).tri(c, b, a));
const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
// a curved band round (u, v) from radius r0 to r1; y0 and y1 are heights or functions of a point
function band(L, [u, v], r0, r1, a0, a1, y0, y1, n, o = {}) {
  const h = (y, p) => (typeof y === 'function' ? y(p) : y),
    P = (r, a) => [u + Math.cos(a) * r, v + Math.sin(a) * r];
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n,
      b = a0 + ((a1 - a0) * (i + 1)) / n,
      [p, q, s, t] = [P(r0, a), P(r1, a), P(r1, b), P(r0, b)],
      lo = (k) => [...k, h(y0, k)],
      hi = (k) => [...k, h(y1, k)];
    L.quad(hi(p), hi(q), hi(s), hi(t));
    if (o.flat) continue;
    L.quad(lo(q), lo(s), hi(s), hi(q));
    L.quad(lo(t), lo(p), hi(p), hi(t));
    if (o.under) L.quad(lo(p), lo(t), lo(s), lo(q));
    if (o.ends && !i) L.quad(lo(p), lo(q), hi(q), hi(p));
    if (o.ends && i === n - 1) L.quad(lo(s), lo(t), hi(t), hi(s));
  }
}
// a flat strip of paving laid on the real ground from a to b
function inlay(L, a, b, w, lift = 0.05) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round(l / 4)),
    dx = ((b[0] - a[0]) / l) * (w / 2),
    dy = ((b[1] - a[1]) / l) * (w / 2),
    P = (t, s) => {
      const p = [a[0] + (b[0] - a[0]) * t - dy * s, a[1] + (b[1] - a[1]) * t + dx * s];
      return [...p, L.ground(...p) + lift];
    };
  for (let i = 0; i < n; i++) L.quad(P(i / n, -1), P((i + 1) / n, -1), P((i + 1) / n, 1), P(i / n, 1));
}
// a jet of water: a thin stream that swells into a ragged head, with drops breaking away
function jet(L, u, v, y, h, r) {
  L.lathe(u, v, [[y, r * 0.4], [y + h * 0.6, r * 0.6], [y + h * 0.88, r], [y + h * 0.96, r * 0.7], [y + h, r * 0.1]], 5);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + u * 3 + v,
      d = r * (1.3 + 0.6 * (i % 3)),
      z = y + h * (0.62 + 0.38 * ((i * 0.618) % 1)),
      s = 0.03 + r * 0.32,
      p = [u + Math.cos(a) * d, v + Math.sin(a) * d];
    sheet(L, [p[0] - s, p[1], z], [p[0], p[1] + s, z - s], [p[0], p[1], z + s * 2.6]);
  }
}
// a standing figure h metres tall, facing local heading d; up: one arm raised
function figure(L, [u, v], y, h, d, o = {}) {
  const k = h / 1.8,
    c = Math.cos(d),
    s = Math.sin(d),
    P = (f, l, z) => [u + (c * f - s * l) * k, v + (s * f + c * l) * k, y + z * k],
    n = o.n || 8;
  if (o.robe) L.lathe(u, v, [[y, 0.34 * k], [y + 0.5 * k, 0.25 * k], [y + 0.95 * k, 0.17 * k]], n);
  else L.rod(P(0.04, 0.1, 0), P(0, 0.08, 0.9), 0.085 * k, 5, 0.11 * k).rod(P(-0.04, -0.1, 0), P(0, -0.08, 0.9), 0.085 * k, 5, 0.11 * k);
  L.lathe(u, v, [[y + 0.8 * k, 0.21 * k], [y + 1 * k, 0.17 * k], [y + 1.35 * k, 0.23 * k], [y + 1.48 * k, 0.14 * k], [y + 1.54 * k, 0.06 * k]], n);
  L.ball(u, v, y + 1.67 * k, 0.12 * k, n);
  if (o.cloak) sheet(L, P(-0.2, -0.3, 0.1), P(-0.2, 0.3, 0.1), P(-0.12, 0.22, 1.45), P(-0.12, -0.22, 1.45));
  L.rod(P(0, 0.22, 1.4), o.up ? P(0.25, 0.42, 1.95) : P(0.12, 0.3, 0.9), 0.07 * k, 5, 0.045 * k);
  L.rod(P(0, -0.22, 1.4), o.both ? P(0.25, -0.42, 1.95) : P(0.3, -0.28, 1), 0.07 * k, 5, 0.045 * k);
}

// ---------- the plaza ----------
function plaza(L) {
  // radial paving: light stone lines out of the fountain, crossed by rings
  const U0 = -53,
    U1 = 34,
    V0 = -24.6,
    V1 = 23.8,
    hit = (a) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      return Math.min(c > 0 ? U1 / c : c < 0 ? U0 / c : 1e9, s > 0 ? V1 / s : s < 0 ? V0 / s : 1e9);
    };
  const N = 32;
  L.mat('concrete', [206, 198, 182]);
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * 6.28319,
      R = hit(a),
      c = Math.cos(a),
      s = Math.sin(a);
    inlay(L, [c * 7.4, s * 7.4], [c * R, s * R], 0.5);
  }
  for (const r of [7.4, 12, 17.5, 23.4]) band(L, [0, 0], r - 0.3, r + 0.3, 0, 6.28319, 0, (p) => L.ground(...p) + 0.08, 48, { flat: true });
  for (const r of [31, 39, 47])
    for (const m of [0, Math.PI]) {
      if (!m && r > U1) continue;
      const w = Math.asin(23.7 / r);
      band(L, [0, 0], r - 0.3, r + 0.3, m - w, m + w, 0, (p) => L.ground(...p) + 0.08, 14, { flat: true });
    }
  for (const [a, b] of [[[U0, V0], [U1, V0]], [[U1, V0], [U1, V1]], [[U1, V1], [U0, V1]], [[U0, V1], [U0, V0]]]) inlay(L, a, b, 0.7, 0.11);

  // the Revson Fountain: a floating ring of black granite to sit on, and rings of jets
  const g = L.ground(0, 0) + 0.1;
  L.mat('stone', [44, 44, 48]);
  L.lathe(0, 0, [[g - 0.4, 5.2], [g + 0.12, 5.2]], 40);
  L.lathe(0, 0, [[g + 0.12, 5.2], [g + 0.13, 5.95], [g + 0.5, 5.95], [g + 0.52, 5.9], [g + 0.52, 4.95], [g + 0.2, 4.9]], 40, { smooth: false });
  L.mat('metal', [38, 58, 68], { flood: 0.5, tint: 'cool' });
  L.flat(L.ring(0, 0, 4.92, 40), g + 0.34, 'same');
  L.mat('glow', [158, 168, 178]);
  for (const [r, n, h, w, p] of [[4.3, 54, 1.4, 0.05, 0], [3.2, 38, 3, 0.06, 0.1], [2, 24, 5.2, 0.07, 0], [0.9, 10, 7.8, 0.09, 0.2]])
    for (let i = 0; i < n; i++) {
      const a = p + (i / n) * 6.28319;
      jet(L, Math.cos(a) * r, Math.sin(a) * r, g + 0.34, h * (0.94 + 0.12 * ((i * 7) % 5) * 0.25), w);
    }
  jet(L, 0, 0, g + 0.34, 9.6, 0.13);
  L.mat('concrete', [150, 170, 182], { flood: 0.7, tint: 'cool' });
  for (const [r, w] of [[4.3, 0.2], [3.2, 0.26], [2, 0.34], [0.9, 0.6]]) band(L, [0, 0], r - w, r + w, 0, 6.28319, 0, g + 0.37, 32, { flat: true }); // foam
  L.light(0, 0, 15, [0.75, 0.85, 1]);
  L.bead(0, 0, g + 5);
  for (const u of [-40, -20, 20]) L.light(u, -20, 11, [0.7, 0.55, 0.36]).light(u, 19, 11, [0.7, 0.55, 0.36]);

  // the two glass canopies at the Columbus Avenue steps
  for (const v of [-17, 16]) {
    const y = L.ground(40, v);
    L.mat('steel', [186, 192, 196]);
    for (const u of [35, 40, 45]) L.rod([u, v - 1.2, y - 0.2], [u, v - 1.2, y + 3.05], 0.07, 6);
    L.mat('metal', [168, 186, 190], { flood: 0.35, tint: 'cool' });
    for (let i = 0; i < 6; i++) {
      const e = (k) => [33 + k * 2.4, y + 3.05 + 0.5 * Math.sin((k / 6) * 3.1416)];
      const [ua, ya] = e(i),
        [ub, yb] = e(i + 1);
      sheet(L, [ua, v - 1.8, ya], [ub, v - 1.8, yb], [ub, v + 1.8, yb + 0.3], [ua, v + 1.8, ya + 0.3]);
    }
  }
}

// ---------- Metropolitan Opera House ----------
const MF = -56.6; // front plane
const MS = -27, // south and north sides
  MN = 25.2;
const MP = 2.45; // ground floor
function met(L) {
  const top = MP + 29.2,
    crown = MP + 27.7,
    W = 9.1,
    spring = crown - W / 2,
    bay = (i) => MS + 0.6 + 10.2 * (i + 0.5),
    holes = [0, 1, 2, 3, 4].map((i) => ({ c: 0.6 + 10.2 * (i + 0.5), w: W, y0: MP, y1: crown, kind: 'round' })),
    glassU = MF - 5.2,
    backU = -76;
  const vault = (c, u0, u1, n) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI,
        b = ((k + 1) / n) * Math.PI,
        p = (t, u) => [u, c + Math.cos(t) * (W / 2), spring + Math.sin(t) * (W / 2)];
      L.quad(p(b, u0), p(b, u1), p(a, u1), p(a, u0));
    }
  };
  // podium and steps
  L.mat('stone', TRAV, { flood: 0.2 });
  for (let k = 0; k < 3; k++) L.box((MF + 2.2 - k * 0.45 + glassU) / 2, -0.9, MF + 2.2 - k * 0.45 - glassU, 52.2, 1, MP - 0.3 + k * 0.15);
  // the arcade: slim piers and five round arches
  L.mat('stone', [226, 217, 198], { flood: 0.42 });
  L.wall([MF, MS], [MF, MN], MP, top, 0.95, holes);
  L.mat('stone', [220, 208, 186], { flood: 0.55 });
  for (let i = 0; i < 5; i++) vault(bay(i), MF - 0.95, glassU, 12);
  L.mat('stone', TRAV, { flood: 0.25 });
  L.wall([glassU, MS], [glassU, MN], MP, top - 0.6, 0.35, holes);
  L.box((MF + backU) / 2 - 0.5, -0.9, MF - backU - 1, 52.2, top - 0.7, top);
  for (const v of [MS + 0.3, MN - 0.3]) {
    L.box((MF + glassU) / 2, v, 5.2, 0.6, spring, top - 0.7, 0, true);
    L.box((glassU + backU) / 2, v, glassU - backU, 0.6, 0, top - 0.7);
  }
  // bronze glazing bars
  L.mat('metal', [92, 78, 58]);
  for (let i = 0; i < 5; i++) {
    const c = bay(i),
      R = W / 2;
    for (let k = 1; k < 8; k++) {
      const x = -R + (W * k) / 8;
      L.beam([glassU - 0.18, c + x, MP], [glassU - 0.18, c + x, spring + Math.sqrt(R * R - x * x)], k % 2 ? 0.035 : 0.07);
    }
    for (let y = MP + 3; y < crown - 0.5; y += 2.9) {
      const x = y > spring ? Math.sqrt(R * R - (y - spring) ** 2) : R;
      L.beam([glassU - 0.18, c - x, y], [glassU - 0.18, c + x, y], 0.06);
    }
  }
  // the lobby: floor, red walls, gold vaults, two balconies, the double stair
  const M = (backU + glassU) / 2,
    D = glassU - backU;
  L.mat('concrete', [104, 34, 30], { flood: 1 });
  L.quad([backU, MS, MP], [backU, MN, MP], [backU, MN, top - 0.7], [backU, MS, top - 0.7]);
  for (const [v, d] of [[MS + 0.62, 1], [MN - 0.62, -1]])
    L.quad([d > 0 ? glassU : backU, v, MP], [d > 0 ? backU : glassU, v, MP], [d > 0 ? backU : glassU, v, top - 0.7], [d > 0 ? glassU : backU, v, top - 0.7]);
  L.mat('concrete', [92, 28, 28], { flood: 0.8 });
  L.flat([[backU, MS], [glassU, MS], [glassU, MN], [backU, MN]], MP + 0.02, 'same');
  L.mat('stone', [226, 200, 150], { flood: 0.85 });
  for (let i = 0; i < 5; i++) vault(bay(i), glassU - 0.35, backU, 8);
  L.mat('stone', [236, 228, 212], { flood: 0.8 });
  for (const y of [MP + 7.4, MP + 13]) {
    const n = 20,
      e = (k) => [backU + 4 + 2 * Math.sin((k / n) * Math.PI), MS + 0.6 + (51 * k) / n];
    for (let k = 0; k < n; k++) {
      const a = e(k),
        b = e(k + 1);
      L.quad([...a, y - 0.5], [...b, y - 0.5], [...b, y + 1], [...a, y + 1]);
      L.quad([backU, a[1], y - 0.5], [backU, b[1], y - 0.5], [...b, y - 0.5], [...a, y - 0.5]);
      L.quad([backU, a[1], y], [...a, y], [...b, y], [backU, b[1], y]);
    }
  }
  for (const s of [-1, 1]) {
    const n = 12,
      e = (t, o) => [glassU - 3 - 7.4 * Math.sin(t * 1.5708) - o * 0.5, -0.9 + s * (1.5 + o + 9.5 * (1 - Math.cos(t * 1.5708))), MP + 7.4 * t];
    for (let k = 0; k < n; k++) {
      const p = (o, z) => [k, k + 1].map((j) => (([u, v, y]) => [u, v, y + z])(e(j / n, o)));
      L.mat('stone', [240, 234, 222], { flood: 0.8 });
      for (const o of [0, 3]) {
        const [a, b] = p(o, -0.5),
          [c, d] = p(o, 1);
        sheet(L, a, b, d, c);
      }
      const [a, b] = p(0, 0),
        [c, d] = p(3, 0);
      L.mat('concrete', [170, 30, 36], { flood: 0.8 });
      sheet(L, a, b, d, c);
    }
  }
  // starburst chandeliers
  for (const [c, u, y, r] of [[2, 6, 18.6, 1.5], [1, 5, 20, 1.1], [3, 5, 20, 1.1], [0, 8, 21, 0.9], [4, 8, 21, 0.9], [1, 9, 16.5, 0.8], [3, 9, 16.5, 0.8], [2, 10, 22, 0.8]])
    chandelier(L, glassU - u, bay(c), MP + y, r, top - 1);
  // two tall paintings, red to the south and yellow to the north. The shapes are our own
  painting(L, glassU - 1.6, bay(0), [150, 26, 22], [[226, 160, 30], [30, 60, 150], [220, 205, 170], [40, 110, 60], [196, 70, 20], [90, 10, 30]], 11);
  painting(L, glassU - 1.6, bay(4), [206, 150, 26], [[170, 36, 26], [40, 80, 160], [235, 220, 170], [50, 120, 70], [226, 110, 24], [120, 60, 130]], 29);
  for (let i = 0; i < 5; i++) L.light(MF + 4, bay(i), 10, [0.9, 0.62, 0.34]);

  // the long house behind: slim travertine fins over dark windows, and the stage tower
  const R = L.rect((backU - 194.1) / 2, -0.9, 193.3 + backU, 52.2);
  L.facade('glass', [104, 96, 82]);
  L.prism(R, 0, 26.4, { base: 0, roof: [120, 116, 108] });
  L.mat('stone', TRAV, { flood: 0.2 });
  for (const [v, s] of [[MS, -1], [MN, 1]]) {
    for (let u = -63.5; u > -193; u -= 3.1) L.box(u, v + s * 0.25, 0.75, 1.1, 0.4, u < backU ? 26.2 : top - 0.7);
    L.box((backU - 193.7) / 2, v + s * 0.2, 193.7 + backU, 1.2, 25.4, 27.2);
    L.box((glassU - 193.7) / 2, v + s * 0.2, 193.7 + glassU, 1.2, 0, 3.4);
  }
  L.box(-193.6, -0.9, 0.6, 53, 0, 27.2);
  L.mat('stone', [196, 188, 170]);
  L.box(-101, -0.9, 48, 38, 26.4, 31);
  L.box(-153.8, -1.6, 43.5, 32.7, 26.4, 41);
  L.mat('metal', [120, 122, 122]);
  for (const u of [-145, -153.8, -162]) L.box(u, -1.6, 5, 9, 41, 43.4);
}
function chandelier(L, u, v, y, r, ceil) {
  L.mat('metal', [190, 160, 90]);
  L.beam([u, v, y], [u, v, ceil], 0.03);
  L.mat('glow', [190, 140, 72]);
  L.ball(u, v, y, r * 0.3, 7);
  for (let i = 0; i < 18; i++) {
    const z = 1 - (2 * (i + 0.5)) / 18,
      a = i * 2.39996,
      q = Math.sqrt(1 - z * z),
      l = r * (0.75 + 0.25 * (i % 3));
    L.rod([u, v, y], [u + Math.cos(a) * q * l, v + Math.sin(a) * q * l, y + z * l], 0.02, 3, 0.055);
  }
}
function painting(L, u, c, ground, inks, seed) {
  const r = rng(seed),
    w = 8.3,
    h = 11,
    y0 = MP + 8.6,
    a = (d) => [u + d, c - w / 2],
    b = (d) => [u + d, c + w / 2];
  const dim = (k) => k.map((q) => q * 0.8);
  L.mat('metal', [96, 74, 44]);
  L.box(u - 0.2, c, 0.24, w + 0.5, y0 - 0.25, y0 + h + 0.25, 0, true);
  L.mat('glow', dim(ground));
  L.slab(a(0), b(0), 0, [[0, y0], [w, y0], [w, y0 + h], [0, y0 + h]], [], { back: false });
  // drifting shapes: a big wheel, discs, leaves and ribbons
  const blob = (x, y, rx, ry, t, n) =>
    Array.from({ length: n }, (_, i) => {
      const g = (i / n) * 6.28319,
        k = 1 + 0.18 * Math.sin(g * 3 + seed),
        p = Math.cos(g) * rx * k,
        q = Math.sin(g) * ry * k;
      return [Math.max(0.1, Math.min(w - 0.1, x + p * Math.cos(t) - q * Math.sin(t))), y0 + Math.max(0.1, Math.min(h - 0.1, y + p * Math.sin(t) + q * Math.cos(t)))];
    });
  let d = 0.04;
  const put = (ink, s) => (L.mat('glow', dim(ink)), L.slab(a(d), b(d), 0, s, [], { back: false }), (d += 0.02));
  put(inks[0], blob(w * 0.55, h * 0.6, 2.7, 2.6, 0, 18));
  put(ground, blob(w * 0.55, h * 0.6, 2, 1.9, 0, 16));
  put(inks[2], blob(w * 0.52, h * 0.62, 1.1, 1.2, 0, 12));
  for (let i = 0; i < 30; i++) {
    const long = r() < 0.6,
      s = 0.25 + r() * 0.55;
    put(inks[(r() * inks.length) | 0], blob(0.6 + r() * (w - 1.2), 0.6 + r() * (h - 1.2), s * (long ? 2 : 1), s * (long ? 0.55 : 1), r() * 3.14, 8));
  }
}

// ---------- David Geffen Hall: 44 tapering columns, ten across and fourteen deep ----------
function geffen(L) {
  const [u0, u1, v0, v1] = [-29.3, 30.1, 25.4, 104.1],
    P = 2.8,
    U = (u0 + u1) / 2,
    V = (v0 + v1) / 2,
    IN = 5,
    roof = P + 20.4;
  L.mat('stone', TRAV);
  L.box(U, V, u1 - u0 + 0.8, v1 - v0 + 0.8, 0.8, P - 0.15).box(U, V, u1 - u0, v1 - v0, 1, P);
  L.mat('stone', [228, 220, 202], { flood: 0.4 });
  const col = (u, v, along) => {
    // slim, narrowest a third of the way up, opening out under the roof
    const s = (a, b) => (along ? L.rect(u, v, a, b) : L.rect(u, v, b, a));
    L.loft(s(0.95, 1), P, s(0.62, 0.8), P + 7, {}).loft(s(0.62, 0.8), P + 7, s(0.8, 0.95), P + 15.5, {}).loft(s(0.8, 0.95), P + 15.5, s(2.5, 1.2), roof, {});
  };
  for (let i = 0; i < 10; i++) for (const v of [v0 + 0.7, v1 - 0.7]) col(u0 + 0.7 + ((u1 - u0 - 1.4) * i) / 9, v, true);
  for (let i = 1; i < 13; i++) for (const u of [u0 + 0.7, u1 - 0.7]) col(u, v0 + 0.7 + ((v1 - v0 - 1.4) * i) / 13, false);
  L.box(U, V, u1 - u0 + 0.5, v1 - v0 + 0.5, roof, P + 23.6, 0, true);
  L.box(U, V, u1 - u0 + 1, v1 - v0 + 1, P + 23.6, P + 24);
  // glass walls behind the porch
  L.facade('glass', [120, 106, 84]);
  L.prism(L.rect(U, V + 2.2, u1 - u0 - 2 * IN, v1 - v0 - 2 * IN - 4.4), P, roof, { roof: false, base: 0 });
  lobby(L, [u0 + IN, v0 + IN - 0.1], [u1 - IN, v0 + IN - 0.1], P, roof, [0, 6.6, 11.4, 16.2], 15);
  L.mat('stone', [206, 197, 178], { flood: 0.3 });
  for (const y of [P + 6.6, P + 11.4, P + 16.2]) {
    for (const s of [-1, 1]) L.box(U + s * ((u1 - u0) / 2 - IN + 0.45), V, 0.9, v1 - v0 - 2 * IN, y - 0.35, y, 0, true);
    L.box(U, v1 - IN + 0.45, u1 - u0 - 2 * IN, 0.9, y - 0.35, y, 0, true);
  }
  // the auditorium rising through the roof
  L.mat('stone', [188, 180, 164]);
  L.prism([[1438.8, 6950.8], [1454, 6971], [1465.8, 6997], [1434.2, 7014.4], [1416.8, 6988.4], [1409.2, 6967.6], [1423.6, 6957.8]].map((p) => L.local(p)), P + 24, P + 27.5);
  L.mat('metal', [70, 66, 58], { flood: 0.4 });
  L.text('DAVID GEFFEN HALL', [U - L.textWidth('DAVID GEFFEN HALL', 1) / 2, v0 - 0.3, P + 21.4], 0, 1, 0.055);
  for (const u of [-20, 0, 20]) L.light(u, v0 + 1, 9, [0.85, 0.62, 0.36]);
}
// a tall foyer seen through glass, front line from a to b (a on the left): back wall, floors with rails, lamps and glazing bars
function lobby(L, a, b, y0, y1, floors, n, D = 4.2) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    dx = (b[0] - a[0]) / l,
    dy = (b[1] - a[1]) / l,
    at = (s, y, o) => [a[0] + dx * s + dy * o, a[1] + dy * s - dx * o, y],
    rot = Math.atan2(dy, dx);
  L.mat('concrete', [150, 112, 76], { flood: 0.75 });
  L.quad(at(0, y0, -D), at(l, y0, -D), at(l, y1, -D), at(0, y1, -D));
  L.quad(at(0, y0, 0), at(0, y0, -D), at(0, y1, -D), at(0, y1, 0));
  L.quad(at(l, y0, -D), at(l, y0, 0), at(l, y1, 0), at(l, y1, -D));
  floors.forEach((f, i) => {
    const lo = y0 + f,
      hi = i + 1 < floors.length ? y0 + floors[i + 1] : y1;
    L.mat('stone', [226, 214, 192], { flood: 0.7 });
    if (i) {
      L.box(...at(l / 2, 0, -D / 2 - 0.4).slice(0, 2), l, D - 0.8, lo - 0.4, lo, rot, true);
      L.box(...at(l / 2, 0, -0.9).slice(0, 2), l, 0.12, lo, lo + 1, rot);
    }
    // doorways and hangings on the back wall
    L.mat('concrete', i ? [120, 44, 38] : [70, 52, 40], { flood: 0.5 });
    for (let k = 1; k < n; k += 3) L.quad(at((l * k) / n, lo, 0.12 - D), at((l * (k + 1)) / n, lo, 0.12 - D), at((l * (k + 1)) / n, hi - 1.6, 0.12 - D), at((l * k) / n, hi - 1.6, 0.12 - D));
    L.mat('glow', [150, 116, 70]);
    for (let k = 0; k < n; k += 2) L.ball(...at((l * (k + 0.5)) / n, 0, -D / 2).slice(0, 2), hi - 0.9, 0.16, 5);
    L.mat('metal', [66, 58, 46]);
    L.beam(at(0, hi - 0.5, 0.06), at(l, hi - 0.5, 0.06), 0.07);
    L.beam(at(0, lo + 2.5, 0.06), at(l, lo + 2.5, 0.06), 0.04);
  });
  for (let k = 0; k <= n; k++) L.beam(at((l * k) / n, y0, 0.06), at((l * k) / n, y1, 0.06), 0.07);
}

// ---------- David H. Koch Theater: paired square columns before a glass front ----------
function koch(L) {
  const [u0, u1, v0, v1] = [-29, 30.2, -105.9, -26.3],
    P = 3.15,
    U = (u0 + u1) / 2,
    V = (v0 + v1) / 2,
    roof = P + 20.6,
    inner = v1 - 6.5;
  L.mat('stone', TRAV);
  L.box(U, V, u1 - u0, v1 - v0, 0.8, P);
  for (let k = 0; k < 3; k++) L.box(U, v1 + 0.6 - k * 0.2, u1 - u0, 1.6 - k * 0.4, 1.5, P - 0.45 + k * 0.15);
  // travertine box
  L.facade('blank', [208, 198, 178], { flood: 0.25, seed: 200 });
  L.box(U, (v0 + inner - 4.4) / 2, u1 - u0, inner - 4.4 - v0, P, roof + 3.4);
  L.mat('stone', [226, 218, 200], { flood: 0.4 });
  L.box(U, (v1 + inner - 4.4) / 2, u1 - u0, v1 - inner + 4.4, roof, roof + 3.4, 0, true);
  for (const u of [u0 + 0.4, u1 - 0.4]) L.box(u, inner - 2.2, 0.8, 4.4, P, roof);
  L.box(U, V, u1 - u0 + 0.7, v1 - v0 + 0.7, roof + 3.4, roof + 3.9, 0, true);
  for (const u of [u0 + 0.4, u1 - 0.4]) L.box(u, (v1 + inner) / 2 - 0.4, 0.8, v1 - inner - 0.8, P, roof);
  for (let i = 0; i < 8; i++) {
    const u = u0 + 2 + ((u1 - u0 - 4) * i) / 7;
    for (const d of [-0.85, 0.85]) L.box(u + d, v1 - 0.65, 0.8, 1.15, P, roof);
  }
  // promenade balcony over the doors
  L.box(U, (v1 + inner) / 2 - 0.6, u1 - u0 - 1.6, v1 - inner - 1.6, P + 6.4, P + 7, 0, true);
  L.mat('metal', [150, 128, 88], { flood: 0.3 });
  L.quad([u1 - 0.8, v1 - 1.45, P + 7], [u0 + 0.8, v1 - 1.45, P + 7], [u0 + 0.8, v1 - 1.45, P + 8.1], [u1 - 0.8, v1 - 1.45, P + 8.1]);
  lobby(L, [u1 - 0.8, inner + 0.08], [u0 + 0.8, inner + 0.08], P, roof, [0, 7, 13.8], 21);
  // globe lights along the promenade
  L.mat('glow', [230, 180, 110]);
  for (let i = 0; i < 7; i++) L.ball(u0 + 6 + ((u1 - u0 - 12) * i) / 6, inner + 2.4, P + 17.5, 0.42, 8);
  // auditorium and stage house
  L.mat('stone', [190, 182, 166]);
  L.prism([[1335.4, 6843.6], [1372.2, 6823.4], [1400.8, 6874.6], [1363.6, 6894.8]].map((p) => L.local(p)), roof + 3.9, P + 27);
  L.prism([[1341.2, 6836], [1363.2, 6824], [1371.6, 6839.2], [1349.4, 6851.2]].map((p) => L.local(p)), roof + 3.9, P + 31.5);
  L.mat('metal', [70, 66, 58], { flood: 0.4 });
  const s = 'DAVID H. KOCH THEATER';
  L.text(s, [U + L.textWidth(s, 1) / 2, v1 + 0.05, roof + 1.2], Math.PI, 1, 0.055);
  for (const u of [-20, 0, 20]) L.light(u, v1 - 1, 9, [0.85, 0.62, 0.36]);
}

// ---------- Deutsche Bank Center ----------
const DARK = [70, 78, 92];
function towers(L, far) {
  const M = (r) => r.map((p) => L.local(p));
  L.facade('glass', DARK);
  for (const [r, h] of UPPER) if (!far || h > 41) L.prism(M(r), far ? 0 : G + 30, G + h, { base: 0 });
  for (const r of CORES) {
    const c = M(r);
    L.facade('glass', DARK, { seed: 60 });
    L.prism(c, G + 40, G + 217, { base: 0, roof: false });
    // the glass crown, lit at night
    L.facade('metal', [128, 142, 160], { seed: 90 });
    L.prism(c, G + 217, G + 229, { base: G + 217 });
    if (far) continue;
    L.mat('steel', [150, 158, 166]);
    for (const [u, v] of c) L.beam([u, v, G + 105], [u, v, G + 230], 0.32);
    for (const y of [G + 125, G + 191, G + 217, G + 229]) for (let i = 0; i < 4; i++) L.beam([...c[i], y], [...c[(i + 1) % 4], y], 0.3);
    // slim bright mullions that make the shafts read as upright
    for (let i = 0; i < 4; i++) {
      const a = c[i],
        b = c[(i + 1) % 4],
        n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.65);
      for (let k = 1; k < n; k++) {
        const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
        L.beam([...p, G + 105], [...p, G + 229], 0.13);
      }
    }
    L.mat('metal', [92, 96, 102]);
    const m = [0, 1].map((k) => c.reduce((s, p) => s + p[k] / 4, 0));
    L.box(...m, 12, 14, G + 229, G + 231.5);
    for (const p of c) L.bead(...p, G + 230);
  }
  if (far) return;
  L.mat('steel', [140, 148, 156]);
  for (const [r, h] of UPPER.slice(4)) M(r).forEach((p, i, a) => L.beam([...p, G + h], [...a[(i + 1) % a.length], G + h], 0.25));
}
function podium(L) {
  const M = (r) => r.map((p) => L.local(p)),
    H = G + 35,
    off = (d) => (d * Math.PI) / 180 + 0.508,
    c = L.local(CC);
  const P = M(PODIUM);
  L.facade('glass', [88, 94, 104], { seed: 30 });
  L.prism(P, 11.85, H, { base: 0, roof: [112, 112, 110] });
  L.mat('stone', [118, 114, 108]).prism(M(LOW), 2, G + 15);
  // street level: stone piers and lit shop windows round the curve and up Broadway
  const front = [M(ARC_S), M([...ARC_N, [1489, 6537]])];
  L.mat('stone', [92, 90, 88]);
  L.prism(P, 2, 11.85, { roof: false });
  for (const line of front)
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 6)),
        dx = (b[0] - a[0]) / l,
        dy = (b[1] - a[1]) / l,
        at = (s, o, y) => [a[0] + dx * s + dy * o, a[1] + dy * s - dx * o, y],
        rot = Math.atan2(dy, dx);
      for (let k = 0; k < n; k++) {
        const s0 = (l * k) / n + 0.7,
          s1 = (l * (k + 1)) / n - 0.7,
          m = 0.75 + 0.35 * (((i * 3 + k * 5) % 6) / 5);
        L.mat('glow', [78 * m, 68 * m, 54 * m]);
        L.quad(at(s0, 0.06, G + 0.5), at(s1, 0.06, G + 0.5), at(s1, 0.06, G + 6.2), at(s0, 0.06, G + 6.2));
        L.mat('metal', [48, 48, 50]);
        L.beam(at((s0 + s1) / 2, 0.1, G + 0.3), at((s0 + s1) / 2, 0.1, G + 6.2), 0.05);
        L.beam(at(s0, 0.1, G + 3.4), at(s1, 0.1, G + 3.4), 0.05);
        L.mat('stone', [150, 146, 140]);
        L.box(...at((l * k) / n, 0.1, 0).slice(0, 2), 1, 0.7, 2.6, 11.7, rot);
      }
      // canopy, then ledges that carry the curve up the building
      L.mat('steel', [168, 172, 176]);
      const ledge = (y, d, t) => {
        L.quad(at(-0.1, 0, y + t), at(-0.1, d, y + t), at(l + 0.1, d, y + t), at(l + 0.1, 0, y + t));
        L.quad(at(-0.1, d, y), at(l + 0.1, d, y), at(l + 0.1, d, y + t), at(-0.1, d, y + t));
        L.quad(at(l + 0.1, 0, y), at(l + 0.1, d, y), at(-0.1, d, y), at(-0.1, 0, y));
      };
      ledge(G + 6.5, 1.8, 0.35);
      for (const y of [11.85, 19.75, 27.65, 35.55]) ledge(y - 0.2, 0.45, 0.4);
      ledge(H - 0.3, 0.8, 0.7);
      L.light(...at(l / 2, 3, 0).slice(0, 2), 7, [0.7, 0.56, 0.38]);
    }

  // the great room behind the cable-net wall, 26 m wide and 45 m high, on the axis of 59th Street
  const [a, b] = M(NET),
    [d, e] = M(BACK),
    T = G + 45,
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / l,
    uy = (b[1] - a[1]) / l,
    q = (s, o, y) => [a[0] + ux * s + uy * o, a[1] + uy * s - ux * o, y]; // o: metres out towards the circle
  L.mat('stone', [168, 148, 118], { flood: 0.4 });
  L.quad([...d, G - 0.5], [...e, G - 0.5], [...e, T], [...d, T]);
  L.quad([...a, G - 0.5], [...d, G - 0.5], [...d, T], [...a, T]);
  L.quad([...e, G - 0.5], [...b, G - 0.5], [...b, T], [...e, T]);
  L.flat([a, b, e, d], G + 0.05, 'same');
  for (let k = 1; k <= 5; k++) {
    const y = G + 7.6 * k - 1;
    L.mat('stone', [214, 204, 186], { flood: 0.55 });
    L.box(...q(l / 2, -10.2, 0).slice(0, 2), l, 3.4, y - 0.6, y, Math.atan2(uy, ux), true);
    L.mat('metal', [150, 146, 138], { flood: 0.3 });
    L.quad(q(0.2, -8.5, y), q(l - 0.2, -8.5, y), q(l - 0.2, -8.5, y + 1.1), q(0.2, -8.5, y + 1.1));
  }
  for (let k = 0; k < 6; k++)
    for (let i = 0; i < 6; i++) {
      const y = G + 7.6 * k - (k ? 1 : 0) + 0.6,
        m = 0.7 + 0.4 * (((i * 5 + k * 3) % 7) / 6);
      L.mat('glow', [88 * m, 74 * m, 54 * m]);
      L.quad(q(1 + i * 4.3, -11.75, y), q(4.6 + i * 4.3, -11.75, y), q(4.6 + i * 4.3, -11.75, y + 3.9), q(1 + i * 4.3, -11.75, y + 3.9));
    }
  L.mat('steel', [166, 172, 178]);
  for (const s of [-0.5, l + 0.5]) L.box(...q(s, -0.4, 0).slice(0, 2), 1.3, 1.5, G - 1, T + 1.6, Math.atan2(uy, ux));
  L.prism([q(-1, 0.4), q(l + 1, 0.4), [e[0], e[1]], [d[0], d[1]]].map((p) => p.slice(0, 2)), T, T + 1.6, { roof: 'same', bottom: true });
  L.mat('cable', [176, 184, 190]);
  for (let k = 1; k < 13; k++) L.beam(q((l * k) / 13, 0, G), q((l * k) / 13, 0, T), 0.045);
  for (let k = 1; k < 22; k++) L.beam(q(0, 0, G + 2 + 2.05 * k), q(l, 0, G + 2 + 2.05 * k), 0.04);
  L.mat('steel', [166, 172, 178]);
  L.box(...q(l / 2, 1.6, 0).slice(0, 2), l - 2, 4, G + 4, G + 4.35, Math.atan2(uy, ux), true);
  L.mat('metal', [50, 50, 52]);
  for (let k = 0; k <= 8; k++) L.beam(q(1 + ((l - 2) * k) / 8, 0.1, G), q(1 + ((l - 2) * k) / 8, 0.1, G + 4), 0.07);
  L.light(...q(l / 2, 5, 0).slice(0, 2), 14, [1, 0.76, 0.46]);
}

// ---------- the island of Columbus Circle: everything stays inside 31 m, clear of the roadway ----------
function circle(L) {
  const c = L.local([1528.6, 6449.3]),
    A = (d) => (d * Math.PI) / 180 + 0.508,
    on = (h) => (p) => L.ground(...p) + h;
  // three curved pools between the three paths, on the map's own water
  for (const [d0, d1] of [[-17, 93], [115, 211], [232, 322]]) {
    const n = Math.round((d1 - d0) / 6);
    L.mat('stone', [150, 146, 140], { flood: 0.15, tint: 'cool' });
    band(L, c, 21.8, 22.5, A(d0), A(d1), on(-0.3), on(0.5), n, { ends: true });
    band(L, c, 14.2, 14.9, A(d0), A(d1), on(-0.3), on(0.5), n, { ends: true });
    for (const d of [d0, d1]) band(L, c, 14.9, 21.8, A(d) - 0.017, A(d) + 0.017, on(-0.3), on(0.48), 1, { ends: true });
    // long timber benches facing the column
    L.mat('wood', [150, 112, 74]);
    band(L, c, 12.9, 13.7, A(d0 + 5), A(d1 - 5), on(0.36), on(0.46), n, { ends: true, under: true });
    L.mat('stone', [70, 70, 72]);
    for (let k = 0; k <= n; k += 2) {
      const a = A(d0 + 6 + ((d1 - d0 - 12) * k) / n),
        p = [c[0] + Math.cos(a) * 13.3, c[1] + Math.sin(a) * 13.3],
        g = L.ground(...p);
      L.box(...p, 0.5, 0.16, g - 0.2, g + 0.37, a);
    }
    // jets leaping towards the column
    L.mat('glow', [128, 138, 148]);
    for (let d = d0 + 4; d < d1 - 2; d += 3.6) {
      const a = A(d),
        p = (r, h) => {
          const k = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
          return [...k, L.ground(...k) + h];
        };
      const S = [p(21, 0.35), p(20, 1.7), p(18.7, 2.15), p(17.4, 1.6), p(16.4, 0.1)];
      for (let i = 0; i < 4; i++) L.rod(S[i], S[i + 1], 0.016 + i * 0.007, 4, 0.023 + i * 0.007);
    }
    // clipped hedge, a flower border and a low outer hedge
    L.mat('concrete', [60, 92, 46]);
    band(L, c, 23, 24, A(d0 + 2), A(d1 - 2), on(-0.1), on(0.75), n, { ends: true });
    band(L, c, 29.9, 30.6, A(d0 + 2), A(d1 - 2), on(-0.1), on(0.55), n, { ends: true });
    const r = rng(Math.round(d0) + 40),
      inks = [[214, 168, 40], [196, 64, 48], [226, 214, 206], [150, 84, 150]];
    for (let k = 0; k < n * 2; k++) {
      const a = A(d0 + 2 + ((d1 - d0 - 4) * k) / (n * 2)),
        b = A(d0 + 2 + ((d1 - d0 - 4) * (k + 1)) / (n * 2));
      L.mat('concrete', inks[(r() * 4) | 0]);
      band(L, c, 24.1, 25 + r() * 0.5, a, b, on(-0.1), on(0.28 + r() * 0.14), 1);
    }
  }
  // low lamps at the paths
  for (const d of [97, 111, 215, 228, -34, -21]) {
    const p = [c[0] + Math.cos(A(d)) * 23.4, c[1] + Math.sin(A(d)) * 23.4],
      g = L.ground(...p);
    L.mat('metal', [50, 52, 54]);
    L.cyl(...p, 0.08, g - 0.2, g + 3.4, 6);
    L.mat('glow', [220, 170, 100]);
    L.ball(...p, g + 3.65, 0.24, 8);
    L.light(...p, 9, [0.9, 0.7, 0.44]);
  }
}
function column(L) {
  const c = L.local(CC),
    g = L.ground(...c),
    GR = [186, 176, 162],
    BZ = [96, 82, 56],
    MB = [230, 226, 216];
  const f = { flood: 0.6 };
  L.mat('stone', GR, { flood: 0.35 });
  L.cyl(...c, 6.2, g - 0.4, g + 0.35, 8).cyl(...c, 5.5, g, g + 0.7, 8).cyl(...c, 4.8, g, g + 1.05, 8);
  // pedestal: base with bronze reliefs, die, cornice
  L.box(...c, 5.2, 5.2, g + 1, g + 1.5).box(...c, 4.5, 4.5, g + 1.5, g + 3.2).box(...c, 4.8, 4.8, g + 3.2, g + 3.5, 0, true);
  L.loft(L.rect(...c, 3.5, 3.5), g + 3.5, L.rect(...c, 3.1, 3.1), g + 6.6);
  L.box(...c, 3.7, 3.7, g + 6.6, g + 6.85, 0, true).box(...c, 4, 4, g + 6.85, g + 7.2, 0, true).box(...c, 2.9, 2.9, g + 7.2, g + 7.8);
  L.mat('copper', BZ, { flood: 0.3 });
  for (const s of [-1, 1]) L.box(c[0], c[1] + s * 2.26, 3.5, 0.12, g + 1.8, g + 2.95).box(c[0] + s * 2.26, c[1], 0.12, 3.5, g + 1.8, g + 2.95);
  // the shaft
  L.mat('stone', GR, f);
  L.lathe(...c, [[g + 7.8, 1.2], [g + 8.1, 1.2], [g + 8.3, 0.95], [g + 8.6, 0.88], [g + 12, 0.86], [g + 18.2, 0.72], [g + 18.35, 0.86], [g + 18.5, 0.74], [g + 18.8, 0.95]], 18);
  L.box(...c, 2.2, 2.2, g + 18.8, g + 19.15, 0, true);
  L.cyl(...c, 0.75, g + 19.15, g + 19.75, 12);
  // three pairs of bronze ship prows with anchors between
  L.mat('copper', BZ, { flood: 0.45 });
  for (const y of [g + 10.2, g + 12.8, g + 15.4]) {
    for (const s of [-1, 1]) {
      const p = (d, w, z) => [c[0] + s * d, c[1] + w, y + z],
        keel = p(1.75, 0, 0.05),
        head = p(2.1, 0, 0.75);
      for (const w of [-1, 1]) {
        sheet(L, p(0.6, w * 0.52, 0.55), head, keel);
        sheet(L, p(0.6, w * 0.52, 0.55), keel, p(0.6, w * 0.3, -0.35));
      }
      sheet(L, p(0.6, -0.52, 0.55), head, p(0.6, 0.52, 0.55));
      sheet(L, p(0.6, -0.3, -0.35), keel, p(0.6, 0.3, -0.35));
      L.rod(p(0.8, 0, -0.2), p(2.25, 0, -0.12), 0.07, 5, 0.04);
      L.rod(head, p(2, 0, 1.15), 0.08, 5, 0.03);
      const k = (d, w, z) => [c[0] + d, c[1] + s * w, y + z];
      L.rod(k(0, 0.92, -0.55), k(0, 0.92, 0.6), 0.05, 4);
      L.rod(k(-0.38, 0.86, -0.25), k(0, 0.94, -0.58), 0.05, 4).rod(k(0.38, 0.86, -0.25), k(0, 0.94, -0.58), 0.05, 4);
      L.rod(k(-0.25, 0.9, 0.42), k(0.25, 0.9, 0.42), 0.04, 4);
    }
    L.lathe(...c, [[y - 0.72, 0.8], [y - 0.7, 0.95], [y - 0.6, 0.95], [y - 0.58, 0.8]], 14, { smooth: false });
  }
  // the winged genius with a globe at the front of the base, and an eagle's block behind
  L.mat('stone', MB, { flood: 0.6, tint: 'cool' });
  const front = [c[0], c[1] - 3];
  L.ball(front[0], front[1] - 0.25, g + 2.2, 0.72, 12);
  figure(L, [front[0], front[1] + 0.35], g + 1.5, 2.6, -1.5708, { n: 7 });
  for (const s of [-1, 1]) sheet(L, [c[0] + s * 0.2, front[1] + 0.55, g + 3.3], [c[0] + s * 1.5, front[1] + 0.7, g + 4.6], [c[0] + s * 0.7, front[1] + 0.6, g + 2.3]);
  L.box(c[0], c[1] + 2.75, 1.2, 0.8, g + 1.5, g + 2.3);
  sheet(L, [c[0], c[1] + 2.75, g + 2.3], [c[0] - 0.9, c[1] + 2.75, g + 3.3], [c[0], c[1] + 2.75, g + 3.1]);
  sheet(L, [c[0], c[1] + 2.75, g + 2.3], [c[0] + 0.9, c[1] + 2.75, g + 3.3], [c[0], c[1] + 2.75, g + 3.1]);
  // Columbus
  figure(L, c, g + 19.75, 3.9, -1.5708, { cloak: true, n: 10 });
  L.cyl(...c, 0.34, g + 23.45, g + 23.62, 10, 0.3);
  L.rod([c[0] - 0.85, c[1] - 0.5, g + 19.8], [c[0] - 0.62, c[1] - 0.62, g + 21.9], 0.06, 5);
  L.light(...c, 13, [0.9, 0.8, 0.62]);
  L.bead(...c, g + 23.4);
}
function maine(L) {
  const o = L.local([1606.5, 6468.3]),
    d = 0.23 + Math.PI + 0.508, // faces the circle
    cx = Math.cos(d),
    sx = Math.sin(d),
    at = (f, l) => [o[0] + cx * f - sx * l, o[1] + sx * f + cx * l],
    P = (f, l, y) => [...at(f, l), y],
    box = (f, l, lf, ll, y0, y1) => L.box(...at(f, l), lf, ll, y0, y1, d, true),
    g = L.ground(...o),
    LIME = [206, 196, 174],
    MARB = [228, 222, 208];
  L.mat('stone', LIME, { flood: 0.4 });
  L.foot(L.rect(...o, 8, 8.4, d), g);
  box(0, 0, 8, 8.4, g - 0.8, g + 0.5);
  box(0, 0, 6.8, 7, g + 0.5, g + 0.95);
  box(0, 0, 4.6, 5, g + 0.95, g + 3.4);
  box(0, 0, 5, 5.4, g + 3.4, g + 3.75);
  L.loft(L.rect(...o, 3.8, 4.2, d), g + 3.75, L.rect(...o, 3.5, 3.9, d), g + 11.6);
  box(0, 0, 4.1, 4.5, g + 11.6, g + 12);
  box(0, 0, 4.6, 5, g + 12, g + 12.5);
  box(0, 0, 3.6, 4, g + 12.5, g + 13.3);
  // boat prow with the boy, and seated figures round the foot
  L.mat('stone', MARB, { flood: 0.5 });
  const Y = g + 0.95;
  for (const w of [-1, 1]) {
    sheet(L, P(2.3, w * 1.3, Y), P(5, 0, Y), P(5.7, 0, Y + 2), P(2.3, w * 1.6, Y + 1.7));
    L.rod(P(2.3, w * 1.6, Y + 1.7), P(5.7, 0, Y + 2.05), 0.09, 5);
  }
  sheet(L, P(2.3, -1.55, Y + 1.5), P(5.4, 0, Y + 1.8), P(2.3, 1.55, Y + 1.5));
  figure(L, at(4.1, 0), Y + 1.6, 1.6, d, { up: true, both: true, n: 7 });
  figure(L, at(2.9, 0.9), Y + 1.5, 1.9, d, { robe: true, n: 7 });
  figure(L, at(2.9, -0.9), Y + 1.5, 1.9, d, { robe: true, n: 7 });
  for (const s of [-1, 1]) {
    // the two oceans, lying along the sides
    L.rod(P(-1.5, s * 3.05, Y + 0.45), P(0.5, s * 3.1, Y + 0.5), 0.3, 7, 0.4);
    L.rod(P(0.5, s * 3.1, Y + 0.5), P(1.1, s * 3, Y + 1.35), 0.4, 7, 0.28);
    L.ball(...at(1.2, s * 3), Y + 1.72, 0.24, 7);
  }
  // the gilded group: Columbia in a shell drawn by three sea horses
  L.mat('copper', [252, 196, 76], { flood: 0.9, tint: 'gold' });
  const T = g + 13.3;
  L.lathe(...at(-0.3, 0), [[T, 0.5], [T + 0.5, 1.1], [T + 1.05, 1.45], [T + 1.1, 1.3]], 12);
  figure(L, at(-0.3, 0), T + 0.55, 3, d, { robe: true, up: true, n: 9 });
  L.rod(P(0.1, 0.7, T + 3.5), P(0.1, 0.7, T + 4.5), 0.05, 5);
  for (const l of [-1.15, 0, 1.15]) {
    const f = l ? 0 : 0.45;
    L.rod(P(0.4, l, T + 0.2), P(1.3 + f, l * 1.15, T + 0.75), 0.24, 7, 0.36); // body
    L.rod(P(1.3 + f, l * 1.15, T + 0.75), P(1.75 + f, l * 1.25, T + 1.6), 0.33, 7, 0.17); // neck
    L.rod(P(1.72 + f, l * 1.25, T + 1.62), P(2.2 + f, l * 1.3, T + 1.4), 0.18, 6, 0.09); // head
    for (const s of [-0.18, 0.18]) L.rod(P(1.4 + f, l * 1.15 + s, T + 0.6), P(2.15 + f, l * 1.2 + s, T + 0.75), 0.09, 5, 0.05);
  }
  // the basin in front
  L.mat('stone', [176, 168, 152], { flood: 0.2 });
  const R = [P(3.6, -2.6), P(9.4, -2), P(11.6, 0), P(9.4, 2), P(3.6, 2.6)].map((p) => p.slice(0, 2));
  R.slice(0, -1).forEach((p, i) => {
    const q = R[i + 1];
    L.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.35, 0.45, g - 0.6, g + 0.55, Math.atan2(q[1] - p[1], q[0] - p[0]));
  });
  L.mat('metal', [44, 70, 78], { flood: 0.3, tint: 'cool' });
  L.flat(R, g + 0.3, 'same');
  L.light(...at(6, 0), 9, [0.9, 0.74, 0.48]);
  L.light(...o, 10, [0.9, 0.7, 0.4]);
}
