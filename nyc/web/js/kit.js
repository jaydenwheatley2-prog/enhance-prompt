// Toolkit for hand-made landmarks. Each file in js/landmarks/ calls landmark({...}) once; see AGENTS.md.
// Local coordinates: u along the building's own axis, v to its left, y up from its ground floor. All in metres.
const LANDMARKS = new Map();
let markFile = '';
function landmark(def) {
  def.id = markFile;
  def.yaw = def.yaw || 0;
  LANDMARKS.set(def.id, def);
}
const inPoly = (r, x, y) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
// does a landmark replace the map building centred here? x east, n north
const cleared = (x, n) => {
  for (const d of LANDMARKS.values()) {
    if (Math.abs(x - d.at[0]) > 900 || Math.abs(n - d.at[1]) > 900) continue;
    for (const c of d.clear || []) if (inPoly(c.poly || c, x, n)) return { open: d.open || c.open };
  }
  return null;
};
const FACADE = { glass: 0, deco: 1, brick: 2, brownstone: 3, house: 4, industrial: 5, modern: 6, blank: 7, metal: 8, civic: 9 };
const FLOOD = { warm: 0, cool: 1, gold: 2, red: 3, green: 4, blue: 5, purple: 6 };
// stroke font on a 4 x 6 grid, for neon and big sign letters
const FONT = {
  A: '0004264440|0343',
  B: '00063645443303|3342413000',
  C: '4536160501103041',
  D: '00062644422000',
  E: '46060040|0333',
  F: '460600|0333',
  G: '45361605011030414323',
  H: '0006|4046|0343',
  I: '1030|2026|1636',
  J: '4641301001',
  K: '0006|460340',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  O: '100105163645413010',
  P: '00063645443303',
  Q: '100105163645413010|2240',
  R: '00063645443303|2340',
  S: '453616050413334241301001',
  T: '0646|2620',
  U: '060110304146',
  V: '062046',
  W: '0610233046',
  X: '0046|0640',
  Y: '062346|2320',
  Z: '06460040',
  0: '100105163645413010',
  1: '152620|1030',
  2: '05163645440040',
  3: '0516364544334241301001',
  4: '30360242',
  5: '460603334241301001',
  6: '4536160501103041423303',
  7: '064610',
  8: '13040516364544334241301001021333',
  9: '0110304145361605041343',
  '-': '1333',
  '.': '2021',
  "'": '2625',
  '!': '2622|2120',
  '/': '0046',
  '&': '400516261401103043',
};

class Kit {
  constructor(def, far) {
    const B = (this.B = new SolidBuilder(8192));
    this.def = def;
    this.far = far; // true when building the cheap version seen from kilometres away
    this.q = def.q || 50; // position steps per metre: 50 gives 2 cm and a reach of 650 m
    B.q = this.q;
    B.gy = this.gy = markGround(def);
    B.seed = 7;
    this.c = Math.cos(def.yaw);
    this.s = Math.sin(def.yaw);
    this.beads = [];
    this.lights = [];
    this.fl = 0;
    this.mat('stone', [176, 168, 152]);
  }
  // local [u, v, y] to builder [x, y, z]
  p([u, v, y = 0]) {
    return [u * this.c - v * this.s, y, -(u * this.s + v * this.c)];
  }
  // height of the real ground at (u, v), measured from the ground floor
  ground(u, v) {
    return Terrain.at(this.def.at[0] + u * this.c - v * this.s, this.def.at[1] + u * this.s + v * this.c) - this.gy;
  }
  // map position to local: [x east, n north] -> [u, v]. Handy for real footprints from tools/where.js
  local([x, n]) {
    const a = x - this.def.at[0],
      b = n - this.def.at[1];
    return [a * this.c + b * this.s, -a * this.s + b * this.c];
  }
  // name: stone brick concrete metal copper steel wood roof slate trim glow bars cable.  o.flood 0..1, o.tint one of FLOOD
  mat(name, rgb, o = {}) {
    const k = {
      stone: 14,
      brick: 0,
      concrete: 11,
      metal: 6,
      copper: 15,
      steel: 12,
      wood: 5,
      roof: 1,
      slate: 2,
      trim: 3,
      glow: 8,
      bars: 4,
      cable: 16,
      awning: 7,
      led: 9,
    }[name];
    if (k === undefined) throw Error('no material called ' + name);
    this.B.mat(k, rgb, name === 'brick' ? 7 : FLOOD[o.tint] || 0, Math.round((o.flood || 0) * 15) << 4);
    this.B.base = o.base || 0;
    this.B.top = o.top || 0;
    if (name === 'brick') this.B.seed = 40;
    if (o.seed !== undefined) this.B.seed = o.seed;
    this.kind = k;
    return this;
  }
  // a wall whose windows are drawn by the shader. style: glass deco brick brownstone house industrial modern blank metal civic
  facade(style, rgb, o = {}) {
    if (FACADE[style] === undefined) throw Error('no facade called ' + style);
    this.B.mat(0, rgb, FACADE[style], (o.shop ? 1 : 0) | (Math.round((o.flood || 0) * 15) << 4));
    if (o.seed !== undefined) this.B.seed = o.seed;
    this.kind = 0;
    return this;
  }
  quad(a, b, c, d, len) {
    const l = len || Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0));
    this.B.len = l;
    this.B.quad(this.p(a), this.p(b), this.p(c), this.p(d), 0, l);
    return this;
  }
  tri(a, b, c) {
    this.B.face(this.p(a), this.p(b), this.p(c));
    return this;
  }
  // walls round a polygon of [u, v] from y0 to y1, with a roof on top. Either winding works
  prism(poly, y0, y1, o = {}) {
    const P = area2(poly) < 0 ? poly.slice().reverse() : poly,
      B = this.B;
    B.base = o.base ?? y0;
    B.top = o.top ?? y1;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.02) this.quad([...a, y0], [...b, y0], [...b, y1], [...a, y1]);
    }
    if (o.roof !== false) this.flat(P, y1, o.roof);
    if (o.bottom) this.flat(P, y0, 'same', true);
    return this;
  }
  // a level surface; roof: 'same' keeps the current material, an [r,g,b] or nothing makes it a roof
  flat(poly, y, roof, down = false) {
    const B = this.B,
      P = area2(poly) < 0 ? poly.slice().reverse() : poly,
      k = B.kind,
      c = B.rgb,
      st = B.style;
    if (roof !== 'same' && k === 0) {
      B.kind = 1;
      B.style = 0;
      if (Array.isArray(roof)) ((B.rgb = roof), (B.kind = 11));
    }
    const t = cut(P.flat());
    B.grow(P.length, t.length);
    B.len = 1;
    const s = B.nv;
    for (const q of P) {
      const w = this.p([q[0], q[1], y]);
      B.v(w[0], w[1], w[2], Math.abs(q[0] + q[1]) % 900, 0, down ? -1 : 1, 0);
    }
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, d] = [t[i], t[i + 1], t[i + 2]],
        cr = (P[b][0] - P[a][0]) * (P[d][1] - P[a][1]) - (P[d][0] - P[a][0]) * (P[b][1] - P[a][1]);
      cr > 0 !== down ? B.tri(s + a, s + b, s + d) : B.tri(s + a, s + d, s + b);
    }
    B.kind = k;
    B.rgb = c;
    B.style = st;
    return this;
  }
  // foundation: closes the gap between the ground floor and sloping ground
  foot(poly, y = 0) {
    let lo = 0;
    for (const q of poly) lo = Math.min(lo, this.ground(...q));
    return lo < y - 0.05 ? this.prism(poly, lo - 0.4, y, { roof: false }) : this;
  }
  // join two polygons with the same number of corners
  loft(a, y0, b, y1, o = {}) {
    const f = area2(a) < 0,
      P = f ? a.slice().reverse() : a,
      R = f ? b.slice().reverse() : b;
    this.B.base = o.base ?? y0;
    this.B.top = o.top ?? y1;
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length;
      this.quad([...P[i], y0], [...P[j], y0], [...R[j], y1], [...R[i], y1]);
    }
    if (o.roof) this.flat(R, y1, o.roof);
    return this;
  }
  rect(u, v, lu, lv, rot = 0) {
    const c = Math.cos(rot),
      s = Math.sin(rot);
    return [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => [u + (a * lu * c) / 2 - (b * lv * s) / 2, v + (a * lu * s) / 2 + (b * lv * c) / 2]);
  }
  ring(u, v, r, n = 24, ph = 0) {
    return Array.from({ length: n }, (_, k) => [
      u + Math.cos(ph + (k / n) * 6.28319) * r,
      v + Math.sin(ph + (k / n) * 6.28319) * r,
    ]);
  }
  // box centred on (u, v): full lengths lu, lv
  box(u, v, lu, lv, y0, y1, rot = 0, bottom = false) {
    return this.prism(this.rect(u, v, lu, lv, rot), y0, y1, { roof: 'same', bottom });
  }
  // surface of revolution. rows: [[y, radius], ...] from the bottom up; o.smooth shades it round, o.arc limits the sweep [from, to]
  lathe(u, v, rows, n = 16, o = {}) {
    const B = this.B,
      [a0, a1] = o.arc || [0, 6.28319],
      f = this.def.yaw;
    if (o.smooth === false) {
      for (let r = 0; r + 1 < rows.length; r++)
        for (let k = 0; k < n; k++) {
          const g = (i, [y, q]) => [u + Math.cos(a0 + ((a1 - a0) * i) / n) * q, v + Math.sin(a0 + ((a1 - a0) * i) / n) * q, y];
          if (rows[r][1] < 0.01 && rows[r + 1][1] < 0.01) continue;
          this.quad(g(k, rows[r]), g(k + 1, rows[r]), g(k + 1, rows[r + 1]), g(k, rows[r + 1]));
        }
      return this;
    }
    for (let r = 0; r + 1 < rows.length; r++) {
      const [y0, r0] = rows[r],
        [y1, r1] = rows[r + 1],
        sl = Math.atan2(r0 - r1, y1 - y0),
        ny = Math.sin(sl),
        nh = Math.cos(sl);
      if (r0 < 0.01 && r1 < 0.01) continue;
      B.grow((n + 1) * 2, n * 6);
      const s = B.nv,
        l = (a1 - a0) * Math.max(r0, r1);
      B.len = l;
      for (let k = 0; k <= n; k++) {
        const t = a0 + ((a1 - a0) * k) / n,
          c = Math.cos(t),
          z = Math.sin(t),
          cx = Math.cos(t + f) * nh,
          cz = -Math.sin(t + f) * nh;
        for (const [y, q] of [
          [y0, r0],
          [y1, r1],
        ]) {
          const w = this.p([u + c * q, v + z * q, y]);
          B.v(w[0], w[1], w[2], (k / n) * l, cx, ny, cz);
        }
        if (k < n) {
          const i = s + k * 2;
          B.tri(i, i + 2, i + 3);
          B.tri(i, i + 3, i + 1);
        }
      }
    }
    return this;
  }
  cyl(u, v, r, y0, y1, n = 16, r1 = r, cap = true) {
    this.lathe(
      u,
      v,
      [
        [y0, r],
        [y1, r1],
      ],
      n,
    );
    if (cap && r1 > 0.02) this.flat(this.ring(u, v, r1, n), y1, 'same');
    return this;
  }
  dome(u, v, r, y, h = r, n = 20, rows = 7) {
    return this.lathe(
      u,
      v,
      Array.from({ length: rows + 1 }, (_, i) => [y + h * Math.sin((i / rows) * 1.5708), r * Math.cos((i / rows) * 1.5708)]),
      n,
    );
  }
  ball(u, v, y, r, n = 10) {
    return this.lathe(
      u,
      v,
      Array.from({ length: 7 }, (_, i) => [y - r * Math.cos((i / 6) * Math.PI), r * Math.sin((i / 6) * Math.PI)]),
      n,
    );
  }
  // square bar between two points [u, v, y]
  beam(a, b, r) {
    this.B.beam(this.p(a), this.p(b), r);
    return this;
  }
  // round bar
  rod(a, b, r, n = 6, r1 = r) {
    const A = this.p(a),
      C = this.p(b),
      d = [C[0] - A[0], C[1] - A[1], C[2] - A[2]],
      l = Math.hypot(...d) || 1,
      D = d.map((v) => v / l),
      s = Math.abs(D[1]) > 0.9 ? [0, -D[2], D[1]] : [-D[2], 0, D[0]],
      sl = Math.hypot(...s),
      S = s.map((v) => v / sl),
      T = [S[1] * D[2] - S[2] * D[1], S[2] * D[0] - S[0] * D[2], S[0] * D[1] - S[1] * D[0]],
      B = this.B;
    B.grow((n + 1) * 2, n * 6);
    B.len = l;
    const o = B.nv;
    for (let k = 0; k <= n; k++) {
      const g = (k / n) * 6.28319,
        c = Math.cos(g),
        z = Math.sin(g),
        N = [0, 1, 2].map((i) => S[i] * c + T[i] * z);
      B.v(A[0] + N[0] * r, A[1] + N[1] * r, A[2] + N[2] * r, 0, ...N);
      B.v(C[0] + N[0] * r1, C[1] + N[1] * r1, C[2] + N[2] * r1, l, ...N);
      if (k < n) {
        const i = o + k * 2;
        B.tri(i, i + 3, i + 2);
        B.tri(i, i + 1, i + 3);
      }
    }
    return this;
  }
  // classical column with a base and a capital
  column(u, v, r, y0, y1, n = 12) {
    const h = y1 - y0,
      b = Math.min(r * 0.7, h * 0.08);
    this.box(u, v, r * 2.7, r * 2.7, y0, y0 + b * 0.6);
    this.lathe(
      u,
      v,
      [
        [y0 + b * 0.6, r * 1.28],
        [y0 + b, r * 1.22],
        [y0 + b * 1.3, r],
        [y0 + h * 0.35, r],
        [y1 - b * 1.7, r * 0.86],
        [y1 - b * 0.7, r * 1.25],
      ],
      n,
    );
    return this.box(u, v, r * 2.6, r * 2.6, y1 - b * 0.7, y1);
  }
  // columns evenly spaced from a to b ([u, v]), both ends included
  colonnade(a, b, count, r, y0, y1, n = 12) {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      this.column(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r, y0, y1, n);
    }
    return this;
  }
  // a shape drawn on a vertical plane and given thickness. a, b: [u, v] ends of the base line, seen from the side where a is on the left.
  // outline and holes are [[along, y], ...]. The front face is on the viewer's side; depth goes away from them.
  slab(a, b, depth, outline, holes = [], o = {}) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l,
      at = (s, y, d) => [a[0] + dx * s - dy * d, a[1] + dy * s + dx * d, y],
      B = this.B,
      rings = [outline, ...holes].map((r, i) => (area2(r) > 0 === (i === 0) ? r : r.slice().reverse()));
    const v = rings.flat(),
      hl = [];
    let c = 0;
    for (const r of rings) {
      if (c) hl.push(c);
      c += r.length;
    }
    const t = cut(v.flat(), hl.length ? hl : undefined),
      ys = v.map((q) => q[1]);
    B.base = o.base ?? Math.min(...ys);
    B.top = o.top ?? Math.max(...ys);
    B.len = l;
    for (const back of o.back === false ? [false] : [false, true]) {
      const n = this.p([dy * (back ? -1 : 1), -dx * (back ? -1 : 1), 0]);
      B.grow(v.length, t.length);
      const s = B.nv;
      for (const q of v) {
        const w = this.p(at(q[0], q[1], back ? depth : 0));
        B.v(w[0], w[1], w[2], Math.max(0, q[0]), n[0], 0, n[2]);
      }
      for (let i = 0; i < t.length; i += 3) {
        const [e, f, g] = [t[i], t[i + 1], t[i + 2]],
          cr = (v[f][0] - v[e][0]) * (v[g][1] - v[e][1]) - (v[g][0] - v[e][0]) * (v[f][1] - v[e][1]);
        cr > 0 !== back ? B.tri(s + e, s + f, s + g) : B.tri(s + e, s + g, s + f);
      }
    }
    if (depth > 0.01)
      for (const r of rings)
        for (let i = 0; i < r.length; i++) {
          const e = r[i],
            f = r[(i + 1) % r.length];
          this.quad(at(e[0], e[1], depth), at(f[0], f[1], depth), at(f[0], f[1], 0), at(e[0], e[1], 0));
        }
    return this;
  }
  // outline of an opening for slab(): centre c along the wall, width w, from y0 up to the crown at y1. kind: round, pointed, flat, segment
  opening(c, w, y0, y1, kind = 'round', n = 10) {
    const h = w / 2,
      P = [
        [c - h, y0],
        [c + h, y0],
      ];
    if (kind === 'flat') return [...P, [c + h, y1], [c - h, y1]];
    const rise = kind === 'round' ? h : kind === 'pointed' ? w * 0.87 : w * 0.18,
      s = y1 - rise;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      if (kind === 'pointed') {
        const g = t < 0.5 ? (t * 2 * Math.PI) / 3 : ((1 - t) * 2 * Math.PI) / 3,
          x = -h + w * Math.cos(g);
        P.push([c + (t < 0.5 ? x : -x), s + w * Math.sin(g)]);
      } else P.push([c + h * Math.cos(t * Math.PI), s + rise * Math.sin(t * Math.PI)]);
    }
    return P;
  }
  // a wall from a to b with openings: [{ c, w, y0, y1, kind, glass: [r,g,b] }]. glass fills the opening with a lit pane set back in it
  wall(a, b, y0, y1, depth, openings = []) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      holes = openings.map((o) => this.opening(o.c, o.w, Math.max(o.y0, y0 + 0.01), o.y1, o.kind));
    this.slab(
      a,
      b,
      depth,
      [
        [0, y0],
        [l, y0],
        [l, y1],
        [0, y1],
      ],
      holes,
    );
    const k = [this.B.kind, this.B.rgb, this.B.style, this.B.flags];
    openings.forEach((o, i) => {
      if (!o.glass) return;
      const dx = (b[0] - a[0]) / l,
        dy = (b[1] - a[1]) / l,
        d = Math.min(depth * 0.6, 0.6),
        m = (q) => [q[0] - dy * d, q[1] + dx * d];
      this.B.mat(8, o.glass, 0, 0);
      this.slab(m(a), m(b), 0, holes[i], [], { back: false });
    });
    this.B.mat(...k);
    return this;
  }
  // straight flight of steps climbing from a to b ([u, v] at the foot and the head, both on its centre line)
  stairs(a, b, width, y0, y1, n = Math.max(2, Math.round((y1 - y0) / 0.17))) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      r = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const t0 = i / n,
        m = (t0 + 1) / 2;
      this.box(
        a[0] + (b[0] - a[0]) * m,
        a[1] + (b[1] - a[1]) * m,
        l * (1 - t0),
        width,
        y0 + ((y1 - y0) * i) / n,
        y0 + ((y1 - y0) * (i + 1)) / n,
        r,
      );
    }
    return this;
  }
  // pitched roof over a rectangle: ridge along its length lu. hip 0 = gable ends, 1 = pyramid
  gable(u, v, lu, lv, y0, y1, rot = 0, hip = 0) {
    const [a, b, c, d] = this.rect(u, v, lu, lv, rot),
      mid = (p, q, t = 0.5) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
      e = mid(a, d),
      f = mid(b, c),
      g = mid(e, f, hip / 2),
      h = mid(e, f, 1 - hip / 2);
    this.quad([...a, y0], [...b, y0], [...h, y1], [...g, y1]);
    this.quad([...c, y0], [...d, y0], [...g, y1], [...h, y1]);
    this.tri([...d, y0], [...a, y0], [...g, y1]);
    return this.tri([...b, y0], [...c, y0], [...h, y1]);
  }
  // sign letters made of bars. a: [u, v, y] of the lower left corner, dir: local heading of the text, h: letter height
  text(s, a, dir, h, r = h * 0.05, o = {}) {
    const k = h / 6,
      c = Math.cos(dir),
      z = Math.sin(dir);
    let x = 0,
      y = 0;
    for (const ch of s.toUpperCase()) {
      for (const st of (FONT[ch] || '').split('|')) {
        for (let i = 0; i + 3 < st.length; i += 2) {
          const g = (j) => [a[0] + (x + +st[j] * k) * c, a[1] + (x + +st[j] * k) * z, a[2] + y + +st[j + 1] * k];
          this.beam(g(i), g(i + 2), r);
        }
      }
      if (o.vertical) y -= h * 1.35;
      else x += k * (o.space || 5.6);
    }
    return this;
  }
  textWidth(s, h) {
    return (s.length * 5.6 - 1.6) * (h / 6);
  }
  // light falling on the street: a pool of radius r metres round (u, v)
  light(u, v, r, rgb = [1, 0.8, 0.5]) {
    const w = this.p([u, v, 0]);
    this.lights.push(w[0], w[2], r, ...rgb);
    return this;
  }
  // a small lamp that still shows from far away
  bead(u, v, y) {
    const w = this.p([u, v, y]);
    this.beads.push(w[0], w[1] + this.gy, w[2]);
    return this;
  }
}
// ---------- ground add-ons: files in js/ground/ that put things on every 500 m map tile ----------
const GROUND = new Map();
function groundAddon(def) {
  def.id = markFile;
  GROUND.set(def.id, def);
}
// a toolkit whose u, v are metres east and north of the tile's south-west corner and whose y is the real height above the sea
const tileKit = (ox, oy, q) => new Kit({ at: [ox, oy], yaw: 0, ground: 0, q }, false);
const markGround = (d) => {
  if (typeof d.ground === 'number') return d.ground;
  const P = d.clear?.[0]?.poly || d.clear?.[0] || [d.at],
    g = [d.at, ...P].map((p) => Terrain.at(p[0], p[1])),
    lo = Math.min(...g),
    hi = Math.max(...g);
  return d.ground === 'min' ? lo : d.ground === 'max' ? hi : lo + (hi - lo) * 0.6;
};
function buildMark(id, far) {
  const d = LANDMARKS.get(id),
    K = new Kit(d, far),
    f = far ? d.far : d.build;
  if (f) f.call(d, K);
  const g = K.B.done();
  return {
    id,
    far,
    x: d.at[0],
    n: d.at[1],
    gy: K.gy,
    k: 10 / K.q,
    g,
    beads: new Float32Array(K.beads),
    lights: new Float32Array(K.lights),
  };
}
const marksInfo = () =>
  [...LANDMARKS.values()].map((d) => ({
    id: d.id,
    name: d.name,
    x: d.at[0],
    n: d.at[1],
    gy: markGround(d),
    top: d.top || 30,
    look: d.look,
    range: d.range || Math.max(900, Math.min(2600, (d.top || 30) * 7)),
    hasFar: !!d.far,
  }));
