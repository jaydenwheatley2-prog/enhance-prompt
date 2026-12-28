// Washington Square: the marble arch (Stanford White, 1892), the park's fountain, and the Jefferson Market Library
// (Withers and Vaux, 1877) up on Sixth Avenue. Origin: the middle of the arch. u runs along it to the east, v to Fifth Avenue.
const ARCH = [[234.8, 2360.2], [251, 2350], [254.8, 2356], [238.6, 2366.2]];
const LIB = [[85, 2741.2], [86.8, 2742.8], [87.4, 2746], [86.2, 2748.2], [83.6, 2749.6], [81, 2749.2], [79.4, 2747.8], [63, 2745.2], [63.4, 2742.4], [64.6, 2742.6], [65, 2739.6], [59.4, 2737.8], [56.6, 2733], [58.8, 2727.6], [56.6, 2723.6], [58.8, 2719.2], [65, 2715.6], [62.8, 2711.6], [67.2, 2709.2]];
const PI = Math.PI;
landmark({
  name: 'Washington Square Arch',
  at: [244.8, 2358.1],
  yaw: -0.562,
  clear: [{ poly: ARCH, open: true }, LIB],
  top: 52,
  look: 11,
  range: 1500,
  build(L) {
    arch(L);
    tree(L);
    fountain(L);
    library(L);
  },
  far(L) {
    farArch(L);
    farLibrary(L);
  },
});

// ---------------------------------------------------------------- the arch
const MARBLE = [228, 223, 211],
  W = 8.5, // half the width
  H = 2.9, // half the depth
  O = 4.5, // half the opening
  SP = 9.5; // where the arch springs; its crown is at 14
const marble = (L, flood, rgb = MARBLE) => L.mat('stone', rgb, { flood: flood * 0.38 });
// a small three-sided drop or bulb, r wide and 2h tall
function gem(L, u, v, y, r, h, a = 0) {
  const g = [0, 1, 2].map((i) => [u + Math.cos(a + i * 2.0944) * r, v + Math.sin(a + i * 2.0944) * r, y]);
  for (let i = 0; i < 3; i++) {
    const p = g[i], q = g[(i + 1) % 3];
    L.tri(p, q, [u, v, y + h]);
    L.tri(q, p, [u, v, y - h]);
  }
}
// a face of the arch: s to the viewer's right, y up, o out of the wall -> [u, v, y]
const north = (s, y, o = 0) => [-s, H + o, y],
  south = (s, y, o = 0) => [s, -H - o, y],
  east = (s, y, o = 0) => [W + o, s, y],
  west = (s, y, o = 0) => [-W - o, -s, y];
// a flat shape on a face; its front stands `out` from the wall
function relief(L, f, out, depth, outline, holes = []) {
  const m = (r) => r.map(([s, y]) => [s + 20, y]);
  L.slab(f(-20, 0, out).slice(0, 2), f(20, 0, out).slice(0, 2), depth, m(outline), holes.map(m), { back: false, base: 0 });
}
const rc = (a, b, y0, y1) => [[a, y0], [b, y0], [b, y1], [a, y1]];
const arc = (r, a, b, n, cy = SP) => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos(a + ((b - a) * i) / n), cy + r * Math.sin(a + ((b - a) * i) / n)]);
const frame = (L, f, a, b, y0, y1, w, out) => relief(L, f, out, out, rc(a, b, y0, y1), [rc(a + w, b - w, y0 + w, y1 - w)]);
const star = (s, y, r) => Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.42 : r, t = PI / 2 + (i * PI) / 5; return [s + q * Math.cos(t), y + q * Math.sin(t)]; });
const bar = (L, f, a, b, r0, r1 = r0, n = 6) => L.rod(f(...a), f(...b), r0, n, r1);
function knob(L, f, s, y, o, r, n = 8) {
  const [u, v] = f(s, y, o);
  L.ball(u, v, y, r, n);
}
function arch(L) {
  const both = [north, south];
  L.mat('stone', [150, 147, 140]);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) {
      const g = (a, b) => { const u = -10.4 + a * 2.6, v = -4.4 + b * 2.2; return [u, v, L.ground(u, v) + 0.07]; }, d = (p) => [p[0], p[1], p[2] - 0.3];
      const c = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)];
      L.quad(...c);
      if (!j) L.quad(d(c[0]), d(c[1]), c[1], c[0]);
      if (j === 3) L.quad(d(c[2]), d(c[3]), c[3], c[2]);
      if (!i) L.quad(d(c[3]), d(c[0]), c[0], c[3]);
      if (i === 7) L.quad(d(c[1]), d(c[2]), c[2], c[1]);
    }
  // a moulding round a block: from projection o0 at y0 to o1 at y1
  const band = (u, lu, y0, o0, y1, o1 = o0) => {
    const a = L.rect(u, 0, lu + 2 * o0, 2 * H + 2 * o0), b = L.rect(u, 0, lu + 2 * o1, 2 * H + 2 * o1);
    if (o0 > 0) L.flat(a, y0, 'same', true);
    L.loft(a, y0, b, y1, { roof: 'same' });
  };
  // piers: a tall stepped base, a plain shaft, an impost moulding
  for (const u of [-6.5, 6.5]) {
    marble(L, 0.55);
    band(u, 4, -0.5, 0.55, 0.55);
    band(u, 4, 0.55, 0.42, 1);
    band(u, 4, 1, 0.42, 1.3, 0.14);
    band(u, 4, 1.3, 0.1, 2.85);
    band(u, 4, 2.85, 0.14, 3.1, 0.36);
    band(u, 4, 3.1, 0.36, 3.3);
    band(u, 4, 3.3, 0.2, 3.5, 0.05);
    marble(L, 0.6);
    band(u, 4, 8.85, 0.06, 9.05, 0.14);
    band(u, 4, 9.05, 0.14, 9.3, 0.34);
    band(u, 4, 9.3, 0.38, 9.55);
  }
  const up = arc(O, PI, 0, 28);
  for (const f of both) {
    marble(L, 0.5);
    for (const k of [-1, 1]) relief(L, f, 0, 0, rc(k * 6.5 - 2, k * 6.5 + 2, 0, SP));
    marble(L, 0.38);
    relief(L, f, 0, 0, [[-W, SP], ...up, [W, SP], [W, 16], [-W, 16]]);
  }
  for (const f of [east, west]) {
    marble(L, 0.3);
    relief(L, f, 0, 0, rc(-H, H, 0, 16));
    marble(L, 0.36);
    frame(L, f, -2.1, 2.1, 4, 8.5, 0.22, 0.1);
    frame(L, f, -2.1, 2.1, 10.1, 15.5, 0.22, 0.1);
    wreath(L, f, 0, 12.8, 0.95, 0.1);
  }
  // the passage: walls, coffered vault, the little door to the stair in the west pier
  for (const k of [-1, 1]) {
    for (const [a, b, fl] of [[0, 4, 0.9], [4, 7, 0.75], [7, SP, 0.65]]) {
      marble(L, fl);
      const q = [[O * k, -H * k, a], [O * k, H * k, a], [O * k, H * k, b], [O * k, -H * k, b]];
      L.quad(q[1], q[0], q[3], q[2]);
    }
    marble(L, 0.8);
    const f = (s, y, o = 0) => [k * (O - o), -s * k, y];
    frame(L, f, -2.2, 2.2, 4, 8.5, 0.2, 0.08);
    if (k < 0) {
      relief(L, f, 0.62, 0.5, [...rc(-0.85, 0.85, 0, 3.05)], [rc(-0.55, 0.55, 0.12, 2.6)]);
      L.mat('wood', [92, 66, 44], { flood: 0.4 });
      relief(L, f, 0.58, 0.02, rc(-0.55, 0.55, 0.12, 2.6));
      L.mat('metal', [150, 120, 60]);
      knob(L, f, 0.38, 1.25, 0.62, 0.06, 6);
    }
  }
  marble(L, 0.62, [206, 200, 187]);
  for (let i = 0; i < 28; i++) {
    const a = up[i], b = up[i + 1];
    L.quad([a[0], -H, a[1]], [a[0], H, a[1]], [b[0], H, b[1]], [b[0], -H, b[1]]);
  }
  marble(L, 0.85);
  const NC = 13;
  for (let i = 0; i <= NC; i++) {
    const t = (i / NC) * PI, c = Math.cos(t) * (O - 0.02), s = SP + Math.sin(t) * (O - 0.02);
    L.beam([c, -H + 0.03, s], [c, H - 0.03, s], 0.11);
  }
  for (let j = 0; j <= 5; j++) {
    const v = -H + 0.14 + (j * (2 * H - 0.28)) / 5, r = arc(O - 0.03, 0, PI, 26);
    for (let i = 0; i < 26; i++) L.beam([r[i][0], v, r[i][1]], [r[i + 1][0], v, r[i + 1][1]], 0.1);
    if (j < 5)
      for (let i = 0; i < NC; i++) {
        const t = ((i + 0.5) / NC) * PI, w = v + (H - 0.14) / 5, g = (q) => [Math.cos(t) * q, w, SP + Math.sin(t) * q];
        L.rod(g(O), g(O - 0.16), 0.24, 6, 0.03);
      }
  }
  // arch mouldings, keystone, Victories
  for (const f of both) {
    for (const [r0, r1, o] of [[O, 4.95, 0.1], [4.95, 5.4, 0.2], [5.4, 5.72, 0.36]]) {
      marble(L, 0.34 + o * 0.6);
      relief(L, f, o, o, [...arc(r1, 0, PI, 28), ...arc(r0, PI, 0, 28)]);
    }
    marble(L, 0.6);
    for (let i = 0; i < 34; i++) {
      const t = ((i + 0.5) / 34) * PI, c = Math.cos(t), s = Math.sin(t), g = (r, d) => [c * r - s * d, SP + s * r + c * d];
      relief(L, f, 0.27, 0.08, [g(5.06, -0.12), g(5.32, -0.12), g(5.32, 0.12), g(5.06, 0.12)]);
    }
    marble(L, 0.5);
    relief(L, f, 0.62, 0.6, [[-0.44, 14], [0.44, 14], [0.68, 16], [-0.68, 16]]);
    eagle(L, f);
    for (const k of [-1, 1]) victory(L, f, k);
    marble(L, 0.36);
    for (const k of [-1, 1]) relief(L, f, 0.1, 0.1, rc(k * 8.2 - 0.3, k * 8.2 + 0.3, SP, 16));
  }
  // entablature: architrave, frieze of stars and Ws, dentils, brackets, cornice
  marble(L, 0.36);
  band(0, 2 * W, 16, 0.12, 16.4);
  band(0, 2 * W, 16.4, 0.2, 16.75);
  band(0, 2 * W, 16.75, 0.2, 16.95, 0.36);
  marble(L, 0.28);
  band(0, 2 * W, 16.95, 0.05, 18.3);
  marble(L, 0.42);
  band(0, 2 * W, 18.3, 0.08, 18.5, 0.24);
  band(0, 2 * W, 18.5, 0.24, 18.75);
  band(0, 2 * W, 19, 0.98, 19.25);
  band(0, 2 * W, 19.25, 0.98, 19.5, 1.15);
  for (const [f, hw, stars] of [[north, W, 13], [south, W, 13], [east, H, 3], [west, H, 3]]) {
    marble(L, 0.55);
    const step = ((hw - 0.7) * 2) / (stars - 1 || 1);
    for (let i = 0; i < stars; i++) {
      const s = -hw + 0.7 + i * step;
      if (i % 3 === 1 || stars === 3) relief(L, f, 0.14, 0.09, star(s, 17.62, 0.5));
      else {
        const p = f(s - 0.36, 17.28, 0.09), q = f(s + 0.36, 17.28, 0.09);
        L.text('W', [p[0], p[1], 17.28], Math.atan2(q[1] - p[1], q[0] - p[0]), 0.74, 0.055, {});
      }
      if (i < stars - 1) for (const d of [-0.28, 0.28]) relief(L, f, 0.12, 0.07, star(s + step / 2, 17.62 + d, 0.17));
    }
    const nd = Math.round((hw * 2) / 0.42);
    for (let i = 0; i <= nd; i++) {
      const s = -hw - 0.1 + (i * (2 * hw + 0.2)) / nd;
      relief(L, f, 0.36, 0.14, rc(s - 0.1, s + 0.1, 18.52, 18.74));
      if (i % 3 === 0) relief(L, f, 0.92, 0.9, rc(s - 0.14, s + 0.14, 18.76, 19));
    }
  }
  marble(L, 0.3);
  band(0, 2 * W, 18.75, 0.3, 19);
  // attic with the inscriptions
  band(0, 2 * W, 19.5, 0.02, 19.85);
  marble(L, 0.27);
  band(0, 2 * W, 19.85, -0.14, 22.5);
  marble(L, 0.34);
  band(0, 2 * W, 22.5, 0.02, 22.7, 0.16);
  band(0, 2 * W, 22.7, 0.16, 22.95, 0.42);
  band(0, 2 * W, 22.95, 0.46, 23.2);
  band(0, 2 * W, 23.2, -0.2, 23.5);
  const words = [
    [north, ['TO COMMEMORATE THE ONE HUNDREDTH', 'ANNIVERSARY OF THE INAUGURATION OF', 'GEORGE WASHINGTON AS FIRST PRESIDENT', 'OF THE UNITED STATES']],
    [south, ['LET US RAISE A STANDARD TO WHICH', 'THE WISE AND THE HONEST CAN REPAIR', 'THE EVENT IS IN THE HAND OF GOD', 'WASHINGTON']],
  ];
  for (const [f, lines] of words) {
    marble(L, 0.38);
    frame(L, f, -6.15, 6.15, 19.9, 22.45, 0.14, 0.02);
    for (const k of [-1, 1]) {
      relief(L, f, 0.06, 0.2, rc(k * 8.15 - 0.36, k * 8.15 + 0.36, 19.85, 22.5));
      relief(L, f, 0.06, 0.2, rc(k * 6.5 - 0.3, k * 6.5 + 0.3, 19.85, 22.5));
      wreath(L, f, k * 7.3, 21.2, 0.32, -0.08, 0.09);
    }
    L.mat('stone', [104, 92, 76], { flood: 0.05 });
    lines.forEach((t, i) => {
      const w = L.textWidth(t, 0.33), y = 21.86 - i * 0.54, p = f(-w / 2, y, -0.13), q = f(w / 2, y, -0.13);
      L.text(t, p, Math.atan2(q[1] - p[1], q[0] - p[0]), 0.33, 0.032);
    });
  }
  // south piers: framed panels with wreaths and hanging ribbons
  for (const k of [-1, 1]) {
    marble(L, 0.6);
    frame(L, south, k * 6.5 - 1.6, k * 6.5 + 1.6, 4, 8.5, 0.2, 0.12);
    wreath(L, south, k * 6.5, 6.9, 0.8, 0.1);
    for (const d of [-1, 1]) {
      bar(L, south, [k * 6.5, 6.1, 0.08], [k * 6.5 + d * 0.55, 5.5, 0.06], 0.1, 0.08, 5);
      bar(L, south, [k * 6.5 + d * 0.55, 5.5, 0.06], [k * 6.5 + d * 0.4, 4.7, 0.05], 0.1, 0.03, 5);
    }
  }
  // north piers: Washington as Commander-in-Chief on the east (the viewer's left), as President on the west
  for (const k of [-1, 1]) {
    const s = k * 6.5;
    marble(L, 0.62);
    relief(L, north, 1.72, 1.5, rc(s - 1.2, s + 1.2, -0.5, 1));
    L.flat(quadOn(north, s, 1.2, 0.3, 1.72), 1, 'same');
    relief(L, north, 1.5, 1.4, rc(s - 1.02, s + 1.02, 1, 3.05));
    frame2(L, s, 1.5);
    relief(L, north, 1.66, 1.5, rc(s - 1.16, s + 1.16, 3.05, 3.42));
    L.flat(quadOn(north, s, 1.16, 0.1, 1.66), 3.42, 'same');
    marble(L, 0.3, [186, 180, 168]);
    relief(L, north, 0.16, 0.16, rc(s - 1.8, s + 1.8, 3.5, 7.7));
    marble(L, 0.55);
    relief(L, north, 0.3, 0.3, rc(s - 1.9, s + 1.9, 7.7, 7.95));
    wreath(L, north, s, 8.4, 0.27, 0.1, 0.08);
    for (const d of [-1, 1]) maiden(L, s + d * 1.12, 3.5, d, k);
    marble(L, 0.8, [240, 236, 226]);
    washington(L, s, 3.42, k < 0);
  }
  for (const [u, v, r] of [[0, 0, 11], [-7, 8, 9], [7, 8, 9], [-7, -8, 9], [7, -8, 9]]) L.light(u, v, r, [1, 0.8, 0.52]);
}
const quadOn = (f, s, hw, o0, o1) => [f(s - hw, 0, o0), f(s + hw, 0, o0), f(s + hw, 0, o1), f(s - hw, 0, o1)].map((p) => [p[0], p[1]]);
const frame2 = (L, s, o) => relief(L, (a, y, d = 0) => north(a, y, d + o), 0.06, 0.06, rc(s - 0.85, s + 0.85, 1.25, 2.85), [rc(s - 0.72, s + 0.72, 1.38, 2.72)]);
function wreath(L, f, s, y, r, o, t = 0.16) {
  const n = 16;
  for (let i = 0; i < n; i++) {
    const g = (a, q) => [s + Math.cos(a) * q, y + Math.sin(a) * q, o];
    const a = (i / n) * 2 * PI;
    bar(L, f, g(a, r * 0.96), g(a + (2.5 * PI) / n, r * 1.06), t, t * 0.45, 5);
  }
}
function eagle(L, f) {
  marble(L, 0.72);
  bar(L, f, [0, 14.1, 0.72], [0, 15.1, 0.86], 0.16, 0.3, 8);
  bar(L, f, [0, 15.1, 0.86], [0, 15.5, 0.86], 0.3, 0.14, 8);
  knob(L, f, 0, 15.6, 0.9, 0.17);
  bar(L, f, [0, 15.6, 1], [0, 15.5, 1.2], 0.08, 0.02, 5);
  for (const k of [-1, 1])
    for (let i = 0; i < 6; i++) bar(L, f, [k * (0.2 + i * 0.09), 15.3 - i * 0.02, 0.74], [k * (0.42 + i * 0.13), 14.1 + i * 0.16, 0.68], 0.1, 0.04, 5);
}
// a winged Victory flying up to the keystone in the corner beside the arch. k: which side
function victory(L, f, k) {
  marble(L, 0.72);
  const b = (a, c, r0, r1, n = 7) => bar(L, f, [a[0] * k, a[1], a[2]], [c[0] * k, c[1], c[2]], r0, r1, n);
  // wings behind the shoulders
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    b([5.35 + t * 0.35, 14.55 - t * 0.1, 0.1], [6.2 + t * 1.55, 15.75 - t * t * 2.2, 0.05], 0.13, 0.06, 5);
  }
  for (let i = 0; i < 6; i++) b([4.9 + i * 0.1, 14.75, 0.08], [4.3 + i * 0.36, 15.72, 0.05], 0.11, 0.05, 5);
  // drapery streaming back to the feet
  for (let i = 0; i < 7; i++) {
    const t = i / 6 - 0.5;
    b([6 + t * 0.35, 13.25 + t * 0.35, 0.2], [7.25 + t * 0.95, 11.2 + t * 1.5 - Math.abs(t) * 0.5, 0.1], 0.2, 0.1);
  }
  b([7.05, 11.5, 0.14], [7.5, 10.45, 0.16], 0.13, 0.07);
  b([7.3, 11.5, 0.14], [7.85, 10.7, 0.16], 0.13, 0.07);
  // body, head, arms
  b([6.1, 13.15, 0.2], [5.6, 13.95, 0.26], 0.36, 0.26, 8);
  b([5.6, 13.95, 0.26], [5.2, 14.6, 0.28], 0.26, 0.34, 8);
  b([5.2, 14.6, 0.28], [5.02, 14.86, 0.3], 0.16, 0.12);
  knob(L, f, 4.94 * k, 15.05, 0.32, 0.22);
  b([5, 14.5, 0.4], [4.15, 14.45, 0.44], 0.11, 0.09);
  b([4.15, 14.45, 0.44], [3.2, 15.05, 0.42], 0.09, 0.07);
  b([5.45, 14.4, 0.42], [5.1, 13.5, 0.46], 0.11, 0.09);
  b([5.1, 13.5, 0.46], [4.75, 13.55, 0.46], 0.08, 0.07);
  // a laurel wreath held out towards the keystone, a banner over the arm
  wreath(L, f, 2.75 * k, 15.3, 0.32, 0.2, 0.09);
  b([4.75, 13.2, 0.4], [6.9, 14.5, 0.14], 0.05, 0.04, 5);
}
// low relief figures behind each Washington: Fame and Valor, Wisdom and Justice
function maiden(L, s, y, d, k) {
  marble(L, 0.52);
  const b = (a, c, r0, r1, n = 7) => bar(L, north, [s + a[0], y + a[1], a[2]], [s + c[0], y + c[1], c[2]], r0, r1, n);
  for (let i = -1; i < 2; i++) b([i * 0.17, 0, 0.22], [i * 0.09, 1.75, 0.2], 0.24, 0.16);
  b([0, 1.65, 0.2], [0, 2.1, 0.22], 0.26, 0.24);
  b([0, 2.1, 0.22], [0, 2.75, 0.22], 0.24, 0.34);
  b([0, 2.75, 0.22], [0, 3.05, 0.24], 0.16, 0.1);
  knob(L, north, s, y + 3.25, 0.26, 0.2);
  b([d * 0.3, 2.7, 0.24], [d * 0.45, 2.05, 0.4], 0.11, 0.09);
  b([d * 0.45, 2.05, 0.4], [-d * 0.05, 2.0, 0.5], 0.09, 0.07);
  if (k < 0) b([d * 0.4, 0.1, 0.34], [d * 0.28, 3.7, 0.3], 0.05, 0.04, 5);
  else relief(L, north, 0.6, 0.2, rc(s - 0.28, s + 0.28, y + 1.9, y + 2.35));
}
function washington(L, s, y, soldier) {
  const o = 0.85,
    at = (a, h, d) => north(s + a, y + h, o + d),
    b = (a, c, r0, r1, n = 9) => L.rod(at(...a), at(...c), r0, n, r1),
    [u, v] = at(0, 0, 0),
    turn = (rows, n = 14, q) => L.lathe(u, v, rows.map(([h, r]) => [y + h, r]), n, q);
  L.box(u, v, 1.5, 1.1, y, y + 0.14);
  for (const k of [-1, 1]) {
    const f = k < 0 ? 0.14 : -0.04;
    b([k * 0.2, 0.14, f], [k * 0.22, 0.95, f * 0.7], soldier ? 0.17 : 0.12, soldier ? 0.2 : 0.17);
    b([k * 0.22, 0.95, f * 0.7], [k * 0.18, 1.8, 0], 0.18, 0.25);
    b([k * 0.2, 0.22, f - 0.08], [k * 0.26, 0.2, f + 0.3], 0.13, 0.09, 7);
    if (soldier) b([k * 0.21, 0.98, f * 0.7], [k * 0.21, 1.1, f * 0.7], 0.23, 0.23);
  }
  // the coat, open in front, and the cloak
  turn([[0.75, 0.6], [1.5, 0.5], [1.95, 0.4], [2.45, 0.47], [2.8, 0.5], [2.98, 0.34], [3.08, 0.18], [3.22, 0.15]], 16);
  if (soldier) turn([[0.25, 0.86], [1.4, 0.72], [2.5, 0.62], [2.98, 0.4]], 12, { arc: [PI * 0.92, PI * 2.08] });
  for (const k of [-1, 1]) b([k * 0.12, 2.86, 0.4], [k * 0.3, 0.8, 0.52], 0.07, 0.05, 5);
  // head
  const h = at(0, 3.44, 0.04);
  L.lathe(h[0], h[1], [[y + 3.18, 0.1], [y + 3.26, 0.17], [y + 3.42, 0.21], [y + 3.56, 0.21], [y + 3.68, 0.15], [y + 3.73, 0]], 10);
  b([0, 3.46, 0.22], [0, 3.38, 0.29], 0.04, 0.05, 5);
  for (const k of [-1, 1]) b([k * 0.17, 3.52, -0.06], [k * 0.15, 3.24, -0.12], 0.09, 0.07, 6);
  b([0, 3.4, -0.16], [0, 2.9, -0.36], 0.09, 0.05, 6);
  if (soldier) {
    // cocked hat, both hands on the sword
    const c = (a, d) => at(a, 0, d).slice(0, 2);
    L.loft([c(-0.4, -0.2), c(0.4, -0.2), c(0, 0.46)], y + 3.6, [c(-0.46, -0.26), c(0.46, -0.26), c(0, 0.52)], y + 3.84, { roof: 'same' });
    L.flat([c(-0.4, -0.2), c(0.4, -0.2), c(0, 0.46)], y + 3.6, 'same', true);
    for (const k of [-1, 1]) {
      b([k * 0.48, 2.78, 0], [k * 0.66, 2.2, 0.12], 0.17, 0.13);
      b([k * 0.66, 2.2, 0.12], [k * 0.07, 1.98, 0.62], 0.13, 0.09);
      b([k * 0.36, 2.86, 0], [k * 0.62, 2.82, 0], 0.13, 0.1, 6);
    }
    b([0, 2.06, 0.66], [0, 0.16, 0.66], 0.05, 0.03, 5);
    b([-0.16, 1.9, 0.66], [0.16, 1.9, 0.66], 0.04, 0.04, 5);
  } else {
    // one hand raised with a paper, the other resting on a book on a short pillar
    b([-0.48, 2.78, 0], [-0.68, 2.18, 0.1], 0.16, 0.12);
    b([-0.68, 2.18, 0.1], [-0.34, 2.28, 0.58], 0.12, 0.08);
    b([-0.42, 2.2, 0.62], [-0.2, 2.5, 0.68], 0.05, 0.05, 6);
    b([0.48, 2.78, 0], [0.7, 2.14, 0], 0.16, 0.12);
    b([0.7, 2.14, 0], [0.66, 1.72, 0.3], 0.12, 0.08);
    const p = at(0.72, 0, 0.18);
    L.cyl(p[0], p[1], 0.24, y, y + 1.5, 10);
    L.box(p[0], p[1], 0.5, 0.4, y + 1.5, y + 1.64);
  }
}

// ---------------------------------------------------------------- December tree at the south mouth of the arch
function tree(L) {
  const u = 0, v = -5.2, y = L.ground(u, v), top = 11;
  L.mat('wood', [70, 52, 38]);
  L.cyl(u, v, 0.2, y - 0.2, y + 1.4, 8);
  L.mat('concrete', [96, 92, 86]);
  L.cyl(u, v, 1.15, y - 0.3, y + 0.4, 16);
  L.mat('concrete', [24, 52, 31], { flood: 0.25, tint: 'gold' });
  const tiers = 11, n = 26, R = (t) => 2.55 * Math.pow(1 - t, 0.9) + 0.12;
  let sd = 5;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  L.lathe(u, v, [[y + 0.95, 1.3], [y + 1.6, 2], [y + top, 0.03]], 14);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers, r = R(t), y0 = y + 0.95 + t * (top - 1.2), y1 = y0 + 1.5 - t * 0.5, ph = i * 0.7;
    const P = Array.from({ length: n }, (_, k) => {
      const a = ph + (k / n) * 2 * PI, q = r * (k % 2 ? 0.74 : 0.95 + 0.14 * rnd());
      return [u + Math.cos(a) * q, v + Math.sin(a) * q, y0 + (k % 2 ? 0.3 : -0.08 + 0.12 * rnd())];
    });
    const r2 = r * 0.3;
    for (let k = 0; k < n; k++) {
      const a = P[k], b = P[(k + 1) % n], g = (p) => [u + (p[0] - u) * (r2 / r), v + (p[1] - v) * (r2 / r), y1];
      L.quad(a, b, g(b), g(a));
      L.tri(b, a, [u, v, y0 + 0.45]);
    }
  }
  const C = [[255, 206, 130], [255, 206, 130], [255, 206, 130], [255, 70, 50], [70, 200, 110], [80, 130, 255]];
  C.forEach((c, j) => {
    L.mat('glow', c);
    for (let i = j; i < 300; i += C.length) {
      const t = Math.pow(i / 300, 1.35), a = i * 2.39996, r = R(t) * 0.97, h = y + 1 + t * (top - 1.3) + 0.16;
      gem(L, u + Math.cos(a) * r, v + Math.sin(a) * r, h, 0.055, 0.06, a);
    }
  });
  L.mat('glow', [255, 214, 120]);
  for (const d of [0, PI / 2]) {
    const c = Math.cos(d) * 0.6, s = Math.sin(d) * 0.6;
    L.slab([u - c, v - s], [u + c, v + s], 0.05, star(0.6, y + top + 0.35, 0.5));
  }
  L.light(u, v, 9, [1, 0.72, 0.4]);
  L.bead(u, v, y + top);
}

// ---------------------------------------------------------------- the fountain
// The water itself is the map's own; this is the stone round it, the jets, and the ring of lamps and benches.
const FO = [0.3, -54.1];
function fountain(L) {
  const [u, v] = FO, y = L.ground(u, v), at = (r, a) => [u + Math.cos(a) * r, v + Math.sin(a) * r];
  L.mat('stone', [176, 170, 160]);
  L.lathe(u, v, [[y - 0.5, 12.7], [y + 0.2, 12.7], [y + 0.24, 12.62], [y + 0.24, 12.1]], 56);
  L.mat('stone', [198, 192, 181], { flood: 0.12 });
  L.lathe(u, v, [[y + 0.2, 12.1], [y + 0.55, 12.1], [y + 0.55, 12.18], [y + 0.62, 12.18], [y + 0.66, 12.1], [y + 0.66, 11.3], [y + 0.62, 11.24], [y + 0.4, 11.24]], 56);
  L.mat('stone', [168, 163, 154], { flood: 0.2 });
  L.lathe(u, v, [[y + 0.4, 11.24], [y + 0.4, 10.85], [y + 0.22, 10.85], [y + 0.22, 10.45], [y - 0.4, 10.45]], 56);
  // the stone the jets rise from
  L.mat('stone', [150, 146, 138], { flood: 0.4 });
  L.lathe(u, v, [[y - 0.4, 1.5], [y + 0.25, 1.4], [y + 0.32, 1.1], [y + 0.55, 1], [y + 0.6, 0.6], [y + 0.8, 0.45], [y + 0.8, 0]], 18);
  let sd = 11;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  // a thread of water: up from r0 at angle a, h high, coming down at r1. The far end breaks into drops
  const jet = (a, r0, r1, y0, h, w, n) => {
    const g = (t) => { const q = at(r0 + (r1 - r0) * t, a); return [q[0], q[1], y0 + 4 * h * t * (1 - t) - (t > 0.5 ? (y0 - y) * (2 * t - 1) : 0)]; };
    for (let i = 0; i < n; i++) {
      const t = i / n, q = (i + 1) / n, wet = t > 0.55 ? 0.62 : 1;
      L.rod(g(t), g(t + (q - t) * wet), w * (1 - t * 0.55), 3, w * (1 - q * 0.6));
    }
  };
  L.mat('trim', [226, 236, 242], { flood: 0.3 });
  for (let i = 0; i < 42; i++) {
    const k = i / 42;
    jet(i * 2.39996, 0.1 + 0.25 * k, 0.7 + 2.5 * k + rnd() * 0.5, y + 0.75, 8.2 - 4.6 * k * k - rnd() * 1.1, 0.058, 10);
  }
  L.mat('trim', [240, 246, 250], { flood: 0.36 });
  L.lathe(u, v, [[y + 0.7, 0.2], [y + 3, 0.17], [y + 6, 0.12], [y + 8.4, 0.03]], 8);
  for (let i = 0; i < 150; i++) {
    const h = rnd(), q = at(0.15 + rnd() * (2.7 * (1 - h) + 0.35), rnd() * 6.283), z = y + 0.5 + h * 8.1, s = 0.03 + rnd() * 0.04;
    gem(L, q[0], q[1], z, s, s * 1.8, i);
  }
  L.mat('trim', [220, 232, 240], { flood: 0.26 });
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * 2 * PI;
    jet(a, 10.2, 6.4, y + 0.1, 1.9, 0.036, 8);
  }
  // drops leaping where the jets land
  for (let i = 0; i < 130; i++) {
    const c = i % 3 > 0, q = c ? at(6.4 + rnd() * 0.5 - 0.25, ((i % 24) + 0.5) * (PI / 12) + rnd() * 0.06 - 0.03) : at(1.6 + rnd() * 2.2, rnd() * 6.283);
    gem(L, q[0], q[1], y + 0.05 + rnd() * 0.22, 0.03 + rnd() * 0.03, 0.05, i);
  }
  L.mat('glow', [255, 206, 140]);
  for (let i = 0; i < 12; i++) {
    const q = at(10.62, (i / 12) * 2 * PI);
    L.cyl(q[0], q[1], 0.12, y + 0.2, y + 0.27, 8);
  }
  L.light(u, v, 13, [1, 0.8, 0.55]);
  // lamps between the four the map already has, and benches facing the water
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4, [x, z] = at(17.8, a), g = L.ground(x, z);
    L.mat('metal', [34, 38, 36]);
    L.lathe(x, z, [[g - 0.2, 0.24], [g + 0.12, 0.24], [g + 0.2, 0.17], [g + 0.75, 0.13], [g + 0.85, 0.075], [g + 3.2, 0.055], [g + 3.3, 0.13], [g + 3.36, 0.13]], 10);
    L.lathe(x, z, [[g + 3.86, 0.25], [g + 3.98, 0.17], [g + 4.12, 0.05], [g + 4.24, 0]], 10);
    L.mat('glow', [255, 208, 140]);
    L.lathe(x, z, [[g + 3.36, 0.12], [g + 3.6, 0.21], [g + 3.86, 0.2]], 10);
    L.light(x, z, 9, [1, 0.8, 0.52]).bead(x, z, g + 3.6);
  }
  for (let i = 0; i < 4; i++)
    for (const d of [-0.17, 0.17]) {
      const a = ((i * 2 + 1) * PI) / 4 + d, e = [-Math.sin(a), Math.cos(a)], o = [Math.cos(a), Math.sin(a)], c = at(18.6, a), g = L.ground(...c),
        q = (s, w) => [c[0] + e[0] * s + o[0] * w, c[1] + e[1] * s + o[1] * w];
      L.mat('wood', [112, 74, 48]);
      for (const w of [-0.2, -0.05, 0.1]) L.box(...q(0, w), 2.5, 0.11, g + 0.42, g + 0.47, a + PI / 2, true);
      for (const h of [0.58, 0.74]) L.box(...q(0, 0.24 + (h - 0.58) * 0.3), 2.5, 0.05, g + h, g + h + 0.11, a + PI / 2, true);
      L.mat('metal', [40, 42, 42]);
      for (const s of [-1.2, 0, 1.2]) {
        L.beam([...q(s, -0.24), g], [...q(s, -0.24), g + 0.42], 0.025);
        L.beam([...q(s, 0.18), g], [...q(s, 0.32), g + 0.88], 0.025);
        L.beam([...q(s, -0.24), g + 0.4], [...q(s, 0.22), g + 0.4], 0.02);
        if (s) L.beam([...q(s, -0.24), g + 0.62], [...q(s, 0.26), g + 0.62], 0.02).beam([...q(s, -0.24), g + 0.4], [...q(s, -0.24), g + 0.62], 0.02);
      }
    }
}

// ---------------------------------------------------------------- Jefferson Market Library
// Its own frame: a runs along the Sixth Avenue front from the south, b into the block. y from its own ground floor.
const BRICK = [124, 66, 52],
  PALE = [206, 192, 164],
  LO = [67.2, 2709.2],
  LC = Math.cos(1.063),
  LS = Math.sin(1.063),
  TW = [39.2, 3.7], // the clock tower
  TR = 4.35;
const LANE = [29.4, 21.2],
  LNE = [39.7, 8.1]; // ends of the West 10th Street front
function library(L) {
  const p = ([a, b]) => L.local([LO[0] + a * LC - b * LS, LO[1] + a * LS + b * LC]),
    Y = L.ground(...p([20, 5])) + 0.1,
    brick = (f = 0) => L.mat('brick', BRICK, { base: 0, top: 40, flood: f }),
    pale = (f = 0) => L.mat('stone', PALE, { flood: f });
  const box = (a, b, y0, y1, w, o0, o1, s0, s1) => {
    // a bar along the wall a-b between s0 and s1, standing from o0 to o1 out of it
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], g = (s, o) => p([a[0] + d[0] * s + d[1] * o, a[1] + d[1] * s - d[0] * o]);
    L.prism([g(s0, o0), g(s1, o0), g(s1, o1), g(s0, o1)], Y + y0, Y + y1, { roof: 'same', bottom: true });
  };
  // a brick wall a -> b (outside on the right hand) with pointed windows, stone bands and perhaps a gable
  const wall = (a, b, h, wins, o = {}) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), P = p(a), Q = p(b), t = o.thick || 0.6, pk = o.peak, y0 = o.y0 ?? -0.8;
    const dx = (Q[0] - P[0]) / l, dy = (Q[1] - P[1]) / l, out = (d) => [[P[0] + dy * d, P[1] - dx * d], [Q[0] + dy * d, Q[1] - dx * d]];
    const lift = (r) => r.map(([s, y]) => [s, y + Y]);
    const holes = wins.map((w) => (w.rose ? Array.from({ length: 16 }, (_, i) => [w.c + w.rose * Math.cos((i * PI) / 8), w.y0 + w.rose * Math.sin((i * PI) / 8)]) : L.opening(w.c, w.w, w.y0, w.y1, w.kind || 'pointed', 8)));
    brick(o.flood);
    L.slab(P, Q, t, lift(pk ? [[0, y0], [l, y0], [l, h], [l / 2, pk], [0, h]] : [[0, y0], [l, y0], [l, h], [0, h]]), holes.map(lift), { back: !!o.back, base: 0, top: 40 });
    wins.forEach((w, i) => {
      const H = holes[i], n = H.length, k = w.rose ? 0 : 1;
      // stained glass, a little different in each window
      const g = 0.7 + 0.5 * (((i * 7 + (a[0] | 0) * 3) % 5) / 4);
      if (w.door) L.mat('wood', [84, 50, 34]);
      else L.mat('glow', [92 * g, 66 * g, 36 * g]);
      const [e, f] = out(-0.34);
      L.slab(e, f, 0, lift(H), [], { back: false });
      // stones round the head, pale and dark by turns, and pale quoins down the sides
      const c = w.rose ? [w.c, w.y0] : [w.c, w.y1 - (w.w || 0) * 0.6], z = w.ring || 0.34, [e1, f1] = out(0.04);
      const far = (q) => { const m = Math.hypot(q[0] - c[0], q[1] - c[1]) || 1; return [q[0] + ((q[0] - c[0]) / m) * z, q[1] + ((q[1] - c[1]) / m) * z]; };
      for (let j = k * 2; j < (k ? n - 1 : n); j++) {
        j % 2 ? L.mat('stone', [110, 44, 34]) : pale(o.flood);
        const u = H[j], v = H[(j + 1) % n];
        L.slab(e1, f1, 0, lift([u, far(u), far(v), v]), [], { back: false });
      }
      if (!k) return;
      pale(o.flood);
      const spring = H[2][1];
      for (const s of [-1, 1]) L.slab(e1, f1, 0, lift(rc(...(s < 0 ? [w.c - w.w / 2 - z * 0.7, w.c - w.w / 2] : [w.c + w.w / 2, w.c + w.w / 2 + z * 0.7]), w.y0, spring)), [], { back: false });
      if (!w.door) box(a, b, w.y0 - 0.22, w.y0, 0, -0.1, 0.16, w.c - w.w / 2 - 0.3, w.c + w.w / 2 + 0.3);
      // tracery: a mullion, a transom, and a ring in the head of the wide ones
      if (w.w > 1.1 && !w.door) {
        const [e2, f2] = out(-0.2);
        L.slab(e2, f2, 0.12, lift(rc(w.c - 0.07, w.c + 0.07, w.y0, w.w > 1.8 ? spring + w.w * 0.12 : w.y1 - 0.2)), [], { back: false });
        L.slab(e2, f2, 0.12, lift(rc(w.c - w.w / 2, w.c + w.w / 2, spring - 0.12, spring + 0.03)), [], { back: false });
        if (w.w > 1.8) {
          const r = w.w * 0.23, ring = (q) => Array.from({ length: 12 }, (_, i) => [w.c + q * Math.cos((i * PI) / 6), spring + w.w * 0.35 + q * Math.sin((i * PI) / 6)]);
          L.slab(e2, f2, 0.12, lift(ring(r)), [lift(ring(r - 0.12))], { back: false });
        }
      }
    });
    // bands of pale stone, broken at the windows
    pale(o.flood);
    for (const [y, th] of o.bands || []) {
      const cut = y > h && pk ? ((y - h) / (pk - h)) * (l / 2) + 0.2 : 0;
      let from = cut;
      const gaps = wins.map((w) => (w.rose ? [w.c - w.rose, w.c + w.rose, w.y0 - w.rose, w.y0 + w.rose] : [w.c - w.w / 2, w.c + w.w / 2, w.y0 - 0.2, w.y1])).filter((g) => y + th > g[2] - 0.3 && y < g[3] + 0.3).sort((m, n) => m[0] - n[0]);
      for (const g of [...gaps, [l - cut + 0.32, 0]]) {
        if (g[0] - 0.32 - from > 0.15) box(a, b, y, y + th, 0, -0.1, 0.05, from, g[0] - 0.32);
        from = Math.max(from, g[1] + 0.32);
      }
    }
    if (pk) {
      // coping, kneelers and a finial
      const g = (s, y, d) => [P[0] + dx * s + dy * d, P[1] + dy * s - dx * d, Y + y];
      for (const d of [0.02, -0.4]) L.beam(g(-0.15, h, d), g(l / 2, pk + 0.12, d), 0.24).beam(g(l / 2, pk + 0.12, d), g(l + 0.15, h, d), 0.24);
      L.lathe(...g(l / 2, 0, -0.2).slice(0, 2), [[Y + pk, 0.34], [Y + pk + 0.5, 0.2], [Y + pk + 0.7, 0.36], [Y + pk + 1, 0.12], [Y + pk + 1.7, 0]], 8);
    }
  };
  // a roof slope in courses of grey and red slate: eave e0-e1, top t0-t1 (each [a, b, y])
  const S = [[0, 0.2, 0], [0.2, 0.26, 1], [0.26, 0.31, 0], [0.31, 0.37, 1], [0.37, 0.62, 0], [0.62, 0.68, 1], [0.68, 0.73, 0], [0.73, 0.79, 1], [0.79, 1, 0]];
  const slate = (red) => L.mat('slate', [90, 92, 98], { seed: red ? 200 : 23 });
  const slope = (e0, e1, t1, t0) => {
    const m = (x, y, t) => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t], w = (q) => [...p(q), Y + q[2]];
    for (const [f, t, red] of S) {
      slate(red);
      L.quad(w(m(e0, t0, f)), w(m(e1, t1, f)), w(m(e1, t1, t)), w(m(e0, t0, t)));
    }
  };
  const crest = (c, d) => {
    // iron cresting along a ridge
    L.mat('metal', [48, 50, 52]);
    const n = Math.round(Math.hypot(d[0] - c[0], d[1] - c[1]) / 0.55), A = [...p(c), Y + c[2]], B = [...p(d), Y + d[2]], g = (t, h) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t + h];
    L.beam(g(0, 0.05), g(1, 0.05), 0.09).beam(g(0, 0.42), g(1, 0.42), 0.025);
    for (let i = 0; i <= n; i++) L.beam(g(i / n, 0.05), g(i / n, i % 2 ? 0.45 : 0.72), 0.022);
  };
  const EV = 14, RD = 26.5, BANDS = [[0.9, 0.35], [4.6, 0.3], [5.4, 0.18], [8.4, 0.3], [12.6, 0.3], [13.5, 0.5]];
  const two = (c, w = 1.3) => [{ c, w: w + 0.1, y0: 1.7, y1: 4.3, kind: 'segment' }, { c, w: w + 0.3, y0: 6, y1: 12.2 }];

  // the hall: long front on Sixth Avenue, big south gable over the garden
  wall([4.6, 0], [36, 0], EV, [...[2, 5.2].flatMap((c) => two(c)), ...[21.4, 24.6, 27.8].flatMap((c) => two(c))], { bands: BANDS });
  wall([4.6, 13], [4.6, 0], EV, [
    { c: 6.5, w: 3.2, y0: 5.8, y1: 13.4, ring: 0.5 }, { c: 2.6, w: 1.7, y0: 5.8, y1: 11.4 }, { c: 10.4, w: 1.7, y0: 5.8, y1: 11.4 },
    { c: 6.5, rose: 1.35, y0: 17.6, ring: 0.45 }, { c: 6.5, w: 0.8, y0: 20.6, y1: 22.6 }, { c: 3, w: 1.3, y0: 1.7, y1: 4.2, kind: 'segment' }, { c: 6.5, w: 1.3, y0: 1.7, y1: 4.2, kind: 'segment' },
  ], { peak: RD + 0.7, bands: [...BANDS, [15.4, 0.3], [19.8, 0.3], [23, 0.3]] });
  slope([4.9, -0.45, EV - 0.3], [36, -0.45, EV - 0.3], [30, 6.5, RD], [4.9, 6.5, RD]);
  slope([36, 13.45, EV - 0.3], [4.9, 13.45, EV - 0.3], [4.9, 6.5, RD], [30, 6.5, RD]);
  slope([36, -0.45, EV - 0.3], [36, 13.45, EV - 0.3], [30, 6.5, RD], [30, 6.5, RD]);
  crest([5.6, 6.5, RD], [30, 6.5, RD]);
  brick();
  L.prism([[4.6, 13], [36, 13], [36, 12.4], [4.6, 12.4]].map(p), Y + 6, Y + EV, { base: 0, top: 40 });

  // the gabled entrance bay on Sixth Avenue
  const G0 = 13, G1 = 23.4, GM = 18.2, GP = 25;
  wall([G0, -0.9], [G1, -0.9], EV, [
    { c: 5.2, w: 2.9, y0: 0, y1: 5, door: 1, ring: 0.55 }, { c: 1.35, w: 0.9, y0: 1.7, y1: 4.3 }, { c: 9.05, w: 0.9, y0: 1.7, y1: 4.3 },
    { c: 5.2, w: 2.5, y0: 7, y1: 13.2, ring: 0.45 }, { c: 2.1, w: 1.5, y0: 7, y1: 12 }, { c: 8.3, w: 1.5, y0: 7, y1: 12 },
    { c: 5.2, rose: 1.1, y0: 16.8, ring: 0.4 }, { c: 5.2, w: 0.7, y0: 19.4, y1: 21.2 },
  ], { peak: GP + 0.6, thick: 1.4, bands: [[0.9, 0.35], [5.6, 0.45], [6.3, 0.15], [9.6, 0.25], [13.5, 0.5], [14.9, 0.25], [18.6, 0.25]] });
  slope([G1 + 0.3, -0.6, EV - 0.3], [G1 + 0.3, 6.5, EV - 0.3], [GM, 6.5, GP], [GM, -0.6, GP]);
  slope([G0 - 0.3, 6.5, EV - 0.3], [G0 - 0.3, -0.6, EV - 0.3], [GM, -0.6, GP], [GM, 6.5, GP]);
  crest([GM, 0, GP], [GM, 5.6, GP]);
  pale(0.2);
  for (const s of [3.35, 7.05]) {
    // door columns and a carved panel over the door
    const c = p([G0 + s, -1.15]);
    L.column(c[0], c[1], 0.16, Y - 0.1, Y + 2.8, 10);
  }
  box([G0, -0.9], [G1, -0.9], 2.75, 2.95, 0, -0.3, 0.1, 3.75, 6.65);
  for (let i = 0; i < 3; i++) box([G0, -0.9], [G1, -0.9], -0.6, 0.02 - i * 0.16, 0, 0, 0.5 + i * 0.36, 3.2 - i * 0.2, 7.2 + i * 0.2);
  const lamp = p([GM, -4]);
  L.light(lamp[0], lamp[1], 8, [1, 0.76, 0.45]);

  // dormers on the Sixth Avenue slope
  for (const a of [8.6, 26.6, 31]) {
    const b0 = 1.2, w = 1.05;
    wall([a - w, b0], [a + w, b0], 18.6, [{ c: w, w: 0.95, y0: 16.7, y1: 18.9, ring: 0.2 }], { peak: 20.7, y0: 15.4, thick: 0.5 });
    brick();
    L.prism([[a - w, b0 + 0.2], [a + w, b0 + 0.2], [a + w, 4], [a - w, 4]].map(p), Y + 15, Y + 18.6, { base: 0, top: 40 });
    for (const [s, e] of [[1, 0], [-1, 1]]) {
      slate(0);
      const q = [[a + s * (w + 0.2), e ? 4.3 : b0, 18.4], [a + s * (w + 0.2), e ? b0 : 4.3, 18.4], [a, e ? b0 : 4.3, 20.6], [a, e ? 4.3 : b0, 20.6]].map((k) => [...p(k), Y + k[2]]);
      L.quad(...q);
    }
  }

  // West 10th Street: a second great gable, and a lower link beside the tower
  const E = [(LANE[0] - LNE[0]) / 16.66, (LANE[1] - LNE[1]) / 16.66], IN = [-E[1], E[0]], at = (s, d) => [LNE[0] + E[0] * s + IN[0] * d, LNE[1] + E[1] * s + IN[1] * d], K = 5.2, KE = 16.66, KM = (K + KE) / 2, KP = 25.6;
  wall(at(0, 0), at(K, 0), EV, two(3.1), { bands: BANDS });
  wall(at(K, -0.35), at(KE, -0.35), EV, [
    { c: 5.73, w: 3, y0: 6, y1: 13.3, ring: 0.5 }, { c: 2, w: 1.6, y0: 6, y1: 11.6 }, { c: 9.46, w: 1.6, y0: 6, y1: 11.6 },
    { c: 5.73, rose: 1.25, y0: 17.2, ring: 0.42 }, { c: 5.73, w: 0.75, y0: 20, y1: 21.9 }, ...[2, 5.73, 9.46].map((c) => ({ c, w: 1.35, y0: 1.7, y1: 4.2, kind: 'segment' })),
  ], { peak: KP + 0.6, thick: 1, bands: [...BANDS, [15, 0.3], [19.2, 0.25], [22.4, 0.25]] });
  wall(at(KE, 0), at(KE, 9), EV, [3, 6.2].flatMap((c) => two(c)), { bands: BANDS });
  const wl = (s, d, y) => [...at(s, d), y];
  slope(wl(KE + 0.4, 0, EV - 0.3), wl(KE + 0.4, 13, EV - 0.3), wl(KM, 13, KP), wl(KM, 0, KP));
  slope(wl(K - 0.4, 13, EV - 0.3), wl(K - 0.4, 0, EV - 0.3), wl(KM, 0, KP), wl(KM, 13, KP));
  slope(wl(-0.5, -0.4, EV - 0.3), wl(K + 0.6, -0.4, EV - 0.3), wl(K + 0.6, 6.5, 23), wl(-0.5, 6.5, 23));
  crest([...at(KM, 0.6), KP], [...at(KM, 11.5), KP]);
  brick();
  L.prism([at(K - 0.1, 0.1), at(K + 0.5, 0.1), at(K + 0.5, 6.5), at(K - 0.1, 6.5)].map(p), Y + 10, Y + EV - 0.2, { base: 0, top: 40 });

  // the garden side: a bay with canted corners under a slate cap, and lower rooms beside it
  const AP = [[25.5, 13], [25.5, 16.7], [21.2, 20.7], [15.65, 20.8], [12, 16.3], [12, 13]], TOP = [18.6, 14.6, 21.5];
  for (let i = 0; i < 5; i++) {
    const a = AP[i], b = AP[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    wall(a, b, 11.5, l > 4 ? [{ c: l / 2, w: 1.7, y0: 5.4, y1: 10.4 }, { c: l / 2, w: 1.3, y0: 1.6, y1: 4, kind: 'segment' }] : [], { bands: [[0.9, 0.35], [4.4, 0.3], [8, 0.3], [11, 0.5]] });
    slope([...a, 11.4], [...b, 11.4], TOP, TOP);
  }
  const LOW = [[12, 16.3], [7.4, 16.3], [4.66, 12.2]];
  for (let i = 0; i < 2; i++) {
    const l = Math.hypot(LOW[i + 1][0] - LOW[i][0], LOW[i + 1][1] - LOW[i][1]);
    wall(LOW[i], LOW[i + 1], 8.6, [{ c: l / 2, w: 1.5, y0: 1.8, y1: 6.8 }], { bands: [[0.9, 0.35], [8.1, 0.5]] });
  }
  slope([12, 16.5, 8.6], [7.3, 16.5, 8.6], [7.3, 12.8, 12.5], [12, 12.8, 12.5]);
  slope([7.4, 16.5, 8.6], [4.5, 12.2, 8.6], [4.6, 12.4, 9.4], [7.4, 12.8, 12.5]);
  const BK = [[29.4, 21.2], [27.2, 19.5], [27.9, 18.5], [25.5, 16.7]];
  brick();
  L.prism([...BK, [25.5, 12.5], [31, 12.5]].map(p), Y - 0.8, Y + 11.5, { base: 0, top: 40, roof: [70, 68, 66] });

  // the porch at the south end
  wall([0, 0], [4.7, 0], 6.4, [{ c: 2.3, w: 1.8, y0: 1.4, y1: 5.2 }], { bands: [[0.9, 0.35], [5.9, 0.5]] });
  wall([0, 5], [0, 0], 6.4, [{ c: 2.5, w: 1.6, y0: 0.2, y1: 4.6, door: 1 }], { bands: [[0.9, 0.35], [5.9, 0.5]] });
  wall([4.6, 5], [0, 5], 6.4, [], { bands: [[5.9, 0.5]] });
  slope([-0.3, 5.3, 6.3], [-0.3, -0.3, 6.3], [4.6, 1.8, 11], [4.6, 3.2, 11]);
  slope([-0.3, -0.3, 6.3], [4.6, -0.3, 6.3], [4.6, 1.8, 11], [4.6, 1.8, 11]);
  slope([4.6, 5.3, 6.3], [-0.3, 5.3, 6.3], [4.6, 3.2, 11], [4.6, 3.2, 11]);

  // chimneys
  for (const [a, b] of [[12, 11], [27, 11.2]]) {
    brick();
    const q = p([a, b]);
    L.box(q[0], q[1], 1.5, 1, Y + 16, Y + 28.4, 1.625);
    pale();
    L.box(q[0], q[1], 1.8, 1.3, Y + 28.4, Y + 28.9, 1.625, true).box(q[0], q[1], 1.62, 1.12, Y + 26, Y + 26.3, 1.625, true);
  }
  tower(L, p, Y, wall, brick, pale, slate);
}
function tower(L, p, Y, wall, brick, pale, slate) {
  const c = p(TW), rows = (r) => r.map(([y, q]) => [Y + y, q]), N = 24, turn = 1.625; // turn: heading of the a axis here
  const spin = (r, n = N) => L.lathe(c[0], c[1], rows(r), n);
  const out = (th, r) => [TW[0] + Math.cos(th) * r, TW[1] + Math.sin(th) * r];
  pale(0.1);
  spin([[-0.8, 4.7], [1, 4.7], [1.3, 4.45], [1.3, TR]]);
  brick(0.06);
  spin([[1.2, TR], [16, TR]]);
  brick(0.12);
  spin([[16, TR], [30.4, TR]]);
  pale(0.14);
  for (const [y, h] of [[4.6, 0.3], [5.4, 0.18], [8.4, 0.3], [12.6, 0.3], [13.5, 0.5], [17, 0.3], [17.7, 0.18], [21, 0.3], [24.4, 0.3], [25.1, 0.18], [28.2, 0.4]])
    spin([[y, TR - 0.05], [y, TR + 0.08], [y + h, TR + 0.08], [y + h, TR - 0.05]].map(([a, b], i) => [a, i && i < 3 ? b : b]));
  // narrow windows climbing with the stair
  const slit = (th, y, h, w = 0.6) => {
    const m = out(th, TR + 0.14), d = [-Math.sin(th), Math.cos(th)], A = p([m[0] - d[0], m[1] - d[1]]), B = p([m[0] + d[0], m[1] + d[1]]), sh = (r) => r.map(([s, z]) => [s, z + Y]);
    pale(0.12);
    L.slab(A, B, 0.5, sh(L.opening(1, w + 0.44, y - 0.25, y + h + 0.3, 'pointed', 6)), [sh(L.opening(1, w, y, y + h, 'pointed', 6))], { back: false });
    L.mat('glow', [88, 62, 34]);
    const e = out(th, TR + 0.03), A2 = p([e[0] - d[0], e[1] - d[1]]), B2 = p([e[0] + d[0], e[1] + d[1]]);
    L.slab(A2, B2, 0, sh(L.opening(1, w, y, y + h, 'pointed', 6)), [], { back: false });
  };
  for (const [th, y] of [[-1.57, 2], [-0.3, 2], [0.9, 2], [-1.2, 6.2], [0, 6.2], [1.2, 6.2], [-0.8, 9.6], [0.4, 9.6], [-1.57, 14.8], [0, 14.8], [1.57, 14.8], [-0.8, 18.5], [0.8, 18.5], [2.4, 18.5], [-1.57, 21.9], [0, 21.9], [1.57, 21.9], [3.14, 21.9], [-0.8, 25.8], [0.8, 25.8], [2.4, 25.8], [-2.4, 25.8]]) slit(th, y, 1.9);
  // the watch gallery: corbels, then an open arcade with a lit room behind
  pale(0.3);
  spin([[30.4, TR], [30.7, 4.62], [31.1, 4.66], [31.5, 4.98], [31.9, 4.98], [31.9, 2]]);
  for (let i = 0; i < 28; i++) {
    const q = p(out((i / 28) * 2 * PI, 4.56));
    L.box(q[0], q[1], 0.34, 0.3, Y + 29.6, Y + 30.8, turn + (i / 28) * 2 * PI, true);
  }
  L.mat('glow', [78, 54, 28]);
  spin([[31.9, 3], [36.6, 3]], 16);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI, A = p(out(a, 4.62)), B = p(out(a + PI / 6, 4.62)), l = Math.hypot(B[0] - A[0], B[1] - A[1]), hole = L.opening(l / 2, 1.5, Y + 32.8, Y + 36, 'pointed', 6);
    brick(0.25);
    L.slab(A, B, 0.55, rc(0, l, Y + 31.9, Y + 36.8), [hole], { back: true, base: 0, top: 40 });
    pale(0.35);
    const g = (s, y, d) => [A[0] + ((B[0] - A[0]) / l) * s + ((B[1] - A[1]) / l) * d, A[1] + ((B[1] - A[1]) / l) * s - ((B[0] - A[0]) / l) * d, y], q = p(out(a, 4.62));
    for (let j = 2; j < hole.length - 1; j++) L.beam(g(...hole[j], 0.03), g(...hole[j + 1], 0.03), 0.1);
    L.rod([q[0], q[1], Y + 31.9], [q[0], q[1], Y + 36.6], 0.17, 7);
    L.box(q[0], q[1], 0.52, 0.52, Y + 35, Y + 35.3, turn + a, true);
    for (let j = 0; j < 5; j++) L.rod(g(l / 2 - 0.6 + j * 0.3, Y + 31.9, -0.2), g(l / 2 - 0.6 + j * 0.3, Y + 32.8, -0.2), 0.05, 5);
  }
  pale(0.35);
  spin([[36.6, 4.6], [36.8, 4.9], [37.2, 4.95], [37.3, 5.1], [37.6, 5.1], [37.6, 4.4]]);
  brick(0.25);
  spin([[37.5, 4.5], [42.4, 4.5]]);
  pale(0.35);
  spin([[42, 4.5], [42.1, 4.75], [42.5, 4.85], [42.5, 4.2]]);
  // slate spire
  const R = [[42.4, 5], [43, 4.55], [44.4, 3.98], [44.9, 3.78], [45.4, 3.58], [45.9, 3.36], [47.6, 2.55], [48, 2.34], [48.4, 2.14], [48.8, 1.92], [51.2, 0.32]];
  R.slice(1).forEach((r, i) => {
    slate([0, 0, 1, 0, 1, 0, 1, 0, 1, 0][i]);
    L.lathe(c[0], c[1], rows([R[i], r]), 16, { smooth: false });
  });
  L.mat('copper', [96, 138, 122]);
  spin([[51.1, 0.4], [51.4, 0.3], [51.55, 0.14]], 8);
  L.mat('metal', [60, 60, 58]);
  L.rod([c[0], c[1], Y + 51.3], [c[0], c[1], Y + 53], 0.05, 5, 0.03);
  L.ball(c[0], c[1], Y + 52.2, 0.16, 6);
  // four clock gables
  for (let k = 0; k < 4; k++) {
    const th = (k * PI) / 2, d = [-Math.sin(th), Math.cos(th)], q = (s, r) => { const m = out(th, r); return [m[0] + d[0] * s, m[1] + d[1] * s]; }, hw = 1.95, ro = 5.15;
    wall(q(-hw, ro), q(hw, ro), 42.6, [], { y0: 37.7, peak: 45.6, thick: 1, flood: 0.3 });
    brick(0.25);
    L.prism([q(-hw, 2.6), q(hw, 2.6), q(hw, ro - 0.3), q(-hw, ro - 0.3)].map(p), Y + 37.7, Y + 42.5, { base: 0, top: 40 });
    for (const s of [1, -1]) {
      const e = [[...q(s * (hw + 0.15), ro - 0.1), 42.45], [...q(s * (hw + 0.15), 1.2), 42.45], [...q(0, 1.2), 45.5], [...q(0, ro - 0.1), 45.5]].map((g) => [...p(g), Y + g[2]]);
      slate(0);
      s > 0 ? L.quad(...e) : L.quad(e[1], e[0], e[3], e[2]);
    }
    // the dial
    const disc = (r, o, dep, hole) => {
      const A = p(q(-2, ro + o)), B = p(q(2, ro + o)), ring = (z) => Array.from({ length: 24 }, (_, i) => [2 + z * Math.cos((i * PI) / 12), Y + 40.7 + z * Math.sin((i * PI) / 12)]);
      L.slab(A, B, dep, ring(r), hole ? [ring(hole)] : [], { back: false });
    };
    pale(0.45);
    disc(1.78, 0.2, 0.25, 1.46);
    L.mat('glow', [150, 128, 88]);
    disc(1.5, 0.06, 0.02);
    L.mat('metal', [26, 24, 24]);
    const mark = (t, r0, r1, w, o = 0.1) => {
      const g = (r) => { const m = q(Math.sin(t) * r, ro + o); return [...p(m), Y + 40.7 + Math.cos(t) * r]; };
      L.beam(g(r0), g(r1), w);
    };
    for (let i = 0; i < 12; i++) mark((i * PI) / 6, 1.12, 1.4, i % 3 ? 0.035 : 0.06);
    // d points to the viewer's right, so t runs clockwise: ten past eight
    mark((8.17 / 12) * 2 * PI, -0.15, 0.78, 0.055, 0.14);
    mark((10 / 60) * 2 * PI, -0.2, 1.2, 0.04, 0.17);
    pale(0.4);
    for (const s of [-1, 1]) {
      const m = p(q(s * hw, ro + 0.05));
      L.rod([m[0], m[1], Y + 37.6], [m[0], m[1], Y + 42.6], 0.2, 7);
      L.lathe(m[0], m[1], rows([[42.6, 0.3], [42.9, 0.26], [44, 0]]), 7);
    }
  }
  // the stair turret on its Sixth Avenue side, carried on a corbel
  const t = p([35.3, -0.35]), tr = (r, n = 14) => L.lathe(t[0], t[1], rows(r), n);
  pale(0.12);
  tr([[8.4, 0.1], [9.4, 0.7], [9.8, 0.8], [10.4, 1.25], [10.8, 1.36], [11, 1.36]]);
  brick(0.14);
  tr([[11, 1.25], [34, 1.25]]);
  pale(0.16);
  for (const y of [13.5, 17, 21, 24.4, 28.2, 30.6]) tr([[y, 1.2], [y, 1.33], [y + 0.32, 1.33], [y + 0.32, 1.2]]);
  L.mat('glow', [88, 62, 34]);
  for (let i = 0; i < 6; i++) {
    const a = turn - 1.57 + (i % 2 ? 0.55 : -0.55), m = [t[0] + Math.cos(a) * 1.24, t[1] + Math.sin(a) * 1.24];
    L.box(m[0], m[1], 0.1, 0.3, Y + 15 + i * 2.7, Y + 16.3 + i * 2.7, a);
  }
  for (let i = 0; i < 8; i++) {
    const a = turn + ((i + 0.5) * PI) / 4, m = [t[0] + Math.cos(a) * 1.24, t[1] + Math.sin(a) * 1.24];
    L.box(m[0], m[1], 0.1, 0.42, Y + 31.6, Y + 33.3, a);
  }
  pale(0.25);
  tr([[33.8, 1.25], [34.1, 1.5], [34.5, 1.56], [34.5, 1]]);
  slate(0);
  tr([[34.4, 1.66], [35, 1.42], [36.6, 0.98]], 12);
  slate(1);
  tr([[36.6, 0.98], [37.1, 0.84]], 12);
  slate(0);
  tr([[37.1, 0.84], [40, 0.06]], 12);
  L.mat('metal', [60, 60, 58]);
  L.rod([t[0], t[1], Y + 39.9], [t[0], t[1], Y + 41], 0.05, 5, 0.02);
  L.bead(c[0], c[1], Y + 40.7);
}

// ---------------------------------------------------------------- cheap models for the skyline
function farArch(L) {
  marble(L, 0.45);
  for (const f of [north, south]) relief(L, f, 0, f === north ? 2 * H : 0, [[-W, 0], [-O, 0], ...arc(O, PI, 0, 10), [O, 0], [W, 0], [W, 16.4], [-W, 16.4]]);
  L.box(0, 0, 17.2, 6, 16.4, 19).box(0, 0, 19, 7.8, 19, 19.5, 0, true).box(0, 0, 16.8, 5.6, 19.5, 22.7).box(0, 0, 17.8, 6.6, 22.7, 23.3, 0, true);
}
function farLibrary(L) {
  const p = ([a, b]) => L.local([LO[0] + a * LC - b * LS, LO[1] + a * LS + b * LC]), Y = L.ground(...p([20, 5])) + 0.1, c = p(TW);
  const at = (a, b) => p([a, b]), rows = (r) => r.map(([y, q]) => [Y + y, q]);
  L.mat('brick', BRICK, { base: 0, top: 40 });
  L.prism([[4.6, 0], [36, 0], [39.7, 8.1], [29.4, 21.2], [21.2, 20.7], [15.65, 20.8], [12, 13], [4.6, 13]].map(p), Y - 0.8, Y + 14, { base: 0, top: 40 });
  L.lathe(c[0], c[1], rows([[-0.8, TR], [31, TR], [32, 4.9], [42.4, 4.7]]), 12);
  L.mat('stone', PALE, { flood: 0.2 });
  for (const [y, h, q] of [[13.4, 0.6, 4.5], [31, 0.9, 5], [36.6, 1, 5.1], [42, 0.5, 5]]) L.lathe(c[0], c[1], rows([[y, q], [y + h, q]]), 12);
  L.mat('slate', [90, 92, 98], { seed: 23 });
  const m = at(20.3, 6.5), k = at(29, 11);
  L.gable(m[0], m[1], 31.4, 13.8, Y + 13.7, Y + 26.5, 1.625, 0.3).gable(k[0], k[1], 14, 12, Y + 13.7, Y + 25.6, 1.625 + Math.atan2(0.618, 0.786), 0.1);
  L.lathe(c[0], c[1], rows([[42.4, 5], [44.4, 4], [51.4, 0]]), 12);
  const t = at(35.3, -0.35);
  L.lathe(t[0], t[1], rows([[34.4, 1.6], [40, 0]]), 8);
  L.mat('brick', BRICK, { base: 0, top: 40 });
  L.lathe(t[0], t[1], rows([[10, 0.8], [11, 1.25], [34.4, 1.25]]), 8);
  L.mat('glow', [150, 128, 88]);
  for (let i = 0; i < 4; i++) {
    const th = (i * PI) / 2, d = [-Math.sin(th), Math.cos(th)], q = (s) => p([TW[0] + Math.cos(th) * 5.2 + d[0] * s, TW[1] + Math.sin(th) * 5.2 + d[1] * s]);
    L.slab(q(-2), q(2), 0, Array.from({ length: 12 }, (_, j) => [2 + 1.5 * Math.cos((j * PI) / 6), Y + 40.7 + 1.5 * Math.sin((j * PI) / 6)]), [], { back: false });
  }
  L.bead(c[0], c[1], Y + 40.7);
}
