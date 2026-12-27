// The waterfront of St. George, Staten Island: ferry terminal, Borough Hall, county courthouse, ballpark and the
// Postcards memorial. u and v run east and north (no rotation) from the middle of the site; y = 0 is the harbour,
// so every height here is metres above the sea. Outlines and rack lines follow the map's own data.
const X0 = -6290,
  N0 = -7290;
const m = (x, n) => [x - X0, n - N0];
const ms = (list) => list.map((q) => m(q[0], q[1]));

// ---------- terminal outline ----------
const TERMINAL = [
  [-6140.4, -7239.4], [-6158.8, -7226], [-6169.6, -7237.6], [-6176.8, -7247.8], [-6172.6, -7250.8], [-6182.2, -7263.8],
  [-6192.6, -7257], [-6203.6, -7272.8], [-6213.6, -7274.8], [-6223.6, -7288.6], [-6194.4, -7332.4], [-6183.6, -7333.6],
  [-6172.2, -7334.6], [-6165.4, -7337.2], [-6156.6, -7331.8], [-6130, -7371.8], [-6135.6, -7374], [-6128.6, -7384],
  [-6114.2, -7374.2], [-6124, -7360], [-6102.8, -7348.2], [-6094, -7380.8], [-6065.6, -7375.2], [-6057.8, -7371],
  [-6062.8, -7348.6], [-6090, -7354], [-6096, -7336.8], [-6071.8, -7324.4], [-6081, -7303.4], [-6106.4, -7313.2],
  [-6115.4, -7296.8], [-6093.4, -7280.8], [-6106.4, -7261.6], [-6129.6, -7275.2], [-6134.6, -7268.4], [-6148.8, -7277.8],
  [-6164.8, -7264.6], [-6156, -7262.6], [-6144, -7247.8],
];
// the four finger ends where boats berth: two corners of the end wall, left to right seen from the water
const SLIPS = [
  { a: [-6140.4, -7239.4], b: [-6158.8, -7226], back: 24 },
  { a: [-6093.4, -7280.8], b: [-6106.4, -7261.6], back: 21 },
  { a: [-6071.8, -7324.4], b: [-6081, -7303.4], back: 25 },
  { a: [-6057.8, -7371], b: [-6062.8, -7348.6], back: 30 },
];
// pile racks between the slips, from the shore out: x, n and the height of the catwalk the map lays on top
const RACKS = [
  [[-6158.4, -7226.2, 3.3], [-6156.8, -7222.2, 3], [-6154.2, -7217.6, 3], [-6147.4, -7207.4, 2.7]],
  [[-6141.6, -7238.4, 3.3], [-6134.6, -7231.6, 3], [-6130.2, -7227.4, 2.7], [-6126.4, -7222.4, 3], [-6119.6, -7213.2, 3.3], [-6114, -7205.4, 4.3], [-6107.8, -7198.4, 5], [-6103.6, -7193.6, 5.7], [-6098.6, -7189.2, 5.7], [-6094.2, -7185.8, 5.7]],
  [[-6106.2, -7262.2, 3], [-6097, -7254.2, 3], [-6088.8, -7248.4, 3.3], [-6081.4, -7241.6, 4], [-6070.8, -7228.4, 5.7], [-6065.4, -7220.2, 5.7], [-6059.6, -7210.4, 5.7], [-6058.4, -7208.2, 5.7]],
  [[-6094.2, -7279.6, 3], [-6077.6, -7271.6, 3], [-6058.6, -7262.2, 4.3], [-6042.4, -7254.4, 5.7], [-6033.8, -7251.2, 5.7]],
  [[-6080.6, -7304.2, 3.7], [-6070.2, -7298.6, 3], [-6059.8, -7293.2, 3], [-6046, -7283.4, 3.7], [-6035.4, -7274, 5], [-6024.6, -7264.6, 5.7]],
  [[-6071.8, -7324.4, 4.7], [-6057.4, -7319.8, 3.3], [-6041.6, -7316.6, 3.3], [-6034, -7315.2, 3.3], [-6022.4, -7313.4, 3.7], [-6010.8, -7311.6, 4.7], [-6005.2, -7311.2, 5.3]],
  [[-6062.6, -7349.8, 3.7], [-6047.8, -7343.8, 2.7], [-6032.8, -7338, 3], [-6016.2, -7329.8, 4.3], [-6002.2, -7323.4, 5.7], [-5998.4, -7321.6, 5.7]],
  [[-6057.6, -7371, 3.3], [-6050.2, -7370.2, 2.7], [-6031.2, -7367.8, 2.7], [-6018.2, -7366.8, 3], [-5999.2, -7367.8, 4], [-5982.8, -7369, 5.3]],
];
// front edge of the seats, from the left-field pole round home plate to right field
const SEATS = ms([[-6504, -7108], [-6505.4, -7126], [-6503.6, -7160], [-6501.8, -7190], [-6499.6, -7196], [-6494.2, -7201.2], [-6489, -7203.6], [-6483.6, -7204.2], [-6453.8, -7199.8], [-6429, -7185.3], [-6404.8, -7170.8]]);
const PARK = [[-6517, -7084], [-6561.6, -7140.2], [-6492, -7260.4], [-6367, -7189.6], [-6378.2, -7171.4]];

// ---------- frames and small helpers ----------
// a turned frame: a runs forward along heading h, b to its left
const frame = (x, n, h) => {
  const c = Math.cos(h),
    s = Math.sin(h),
    [ox, oy] = m(x, n),
    p = (a, b) => [ox + a * c - b * s, oy + a * s + b * c];
  return { h, p, rect: (a0, a1, b0, b1) => [p(a0, b0), p(a1, b0), p(a1, b1), p(a0, b1)] };
};
const HALL = frame(-6432.25, -7502.57, 0.5286), // Borough Hall: a towards the harbour, b north
  COURT = frame(-6451, -7411.6, 0.526); // courthouse: origin in the middle of the portico front
const bx = (L, F, a0, a1, b0, b1, y0, y1, bottom) => L.box(...F.p((a0 + a1) / 2, (b0 + b1) / 2), Math.abs(a1 - a0), Math.abs(b1 - b0), y0, y1, F.h, bottom);
// a wall face: along s from A to B (left to right seen from outside), up y, out o
const face = (A, B) => {
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]),
    x = (B[0] - A[0]) / l,
    y = (B[1] - A[1]) / l;
  return { l, rot: Math.atan2(y, x), at: (s, h, o = 0) => [A[0] + x * s + y * o, A[1] + y * s - x * o, h] };
};
const rand = (i) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const ccw = (P) => (area2(P) < 0 ? P.slice().reverse() : P);
// push a polygon's sides out by d
const grow = (poly, d) => {
  const P = ccw(poly),
    n = P.length,
    N = P.map((p, i) => {
      const q = P[(i + 1) % n],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    });
  return P.map((p, i) => {
    const a = N[(i + n - 1) % n],
      b = N[i],
      k = d / Math.max(0.5, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
};
// the same for an open line, away from its left side
const shift = (P, d) =>
  P.map((p, i) => {
    const nr = (a, b) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      },
      a = nr(P[Math.max(0, i - 1)], P[Math.max(1, i)]),
      b = nr(P[Math.min(P.length - 2, i)], P[Math.min(P.length - 1, i + 1)]),
      k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
// projecting band round a polygon
const band = (L, poly, d, y0, y1) => L.prism(grow(poly, d), y0, y1, { roof: 'same', bottom: true });
const pane = (L, lit) => (lit ? L.mat('glow', lit) : L.mat('metal', [38, 44, 52]));
// window: a moulded frame standing proud of the wall round a pane, plus a sill
function windows(L, W, list, y0, y1, w, trim, o = {}) {
  const t = o.t || 0.22,
    d = o.d || 0.2,
    Q = (a, b, c, e) => L.quad(W.at(...a), W.at(...b), W.at(...c), W.at(...e));
  L.mat('stone', trim, { flood: o.flood || 0 });
  for (const s of list) {
    const a = s - w / 2,
      b = s + w / 2,
      A = a - t,
      B = b + t,
      Y = y0 - t,
      Z = y1 + t * 1.6;
    Q([A, Y, d], [a, y0, d], [a, y1, d], [A, Z, d]);
    Q([b, y0, d], [B, Y, d], [B, Z, d], [b, y1, d]);
    Q([a, y1, d], [b, y1, d], [B, Z, d], [A, Z, d]);
    Q([A, Y, d], [B, Y, d], [b, y0, d], [a, y0, d]);
    Q([A, Y, 0], [A, Y, d], [A, Z, d], [A, Z, 0]);
    Q([B, Y, d], [B, Y, 0], [B, Z, 0], [B, Z, d]);
    Q([A, Z, d], [B, Z, d], [B, Z, 0], [A, Z, 0]);
    Q([a, y0, d], [a, y0, 0], [a, y1, 0], [a, y1, d]);
    Q([b, y0, 0], [b, y0, d], [b, y1, d], [b, y1, 0]);
    Q([a, y0, d], [b, y0, d], [b, y0, 0], [a, y0, 0]);
  }
  for (const s of list) {
    const r = rand(s * 3.7 + y0 * 9.1 + W.at(0, 0)[0]);
    pane(L, r < (o.lit ?? 0.5) ? (r < 0.12 ? [96, 88, 70] : [88 - r * 40, 62 - r * 26, 34]) : null);
    Q([s - w / 2, y0, 0.04], [s + w / 2, y0, 0.04], [s + w / 2, y1, 0.04], [s - w / 2, y1, 0.04]);
  }
  // glazing bars
  L.mat('trim', o.sash || [150, 146, 132]);
  for (const s of list) {
    const c = (y0 + y1) / 2;
    Q([s - w / 2, c - 0.05, 0.07], [s + w / 2, c - 0.05, 0.07], [s + w / 2, c + 0.05, 0.07], [s - w / 2, c + 0.05, 0.07]);
    Q([s - 0.04, y0, 0.07], [s + 0.04, y0, 0.07], [s + 0.04, y1, 0.07], [s - 0.04, y1, 0.07]);
  }
}
const spread = (l, n, edge = 0) => Array.from({ length: n }, (_, i) => edge + ((l - edge * 2) * (i + 0.5)) / n);
// a flat disc on a wall
function disc(L, W, s, y, o, r, n = 24) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.28319,
      b = ((k + 1) / n) * 6.28319;
    L.tri(W.at(s, y, o), W.at(s + Math.cos(a) * r, y + Math.sin(a) * r, o), W.at(s + Math.cos(b) * r, y + Math.sin(b) * r, o));
  }
}
function railing(L, P, y, h = 1) {
  L.mat('bars', [70, 74, 76]);
  for (let i = 0; i + 1 < P.length; i++) L.quad([...P[i], P[i][2] ?? y], [...P[i + 1], y], [...P[i + 1], y + h], [...P[i], y + h]);
}

landmark({
  name: 'St. George Waterfront',
  at: [X0, N0],
  yaw: 0,
  ground: 0,
  top: 79,
  look: 14,
  range: 1500,
  clear: [
    TERMINAL,
    [[-6237.4, -7261.8], [-6273.6, -7308.8], [-6251.8, -7325], [-6223.6, -7285.2]], // the terminal's train shed
    HALL.rect(-15, 17, -30, 30).map(([u, v]) => [u + X0, v + N0]),
    [[-6461.6, -7471.4], [-6479.4, -7440.6], [-6445.6, -7421], [-6456.4, -7402.2], [-6490.4, -7422], [-6492.6, -7418.2], [-6506.4, -7426.2], [-6475.8, -7479.6]],
    PARK, // the grandstand is a horseshoe: its middle lies inside this
  ],
  build(L) {
    terminal(L);
    slips(L);
    boroughHall(L);
    courthouse(L);
    ballpark(L);
    postcards(L);
  },
  far(L) {
    farAway(L);
  },
});

// ---------- ferry terminal ----------
const LEAF = [104, 146, 122], // green standing-seam metal
  STEEL = [92, 112, 108],
  WHITE = [206, 210, 206],
  VAULT = frame(-6110.4, -7304.7, 0.5); // the waiting room, a towards the harbour
function vault(L, r, y0, rise, a0, a1, n) {
  const g = (a, i, k = 0) => {
    const t = Math.PI * (i / n);
    return [...VAULT.p(a, -Math.cos(t) * (r + k)), y0 + Math.sin(t) * (rise + k)];
  };
  for (let i = 0; i < n; i++) L.quad(g(a1, i), g(a1, i + 1), g(a0, i + 1), g(a0, i), a1 - a0);
  return g;
}
function terminal(L) {
  const T = ccw(ms(TERMINAL)),
    n = T.length;
  // deck on piles, dark vehicle level, glazed passenger level
  L.mat('concrete', [128, 126, 118]).prism(T, -2, 1.4, { roof: false });
  L.mat('concrete', [70, 74, 74]).prism(T, 1.4, 6.2, { roof: false });
  L.facade('glass', [120, 150, 146], { seed: 61 }).prism(T, 6.2, 12.4, { roof: false, base: 6.2, top: 12.4 });
  L.mat('concrete', [150, 152, 146]);
  band(L, T, 0.35, 1.1, 1.6);
  L.mat('metal', WHITE);
  band(L, T, 0.45, 5.7, 6.5);
  L.mat('metal', [222, 224, 220]);
  band(L, T, 1.1, 12.4, 13.2);
  // warm light along the ceiling behind the glass
  L.mat('glow', [150, 124, 84]).prism(grow(T, 0.06), 12.0, 12.3, { roof: false });
  // planted roof inside a parapet
  L.mat('concrete', [92, 112, 58]).flat(grow(T, -0.4), 13.45, 'same');
  L.mat('metal', WHITE).prism(grow(T, 0.2), 13.2, 14, { roof: false });
  L.prism(grow(T, -0.1).reverse(), 13.2, 14, { roof: false });
  // columns below, mullions above
  for (let i = 0; i < n; i++) {
    const W = face(T[i], T[(i + 1) % n]);
    if (W.l < 5) continue;
    const c = Math.round(W.l / 6),
      f = Math.round(W.l / 3.1);
    L.mat('concrete', [158, 158, 150]);
    for (let k = 0; k <= c; k++) L.box(...W.at((W.l * k) / c, 0, 0.12).slice(0, 2), 0.7, 0.5, 1.4, 5.8, W.rot);
    L.mat('metal', WHITE);
    for (let k = 1; k < f; k++) L.box(...W.at((W.l * k) / f, 0, 0.14).slice(0, 2), 0.13, 0.3, 6.5, 12.4, W.rot);
  }
  // waiting room: a glazed vault with a great arched window at each end
  const R = 10.9,
    S = 13.2,
    H = 7.2,
    A0 = -47,
    A1 = 0.9;
  L.mat('metal', LEAF);
  const g = vault(L, R, S, H, A0, A1, 16);
  L.mat('metal', [222, 224, 220]);
  for (let k = 0; k <= 8; k++) for (let i = 0; i < 12; i++) L.beam(((a) => [...VAULT.p(a, -Math.cos((Math.PI * i) / 12) * R), S + Math.sin((Math.PI * i) / 12) * H])(A0 + ((A1 - A0) * k) / 8), ((a) => [...VAULT.p(a, -Math.cos((Math.PI * (i + 1)) / 12) * R), S + Math.sin((Math.PI * (i + 1)) / 12) * H])(A0 + ((A1 - A0) * k) / 8), k % 8 ? 0.14 : 0.42);
  // rooflights along the crown
  L.mat('glow', [92, 90, 76]);
  for (let k = 0; k < 8; k++) {
    const a = A0 + 1.2 + ((A1 - A0) * k) / 8,
      b = a + 3.6;
    for (const i of [6.6, 8.4]) L.quad(g(b, i, 0.1), g(b, i + 1, 0.1), g(a, i + 1, 0.1), g(a, i, 0.1));
  }
  arch(L, face(VAULT.p(A1, -R), VAULT.p(A1, R)), R, S, H, 6.4);
  arch(L, face(VAULT.p(A0, R), VAULT.p(A0, -R)), R, S, H, 13.3);
  L.mat('concrete', [140, 140, 134]);
  bx(L, VAULT, -1, 1.2, -10.4, 10.4, -2, 6.4);
  // names
  const front = face(VAULT.p(A1, -R), VAULT.p(A1, R)),
    say = (W, s, y, h, o, t) => L.text(t, W.at(s - L.textWidth(t, h) / 2, y, o), W.rot, h, h * 0.06);
  L.mat('metal', [58, 78, 76]);
  L.box(...front.at(R, 0, 0.35).slice(0, 2), 19, 0.3, 10.6, 13, front.rot, true);
  L.mat('glow', [190, 214, 220]);
  say(front, R, 11.0, 1.6, 0.62, 'ST. GEORGE');
  const west = face(m(-6156.6, -7331.8), m(-6130, -7371.8));
  L.mat('metal', [58, 78, 76]);
  L.box(...west.at(west.l / 2, 0, 1.0).slice(0, 2), 27, 0.3, 13.3, 16, west.rot, true);
  L.mat('glow', [190, 214, 220]);
  say(west, west.l / 2, 13.9, 1.35, 1.27, 'STATEN ISLAND FERRY');
  // pitched green roofs over the fingers, end gables to the water
  for (const s of SLIPS) {
    const W = face(m(...s.a), m(...s.b)),
      c = W.at(W.l / 2, 0, -s.back / 2);
    shed(L, c[0], c[1], s.back + 1.6, W.l + 1.2, 13.9, 17.4, W.rot - Math.PI / 2, 0.12);
    // glazed end wall lit from behind
    L.mat('glow', [104, 92, 66]);
    L.quad(W.at(1.4, 7.4, 0.09), W.at(W.l - 1.4, 7.4, 0.09), W.at(W.l - 1.4, 11.6, 0.09), W.at(1.4, 11.6, 0.09));
    L.mat('metal', WHITE);
    for (const y of [8.7, 10.3]) L.box(...W.at(W.l / 2, 0, 0.2).slice(0, 2), W.l - 2.6, 0.14, y, y + 0.12, W.rot);
  }
  // train shed on the west side
  const P = ms([[-6235.2, -7258.8], [-6272.8, -7309.4], [-6251.2, -7325.4], [-6213.6, -7274.8]]),
    mid = m(-6243.2, -7292.1),
    h = 0.9317;
  L.foot(P);
  L.facade('industrial', [150, 142, 126], { seed: 80 }).prism(P, 0, 9.6, { roof: false });
  L.mat('metal', WHITE);
  band(L, P, 0.4, 9.4, 10);
  shed(L, ...mid, 64, 28, 10, 13.6, h, 0);
  L.mat('metal', [216, 218, 212]).box(...mid, 50, 3, 13, 14.6, h);
  // plant on the roof
  L.mat('metal', [150, 156, 152]);
  for (const [x, k, a, b] of [[-6186, -7300, 9, 5], [-6196, -7316, 7, 5], [-6120, -7352, 7, 4], [-6150, -7288, 8, 4]]) L.box(...m(x, k), a, b, 13.4, 16, 0.5);
  // canopy over the bus ramps
  L.mat('metal', LEAF);
  L.box(...west.at(west.l / 2, 0, 3.2).slice(0, 2), west.l - 4, 6.4, 15.9, 16.25, west.rot, true);
  L.mat('metal', WHITE);
  for (let k = 0; k < 7; k++) {
    const s = 4 + (k * (west.l - 8)) / 6,
      q = west.at(s, 0, 5.4);
    L.rod([q[0], q[1], L.ground(q[0], q[1])], [q[0], q[1], 15.9], 0.16);
  }
  for (const [x, k] of [[-6150, -7352], [-6170, -7344], [-6190, -7345], [-6200, -7250], [-6235, -7240]]) L.light(...m(x, k), 16, [1, 0.84, 0.58]);
}
// arched window: panes, mullions, transoms, rim
function arch(L, W, R, S, H, y0) {
  const top = (s) => S + H * Math.sqrt(Math.max(0, 1 - ((s - R) / R) ** 2)),
    out = [[0.3, y0], [2 * R - 0.3, y0]];
  for (let i = 0; i <= 16; i++) {
    const s = R + (R - 0.3) * Math.cos((Math.PI * i) / 16);
    out.push([s, Math.max(y0 + 0.02, top(s) - 0.15)]);
  }
  L.mat('glow', [98, 94, 76]).slab(W.at(0, 0, 0.05), W.at(W.l, 0, 0.05), 0, out, [], { back: false });
  L.mat('metal', [228, 230, 226]);
  for (let i = 1; i < 12; i++) {
    const s = (2 * R * i) / 12;
    L.box(...W.at(s, 0, 0.2).slice(0, 2), i % 3 ? 0.12 : 0.34, 0.3, y0, top(s) - 0.1, W.rot);
  }
  for (let y = y0 + 2.2; y < S + H - 1; y += 2.2) {
    const x = y <= S ? R - 0.2 : R * Math.sqrt(1 - ((y - S) / H) ** 2) - 0.2;
    L.box(...W.at(R, 0, 0.2).slice(0, 2), x * 2, 0.24, y, y + 0.13, W.rot);
  }
}
// green metal roof with standing seams, gable ends filled in
function shed(L, u, v, lu, lv, y0, y1, rot, hip) {
  L.mat('metal', LEAF).gable(u, v, lu, lv, y0, y1, rot, hip);
  const c = Math.cos(rot),
    s = Math.sin(rot),
    q = (a, b, y) => [u + a * c - b * s, v + a * s + b * c, y],
    n = Math.round(lu / 2.6);
  L.mat('metal', LEAF.map((k) => k * 0.8));
  for (let i = 1; i < n; i++) {
    const a = -lu / 2 + (lu * i) / n;
    if (Math.abs(a) > (lu / 2) * (1 - hip)) continue;
    for (const g of [-1, 1]) L.beam(q(a, (g * lv) / 2, y0 + 0.03), q(a, 0, y1 + 0.03), 0.06);
  }
  L.mat('metal', WHITE).box(u, v, lu * (1 - hip) + 0.3, 0.7, y1 - 0.1, y1 + 0.3, rot);
  L.box(u, v, lu, lv, y0 - 0.45, y0, rot, true);
}

// ---------- slips: hinged ramps, gallows frames and timber racks. The water between is left empty ----------
function slips(L) {
  for (const sl of SLIPS) {
    const W = face(m(...sl.a), m(...sl.b)),
      c = W.l / 2,
      ramp = (s, w, y0, y1, out, t) => {
        // a leaf hinged at the building, its tip out over the water
        const q = (d, o, y) => W.at(s + d, y, o);
        L.quad(q(-w / 2, out, y1), q(w / 2, out, y1), q(w / 2, 0.2, y0), q(-w / 2, 0.2, y0));
        L.quad(q(w / 2, out, y1 - t), q(-w / 2, out, y1 - t), q(-w / 2, 0.2, y0 - t), q(w / 2, 0.2, y0 - t));
        L.quad(q(-w / 2, out, y1 - t), q(w / 2, out, y1 - t), q(w / 2, out, y1), q(-w / 2, out, y1));
      };
    // vehicle ramp between two plate girders
    L.mat('steel', [84, 90, 90]);
    ramp(c, 7.2, 2.7, 2.1, 7.2, 0.4);
    L.mat('metal', STEEL);
    for (const d of [-3.75, 3.75]) {
      L.beam(W.at(c + d, 3.2, 0.2), W.at(c + d, 2.6, 7.3), 0.22);
      L.beam(W.at(c + d, 4.3, 0.2), W.at(c + d, 3.4, 7.3), 0.12);
      for (let k = 0; k < 5; k++) L.beam(W.at(c + d, 3.2 - k * 0.12, 0.3 + k * 1.4), W.at(c + d, 4.1 - k * 0.12, 1 + k * 1.4), 0.08);
    }
    L.mat('trim', [212, 172, 40]);
    L.box(...W.at(c, 0, 7.3).slice(0, 2), 7.4, 0.18, 1.7, 2.2, W.rot);
    // opening behind it
    L.mat('metal', [26, 28, 30]);
    L.quad(W.at(c - 3.6, 1.5, 0.05), W.at(c + 3.6, 1.5, 0.05), W.at(c + 3.6, 5.6, 0.05), W.at(c - 3.6, 5.6, 0.05));
    // passenger ramps to the upper decks
    for (const d of [-6.6, 6.6]) {
      L.mat('metal', [168, 172, 168]);
      ramp(c + d, 2.6, 7.1, 6.7, 6.8, 0.35);
      for (const e of [-1.3, 1.3]) {
        L.mat('bars', [70, 78, 78]);
        L.quad(W.at(c + d + e, 7.1, 0.2), W.at(c + d + e, 6.7, 6.8), W.at(c + d + e, 7.8, 6.8), W.at(c + d + e, 8.2, 0.2));
      }
    }
    // gallows frame that lifts the ramps
    for (const d of [-8.9, 8.9]) {
      const q = W.at(c + d, 0, 4.6);
      L.mat('concrete', [134, 132, 124]).box(q[0], q[1], 2, 2.6, -2, 2.2, W.rot);
      L.mat('metal', STEEL);
      for (const e of [-0.7, 0.7]) L.beam(W.at(c + d + e, 2.2, 4.6), W.at(c + d + e, 14.6, 4.6), 0.18);
      for (let k = 0; k < 6; k++) L.beam(W.at(c + d - 0.7, 2.4 + k * 2, 4.6), W.at(c + d + 0.7, 4.4 + k * 2, 4.6), 0.08);
      L.mat('concrete', [96, 98, 94]).box(q[0], q[1], 1, 1.1, 9.4, 11.6, W.rot, true);
      L.mat('cable', [40, 40, 40]).rod(W.at(c + d * 0.42, 14.6, 4.8), W.at(c + d * 0.42, 3.1, 6.6), 0.04, 4);
    }
    L.mat('metal', STEEL);
    L.beam(W.at(c - 9.8, 14.8, 4.6), W.at(c + 9.8, 14.8, 4.6), 0.3);
    L.beam(W.at(c - 9.8, 13.4, 4.6), W.at(c + 9.8, 13.4, 4.6), 0.16);
    for (let k = 0; k < 8; k++) L.beam(W.at(c - 9.6 + k * 2.4, k % 2 ? 14.7 : 13.5, 4.6), W.at(c - 7.2 + k * 2.4, k % 2 ? 13.5 : 14.7, 4.6), 0.08);
    L.mat('glow', [255, 226, 170]);
    for (const d of [-6, 0, 6]) L.box(...W.at(c + d, 0, 4.9).slice(0, 2), 0.7, 0.3, 13.0, 13.15, W.rot, true);
    L.light(...W.at(c, 0, 8).slice(0, 2), 17, [1, 0.86, 0.6]);
    L.bead(...W.at(c, 0, 5).slice(0, 2), 13);
  }
  let id = 0;
  for (const r of RACKS) {
    // walk along the line in even steps
    const P = [];
    for (let i = 0; i + 1 < r.length; i++) {
      const a = r[i],
        b = r[i + 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 1.75));
      for (let k = 0; k < n; k++) P.push([0, 1, 2].map((j) => a[j] + ((b[j] - a[j]) * k) / n));
    }
    P.push(r[r.length - 1]);
    const line = P.map((q) => m(q[0], q[1])),
      y = P.map((q) => q[2] + 1.25);
    for (const g of [-1, 1]) {
      const wall = shift(line, 1.68 * g),
        out = shift(line, 1.98 * g),
        rail = shift(line, 2.2 * g);
      L.mat('wood', [84, 70, 56]);
      for (let i = 0; i + 1 < P.length; i++) {
        const [a, b, c, d] = g > 0 ? [wall[i], wall[i + 1], y[i + 1], y[i]] : [wall[i + 1], wall[i], y[i], y[i + 1]];
        L.quad([...a, -1.5], [...b, -1.5], [...b, c], [...a, d]);
      }
      L.mat('wood', [104, 86, 66]);
      for (let i = 0; i < P.length; i++) {
        const j = Math.min(i, P.length - 2),
          rot = Math.atan2(line[j + 1][1] - line[j][1], line[j + 1][0] - line[j][0]);
        L.box(...out[i], 0.36, 0.36, -1.5, y[i] + 0.25 + rand(id++) * 0.5, rot);
      }
      L.mat('wood', [122, 104, 80]);
      for (let i = 0; i + 2 < P.length; i += 2) {
        const k = Math.min(P.length - 1, i + 2);
        for (const f of [0.28, 0.6, 0.94]) L.beam([...rail[i], y[i] * f], [...rail[k], y[k] * f], 0.13);
      }
    }
    // cluster of piles at the outer end, with a light
    const e = line[line.length - 1],
      p = line[line.length - 2],
      h = Math.atan2(e[1] - p[1], e[0] - p[0]),
      q = [e[0] + Math.cos(h) * 2.4, e[1] + Math.sin(h) * 2.4],
      top = y[y.length - 1];
    L.mat('wood', [96, 80, 62]);
    for (let k = 0; k < 9; k++) {
      const a = k * 0.6981;
      L.rod([q[0] + Math.cos(a) * 1.7, q[1] + Math.sin(a) * 1.7, -1.5], [q[0] + Math.cos(a) * 1.25, q[1] + Math.sin(a) * 1.25, top + 0.4 + rand(k + id) * 0.5], 0.24, 6);
    }
    L.mat('metal', [54, 58, 58]).cyl(...q, 1.6, top - 0.9, top - 0.5, 12, 1.58, false);
    L.mat('concrete', [120, 118, 110]).cyl(...q, 1.05, top - 0.6, top + 0.2, 10);
    L.mat('metal', [70, 76, 74]).rod([...q, top], [...q, top + 2.4], 0.08, 6);
    L.mat('glow', [255, 190, 110]).ball(...q, top + 2.55, 0.2, 6);
    L.bead(...q, top + 2.6);
  }
}

// ---------- Borough Hall, 1906 ----------
const BRICK = [150, 78, 58],
  LIME = [214, 204, 184];
function boroughHall(L) {
  const F = HALL,
    G = 20.6, // main floor, level with the street behind
    E = 35.4,
    C = F.rect(-14.7, 7.6, -17.9, 17.9),
    wings = [F.rect(-12.2, 16.4, 16.9, 29.4), F.rect(-12.2, 16.4, -29.4, -16.9)],
    parts = [C, ...wings];
  for (const P of parts) {
    L.mat('stone', [188, 178, 158], { flood: 0.1 }).prism(P, 13.5, G, { roof: false });
    for (const y of [16.4, 17.8, 19.2]) L.prism(grow(P, 0.09), y - 1.2, y, { roof: 'same', bottom: true });
    L.mat('brick', BRICK).prism(P, G, E, { roof: false });
    L.mat('stone', LIME, { flood: 0.16 });
    band(L, P, 0.28, G - 0.25, G + 0.3);
    band(L, P, 0.2, 26, 26.45);
    band(L, P, 0.14, 31.1, 31.4);
    band(L, P, 0.35, E - 0.5, E);
    band(L, P, 0.95, E, E + 0.6);
  }
  // rows of windows. Faces run left to right seen from outside
  const p = F.p,
    faces = [
      [p(16.4, 16.9), p(16.4, 29.4), 3], // pavilion fronts
      [p(16.4, -29.4), p(16.4, -16.9), 3],
      [p(7.6, 6.4), p(7.6, 16.9), 3], // the court between them
      [p(7.6, -16.9), p(7.6, -6.4), 3],
      [p(7.6, 16.9), p(16.4, 16.9), 2],
      [p(16.4, -16.9), p(7.6, -16.9), 2],
      [p(16.4, 29.4), p(-12.2, 29.4), 7],
      [p(-12.2, -29.4), p(16.4, -29.4), 7],
      [p(-12.2, 29.4), p(-12.2, 17.9), 3],
      [p(-12.2, -17.9), p(-12.2, -29.4), 3],
      [p(-14.7, 17.9), p(-14.7, 4.4), 4],
      [p(-14.7, -4.4), p(-14.7, -17.9), 4],
    ];
  for (const [a, b, n] of faces) {
    const W = face(a, b),
      s = spread(W.l, n, 0.9);
    windows(L, W, s, 21.9, 24.9, 1.5, LIME, { flood: 0.16, d: 0.26 });
    windows(L, W, s, 27.3, 30, 1.4, LIME, { flood: 0.16 });
    windows(L, W, s, 32.2, 34.1, 1.3, LIME, { flood: 0.16 });
    // keystones and flat hoods over the main floor
    L.mat('stone', LIME, { flood: 0.16 });
    for (const x of s) L.box(...W.at(x, 0, 0.25).slice(0, 2), 2.3, 0.5, 25.25, 25.5, W.rot, true);
  }
  // quoins
  L.mat('stone', LIME, { flood: 0.16 });
  for (const [a, b] of [[16.4, 29.4], [16.4, 16.9], [16.4, -16.9], [16.4, -29.4], [-12.2, 29.4], [-12.2, -29.4], [-14.7, 17.9], [-14.7, -17.9]])
    for (let k = 0; k < 14; k++) {
      const w = k % 2 ? 0.75 : 1.15,
        i = (v, e) => v - Math.sign(v - e) * (w / 2 - 0.08);
      bx(L, F, i(a, 0) - w / 2, i(a, 0) + w / 2, i(b, Math.abs(b) > 17 ? 0 : Math.sign(b) * 23) - w / 2, i(b, Math.abs(b) > 17 ? 0 : Math.sign(b) * 23) + w / 2, G + 0.4 + k * 1.03, G + 1.32 + k * 1.03);
    }
  // steep slate mansards with a copper-green curb, dormers and chimneys
  const Y = E + 0.6;
  for (const [i, P] of parts.entries()) {
    const h = i ? 45 : 43.4;
    L.mat('slate', [90, 96, 104], { seed: 40 });
    L.loft(grow(P, 0.1), Y, grow(P, -1.3), Y + (h - Y) * 0.62);
    L.loft(grow(P, -1.3), Y + (h - Y) * 0.62, grow(P, -2.7), h);
    L.mat('concrete', [104, 106, 104]).flat(grow(P, -2.7), h, 'same');
    L.mat('metal', [110, 146, 128]).prism(grow(P, -2.5), h - 0.2, h + 0.35, { roof: false });
    L.prism(grow(P, -2.9).reverse(), h, h + 0.35, { roof: false });
  }
  const dormers = [
    [p(16.4, 16.9), p(16.4, 29.4), 2],
    [p(16.4, -29.4), p(16.4, -16.9), 2],
    [p(7.6, -16.9), p(7.6, 16.9), 7],
    [p(16.4, 29.4), p(-12.2, 29.4), 5],
    [p(-12.2, -29.4), p(16.4, -29.4), 5],
    [p(-12.2, 29.4), p(-12.2, 17.9), 2],
    [p(-12.2, -17.9), p(-12.2, -29.4), 2],
    [p(-14.7, 17.9), p(-14.7, 4.4), 3],
    [p(-14.7, -4.4), p(-14.7, -17.9), 3],
  ];
  for (const [a, b, n] of dormers) {
    const W = face(a, b);
    for (const s of spread(W.l, n, 1)) {
      if (n === 7 && Math.abs(s - W.l / 2) < 3) continue;
      const c = W.at(s, 0, -1.2);
      L.mat('stone', LIME, { flood: 0.12 }).box(c[0], c[1], 1.9, 2.2, Y + 0.6, Y + 3.3, W.rot);
      L.slab(W.at(s - 1.15, 0, 0.1), W.at(s + 1.15, 0, 0.1), 0.35, [[0, Y + 3.25], [2.3, Y + 3.25], [2.1, Y + 3.7], [1.15, Y + 4.15], [0.2, Y + 3.7]], [], { back: false });
      L.mat('slate', [90, 96, 104], { seed: 40 }).gable(...W.at(s, 0, -1.6).slice(0, 2), 3, 1.9, Y + 3.3, Y + 4, W.rot + Math.PI / 2);
      pane(L, rand(s * 7 + a[0]) < 0.4 ? [84, 60, 32] : null);
      L.quad(W.at(s - 0.6, Y + 1, -0.06), W.at(s + 0.6, Y + 1, -0.06), W.at(s + 0.6, Y + 2.9, -0.06), W.at(s - 0.6, Y + 2.9, -0.06));
    }
  }
  for (const [a, b] of [[3, 27.4], [3, -27.4], [-9, 27.4], [-9, -27.4]]) {
    L.mat('brick', BRICK);
    bx(L, F, a - 1.3, a + 1.3, b - 0.6, b + 0.6, 38, 47.2);
    L.mat('stone', LIME);
    bx(L, F, a - 1.5, a + 1.5, b - 0.8, b + 0.8, 46.7, 47.3, true);
  }
  // limestone centrepiece towards the harbour: three arches, columns, pediment
  L.mat('stone', LIME, { flood: 0.35 });
  const W = face(p(9.2, -6), p(9.2, 6));
  L.wall(p(9.2, -6), p(9.2, 6), G, 26.2, 1.6, [2.4, 6, 9.6].map((c) => ({ c, w: 2.1, y0: G + 0.1, y1: 24.9, kind: 'round', glass: [120, 86, 48] })));
  bx(L, F, 7.6, 9.45, -6.3, 6.3, 26.2, 26.8);
  bx(L, F, 7.5, 8.2, -6, 6, 26.8, 34);
  for (const b of [-5.4, -4.2, -1.8, 1.8, 4.2, 5.4]) L.column(...p(8.75, b), 0.4, 26.8, 33.9, 10);
  bx(L, F, 7.5, 9.35, -6.2, 6.2, 33.9, 35.6, true);
  bx(L, F, 7.5, 9.8, -6.7, 6.7, 35.6, 36.2, true);
  L.slab(p(9.6, -6.6), p(9.6, 6.6), 3, [[0, 36.2], [13.2, 36.2], [11.4, 37.6], [9.2, 38.7], [6.6, 39.1], [4, 38.7], [1.8, 37.6]]);
  windows(L, face(p(8.2, -6), p(8.2, 6)), [3, 6, 9], 27.6, 31.6, 1.5, LIME, { flood: 0.35, lit: 1, t: 0.15 });
  L.mat('trim', [120, 112, 92]);
  disc(L, W, 6, 37.6, 0.45, 0.8, 16);
  // terrace and steps down the slope
  L.mat('stone', [176, 168, 150]);
  bx(L, F, 7.6, 14, -9, 9, 13.5, G - 0.05);
  L.stairs(p(20.6, 0), p(14, 0), 12, L.ground(...p(20.6, 0)), G - 0.05, 20);
  for (const b of [-7.2, 7.2]) {
    L.mat('stone', LIME, { flood: 0.1 });
    bx(L, F, 14, 21, b - 0.6, b + 0.6, 13.5, G + 0.2);
    lamp(L, ...p(20, b), G + 0.2);
  }
  L.light(...p(16, 0), 11, [1, 0.8, 0.5]);
  tower(L, F, -10.9, 0, G);
}
function lamp(L, u, v, y) {
  L.mat('metal', [48, 52, 50]).rod([u, v, y], [u, v, y + 2.6], 0.07, 6);
  L.mat('glow', [255, 214, 140]).ball(u, v, y + 2.85, 0.27, 8);
  L.bead(u, v, y + 2.9);
}
function tower(L, F, a, b, G) {
  const sq = (r) => F.rect(a - r, a + r, b - r, b + r),
    p = F.p,
    r = 3.9,
    sides = (k) => [
      face(p(a + k, b - k), p(a + k, b + k)),
      face(p(a + k, b + k), p(a - k, b + k)),
      face(p(a - k, b + k), p(a - k, b - k)),
      face(p(a - k, b - k), p(a + k, b - k)),
    ],
    lit = { flood: 0.42 };
  L.mat('brick', BRICK).prism(sq(r), 13.5, 55, { roof: false });
  // the shaft: limestone corners, long narrow windows
  L.mat('stone', LIME, lit);
  for (const i of [-1, 1]) for (const j of [-1, 1]) bx(L, F, a + i * r - 0.6, a + i * r + 0.6, b + j * r - 0.6, b + j * r + 0.6, G, 55);
  for (const y of [36.2, 45, 53.6]) band(L, sq(r), 0.75, y, y + 0.6);
  for (const [i, W] of sides(r).entries()) {
    for (const [y0, y1] of [[38, 43.4], [47, 52.2]]) windows(L, W, [2.9, 4.9], y0, y1, 0.75, LIME, { ...lit, t: 0.25, lit: 0.5 });
    if (i === 2) {
      // door to Stuyvesant Place
      windows(L, W, [r], 28, 33, 1.6, LIME, lit);
      L.mat('stone', LIME, lit);
      const q = (s, w, y0, y1, d) => L.box(...W.at(s, 0, d / 2).slice(0, 2), w, d, y0, y1, W.rot, true);
      q(r - 1.8, 0.8, G - 1.2, 25.6, 1.3);
      q(r + 1.8, 0.8, G - 1.2, 25.6, 1.3);
      q(r, 5, 25.6, 26.5, 1.6);
      L.mat('glow', [96, 68, 36]);
      L.quad(W.at(r - 1.3, G - 0.6, 0.08), W.at(r + 1.3, G - 0.6, 0.08), W.at(r + 1.3, 25.4, 0.08), W.at(r - 1.3, 25.4, 0.08));
    }
  }
  // clock stage
  L.mat('stone', LIME, { flood: 0.6 }).prism(sq(r + 0.25), 55, 63.6, { roof: false });
  band(L, sq(r), 0.9, 55, 55.6);
  for (const i of [-1, 1]) for (const j of [-1, 1]) bx(L, F, a + i * (r - 0.3) - 0.75, a + i * (r - 0.3) + 0.75, b + j * (r - 0.3) - 0.75, b + j * (r - 0.3) + 0.75, 55.6, 63.4);
  band(L, sq(r), 0.9, 63, 63.6);
  band(L, sq(r), 1.5, 63.6, 64.3);
  for (const W of sides(r + 0.25)) {
    const c = W.l / 2,
      y = 59.4;
    L.mat('stone', LIME, { flood: 0.6 });
    const ring = [],
      hole = [];
    for (let k = 0; k < 24; k++) {
      const t = (k / 24) * 6.28319;
      ring.push([c + Math.cos(t) * 2.6, y + Math.sin(t) * 2.6]);
      hole.push([c + Math.cos(t) * 2.15, y + Math.sin(t) * 2.15]);
    }
    L.slab(W.at(0, 0, 0.4), W.at(W.l, 0, 0.4), 0.4, ring, [hole], { back: false });
    L.box(...W.at(c, 0, 0.3).slice(0, 2), 4.4, 0.6, 62.2, 62.7, W.rot, true);
    L.mat('glow', [168, 160, 134]);
    disc(L, W, c, y, 0.08, 2.2, 24);
    L.mat('metal', [22, 24, 26]);
    for (let k = 0; k < 12; k++) {
      const t = (k / 12) * 6.28319,
        q = k % 3 ? 1.75 : 1.6;
      L.beam(W.at(c + Math.sin(t) * q, y + Math.cos(t) * q, 0.12), W.at(c + Math.sin(t) * 2, y + Math.cos(t) * 2, 0.12), k % 3 ? 0.05 : 0.085);
    }
    for (const [t, l, w] of [[5.32, 1.15, 0.1], [0.94, 1.75, 0.07]]) L.beam(W.at(c - Math.sin(t) * 0.3, y - Math.cos(t) * 0.3, 0.2), W.at(c + Math.sin(t) * l, y + Math.cos(t) * l, 0.2), w);
  }
  // open lantern under a bell-shaped roof
  const o = p(a, b);
  L.mat('stone', LIME, { flood: 0.6 });
  for (const i of [-1, 1]) for (const j of [-1, 1]) L.ball(...p(a + i * 3.9, b + j * 3.9), 65.2, 0.55, 8);
  L.cyl(...o, 3.3, 64.3, 65.5, 8);
  for (let k = 0; k < 8; k++) L.column(o[0] + Math.cos(k * 0.7854 + F.h) * 2.5, o[1] + Math.sin(k * 0.7854 + F.h) * 2.5, 0.3, 65.5, 69.6, 8);
  L.mat('glow', [110, 78, 42]).cyl(...o, 1.3, 65.5, 69.4, 8);
  L.mat('stone', LIME, { flood: 0.6 }).cyl(...o, 3.2, 69.5, 70.3, 16);
  L.flat(L.ring(...o, 3.2, 16), 69.5, 'same', true);
  L.mat('metal', [104, 142, 124], { flood: 0.4 }).lathe(...o, [[70.3, 2.9], [71.2, 2.6], [72.6, 1.7], [74, 0.8], [75.2, 0.35], [76, 0.3]], 12);
  L.ball(...o, 76.3, 0.45, 8);
  L.rod([...o, 76.5], [...o, 79], 0.07, 5);
}

// ---------- county courthouse, 1919 ----------
function courthouse(L) {
  const F = COURT,
    p = F.p,
    G = 17.6,
    ST = [220, 211, 192],
    lit = { flood: 0.3 },
    wing = F.rect(-39.6, -6, -10.2, 10.2),
    back = F.rect(-55.5, -39.1, -46.4, 15.1);
  // podium and steps
  L.mat('stone', [196, 187, 168], { flood: 0.1 });
  L.prism(F.rect(-39.6, 0.3, -10.9, 10.9), 10, G, { roof: 'same' });
  L.prism(back, 12, G + 0.9, { roof: false });
  const foot = p(9.4, 0);
  L.stairs(foot, p(0.3, 0), 18, L.ground(...foot) - 0.1, G, 22);
  for (const b of [-10, 10]) {
    bx(L, F, 0.3, 5.4, b - 0.95, b + 0.95, 10, G);
    bx(L, F, 5.4, 9.8, b - 0.95, b + 0.95, 10, G - 2);
    lamp(L, ...p(8.6, b), G - 2);
    lamp(L, ...p(4.4, b), G);
  }
  // walls
  L.mat('stone', ST, lit);
  L.prism(wing, G, 28.4, { roof: false });
  L.mat('stone', ST, { flood: 0.12 }).prism(back, G + 0.9, 31, { roof: false });
  band(L, back, 0.25, G + 0.6, G + 1.1);
  const bays = (A, B, n, f, pil = true) => {
    const W = face(A, B),
      s = spread(W.l, n, 0.6);
    windows(L, W, s, 19.4, 23.6, 1.7, ST, { flood: f, d: 0.24 });
    windows(L, W, s, 25.1, 27.4, 1.6, ST, { flood: f, d: 0.16 });
    L.mat('stone', ST, { flood: f });
    if (pil) for (let k = 0; k <= n; k++) {
      const q = W.at(0.6 + ((W.l - 1.2) * k) / n, 0, 0.14);
      L.box(q[0], q[1], 1, 0.4, G + 1.1, 27.6, W.rot);
      L.box(q[0], q[1], 1.3, 0.6, 27.6, 28.4, W.rot, true);
    }
  };
  bays(p(-6, 10.2), p(-39.1, 10.2), 8, 0.2);
  bays(p(-39.1, -10.2), p(-6, -10.2), 8, 0.2);
  bays(p(-39.1, -46.4), p(-39.1, -10.2), 8, 0.12);
  bays(p(-55.5, -46.4), p(-39.1, -46.4), 4, 0.12);
  bays(p(-39.1, 15.1), p(-55.5, 15.1), 4, 0.12);
  bays(p(-55.5, 15.1), p(-55.5, -46.4), 14, 0.1, false);
  // entablature round everything, attic and parapet on the long block
  for (const [P, f] of [[back, 0.12], [F.rect(-39.6, -0.4, -10.3, 10.3), 0.35]]) {
    L.mat('stone', ST, { flood: f });
    L.prism(grow(P, 0.15), 28.4, 30.6, { roof: 'same', bottom: true });
    band(L, P, 0.35, 29.1, 29.3);
    band(L, P, 0.9, 30.6, 31.2);
  }
  L.mat('stone', ST, { flood: 0.1 });
  L.prism(grow(back, -0.9), 31.2, 34, { roof: false });
  band(L, grow(back, -0.9), 0.25, 33.7, 34.1);
  L.mat('concrete', [110, 110, 106]).flat(grow(back, -1), 34.12, 'same');
  // dentils along the portico
  L.mat('stone', ST, lit);
  for (let k = 0; k < 28; k++) bx(L, F, -0.1, 0.35, -10.2 + k * 0.745, -9.85 + k * 0.745, 30.2, 30.6, true);
  // six Corinthian columns, corner piers behind
  for (let k = 0; k < 6; k++) corinthian(L, F, -1.3, -9 + k * 3.6, 0.62, G, 28.4);
  for (const b of [-9.4, 9.4]) bx(L, F, -6.2, -4.6, b - 0.8, b + 0.8, G, 28.4);
  // coffered porch ceiling lit from below
  L.mat('glow', [96, 74, 46]);
  for (let k = 0; k < 5; k++) L.flat(F.rect(-4.8, -2.6, -8.4 + k * 3.6, -6 + k * 3.6), 28.36, 'same', true);
  // doors and windows under the porch
  const W = face(p(-6, -10.2), p(-6, 10.2)),
    c = W.l / 2;
  windows(L, W, [c - 7.2, c - 3.6, c, c + 3.6, c + 7.2], G + 0.4, 22.6, 1.8, ST, { ...lit, t: 0.4, d: 0.4, lit: 1 });
  windows(L, W, [c - 7.2, c - 3.6, c, c + 3.6, c + 7.2], 24.6, 27, 1.5, ST, { ...lit, lit: 1 });
  // pediment and low roof
  const slope = (b) => 31.2 + (1 - Math.abs(b) / 11.2) * 4.4;
  L.mat('metal', [118, 136, 124]);
  L.quad([...p(0.5, -11.2), 31.2], [...p(0.5, 0), 35.9], [...p(-40, 0), 35.9], [...p(-40, -11.2), 31.2].slice(0, 3));
  L.quad([...p(0.5, 0), 35.9], [...p(0.5, 11.2), 31.2], [...p(-40, 11.2), 31.2], [...p(-40, 0), 35.9]);
  L.mat('stone', ST, { flood: 0.4 });
  L.slab(p(-0.3, -10.6), p(-0.3, 10.6), 1, [[0, 31.2], [21.2, 31.2], [10.6, 35.5]]);
  for (const g of [-1, 1]) for (const [o, y, r] of [[0.35, 0.1, 0.3], [0.05, -0.35, 0.22]]) L.beam([...p(o, g * 11.2), slope(11.2) + y], [...p(o, 0), slope(0) + y], r);
  const Y = face(p(-0.3, -10.6), p(-0.3, 10.6));
  L.mat('stone', [198, 188, 168], { flood: 0.3 });
  disc(L, Y, 10.6, 32.9, 0.14, 1.1, 18);
  for (const g of [-1, 1]) L.beam(Y.at(10.6 + g * 1.4, 32.2, 0.12), Y.at(10.6 + g * 4.6, 31.8, 0.12), 0.16);
  L.mat('stone', [128, 116, 96]);
  const t = 'RICHMOND COUNTY COURT HOUSE',
    E = face(p(-0.4, -10.3), p(-0.4, 10.3));
  L.text(t, E.at(E.l / 2 - L.textWidth(t, 0.72) / 2, 29.42, 0.18), E.rot, 0.72, 0.05);
  L.light(...p(6, 0), 12, [1, 0.82, 0.55]);
}
function corinthian(L, F, a, b, r, y0, y1) {
  const [u, v] = F.p(a, b),
    cap = r * 2.3,
    yc = y1 - cap;
  L.box(u, v, r * 2.9, r * 2.9, y0, y0 + 0.3, F.h);
  L.lathe(u, v, [[y0 + 0.3, r * 1.4], [y0 + 0.5, r * 1.36], [y0 + 0.62, r * 1.12], [y0 + 0.78, r * 1.2], [y0 + 0.9, r], [y0 + (yc - y0) * 0.35, r], [yc - 0.12, r * 0.85], [yc - 0.06, r * 0.97], [yc, r * 0.85], [yc + cap * 0.55, r * 0.92], [y1 - 0.2, r * 1.3]], 14);
  // two tiers of leaves and the corner scrolls
  for (let k = 0; k < 8; k++)
    for (const [ph, h0, h1, o] of [[0, 0, 0.42, 1.2], [0.3927, 0.3, 0.72, 1.28]]) {
      const t = k * 0.7854 + ph + F.h,
        x = Math.cos(t),
        y = Math.sin(t);
      L.beam([u + x * r * 0.92, v + y * r * 0.92, yc + cap * h0], [u + x * r * o, v + y * r * o, yc + cap * h1], 0.13);
    }
  for (let k = 0; k < 4; k++) {
    const t = k * 1.5708 + 0.7854 + F.h;
    L.beam([u + Math.cos(t) * r, v + Math.sin(t) * r, yc + cap * 0.6], [u + Math.cos(t) * r * 1.75, v + Math.sin(t) * r * 1.75, y1 - 0.24], 0.13);
  }
  L.box(u, v, r * 2.7, r * 2.7, y1 - 0.2, y1, F.h, true);
}

// ---------- ballpark ----------
const HOME = [-6484.5, -7187.6], // home plate, foul lines along 0.212 and 0.212 + pi/2
  SEAT = [44, 92, 78],
  NAVY = [38, 54, 82];
function ballpark(L) {
  const D = 10, // concourse, level with Richmond Terrace
    y0 = 4.7,
    rows = 16,
    run = 0.86,
    rise = (D - y0) / rows,
    O = ms(PARK),
    N = SEATS.length;
  // concrete steps with a strip of seats on each, broken by aisles
  L.mat('concrete', [150, 148, 142]);
  for (let i = 0; i + 1 < N; i++) {
    L.quad([...SEATS[i + 1], 2.4], [...SEATS[i], 2.4], [...SEATS[i], y0], [...SEATS[i + 1], y0]);
  }
  for (let k = 0; k < rows; k++) {
    const a = shift(SEATS, k * run),
      b = shift(SEATS, (k + 1) * run),
      y = y0 + k * rise;
    for (let i = 0; i + 1 < N; i++) {
      L.mat('concrete', [150, 148, 142]);
      L.quad([...a[i + 1], y], [...a[i], y], [...b[i], y], [...b[i + 1], y]);
      L.quad([...b[i + 1], y], [...b[i], y], [...b[i], y + rise], [...b[i + 1], y + rise]);
      const l = Math.hypot(a[i + 1][0] - a[i][0], a[i + 1][1] - a[i][1]),
        n = Math.max(1, Math.round(l / 9)),
        gap = 0.55 / (l / n);
      L.mat('trim', SEAT);
      const at = (P, Q, t, f, h) => [P[i][0] + (P[i + 1][0] - P[i][0]) * t + (Q[i][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * t + (Q[i][1] - P[i][1]) * f, h];
      for (let j = 0; j < n; j++) {
        const s = (j + gap) / n,
          e = (j + 1 - gap) / n;
        L.quad(at(a, b, e, 0.35, y + 0.42), at(a, b, s, 0.35, y + 0.42), at(a, b, s, 0.78, y + 0.44), at(a, b, e, 0.78, y + 0.44));
        L.quad(at(a, b, e, 0.78, y + 0.44), at(a, b, s, 0.78, y + 0.44), at(a, b, s, 0.9, y + 0.86), at(a, b, e, 0.9, y + 0.86));
        L.quad(at(a, b, e, 0.35, y), at(a, b, s, 0.35, y), at(a, b, s, 0.35, y + 0.42), at(a, b, e, 0.35, y + 0.42));
        L.quad(at(a, b, s, 0.92, y), at(a, b, e, 0.92, y), at(a, b, e, 0.92, y + 0.86), at(a, b, s, 0.92, y + 0.86));
      }
    }
  }
  const edge = shift(SEATS, rows * run),
    deck = [...edge, O[4], O[3], O[2], O[1], O[0]];
  L.mat('concrete', [140, 138, 132]).flat(deck, D, 'same');
  // ends of the stand
  for (const e of [0, N - 1]) {
    const A = SEATS[e],
      B = edge[e],
      W = e ? face(A, B) : face(B, A),
      l = W.l;
    L.mat('concrete', [140, 138, 132]).slab(W.at(0, 0), W.at(l, 0), 0.3, e ? [[0, 1], [l, 1], [l, D + 1], [0, y0 + 1]] : [[0, 1], [l, 1], [l, y0 + 1], [0, D + 1]]);
  }
  L.quad([...O[0], 1], [...edge[0], 1], [...edge[0], D], [...O[0], D]);
  L.quad([...edge[N - 1], 1], [...O[4], 1], [...O[4], D], [...edge[N - 1], D]);
  railing(L, [edge[0], O[0]], D);
  railing(L, [O[4], edge[N - 1]], D);
  // street walls: a stone base, brick arcade, green pitched roof
  const sides = [[O[0], O[1]], [O[1], O[2]], [O[2], O[3]], [O[3], O[4]]];
  for (const [k, [a, b]] of sides.entries()) {
    const W = face(a, b),
      n = Math.max(1, Math.round((W.l - 8) / 6.4)),
      long = k === 1 || k === 2;
    L.mat('concrete', [164, 156, 140]).quad([...a, 1.5], [...b, 1.5], [...b, D], [...a, D]);
    if (!long) {
      railing(L, [a, b], D, 1);
      continue;
    }
    L.mat('brick', [156, 88, 66]);
    L.wall(a, b, D, 15, 0.6, Array.from({ length: n }, (_, i) => ({ c: 4 + ((W.l - 8) * (i + 0.5)) / n, w: 4.2, y0: D + 0.02, y1: 14, kind: 'segment' })));
    if (k === 2) {
      // shopfronts below, on the lower street
      L.facade('industrial', [156, 92, 70], { shop: true, seed: 90 }).quad(W.at(6, 2.2, 0.1), W.at(W.l - 6, 2.2, 0.1), W.at(W.l - 6, 9.4, 0.1), W.at(6, 9.4, 0.1));
      L.mat('stone', [204, 194, 172]).box(...W.at(W.l / 2, 0, 0.15).slice(0, 2), W.l - 10, 0.5, 9.4, 9.9, W.rot, true);
    }
    L.mat('stone', [204, 194, 172]).box(...W.at(W.l / 2, 0, 0.1).slice(0, 2), W.l, 0.9, 14.9, 15.4, W.rot, true);
    // roof, open to the concourse on posts
    const c = W.at(W.l / 2, 0, -4.4);
    shed(L, c[0], c[1], W.l - 1, 10, 15.8, 18, W.rot, 0.1);
    L.mat('metal', NAVY);
    for (let i = 0; i <= n; i += 2) {
      const q = W.at(4 + ((W.l - 8) * i) / n, 0, -8.8);
      L.rod([q[0], q[1], D], [q[0], q[1], 15.4], 0.17, 6);
    }
    L.mat('glow', [200, 160, 100]);
    for (let i = 0; i < n; i += 2) L.box(...W.at(4 + ((W.l - 8) * (i + 0.5)) / n, 0, -4.4).slice(0, 2), 1.6, 0.3, 15.1, 15.2, W.rot, true);
    for (let i = 0; i < 5; i++) L.light(...W.at((W.l * (i + 0.5)) / 5, 0, 4).slice(0, 2), 13, [1, 0.8, 0.52]);
  }
  // entrance pavilions at the corners
  for (const [x, n, s, h] of [[-6494.5, -7253.5, 11, 21], [-6554, -7141.5, 8, 18.5], [-6374.5, -7188, 8, 18.5]]) {
    const c = m(x, n),
      r = 0.52;
    L.mat('brick', [156, 88, 66]).box(...c, s, s, 1.5, h, r);
    L.mat('stone', [204, 194, 172]).box(...c, s + 0.8, s + 0.8, h - 0.6, h, r, true);
    L.box(...c, s + 0.4, s + 0.4, D - 0.3, D + 0.3, r, true);
    L.mat('metal', LEAF).gable(...c, s + 1.4, s + 1.4, h, h + s * 0.55, r, 1);
    const R = L.rect(...c, s, s, r);
    for (let k = 0; k < 4; k++) windows(L, face(R[k], R[(k + 1) % 4]), [s / 2], D + 1, h - 1.6, s * 0.42, [204, 194, 172], { t: 0.4, lit: 1 });
  }
  // suites and press box behind the plate
  const part = SEATS.slice(2, 10),
    fr = shift(part, 15.2),
    bk = shift(part, 22.5),
    box = [...fr, ...bk.slice().reverse()];
  L.mat('metal', [198, 200, 192]).prism(box, 13.2, 14.2, { roof: false, bottom: true });
  L.facade('modern', [170, 168, 156], { seed: 33 }).prism(box, 14.2, 17.8, { roof: false });
  const cv = [...shift(part, 9.5), ...bk.slice().reverse()];
  L.mat('metal', LEAF);
  for (let i = 0; i + 1 < part.length; i++) {
    const a = shift(part, 8.5),
      b = shift(part, 23.3);
    L.quad([...a[i + 1], 19.6], [...a[i], 19.6], [...b[i], 18.1], [...b[i + 1], 18.1]);
    L.quad([...a[i], 19.35], [...a[i + 1], 19.35], [...b[i + 1], 17.85], [...b[i], 17.85]);
    L.quad([...a[i + 1], 19.35], [...a[i], 19.35], [...a[i], 19.62], [...a[i + 1], 19.62]);
    L.quad([...b[i], 17.85], [...b[i + 1], 17.85], [...b[i + 1], 18.12], [...b[i], 18.12]);
  }
  L.mat('glow', [150, 118, 74]);
  for (let i = 0; i + 1 < part.length; i++) {
    const a = shift(part, 15.1);
    L.quad([...a[i + 1], 15.2], [...a[i], 15.2], [...a[i], 16.9], [...a[i + 1], 16.9]);
  }
  L.mat('metal', NAVY);
  for (const [i, q] of fr.entries()) {
    L.rod([...q, D], [...q, 14.2], 0.22, 6);
    L.rod([...bk[i], D], [...bk[i], 14.2], 0.22, 6);
    L.beam([...q, 17.6], [...cv[i], 19.4], 0.12);
  }
  field(L);
  // floodlight masts
  const plate = m(-6462, -7150);
  for (const [x, n, base] of [[-6522, -7106, D], [-6524, -7168, D], [-6511, -7223, D], [-6446, -7222, D], [-6398, -7196, D], [-6493, -7071, 3.2], [-6384, -7127, 3]]) {
    const q = m(x, n),
      T = 37,
      f = Math.atan2(plate[1] - q[1], plate[0] - q[0]),
      W = face([q[0] + Math.sin(f) * 3.2, q[1] - Math.cos(f) * 3.2], [q[0] - Math.sin(f) * 3.2, q[1] + Math.cos(f) * 3.2]);
    L.mat('metal', [168, 172, 172]).rod([...q, base - 0.5], [...q, T + 3], 0.42, 8, 0.22);
    for (let k = 0; k < 4; k++) {
      L.mat('metal', [112, 118, 118]);
      L.box(...W.at(W.l / 2, 0, 0.25).slice(0, 2), 6.6, 0.16, T - 0.9 + k * 1.15, T - 0.78 + k * 1.15, W.rot, true);
      for (let j = 0; j < 7; j++) {
        const s = 0.35 + j * 0.95,
          y = T - 0.7 + k * 1.15;
        L.mat('metal', [58, 62, 62]);
        L.box(...W.at(s, 0, 0.35).slice(0, 2), 0.72, 0.3, y - 0.04, y + 0.74, W.rot, true);
        L.mat('glow', [214, 224, 232]);
        L.quad(W.at(s - 0.31, y + 0.02, 0.54), W.at(s + 0.31, y + 0.02, 0.54), W.at(s + 0.31, y + 0.68, 0.53), W.at(s - 0.31, y + 0.68, 0.53));
      }
    }
    L.bead(q[0], q[1], T + 1);
  }
  for (const [x, n, r] of [[-6470, -7170, 34], [-6440, -7130, 34], [-6480, -7110, 30], [-6420, -7155, 30], [-6440, -7090, 26]]) L.light(...m(x, n), r, [0.8, 0.88, 0.95]);
}
function field(L) {
  const h1 = 0.212,
    at = (d, h, s = 0) => [HOME[0] + Math.cos(h) * d - Math.sin(h) * s - X0, HOME[1] + Math.sin(h) * d + Math.cos(h) * s - N0],
    on = (q, k = 0.07) => [q[0], q[1], L.ground(q[0], q[1]) + k];
  // foul lines and bases
  L.mat('trim', [226, 226, 218]);
  for (const h of [h1, h1 + Math.PI / 2])
    for (let d = 1.2; d < 96; d += 4.74) {
      const e = d + 4.74;
      L.quad(on(at(d, h, -0.06)), on(at(e, h, -0.06)), on(at(e, h, 0.06)), on(at(d, h, 0.06)));
    }
  for (const q of [at(27.4, h1), at(27.4, h1, 27.4), at(27.4, h1 + Math.PI / 2), at(0, h1)]) L.box(...q, 0.5, 0.5, L.ground(...q), L.ground(...q) + 0.13, h1);
  const pm = at(18.4, h1 + Math.PI / 4);
  L.mat('concrete', [140, 98, 66]).cyl(...pm, 2.7, L.ground(...pm) - 0.1, L.ground(...pm) + 0.26, 16, 1.2);
  // padded fence round the outfield, low enough to see the harbour over
  const fence = ms([[-6505.8, -7091.4], [-6500, -7085.4], [-6489, -7077.2], [-6479.8, -7073.4], [-6469.6, -7071.2], [-6460, -7070.8], [-6447.6, -7072.4], [-6436, -7077], [-6425.6, -7082.2], [-6413, -7095], [-6402.8, -7106.6], [-6395.6, -7120], [-6389.8, -7133.6], [-6388.4, -7150.2], [-6390.6, -7164.8]]);
  for (let i = 0; i + 1 < fence.length; i++) {
    const a = fence[i],
      b = fence[i + 1],
      g = Math.min(L.ground(...a), L.ground(...b));
    L.mat('trim', [34, 78, 58]).slab(b, a, 0.25, [[0, g - 0.6], [Math.hypot(b[0] - a[0], b[1] - a[1]), g - 0.6], [Math.hypot(b[0] - a[0], b[1] - a[1]), g + 2.4], [0, g + 2.4]]);
    L.mat('trim', [214, 178, 52]).beam([...a, g + 2.45], [...b, g + 2.45], 0.09);
  }
  for (const h of [h1, h1 + Math.PI / 2]) {
    const q = at(97.4, h);
    L.mat('trim', [226, 190, 50]).rod([...q, 2.6], [...q, 15], 0.12, 6);
  }
  // dugout roofs
  for (const [a, b] of [[SEATS[2], SEATS[3]], [SEATS[7], SEATS[8]]]) {
    const W = face(b, a),
      q = W.at(W.l / 2, 0, 1.3);
    L.mat('concrete', [120, 118, 112]).box(q[0], q[1], 20, 2.6, 2.6, 4.3, W.rot);
    L.mat('trim', [36, 74, 58]).box(q[0], q[1], 20.6, 3.1, 4.3, 4.55, W.rot, true);
    L.mat('metal', [24, 26, 28]).quad(W.at(W.l / 2 - 9.6, 3.4, 2.63), W.at(W.l / 2 + 9.6, 3.4, 2.63), W.at(W.l / 2 + 9.6, 4.2, 2.63), W.at(W.l / 2 - 9.6, 4.2, 2.63));
  }
  // net behind the plate
  L.mat('cable', [60, 62, 64]);
  const net = shift(SEATS.slice(3, 9), -0.4);
  for (const q of net) L.rod([...q, 3], [...q, 13], 0.09, 5);
  for (let i = 0; i + 1 < net.length; i++) for (const y of [6.8, 9, 11, 13]) L.rod([...net[i], y], [...net[i + 1], y], 0.02, 3);
  // scoreboard in left centre, facing the plate
  const S = m(-6479, -7067),
    H = m(...HOME),
    f = Math.atan2(H[1] - S[1], H[0] - S[0]),
    W = face([S[0] + Math.sin(f) * 7, S[1] - Math.cos(f) * 7], [S[0] - Math.sin(f) * 7, S[1] + Math.cos(f) * 7]);
  L.mat('metal', NAVY);
  for (const s of [2, 7, 12]) L.box(...W.at(s, 0, -0.4).slice(0, 2), 0.5, 0.5, 1.5, 6.4, W.rot);
  L.box(...W.at(7, 0, -0.4).slice(0, 2), 14, 0.7, 6.4, 13.2, W.rot, true);
  L.mat('metal', [16, 18, 20]);
  L.quad(W.at(0.4, 6.8, 0), W.at(13.6, 6.8, 0), W.at(13.6, 11.2, 0), W.at(0.4, 11.2, 0));
  L.mat('glow', [190, 150, 60]);
  L.text('123456789', W.at(4.2, 10.1, 0.05), W.rot, 0.62, 0.04);
  L.text('010020000', W.at(4.2, 8.8, 0.05), W.rot, 0.72, 0.05);
  L.text('00130001', W.at(4.2, 7.5, 0.05), W.rot, 0.72, 0.05);
  L.mat('trim', [222, 222, 214]);
  L.text('HOME', W.at(0.8, 7.55, 0.05), W.rot, 0.55, 0.04);
  L.text('AWAY', W.at(0.8, 8.85, 0.05), W.rot, 0.55, 0.04);
}

// ---------- Postcards, 2004: two white wings framing the skyline ----------
function postcards(L) {
  const h = 0.938, // towards the World Trade Center
    F = frame(-6432.5, -7060, h),
    y = Math.max(...[[-8, -6], [-8, 6], [0, 0]].map((q) => L.ground(...F.p(...q)))) + 0.12;
  L.mat('stone', [168, 164, 156]);
  const pad = F.rect(-8.5, 8, -6.5, 6.5);
  L.foot(pad, y).flat(pad, y, 'same');
  L.mat('stone', [120, 118, 114]).flat(F.rect(-8.5, 8, -1.5, 1.5), y + 0.03, 'same');
  const n = 14,
    k = 6;
  for (const g of [-1, 1]) {
    // t 0..1 along the wall towards the harbour, r 0..1 up it. The top edge sweeps up and the face curls outwards
    const P = (t, r, inner) => {
      const s = -6 + 12 * t + 0.9 * r * r * (t - 0.35),
        H = 6.2 + 2.8 * Math.sin(t * 1.5708) ** 1.4,
        o = 1.75 + 0.5 * (2 * t - 1) ** 2 + (0.5 + 0.9 * t) * r ** 2.2,
        d = inner ? 0 : 0.55 - 0.37 * r;
      return [...F.p(s, g * (o + d)), y + H * r];
    };
    L.mat('trim', [238, 240, 240], { flood: 0.75, tint: 'cool' });
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const q = (a, b, c) => P(a / n, b / k, c);
        for (const c of [true, false]) {
          const e = [q(i, j, c), q(i + 1, j, c), q(i + 1, j + 1, c), q(i, j + 1, c)];
          L.quad(...(g > 0 === c ? e : e.reverse()));
        }
      }
    for (let j = 0; j < k; j++)
      for (const t of [0, 1]) {
        const e = [P(t, j / k, true), P(t, j / k, false), P(t, (j + 1) / k, false), P(t, (j + 1) / k, true)];
        L.quad(...((g > 0) === (t === 1) ? e : e.reverse()));
      }
    for (let i = 0; i < n; i++) {
      const e = [P(i / n, 1, true), P((i + 1) / n, 1, true), P((i + 1) / n, 1, false), P(i / n, 1, false)];
      L.quad(...(g > 0 ? e : e.reverse()));
    }
    // light set in the paving at the foot of each wing
    L.mat('glow', [150, 160, 170]).box(...F.p(0, g * 1.45), 11, 0.08, y, y + 0.05, h);
  }
  L.light(...F.p(0, 0), 9, [0.75, 0.85, 1]);
  L.light(...F.p(7, 0), 6, [0.75, 0.85, 1]);
}

// ---------- from kilometres away ----------
function farAway(L) {
  const T = ms(TERMINAL),
    F = HALL,
    C = COURT;
  L.mat('concrete', [104, 106, 102]).prism(T, -1, 6.2, { roof: false });
  L.facade('glass', [120, 150, 146], { seed: 61 }).prism(T, 6.2, 12.6, { roof: false });
  L.mat('metal', WHITE).prism(T, 12.6, 14, { roof: false });
  L.mat('concrete', [92, 112, 58]).flat(T, 13.6, 'same');
  L.mat('metal', LEAF);
  vault(L, 10.9, 13.2, 7.2, -47, 0.9, 8);
  L.mat('glow', [80, 76, 60]);
  const W = face(VAULT.p(1, -10.9), VAULT.p(1, 10.9));
  L.slab(W.at(0, 0), W.at(W.l, 0), 0, [[1, 6.4], [20.8, 6.4], [20.8, 14], [18, 18], [10.9, 20.2], [3.8, 18], [1, 14]], [], { back: false });
  L.mat('metal', LEAF);
  for (const s of SLIPS) {
    const w = face(m(...s.a), m(...s.b)),
      c = w.at(w.l / 2, 0, -s.back / 2);
    L.gable(c[0], c[1], s.back + 1.6, w.l + 1.2, 13.9, 17.4, w.rot - Math.PI / 2, 0.12);
  }
  L.facade('industrial', [150, 142, 126], { seed: 80 }).box(...m(-6243.2, -7292.1), 63, 27, 0, 10, 0.9317);
  L.mat('metal', LEAF).gable(...m(-6243.2, -7292.1), 64, 28, 10, 13.6, 0.9317);
  L.mat('wood', [100, 84, 66]);
  for (const r of RACKS) for (let i = 0; i + 1 < r.length; i++) {
    const a = m(...r[i]),
      b = m(...r[i + 1]),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l, 4, -1, (r[i][2] + r[i + 1][2]) / 2 + 1.3, Math.atan2(b[1] - a[1], b[0] - a[0]));
  }
  // Borough Hall
  for (const [a0, a1, b0, b1, h] of [[-14.7, 7.6, -17.9, 17.9, 43.4], [-12.2, 16.4, 16.9, 29.4, 45], [-12.2, 16.4, -29.4, -16.9, 45]]) {
    const P = F.rect(a0, a1, b0, b1);
    L.facade('brick', BRICK, { seed: 40 }).prism(P, 13.5, 35.4, { roof: false });
    L.mat('stone', LIME, { flood: 0.16 }).prism(grow(P, 0.8), 35.2, 36, { roof: 'same' });
    L.mat('slate', [90, 96, 104], { seed: 40 }).loft(P, 36, grow(P, -2.6), h).flat(grow(P, -2.6), h, 'same');
  }
  const t = (r) => F.rect(-10.9 - r, -10.9 + r, -r, r),
    o = F.p(-10.9, 0);
  L.mat('brick', BRICK).prism(t(4.2), 30, 55, { roof: false });
  L.mat('stone', LIME, { flood: 0.6 }).prism(t(4.5), 55, 64, { roof: 'same' });
  L.cyl(...o, 2.8, 64, 70, 8);
  L.mat('metal', [104, 142, 124], { flood: 0.4 }).lathe(...o, [[70, 3], [72.6, 1.7], [75, 0.4], [79, 0.1]], 8);
  L.mat('glow', [168, 160, 134]);
  for (const [a, b, c, d] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) {
    const f = face(F.p(-10.9 + a * 4.6, b * 4.6), F.p(-10.9 + c * 4.6, d * 4.6));
    disc(L, f, f.l / 2, 59.4, 0.06, 2.2, 10);
  }
  // courthouse
  const ST = [220, 211, 192];
  L.facade('civic', ST, { flood: 0.15 }).prism(C.rect(-55.5, -39.1, -46.4, 15.1), 12, 34, {});
  L.facade('civic', ST, { flood: 0.25 }).prism(C.rect(-39.5, -6, -10.3, 10.3), 10, 31, { roof: false });
  L.mat('stone', ST, { flood: 0.35 });
  bx(L, C, -6, 0.3, -10.9, 10.9, 10, 17.6);
  for (let k = 0; k < 6; k++) bx(L, C, -1.9, -0.7, -9.6 + k * 3.6, -8.4 + k * 3.6, 17.6, 28.4);
  bx(L, C, -6, 0, -10.6, 10.6, 28.4, 31.2, true);
  L.gable(...C.p(-19.6, 0), 40, 22, 31.2, 35.8, C.h);
  // ballpark
  const back = shift(SEATS, 13.8),
    O = ms(PARK);
  L.mat('trim', [84, 112, 100]);
  for (let i = 0; i + 1 < SEATS.length; i++) L.quad([...SEATS[i + 1], 4.5], [...SEATS[i], 4.5], [...back[i], 10.2], [...back[i + 1], 10.2]);
  L.mat('concrete', [140, 138, 132]).flat([...back, O[4], O[3], O[2], O[1], O[0]], 10, 'same');
  L.facade('industrial', [156, 92, 70], { seed: 90 });
  for (let i = 0; i < 4; i++) L.quad([...O[i], 1.5], [...O[i + 1], 1.5], [...O[i + 1], i % 3 ? 15.4 : 10], [...O[i], i % 3 ? 15.4 : 10]);
  L.mat('metal', LEAF);
  for (const i of [1, 2]) {
    const w = face(O[i], O[i + 1]),
      c = w.at(w.l / 2, 0, -4.4);
    L.gable(c[0], c[1], w.l - 1, 10, 15.6, 18, w.rot, 0.1);
  }
  const part = SEATS.slice(2, 10);
  L.prism([...shift(part, 9), ...shift(part, 23).reverse()], 14.2, 18.8, { roof: 'same' });
  for (const [x, n] of [[-6522, -7106], [-6524, -7168], [-6511, -7223], [-6446, -7222], [-6398, -7196], [-6493, -7071], [-6384, -7127]]) {
    const q = m(x, n);
    L.mat('metal', [168, 172, 172]).beam([...q, 3], [...q, 40], 0.35);
    L.mat('glow', [150, 158, 164]).box(...q, 0.6, 6, 36.4, 40.6, Math.atan2(-7150 - n, -6462 - x));
  }
  const pc = frame(-6432.5, -7060, 0.938);
  L.mat('trim', [238, 240, 240], { flood: 0.75, tint: 'cool' });
  for (const g of [-1, 1]) bx(L, pc, -6, 6, g * 2.2 - 0.3, g * 2.2 + 0.3, 0.5, 9.5);
}
