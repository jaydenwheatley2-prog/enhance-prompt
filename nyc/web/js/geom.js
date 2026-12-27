// Solid geometry builder shared by the worker: every wall, roof, deck, cornice and tower goes through here.
// Layout (28 bytes a vertex): position i16x4, facade u16x4, normal+kind i8x4, colour+seed u8x4, style+flags u8x4.
const KIND = { WALL: 0, ROOF: 1, PITCH: 2, TRIM: 3, BARS: 4, WOOD: 5, METAL: 6, AWNING: 7, GLOW: 8, LED: 9, ROAD: 10, CONCRETE: 11, STEEL: 12, TRACK: 13, STONE: 14, COPPER: 15, CABLE: 16 };

class SolidBuilder {
  constructor(cap = 8192) {
    this.nv = 0; this.ni = 0; this.cap = cap; this.icap = cap * 2;
    this.P = new Int16Array(cap * 4); this.U = new Uint16Array(cap * 4); this.N = new Int8Array(cap * 4);
    this.C = new Uint8Array(cap * 4); this.S = new Uint8Array(cap * 4); this.I = new Uint32Array(this.icap);
    this.kind = 0; this.rgb = [128, 128, 128]; this.seed = 0; this.style = 0; this.flags = 0; this.base = 0; this.top = 0; this.len = 0; this.sx = 0; this.sy = 0;
  }
  grow(v, i) {
    if (this.nv + v > this.cap) {
      while (this.nv + v > this.cap) this.cap *= 2;
      for (const k of ['P', 'U', 'N', 'C', 'S']) { const a = new this[k].constructor(this.cap * 4); a.set(this[k]); this[k] = a; }
    }
    if (this.ni + i > this.icap) { while (this.ni + i > this.icap) this.icap *= 2; const a = new Uint32Array(this.icap); a.set(this.I); this.I = a; }
  }
  mat(kind, rgb, style = 0, flags = 0) { this.kind = kind; if (rgb) this.rgb = rgb; this.style = style; this.flags = flags; return this; }
  v(x, y, z, u, nx, ny, nz) {
    const n = this.nv++, o = n * 4;
    this.P[o] = x * 10; this.P[o + 1] = y * 10; this.P[o + 2] = z * 10;
    this.U[o] = Math.max(0, Math.min(65535, u * 20)); this.U[o + 1] = Math.min(65535, this.len * 20); this.U[o + 2] = this.base * 10; this.U[o + 3] = this.top * 10;
    this.N[o] = nx * 127; this.N[o + 1] = ny * 127; this.N[o + 2] = nz * 127; this.N[o + 3] = this.kind;
    this.C[o] = this.rgb[0]; this.C[o + 1] = this.rgb[1]; this.C[o + 2] = this.rgb[2]; this.C[o + 3] = this.seed;
    this.S[o] = this.style; this.S[o + 1] = this.flags; this.S[o + 2] = this.sx; this.S[o + 3] = this.sy;
    return n;
  }
  tri(a, b, c) { this.I[this.ni++] = a; this.I[this.ni++] = b; this.I[this.ni++] = c; }
  // four corners, counter-clockwise seen from outside
  quad(a, b, c, d, u0 = 0, u1 = 1) {
    this.grow(4, 6);
    const ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2], fx = d[0] - b[0], fy = d[1] - b[1], fz = d[2] - b[2];   // diagonals survive a collapsed edge
    let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.v(a[0], a[1], a[2], u0, nx, ny, nz); this.v(b[0], b[1], b[2], u1, nx, ny, nz); this.v(c[0], c[1], c[2], u1, nx, ny, nz); this.v(d[0], d[1], d[2], u0, nx, ny, nz);
    this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3);
  }
  face(a, b, c) {
    this.grow(3, 3);
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = c[0] - a[0], fy = c[1] - a[1], fz = c[2] - a[2];
    let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.v(a[0], a[1], a[2], 0, nx, ny, nz); this.v(b[0], b[1], b[2], 1, nx, ny, nz); this.v(c[0], c[1], c[2], .5, nx, ny, nz); this.tri(i, i + 1, i + 2);
  }
  // box centred on cx,cz; (dx,dz) is its unit length axis; y0..y1
  box(cx, cz, dx, dz, hl, hw, y0, y1, bottom = false) {
    const px = -dz, pz = dx, c = (s, t, y) => [cx + dx * s * hl + px * t * hw, y, cz + dz * s * hl + pz * t * hw];
    const w = (s, t, s2, t2, l) => { this.len = l; this.quad(c(s, t, y0), c(s2, t2, y0), c(s2, t2, y1), c(s, t, y1), 0, l); };
    w(-1, 1, 1, 1, hl * 2); w(1, 1, 1, -1, hw * 2); w(1, -1, -1, -1, hl * 2); w(-1, -1, -1, 1, hw * 2);
    this.quad(c(-1, 1, y1), c(1, 1, y1), c(1, -1, y1), c(-1, -1, y1), 0, hl * 2);
    if (bottom) this.quad(c(-1, -1, y0), c(1, -1, y0), c(1, 1, y0), c(-1, 1, y0), 0, hl * 2);
  }
  // beam between two 3D points with a square section
  beam(a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
    let s = Math.abs(d[1]) > .95 ? [1, 0, 0] : [-d[2], 0, d[0]]; const sl = Math.hypot(...s); s = s.map(v => v / sl);
    const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
    const c = (p, i, j) => [p[0] + (s[0] * i + t[0] * j) * r, p[1] + (s[1] * i + t[1] * j) * r, p[2] + (s[2] * i + t[2] * j) * r];
    const q = [[1, -1], [1, 1], [-1, 1], [-1, -1]]; this.len = l;
    for (let k = 0; k < 4; k++) { const m = q[k], n = q[(k + 1) % 4]; this.quad(c(a, ...m), c(a, ...n), c(b, ...n), c(b, ...m), 0, l); }
  }
  // surface of revolution / tapered prism: rows of [y, radius]
  lathe(cx, cz, rows, n = 10, sq = 1, ph = 0) {
    for (let r = 0; r + 1 < rows.length; r++) for (let k = 0; k < n; k++) {
      const a = ph + k / n * 6.28318, b = ph + (k + 1) / n * 6.28318, [y0, r0, ox0 = 0, oz0 = 0] = rows[r], [y1, r1, ox1 = 0, oz1 = 0] = rows[r + 1];
      const p = (t, y, q, ox, oz) => [cx + ox + Math.cos(t) * q, y, cz + oz - Math.sin(t) * q * sq];
      if (r1 < .02) this.face(p(a, y0, r0, ox0, oz0), p(b, y0, r0, ox0, oz0), p(a, y1, 0, ox1, oz1));
      else if (r0 < .02) this.face(p(a, y0, 0, ox0, oz0), p(b, y1, r1, ox1, oz1), p(a, y1, r1, ox1, oz1));
      else this.quad(p(a, y0, r0, ox0, oz0), p(b, y0, r0, ox0, oz0), p(b, y1, r1, ox1, oz1), p(a, y1, r1, ox1, oz1), 0, r0 * 6.28 / n);
    }
  }
  done() {
    const n = this.nv; if (!n) return null; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < n * 4; i += 4) { const a = this.P[i], b = this.P[i + 1], c = this.P[i + 2]; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; if (c < z0) z0 = c; if (c > z1) z1 = c; }
    return { P: this.P.slice(0, n * 4), U: this.U.slice(0, n * 4), N: this.N.slice(0, n * 4), C: this.C.slice(0, n * 4), S: this.S.slice(0, n * 4), I: n < 65536 ? new Uint16Array(this.I.subarray(0, this.ni)) : this.I.slice(0, this.ni), box: [x0, y0, z0, x1, y1, z1].map(v => v / 10) };
  }
}

// Flat map layers drawn into the ground buffer: position i16x2, ribbon coords i16x4, kind u8x4
class GroundBuilder {
  constructor(cap = 4096) { this.nv = 0; this.cap = cap; this.P = new Int16Array(cap * 2); this.Q = new Int16Array(cap * 4); this.K = new Uint8Array(cap * 4); this.L = [[], [], []]; }
  v(x, y, al, ac, te, hw, k, f, l, s) {
    if (this.nv >= this.cap) { this.cap *= 2; for (const [n, m] of [['P', 2], ['Q', 4], ['K', 4]]) { const a = new this[n].constructor(this.cap * m); a.set(this[n]); this[n] = a; } }
    const n = this.nv++; this.P[n * 2] = x * 20; this.P[n * 2 + 1] = y * 20; const q = n * 4, c = v => Math.max(-32000, Math.min(32000, v));
    this.Q[q] = c(al * 10); this.Q[q + 1] = c(ac * 50); this.Q[q + 2] = c(te * 10); this.Q[q + 3] = c(hw * 50);
    this.K[q] = k; this.K[q + 1] = f; this.K[q + 2] = l; this.K[q + 3] = s; return n;
  }
  ribbon(layer, pts, hw, k, f, lanes, ta, tb, inner, caps) {
    const n = pts.length, I = this.L[layer]; let tot = 0; for (let i = 1; i < n; i++) tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let s = 0, pa = -1;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(n - 1, i + 1)];
      let ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; const ul = Math.hypot(ux, uy), vl = Math.hypot(vx, vy);
      if (ul) { ux /= ul; uy /= ul; } if (vl) { vx /= vl; vy /= vl; } if (!ul) { ux = vx; uy = vy; } if (!vl) { vx = ux; vy = uy; }
      let tx = ux + vx, ty = uy + vy; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl; const m = hw / Math.max(.45, tx * ux + ty * uy);
      s += ul; const al = s - ta, te = tot - s - tb;
      const l = this.v(b[0] - ty * m, b[1] + tx * m, al, hw, te, inner, k, f, lanes, 0), r = this.v(b[0] + ty * m, b[1] - tx * m, al, -hw, te, inner, k, f, lanes, 0);
      if (pa >= 0) I.push(pa, pa + 1, l, l, pa + 1, r); pa = l;
    }
    if (caps) for (const [e, o] of [[pts[0], pts[1]], [pts[n - 1], pts[n - 2]]]) {
      const an = Math.atan2(e[1] - o[1], e[0] - o[0]), c0 = this.v(e[0], e[1], -99, 0, -99, inner, k, f | 128, lanes, 0); let p = -1;
      for (let j = 0; j <= 6; j++) { const t = an - 1.5708 + j / 6 * 3.14159, q = this.v(e[0] + Math.cos(t) * hw, e[1] + Math.sin(t) * hw, -99, hw, -99, inner, k, f | 128, lanes, 0); if (p >= 0) I.push(c0, p, q); p = q; }
    }
  }
  done() {
    const n = this.nv, big = n >= 65536, A = big ? Uint32Array : Uint16Array;
    return { P: this.P.slice(0, n * 2), Q: this.Q.slice(0, n * 4), K: this.K.slice(0, n * 4), L: this.L.map(l => new A(l)) };
  }
}
