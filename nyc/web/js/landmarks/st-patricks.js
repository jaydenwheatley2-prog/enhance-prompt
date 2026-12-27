// St. Patrick's Cathedral, Fifth Avenue between 50th and 51st Streets (James Renwick, 1858-88; Lady Chapel 1906).
// u runs from the Fifth Avenue front (u = 0) towards Madison Avenue, v is north. y = 0 is the Fifth Avenue sidewalk.
// Known heights: spires 330 ft, square towers 136 ft, octagons 54 ft, central gable 156 ft, rose window 26 ft across.
const F0 = 1.1, // church floor and terrace
  AISLE = 13.2, // top of the aisle walls
  AV = 17.4, // aisle wall, from the centre line
  CV = 8.2, // clerestory wall
  LEAN = 18.2, // where the aisle roof meets the clerestory
  EAVE = 29.6,
  RIDGE = 42.6,
  TU = 5.8, // tower centre along u
  TV = 13.5, // and from the centre line
  TH = 4.3, // half of the tower's core
  TTOP = 41.5,
  OTOP = 57.4,
  TX0 = 46.2, // transept arm
  TX1 = 62.6,
  TXV = 22.6,
  AP = 86.4, // centre of the apse
  BRONZE = [104, 74, 44],
  FIELD = [
    [16, 25, 62],
    [18, 36, 62],
    [26, 20, 60],
    [15, 30, 56],
  ],
  JEWEL = [
    [68, 17, 22],
    [70, 48, 20],
    [18, 48, 40],
    [50, 21, 58],
    [24, 50, 74],
    [66, 28, 30],
  ];

// a wall frame from a to b, seen from outside with a on the left. p(along, y, outwards) gives a point in space
const frame = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l;
  return {
    a,
    b,
    l,
    x,
    y,
    p: (s, h, o = 0) => [a[0] + x * s + y * o, a[1] + y * s - x * o, h],
    off: (o) => [
      [a[0] + y * o, a[1] - x * o],
      [b[0] + y * o, b[1] - x * o],
    ],
  };
};
// a wall facing north (s = 1) or south (s = -1) between u0 and u1
const flank = (s, u0, u1, v) => (s < 0 ? frame([u0, -v], [u1, -v]) : frame([u1, v], [u0, v]));
// the four faces of a square: front (Fifth Avenue), south, east, north
const faces = (u, v, h) => {
  const c = [
    [u - h, v + h],
    [u - h, v - h],
    [u + h, v - h],
    [u + h, v + h],
  ];
  return c.map((q, i) => frame(q, c[(i + 1) % 4]));
};
const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const mix = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
const unit = (d) => {
  const l = Math.hypot(...d) || 1;
  return d.map((q) => q / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function gothic(L) {
  let zone = 0.14, // how strongly this part is floodlit
    pick = 3;
  // faces are drawn from one side only: turn them to look along d
  const turn = (p, d) => {
    const m = p.length > 3 ? 3 : 2,
      n = cross(add(p[1], p[0], -1), add(p[m], p[0], -1)),
      k = cross(add(p[2], p[0], -1), add(p[m], p[1], -1));
    return (m === 3 ? k : n)[0] * d[0] + (m === 3 ? k : n)[1] * d[1] + (m === 3 ? k : n)[2] * d[2] < 0 ? p.slice().reverse() : p;
  };
  const G = {
    quad: (a, b, c, d, to) => L.quad(...turn([a, b, c, d], to)),
    tri: (a, b, c, to) => L.tri(...turn([a, b, c], to)),
    zone(z) {
      zone = z;
      return G;
    },
    // marble: hi for ribs and carving, mid for walls, lo for recesses, dark for openings
    hi: () => L.mat('stone', [226, 221, 210], { flood: Math.min(1, zone * 1.4) }),
    mid: () => L.mat('stone', [203, 198, 187], { flood: zone }),
    lo: () => L.mat('stone', [142, 138, 131], { flood: zone * 0.35 }),
    dark: () => L.mat('stone', [44, 44, 48]),
    slate: () => L.mat('slate', [92, 96, 100], { seed: 52 }),
    // pointed opening from its springing line
    arch: (c, w, y0, spring, n = 6) => L.opening(c, w, y0, spring + w * 0.87, 'pointed', n),
    wall(f, y0, y1, holes = [], depth = 0.7, outline) {
      G.mid();
      L.slab(
        f.a,
        f.b,
        depth,
        outline || [
          [0, y0],
          [f.l, y0],
          [f.l, y1],
          [0, y1],
        ],
        holes,
        { back: false },
      );
    },
    plate(f, out, outline, holes = [], depth = 0, back = false) {
      const [a, b] = f.off(out);
      L.slab(a, b, depth, outline, holes, { back });
    },
    // moulding round an arch
    hood(f, c, w, y0, spring, t, out, depth = out, n = 6) {
      const o = G.arch(c, w + 2 * t, y0, spring, n),
        i = G.arch(c, w, y0, spring, n);
      // up the right side and over, then back along the inner edge
      G.plate(f, out, [...o.slice(1), o[0], i[0], ...i.slice(1).reverse()], [], depth);
    },
    band(f, y, h, out, ext = out) {
      const q = (s, k, o) => f.p(s, k, o),
        e = f.l + ext;
      L.quad(q(-ext, y, out), q(e, y, out), q(e, y + h, out), q(-ext, y + h, out));
      L.quad(q(-ext, y + h, out), q(e, y + h, out), q(e, y + h + out * 0.5, 0), q(-ext, y + h + out * 0.5, 0));
      L.quad(q(-ext, y, 0), q(e, y, 0), q(e, y, out), q(-ext, y, out));
    },
    // pierced parapet
    parapet(f, y, h, out = 0.1, both = false) {
      const n = Math.max(2, Math.round(f.l / 0.95)),
        k = f.l / n,
        holes = [];
      for (let i = 0; i < n; i++) {
        const c = (i + 0.5) * k,
          w = k * 0.3;
        holes.push([
          [c - w, y + h * 0.18],
          [c + w, y + h * 0.18],
          [c + w, y + h * 0.55],
          [c, y + h * 0.84],
          [c - w, y + h * 0.55],
        ]);
      }
      G.hi();
      G.plate(
        f,
        out,
        [
          [0, y],
          [f.l, y],
          [f.l, y + h],
          [0, y + h],
        ],
        holes,
        0,
        both,
      );
      G.band(f, y + h, 0.16, out + 0.12, 0);
    },
    // a leaf of carving on an edge: o points away from the edge, e along it
    crocket(p, o, e, h) {
      const s = cross(o, e),
        a = add(p, e, -0.5 * h),
        b = add(p, e, 0.45 * h),
        t = add(add(p, o, h), e, 0.4 * h),
        m = add(p, o, 0.35 * h),
        l = add(m, s, 0.42 * h),
        r = add(m, s, -0.42 * h);
      G.tri(a, l, t, s);
      G.tri(a, t, r, s.map((q) => -q));
      if (h < 0.24) return;
      G.tri(b, t, l, add(e, s, 0.5));
      G.tri(b, r, t, add(e, s, -0.5));
    },
    finial(p, h) {
      const [u, v, y] = p,
        R = L.ring(u, v, h * 0.32, 4);
      for (let i = 0; i < 4; i++) {
        const a = [...R[i], y + h * 0.2],
          b = [...R[(i + 1) % 4], y + h * 0.2];
        L.tri(a, b, [u, v, y + h]).tri(b, a, [u, v, y - h * 0.4]);
      }
    },
    cross(p, h, f) {
      const [u, v, y] = p,
        r = h * 0.055;
      L.beam([u, v, y], [u, v, y + h], r);
      L.beam([u - f.x * h * 0.28, v - f.y * h * 0.28, y + h * 0.66], [u + f.x * h * 0.28, v + f.y * h * 0.28, y + h * 0.66], r);
    },
    // sloping copings of a gable with leaves along them
    coping(f, c, half, y0, y1, out, n, r = 0.2, lf = 0.4) {
      const top = f.p(c, y1, out);
      for (const s of [-1, 1]) {
        const a = f.p(c + s * half, y0, out),
          e = unit(add(top, a, -1)),
          o = unit([(f.x * s * (y1 - y0)) / half, (f.y * s * (y1 - y0)) / half, 1]);
        L.beam(a, top, r);
        for (let i = 0; i < n; i++) G.crocket(add(mix(a, top, (i + 0.6) / (n + 0.3)), o, r * 0.7), o, e, lf);
      }
    },
    // square shaft, four little gables, a crocketed spirelet and its finial
    pinnacle(u, v, w, y0, ys, y1, n = 4, rot = 0) {
      const R = (k) => L.rect(u, v, w * k, w * k, rot),
        b = R(1),
        top = [u, v, y1];
      G.mid();
      L.prism(b, y0, ys, { roof: false });
      G.hi();
      const g = ys + w * 1.15;
      for (let i = 0; i < 4; i++) {
        const f = frame(b[i], b[(i + 1) % 4]),
          l = f.p(-w * 0.08, ys - w * 0.1, w * 0.12),
          r = f.p(w * 1.08, ys - w * 0.1, w * 0.12),
          a = f.p(w / 2, g, w * 0.12);
        L.tri(l, r, a).tri(r, [u, v, g], a).tri(l, a, [u, v, g]);
      }
      const q = R(0.74);
      for (let i = 0; i < 4; i++) {
        L.tri([...q[i], ys], [...q[(i + 1) % 4], ys], top);
        const o = unit([q[i][0] - u, q[i][1] - v, 0.25]),
          p = [...q[i], ys],
          e = unit(add(top, p, -1));
        for (let k = 0; k < n; k++) G.crocket(mix(p, top, 0.3 + (0.62 * k) / n), o, e, w * (0.3 - (0.1 * k) / n));
      }
      G.finial([u, v, y1 - w * 0.25], w * 0.75);
    },
    // stained glass behind an opening: each light has a blue field with a column of jewel-coloured medallions
    panes(f, c, w, y0, y1, nx, ny, out = -0.55) {
      const X = w / nx,
        Y = (y1 - y0) / ny;
      for (let i = 0; i < nx; i++) {
        const s = c - w / 2 + X * i,
          m = s + X / 2;
        L.mat('glow', FIELD[(pick = (pick * 37 + 11) % 251) % 4]);
        L.quad(f.p(s, y0, out), f.p(s + X, y0, out), f.p(s + X, y1, out), f.p(s, y1, out));
        for (let j = 0; j < ny; j++) {
          const h = y0 + Y * (j + 0.5),
            gem = (q, x, y) => L.quad(f.p(m, q - y, out + 0.05), f.p(m + x, q, out + 0.05), f.p(m, q + y, out + 0.05), f.p(m - x, q, out + 0.05));
          pick = (pick * 37 + i * 11 + j * 7 + 5) % 251;
          L.mat('glow', JEWEL[pick % 6]);
          gem(h, X * 0.44, Y * 0.34);
          if (!j) continue;
          L.mat('glow', JEWEL[(pick + 2) % 6]);
          gem(h - Y / 2, X * 0.3, Y * 0.14);
        }
      }
    },
    foil: (c, y, r, n = 12, k = 0.72, ph = 0) =>
      Array.from({ length: n }, (_, i) => {
        const t = ph + (i / n) * 6.28319,
          q = i % 2 ? r * k : r;
        return [c + Math.cos(t) * q, y + Math.sin(t) * q];
      }),
    // stone tracery for a pointed window: a row of lights under a foiled circle
    tracery(f, c, w, y0, spring, lights, out = -0.28, depth = 0) {
      const m = Math.min(0.2, w * 0.05),
        lw = (w - m * (lights + 1)) / lights,
        holes = [];
      for (let i = 0; i < lights; i++)
        holes.push(L.opening(c - w / 2 + m + lw / 2 + i * (lw + m), lw, y0 + 0.12, spring + w * 0.06, 'pointed', 4));
      holes.push(G.foil(c, spring + w * 0.38, w * 0.23));
      for (const s of [-1, 1]) holes.push(G.foil(c + s * w * 0.275, spring + w * 0.185, w * 0.075, 6, 0.7));
      G.hi();
      G.plate(f, out, G.arch(c, w + 0.04, y0, spring), holes, depth);
    },
    // the works: glass, tracery and a hood. Returns the hole to leave in the wall
    window(f, c, w, y0, y1, lights, rows, o = {}) {
      const spring = y1 - w * 0.87;
      if (o.dark) {
        L.mat('glow', [42, 29, 16]);
        G.plate(f, -0.6, G.arch(c, w + 0.1, y0, spring, 4));
        // louvres
        G.lo();
        const n = Math.round((spring - y0) / 0.8);
        for (let i = 0; i < n; i++) {
          const h = y0 + 0.3 + i * 0.8;
          L.quad(f.p(c - w / 2, h, -0.32), f.p(c + w / 2, h, -0.32), f.p(c + w / 2, h + 0.5, -0.58), f.p(c - w / 2, h + 0.5, -0.58));
        }
      } else G.panes(f, c, w, y0, y1, lights, rows);
      G.tracery(f, c, w, y0, spring, lights, -0.24, o.depth || 0);
      if (o.hood !== 0) G.hood(f, c, w, y0, spring, o.hood || 0.26, 0.2);
      return G.arch(c, w, y0, spring);
    },
    // blind arch drawn as a darker recess
    blind(f, c, w, y0, y1, out = 0.04, n = 4) {
      G.lo();
      G.plate(f, out, L.opening(c, w, y0, y1, 'pointed', n));
    },
    // buttress against a wall: stages [[top, projection], ...], each with a sloping weathering and a gablet
    buttress(f, s, w, y0, stages) {
      let b = y0;
      stages.forEach(([t, d], i) => {
        const nx = stages[i + 1] ? stages[i + 1][1] : 0,
          h = Math.min(1.6, (d - nx) * 2.2),
          l = s - w / 2,
          r = s + w / 2;
        G.mid();
        L.quad(f.p(l, b, d), f.p(r, b, d), f.p(r, t, d), f.p(l, t, d));
        L.quad(f.p(l, b, 0), f.p(l, b, d), f.p(l, t, d), f.p(l, t, 0));
        L.quad(f.p(r, b, d), f.p(r, b, 0), f.p(r, t, 0), f.p(r, t, d));
        if (t - b > 3) G.blind(f, s, w * 0.5, b + 1.2, t - 1.1, d + 0.04, 2);
        G.hi();
        L.quad(f.p(l, t, d), f.p(r, t, d), f.p(r, t + h, nx), f.p(l, t + h, nx));
        const a = f.p(s, t + w * 1.1, d + 0.1);
        L.tri(f.p(l - 0.08, t - 0.15, d + 0.1), f.p(r + 0.08, t - 0.15, d + 0.1), a);
        L.tri(f.p(r + 0.08, t - 0.15, d + 0.1), f.p(s, t + w * 1.1, nx), a).tri(f.p(l - 0.08, t - 0.15, d + 0.1), a, f.p(s, t + w * 1.1, nx));
        b = t;
      });
    },
    // gabled doorway: splayed orders stepping back to bronze doors under a carved tympanum
    portal(f, c, w, spring, gable, proj, o = {}) {
      const n = o.orders || 4,
        t = o.t || 0.36,
        W = w + 2 * t * n,
        half = W / 2 + (o.side || 0.5),
        apex = spring + W * 0.87,
        gy = spring + W * 0.3;
      // doors
      const door = spring - (o.lintel ?? 0.2);
      L.mat('metal', BRONZE);
      G.plate(f, 0.12, [
        [c - w / 2, F0],
        [c + w / 2, F0],
        [c + w / 2, door],
        [c - w / 2, door],
      ]);
      L.mat('metal', [138, 100, 60]);
      const cols = o.big ? 4 : 2,
        rows = o.big ? 5 : 4,
        cw = w / cols,
        rh = (door - F0 - 0.2) / rows;
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const s = c - w / 2 + cw * i,
            h = F0 + 0.1 + rh * j;
          G.plate(
            f,
            0.2,
            [
              [s + cw * 0.14, h + rh * 0.1],
              [s + cw * 0.86, h + rh * 0.1],
              [s + cw * 0.86, h + rh * 0.9],
              [s + cw * 0.14, h + rh * 0.9],
            ],
            [],
            0.08,
          );
        }
      L.mat('metal', [46, 34, 24]);
      L.beam(f.p(c, F0, 0.16), f.p(c, door, 0.16), 0.06);
      // tympanum
      G.lo();
      G.plate(f, 0.2, [[c - w / 2, door], ...G.arch(c, w, door, spring).slice(1)], [], 0.1);
      G.hi();
      G.plate(
        f,
        0.32,
        [
          [c - w / 2, door - 0.05],
          [c + w / 2, door - 0.05],
          [c + w / 2, door + 0.3],
          [c - w / 2, door + 0.3],
        ],
        [],
        0.12,
      );
      G.hood(f, c, w * 0.42, door + 0.3, spring + w * 0.1, 0.12, 0.34, 0.14, 4);
      if (o.big)
        for (const k of [-1.55, -0.8, 0, 0.8, 1.55]) {
          const [u, v] = f.p(c + k, 0, 0.42);
          G.saint(u, v, door + 0.3, 1.5 - Math.abs(k) * 0.32 + (k ? 0 : 0.35));
        }
      // orders, with a colonnette in each angle
      for (let k = 0; k < n; k++) {
        const wk = w + 2 * t * k,
          out = 0.25 + ((proj - 0.25) * (k + 0.5)) / n;
        k % 2 ? G.mid() : G.hi();
        G.hood(f, c, wk, F0, spring, t, out, proj / n + 0.1, 8);
        G.hi();
        for (const s of [-1, 1]) L.rod(f.p(c + s * (wk / 2 + t * 0.85), F0, out + 0.1), f.p(c + s * (wk / 2 + t * 0.85), spring, out + 0.1), 0.1, 5);
      }
      // the gabled front
      G.mid();
      const hole = G.arch(c, W, F0 + 0.02, spring, 8);
      G.plate(
        f,
        proj,
        [
          [c - half, F0],
          [c + half, F0],
          [c + half, gy],
          [c, gable],
          [c - half, gy],
        ],
        [hole],
        proj,
      );
      G.hi();
      G.hood(f, c, W, F0 + 0.02, spring, 0.16, proj + 0.12, 0.12, 8);
      G.coping(f, c, half + 0.1, gy, gable, proj, o.big ? 8 : 5, 0.18, o.big ? 0.5 : 0.36);
      G.lo();
      const mid = apex + (gable - apex) * 0.32;
      G.plate(f, proj + 0.05, G.foil(c, mid, (gable - apex) * 0.2, 12, 0.7));
      G.hi();
      G.cross(f.p(c, gable - 0.1, proj), o.big ? 2 : 1.4, f);
      for (const s of [-1, 1]) {
        const [u, v] = f.p(c + s * (half + 0.32), 0, proj - 0.35);
        G.pinnacle(u, v, 0.8, F0, gy - 0.4, gy + (gable - gy) * 0.55, 3, Math.atan2(f.y, f.x));
      }
    },
    saint(u, v, y, h) {
      L.lathe(
        u,
        v,
        [
          [y, h * 0.16],
          [y + h * 0.5, h * 0.12],
          [y + h * 0.72, h * 0.155],
          [y + h * 0.81, h * 0.05],
          [y + h * 0.9, h * 0.085],
          [y + h, 0.01],
        ],
        5,
      );
    },
    roof(a, b, c, d) {
      G.slate();
      G.quad(a, b, c, d, [0, 0, 1]);
    },
    // a row of leaves along the ridge
    cresting(a, b, y) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.round(l / 1.25);
      L.mat('metal', [92, 104, 98]);
      L.beam([...a, y], [...b, y], 0.14);
      for (let i = 0; i < n; i++) {
        const q = (t, h) => [a[0] + ((b[0] - a[0]) * (i + t)) / n, a[1] + ((b[1] - a[1]) * (i + t)) / n, y + h],
          p = [q(0.18, 0.1), q(0.82, 0.1), q(0.5, 0.95)];
        L.tri(...p).tri(p[1], p[0], p[2]);
      }
    },
  };
  return G;
}

// one of the twin towers. s = 1 is the north tower
function tower(L, G, s) {
  const u = TU,
    v = s * TV,
    fs = faces(u, v, TH),
    inner = s > 0 ? 1 : 3, // the face towards the central gable
    outer = 4 - inner;
  fs.forEach((f, i) => {
    const c = f.l / 2,
      low = i === 2 ? LEAN - 1 : i === inner ? 30 : F0;
    const holes = [];
    G.zone(i === 0 ? 0.2 : 0.14);
    if (i === 0) G.portal(f, c, 2.5, 5.2, 13, 1.55, { orders: 3, t: 0.34, side: 0.35 });
    if (i === outer) holes.push(G.window(f, c, 3.2, 4.4, 12, 3, 4));
    if (i === 0 || i === outer) {
      holes.push(G.window(f, c, 3.7, 16.2, 27, 3, 6, { depth: i ? 0 : 0.12 }));
      G.blind(f, c - 1.6, 0.7, 14.1, 15.6);
      G.blind(f, c, 0.7, 14.1, 15.6);
      G.blind(f, c + 1.6, 0.7, 14.1, 15.6);
      G.hi();
      G.band(f, 13.2, 0.35, 0.3);
    }
    // belfry
    holes.push(G.window(f, c, 3.5, 30.4, 39, 2, 1, { dark: 1, hood: 0.34 }));
    G.wall(f, low, TTOP, holes);
    G.hi();
    G.coping(f, c, 2.5, 36.6, 43.6, 0.3, 6, 0.16, 0.4);
    G.finial(f.p(c, 43.5, 0.3), 1.2);
    G.lo();
    G.plate(f, 0.26, G.foil(c, 40.9, 0.65));
    G.hi();
    if (low < 28) G.band(f, 28.2, 0.4, 0.32);
    G.band(f, 40.9, 0.6, 0.45);
    G.parapet(f, TTOP, 1.25, 0.32, true);
    // angle buttresses
    for (const q of [0.75, f.l - 0.75]) {
      const near = i === 0 || i === outer;
      if (near || i === inner)
        G.buttress(
          f,
          q,
          1.5,
          i === inner ? F0 : F0,
          [
            [13.4, 1.4],
            [27.6, 1.15],
            [36.4, 0.8],
          ],
        );
      else G.buttress(f, q, 1.5, low, [[36.4, 0.8]]);
      const [pu, pv] = f.p(q, 0, 0.5);
      G.pinnacle(pu, pv, 0.62, 36.4, 38.6, 41.8, 2);
    }
  });
  G.mid();
  L.flat(L.rect(u, v, TH * 2, TH * 2), TTOP, 'same');

  // corner pinnacles and the little flying struts behind them
  G.zone(0.24);
  const R = 4.05;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const cu = u + a * (TH - 0.35),
        cv = v + b * (TH - 0.35);
      G.pinnacle(cu, cv, 1.5, TTOP - 0.1, 47.2, 54.6, 6);
      G.hi();
      L.beam([cu, cv, 46.6], [u + a * 2.7, v + b * 2.7, 49.4], 0.17);
    }
  // octagonal lantern
  const oct = (r) => L.ring(u, v, r, 8, Math.PI / 8),
    O = oct(R);
  for (let k = 0; k < 8; k++) {
    const f = frame(O[k], O[(k + 1) % 8]),
      c = f.l / 2;
    const hole = G.window(f, c, 1.85, 43.6, 53.4, 2, 1, { dark: 1, hood: 0.2 });
    G.wall(f, TTOP, OTOP - 0.8, [hole], 0.4);
    G.hi();
    G.coping(f, c, 1.25, 52, 58.6, 0.32, 5, 0.12, 0.32);
    L.quad(f.p(0.4, 52, 0.3), f.p(f.l - 0.4, 52, 0.3), f.p(c, 58.4, 0.3), f.p(c, 58.4, 0.3));
    G.lo();
    G.plate(f, 0.34, G.foil(c, 55, 0.42, 10));
    G.hi();
    G.finial(f.p(c, 58.6, 0.3), 1);
    G.band(f, OTOP - 0.8, 0.6, 0.35, 0.1);
    const [a, b] = O[k];
    G.pinnacle(u + (a - u) * 1.05, v + (b - v) * 1.05, 0.72, TTOP, 55.6, 61.4, 3, Math.PI / 8 + (k * Math.PI) / 4);
  }
  spire(L, G, u, v);
}

// tapering octagon: eight ribs with crockets, pierced panels between them, a cross on top
function spire(L, G, u, v) {
  const y0 = OTOP - 0.3,
    y1 = 97.4,
    r0 = 3.72,
    r1 = 0.24,
    rad = (y) => r0 + ((r1 - r0) * (y - y0)) / (y1 - y0),
    at = (k, y, e = 0) => {
      const t = Math.PI / 8 + (k * Math.PI) / 4,
        r = rad(y) + e;
      return [u + Math.cos(t) * r, v + Math.sin(t) * r, y];
    },
    lv = [y0, 62.6, 67.6, 72.2, 76.6, 80.7, 84.5, 88, y1];
  G.zone(0.27);
  const outer = [
      [-1, 0],
      [1, 0],
      [1, 0.52],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0.52],
    ],
    inner = [
      [-0.46, 0.12],
      [0.46, 0.12],
      [0.46, 0.6],
      [0.3, 0.76],
      [0, 0.9],
      [-0.3, 0.76],
      [-0.46, 0.6],
    ];
  for (let j = 0; j + 1 < lv.length; j++) {
    const a = lv[j],
      b = lv[j + 1],
      solid = j === lv.length - 2;
    for (let k = 0; k < 8; k++) {
      const A = at(k, a),
        B = at(k + 1, a),
        C = at(k + 1, b),
        D = at(k, b);
      G.mid();
      if (solid) {
        L.quad(A, B, C, D);
        continue;
      }
      const q = ([s, t]) => mix(mix(A, B, (s + 1) / 2), mix(D, C, (s + 1) / 2), t);
      for (let i = 0; i < 7; i++) {
        const n = (i + 1) % 7;
        const p = [q(outer[i]), q(outer[n]), q(inner[n]), q(inner[i])];
        L.quad(...p);
        // the far side shows through the openings
        L.quad(...p.reverse());
      }
      // a mullion up the middle of the lower, wider panels
      if (j < 4) {
        G.hi();
        L.beam(q([0, 0.12]), q([0, 0.88]), 0.07);
      }
    }
    G.hi();
    if (j)
      L.lathe(
        u,
        v,
        [
          [a - 0.2, rad(a - 0.2)],
          [a, rad(a) + 0.16],
          [a + 0.2, rad(a + 0.2)],
        ],
        8,
        { smooth: false, arc: [Math.PI / 8, Math.PI / 8 + 6.28319] },
      );
  }
  G.hi();
  for (let k = 0; k < 8; k++) {
    const a = at(k, y0, 0.06),
      b = at(k, y1, 0.02),
      t = Math.PI / 8 + (k * Math.PI) / 4,
      e = unit(add(b, a, -1)),
      o = [Math.cos(t) * 0.995, Math.sin(t) * 0.995, 0.09];
    L.rod(a, b, 0.24, 4, 0.1);
    for (let i = 0; i < 20; i++) {
      const y = 62.4 + i * 1.72;
      G.crocket(at(k, y, 0.2 - i * 0.005), o, e, 0.52 - i * 0.013);
    }
  }
  // gabled lucarnes on the four main faces
  for (let k = 0; k < 4; k++) {
    const t = (k * Math.PI) / 2,
      c = Math.cos(t),
      z = Math.sin(t),
      d = 3.5,
      w = 1.7,
      f = frame([u + c * d + (z * w) / 2, v + z * d - (c * w) / 2], [u + c * d - (z * w) / 2, v + z * d + (c * w) / 2]),
      back = rad(66) * 0.92 - d;
    const hole = L.opening(w / 2, 0.95, 58.8, 62.6, 'pointed', 4);
    G.mid();
    G.plate(
      f,
      0,
      [
        [0, OTOP - 0.4],
        [w, OTOP - 0.4],
        [w, 62],
        [w / 2, 66],
        [0, 62],
      ],
      [hole],
      0.25,
    );
    L.quad(f.p(0, OTOP, back), f.p(0, OTOP, 0), f.p(0, 62, 0), f.p(0, 62, back));
    L.quad(f.p(w, OTOP, 0), f.p(w, OTOP, back), f.p(w, 62, back), f.p(w, 62, 0));
    L.quad(f.p(0, 62, back), f.p(0, 62, 0), f.p(w / 2, 66, 0), f.p(w / 2, 66, back));
    L.quad(f.p(w, 62, 0), f.p(w, 62, back), f.p(w / 2, 66, back), f.p(w / 2, 66, 0));
    G.hi();
    G.coping(f, w / 2, w / 2 + 0.1, 62, 66, 0.02, 4, 0.1, 0.3);
    G.finial(f.p(w / 2, 66, 0), 0.9);
  }
  // finial and cross
  L.lathe(
    u,
    v,
    [
      [y1 - 0.4, 0.26],
      [y1, 0.62],
      [y1 + 0.35, 0.3],
      [y1 + 0.7, 0.42],
      [y1 + 1, 0.1],
    ],
    8,
  );
  G.cross([u, v, y1 + 0.9], 2.3, frame([0, 1], [0, -1]));
}

// the middle of the front: great portal, saints' gallery, rose window and gable
function centre(L, G) {
  const h = 7.95,
    f = frame([1.7, h], [1.7, -h]),
    c = h,
    ry = 27,
    r = 3.97;
  G.zone(0.2);
  const ring = (q, n = 32) => Array.from({ length: n }, (_, i) => [c + Math.cos((i / n) * 6.28319) * q, ry + Math.sin((i / n) * 6.28319) * q]);
  G.wall(f, 0, 0, [ring(r)], 0.7, [
    [0, F0],
    [2 * h, F0],
    [2 * h, 33.6],
    [c, 47],
    [0, 33.6],
  ]);
  G.portal(f, c, 3.7, 6.1, 17.2, 2.7, { orders: 5, t: 0.42, side: 0.5, big: 1, lintel: 0.1 });

  for (const s of [-1, 1])
    for (const q of [5.75, 7.05]) {
      G.blind(f, c + s * q, 0.86, 8.6, 16.2);
      G.blind(f, c + s * q, 0.86, 2.6, 7.6);
      G.hi();
      G.hood(f, c + s * q, 0.86, 8.6, 15.45, 0.1, 0.18, 0.18, 4);
      G.hood(f, c + s * q, 0.86, 2.6, 6.85, 0.1, 0.18, 0.18, 4);
    }
  G.band(f, 8, 0.25, 0.22, 0);

  // saints' gallery
  G.hi();
  G.band(f, 17.3, 0.35, 0.4, 0);
  G.band(f, 21.4, 0.3, 0.45, 0);
  const n = 11,
    k = (2 * h) / n;
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * k;
    G.blind(f, s, k * 0.72, 17.75, 20.9);
    G.hi();
    G.hood(f, s, k * 0.72, 17.75, 20.9 - k * 0.72 * 0.87, 0.1, 0.24, 0.2, 4);
    const [a, b] = f.p(s, 0, 0.22);
    G.saint(a, b, 17.85, 1.95);
  }
  G.parapet(f, 21.7, 0.95, 0.42);

  // rose: coloured glass in rings, then the stone tracery in front of it
  const seg = 24,
    rs = [0, 0.95, 2.35, 3.15, r + 0.1];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < seg; i++) {
      const g = (a, q) => f.p(c + Math.cos((a / seg) * 6.28319 + 0.13) * q, ry + Math.sin((a / seg) * 6.28319 + 0.13) * q, -0.5);
      const pal = [
        [JEWEL[1], JEWEL[1]],
        [FIELD[0], JEWEL[0]],
        [JEWEL[3], FIELD[1]],
        [JEWEL[4], JEWEL[0]],
      ][j];
      L.mat('glow', pal[(i >> 1) % 2].map((q) => q * (j === 3 && i % 2 ? 1.12 : 1)));
      L.quad(g(i, rs[j]), g(i, rs[j + 1]), g(i + 1, rs[j + 1]), g(i + 1, rs[j]));
    }
  const holes = [G.foil(c, ry, 0.78, 16, 0.78)];
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * 6.28319 + Math.PI / 12,
      pt = (q, w) => [c + Math.cos(t) * q - Math.sin(t) * w, ry + Math.sin(t) * q + Math.cos(t) * w];
    holes.push([pt(1.02, -0.12), pt(1.9, -0.36), pt(2.25, -0.32), pt(2.5, 0), pt(2.25, 0.32), pt(1.9, 0.36), pt(1.02, 0.12)]);
    const o = pt(3.2, 0);
    holes.push(G.foil(o[0], o[1], 0.6, 12, 0.76, t));
    const g = t + Math.PI / 12;
    holes.push(G.foil(c + Math.cos(g) * 2.78, ry + Math.sin(g) * 2.78, 0.24, 6, 0.8, g));
    holes.push(G.foil(c + Math.cos(g) * 3.62, ry + Math.sin(g) * 3.62, 0.2, 6, 0.8, g));
  }
  G.hi();
  G.plate(f, -0.2, ring(r + 0.04), holes, 0.14);
  G.plate(f, 0.42, ring(r + 0.42), [ring(r)], 0.6);
  G.mid();
  G.plate(f, 0.22, ring(r + 0.95), [ring(r + 0.42)], 0.22);
  // the arch that frames it, with foils in the corners
  G.hi();
  G.hood(f, c, 11.4, 22.8, 26.6, 0.4, 0.6, 0.6, 14);
  G.blind(f, c, 1, 32.6, 35.4, 0.05);
  G.lo();
  for (const s of [-1, 1]) {
    G.plate(f, 0.05, G.foil(c + s * 4.3, 31.2, 0.6));
    G.plate(f, 0.05, G.foil(c + s * 4.75, 23.6, 0.55));
    G.plate(f, 0.05, G.foil(c + s * 2, 33.1, 0.55));
    G.blind(f, c + s * 6.95, 0.8, 23.4, 32.4);
  }
  // gable: stepped lancets, a niche and a small rose
  for (let i = -4; i <= 4; i++) {
    const a = Math.abs(i),
      top = 42.6 - a * 1.75;
    if (a < 1) continue;
    G.blind(f, c + i * 0.98, 0.72, 37.1 - (a > 3 ? 1 : 0) - (a > 2 ? 0.4 : 0), top - 0.6);
  }
  G.blind(f, c, 1.1, 37.9, 42.2);
  G.hi();
  G.hood(f, c, 1.1, 37.9, 41.2, 0.14, 0.3, 0.3, 4);
  const [a, b] = f.p(c, 0, 0.25);
  G.saint(a, b, 38, 2.6);
  G.lo();
  G.plate(f, 0.05, G.foil(c, 43.9, 0.62));
  G.hi();
  G.coping(f, c, h, 33.6, 47, 0.3, 13, 0.3, 0.62);
  G.cross(f.p(c, 46.8, 0.2), 2.7, f);
}

// one bay of the clerestory: window, parapet, and a pinnacled buttress at its left end
function clerestory(L, G, f, w, lights, ends = [0]) {
  const hole = G.window(f, f.l / 2, w, 19.6, 28.4, lights, 5);
  G.wall(f, LEAN - 1.5, EAVE, [hole]);
  G.hi();
  G.band(f, EAVE - 0.35, 0.35, 0.3, 0);
  G.parapet(f, EAVE, 1.05, 0.22);
  for (const q of ends) {
    G.buttress(f, q * f.l, 0.95, LEAN - 1.5, [
      [24, 1.05],
      [29.8, 0.75],
    ]);
    const [a, b] = f.p(q * f.l, 0, 0.35);
    G.pinnacle(a, b, 0.85, 29.8, 32, 36.4, 3, Math.atan2(f.y, f.x));
  }
}
// one bay of an aisle or chapel wall
function aisle(L, G, f, w, ends = [0]) {
  const c = f.l / 2,
    hole = G.window(f, c, w, 4.4, 11.7, 3, 4);
  G.wall(f, F0, AISLE, [hole]);
  G.hi();
  G.band(f, F0 + 1.5, 0.25, 0.22, 0);
  G.band(f, AISLE - 0.4, 0.4, 0.3, 0);
  G.parapet(f, AISLE, 1, 0.2);
  for (const q of ends) {
    G.buttress(f, q * f.l, 1.1, F0, [
      [7.4, 1.6],
      [12.6, 1.15],
    ]);
    const [a, b] = f.p(q * f.l, 0, 0.65);
    G.pinnacle(a, b, 0.95, 12.6, 14.9, 19.4, 3, Math.atan2(f.y, f.x));
  }
}

function body(L, G) {
  G.zone(0.07);
  const run = (a, b, n, fn) => {
    for (let i = 0; i < n; i++) fn(a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, i);
  };
  for (const s of [-1, 1]) {
    const last = s < 0 ? 1 : 0, // which end of a frame is the Madison Avenue one
      T0 = TU + TH;
    // nave
    run(T0 + 1.1, 42.8, 5, (a, b, i) => aisle(L, G, flank(s, a, b, AV), 3.3, i < 4 ? [last] : []));
    run(T0, TX0, 6, (a, b, i) => clerestory(L, G, flank(s, a, b, CV), 3.7, 4, i < 5 ? [last] : []));
    G.roof([T0, s * AV, AISLE + 0.1], [TX0, s * AV, AISLE + 0.1], [TX0, s * CV, LEAN], [T0, s * CV, LEAN]);
    // chapels beside the transept, then the choir
    run(TX1 + 0.9, 73.9, 2, (a, b, i) => aisle(L, G, flank(s, a, b, TXV - 0.4), 3, i ? [last] : [last]));
    run(73.9, 94.7, 3, (a, b) => aisle(L, G, flank(s, a, b, 18.1), 3.3, [last]));
    run(TX1, AP, 4, (a, b, i) => clerestory(L, G, flank(s, a, b, CV), 3.6, 4, i < 4 ? [last] : []));
    G.roof([73.9, s * 18, AISLE + 0.1], [94.6, s * 18, AISLE + 0.1], [94.6, s * CV, LEAN], [73.9, s * CV, LEAN]);
    G.roof([TX1, s * 22, AISLE + 0.1], [73.9, s * 22, AISLE + 0.1], [73.9, s * CV, LEAN], [TX1, s * CV, LEAN]);
    G.mid();
    // ends of the lean-to roofs
    const E = [1, 0, 0];
    G.tri([73.9, s * 22, AISLE], [73.9, s * CV, AISLE], [73.9, s * CV, LEAN], E);
    G.tri([94.6, s * 18, AISLE], [94.6, s * CV, AISLE], [94.6, s * CV, LEAN], E);
    G.quad([73.9, s * 22.2, F0], [73.9, s * 18, F0], [73.9, s * 18, AISLE + 1], [73.9, s * 22.2, AISLE + 1], E);
    // main roof
    G.roof([T0, s * (CV - 0.3), EAVE], [AP, s * (CV - 0.3), EAVE], [AP, 0, RIDGE], [T0 - 6.5, 0, RIDGE]);
    G.roof([T0 - 7.4, s * (CV - 0.3), EAVE], [T0, s * (CV - 0.3), EAVE], [T0, 0, RIDGE], [T0 - 7.4, 0, RIDGE]);

    // transept arm
    const V = TXV,
      mid = (TX0 + TX1) / 2;
    run(CV, V, 2, (a, b, i) => {
      const w = s > 0 ? frame([TX0, b], [TX0, a]) : frame([TX0, -a], [TX0, -b]),
        e = s > 0 ? frame([TX1, a], [TX1, b]) : frame([TX1, -b], [TX1, -a]);
      clerestory(L, G, w, 3.7, 4, i ? [] : [s > 0 ? 0 : 1]);
      clerestory(L, G, e, 3.7, 4, i ? [] : [s > 0 ? 1 : 0]);
    });
    for (const q of [-1, 1])
      G.roof([mid + q * (CV - 0.3), 0, EAVE], [mid + q * (CV - 0.3), s * V, EAVE], [mid, s * V, RIDGE], [mid, 0, RIDGE]);
    G.cresting([mid, s * 0.5], [mid, s * (V - 0.6)], RIDGE);
    // low part on the nave side
    aisle(L, G, flank(s, 42.8, TX0 - 1, TXV - 0.4), 1.5, []);
    G.zone(0.07).mid();
    G.quad([42.8, s * AV, F0], [42.8, s * 22.2, F0], [42.8, s * 22.2, AISLE + 1], [42.8, s * AV, AISLE + 1], [-1, 0, 0]);
    G.roof([42.8, s * 22.1, AISLE], [42.8, s * CV, AISLE], [TX0, s * CV, LEAN], [TX0, s * 22.1, LEAN]);

    transept(L, G, s);
  }
  // apse
  const A = Array.from({ length: 6 }, (_, i) => {
    const t = -Math.PI / 2 + (i * Math.PI) / 5;
    return [AP + Math.cos(t) * CV, Math.sin(t) * CV];
  });
  G.zone(0.07);
  for (let i = 0; i < 5; i++) {
    clerestory(L, G, frame(A[i], A[i + 1]), 2.8, 3, i ? [0] : []);
    const q = (p, k) => [AP + (p[0] - AP) * k, p[1] * k];
    G.slate();
    G.tri([...q(A[i], 0.96), EAVE], [...q(A[i + 1], 0.96), EAVE], [AP, 0, RIDGE], [0, 0, 1]);
    G.roof([...q(A[i], 1.6), AISLE + 0.4], [...q(A[i + 1], 1.6), AISLE + 0.4], [...A[i + 1], LEAN], [...A[i], LEAN]);
  }
  G.cresting([9.8, 0], [AP, 0], RIDGE);
  G.hi();
  G.cross([AP, 0, RIDGE], 2.6, frame([0, 1], [0, -1]));

  // east end: ambulatory, the two side chapels, then the Lady Chapel
  G.mid();
  L.flat(
    [
      [86, -18],
      [94.7, -18],
      [94.7, -12],
      [101, -12],
      [101, 12],
      [94.7, 12],
      [94.7, 18],
      [86, 18],
    ],
    AISLE + 0.05,
    'same',
  );
  for (const s of [-1, 1]) {
    const pts = [
      [94.7, 18.1],
      [94.7, 12],
      [98.6, 12],
      [101.6, 9.4],
      [101.6, 4.9],
    ].map(([a, b]) => [a, b * s]);
    for (let i = 0; i < 4; i++) {
      const f = s > 0 ? frame(pts[i + 1], pts[i]) : frame(pts[i], pts[i + 1]);
      aisle(L, G, f, i ? 2.1 : 3.2, i === 2 ? [0, 1] : []);
    }
  }
  const lv = 4.9,
    lady = [
      [96, -lv],
      [101.6, -lv],
      [105.7, -lv],
      [109.8, -lv],
      [113.9, -lv],
      [116.9, -2.3],
      [116.9, 2.3],
      [113.9, lv],
      [109.8, lv],
      [105.7, lv],
      [101.6, lv],
      [96, lv],
    ],
    top = 17;
  G.zone(0.08);
  for (let i = 0; i + 1 < lady.length; i++) {
    const f = frame(lady[i], lady[i + 1]),
      end = i === 0 || i === lady.length - 2;
    G.wall(f, F0, top, end ? [] : [G.window(f, f.l / 2, 2.5, 4.2, 15.4, 3, 6)]);
    G.hi();
    G.band(f, F0 + 1.4, 0.25, 0.2, 0);
    G.band(f, top - 0.4, 0.4, 0.3, 0);
    G.parapet(f, top, 1, 0.2);
    if (i) {
      G.buttress(f, 0, 0.8, F0, [
        [8, 1.1],
        [16.6, 0.8],
      ]);
      const [a, b] = f.p(0, 0, 0.35);
      G.pinnacle(a, b, 0.8, 16.6, 19, 23, 3, Math.atan2(f.y, f.x));
    }
    G.slate();
    const q = ([a, b]) => [Math.max(a - 0.3 * (a > 114 ? 1 : 0), 94), b * 0.95, top + 0.1],
      rg = ([a]) => [Math.min(a, 112), 0, 24.6];
    G.quad(q(lady[i]), q(lady[i + 1]), rg(lady[i + 1]), rg(lady[i]), [0, 0, 1]);
  }
  G.cresting([95, 0], [112, 0], 24.6);

  // sacristy on the 51st Street side
  const sac = [
    [76.4, 18],
    [85.8, 18],
    [85.8, 29.4],
    [76.4, 29.4],
  ];
  for (const [i, n] of [
    [1, 3],
    [2, 3],
    [3, 3],
  ]) {
    const f = frame(sac[i], sac[(i + 1) % 4]),
      holes = [];
    for (let k = 0; k < n; k++) holes.push(G.window(f, ((k + 0.5) * f.l) / n, 1.3, 2.9, 5.7, 2, 2));
    G.wall(f, F0, 6.8, holes, 0.5);
    G.hi();
    G.parapet(f, 6.8, 0.8, 0.15);
  }
  G.mid();
  L.flat(sac, 6.85, 'same');
}

// the front of a transept, on 50th or 51st Street
function transept(L, G, s) {
  const f = flank(s, TX0, TX1, TXV),
    c = f.l / 2;
  G.zone(0.14);
  const spring = 22.4,
    w = 8.4,
    hole = G.arch(c, w, 15.4, spring, 12);
  G.wall(f, 0, 0, [hole], 0.8, [
    [0, F0],
    [f.l, F0],
    [f.l, 30],
    [c, 45.4],
    [0, 30],
  ]);
  G.panes(f, c, w, 15.4, spring + w * 0.87, 6, 8, -0.6);
  // great window: six lights in two groups under a wheel
  const m = 0.2,
    lw = (w - m * 7) / 6,
    holes = [];
  for (let i = 0; i < 6; i++) holes.push(L.opening(c - w / 2 + m + lw / 2 + i * (lw + m), lw, 15.6, spring - 0.6, 'pointed', 4));
  for (const q of [-1, 1]) {
    holes.push(G.foil(c + q * 2.1, spring + 0.75, 0.95, 12, 0.72));
    holes.push(G.foil(c + q * 2.42, spring + 2.6, 0.42, 6, 0.7));
  }
  holes.push(G.foil(c, spring + 3.5, 1.7, 16, 0.76));
  holes.push(G.foil(c, spring + 0.75, 0.5, 8, 0.7));
  G.hi();
  G.plate(f, -0.3, G.arch(c, w + 0.04, 15.4, spring, 12), holes, 0.14);
  G.hood(f, c, w, 15.4, spring, 0.45, 0.35, 0.35, 12);
  G.portal(f, c, 2.9, 5.2, 13.6, 2, { orders: 4, t: 0.36, side: 0.45 });
  G.hi();
  G.band(f, 14.4, 0.4, 0.35, 0);
  for (const q of [-6.3, -5.2, 5.2, 6.3]) G.blind(f, c + q, 0.72, 7.4, 13.6);
  for (const q of [-5.7, 5.7]) G.blind(f, c + q, 1.4, 16.4, 28);
  // gable
  for (const q of [-2.4, -1.2, 1.2, 2.4]) G.blind(f, c + q, 0.8, 32.6, 39.4 - Math.abs(q) * 1.35);
  G.blind(f, c, 1.1, 32.6, 38.8);
  G.hi();
  G.hood(f, c, 1.1, 32.6, 37.8, 0.14, 0.3, 0.3, 4);
  const [a, b] = f.p(c, 0, 0.25);
  G.saint(a, b, 32.8, 2.6);
  G.lo();
  G.plate(f, 0.05, G.foil(c, 41, 0.7));
  G.hi();
  G.coping(f, c, c, 30, 45.4, 0.25, 13, 0.28, 0.58);
  G.cross(f.p(c, 45.2, 0.15), 2.4, f);
  // corner turrets
  for (const q of [0.2, f.l - 0.2]) {
    G.buttress(f, q, 2.1, F0, [
      [13.2, 1.7],
      [27.4, 1.3],
      [31, 0.95],
    ]);
    const [x, y] = f.p(q, 0, -0.1);
    G.pinnacle(x, y, 1.9, 27, 34.4, 43.6, 6);
    const [x1, y1] = f.p(q, 0, 0.95);
    G.pinnacle(x1, y1, 0.8, 27.4, 32, 35.6, 3);
  }
  // steps to the side door
  L.mat('concrete', [170, 166, 158]);
  const p = f.p(c, 0, 5.6),
    h = f.p(c, 0, 3.4);
  L.stairs([p[0], p[1]], [h[0], h[1]], 8, 0, F0);
  const t = f.p(c, 0, 1.7);
  L.box(t[0], t[1], 8, 3.4, 0, F0);
}

// terrace, front steps and railings
function site(L, G) {
  const T = [
    [-3.6, -20.4],
    [96, -20.4],
    [103, -14],
    [118.6, -7],
    [118.6, 7],
    [103, 14],
    [96, 20.4],
    [-3.6, 20.4],
  ];
  L.mat('concrete', [172, 168, 160]);
  L.prism(T, -1.2, F0, { roof: 'same' });
  for (const s of [-1, 1]) L.box(58.4, s * 21.8, 31.4, 3.6, -1.2, F0);
  L.foot(T, -1);
  L.stairs([-6.4, 0], [-3.6, 0], 34, 0, F0, 7);
  L.mat('concrete', [158, 154, 146]);
  for (const s of [-1, 1]) L.box(-5, s * 18.4, 3.4, 1.9, -0.6, F0 + 0.15);
  // clipped hedges along the side terraces
  L.mat('trim', [58, 74, 44], { flood: 0.06 });
  for (const s of [-1, 1])
    for (const [a, b, v] of [
      [-1.5, 41.6, 19.9],
      [75.4, 94.8, 19.9],
    ]) {
      if (s > 0 && a > 0) continue; // the sacristy stands here
      L.box((a + b) / 2, s * v, b - a, 0.7, F0, F0 + 0.85);
    }
  // lanterns at the head of the steps
  for (const s of [-1, 1]) {
    const v = s * 18.4;
    L.mat('metal', [40, 38, 36]);
    L.rod([-5, v, F0 + 0.1], [-5, v, 4.2], 0.09, 6);
    L.box(-5, v, 0.5, 0.5, 4.2, 4.28).box(-5, v, 0.56, 0.56, 4.9, 4.98);
    L.mat('glow', [255, 196, 120]);
    L.box(-5, v, 0.34, 0.34, 4.28, 4.9);
    L.light(-5, v, 9, [0.9, 0.62, 0.34]);
    L.bead(-5, v, 4.6);
  }
  L.light(-4, 0, 15, [0.75, 0.55, 0.34]);
  L.light(-2, 13, 10, [0.5, 0.37, 0.23]);
  L.light(-2, -13, 10, [0.5, 0.37, 0.23]);
  for (const s of [-1, 1]) L.light(54.4, s * 27, 11, [0.5, 0.36, 0.22]);
}

landmark({
  name: "St. Patrick's Cathedral",
  at: [1964.5, 5413.6],
  yaw: -0.4985,
  clear: [
    [
      [1953.9, 5396],
      [2041.8, 5348],
      [2058.7, 5342.5],
      [2079, 5359],
      [2060, 5388],
      [2056, 5402],
      [2016, 5416],
      [1973, 5432],
    ],
  ],
  top: 100.6,
  look: 46,
  range: 1400,
  build(L) {
    const G = gothic(L);
    site(L, G);
    centre(L, G);
    tower(L, G, 1);
    tower(L, G, -1);
    body(L, G);
  },
  far(L) {
    const st = (f, k = 1) => L.mat('stone', [212 * k, 207 * k, 196 * k], { flood: f }),
      slate = () => L.mat('slate', [92, 96, 100], { seed: 52 }),
      glass = () => L.mat('glow', [34, 28, 54]);
    st(0.07);
    L.prism(
      [
        [9, -AV],
        [42.8, -AV],
        [42.8, -22.2],
        [73.9, -22.2],
        [73.9, -18.1],
        [94.7, -18.1],
        [101.6, -9],
        [101.6, 9],
        [94.7, 18.1],
        [73.9, 18.1],
        [73.9, 22.2],
        [42.8, 22.2],
        [42.8, AV],
        [9, AV],
      ],
      0,
      AISLE + 1,
      { roof: false },
    );
    L.prism(L.rect((9 + AP) / 2, 0, AP - 9, CV * 2), AISLE, EAVE + 1, { roof: false });
    L.prism(L.ring(AP, 0, CV, 10), AISLE, EAVE + 1, { roof: false });
    L.prism(L.rect(54.4, 0, CV * 2, TXV * 2), AISLE, EAVE + 1, { roof: false });
    L.prism(L.rect(106, 0, 21, 9.8), 0, 18, { roof: false });
    slate();
    for (const s of [-1, 1]) {
      for (const [a, b, v] of [
        [9, 95, AV],
        [42.8, 73.9, 22],
      ]) {
        const f = flank(s, a, b, v),
          g = flank(s, a, b, CV);
        L.quad(f.p(0, AISLE), f.p(f.l, AISLE), g.p(g.l, LEAN), g.p(0, LEAN));
      }
    }
    L.gable(47.5, 0, 77, 15.8, EAVE, RIDGE);
    L.gable(54.4, 0, TXV * 2 - 0.6, 15.8, EAVE, RIDGE, Math.PI / 2);
    L.lathe(
      AP,
      0,
      [
        [EAVE, 7.9],
        [RIDGE, 0],
      ],
      10,
    );
    L.gable(105, 0, 22, 9.4, 17, 24.6, 0, 0.3);
    // gabled fronts
    const front = (f, y, top, z) => {
      st(z);
      L.slab(
        f.a,
        f.b,
        0.8,
        [
          [0, 0],
          [f.l, 0],
          [f.l, y],
          [f.l / 2, top],
          [0, y],
        ],
        [],
        { back: false },
      );
    };
    const mid = frame([1.7, 8], [1.7, -8]);
    front(mid, 33.6, 48, 0.21);
    glass();
    L.slab(...mid.off(0.1), 0, Array.from({ length: 16 }, (_, i) => [8 + Math.cos(i * 0.3927) * 3.9, 27 + Math.sin(i * 0.3927) * 3.9]), [], { back: false });
    for (const s of [-1, 1]) {
      const f = flank(s, TX0, TX1, TXV);
      front(f, 30, 46, 0.14);
      glass();
      L.slab(...f.off(0.1), 0, L.opening(8.2, 7.6, 15.4, 29.6, 'pointed', 6), [], { back: false });
      st(0.14);
      for (const u of [TX0, TX1]) L.lathe(u, s * TXV, [[0, 1.6], [34, 1.5], [44, 0]], 4, { smooth: false, arc: [0.785, 7.068] });
      // clerestory and aisle windows
      glass();
      for (let i = 0; i < 5; i++) {
        const a = 12.5 + i * 6.3,
          e = flank(s, a, a + 3.6, CV + 0.1),
          g = flank(s, a + 1, a + 4.2, AV + 0.1);
        L.quad(e.p(0, 19.6), e.p(e.l, 19.6), e.p(e.l, 27), e.p(0, 27));
        L.quad(g.p(0, 4.4), g.p(g.l, 4.4), g.p(g.l, 11), g.p(0, 11));
        if (i < 4) {
          const q = flank(s, 64 + i * 6, 67.4 + i * 6, CV + 0.1);
          L.quad(q.p(0, 19.6), q.p(q.l, 19.6), q.p(q.l, 27), q.p(0, 27));
        }
      }
      st(0.07);
      for (let i = 0; i < 5; i++) L.lathe(15.8 + i * 6.05, s * (CV + 0.4), [[EAVE, 0.55], [36.4, 0]], 4, { smooth: false });
      // tower
      const u = TU,
        v = s * TV;
      st(0.2);
      L.prism(L.rect(u, v, 10.6, 10.6), 0, 27.6, { roof: 'same' });
      L.prism(L.rect(u, v, 9.6, 9.6), 27.6, TTOP + 1, { roof: 'same' });
      st(0.26);
      L.prism(L.ring(u, v, 4.1, 8, Math.PI / 8), TTOP, OTOP, { roof: 'same' });
      L.lathe(u, v, [[OTOP, 3.8], [97.8, 0.3], [100.4, 0.05]], 8, { smooth: false, arc: [0.3927, 6.6759] });
      for (const a of [-1, 1])
        for (const b of [-1, 1]) L.lathe(u + a * 4, v + b * 4, [[TTOP, 1.05], [47.5, 1], [54.6, 0]], 4, { smooth: false, arc: [0.785, 7.068] });
      for (let k = 0; k < 8; k++) {
        const t = (k * Math.PI) / 4 + Math.PI / 8;
        L.lathe(u + Math.cos(t) * 4.2, v + Math.sin(t) * 4.2, [[53, 0.5], [61, 0]], 4, { smooth: false });
      }
      st(0.04, 0.4);
      for (const [r, y0, y1, w] of [
        [5.35, 16.4, 26.4, 3.4],
        [4.85, 30.6, 39, 3.2],
      ])
        for (const f of faces(u, v, r)) L.slab(f.a, f.b, 0, L.opening(f.l / 2, w, y0, y1, 'pointed', 4), [], { back: false });
      const O = L.ring(u, v, 4.18, 8, Math.PI / 8);
      for (let k = 0; k < 8; k++) {
        const f = frame(O[k], O[(k + 1) % 8]);
        L.quad(f.p(0.75, 43.8), f.p(f.l - 0.75, 43.8), f.p(f.l - 0.75, 52.4), f.p(0.75, 52.4));
      }
    }
  },
});
