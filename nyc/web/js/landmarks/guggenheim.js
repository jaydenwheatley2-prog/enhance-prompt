// Solomon R. Guggenheim Museum, Frank Lloyd Wright, 1959, with the Gwathmey Siegel annexe of 1992.
// u runs north along Fifth Avenue, v points west to the avenue and the park. The spiral is a real helix: see spiral().
const WHITE = [224, 219, 208],
  SHADE = [120, 116, 109],
  LIT = [76, 66, 49],
  DARK = [52, 50, 47],
  TAU = Math.PI * 2;
// the great rotunda: centre, foot of the spiral, its top, radius at the top, rise per turn, spread per metre
const RO = { u: -9.8, v: 0.3, y0: 8.5, y1: 26.8, r: 19.5, p: 3.9, g: 0.213, a: -0.35, slot: 0.86 };
// the monitor at the north end
const MO = [20, 3.6];
const SITE = [[31.8, -14.2], [31.8, 15.8], [4.5, 15.6], [-12, 19.4], [-27.1, 19.4], [-27.1, 8], [-29.1, 1], [-29.1, -15.6]],
  SITE_R = [0, 3, 16, 26, 7.9, 12, 12, 0],
  BACK = [[-17.7, -15.7], [-17.7, -19.1], [1.6, -19.1], [1.6, -14.2]],
  ANNEXE = [[7.7, -39.7], [32.8, -39.7], [32.8, -14.25], [17, -14.25], [17, -18.8], [7.7, -18.8]];

landmark({
  name: 'Guggenheim Museum',
  at: [3470.2, 8106.3],
  yaw: 1.06,
  clear: [
    [[3478.2, 8081.4], [3487.6, 8098.4], [3483.4, 8100.8], [3498.2, 8127.2], [3471.6, 8141.6], [3457.6, 8115.6], [3443, 8099], [3443, 8093], [3454, 8081], [3469.4, 8073]],
    [[3520.8, 8115.6], [3498.6, 8128], [3490.8, 8114.2], [3490.4, 8103.8], [3507.2, 8094.4]],
  ],
  top: 41.5,
  look: 13,
  range: 1200,
  build(L) {
    base(L);
    entrance(L);
    spiral(L, 84, true);
    dome(L);
    monitor(L);
    annexe(L);
    pavement(L);
  },
  far(L) {
    white(L);
    const S = trace(SITE, SITE_R, 3);
    course(L, S, [[0, -1], [4.3, -1], [4.3, 0], [8.8, 0.35]]);
    L.flat([...S.map((s) => [s[0], s[1]]), ...BACK], 8.6, 'same');
    spiral(L, 20, false);
    L.flat(L.ring(RO.u, RO.v, 19.2, 20), RO.y1 - 0.4, 'same');
    L.mat('metal', [168, 180, 184], { flood: 1 }).dome(RO.u, RO.v, 9.3, RO.y1, 2.9, 12, 2);
    white(L);
    L.cyl(...MO, 10.6, 11.7, 13.9, 14, 11.1);
    L.cyl(...MO, 9.4, 16.6, 18, 6, 9.7);
    L.mat('glow', LIT).cyl(...MO, 8.4, 8.6, 16.6, 8, 8.4, false);
    L.mat('stone', [205, 196, 178]).prism(ANNEXE, 0, 41, { roof: [150, 146, 138] });
  },
});

function white(L) {
  return L.mat('steel', WHITE, { flood: 0.34 });
}
// Round the corners of a line of points. Gives stations [u, v, nu, nv]: a place and the way out of the building there.
function trace(P, R, n = 9, closed = false) {
  const out = [],
    m = P.length,
    r = (i) => (Array.isArray(R) ? R[i] : R),
    dir = (a, b) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
  for (let i = 0; i < m; i++) {
    const q = P[i];
    if (!closed && (i === 0 || i === m - 1)) {
      const d = i ? dir(P[i - 1], q) : dir(q, P[1]);
      out.push([...q, d[1], -d[0]]);
      continue;
    }
    const a = dir(P[(i + m - 1) % m], q),
      b = dir(q, P[(i + 1) % m]),
      t = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]),
      k = Math.sign(t) || 1,
      cut = r(i) * Math.tan(Math.abs(t) / 2),
      s = [q[0] - a[0] * cut, q[1] - a[1] * cut],
      c = [s[0] - a[1] * k * r(i), s[1] + a[0] * k * r(i)],
      steps = Math.max(1, Math.round((n * Math.abs(t)) / 1.57));
    for (let j = 0; j <= steps; j++) {
      const g = (t * j) / steps,
        nu = a[1] * Math.cos(g) + a[0] * Math.sin(g),
        nv = -a[0] * Math.cos(g) + a[1] * Math.sin(g);
      out.push([c[0] + nu * k * r(i), c[1] + nv * k * r(i), nu, nv]);
    }
  }
  if (closed) out.push(out[0].slice());
  return out;
}
// Walls that follow such a line, shaded round. rows: [[height, distance outwards], ...]
function course(L, S, rows) {
  const B = L.B;
  for (let r = 0; r + 1 < rows.length; r++) {
    const [y0, d0] = rows[r],
      [y1, d1] = rows[r + 1],
      l = Math.hypot(y1 - y0, d1 - d0) || 1,
      h = (y1 - y0) / l,
      ny = (d0 - d1) / l;
    B.grow(S.length * 2, S.length * 6);
    let w = 0;
    const s = B.nv;
    B.base = Math.max(0, y0);
    B.top = y1;
    S.forEach(([u, v, nu, nv], i) => {
      if (i) w += Math.hypot(u - S[i - 1][0], v - S[i - 1][1]);
      const n = L.p([nu * h, nv * h, ny]);
      B.v(...L.p([u + nu * d0, v + nv * d0, y0]), w, ...n);
      B.v(...L.p([u + nu * d1, v + nv * d1, y1]), w, ...n);
      if (i) {
        const k = s + i * 2;
        B.tri(k - 2, k, k + 1);
        B.tri(k - 2, k + 1, k - 1);
      }
    });
  }
  return L;
}
const shifted = (S, d) => S.map(([u, v, a, b]) => [u + a * d, v + b * d]);
// the station w metres along the line
function along(S, w) {
  for (let i = 1; i < S.length; i++) {
    const a = S[i - 1],
      b = S[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (w <= l || i === S.length - 1) {
      const t = l ? w / l : 0,
        q = a.map((x, k) => x + (b[k] - x) * t),
        m = Math.hypot(q[2], q[3]);
      return [q[0], q[1], q[2] / m, q[3] / m];
    }
    w -= l;
  }
}
const lengthOf = (S) => S.reduce((t, b, i) => (i ? t + Math.hypot(b[0] - S[i - 1][0], b[1] - S[i - 1][1]) : 0), 0);
const ease = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));

// The spiral. One dark slot winds up the drum, rising p metres a turn, and the wall between one turn of the slot and the next
// is the white band. w is the angle climbed since the slot left the roof of the base.
function spiral(L, seg, full) {
  const { u, v, y0, y1, r, p, g, a, slot } = RO,
    end = TAU * 3.8,
    at = (w) => y0 + (p * w) / TAU,
    lip = (y) => r - (y1 - y) * g,
    open = (w) => ease(w / 0.5) * ease((end - w) / 0.6),
    // corners of the section at angle w, from the lip under the slot to the lip of the band above it
    cutAt = (w) => {
      const s = at(w),
        o = open(w),
        R = lip(s),
        lo = [R - 0.34 * o, s + slot * o],
        out = [[R, s - 0.07], [R - 0.07 * o, s], [R - 0.95 * o, s + 0.05 * o], [R - 0.85 * o, s + slot * o], lo];
      if (w + TAU <= end) out.push([lip(s + p), s + p - 0.07], [lip(s + p), s + p - 0.07]);
      else {
        const m = Math.min(s + p, y1 - 0.4),
          line = lo[0] + ((lip(y1) - lo[0]) * (m - lo[1])) / (y1 - lo[1]),
          k = ease((w + TAU - end) / 1.6);
        out.push([lip(m) + (line - lip(m)) * k, m], [lip(y1), y1]);
      }
      return out;
    },
    // the first turn below the slot, growing out of the roof
    foot = (w) => [[lip(y0), y0 - 0.1], [lip(at(w)), at(w) - 0.07]],
    strip = (f, i, from, to) => {
      const B = L.B,
        n = Math.max(1, Math.ceil(((to - from) / TAU) * seg - 0.01)),
        e = 0.01;
      B.grow((n + 1) * 2, n * 6);
      const s0 = B.nv;
      B.base = 0;
      B.top = y1;
      for (let k = 0; k <= n; k++) {
        const w = from + ((to - from) * k) / n,
          c = Math.cos(w + a),
          z = Math.sin(w + a),
          q = f(w),
          b = f(Math.max(from, w - e)),
          d = f(Math.min(to, w + e)),
          h = Math.min(to, w + e) - Math.max(from, w - e),
          [A, C] = [q[i], q[i + 1]],
          // slopes of radius and height along the turn, then the cross product with the section
          dr = (d[i][0] - b[i][0] + d[i + 1][0] - b[i + 1][0]) / (2 * h),
          dy = (d[i][1] - b[i][1] + d[i + 1][1] - b[i + 1][1]) / (2 * h),
          R = (A[0] + C[0]) / 2;
        let er = C[0] - A[0],
          ey = C[1] - A[1];
        if (Math.hypot(er, ey) < 0.004) [er, ey] = [i === 1 ? -1 : i === 3 ? 1 : 0, i === 1 || i === 3 ? 0 : 1];
        // in the frame out / round / up: along = (dr, R, dy), section = (er, 0, ey)
        const nr = R * ey,
          nt = dy * er - dr * ey,
          ny = -R * er,
          l = Math.hypot(nr, nt, ny) || 1,
          N = L.p([(nr * c - nt * z) / l, (nr * z + nt * c) / l, ny / l]);
        B.v(...L.p([u + c * A[0], v + z * A[0], A[1]]), w * 18, ...N);
        B.v(...L.p([u + c * C[0], v + z * C[0], C[1]]), w * 18, ...N);
        if (k) {
          const o = s0 + k * 2;
          B.tri(o - 2, o, o + 1);
          B.tri(o - 2, o + 1, o - 1);
        }
      }
    };
  white(L);
  strip(foot, 0, 0, TAU);
  strip(cutAt, 4, 0, end - TAU);
  strip(cutAt, 4, end - TAU + 0.0001, end);
  strip(cutAt, 5, end - TAU + 0.0001, end);
  if (full) strip(cutAt, 0, 0, end);
  L.mat('concrete', SHADE, { flood: 0.3 });
  strip(cutAt, 1, 0, end);
  strip(cutAt, 3, 0, end);
  L.mat('glow', LIT);
  strip(cutAt, 2, 0, end);
  if (!full) return;
  // aluminium bars across the strip window
  L.mat('metal', [150, 148, 142]);
  for (let w = 0.55; w < end - 0.6; w += TAU / 60) {
    const q = cutAt(w),
      e = 0.035 / q[2][0],
      P = (t, [R, y]) => [u + Math.cos(t + a) * (R + 0.04), v + Math.sin(t + a) * (R + 0.04), y];
    L.quad(P(w - e, q[2]), P(w + e, q[2]), P(w + e, q[3]), P(w - e, q[3]));
  }
}

// roof of the rotunda, and the glass dome under six hairpin ribs, which make twelve legs
function dome(L) {
  const { u, v, y1: Y } = RO,
    ro = 9.4,
    rise = 3,
    R = (ro * ro + rise * rise) / (2 * rise),
    h = (r) => Y + 0.25 + Math.sqrt(R * R - r * r) - (R - rise);
  white(L).lathe(u, v, [[Y, 19.5], [Y + 0.05, 19.4], [Y + 0.05, 18.95], [Y - 0.75, 18.9]], 84);
  L.mat('concrete', [196, 191, 181], { flood: 0.1 }).lathe(u, v, [[Y - 0.75, 18.9], [Y - 0.55, 17.3]], 64);
  L.lathe(u, v, [[Y - 0.45, 16.1], [Y - 0.2, 10.4]], 64);
  // ring of skylights over the top ramp
  L.mat('metal', [120, 132, 138], { flood: 0.9 }).lathe(u, v, [[Y - 0.55, 17.3], [Y - 0.25, 17.2], [Y - 0.2, 16.2], [Y - 0.45, 16.1]], 64);
  L.mat('metal', [176, 174, 168]);
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * TAU,
      e = [-Math.sin(t) * 0.05, Math.cos(t) * 0.05],
      q = (r, s, y) => [u + Math.cos(t) * r + e[0] * s, v + Math.sin(t) * r + e[1] * s, y];
    L.quad(q(17.22, -1, Y - 0.2), q(17.22, 1, Y - 0.2), q(16.2, 1, Y - 0.15), q(16.2, -1, Y - 0.15));
  }
  white(L).lathe(u, v, [[Y - 0.2, 10.4], [Y + 0.3, 10.3], [Y + 0.38, 10.15], [Y + 0.38, 9.5], [Y + 0.2, 9.4]], 60);
  const cap = [];
  for (let i = 0; i <= 7; i++) cap.push([h(ro * (1 - i / 7)), ro * (1 - i / 7)]);
  L.mat('metal', [176, 188, 190], { flood: 1 }).lathe(u, v, cap, 48);
  // thin glazing bars: rings and spokes lying on the glass
  L.mat('metal', [205, 204, 198], { flood: 0.4 });
  for (const r of [2.6, 4.6, 6.6, 8.2])
    L.lathe(u, v, [[h(r + 0.05) + 0.04, r + 0.05], [h(r - 0.05) + 0.04, r - 0.05]], 48);
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * TAU,
      q = (r, s) => [u + Math.cos(t) * r - Math.sin(t) * s, v + Math.sin(t) * r + Math.cos(t) * s, h(r) + 0.05],
      from = i % 2 ? 4.6 : 2.6;
    for (let k = 0; k < 4; k++) {
      const a = 9.4 + ((from - 9.4) * k) / 4,
        b = 9.4 + ((from - 9.4) * (k + 1)) / 4;
      L.quad(q(a, -0.035), q(a, 0.035), q(b, 0.035), q(b, -0.035));
    }
  }
  white(L);
  for (let j = 0; j < 6; j++) {
    const m = (j / 6) * TAU + 0.26,
      leg = (s) =>
        [14.6, 12.4, 10.2, 8.4, 6.4, 4.4, 2.6].map((r, i) => {
          const t = m + s * 0.2618;
          return [u + Math.cos(t) * r, v + Math.sin(t) * r, [Y - 0.4, Y + 0.35, Y + 0.95][i] ?? h(r) + 0.42];
        }),
      A = leg(-1),
      B = leg(1);
    for (const P of [A, B]) for (let i = 0; i + 1 < P.length; i++) L.beam(P[i], P[i + 1], 0.2);
    L.beam(A[6], B[6], 0.2);
  }
  L.bead(u, v, Y + 3.4);
}

// the long base band, the wall below it and the roof on top
function base(L) {
  const S = trace(SITE, SITE_R, 10),
    roof = [...shifted(S, -0.05), ...BACK];
  white(L);
  course(L, S, [[4.3, -0.02], [4.38, 0.05], [8.72, 0.36], [8.8, 0.28], [8.8, -0.1], [8.42, -0.12]]);
  L.flat([...shifted(S, 0), ...BACK], 4.3, 'same', true);
  L.mat('concrete', [186, 181, 170], { flood: 0.12 }).flat(roof, 8.45, 'same');
  // plain wall along the lot lines at the back
  white(L);
  const b = [[-29.1, -15.6], ...BACK, [31.8, -14.2]];
  for (let i = 0; i + 1 < b.length; i++) L.quad([...b[i], -1], [...b[i + 1], -1], [...b[i + 1], 8.8], [...b[i], 8.8]);
  // a drain line of shadow under the coping
  L.mat('concrete', SHADE);
  course(L, S, [[8.5, 0.365], [8.53, 0.37]]);

  // ground floor under the rotunda: a curved wall with portholes, from the entrance round the corner and along 88th Street
  const G = trace([[-4.6, 7], [-4.6, 15.4], [-12, 17.4], [-25.1, 17.4], [-25.1, 7.6], [-28.5, 0.6], [-28.5, -15.6]], [0, 1.6, 20, 6, 12, 12, 0], 10);
  white(L);
  course(L, G, [[-1.2, 0.1], [0.32, 0.1], [0.4, 0], [4.32, 0]]);
  const len = lengthOf(G);
  for (let w = 13.2; w < len - 1.5; w += 2.45) if (Math.abs(w - len + 6) > 1.7) porthole(L, along(G, w), 1.75, 0.52);
  // staff door on 88th Street
  const d = along(G, len - 6);
  pane(L, d, 1.9, L.ground(d[0] - 0.6, d[1]) + 0.05, 2.5, [58, 48, 34], 0.13);

  // planters below the band, with shrubs
  const bed = trace([[-7.2, 18.35], [-13, 19.3], [-26.5, 19.3], [-26.5, 8.4]], [0, 24, 7.6, 0], 10),
    inner = bed.map(([a, c, x, y]) => [a - x * 1.15, c - y * 1.15]);
  white(L);
  course(L, bed, [[-1.2, -0.05], [0.68, 0.05], [0.72, 0], [0.72, -0.18], [0.5, -0.2]]);
  for (const e of [bed[0], bed[bed.length - 1]]) {
    const k = e === bed[0] ? 1 : -1,
      f = [e[0] - e[2] * 1.2, e[1] - e[3] * 1.2],
      g = [e[0] + e[2] * 0.03, e[1] + e[3] * 0.03];
    k > 0 ? L.quad([...f, -1.2], [...g, -1.2], [...g, 0.72], [...f, 0.72]) : L.quad([...g, -1.2], [...f, -1.2], [...f, 0.72], [...g, 0.72]);
  }
  L.mat('concrete', [70, 58, 44]).flat([...shifted(bed, -0.18), ...inner.slice().reverse()], 0.52, 'same');
  const bl = lengthOf(bed);
  for (let w = 0.7, i = 0; w < bl - 0.4; w += 0.72, i++) {
    const q = along(bed, w),
      s = 0.34 + ((i * 7) % 5) * 0.035;
    L.mat('concrete', [[60, 84, 44], [74, 96, 50], [50, 74, 44]][i % 3]);
    shrub(L, q[0] - q[2] * 0.68, q[1] - q[3] * 0.68, 0.5, s, i);
  }

  // the name
  const name = 'THE SOLOMON R. GUGGENHEIM MUSEUM',
    size = 1,
    step = 0.93,
    first = lengthOf(trace(SITE.slice(0, 2).concat([[4.5, 15.7]]), [0, 3, 0], 10)) - 5.6;
  L.mat('metal', DARK);
  [...name].forEach((ch, i) => {
    if (ch === ' ') return;
    const w = first + i * step,
      q = along(S, w),
      k = 0.21 + 0.04;
    L.text(ch, [q[0] + q[2] * k, q[1] + q[3] * k, 5.45], Math.atan2(q[2], -q[3]), size, 0.034);
  });
}
function shrub(L, u, v, y, r, i) {
  L.lathe(u, v, [[y - 0.1, r * 0.8], [y + r * 0.5, r * 1.05], [y + r * 1.15, r * 0.75], [y + r * 1.5, 0.02]], 6, { arc: [i, i + TAU] });
}
// a round window with a rim, set on a wall at a station
function porthole(L, [u, v, nu, nv], y, r) {
  const n = 18,
    q = (i, s, d) => {
      const t = (i / n) * TAU;
      return [u + nu * d - nv * Math.cos(t) * s, v + nv * d + nu * Math.cos(t) * s, y + Math.sin(t) * s];
    };
  L.mat('concrete', SHADE, { flood: 0.3 });
  for (let i = 0; i < n; i++) L.quad(q(i, r + 0.11, 0.1), q(i + 1, r + 0.11, 0.1), q(i + 1, r, 0.06), q(i, r, 0.06));
  white(L);
  for (let i = 0; i < n; i++) L.quad(q(i, r + 0.14, -0.04), q(i + 1, r + 0.14, -0.04), q(i + 1, r + 0.11, 0.1), q(i, r + 0.11, 0.1));
  L.mat('glow', LIT);
  for (let i = 0; i < n; i++) L.tri([u + nu * 0.06, v + nv * 0.06, y], q(i, r, 0.06), q(i + 1, r, 0.06));
}
// flat lit glass on a wall at a station
function pane(L, [u, v, nu, nv], w, y0, y1, rgb, d) {
  const h = w / 2,
    a = [u + nu * d + nv * h, v + nv * d - nu * h],
    b = [u + nu * d - nv * h, v + nv * d + nu * h];
  L.mat('glow', rgb).quad([...a, y0], [...b, y0], [...b, y1], [...a, y1]);
}
// floor-to-ceiling glass from a to b with upright bars and a transom
function glazing(L, a, b, y0, y1, bay, rail) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round(l / bay)),
    du = (b[0] - a[0]) / l,
    dv = (b[1] - a[1]) / l,
    P = (t, d = 0.05) => [a[0] + du * t + dv * d, a[1] + dv * t - du * d];
  L.mat('glow', LIT).quad([...a, y0], [...b, y0], [...b, y1], [...a, y1]);
  L.mat('metal', [112, 104, 92]);
  for (let i = 0; i <= n; i++) L.beam([...P((l * i) / n), y0], [...P((l * i) / n), y1], 0.045);
  for (const y of [y0 + 0.06, ...(rail ? [rail] : []), y1 - 0.06]) L.beam([...P(0), y], [...P(l), y], 0.05);
}

// the loggia between the two rounds, the shop below the monitor and the 89th Street side
function entrance(L) {
  const A = [30.3, -14.2],
    Y = 4.3;
  // 89th Street: plain wall, portholes, then glass round the corner
  white(L);
  L.quad([30.3, -14.2, -1.2], [30.3, 2, -1.2], [30.3, 2, Y], [30.3, -14.2, Y]);
  for (let v = -11.6; v < 1; v += 2.45) porthole(L, [30.3, v, 1, 0], 1.75, 0.52);
  const F = [[30.3, 2], [30.3, 11.6], [27.6, 14.2], [12, 14.2], [10.4, 12.4], [10.4, 7.4], [-4.6, 7.4]];
  for (let i = 0; i + 1 < F.length; i++) glazing(L, F[i], F[i + 1], 0.02, Y, 1.55, 2.6);
  white(L);
  L.prism([[30.36, 2], [30.36, 11.63], [27.62, 14.26], [12, 14.26], [10.35, 12.42], [10.35, 7.46], [-4.6, 7.46], [-4.6, 7], [29, 7], [29, 2]], -1.2, 0.05, { roof: 'same' });
  // floor of the loggia and round columns that carry the band
  L.mat('concrete', [172, 166, 154]).prism([[30.9, 7], [30.9, 13], [28.6, 15.1], [-4.6, 15.4], [-4.6, 7]], -1.2, 0.03, { roof: 'same' });
  white(L);
  for (const q of [[29.6, 13.7], [23.6, 15], [17.6, 15], [11.6, 15], [5.6, 14.6], [0, 15.2]])
    L.lathe(q[0], q[1], [[-1, 0.34], [3.7, 0.3], [4.05, 0.42], [4.32, 0.62]], 14);
  // bronze doors with circles in them
  L.mat('metal', [126, 96, 58], { flood: 0.25 });
  for (let i = 0; i < 6; i++) {
    const u = 8.4 - i * 2.2;
    for (const y of [0.55, 1.35, 2.15]) hoop(L, [u, 7.54, y], 0.37, 0.045);
    L.beam([u - 1, 7.52, 0], [u - 1, 7.52, 2.6], 0.07);
  }
  // round lamps in the soffit, and their light on the pavement
  L.mat('glow', [255, 214, 150]);
  for (const [u, v] of [[8, 11], [4, 11], [0, 11], [8, 14], [4, 14], [0, 14], [-7, 18.2], [-11, 18.6], [-15, 18.6], [-19, 18.6], [14, 14.9], [20, 14.9], [26, 14.9]])
    L.lathe(u, v, [[4.24, 0.02], [4.24, 0.2], [4.3, 0.22]], 10);
  L.light(4, 13, 11, [1, 0.8, 0.52]).light(22, 17, 10, [0.8, 0.62, 0.38]).light(-16, 20.5, 11, [0.62, 0.52, 0.36]).light(-29.5, 4, 9, [0.5, 0.4, 0.26]);
  L.bead(4, 15, 4).bead(-16, 20, 4);
}
// a flat ring stood on edge, facing the avenue
function hoop(L, [u, v, y], r, w, n = 14) {
  for (let i = 0; i < n; i++) {
    const q = (k, s) => [u - Math.cos((k / n) * TAU) * s, v, y + Math.sin((k / n) * TAU) * s];
    L.quad(q(i, r), q(i + 1, r), q(i + 1, r - w), q(i, r - w));
  }
}

// The monitor: a round drum, then a hexagonal one, each of glass under a wide white rim
function monitor(L) {
  const [u, v] = MO,
    hex = (r, c, n) => trace(L.ring(u, v, r, 6, Math.PI / 6), c, n, true),
    round = trace(L.ring(u, v, 11.05, 6, Math.PI / 6), 8.2, 12, true),
    top = hex(11, 3.2, 9),
    glass = (r, k, y0, y1, bars) => {
      const P = L.ring(u, v, r, k, Math.PI / k);
      for (let i = 0; i < k; i++) glazing(L, P[i], P[(i + 1) % k], y0, y1, bars, y0 + 2.2);
    };
  glass(8.7, 12, 8.45, 11.9, 1.15);
  white(L);
  course(L, round, [[11.85, -0.05], [11.92, 0.03], [14.05, 0.42], [14.12, 0.34], [14.12, -0.05], [13.75, -0.08]]);
  L.flat(shifted(round, 0), 11.85, 'same', true);
  L.mat('concrete', [186, 181, 170], { flood: 0.12 }).flat(shifted(round, -0.02), 13.78, 'same');
  glass(7.9, 6, 13.78, 17.05, 1.15);
  white(L);
  course(L, top, [[17, -0.8], [17.08, -0.7], [18.35, -0.3], [18.42, -0.36], [18.42, -0.75], [18.15, -0.78]]);
  L.flat(shifted(top, -0.75), 17, 'same', true);
  L.mat('concrete', [186, 181, 170], { flood: 0.12 }).flat(shifted(top, -0.74), 18.18, 'same');
  // slim posts at the corners of the terrace
  white(L);
  for (const q of L.ring(u, v, 9.2, 6, Math.PI / 6)) L.lathe(...q, [[13.75, 0.2], [17.05, 0.24]], 10);
  // hexagonal roof light
  const a = L.ring(u, v, 4.6, 6, Math.PI / 6),
    b = L.ring(u, v, 1.1, 6, Math.PI / 6);
  L.prism(a, 18.1, 18.7, { roof: false });
  L.mat('metal', [176, 188, 190], { flood: 1 }).loft(a, 18.7, b, 20, { roof: 'same' });
  white(L);
  for (let i = 0; i < 6; i++) L.beam([...a[i], 18.72], [...b[i], 20.02], 0.09);
  // lift and stair shaft behind, where both rounds meet the annexe
  const S = trace([[2.2, -13.9], [10.6, -13.9], [10.6, -6.6], [2.2, -6.6]], 3.4, 8, true);
  course(L, S, [[8.4, 0], [23.4, 0], [23.5, -0.1]]);
  L.flat(shifted(S, -0.1), 23.5, 'same');
}

// the limestone slab of 1992: a plain wall ruled into squares
function annexe(L) {
  const H = 41,
    P = ANNEXE,
    lime = [206, 197, 179];
  L.mat('stone', lime, { flood: 0.06 });
  L.prism(P, -1, H, { roof: false });
  L.flat(P, H - 0.9, [150, 146, 138]);
  const rows = 13,
    h = H / rows;
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      du = (b[0] - a[0]) / l,
      dv = (b[1] - a[1]) / l,
      n = Math.max(1, Math.round(l / h)),
      q = (t, y, d) => [a[0] + du * t + dv * d, a[1] + dv * t - du * d, y],
      bar = (t0, t1, y0, y1, d = 0.04) => L.quad(q(t0, y0, d), q(t1, y0, d), q(t1, y1, d), q(t0, y1, d)),
      m = l / n;
    // open joints between the squares, and hairlines between the stones inside them
    L.mat('stone', [128, 121, 107]);
    for (let k = 1; k < n; k++) bar(k * m - 0.055, k * m + 0.055, 0, H);
    for (let k = 1; k < rows; k++) bar(0, l, k * h - 0.055, k * h + 0.055, 0.045);
    L.mat('stone', [178, 169, 152]);
    for (let k = 0; k < n; k++) bar((k + 0.5) * m - 0.02, (k + 0.5) * m + 0.02, 0, H, 0.03);
    for (let k = 0; k < rows; k++) bar(0, l, (k + 0.5) * h - 0.02, (k + 0.5) * h + 0.02, 0.035);
    // office windows: whole squares of glass at the north and south ends and on the back
    const col = { 0: [1, 3, 5, 6], 1: [0, 3, 7], 5: [1, 4] }[i] || [];
    for (const k of col)
      for (let f = 3; f < rows - 1; f++) {
        if (k >= n) continue;
        const x0 = k * m + 0.35,
          x1 = (k + 1) * m - 0.35,
          s = (f * 5 + k * 3 + i) % 7;
        L.mat('glow', s < 3 ? [104, 84, 54] : s < 5 ? [60, 52, 40] : [34, 38, 42]);
        bar(x0, x1, f * h + 0.35, (f + 1) * h - 0.35, 0.06);
        L.mat('metal', [92, 90, 86]);
        bar((x0 + x1) / 2 - 0.04, (x0 + x1) / 2 + 0.04, f * h + 0.35, (f + 1) * h - 0.35, 0.09);
      }
    L.mat('stone', lime);
    L.quad(q(l, H - 0.9, -0.45), q(0, H - 0.9, -0.45), q(0, H, -0.45), q(l, H, -0.45));
    L.quad(q(0, H, 0), q(l, H, 0), q(l, H, -0.45), q(0, H, -0.45));
  }
  L.mat('metal', [148, 147, 143]);
  L.box(20.5, -30.5, 13, 9, H - 0.9, H + 2.2);
  L.cyl(12.5, -24, 1.5, H - 0.9, H + 1.6, 12);
}

// circles inlaid in the pavement, and round planters by the door
function pavement(L) {
  const ringAt = (u, v, r, w = 0.055) => {
    const n = 20,
      q = (i, s) => {
        const a = u + Math.cos((i / n) * TAU) * s,
          b = v + Math.sin((i / n) * TAU) * s;
        return [a, b, L.ground(a, b) + 0.035];
      };
    for (let i = 0; i < n; i++) L.quad(q(i, r), q(i + 1, r), q(i + 1, r - w), q(i, r - w));
  };
  L.mat('metal', [104, 94, 78]);
  for (let i = 0; i < 17; i++) {
    const u = 29.5 - i * 3.5;
    for (const [d, r] of [[21.2, 1.5], [18.4, 0.75]]) {
      if (d < 20 && u < -4) continue;
      ringAt(u, d, r);
      ringAt(u, d, r * 0.55);
    }
  }
  for (const [u, v] of [[10.6, 17.6], [-3, 18.9]]) {
    const g = Math.min(L.ground(u, v), L.ground(u + 1, v), L.ground(u - 1, v));
    white(L).lathe(u, v, [[g - 0.3, 0.78], [g + 0.1, 0.8], [g + 0.62, 1.05], [g + 0.7, 1.05], [g + 0.7, 0.9], [g + 0.5, 0.88]], 24);
    L.mat('concrete', [70, 58, 44]).flat(L.ring(u, v, 0.9, 12), g + 0.55, 'same');
    for (let i = 0; i < 6; i++) {
      L.mat('concrete', [[60, 84, 44], [74, 96, 50], [50, 74, 44]][i % 3]);
      shrub(L, u + Math.cos(i * 1.257) * (i < 5 ? 0.5 : 0), v + Math.sin(i * 1.257) * (i < 5 ? 0.5 : 0), g + 0.55, i < 5 ? 0.38 : 0.55, i);
    }
  }
}
