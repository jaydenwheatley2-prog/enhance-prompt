// The supertall towers south of Central Park: 432 Park Avenue, 111 West 57th Street, One57, Central Park Tower and
// 220 Central Park South. One landmark with one origin between them. Local u runs east along 57th Street, v north to the park,
// and every number below was read off the map footprints in that frame.
landmark({
  name: "Billionaires' Row",
  at: [1960, 6060],
  yaw: -0.507,
  ground: 15,
  top: 478,
  look: 200,
  range: 2600,
  clear: [
    // 432 Park Avenue
    [[2371.6, 5752], [2357, 5726.6], [2383.2, 5712], [2397.6, 5737.8]],
    // 111 West 57th Street: the lobby, then the tower. Steinway Hall next door stays
    [[1889.8, 6074], [1894, 6072], [1899, 6082], [1908, 6098], [1909, 6108.6], [1903, 6111], [1894, 6096], [1890.9, 6088.6], [1888, 6080]],
    // One57
    [[1746.6, 6148], [1770, 6137], [1791, 6138], [1797, 6147], [1788, 6160], [1776, 6170], [1777, 6192], [1762, 6196], [1754, 6172], [1745, 6156]],
    // Central Park Tower, but not the Art Students League under its cantilever
    [[1588, 6262], [1611, 6240], [1630.4, 6241.6], [1634.6, 6247.6], [1646, 6266], [1643, 6271], [1618, 6294], [1609, 6293]],
    // 220 Central Park South: the tower, then the villa on the park
    [[1600, 6326], [1616, 6311], [1632, 6305], [1643, 6311], [1645, 6323], [1640, 6338], [1628, 6338], [1612, 6341]],
    [[1654, 6336], [1672, 6331], [1682, 6343], [1662, 6356], [1655, 6345]],
  ],
  build(L) {
    park432(L);
    steinway(L);
    one57(L);
    centralPark(L);
    south220(L);
  },
  far(L) {
    park432(L);
    steinway(L);
    one57(L);
    centralPark(L);
    south220(L);
  },
});

const rc = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
// level of the pavement round a tower, a little under its lowest corner
const footOf = (L, poly) => Math.max(0, Math.min(...poly.map((p) => L.ground(...p))) - 0.3);
// a wall face from a to b with its own floor count base and top
function face(L, a, b, y0, y1, base, top, len) {
  L.B.base = base;
  L.B.top = top;
  L.quad([...a, y0], [...b, y0], [...b, y1], [...a, y1], len);
}
// upright blade standing out from a wall. (dx, dy) runs along the wall, left to right from outside
function blade(L, u, v, dx, dy, w, d, y0, y1, tip = 0) {
  const p = [u - (dx * w) / 2, v - (dy * w) / 2],
    q = [u + (dx * w) / 2, v + (dy * w) / 2],
    P = [p[0] + dy * d, p[1] - dx * d],
    Q = [q[0] + dy * d, q[1] - dx * d];
  L.quad([...P, y0], [...Q, y0], [...Q, y1], [...P, y1]);
  L.quad([...p, y0], [...P, y0], [...P, y1], [...p, y1]);
  L.quad([...Q, y0], [...q, y0], [...q, y1], [...Q, y1]);
  if (!tip) return L.quad([...P, y1], [...Q, y1], [...q, y1], [...p, y1]);
  // a feathered end: the blade dies back into the wall
  L.quad([...P, y1], [...Q, y1], [...q, y1 + tip], [...p, y1 + tip]);
  L.tri([...p, y1], [...P, y1], [...p, y1 + tip]);
  return L.tri([...Q, y1], [...q, y1], [...q, y1 + tip]);
}
// blades all round a counter-clockwise polygon
function fins(L, poly, y0, y1, pitch, w, d) {
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / pitch)),
      dx = (b[0] - a[0]) / l,
      dy = (b[1] - a[1]) / l;
    for (let k = 0; k < n; k++) blade(L, a[0] + (dx * l * k) / n, a[1] + (dy * l * k) / n, dx, dy, w, d, y0, y1);
  });
}
// a lit lobby front with a canopy over the pavement. a to b runs left to right from outside
function lobby(L, a, b, y, h, metal) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    dx = (b[0] - a[0]) / l,
    dy = (b[1] - a[1]) / l,
    out = (p, d) => [p[0] + dy * d, p[1] - dx * d],
    m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  L.mat('glow', [104, 80, 48]);
  L.quad([...out(a, 0.12), y], [...out(b, 0.12), y], [...out(b, 0.12), y + h], [...out(a, 0.12), y + h]);
  L.mat('metal', metal);
  const n = Math.max(2, Math.round(l / 2.2));
  for (let k = 0; k <= n; k++) blade(L, a[0] + (dx * l * k) / n, a[1] + (dy * l * k) / n, dx, dy, 0.14, 0.3, y, y + h);
  const c = out(m, 1.6);
  L.box(c[0], c[1], l + 0.8, 3.2, y + h, y + h + 0.35, Math.atan2(dy, dx), true);
  L.light(...out(m, 3), 11, [1, 0.8, 0.52]);
}

// ---- 432 Park Avenue: a square tube of white concrete, 90 rows of 4.7 m, six square windows a side
function park432(L) {
  const cu = 524.05, cv = -83.9, h = 14.25, F = 4.7, W = 1.6, rows = 90, pitch = (2 * h - W) / 6, e = h - W / 2,
    white = [222, 220, 212],
    open = [18, 32, 46, 60, 74, 88], // each of these rows and the next is an unglazed wind break
    isOpen = (r) => open.includes(r) || open.includes(r - 1),
    side = [
      (t, d) => [cu + t, cv - h - d],
      (t, d) => [cu + h + d, cv + t],
      (t, d) => [cu - t, cv + h + d],
      (t, d) => [cu - h - d, cv - t],
    ],
    sq = (r) => rc(cu - r, cv - r, cu + r, cv + r),
    lo = (r) => (r ? r * F + 0.99 : 0), // the opening in row r
    hi = (r) => r * F + 3.99;
  if (L.far) {
    let y = 0;
    for (const r of open) {
      L.facade('industrial', [205, 203, 196], { seed: 90 });
      side.forEach((s) => face(L, s(-h, 0), s(h, 0), y, lo(r), 0, 426, 25.2));
      L.mat('concrete', white);
      L.flat(sq(h), lo(r), 'same');
      y = hi(r + 1);
      L.flat(sq(h), y, 'same', true);
      for (const s of side) {
        L.prism(L.rect(...s(-e, -W / 2), W, W), lo(r), y, { roof: false });
        for (const t of [-pitch, pitch]) {
          L.quad([...s(t - 1.2, 0), lo(r)], [...s(t + 1.2, 0), lo(r)], [...s(t + 1.2, 0), y], [...s(t - 1.2, 0), y]);
          L.quad([...s(t + 1.2, -W), lo(r)], [...s(t - 1.2, -W), lo(r)], [...s(t - 1.2, -W), y], [...s(t + 1.2, -W), y]);
        }
      }
      L.mat('concrete', [190, 188, 180], { flood: 0.9 });
      L.prism(L.rect(cu, cv, 9, 9), lo(r), y, { roof: false });
    }
    L.mat('concrete', white);
    L.prism(sq(h), y, 425.5, { roof: 'same' });
  } else {
    // glass, set back behind the grid. The cells of this wall style are 4.7 m high too, so its windows sit in the openings
    let r0 = 0;
    open.forEach((r, i) => {
      L.facade('industrial', [52, 57, 62], { seed: 90 + i * 20 });
      side.forEach((s) => face(L, s(-e, -0.75), s(e, -0.75), lo(r0), lo(r), 0, 426, 25.2));
      r0 = r + 2;
    });
    L.mat('concrete', white);
    for (const s of side) {
      for (let k = 1; k < 6; k++) {
        const t = -e + k * pitch, a = t - W / 2, b = t + W / 2;
        L.quad([...s(a, 0), 0], [...s(b, 0), 0], [...s(b, 0), 425.5], [...s(a, 0), 425.5]);
        L.quad([...s(a, -1.5), 0], [...s(a, 0), 0], [...s(a, 0), 425.5], [...s(a, -1.5), 425.5]);
        L.quad([...s(b, 0), 0], [...s(b, -1.5), 0], [...s(b, -1.5), 425.5], [...s(b, 0), 425.5]);
        for (const r of open) L.quad([...s(b, -1.5), lo(r)], [...s(a, -1.5), lo(r)], [...s(a, -1.5), hi(r + 1)], [...s(b, -1.5), hi(r + 1)]);
      }
      L.box(...s(-e, -W / 2), W, W, 0, 425.5);
      for (let r = 1; r <= rows; r++) {
        const y0 = hi(r - 1), y1 = r === rows ? 425.5 : lo(r), d = isOpen(r - 1) || isOpen(r) ? -1.5 : -0.75;
        L.quad([...s(-e, 0), y0], [...s(e, 0), y0], [...s(e, 0), y1], [...s(-e, 0), y1]);
        L.quad([...s(-e, d), y0], [...s(e, d), y0], [...s(e, 0), y0], [...s(-e, 0), y0]);
        L.quad([...s(-e, 0), y1], [...s(e, 0), y1], [...s(e, d), y1], [...s(-e, d), y1]);
        if (d < -1) L.quad([...s(e, d), y0], [...s(-e, d), y0], [...s(-e, d), y1], [...s(e, d), y1]);
      }
    }
    // wind breaks: floor, ceiling and the round core, with work lights left on at night
    for (const r of open) {
      L.mat('concrete', [205, 203, 196], { flood: 0.8 });
      L.flat(sq(h - 0.2), lo(r), 'same');
      L.flat(sq(h - 0.2), hi(r + 1), 'same', true);
      L.mat('concrete', [190, 188, 180], { flood: 1 });
      L.cyl(cu, cv, 4.8, lo(r), hi(r + 1), 16, 4.8, false);
    }
    L.mat('concrete', white);
    L.flat(sq(h - 0.2), 425.45, 'same');
    L.mat('metal', [120, 122, 124]);
    L.box(cu, cv, 9, 9, 425.4, 426);
    L.mat('concrete', white);
    L.foot(sq(h));
    lobby(L, side[0](-6.4, 0), side[0](6.4, 0), 0.1, 4, [150, 150, 148]);
  }
  // the low wing that wraps the west and north sides
  const wing = [[500.1, -98.2], [509.7, -98.2], [509.7, -69.7], [538.2, -69.7], [538.2, -54.6], [500.1, -54.6]];
  L.facade('modern', [214, 210, 202], { seed: 33 });
  L.prism(wing, 0, 29, { base: 0, roof: [150, 148, 142] });
  if (L.far) return;
  L.foot(wing);
  L.mat('concrete', white);
  fins(L, wing, 0, 30, 4.7, 0.9, 0.35);
}

// ---- 111 West 57th Street: 18 m wide, 435 m tall. Thirteen slices, each set further back from 57th Street and taller
function steinway(L) {
  const u0 = -80.2, u1 = -62.1, top = 435,
    v = [-7.7, -5.9, -4.2, -2.5, -0.8, 0.95, 2.7, 4.45, 6.15, 7.85, 9.55, 11.25, 12.95, 17.2],
    H = [200, 248, 283, 308, 328, 343, 358, 373, 383, 393, 405, 417, top],
    y = footOf(L, rc(u0, v[0], u1, 17.2)),
    n = H.length,
    bronze = [150, 116, 78],
    glass = [138, 128, 112];
  const cream = (h) => L.mat('concrete', [218, 206, 184], { flood: Math.max(0, Math.min(0.5, (h - 215) / 400)) });
  L.facade('glass', glass, { seed: 60 });
  for (let i = 0; i < n; i++) {
    L.B.seed = 60 + i * 13;
    face(L, [u0, v[i]], [u1, v[i]], i ? H[i - 1] : y, H[i], y, top);
  }
  L.B.seed = 88;
  face(L, [u1, v[n]], [u0, v[n]], y, top, y, top);
  L.facade('metal', bronze, { seed: 23 });
  for (let i = 0; i < n; i++) {
    L.B.seed = 23 + i * 7;
    face(L, [u1, v[i]], [u1, v[i + 1]], y, H[i], y, top);
    face(L, [u0, v[i + 1]], [u0, v[i]], y, H[i], y, top);
    L.flat(rc(u0, v[i], u1, v[i + 1]), H[i], [96, 84, 70]);
  }
  if (L.far) {
    // broad terracotta bands stand in for the pilasters
    for (let i = 0; i < n; i += 2) {
      cream(H[i]);
      blade(L, u1, v[i] + 0.5, 0, 1, 1, 0.4, y, H[i]);
      blade(L, u0, v[i] + 0.5, 0, -1, 1, 0.4, y, H[i]);
    }
  } else {
    const E = (t, w, d, a, b, tip) => blade(L, u1, t, 0, 1, w, d, a, b, tip),
      Wt = (t, w, d, a, b, tip) => blade(L, u0, t, 0, -1, w, d, a, b, tip);
    // terracotta pilasters: each runs to the foot of a setback and feathers out just above it
    const pil = v.slice(1, n).map((t, i) => [t, H[i]]);
    pil.push([v[0] + 0.35, H[0] - 3], [14.4, top], [15.8, top], [17.2 - 0.35, top]);
    for (const [t, h] of pil)
      for (const f of [E, Wt]) {
        let a = y;
        for (const b of [240, 267, 293, 320, 347, 373, 400, 999]) {
          if (a >= h) break;
          const c = Math.min(b, h);
          cream(c);
          f(t, 0.72, 0.38, a, c, c === h ? (h === top ? 2.4 : 3.5) : 0);
          a = c;
        }
      }
    // bronze filigree between them, and up the bare corner of each setback
    L.mat('metal', bronze);
    for (let i = 0; i < n; i++)
      for (const f of [E, Wt]) {
        const m = (v[i] + v[i + 1]) / 2;
        for (const o of i === n - 1 ? [] : [-0.36, 0.36]) f(m + o, 0.09, 0.26, y, H[i] + 0.8, 0);
        if (i) f(v[i] + 0.14, 0.28, 0.2, H[i - 1] + 2, H[i] + 1, 0);
      }
    // mullions on the glass fronts
    for (let k = 0; k <= 9; k++) {
      const u = u0 + ((u1 - u0) * k) / 9;
      blade(L, u, v[n], -1, 0, k % 3 ? 0.14 : 0.34, 0.22, y, top + 1.2);
      for (let i = 0; i < n; i++) blade(L, u, v[i], 1, 0, k % 3 ? 0.14 : 0.34, 0.22, i ? H[i - 1] : y, H[i] + 1.1);
    }
    // glass guards and a line of light at each setback, brighter towards the crown
    for (let i = 0; i < n; i++) {
      L.mat('metal', bronze);
      L.box((u0 + u1) / 2, v[i] + 0.1, u1 - u0, 0.12, H[i] + 0.9, H[i] + 1.1);
      if (i < 4) continue;
      L.mat('glow', i > 9 ? [150, 118, 74] : [104, 80, 48]);
      L.box((u0 + u1) / 2, v[i + 1] - 0.12, u1 - u0 - 1, 0.1, H[i] + 0.15, H[i] + 0.4);
    }
    L.mat('metal', bronze);
    for (let k = 0; k <= 6; k++) L.box(u0 + 0.3 + ((u1 - u0 - 0.6) * k) / 6, 15.4, 0.3, 3, top, top + 3);
    L.box((u0 + u1) / 2, 15.4, u1 - u0 - 0.6, 0.35, top + 2.2, top + 2.8);
  }
  // glass lobby pavilion on 57th Street, beside Steinway Hall
  const b = rc(-76, -25.2, -62, -7.8);
  L.facade('glass', [92, 88, 82], { seed: 150 });
  L.prism(b, y, y + 29, { base: y });
  if (L.far) return;
  L.mat('metal', bronze);
  fins(L, b, y, y + 30, 2.35, 0.2, 0.3);
  lobby(L, [-74.5, -25.2], [-63.5, -25.2], L.ground(-69, -26) + 0.02, 5, bronze);
}

// ---- One57: blue striped glass that falls towards 57th Street in curved steps
function one57(L) {
  const X = [-235.9, -215.2, -206.5, -193.6, -184.7],
    y = footOf(L, rc(-240.9, -25.4, X[4], 36)),
    m = L.far ? 2 : 7,
    pale = [158, 186, 208], mid = [92, 136, 178], deep = [44, 78, 122];
  // quarter curve that leaves (v0, y0) upright and arrives level at (v1, y1)
  const arc = (v0, a, v1, b) =>
    Array.from({ length: m + 1 }, (_, i) => {
      const t = ((i / m) * Math.PI) / 2;
      return [v0 + (v1 - v0) * (1 - Math.cos(t)), a + (b - a) * Math.sin(t)];
    });
  const wide = L.far ? 6.5 : 1.62;
  // one stripe: dark or mid blue glass with floors in it, or a plain pale one that runs unbroken up the wall and over the curve
  const stripe = (k, seed) => {
    const i = [0, 1, 2, 0, 1, 0, 2, 1, 0, 2, 0][(k + 1100) % 11];
    if (i === 2 && !L.far) L.mat('metal', pale);
    else L.facade('glass', [deep, mid, pale][i], { seed: (seed + (k & 63) * 11) & 255 });
    L.B.base = y;
    L.B.top = 306;
  };
  // walls and roof of one step: s = [[v, y], ...] is its top, from the south edge to the north edge
  const step = (a, b, s, seed) => {
    const n = Math.max(1, Math.round((b - a) / wide)),
      v0 = s[0][0], v1 = s[s.length - 1][0],
      q = [[v0, y], ...s, [v1, y]];
    for (let i = 0; i < n; i++) {
      const p = a + ((b - a) * i) / n, r = a + ((b - a) * (i + 1)) / n, k = Math.round(p / wide);
      for (let j = 0; j + 1 < q.length; j++) {
        const [va, ya] = q[j], [vb, yb] = q[j + 1];
        if (Math.abs(yb - ya) < Math.abs(vb - va) * 0.45) L.mat('metal', [118, 134, 148]);
        else stripe(k, seed);
        L.quad([p, va, ya], [r, va, ya], [r, vb, yb], [p, vb, yb], r - p);
      }
    }
    // east and west walls, striped the same way
    const at = (v) => {
      for (let j = 0; j + 1 < s.length; j++) if (v <= s[j + 1][0] + 1e-6) {
        const w = s[j + 1][0] - s[j][0];
        return w < 1e-6 ? s[j + 1][1] : s[j][1] + ((s[j + 1][1] - s[j][1]) * (v - s[j][0])) / w;
      }
      return s[s.length - 1][1];
    };
    const c = Math.max(1, Math.round((v1 - v0) / wide)), V = [];
    for (let i = 0; i <= c; i++) V.push(v0 + ((v1 - v0) * i) / c);
    for (let i = 0; i < c; i++) {
      const f = V[i], g = V[i + 1], k = Math.round(f / wide) + 9;
      stripe(k, seed + 3);
      L.quad([b, f, y], [b, g, y], [b, g, at(g)], [b, f, at(f)], g - f);
      L.quad([a, g, y], [a, f, y], [a, f, at(f)], [a, g, at(g)], g - f);
    }
  };
  const drop = (v0, a, v1, b) => arc(v1, b, v0, a).reverse();
  step(X[0], X[1], [...arc(-14.8, 280, -3.2, 299), ...drop(15.5, 306, 20.3, 276)], 5);
  step(X[1], X[2], arc(-14.8, 280, -3.2, 299), 40);
  step(-220.8, X[2], arc(-18.2, 217, -14.8, 227), 70);
  step(X[2], X[3], [...arc(-18.2, 217, -14.8, 227), ...drop(-6.5, 230, -2.9, 216)], 71);
  step(X[0], -209.5, [...arc(-21.9, 85, -18.2, 95), [-14.8, 95.4]], 100);
  step(-209.5, X[3], arc(-21.9, 108, -18.2, 120), 120);
  step(X[3], X[4], [...arc(-21.9, 108, -18.2, 120), ...drop(-6.5, 125, -2.9, 111)], 121);
  step(X[0], -223.2, arc(-25.4, y + 37, -21.9, y + 43), 150);
  step(-223.2, X[4], arc(-25.4, y + 27, -21.9, y + 33), 160);
  // podium on 58th Street and the low link to the east
  L.facade('glass', mid, { seed: 180 });
  L.prism([[-240.9, 5.1], [-235.9, 5.1], [-235.9, 20.3], [-215.2, 20.3], [-215.2, 36], [-240.9, 36]], y, y + 28, { base: y });
  L.prism(rc(X[1], -3.1, X[4], 3.1), y, y + 28, { base: y });
  if (L.far) return;
  lobby(L, [-216, -25.4], [-204, -25.4], L.ground(-210, -26.5) + 0.02, 6, [180, 196, 208]);
  L.mat('metal', [112, 138, 160]);
  L.box(-225.5, 6, 9, 7, 300, 305);
}

// ---- Central Park Tower: glass and satin steel, 472 m, stepping east over the Art Students League from 89 m up
function centralPark(L) {
  const a = -404.9, b = -374.2, k = -382.6, s = -1.4, t = 28.1,
    low = [[-442.2, -10.4], [-428.2, -10.4], [-428.2, -24], [k, -24], [k, 30.7], [-442.2, 30.7]],
    y = footOf(L, low),
    glass = [160, 176, 190],
    steel = [232, 236, 240],
    // plan of each stage, from the street to the crown
    stage = [
      [y, 89, rc(a, -9.7, k, t)],
      [89, 127, [[a, -9.7], [k, -9.7], [k, s], [b, s], [b, t], [a, t]]],
      [127, 237, rc(a, s, b, t)],
      [237, 332, [[-401.8, s], [b, s], [b, 25.4], [k, 25.4], [k, t], [-402, t], [-402, 24.3], [a, 24.3], [a, 3.2], [-401.8, 3.2]]],
      [332, 342, [[-401.8, s], [b, s], [b, 23.3], [k, 23.3], [k, t], [-400.3, t], [-400.3, 23.3], [a, 23.3], [a, 3.2], [-401.8, 3.2]]],
      [342, 433, [[-401.8, s], [-379, s], [-379, 6], [b, 6], [b, 23.3], [k, 23.3], [k, t], [-400.3, t], [-400.3, 23.3], [a, 23.3], [a, 3.2], [-401.8, 3.2]]],
      [433, 470, [[-401.8, s], [k, s], [k, t], [-400.3, t], [-400.3, 23.3], [a, 23.3], [a, 3.2], [-401.8, 3.2]]],
    ];
  for (const [i, [y0, y1, P]] of stage.entries()) {
    L.facade('glass', glass, { seed: 200 + i });
    L.prism(P, y0, y1, { base: y, top: 472, roof: [120, 124, 128] });
    if (L.far) continue;
    L.mat('metal', steel, { flood: i === 6 ? 0.3 : 0 });
    fins(L, P, i ? y0 : y + 44, y1 + (i === 6 ? 2 : 0.9), 1.55, 0.36, 0.3);
  }
  // the shoulder to the west
  const w = rc(-424.2, 15.9, a, t - 0.05);
  L.facade('glass', glass, { seed: 210 });
  L.prism(w, y, 163, { base: y, roof: [120, 124, 128] });
  // underside of the cantilever
  L.mat('metal', [168, 172, 176], { flood: 0.12 });
  L.flat(rc(k, s, b, t), 89, 'same', true);
  // the department store at the foot
  L.facade('glass', [172, 190, 200], { seed: 220 });
  L.prism(low, y, y + 43, { base: y, roof: [120, 122, 120] });
  L.prism(rc(-442.2, 30.7, -382.8, 35.6), y, y + 22, { base: y });
  if (L.far) return;
  L.mat('metal', steel);
  fins(L, w, y + 43, 163.9, 1.55, 0.36, 0.3);
  fins(L, [[-442.2, 30.7], [-442.2, -10.4]], y, y + 43.5, 3, 0.2, 0.3);
  // steel belts at the plant floors
  for (const [h, P] of [[89, stage[1][2]], [237, stage[2][2]], [332, stage[3][2]], [433, stage[5][2]]]) {
    L.mat('metal', [190, 195, 200], { flood: 0.25 });
    L.B.base = 0;
    band(L, P, h - 3.2, h + 0.4, 0.2);
  }
  // rippling glass wall over 57th Street
  const N = 26, x0 = -428.2, z = (i) => -24.7 + 0.5 * Math.sin(i * 1.05) + 0.25 * Math.sin(i * 0.47 + 1);
  L.facade('glass', [186, 204, 212], { seed: 221 });
  const p = (i) => [x0 + ((k - x0) * i) / N, i === 0 || i === N ? -24 : z(i)];
  for (let i = 0; i < N; i++) face(L, p(i), p(i + 1), y + 5.6, y + 42, y, y + 43);
  L.mat('metal', steel);
  for (const h of [y + 5.2, y + 42]) L.box((x0 + k) / 2, -24.6, k - x0, 1.4, h, h + 0.5, 0, true);
  lobby(L, [-426, -24], [-385, -24], L.ground(-405, -26) + 0.02, 5, steel);
  lobby(L, [-396, 35.6], [-408, 35.6], L.ground(-402, 37) + 0.02, 5, steel);
  // roof plant behind the screen
  L.mat('metal', [150, 154, 158]);
  L.box(-392.2, 11.5, 6.4, 11, 470, 471.8);
}
// a flat belt standing proud of a counter-clockwise polygon
function band(L, P, y0, y1, d) {
  const n = P.length,
    Q = P.map((p, i) => {
      const a = P[(i + n - 1) % n], b = P[(i + 1) % n],
        l0 = Math.hypot(p[0] - a[0], p[1] - a[1]), l1 = Math.hypot(b[0] - p[0], b[1] - p[1]);
      return [p[0] + d * ((p[1] - a[1]) / l0 + (b[1] - p[1]) / l1), p[1] - d * ((p[0] - a[0]) / l0 + (b[0] - p[0]) / l1)];
    });
  L.prism(Q, y0, y1, { roof: false });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    L.quad([...Q[i], y1], [...Q[j], y1], [...P[j], y1], [...P[i], y1]);
    L.quad([...P[i], y0], [...P[j], y0], [...Q[j], y0], [...Q[i], y0]);
  }
}

// ---- 220 Central Park South: limestone, 290 m, with a stepped crown, and the villa in front of it on the park
function south220(L) {
  const stone = [208, 202, 189], trim = [224, 218, 205],
    a = -442.7, b = -404.1, s = 58.1, t = 75.5,
    y = footOf(L, [[a, 54], [b, 54], [-382.7, 115.2], [-405.2, 115.2], [a, 84]]),
    top = 290,
    tower = [
      [y, 259, rc(a, s, b, t)],
      [259, 274, [[-438.1, s], [-408.7, s], [-408.7, 62.4], [b, 62.4], [b, 69.7], [-408.7, 69.7], [-408.7, 74.6], [-413.5, 74.6], [-413.5, t], [-433.4, t], [-433.4, 74.6], [-438.1, 74.6], [-438.1, 69.7], [a, 69.7], [a, 62.4], [-438.1, 62.4]]],
      [274, 285, [[-438.1, s], [-408.7, s], [-408.7, 74.6], [-413.5, 74.6], [-413.5, t], [-433.4, t], [-433.4, 74.6], [-438.1, 74.6]]],
      [285, 290, [[-433.4, s], [-413.5, s], [-413.5, 62.4], [-408.7, 62.4], [-408.7, 69.7], [-413.5, 69.7], [-413.5, t], [-433.4, t], [-433.4, 69.7], [-438.1, 69.7], [-438.1, 62.4], [-433.4, 62.4]]],
    ],
    villa = [
      [y, y + 25, rc(-405.2, 91.9, -382.7, 115.2)],
      [y + 25, y + 43, rc(-405.2, 91.9, -382.7, 110.6)],
      [y + 43, y + 52, rc(-405.2, 99, -382.7, 110.6)],
      [y + 52, y + 63, rc(-405.2, 99, -382.7, 108.4)],
      [y + 63, y + 72, rc(-405.2, 99, -382.7, 106.3)],
      [y + 72, y + 78, rc(-403.4, 99, -384.4, 104.6)],
      [y + 78, y + 84, rc(-397, 99, -386.3, 102.8)],
    ];
  const deco = (seed) => L.facade('deco', stone, { seed });
  for (const [i, [y0, y1, P]] of tower.entries()) {
    deco(120 + i);
    L.prism(P, y0, y1, { base: y, top, roof: [168, 162, 150] });
    if (L.far) continue;
    L.mat('stone', trim, { flood: i ? 0.22 : 0.1 });
    band(L, P, y1 - 0.8, y1 + 0.9, 0.45);
  }
  deco(126);
  L.prism(rc(b, 58.2, -399.7, 71.7), y, 165, { base: y, top, roof: [168, 162, 150] });
  for (const [i, [y0, y1, P]] of villa.entries()) {
    deco(130 + i);
    L.prism(P, y0, y1, { base: y, top: y + 84, roof: [168, 162, 150] });
    if (L.far) continue;
    L.mat('stone', trim);
    band(L, P, y1 - 0.5, y1 + 0.9, 0.35);
  }
  // low wing on 58th Street and the entrance court between tower and villa
  deco(140);
  L.prism(rc(-442.6, 54, b, s), y, y + 12, { base: y });
  if (L.far) return;
  L.mat('stone', trim);
  L.prism([[a, t], [-400.1, t], [-400.1, 91.9], [-405.1, 91.9], [-405.1, 84.3], [a, 84.3]], y, y + 4.4, { roof: [150, 146, 136] });
  // bays: glazed shafts between stone piers on the long fronts, one broad bay in the middle and one each side
  const bays = [[-423.4, 9, 285], [-436, 4.6, 255], [-410.8, 4.6, 255]];
  for (const [u, w, h] of bays)
    for (const n of [0, 1]) {
      const v = n ? t : s, o = n ? 1 : -1, A = [u - w / 2, v], B = [u + w / 2, v], c = Math.min(1.1, w * 0.2),
        // splayed bay, counter-clockwise
        P = n ? [B, [B[0] - c, v + 1], [A[0] + c, v + 1], A] : [A, [A[0] + c, v - 1], [B[0] - c, v - 1], B];
      L.facade('deco', [196, 188, 172], { seed: 150 + n });
      for (let i = 0; i < 3; i++) face(L, P[i], P[i + 1], y + 12, h, y, top);
      L.flat(P, h, [168, 162, 150]);
      L.mat('stone', trim);
      for (let q = y + 12; q < h; q += 41.25) {
        const e = Math.min(q + 0.7, h);
        for (let i = 0; i < 3; i++) {
          const f = (p, d) => [p[0], p[1] + o * d];
          L.quad([...f(P[i], 0.2), q], [...f(P[i + 1], 0.2), q], [...f(P[i + 1], 0.2), e], [...f(P[i], 0.2), e]);
        }
      }
    }
  // string courses round the shaft
  L.mat('stone', trim);
  for (let q = y + 53; q < 250; q += 41.25) band(L, tower[0][2], q, q + 0.6, 0.22);
  // open loggia and lantern that finish the top
  L.mat('stone', trim, { flood: 0.4 });
  for (const [u, v, lu, lv] of [[-423.4, 66.8, 15, 10.5]]) {
    for (let k = 0; k <= 5; k++)
      for (const r of [-1, 1]) L.box(u - lu / 2 + (lu * k) / 5, v + (r * lv) / 2, 0.8, 0.8, 290, 294);
    for (let k = 1; k < 4; k++)
      for (const r of [-1, 1]) L.box(u + (r * lu) / 2, v - lv / 2 + (lv * k) / 4, 0.8, 0.8, 290, 294);
    L.box(u, v, lu + 1.4, lv + 1.4, 294, 294.9, 0, true);
  }
  L.mat('glow', [96, 72, 42]);
  L.box(-423.4, 66.8, 11, 7, 290, 293.6);
  lobby(L, [-419, 54], [-409, 54], L.ground(-413, 52) + 0.02, 4.5, [120, 100, 70]);
  lobby(L, [-390, 115.2], [-398, 115.2], L.ground(-394, 117) + 0.02, 4.5, [120, 100, 70]);
}
