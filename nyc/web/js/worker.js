// Decodes streamed map packs and builds tile geometry off the main thread.
importScripts('../lib/earcut.min.js', 'terrain.js', 'geom.js', 'kit.js');
const cut = earcut.default || earcut,
  TS = 500,
  PT = 6,
  NT = 102,
  X0 = -22500,
  Y0 = -25500,
  Q = 0.2;
const packs = new Map();

class Reader {
  constructor(b) {
    this.b = b;
    this.i = 0;
  }
  u8() {
    return this.b[this.i++];
  }
  u16() {
    return this.b[this.i++] | (this.b[this.i++] << 8);
  }
  vi() {
    let r = 0,
      m = 1,
      c;
    do {
      c = this.b[this.i++];
      r += (c & 127) * m;
      m *= 128;
    } while (c > 127);
    return r;
  }
  zz() {
    const v = this.vi();
    return v % 2 ? -(v + 1) / 2 : v / 2;
  }
  str(n) {
    const s = td.decode(this.b.subarray(this.i, this.i + n));
    this.i += n;
    return s;
  }
}
const td = new TextDecoder();
const rnd = (s) => {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const pick = (a, r) => a[Math.min(a.length - 1, (r * a.length) | 0)];

const PAL = {
  0: [
    [96, 112, 124],
    [80, 100, 112],
    [112, 120, 126],
    [70, 84, 98],
    [118, 124, 118],
  ],
  1: [
    [196, 184, 160],
    [184, 172, 150],
    [172, 164, 150],
    [204, 194, 176],
    [160, 146, 126],
    [186, 160, 130],
  ],
  2: [
    [142, 78, 58],
    [156, 92, 68],
    [120, 66, 52],
    [172, 130, 98],
    [184, 156, 122],
    [134, 98, 78],
    [160, 148, 134],
  ],
  3: [
    [112, 66, 50],
    [132, 76, 58],
    [150, 84, 62],
    [98, 62, 50],
    [168, 138, 108],
    [186, 176, 160],
    [126, 52, 44],
    [90, 80, 76],
  ],
  4: [
    [214, 208, 196],
    [190, 196, 200],
    [206, 192, 162],
    [168, 178, 170],
    [196, 170, 140],
    [150, 160, 172],
    [222, 218, 212],
    [150, 88, 68],
  ],
  5: [
    [150, 92, 70],
    [158, 150, 140],
    [134, 126, 118],
    [168, 156, 130],
  ],
  6: [
    [172, 170, 164],
    [150, 150, 148],
    [186, 180, 170],
    [128, 130, 132],
  ],
  7: [
    [150, 142, 132],
    [128, 122, 116],
    [168, 160, 150],
  ],
  8: [[186, 192, 198]],
  9: [
    [190, 180, 160],
    [176, 168, 154],
    [150, 98, 76],
    [164, 152, 134],
  ],
};
const TSQ = [1212, 5338]; // Times Square, metres from the map origin

// ---------- buildings ----------
function buildings(R, cb) {
  const n = R.vi();
  for (let i = 0; i < n; i++) {
    const f = R.u8(),
      s = R.u8(),
      h = R.vi() / 2;
    const b = { f, st: s & 15, sd: s >> 4, h, mh: 0, sh: 0, rh: 0, rd: 0, col: null, rings: [] };
    if (f & 1) b.mh = R.vi() / 2;
    if (f & 2) {
      b.sh = R.u8();
      b.rh = R.vi() / 2;
      b.rd = (R.u8() / 256) * 6.28318;
    }
    if (f & 4) {
      const c = R.u16();
      b.col = [(c >> 11) * 8, ((c >> 5) & 63) * 4, (c & 31) * 8];
    }
    if (f & 64) b.pg = R.u16() / 16; // floor level shared by every part of one building
    const nr = f & 8 ? R.vi() : 1;
    let x = 0,
      y = 0;
    for (let r = 0; r < nr; r++) {
      const m = R.vi(),
        a = new Array(m);
      for (let j = 0; j < m; j++) {
        x += R.zz();
        y += R.zz();
        a[j] = [x * Q, y * Q];
      }
      b.rings.push(a);
    }
    cb(b);
  }
}
const area2 = (p) => {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return a / 2;
};

// map data also draws the big bridge towers as buildings; the modelled crossings replace those
const TOWERS = [
  140, -303, 477, -654, 719, -131, 892, -542, 2127, 488, 2580, 306, 6293, 7557, 6082, 7921, 14521, 9921, 14212, 10550, 17413,
  10320, 17418, 9771, -3247, -11257, -4443, -11763, 3476, 15866, 4508, 15600, 3451, 5428, 3764, 5249, 3930, 5154, 4190, 5005,
];
const mean = (r, k) => r.reduce((s, p) => s + p[k], 0) / r.length;
const isTower = (x, y) => {
  for (let i = 0; i < TOWERS.length; i += 2) if (Math.abs(TOWERS[i] - x) < 26 && Math.abs(TOWERS[i + 1] - y) < 26) return true;
  return false;
};
const AIRPORTS = [
  [16500, -9500, 20500, -5500],
  [9600, 6500, 12100, 8200],
  [-15900, -4800, -13300, 200],
]; // JFK, LaGuardia, Newark: big halls get glass fronts
// b.ox, b.oy: where the tile corner sits on the map; ox, oy: extra offset inside a merged mesh
function solid(B, b, lite, ox = 0, oy = 0) {
  const e = b.rings[0],
    n = e.length;
  if (n < 3) return;
  if (b.st === 4 && b.f & 32) b.st = 3;
  const sd = (Math.abs(Math.round(e[0][0] * 7.3 + e[0][1] * 13.7 + b.h * 3)) * 2654435761) >>> 0,
    rr = rnd(sd);
  b.rr = rr;
  let c = b.col || pick(PAL[b.st], rr());
  const j = 0.88 + rr() * 0.2;
  c = c.map((v) => Math.min(255, v * j));
  b.rgb = c;
  B.seed = sd & 255;
  B.base = b.mh;
  B.top = b.h;
  B.mat(b.kd || KIND.WALL, c, b.st, ((b.f >> 5) & 1) | (b.f & 16 ? 2 : 0));
  const sh = b.sh,
    flatTop = sh === 0,
    y0 = b.mh,
    eave = sh === 0 || sh === 3 ? b.h : b.h - b.rh;
  let hv = null,
    cx = 0,
    cy = 0;
  for (const p of e) {
    cx += p[0];
    cy += p[1];
  }
  cx /= n;
  cy /= n;
  b.c = [cx, cy];
  // stand on the ground: floors are level, set by the higher part of the plot, and walls run down to the lowest
  let lo = 1e9,
    hi = -1e9;
  for (const p of e) {
    const g = Terrain.at(p[0] + b.ox, p[1] + b.oy);
    lo = Math.min(lo, g);
    hi = Math.max(hi, g);
  }
  b.gy = B.gy = b.pg ?? lo + (hi - lo) * 0.6;
  b.lo = lo - B.gy - 0.25;
  if (sh === 3) {
    const dx = Math.sin(b.rd),
      dy = Math.cos(b.rd);
    let a = 1e9,
      z = -1e9;
    for (const p of e) {
      const t = p[0] * dx + p[1] * dy;
      a = Math.min(a, t);
      z = Math.max(z, t);
    }
    hv = (p) => b.h - b.rh * ((p[0] * dx + p[1] * dy - a) / Math.max(0.01, z - a));
  }
  const par = flatTop && !lite && b.h < 160 && b.st !== 4 && b.st !== 7 && b.h > 5 && !(b.f & 16) ? 0.9 : 0;
  for (const r of b.rings)
    for (let i = 0; i < r.length; i++) {
      const p = r[i],
        q = r[(i + 1) % r.length],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.1) continue;
      B.len = l;
      const yp = hv ? hv(p) : eave,
        yq = hv ? hv(q) : eave;
      if (b.mh < 0.5 && b.lo < -0.3) {
        // foundation wall on the downhill side
        B.kind = KIND.CONCRETE;
        B.rgb = [128, 122, 114];
        const f = (v) => Math.min(0, Math.max(b.lo, Terrain.at(v[0] + b.ox, v[1] + b.oy) - B.gy - 0.3));
        B.quad(
          [p[0] + ox, f(p), -p[1] - oy],
          [q[0] + ox, f(q), -q[1] - oy],
          [q[0] + ox, 0, -q[1] - oy],
          [p[0] + ox, 0, -p[1] - oy],
          0,
          l,
        );
        B.kind = b.kd || KIND.WALL;
        B.rgb = c;
      }
      if (yp > y0 + 0.05 || yq > y0 + 0.05)
        B.quad(
          [p[0] + ox, y0, -p[1] - oy],
          [q[0] + ox, y0, -q[1] - oy],
          [q[0] + ox, Math.max(yq, y0), -q[1] - oy],
          [p[0] + ox, Math.max(yp, y0), -p[1] - oy],
          0,
          l,
        );
      if (par) {
        B.kind = KIND.TRIM;
        B.quad(
          [q[0] + ox, eave - par, -q[1] - oy],
          [p[0] + ox, eave - par, -p[1] - oy],
          [p[0] + ox, eave, -p[1] - oy],
          [q[0] + ox, eave, -q[1] - oy],
          0,
          l,
        );
        B.kind = KIND.WALL;
      }
    }
  // roofs
  if (sh === 0 || sh === 3) {
    const v = [],
      hl = [];
    let k = 0;
    for (const r of b.rings) {
      if (k) hl.push(k);
      for (const p of r) {
        v.push(p[0], p[1]);
        k++;
      }
    }
    const t = cut(v, hl.length ? hl : undefined);
    B.kind = KIND.ROOF;
    B.grow(k, t.length);
    const s = B.nv;
    let ny = 1,
      nx = 0,
      nz = 0;
    if (sh === 3) {
      const g = b.rh / Math.max(1, ...e.map((p) => Math.abs((p[0] - cx) * Math.sin(b.rd) + (p[1] - cy) * Math.cos(b.rd)) * 2));
      nx = Math.sin(b.rd) * g;
      nz = -Math.cos(b.rd) * g;
      const l = Math.hypot(nx, 1, nz);
      nx /= l;
      nz /= l;
      ny = 1 / l;
      if (g > 0.8) B.kind = KIND.WALL;
    }
    for (let i = 0; i < k; i++) {
      const p = [v[i * 2], v[i * 2 + 1]];
      B.v(p[0] + ox, hv ? hv(p) : eave - par, -p[1] - oy, Math.abs(p[0] + p[1]) % 900, nx, ny, nz);
    }
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i],
        q = t[i + 1],
        w = t[i + 2];
      const cr = (v[q * 2] - v[a * 2]) * (v[w * 2 + 1] - v[a * 2 + 1]) - (v[w * 2] - v[a * 2]) * (v[q * 2 + 1] - v[a * 2 + 1]);
      cr > 0 ? B.tri(s + a, s + q, s + w) : B.tri(s + a, s + w, s + q);
    }
  } else if ((sh === 4 || sh === 5) && n === 4) {
    let i0 = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]) >= Math.hypot(e[2][0] - e[1][0], e[2][1] - e[1][1]) ? 0 : 1;
    const g = (i) => {
        const p = e[(i0 + i) % 4];
        return [p[0] + ox, p[1] + oy];
      },
      A = g(0),
      C = g(1),
      D = g(2),
      E = g(3),
      mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
      v3 = (p, y) => [p[0], y, -p[1]];
    const hip = sh === 4 && b.st === 4 && rr() < 0.45 ? 0.28 : 0,
      prof =
        sh === 5
          ? [0, 0.15, 0.35, 0.5, 0.65, 0.85, 1].map((t) => [t, Math.sin(t * Math.PI) ** 0.7])
          : [
              [0, 0],
              [0.5, 1],
              [1, 0],
            ];
    B.kind = b.st === 8 ? KIND.METAL : KIND.PITCH;
    B.len = 8;
    for (let k = 0; k + 1 < prof.length; k++) {
      const [t0, h0] = prof[k],
        [t1, h1] = prof[k + 1],
        pt = (s, t, h) => {
          const q = mix(mix(A, C, s), mix(E, D, s), t);
          return v3(q, eave + h * b.rh);
        };
      const s0 = hip * h0,
        s1 = hip * h1;
      B.quad(pt(s0, t0, h0), pt(1 - s0, t0, h0), pt(1 - s1, t1, h1), pt(s1, t1, h1), 0, 8);
    }
    if (hip) {
      const m = mix(A, E, 0.5),
        w = mix(C, D, 0.5);
      B.face(v3(E, eave), v3(A, eave), v3(mix(m, w, hip), b.h));
      B.face(v3(C, eave), v3(D, eave), v3(mix(w, m, hip), b.h));
    } else
      for (const [P1, P2] of [
        [E, A],
        [C, D],
      ]) {
        B.kind = b.st === 8 ? KIND.GLOW : KIND.TRIM;
        for (let k = 0; k + 1 < prof.length; k++) {
          const a = mix(P2, P1, prof[k][0]),
            q = mix(P2, P1, prof[k + 1][0]),
            fl = P1 === C;
          const y1 = eave + prof[k][1] * b.rh,
            y2 = eave + prof[k + 1][1] * b.rh;
          const s = [v3(a, eave), v3(a, y1), v3(q, y2), v3(q, eave)];
          B.quad(...s);
        }
      }
  } else {
    const dome = sh === 2,
      st = dome ? [0, 0.35, 0.65, 0.87, 1] : [0, 1];
    B.kind = b.st === 8 ? KIND.METAL : b.h > 60 ? KIND.WALL : KIND.PITCH;
    if (b.h > 60) B.style = 7;
    for (let k = 0; k + 1 < st.length; k++)
      for (let i = 0; i < n; i++) {
        const p = e[i],
          q = e[(i + 1) % n],
          f = (t) => (dome ? Math.sqrt(1 - t * t) : 1 - t),
          s0 = f(st[k]),
          s1 = f(st[k + 1]),
          ya = eave + b.rh * st[k],
          yb = eave + b.rh * st[k + 1];
        const w = (p, s, y) => [cx + (p[0] - cx) * s + ox, y, -(cy + (p[1] - cy) * s) - oy];
        if (s1 < 0.01) B.face(w(p, s0, ya), w(q, s0, ya), w(p, 0, yb));
        else B.quad(w(p, s0, ya), w(q, s0, ya), w(q, s1, yb), w(p, s1, yb), 0, 1);
      }
  }
}

// Cornices, fire escapes, stoops, awnings, water towers, rooftop plant: only drawn close up.
function detail(D, b, man, faces, lights) {
  const e = b.rings[0],
    n = e.length,
    rr = b.rr,
    ar = Math.abs(area2(e)),
    st = b.st,
    part = b.f & 16;
  D.seed = (rr() * 255) | 0;
  D.gy = b.gy;
  D.base = 0;
  D.top = b.h;
  const dark = b.rgb.map((v) => v * 0.72),
    light = b.rgb.map((v) => Math.min(255, v * 1.12));
  let esc = false;
  const corn = (st === 1 || st === 2 || st === 3 || st === 9) && !b.sh && b.h < 150;
  for (let i = 0; i < n; i++) {
    const p = e[i],
      q = e[(i + 1) % n],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 2) continue;
    const dx = (q[0] - p[0]) / l,
      dy = (q[1] - p[1]) / l,
      nx = dy,
      ny = -dx,
      at = (u, o, y) => [p[0] + dx * u + nx * o, y, -(p[1] + dy * u + ny * o)];
    if (corn)
      for (const [y0, y1, o] of b.h > 22
        ? [
            [b.h - 1.1, b.h - 0.1, 0.55],
            [Math.min(9, b.h * 0.3), Math.min(9, b.h * 0.3) + 0.45, 0.22],
          ]
        : [[b.h - 0.9, b.h - 0.1, 0.45]]) {
        D.mat(KIND.TRIM, st === 3 ? dark : light);
        D.len = l;
        D.quad(at(-o, o, y0), at(l + o, o, y0), at(l + o, o, y1), at(-o, o, y1), 0, l);
        D.quad(at(-o, o, y1), at(l + o, o, y1), at(l, 0, y1), at(0, 0, y1), 0, l);
        D.quad(at(0, 0, y0 - 0.3), at(l, 0, y0 - 0.3), at(l + o, o, y0), at(-o, o, y0), 0, l);
      }
    if (b.mh > 1 || !faces(p[0] + (dx * l) / 2, p[1] + (dy * l) / 2, nx, ny)) continue;
    // fire escapes on walk-ups
    if (!esc && (st === 2 || st === 3) && b.h > 11 && b.h < 27 && l > 5.5 && rr() < 0.62) {
      esc = true;
      const w = 3.1,
        u0 = l * (0.25 + rr() * 0.5) - w / 2,
        fl = Math.floor((b.h - 4) / 3.2);
      const c = [38, 36, 36];
      for (let k = 0; k < fl; k++) {
        const y = 4.3 + k * 3.2;
        D.mat(KIND.STEEL, c);
        D.quad(at(u0, 1, y), at(u0 + w, 1, y), at(u0 + w, 0, y), at(u0, 0, y));
        D.quad(at(u0, 0, y - 0.08), at(u0 + w, 0, y - 0.08), at(u0 + w, 1, y - 0.08), at(u0, 1, y - 0.08));
        D.mat(KIND.BARS, c);
        D.len = w;
        D.base = y;
        D.quad(at(u0, 1, y), at(u0 + w, 1, y), at(u0 + w, 1, y + 1), at(u0, 1, y + 1), 0, w);
        D.quad(at(u0, 0, y), at(u0, 1, y), at(u0, 1, y + 1), at(u0, 0, y + 1), 0, 1);
        D.quad(at(u0 + w, 1, y), at(u0 + w, 0, y), at(u0 + w, 0, y + 1), at(u0 + w, 1, y + 1), 0, 1);
        if (k + 1 < fl) {
          D.mat(KIND.STEEL, c);
          const a = k % 2 ? u0 + 0.4 : u0 + w - 0.4,
            z = k % 2 ? u0 + w - 0.6 : u0 + 0.6;
          D.quad(at(a, 0.75, y), at(z, 0.75, y + 3.2), at(z, 0.3, y + 3.2), at(a, 0.3, y));
          D.quad(at(a, 0.3, y), at(z, 0.3, y + 3.2), at(z, 0.75, y + 3.2), at(a, 0.75, y));
        }
      }
      D.base = 0;
    }
    if (b.f & 32) {
      // shop: awnings and spill light
      const m = Math.max(1, Math.round(l / 5.5)),
        w = l / m;
      for (let k = 0; k < m; k++) {
        const u = (k + 0.5) * w,
          a = at(u, 1.6, 2.4);
        lights.push(
          a[0],
          a[2],
          5.5,
          ...pick(
            [
              [1, 0.74, 0.42],
              [1, 0.86, 0.66],
              [0.7, 0.86, 1],
              [1, 0.45, 0.35],
              [0.5, 1, 0.75],
            ],
            rr(),
          ).map((v) => v * 0.5),
        );
        if (rr() < 0.5) {
          const c = pick(
              [
                [120, 24, 26],
                [22, 62, 44],
                [24, 34, 70],
                [150, 116, 40],
                [40, 40, 42],
              ],
              rr(),
            ),
            h = w * 0.44;
          D.mat(KIND.AWNING, c);
          D.len = w;
          D.quad(at(u - h, 1.3, 2.55), at(u + h, 1.3, 2.55), at(u + h, 0.02, 3.35), at(u - h, 0.02, 3.35), 0, h * 2);
          D.quad(at(u - h, 1.3, 2.3), at(u + h, 1.3, 2.3), at(u + h, 1.3, 2.55), at(u - h, 1.3, 2.55), 0, h * 2);
          D.quad(at(u - h, 0.02, 3.33), at(u + h, 0.02, 3.33), at(u + h, 1.3, 2.53), at(u - h, 1.3, 2.53), 0, h * 2);
        }
      }
    } else if (st === 3 && b.h > 7 && l > 4 && l < 16 && rr() < 0.7) {
      // brownstone stoop
      const u = l * 0.5 + (rr() - 0.5) * 1.5,
        c = at(u, 1.1, 0);
      D.mat(KIND.STONE, dark);
      for (let k = 0; k < 4; k++) {
        const z = at(u, 2.4 - k * 0.55, 0);
        D.box(z[0], z[2], dx, -dy, 0.85, 0.55, 0, 0.3 + k * 0.32);
      }
    }
  }
  // rooftop
  if (b.sh || ar < 70 || (part && ar < 200)) return;
  const c = b.c,
    ins = (x, y) => {
      let r = false;
      for (const e of b.rings)
        for (let i = 0, j = e.length - 1; i < e.length; j = i++)
          if (e[i][1] > y !== e[j][1] > y && x < ((e[j][0] - e[i][0]) * (y - e[i][1])) / (e[j][1] - e[i][1]) + e[i][0]) r = !r;
      return r;
    };
  const l0 = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]) || 1,
    dx = (e[1][0] - e[0][0]) / l0,
    dy = (e[1][1] - e[0][1]) / l0,
    y = b.h - (b.h < 160 && !part ? 0.9 : 0),
    R = Math.sqrt(ar) * 0.36;
  const spot = (m) => {
    for (let k = 0; k < 6; k++) {
      const a = rr() * 6.28,
        q = R * Math.sqrt(rr()),
        x = c[0] + Math.cos(a) * q,
        z = c[1] + Math.sin(a) * q;
      if (ins(x, z) && ins(x + m, z + m) && ins(x - m, z - m) && ins(x + m, z - m) && ins(x - m, z + m)) return [x, z];
    }
    return null;
  };
  if (st !== 4 && b.h > 8 && b.h < 170) {
    const s = spot(2.6);
    if (s) {
      D.mat(
        KIND.CONCRETE,
        dark.map((v) => v * 0.9 + 30),
      );
      D.box(s[0], -s[1], dx, -dy, 2.4, 1.7, y, y + 2.9);
    }
  }
  if (man && b.h > 18 && b.h < 120 && (st === 1 || st === 2 || st === 5 || st === 6) && rr() < 0.55) {
    // rooftop water tower
    const s = spot(2.4);
    if (s) {
      const x = s[0],
        z = -s[1],
        r = 1.9,
        y1 = y + 3.6;
      D.mat(KIND.STEEL, [60, 56, 52]);
      for (const [i, j] of [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ])
        D.beam([x + i * 1.4, y, z + j * 1.4], [x + i * 1.2, y1, z + j * 1.2], 0.09);
      D.beam([x - 1.3, y + 1.8, z - 1.3], [x + 1.3, y + 1.8, z + 1.3], 0.05);
      D.beam([x + 1.3, y + 1.8, z - 1.3], [x - 1.3, y + 1.8, z + 1.3], 0.05);
      D.mat(KIND.WOOD, [104, 78, 56]);
      D.lathe(
        x,
        z,
        [
          [y1, r],
          [y1 + 3.7, r * 0.96],
        ],
        12,
      );
      D.mat(KIND.WOOD, [62, 54, 48]);
      D.lathe(
        x,
        z,
        [
          [y1 + 3.65, r * 1.08],
          [y1 + 5, 0],
        ],
        12,
      );
    }
  }
  const k = Math.min(5, (ar / 260) | 0);
  D.mat(KIND.METAL, [150, 152, 150]);
  for (let i = 0; i < k; i++) {
    const s = spot(1.6);
    if (s) D.box(s[0], -s[1], dx, -dy, 1 + rr() * 1.2, 0.8 + rr() * 0.5, y + 0.25, y + 1.4 + rr() * 0.8);
  }
  if (b.h > 150 && !part && rr() < 0.5) {
    D.mat(KIND.STEEL, [120, 120, 124]);
    D.beam([c[0], y, -c[1]], [c[0], y + 16 + rr() * 20, -c[1]], 0.22);
  }
}

// ---------- roads ----------
function readRoads(R) {
  const names = [];
  let n = R.vi();
  for (let i = 0; i < n; i++) names.push(R.str(R.vi()));
  n = R.vi();
  const E = [];
  for (let i = 0; i < n; i++) {
    const a = R.u8(),
      f = R.u8(),
      hw = R.u8() / 10,
      sw = R.u8() / 10,
      ta = R.u8() / 4,
      tb = R.u8() / 4,
      k = a & 15,
      nm = a & 32 ? names[R.vi()] : '',
      m = R.vi(),
      p = new Array(m);
    let x = 0,
      y = 0;
    for (let j = 0; j < m; j++) {
      x += R.zz();
      y += R.zz();
      p[j] = [x * Q, y * Q, 0];
    }
    let up = false;
    if (a & 16)
      for (let j = 0; j < m; j++) {
        p[j][2] = R.u8() / 3;
        if (p[j][2] > 0.3) up = true;
      }
    E.push({ k, f, hw, sw, ta, tb, nm, p, up });
  }
  return E;
}
const lanesOf = (e) => Math.max(1, Math.floor((e.f & 3 ? e.hw * 2 : e.hw) / 3.25));

function deck(B, e, ox, oy) {
  // elevated roadway or railway. e.p[i][2] is the height above the ground there; q[3] is the ground itself
  const p = e.p.map((q) => {
      const g = Terrain.at(q[0] + ox, q[1] + oy);
      return [q[0], q[1], q[2] + g, g];
    }),
    n = p.length,
    rail = e.k === 12,
    hw = rail ? 2.3 : e.hw + (e.k <= 7 ? 0.5 : 0.2),
    foot = e.k >= 8 && !rail;
  let s = 0;
  const N = [];
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)],
      c = p[Math.min(n - 1, i + 1)],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    N.push([-(c[1] - a[1]) / l, (c[0] - a[0]) / l]);
  }
  const conc = [150, 146, 138],
    steel = [74, 92, 84];
  let acc = 12;
  B.gy = 0;
  for (let i = 0; i + 1 < n; i++) {
    const a = p[i],
      b = p[i + 1],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) continue;
    const ra = a[2] - a[3],
      rb = b[2] - b[3];
    if (ra < 0.3 && rb < 0.3) {
      s += l;
      continue;
    }
    const pt = (q, m, o, y) => [q[0] + m[0] * o, y, -(q[1] + m[1] * o)],
      na = N[i],
      nb = N[i + 1];
    B.mat(rail ? KIND.TRACK : KIND.ROAD, [120, 120, 120], lanesOf(e), (e.f & 3 ? 1 : 0) | (foot ? 2 : 0));
    B.base = hw;
    B.top = 0;
    const s0 = s % 1200;
    B.grow(4, 6);
    const v = B.nv;
    B.len = 0;
    B.v(...pt(a, na, -hw, a[2]), s0, 0, 1, 0);
    B.v(...pt(b, nb, -hw, b[2]), s0 + l, 0, 1, 0);
    B.len = hw * 2;
    B.v(...pt(b, nb, hw, b[2]), s0 + l, 0, 1, 0);
    B.v(...pt(a, na, hw, a[2]), s0, 0, 1, 0);
    B.tri(v, v + 1, v + 2);
    B.tri(v, v + 2, v + 3);
    const hi = Math.min(ra, rb) > 3.6,
      th = rail ? 1.5 : foot ? 0.5 : 1.3,
      pr = rail ? 0.25 : foot ? 1.1 : 0.85,
      k = rail ? KIND.STEEL : KIND.CONCRETE,
      col = rail ? steel : conc;
    B.base = 0;
    B.top = 5;
    B.len = l;
    for (const sg of [-1, 1]) {
      const o = hw * sg,
        ya = hi ? a[2] - th : a[3] - 0.6,
        yb = hi ? b[2] - th : b[3] - 0.6,
        q = [pt(a, na, o, ya), pt(b, nb, o, yb), pt(b, nb, o, b[2] + pr), pt(a, na, o, a[2] + pr)],
        oi = o - 0.25 * sg,
        w = [pt(a, na, oi, a[2]), pt(b, nb, oi, b[2]), pt(b, nb, oi, b[2] + pr), pt(a, na, oi, a[2] + pr)];
      B.mat(foot && hi ? KIND.STEEL : k, col);
      if (sg < 0) {
        B.quad(q[0], q[1], q[2], q[3], 0, l);
        B.quad(w[1], w[0], w[3], w[2], 0, l);
        B.quad(q[3], q[2], w[2], w[3], 0, l);
      } else {
        B.quad(q[1], q[0], q[3], q[2], 0, l);
        B.quad(w[0], w[1], w[2], w[3], 0, l);
        B.quad(q[2], q[3], w[3], w[2], 0, l);
      }
    }
    if (hi) {
      B.mat(
        k,
        col.map((v) => v * 0.7),
      );
      B.quad(pt(a, na, hw, a[2] - th), pt(b, nb, hw, b[2] - th), pt(b, nb, -hw, b[2] - th), pt(a, na, -hw, a[2] - th), 0, l);
    }
    // supports
    const step = rail ? 15 : 27,
      dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l;
    let t = step - acc;
    acc += l;
    while (t < l) {
      const u = t / l,
        x = a[0] + dx * t,
        y = a[1] + dy * t,
        z = a[2] + (b[2] - a[2]) * u - th,
        g = Terrain.at(x + ox, y + oy) - 0.5;
      if (z - g > 3 && z - g < 27 && !foot) {
        if (rail) {
          B.mat(KIND.STEEL, steel);
          const o = 4.6;
          for (const s of [-1, 1]) B.box(x - dy * o * s, -(y + dx * o * s), dx, -dy, 0.22, 0.22, g, z);
          B.box(x, -y, -dy, -dx, o + 0.3, 0.3, z - 0.9, z, true);
        } else {
          B.mat(KIND.CONCRETE, conc);
          if (hw > 6) {
            for (const s of [-1, 1]) B.box(x - dy * hw * 0.55 * s, -(y + dx * hw * 0.55 * s), dx, -dy, 0.7, 0.7, g, z - 1);
            B.box(x, -y, -dy, -dx, hw * 0.95, 0.75, z - 1.1, z, true);
          } else B.box(x, -y, dx, -dy, 0.7, 1.1, g, z);
        }
      }
      t += step;
    }
    acc = acc % step;
    s += l;
  }
}

function buildTile(t) {
  const tx = t % NT,
    ty = (t / NT) | 0,
    pk = packs.get(((ty / PT) | 0) * 17 + ((tx / PT) | 0)),
    k = (ty % PT) * PT + (tx % PT);
  if (!pk) return null;
  const sec = (i) => new Reader(pk.b.subarray(pk.o[k * 5 + i], pk.o[k * 5 + i + 1])),
    has = (i) => pk.o[k * 5 + i + 1] > pk.o[k * 5 + i];
  const B = new SolidBuilder(16384),
    D = new SolidBuilder(4096),
    G = new GroundBuilder(),
    rr = rnd(t * 7919 + 13),
    ox = X0 + tx * TS,
    oy = Y0 + ty * TS,
    lights = [],
    out = { t };
  const E = has(0) ? readRoads(sec(0)) : [];
  // spatial hash of street centrelines, used to find street-facing walls
  const H = new Map(),
    hk = (x, y) => (Math.floor(x / 16) + 50) * 1000 + Math.floor(y / 16) + 50;
  for (const e of E)
    if (e.k >= 1 && e.k <= 6 && !(e.f & 4))
      for (let i = 0; i + 1 < e.p.length; i++) {
        const a = e.p[i],
          b = e.p[i + 1],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let s = 0; s < l; s += 7) {
          const x = a[0] + ((b[0] - a[0]) * s) / l,
            y = a[1] + ((b[1] - a[1]) * s) / l,
            h = hk(x, y);
          let c = H.get(h);
          if (!c) H.set(h, (c = []));
          c.push([x, y, e.sw || e.hw, e.hw]);
        }
      }
  const near = (x, y, r) => {
    let m = 1e9,
      w = null;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) {
        const c = H.get(hk(x + i * 16, y + j * 16));
        if (c)
          for (const q of c) {
            const d = Math.hypot(q[0] - x, q[1] - y) - (r ? q[3] : 0);
            if (d < m) {
              m = d;
              w = q;
            }
          }
      }
    return m;
  };
  const faces = (x, y, nx, ny) => near(x + nx * 9, y + ny * 9) < 10.5;

  // ground polygons
  const veg = [];
  let lawn = 0,
    polys = [];
  if (has(1)) {
    const R = sec(1),
      n = R.vi();
    for (let i = 0; i < n; i++) {
      const kd = R.u8(),
        nr = R.vi(),
        rs = [];
      let x = 0,
        y = 0;
      for (let r = 0; r < nr; r++) {
        const m = R.vi(),
          a = [];
        for (let j = 0; j < m; j++) {
          x += R.zz();
          y += R.zz();
          a.push([x * Q, y * Q]);
        }
        rs.push(a);
      }
      polys.push({ kd, rs });
    }
  }
  const blds = [];
  if (has(2))
    buildings(sec(2), (b) => {
      const p = b.rings[0][0];
      const hit = LANDMARKS.size && cleared(mean(b.rings[0], 0) + ox, mean(b.rings[0], 1) + oy);
      if (hit) {
        b.gone = true;
        if (!hit.open) blds.push(b);
      } else if (!isTower(p[0] + ox, p[1] + oy)) {
        b.ox = ox;
        b.oy = oy;
        if (Math.hypot(p[0] + ox + 3761, p[1] + oy + 2303) < 75) ((b.st = 7), (b.col = [176, 164, 142]), (b.kd = KIND.STONE));
        if (
          b.st !== 0 &&
          b.h < 60 &&
          AIRPORTS.some((a) => p[0] + ox > a[0] && p[1] + oy > a[1] && p[0] + ox < a[2] && p[1] + oy < a[3]) &&
          Math.abs(area2(b.rings[0])) > 3500
        )
          b.st = 0;
        blds.push(b);
      }
    });
  let houses = 0;
  for (const b of blds) houses += b.st === 4 ? 1 : b.st === 3 ? 0.6 : 0;
  lawn = blds.length ? Math.min(255, (houses / blds.length) * 255) : 200;
  const q = [
    [0, 0],
    [TS, 0],
    [TS, TS],
    [0, TS],
  ].map((p) => G.v(p[0], p[1], 0, 0, 0, 0, 0, lawn, 0, 0));
  G.L[0].push(q[0], q[1], q[2], q[0], q[2], q[3]);
  polys.sort((a, b) => a.kd - b.kd);
  for (const { kd, rs } of polys) {
    const v = [],
      hl = [];
    let c = 0;
    const s = G.nv;
    for (const r of rs) {
      if (c) hl.push(c);
      for (const p of r) {
        v.push(p[0], p[1]);
        G.v(p[0], p[1], 0, 0, 0, 0, kd, 0, 0, 0);
        c++;
      }
    }
    for (const i of cut(v, hl.length ? hl : undefined)) G.L[0].push(s + i);
    if (kd === 1 || kd === 2) veg.push({ kd, rs });
  }
  // streets
  const order = [9, 10, 7, 8, 14, 13, 6, 5, 4, 3, 2, 1, 0],
    net = [],
    lamps = [],
    sig = [],
    trees = [],
    cars = [],
    misc = [],
    grid = new Uint8Array(250 * 250),
    deckH = new Uint8Array(250 * 250);
  let anyDeck = false;
  const fill = (rings, val) => {
    let y0 = 1e9,
      y1 = -1e9;
    for (const p of rings[0]) {
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    }
    for (let j = Math.max(0, (y0 / 2) | 0); j <= Math.min(249, (y1 / 2) | 0); j++) {
      const y = j * 2 + 1,
        xs = [];
      for (const r of rings)
        for (let i = 0, q = r.length - 1; i < r.length; q = i++)
          if (r[i][1] > y !== r[q][1] > y) xs.push(((r[q][0] - r[i][0]) * (y - r[i][1])) / (r[q][1] - r[i][1]) + r[i][0]);
      xs.sort((a, c) => a - c);
      for (let i = 0; i + 1 < xs.length; i += 2)
        for (let x = Math.max(0, Math.round(xs[i] / 2)); x < Math.min(250, Math.round(xs[i + 1] / 2)); x++)
          grid[j * 250 + x] = val;
    }
  };
  for (const p of polys)
    if (p.kd === 8) fill(p.rs, 2);
    else if (p.kd === 9) fill(p.rs, 0);
  const sigPts = [],
    real = {};
  if (has(3)) {
    const R = sec(3),
      n = R.u8();
    for (let i = 0; i < n; i++) {
      const kd = R.u8(),
        c = R.vi(),
        a = [];
      for (let j = 0; j < c; j++) {
        const x = R.u8(),
          y = R.u8(),
          z = R.u8();
        a.push([
          ((x | ((y & 15) << 8)) / 4095) * TS,
          (((y >> 4) | (z << 4)) / 4095) * TS,
          kd === 11 ? (R.u8() / 255) * Math.PI : 0,
        ]);
      }
      real[kd] = a;
    }
  }
  for (const s of real[2] || []) sigPts.push(s);
  E.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
  const manh = ox > -3500 && ox < 5500;
  for (const e of E) {
    const { k, p, f } = e,
      L = lanesOf(e);
    if (e.up || f & 4) {
      if (k !== 11) {
        deck(B, e, ox, oy);
        for (let i = 0; i + 1 < p.length; i++) {
          const a = p[i],
            b = p[i + 1],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            w = Math.max(2, e.hw);
          if (Math.max(a[2], b[2]) < 0.3 || k === 12) continue;
          anyDeck = true;
          const ga = a[2] + Terrain.at(a[0] + ox, a[1] + oy),
            gb = b[2] + Terrain.at(b[0] + ox, b[1] + oy);
          for (let s = 0; s <= l; s += 1.5)
            for (let o = -w; o <= w; o += 1.6) {
              const u = s / l,
                x = a[0] + (b[0] - a[0]) * u - ((b[1] - a[1]) / l) * o,
                y = a[1] + (b[1] - a[1]) * u + ((b[0] - a[0]) / l) * o,
                i2 = ((y / 2) | 0) * 250 + ((x / 2) | 0);
              if (x > 0 && y > 0 && x < TS && y < TS)
                deckH[i2] = Math.max(deckH[i2], Math.min(255, (ga + (gb - ga) * u - Terrain.at(x + ox, y + oy)) * 3));
            }
        }
      }
      const low = [];
      for (const q of p) {
        if (q[2] < 0.35) low.push(q);
        else break;
      }
      if (low.length > 1 && k <= 10) G.ribbon(2, low, e.hw, k, f & 3 ? 1 : 0, L, 0, 0, e.hw, false);
    } else if (k === 12) {
      G.ribbon(1, p, 2.2, 12, 0, 0, 0, 0, 0, false);
      continue;
    } else if (k === 11) continue;
    else {
      if (e.sw) G.ribbon(1, p, e.sw, 20, 0, 0, 0, 0, e.hw, true);
      G.ribbon(
        k >= 8 && k <= 10 ? 1 : 2,
        p,
        e.hw,
        k,
        (f & 3 ? 1 : 0) | (f & 16 ? 2 : 0) | (f & 32 ? 4 : 0) | (f & 8 ? 8 : 0),
        L,
        e.ta,
        e.tb,
        e.hw,
        k <= 10,
      );
    }
    if (k <= 7 && e.hw > 2.2) net.push(e);
    // lamps, street trees and kerbside parking along the road edge
    if (k <= 6) {
      let s = 0,
        tot = 0;
      for (let i = 1; i < p.length; i++) tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      const lampGap = k <= 1 ? 42 : k <= 3 ? 34 : 40;
      let nl = e.ta + 5,
        nt = e.ta + 8 + rr() * 6,
        nc = e.ta + 5,
        side = rr() < 0.5 ? 1 : -1;
      const tp = k === 5 || k === 6 ? 0.62 : k === 4 ? 0.45 : 0.28,
        park = k >= 3 && k <= 6 && !e.up && !(f & 8);
      for (let i = 0; i + 1 < p.length; i++) {
        const a = p[i],
          b = p[i + 1],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.01) continue;
        const dx = (b[0] - a[0]) / l,
          dy = (b[1] - a[1]) / l,
          at = (d, o) => [a[0] + dx * d - dy * o, a[1] + dy * d + dx * o, a[2] + ((b[2] - a[2]) * d) / l],
          yaw = Math.atan2(dy, dx);
        while (nl < s + l && nl < tot - e.tb) {
          const q = at(nl - s, side * (e.hw + 0.55));
          lamps.push(q[0], q[2], -q[1], yaw + (side > 0 ? -1.5708 : 1.5708), k <= 1 ? 1 : 0);
          side = -side;
          nl += lampGap * (k > 3 ? 1 : 0.85);
        }
        if (e.sw && !e.up)
          while (nt < s + l && nt < tot - e.tb - 4) {
            for (const g of [-1, 1])
              if (rr() < tp && e.sw - e.hw > 1.5) {
                const q = at(nt - s, g * (e.hw + 0.9));
                trees.push(q[0], -q[1], 0.55 + rr() * 0.5, rr());
              }
            nt += 11 + rr() * 5;
          }
        if (park)
          while (nc < s + l && nc < tot - e.tb - 5) {
            for (const g of [-1, 1])
              if (rr() < 0.74) {
                const q = at(nc - s, g * (e.hw - 1.15));
                cars.push(q[0], -q[1], (f & 3) === 2 ? yaw + Math.PI : f & 3 || g < 0 ? yaw : yaw + Math.PI, rr());
              }
            nc += 5.9 + rr() * 0.7;
          }
        s += l;
      }
      if (k <= 4 && !e.up)
        for (const [en, pr, tr, ok] of [
          [p[p.length - 1], p[p.length - 2], e.tb, (f & 3) !== 2 && f & 32],
          [p[0], p[1], e.ta, (f & 3) !== 1 && f & 16],
        ]) {
          if (!ok || !sigPts.some((s) => Math.hypot(s[0] - en[0], s[1] - en[1]) < 24)) continue;
          const l = Math.hypot(en[0] - pr[0], en[1] - pr[1]) || 1,
            dx = (en[0] - pr[0]) / l,
            dy = (en[1] - pr[1]) / l;
          sig.push(
            en[0] + dx * tr * 0.9 + dy * (e.hw + 0.5),
            -(en[1] + dy * tr * 0.9 - dx * (e.hw + 0.5)),
            Math.atan2(dy, dx),
            Math.min(e.hw + 0.5, 6.5),
          );
        }
    }
  }
  // lit park lamps, surveyed trees, hydrants, benches, bus stops
  for (const l of real[1] || []) if (near(l[0], l[1], true) > 4) lamps.push(l[0], 0, -l[1], rr() * 6.28, 2);
  for (const [kd, id] of [
    [3, 0],
    [4, 1],
    [7, 2],
    [9, 3],
    [5, 4],
    [6, 5],
  ])
    for (const m of real[kd] || []) misc.push(m[0], -m[1], id, rr() * 6.28);
  for (const c of real[11] || []) if (rr() < 0.6) cars.push(c[0], -c[1], c[2] + (rr() < 0.5 ? Math.PI : 0), rr());

  // buildings: geometry, collision mask, street walls for signs
  const walls = [],
    man = new Set();
  const tdx = ox - TSQ[0],
    tdy = oy - TSQ[1],
    times = Math.hypot(tdx + 250, tdy + 250) < 700;
  for (const b of blds) {
    if (b.gone) {
      // a hand-made landmark stands here: keep only the outline, for walking
      if (b.mh < 3) fill(b.rings, 1);
      continue;
    }
    solid(B, b, false);
    detail(D, b, manh || (ox > 0 && oy > -9000), faces, lights);
    const e = b.rings[0];
    if (b.mh < 3) fill(b.rings, 1);
    if (b.mh < 2)
      for (let i = 0; i < e.length; i++) {
        const p = e[i],
          q = e[(i + 1) % e.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l < 2.6) continue;
        const dx = (q[0] - p[0]) / l,
          dy = (q[1] - p[1]) / l;
        if (b.f & 32) walls.push([p[0], p[1], dx, dy, l, b.h]);
        if (times && l > 7 && b.h > 12) {
          // Times Square screens
          const mx = p[0] + (dx * l) / 2,
            my = p[1] + (dy * l) / 2,
            d = Math.hypot(ox + mx - TSQ[0], (oy + my - TSQ[1]) * 0.62);
          if (d < 190 && faces(mx, my, dy, -dx)) {
            const r2 = rnd((mx * 31 + my * 17) | 0);
            let y = 6;
            while (y < Math.min(b.h - 3, 46) && r2() < 0.86) {
              const h = Math.min(4 + r2() * 13, b.h - y - 1);
              if (h < 2.5) break;
              const w = l * (0.55 + r2() * 0.42),
                u0 = (l - w) * r2(),
                at = (u, y) => [p[0] + dx * u + dy * 0.5, y, -(p[1] + dy * u - dx * 0.5)];
              B.mat(
                KIND.LED,
                pick(
                  [
                    [255, 60, 70],
                    [60, 150, 255],
                    [255, 190, 60],
                    [180, 80, 255],
                    [60, 255, 190],
                    [255, 255, 255],
                  ],
                  r2(),
                ),
                0,
                0,
              );
              B.seed = r2() * 255;
              B.base = y;
              B.top = y + h;
              B.len = w;
              B.quad(at(u0, y), at(u0 + w, y), at(u0 + w, y + h), at(u0, y + h), 0, w);
              lights.push(mx + dy * 9, -(my - dx * 9), 20, ...B.rgb.map((v) => (v / 255) * 0.55));
              y += h + 0.6 + r2() * 2;
            }
          }
        }
      }
  }
  // trees scattered through parks and woods, clear of roads, water and buildings
  const inP = (rs, x, y) => {
    let r = false;
    for (const e of rs)
      for (let i = 0, j = e.length - 1; i < e.length; j = i++)
        if (e[i][1] > y !== e[j][1] > y && x < ((e[j][0] - e[i][0]) * (y - e[i][1])) / (e[j][1] - e[i][1]) + e[i][0]) r = !r;
    return r;
  };
  const bad = polys.filter((p) => p.kd >= 3),
    paths = new Set();
  for (const e of E)
    for (let i = 0; i + 1 < e.p.length; i++) {
      const a = e.p[i],
        b = e.p[i + 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        w = Math.ceil((e.hw + 1.5) / 4);
      for (let s = 0; s <= l; s += 3) {
        const x = ((a[0] + ((b[0] - a[0]) * s) / l) / 4) | 0,
          y = ((a[1] + ((b[1] - a[1]) * s) / l) / 4) | 0;
        for (let i2 = -w + 1; i2 < w; i2++) for (let j2 = -w + 1; j2 < w; j2++) paths.add((x + i2) * 1000 + y + j2);
      }
    }
  for (const m of real[0] || [])
    if (!grid[((m[1] / 2) | 0) * 250 + ((m[0] / 2) | 0)]) trees.push(m[0], -m[1], 0.7 + rr() * 0.5, rr());
  let budget = 900 - (trees.length / 4) * 0.3;
  for (const v of veg.sort((a, b) => b.kd - a.kd)) {
    const a = Math.abs(area2(v.rs[0]));
    if (a < 300) continue;
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const p of v.rs[0]) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    }
    const n = Math.min(budget, ((x1 - x0) * (y1 - y0)) / (v.kd === 2 ? 95 : 620));
    for (let i = 0; i < n && budget > 0; i++) {
      const x = x0 + rr() * (x1 - x0),
        y = y0 + rr() * (y1 - y0);
      if (
        !inP(v.rs, x, y) ||
        paths.has(((x / 4) | 0) * 1000 + ((y / 4) | 0)) ||
        grid[((y / 2) | 0) * 250 + ((x / 2) | 0)] ||
        bad.some((b) => inP(b.rs, x, y))
      )
        continue;
      trees.push(x, -y, 0.75 + rr() * 0.7, rr());
      budget--;
    }
  }

  // ground add-ons (js/ground/): rocks, walls, steps, shores...
  const near_ = GROUND.size ? tileKit(ox, oy, 50) : null,
    far_ = GROUND.size ? tileKit(ox, oy, 20) : null;
  if (GROUND.size) {
    const g2 = (u, v) => (u >= 0 && v >= 0 && u < TS && v < TS ? ((v / 2) | 0) * 250 + ((u / 2) | 0) : -1),
      T = {
        t,
        x0: ox,
        n0: oy,
        size: TS,
        near: near_,
        far: far_,
        streets: E,
        areas: polys,
        buildings: blds,
        h: (u, v) => Terrain.at(u + ox, v + oy),
        slope: (u, v, r = 6) => Terrain.slope(u + ox, v + oy, r),
        at: (u, v) => (g2(u, v) < 0 ? 1 : grid[g2(u, v)]),
        deck: (u, v) => (g2(u, v) < 0 ? 0 : deckH[g2(u, v)] / 3),
        onRoad: (u, v) => paths.has(((u / 4) | 0) * 1000 + ((v / 4) | 0)),
        in: (area, u, v) => inP(area.rs, u, v),
        block: (poly) => fill([poly], 1),
        tree: (u, v, size, seed) => trees.push(u, -v, size, seed),
        clearTrees(u, v, r) {
          for (let i = trees.length - 4; i >= 0; i -= 4) if (Math.hypot(trees[i] - u, -trees[i + 1] - v) < r) trees.splice(i, 4);
        },
        lamp: (u, v, yaw, park = true) => lamps.push(u, 0, -v, yaw, park ? 2 : 0),
        car: (u, v, yaw, r) => cars.push(u, -v, yaw, r),
      };
    for (const a of GROUND.values()) {
      T.rand = rnd(t * 7919 + [...a.id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7));
      try {
        a.tile(T);
      } catch (e) {
        if (!a.told) postMessage({ type: 'error', of: 'landmark', id: a.id, msg: String((e && e.stack) || e) });
        a.told = true;
      }
    }
    lights.push(...near_.lights, ...far_.lights);
  }

  // shop signs from real businesses, hung on the nearest street wall
  const signs = [];
  if (has(4)) {
    const R = sec(4),
      n = R.vi();
    for (let i = 0; i < n; i++) {
      const x = R.u16() * Q,
        y = R.u16() * Q,
        c = R.u8(),
        s = R.str(R.u8());
      let m = 14,
        w = null;
      for (const q of walls) {
        const u = Math.max(1.3, Math.min(q[4] - 1.3, (x - q[0]) * q[2] + (y - q[1]) * q[3])),
          d = Math.hypot(q[0] + q[2] * u - x, q[1] + q[3] * u - y);
        if (d < m && faces(q[0] + q[2] * u, q[1] + q[3] * u, q[3], -q[2])) {
          m = d;
          w = [q, u];
        }
      }
      if (w) {
        const [q, u] = w;
        if (signs.some((z) => Math.hypot(z.x - (q[0] + q[2] * u), z.z + (q[1] + q[3] * u)) < 3.4)) continue;
        const wx = q[0] + q[2] * u,
          wy = q[1] + q[3] * u;
        signs.push({
          s,
          c,
          x: wx,
          y: Terrain.at(wx + q[3] + ox, wy - q[2] + oy),
          z: -wy,
          dx: q[2],
          dz: -q[3],
          w: Math.min(q[4] - 0.5, 7),
        });
      }
    }
  }
  for (let i = 0; i < lamps.length; i += 5) {
    const y = lamps[i + 1];
    if (y > 14) continue;
    const w = lamps[i + 4],
      a = lamps[i + 3],
      o = w === 2 ? 0 : 1.8;
    lights.push(
      lamps[i] + Math.cos(a) * o,
      lamps[i + 2] - Math.sin(a) * o,
      w === 1 ? 19 : w === 2 ? 11 : 16,
      ...(w === 2 ? [1, 0.8, 0.55] : [1, 0.68, 0.36]),
    );
  }

  // compact road network for traffic
  const pack = (list) => {
    const p = [],
      e = [];
    for (const q of list) {
      e.push(p.length / 3, q.p.length, q.k, q.f, q.hw, q.ta, q.tb, lanesOf(q), q.up ? 1 : 0, q.sw || 0);
      for (const v of q.p) p.push(v[0], v[2] + Terrain.at(v[0] + ox, v[1] + oy), -v[1]);
    }
    return [new Float32Array(p), new Float32Array(e)];
  };
  const [np, ne] = pack(net),
    [rp, re] = pack(E.filter((e) => e.k === 12));
  const F = (a) => new Float32Array(a);
  // stand every small object on the ground. n: values per object, x and z: where its position is; y goes in between
  const seat = (a, n, z, f) => {
    const o = new Float32Array((a.length / n) * f.length);
    for (let i = 0, k = 0; i < a.length; i += n) {
      const y = Terrain.at(a[i] + ox, oy - a[i + z]);
      for (const g of f) o[k++] = g < 0 ? y : a[i + g];
    }
    return o;
  };
  for (let i = 0; i < lamps.length; i += 5) lamps[i + 1] += Terrain.at(lamps[i] + ox, oy - lamps[i + 2]);
  for (let i = 0; i < trees.length; i += 4) trees[i + 2] = Math.floor(trees[i + 3] * 1023) + Math.min(3.9, trees[i + 2]) / 4; // size and seed share a number
  G.drape(ox, oy);
  Object.assign(out, {
    solid: B.done(),
    detail: D.done(),
    addN: near_?.B.ni ? near_.B.done() : null,
    addF: far_?.B.ni ? far_.B.done() : null,
    ground: G.done(),
    lamps: F(lamps),
    sig: seat(sig, 4, 1, [0, -1, 1, 2, 3]),
    trees: seat(trees, 4, 1, [0, -1, 1, 2]),
    cars: seat(cars, 4, 1, [0, -1, 1, 2, 3]),
    misc: seat(misc, 4, 1, [0, -1, 1, 2, 3]),
    lights: F(lights),
    signs,
    grid,
    deckH: anyDeck ? deckH : null,
    np,
    ne,
    rp,
    re,
    names: net.map((e) => e.nm),
  });
  return out;
}

// ---------- skyline: every tall building in the city, always loaded ----------
function skyline(buf) {
  const b = new Uint8Array(buf),
    v = new DataView(buf),
    g = new Map();
  let i = 0;
  while (i < b.length) {
    const t = v.getUint16(i, true),
      l = v.getUint32(i + 2, true);
    i += 6;
    const tx = t % NT,
      ty = (t / NT) | 0,
      k = ((ty / PT) | 0) * 17 + ((tx / PT) | 0);
    let B = g.get(k);
    if (!B) g.set(k, (B = new SolidBuilder(4096)));
    B.sx = tx % PT;
    B.sy = ty % PT;
    buildings(new Reader(b.subarray(i, i + l)), (q) => {
      const p = q.rings[0][0];
      q.ox = X0 + tx * TS;
      q.oy = Y0 + ty * TS;
      if (!isTower(p[0] + q.ox, p[1] + q.oy) && !cleared(mean(q.rings[0], 0) + q.ox, mean(q.rings[0], 1) + q.oy))
        solid(B, q, true, (tx % PT) * TS, (ty % PT) * TS);
    });
    i += l;
  }
  return [...g].filter(([, B]) => B.nv).map(([k, B]) => ({ k, g: B.done() }));
}

// ---------- major crossings, from surveyed tower positions and published heights ----------
function bridges() {
  const out = [],
    stone = [164, 146, 122],
    S = (n, a, b, o) => out.push({ n, a, b, ...o });
  S('Brooklyn', [140, -303], [477, -654], { t: 84, d: 41, w: 13, type: 'gothic', col: stone, side: 283 });
  S('Manhattan', [719, -131], [892, -542], { t: 98, d: 41, w: 18, type: 'susp', col: [92, 124, 150], side: 221 });
  S('Williamsburg', [2127, 488], [2580, 306], { t: 94, d: 41, w: 18, type: 'susp', col: [138, 128, 134], side: 182 });
  S('RFK', [6293, 7557], [6082, 7921], { t: 96, d: 44, w: 15, type: 'susp', col: [124, 134, 142], side: 205 });
  S('Whitestone', [14521, 9921], [14212, 10550], { t: 115, d: 45, w: 12, type: 'susp', col: [128, 138, 146], side: 224 });
  S('Throgs Neck', [17413, 10320], [17418, 9771], { t: 110, d: 46, w: 14, type: 'susp', col: [128, 138, 146], side: 168 });
  S('Verrazzano', [-3247, -11257], [-4443, -11763], { t: 211, d: 69, w: 16, type: 'susp', col: [138, 146, 150], side: 370 });
  S('GWB', [3476, 15866], [4508, 15600], { t: 184, d: 65, w: 18, type: 'lattice', col: [150, 156, 160], side: 190 });
  S('Queensboro', [3451, 5428], [3764, 5249], {
    t: 106,
    d: 40,
    w: 14,
    type: 'truss',
    col: [150, 140, 122],
    side: 143,
    more: [
      [3930, 5154],
      [4190, 5005],
    ],
  });
  S('Hell Gate', [6467, 8175], [6701, 7943], { t: 93, d: 41, w: 14, type: 'arch', col: [132, 66, 58] });
  S('Bayonne', [-11950, -7302], [-12112, -7813], { t: 99, d: 66, w: 13, type: 'arch', col: [120, 134, 146] });
  S('Henry Hudson', [6676, 18735], [6481, 18564], { t: 40, d: 43, w: 10, type: 'under', col: [96, 118, 140] });
  S('Goethals', [-16804, -8180], [-16580, -8337], { t: 83, d: 42, w: 22, type: 'stay', col: [196, 194, 188] });
  S('Outerbridge', [-20907, -20534], [-21135, -20550], { t: 74, d: 44, w: 11, type: 'truss', col: [128, 134, 136], side: 110 });
  return out.map((s) => {
    const B = new SolidBuilder(4096),
      ox = s.a[0],
      oy = s.a[1],
      bx = s.b[0] - ox,
      by = s.b[1] - oy,
      L = Math.hypot(bx, by),
      dx = bx / L,
      dy = by / L,
      P = (u, o, y) => [dx * u - dy * o, y, -(dy * u + dx * o)],
      W = s.w;
    B.seed = 7;
    B.top = 5;
    const arch = (u) => 1.5 * (1 - ((u / L) * 2 - 1) ** 2);
    const mat = (k, c = s.col) => B.mat(k, c),
      steel = KIND.STEEL,
      lamp = [];
    const pier = (u) => {
      mat(KIND.CONCRETE, [140, 134, 124]);
      const c = P(u, 0, 0);
      B.box(c[0], c[2], dx, -dy, 7, W + 5, 0, 5.5);
    };
    const cables = (tw, sg, n) => {
      for (const o of tw) {
        const top = s.t - 2,
          lo = s.d + 3.5;
        mat(KIND.CABLE, s.type === 'gothic' ? [110, 104, 96] : s.col);
        let p = null;
        const y = (u) =>
            u < 0
              ? top + (s.d - top - 1) * (-u / s.side) - 9 * Math.sin(Math.PI * Math.min(1, -u / s.side))
              : u > L
                ? y(L - u)
                : lo + (top - lo) * ((u / L) * 2 - 1) ** 2,
          st = L > 900 ? 26 : 14;
        for (let u = -s.side; u <= L + s.side + 0.1; u += (L + 2 * s.side) / Math.round((L + 2 * s.side) / st)) {
          const q = P(u, o, y(u));
          if (p) B.beam(p, q, s.t > 150 ? 0.5 : 0.32);
          const dk = s.d + (u < 0 ? u * 0.035 : u > L ? (L - u) * 0.035 : arch(u));
          if (y(u) > dk + 1.5) {
            B.beam(P(u, o, dk), q, 0.07);
          }
          lamp.push(q[0], q[1], q[2]);
          p = q;
        }
        if (s.type === 'gothic') {
          B.mat(KIND.CABLE, [110, 104, 96]);
          for (const T of [0, L])
            for (const g of [-1, 1]) for (let k = 1; k < 10; k++) B.beam(P(T, o, s.t - 5), P(T + g * k * 13, o, s.d + 1), 0.05);
        }
      }
    };
    if (s.type === 'gothic') {
      // granite towers with twin pointed arches
      for (const u of [0, L]) {
        B.mat(KIND.STONE, s.col, 0, 1);
        const bx_ = (o, hl, hw, y0, y1) => {
          const c = P(u, o, 0);
          B.box(c[0], c[2], dx, -dy, hl, hw, y0, y1, true);
        };
        bx_(0, 9, 21, 0, 10);
        for (const o of [-16.5, 0, 16.5]) {
          bx_(o, 7.4, 4.1, 10, 40);
          bx_(o, 6.4, 3.4, 40, 74);
        }
        bx_(0, 7, 20.4, 34, 38.5);
        for (const o of [-8.25, 8.25])
          for (let k = 0; k < 6; k++) {
            const h = 62 + k * 2,
              w = 4.9 * (1 - Math.sqrt(1 - ((k + 1) / 6) ** 1.6));
            for (const g of [-1, 1]) bx_(o + g * (4.9 - w / 2), 6, w / 2, h, h + 2.05);
          }
        bx_(0, 6.6, 20.4, 74, 79);
        bx_(0, 7.8, 21.6, 79, 81);
        bx_(0, 7, 20.6, 81, 84);
      }
      cables([-12.6, -4.2, 4.2, 12.6]);
    } else if (s.type === 'susp' || s.type === 'lattice') {
      for (const u of [0, L]) {
        pier(u);
        const lt = s.type === 'lattice',
          q = lt ? 5 : L > 900 ? 5 : 2.6;
        for (const g of [-1, 1]) {
          mat(steel);
          if (lt)
            for (const a of [-1, 1])
              for (const b of [-1, 1]) B.beam(P(u + a * q, g * W + b * 4.5, 5), P(u + a * q, g * W * 0.96 + b * 4, s.t), 0.9);
          else {
            const c = P(u, g * W, 0);
            B.box(c[0], c[2], dx, -dy, q, q * 0.75, 5, s.t);
          }
          if (lt)
            for (let y = 5; y < s.t - 8; y += 14)
              for (const a of [-1, 1]) {
                B.beam(P(u + a * q, g * W - 4.5, y), P(u + a * q, g * W + 4.5, y + 14), 0.45);
                B.beam(P(u + a * q, g * W + 4.5, y), P(u + a * q, g * W - 4.5, y + 14), 0.45);
              }
        }
        const n = L > 900 ? 4 : 5,
          h0 = s.d + 12,
          st = (s.t - h0) / n;
        mat(steel);
        for (let k = 0; k <= n; k++) {
          const y = Math.min(s.t - 1.5, h0 + k * st);
          B.beam(P(u, -W, y), P(u, W, y), 1.5);
          if (k < n && L < 900 && s.n !== 'Whitestone') {
            B.beam(P(u, -W, y), P(u, W, y + st), 0.6);
            B.beam(P(u, W, y), P(u, -W, y + st), 0.6);
          }
        }
        if (lt)
          for (let k = 0; k < 7; k++) {
            const a = (k / 6) * 3.14159;
            B.beam(
              P(u, Math.cos(a) * W * 0.8, 86 + Math.sin(a) * 26),
              P(u, Math.cos(a + 0.45) * W * 0.8, 86 + Math.sin(a + 0.45) * 26),
              1.1,
            );
          }
        B.beam(P(u, -W, s.d - 5), P(u, W, s.d - 5), 1.4);
      }
      cables([-W, W]);
    } else if (s.type === 'truss') {
      // cantilever
      const T = [0, L, ...(s.more || []).map((m) => (m[0] - ox) * dx + (m[1] - oy) * dy)],
        a = -s.side,
        z = T[T.length - 1] + s.side;
      for (const u of T) {
        pier(u);
        mat(steel);
        for (const g of [-1, 1]) {
          B.beam(P(u, g * W, 4), P(u, g * W, s.t), 1.3);
          B.beam(P(u, g * W, s.t), P(u, g * W, s.t + 9), 0.5);
        }
        B.beam(P(u, -W, s.t - 2), P(u, W, s.t - 2), 0.9);
      }
      const top = (u) => {
          let m = 1e9;
          for (const t of T) m = Math.min(m, Math.abs(u - t));
          return s.d + 11 + (s.t - s.d - 11) * Math.exp(-m / 42);
        },
        n = Math.round((z - a) / 13);
      mat(steel);
      for (const g of [-1, 1])
        for (let k = 0; k < n; k++) {
          const u = a + ((z - a) * k) / n,
            v = a + ((z - a) * (k + 1)) / n;
          B.beam(P(u, g * W, top(u)), P(v, g * W, top(v)), 0.5);
          B.beam(P(u, g * W, s.d - 1), P(v, g * W, s.d - 1), 0.5);
          B.beam(P(u, g * W, s.d - 1), P(u, g * W, top(u)), 0.28);
          k % 2 ? B.beam(P(u, g * W, s.d - 1), P(v, g * W, top(v)), 0.3) : B.beam(P(u, g * W, top(u)), P(v, g * W, s.d - 1), 0.3);
          if (g > 0 && k % 2) B.beam(P(u, -W, top(u)), P(u, W, top(u)), 0.25);
          if (k % 2) {
            const q = P(u, g * W, top(u));
            lamp.push(...q);
          }
        }
    } else if (s.type === 'arch' || s.type === 'under') {
      const n = 22,
        un = s.type === 'under',
        hi = (u) => (un ? 6 : 12) + (s.t - (un ? 6 : 12)) * (1 - ((u / L) * 2 - 1) ** 2),
        lo = (u) => (un ? hi(u) - 3 : hi(u) - 7 - 13 * Math.abs((u / L) * 2 - 1));
      if (s.n === 'Hell Gate')
        for (const u of [-10, L + 10]) {
          mat(KIND.STONE, stone);
          const c = P(u, 0, 0);
          B.box(c[0], c[2], dx, -dy, 10, 17, 0, 66);
        }
      else {
        pier(0);
        pier(L);
      }
      mat(steel);
      for (const g of [-1, 1])
        for (let k = 0; k < n; k++) {
          const u = (L * k) / n,
            v = (L * (k + 1)) / n;
          B.beam(P(u, g * W, hi(u)), P(v, g * W, hi(v)), 0.8);
          B.beam(P(u, g * W, Math.max(2, lo(u))), P(v, g * W, Math.max(2, lo(v))), 0.8);
          B.beam(P(u, g * W, Math.max(2, lo(u))), P(v, g * W, hi(v)), 0.35);
          B.beam(P(u, g * W, Math.max(2, lo(u))), P(u, g * W, hi(u)), 0.35);
          const y = un ? hi(u) : lo(u);
          if (Math.abs(y - s.d) > 1) B.beam(P(u, g * W, Math.min(y, s.d)), P(u, g * W, Math.max(y, s.d)), 0.16);
          if (g > 0 && (hi(u) > s.d + 9 || un)) B.beam(P(u, -W, hi(u)), P(u, W, hi(u)), 0.35);
          lamp.push(...P(u, g * W, hi(u)));
        }
    } else {
      // cable-stayed
      for (const u of [0, L]) {
        pier(u);
        for (const o of [-W, -5, 5, W]) {
          mat(KIND.CONCRETE);
          const c = P(u, o, 0);
          B.box(c[0], c[2], dx, -dy, 2, 1.5, 5, s.t);
          mat(KIND.CABLE, [220, 220, 216]);
          for (const g of [-1, 1])
            for (let k = 1; k < 13; k++) B.beam(P(u, o, s.t - 3 - (12 - k) * 1.7), P(u + g * k * 10.4, o, s.d + 1), 0.1);
          lamp.push(...P(u, o, s.t));
        }
      }
    }
    return { n: s.n, x: ox, y: oy, g: B.done(), lamp: new Float32Array(lamp) };
  });
}

const bufs = (o, s = new Set()) => {
  if (o && typeof o === 'object') {
    if (ArrayBuffer.isView(o)) s.add(o.buffer);
    else for (const v of Object.values(o)) bufs(v, s);
  }
  return s;
};
const files = new Map(); // neighbouring packs share a file: fetch it once, then let it go
const file = (url) => {
  let p = files.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw Error('HTTP ' + r.status);
      return r.arrayBuffer();
    });
    files.set(url, p);
    const drop = () => {
      if (files.get(url) === p) files.delete(url);
    };
    p.then(() => setTimeout(drop, 15000), drop);
  }
  return p;
};
const only = new URLSearchParams(self.location?.search || '').get('only');
// all.js holds every landmark file, each wrapped so that one broken model cannot stop the rest
function markFileRun(id, f) {
  if (only !== null && !only.split(',').includes(id)) return;
  markFile = id;
  try {
    f();
  } catch (e) {
    LANDMARKS.delete(id);
    GROUND.delete(id);
    postMessage({ type: 'error', of: 'landmark', id, msg: String((e && e.stack) || e) });
  }
}
for (const d of ['landmarks', 'ground'])
  try {
    importScripts(d + '/all.js' + (only !== null ? '?only=' + only : ''));
  } catch (e) {
    postMessage({ type: 'error', of: 'landmark', id: d, msg: String(e) });
  }

onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'height') Terrain.set(m.H, m.M);
    else if (m.type === 'marks') postMessage({ type: 'marks', list: marksInfo() });
    else if (m.type === 'mark') {
      const g = buildMark(m.id, m.far);
      postMessage({ type: 'mark', ...g }, [...bufs(g)]);
    } else if (m.type === 'pack') {
      const w = await file(m.url),
        b = m.len ? w.slice(m.off, m.off + m.len) : w,
        v = new DataView(b),
        o = new Uint32Array(181);
      let s = 720;
      for (let i = 0; i < 180; i++) {
        o[i] = s;
        s += v.getUint32(i * 4, true);
      }
      o[180] = s;
      packs.set(m.id, { b: new Uint8Array(b), o });
      postMessage({ type: 'pack', id: m.id, bytes: b.byteLength });
    } else if (m.type === 'drop') packs.delete(m.id);
    else if (m.type === 'tile') {
      const g = buildTile(m.t);
      postMessage({ type: 'tile', t: m.t, g }, [...bufs(g)]);
    } else if (m.type === 'sky') {
      const r = await fetch(m.url);
      if (!r.ok) throw Error('HTTP ' + r.status);
      const g = skyline(await r.arrayBuffer());
      postMessage({ type: 'sky', g, bridges: bridges() });
    }
  } catch (e) {
    postMessage({ type: 'error', of: m.type, id: m.id ?? m.t, msg: String((e && e.stack) || e) });
  }
};
