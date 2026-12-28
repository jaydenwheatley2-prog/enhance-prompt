// Flushing Meadows: the Unisphere (1964) in its pool, the New York State Pavilion with its three towers, and
// Arthur Ashe Stadium. Origin: the middle of the pool. u runs along the park's main axis, v to its left (north-west).
const TAU = Math.PI * 2,
  RAD = Math.PI / 180;
const ring16 = (n, x, y, r) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r]);
landmark({
  name: 'Unisphere',
  at: [13084.7, 4053.4],
  yaw: 0.413,
  clear: [ring16(16, 13146.5, 3734, 44), ring16(12, 13098, 3781, 14), ring16(12, 12917.3, 4441, 40)],
  ground: 5.88,
  top: 69,
  look: 22,
  range: 2300,
  build(L) {
    globe(L);
    pool(L);
    pavilion(L);
    towers(L);
    stadium(L);
  },
  far(L) {
    farGlobe(L);
    farPavilion(L);
    farStadium(L);
  },
});

// ---------- small tools ----------
const mix = (a, b, t) => a + (b - a) * t;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
// a bent flat bar through points P. nrm(i): the way its broad face looks. w, d: half width and half thickness (numbers or functions of i)
function strap(L, P, nrm, w, d, closed) {
  const n = P.length,
    at = (f, i) => (typeof f === 'function' ? f(i) : f),
    C = P.map((p, i) => {
      const a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)],
        b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)],
        t = unit(add(b, a, -1)),
        s = unit(cross(t, nrm(i))),
        N = cross(s, t),
        W = at(w, i),
        D = at(d, i);
      return [add(add(p, s, W), N, D), add(add(p, s, -W), N, D), add(add(p, s, -W), N, -D), add(add(p, s, W), N, -D)];
    });
  for (let i = 0; i + (closed ? 0 : 1) < n; i++) {
    const a = C[i],
      b = C[(i + 1) % n];
    for (let k = 0; k < 4; k++) L.quad(a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]);
  }
}
// a wall seen from inside the polygon (corners counter-clockwise)
function wallIn(L, poly, y0, y1) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.05) L.quad([...b, y0], [...a, y0], [...a, y1], [...b, y1]);
  }
}
// the surface between two rings with equal corners, inner ring P at yp and outer ring R at yr, seen from above (or below)
function band(L, P, yp, R, yr, below) {
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    if (below) L.quad([...P[i], yp], [...P[j], yp], [...R[j], yr], [...R[i], yr]);
    else L.quad([...R[i], yr], [...R[j], yr], [...P[j], yp], [...P[i], yp]);
  }
}

// ---------- the globe ----------
const GY = 24.4, // height of the centre: 42.7 m to the top of a globe 36.6 m across
  GR = 18.3,
  FACE = -78; // the longitude that looks down the main axis
const TS = Math.sin(23.5 * RAD),
  TC = Math.cos(23.5 * RAD);
// longitude, latitude in degrees to a direction [u, v, y]. East runs counter-clockwise seen from above the north pole, as on Earth
function dir(lon, lat) {
  const a = (lon - FACE) * RAD,
    b = lat * RAD,
    x = Math.cos(b) * Math.cos(a),
    y = Math.cos(b) * Math.sin(a),
    z = Math.sin(b);
  return [x, y * TC + z * TS, -y * TS + z * TC];
}
const on = (d, r) => [d[0] * r, d[1] * r, GY + d[2] * r];
// coast outlines, [longitude, latitude, ...]. Europe and Asia are two lists that share the Urals and the Caucasus
const LAND = {
  northAmerica: [-168, 65.6, -156.5, 71.3, -128, 70, -108, 68, -94, 72, -82, 69, -87, 64.5, -94.5, 59, -82.5, 55, -79.5, 51.3, -77, 57, -78, 62.4, -69, 60.5, -64.8, 59.5, -56, 52.5, -66, 50, -60.5, 46.2, -70.3, 43.2, -75.6, 35.5, -81.3, 31.3, -80.2, 25.2, -83.2, 29.3, -89.5, 30, -97.3, 27.5, -97.6, 21.8, -94.5, 18.2, -90.5, 20.9, -87, 21.4, -88.5, 15.8, -83.3, 15, -81.8, 9, -77.4, 8.6, -83.5, 8.4, -94, 16.2, -105.5, 20, -113.5, 31, -109.6, 23, -117.2, 32.6, -124.3, 40.3, -124, 48.5, -135, 58, -151, 60, -163.5, 55, -158, 58.7, -165.5, 61.5],
  southAmerica: [-77.4, 8.6, -75, 11, -71.8, 12.3, -62, 10.7, -57, 6, -51.5, 4.2, -50, 0.5, -44, -2.6, -39.5, -3, -35.2, -5.3, -35, -8.5, -39, -13, -39.3, -18, -41.5, -22.4, -48.5, -26, -48.8, -28.7, -53.5, -33.8, -58.3, -34.2, -57.4, -37.8, -62, -39, -65, -41.5, -65.8, -47, -69, -51, -65.3, -54.7, -70, -55.3, -74.5, -51, -74.5, -45, -73.3, -39, -71.5, -31, -70.3, -18.4, -76.2, -14, -81.2, -5.5, -80, -2.5, -80, 0.8, -77.3, 4],
  africa: [-5.8, 35.8, 10, 37.3, 11, 34, 15.5, 32.3, 19.5, 30.4, 22, 32.8, 32.4, 31.2, 35.5, 24, 37.3, 20, 39.5, 15.5, 43.3, 11.6, 51.2, 11.8, 49, 7, 46, 2.5, 40.5, -2.5, 39, -6, 40.6, -11, 40.4, -15.5, 35, -20, 35.5, -24, 32.7, -26, 31, -29.5, 27, -33.6, 20, -34.8, 18.3, -33.5, 15, -26.5, 11.8, -17, 13.7, -11.5, 12, -5.5, 8.8, -0.7, 9.6, 4, 4.5, 6.3, -2, 4.8, -7.6, 4.4, -13.2, 9, -17.2, 14.7, -16.3, 20, -13, 27.7, -9.8, 30.5],
  europe: [67, 68.7, 54, 68.5, 44, 66.3, 37, 64.3, 41, 67, 26, 71, 13, 67, 5, 61.5, 6.5, 58.2, 11, 59, 14.3, 55.5, 18.5, 60.5, 24.5, 65.5, 22, 61, 29.5, 60, 22, 57.3, 19.5, 54.5, 11, 54.2, 9.5, 57.5, 8.2, 54, 3.5, 51.5, -4.6, 48.4, -1.5, 43.6, -9.2, 43.2, -9, 37.1, -5.5, 36.2, -0.3, 39, 3.2, 42.8, 8.8, 44.4, 12, 42, 15.8, 38, 18.3, 40, 13.5, 45.6, 19.5, 41.5, 23, 36.6, 24, 40.5, 28.5, 41.6, 30.8, 46.3, 37.5, 45.5, 41.5, 41.8, 48.7, 41.8, 50, 46.8, 59, 53],
  asia: [67, 68.7, 73, 72.5, 104, 77.6, 130, 71.5, 180, 69, 190, 66, 178, 62.3, 163, 59.5, 156.7, 51, 156, 57.5, 142, 59.3, 135.5, 54.7, 140, 49, 130, 42.5, 129.3, 35.3, 126.3, 34.6, 125, 39.6, 118.5, 38.8, 122, 36.9, 119.8, 34.5, 122, 30.5, 117, 23.6, 108.5, 21.6, 109.2, 12, 105, 8.8, 100.5, 13.5, 103.8, 1.4, 98.4, 9, 94.5, 16, 91, 22.5, 80.2, 15.5, 77.5, 8.1, 72.8, 20, 67, 25, 57, 26.9, 48.5, 30, 51.5, 25, 59.8, 22.4, 43.5, 12.7, 34.9, 29, 36, 36.5, 27, 36.8, 29.3, 41, 41.5, 41.8, 48.7, 41.8, 49, 37.6, 53.8, 37, 52.8, 42, 50, 46.8, 59, 53],
  australia: [113.5, -22, 114, -26.5, 115.7, -32, 115.2, -34.3, 118, -35, 123.5, -33.9, 131, -31.5, 135.5, -34.8, 138, -33, 138.5, -35.6, 140.5, -38, 146.3, -39, 150, -37.5, 153, -31.5, 153.4, -26.5, 149.5, -21.5, 146, -18.8, 145.3, -15, 142.5, -10.8, 141.6, -14, 140.5, -17.6, 136, -15.5, 136.8, -12.2, 131, -12, 129.5, -15, 125.8, -14.3, 122.2, -17.8, 118.5, -20.3],
  antarctica: [-57, -63.3, -61.5, -67, -61, -74, -45, -78, -30, -76, -15, -72.5, 0, -70, 15, -69.5, 35, -69, 50, -66.5, 57, -67, 70, -69.5, 80, -67.5, 95, -66.3, 110, -66, 130, -66.2, 142, -66.8, 155, -69.3, 170, -71.5, 165, -77.5, 185, -78.3, 202, -77.5, 215, -75.5, 240, -74, 260, -73.5, 275, -73.2, 286, -73, 292, -69, 294, -66],
};
const ISLES = [
  [-73, 78.3, -60, 82, -32, 83.5, -18, 80, -20, 75, -24, 70.5, -40, 65, -43.5, 60, -51, 63.5, -54, 69.5, -60, 75.8], // Greenland
  [-62, 66.5, -68, 62.8, -78, 64.6, -73, 68, -89, 71, -88, 73.6, -78, 72.8, -68, 70.3], // Baffin
  [-117, 70, -105, 69, -100, 73, -117, 73.5], // Victoria
  [-90, 76.5, -78, 76.5, -65, 81.5, -70, 83, -92, 81.2], // Ellesmere
  [-59.3, 47.8, -52.8, 46.8, -55.5, 51.5], // Newfoundland
  [-84.9, 21.9, -77.5, 19.8, -74.2, 20.2, -80, 23.1], // Cuba
  [-74.3, 18.4, -68.4, 18.4, -69.8, 19.9, -72.8, 19.9], // Hispaniola
  [-5.5, 50, 1.4, 51.2, 0, 54, -2, 57.5, -5, 58.5, -5.5, 56, -3, 54, -4.5, 52], // Britain
  [-10, 52, -6.2, 52.2, -5.8, 54.6, -8, 55.2, -10, 54], // Ireland
  [-22.5, 63.9, -14, 64.8, -16, 66.4, -23, 66.3], // Iceland
  [52, 71, 57, 70.7, 68, 76.8, 60, 76], // Novaya Zemlya
  [11, 79, 17, 76.7, 27, 80], // Svalbard
  [130, 31.3, 131.8, 33.5, 135.8, 33.6, 140.5, 35.3, 141.8, 39.5, 141, 41.3, 139.5, 38.5, 136.5, 36.8, 131, 34.4, 129.7, 33], // Honshu, Kyushu
  [140.2, 41.7, 145.5, 43.4, 141.8, 45.4], // Hokkaido
  [120.5, 18.5, 122.2, 18.3, 121.5, 14.5, 124, 12.8, 120.6, 13.9], // Luzon
  [122, 7, 125.6, 6, 126.5, 8, 125.3, 9.7], // Mindanao
  [95.4, 5.6, 104, -1.5, 106, -5.7, 104, -5.8, 100.5, -1], // Sumatra
  [105.3, -6.7, 114.4, -7.7, 114.4, -8.6, 106.5, -7.4], // Java
  [109, 1.5, 111.5, 2.4, 117, 7, 119, 5, 117.5, 1, 116, -4, 110.3, -2.8], // Borneo
  [119.5, -5.4, 120.4, -3, 123, -1, 125, 1.5, 120, 1, 119, -3], // Sulawesi
  [131, -1, 135, -3.4, 141, -2.6, 147.5, -6, 150.5, -10.5, 146, -8.5, 142.5, -9.2, 138, -8.3, 138, -5.5, 133, -4], // New Guinea
  [172.8, -34.5, 178.4, -37.8, 175.3, -41.6, 173.8, -39.3, 174.7, -37], // New Zealand
  [172.8, -40.6, 174.3, -41.7, 170.6, -45.9, 168.3, -46.6, 166.5, -45.9, 171, -42.5],
  [49.3, -12, 50.4, -15.5, 47.2, -25, 44, -25, 44.4, -16.3], // Madagascar
  [79.8, 8.8, 81.8, 7.5, 80.6, 6], // Sri Lanka
  [144.7, -40.8, 148.2, -40.9, 146.9, -43.6], // Tasmania
];
// high ground, a second layer of plate as on the real thing
const HILLS = [
  [-155, 65, -140, 66, -122, 57, -112, 47, -104, 40, -105, 33, -112, 36, -117, 44, -127, 54, -138, 61, -152, 62.5],
  [-105, 28, -98, 20, -103, 21, -108, 29],
  [-77, 7, -72, 9, -75, 2, -78, -5, -69, -14, -64, -20, -68, -33, -72, -47, -72, -33, -69.5, -19, -76, -11, -79.5, -4],
  [73, 39, 90, 37, 103, 36, 101, 28, 92, 28, 81, 30, 74, 35],
  [70, 42, 82, 45, 96, 51, 112, 56, 112, 53, 98, 47, 84, 42],
  [6, 45, 10, 47.5, 15.5, 47.5, 12, 46.2],
  [36, 14, 41, 12, 41, 7, 36, 5],
  [29, 3, 37, 2, 37, -7, 34, -14, 30, -8],
  [-8, 31.5, 8, 36, 7, 34.6, -5, 31],
  [148, -36.5, 151.5, -31, 151, -26, 148.5, -31],
  [-48, 62, -42, 62, -28, 71, -30, 80, -48, 80, -50, 70],
  [20, -73, 60, -72, 110, -70, 130, -76, 60, -84, 0, -80],
];
// cut an outline into small triangles that follow the sphere. out(a, b, c) gets directions, counter-clockwise from outside
function spread(flat, step, out, edge) {
  const Q = [];
  for (let i = 0; i < flat.length; i += 2) Q.push(dir(flat[i], flat[i + 1]));
  const c = unit(Q.reduce((a, q) => add(a, q), [0, 0, 0])),
    e = unit(cross(Math.abs(c[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], c)),
    f = cross(c, e);
  // equidistant map centred on this land, so that straight cuts stay close to the coast
  const M = Q.flatMap((q) => {
    const x = dot(q, e),
      y = dot(q, f),
      a = Math.acos(Math.min(1, dot(q, c))) / (Math.hypot(x, y) || 1);
    return [x * a, y * a];
  });
  const mid = (a, b) => unit(add(a, b)),
    far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const split = (a, b, c, n) => {
    const l = [far(a, b), far(b, c), far(c, a)],
      k = l.indexOf(Math.max(...l));
    if (l[k] < step || n > 12) return out(a, b, c);
    const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b],
      m = mid(p, q);
    split(p, m, r, n + 1);
    split(m, q, r, n + 1);
  };
  const T = cut(M);
  for (let i = 0; i < T.length; i += 3) {
    const a = Q[T[i]],
      b = Q[T[i + 1]],
      d = Q[T[i + 2]],
      g = add(add(a, b), d);
    dot(cross(add(b, a, -1), add(d, a, -1)), g) > 0 ? split(a, b, d, 0) : split(a, d, b, 0);
  }
  if (!edge) return;
  // the rim, walked so that the land is on the left
  let s = 0;
  for (let i = 0; i < M.length; i += 2) s += M[i] * M[(i + 3) % M.length] - M[(i + 2) % M.length] * M[i + 1];
  const side = (a, b) => {
    if (far(a, b) < step) return edge(a, b);
    const m = mid(a, b);
    side(a, m);
    side(m, b);
  };
  for (let i = 0; i < Q.length; i++) {
    const a = Q[i],
      b = Q[(i + 1) % Q.length];
    s > 0 ? side(a, b) : side(b, a);
  }
}
// a curved plate from radius r0 to r1, smooth on both faces
function plate(L, flat, r0, r1, step, inside = true) {
  const B = L.B,
    face = (a, b, c, r, k) => {
      B.grow(3, 3);
      B.len = 2;
      const i = [a, b, c].map((d, j) => {
        const w = L.p(on(d, r)),
          n = L.p(d);
        return B.v(w[0], w[1], w[2], j, n[0] * k, n[1] * k, n[2] * k);
      });
      k > 0 ? B.tri(i[0], i[1], i[2]) : B.tri(i[0], i[2], i[1]);
    };
  spread(
    flat,
    step,
    (a, b, c) => {
      face(a, b, c, r1, 1);
      if (inside) face(a, b, c, r0, -1);
    },
    inside && ((a, b) => L.quad(on(a, r0), on(b, r0), on(b, r1), on(a, r1))),
  );
}
// the three orbits: [radius, tilt from level, heading of the high side]
const ORBITS = [
  [19.7, 57, 2.5],
  [20.2, 41, 5.2],
  [20.7, 24, 0.6],
];
const orbit = ([r, t, h], n) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU,
      x = Math.cos(a),
      y = Math.sin(a) * Math.cos(t * RAD),
      z = Math.sin(a) * Math.sin(t * RAD);
    return on([y * Math.cos(h) - x * Math.sin(h), y * Math.sin(h) + x * Math.cos(h), z], r);
  });
function globe(L) {
  const STEEL = [206, 212, 218];
  // meridians every 10 degrees, every third one heavier and running to the poles; parallels every 10 degrees
  L.mat('metal', STEEL, { flood: 0.4, tint: 'cool' });
  for (let k = 0; k < 36; k++) {
    const big = k % 3 === 0,
      e = big ? 87 : 70,
      n = big ? 42 : 34,
      D = Array.from({ length: n + 1 }, (_, i) => dir(k * 10, mix(-e, e, i / n)));
    strap(L, D.map((d) => on(d, GR - 0.3)), (i) => D[i], big ? 0.11 : 0.065, big ? 0.13 : 0.07);
  }
  for (let lat = -80; lat <= 80; lat += 10) {
    const n = Math.abs(lat) > 65 ? 30 : 60,
      D = Array.from({ length: n }, (_, i) => dir((i / n) * 360, lat));
    strap(L, D.map((d) => on(d, GR - 0.3)), (i) => D[i], lat ? 0.07 : 0.16, lat ? 0.07 : 0.14, true);
  }
  for (const s of [-1, 1]) {
    const D = Array.from({ length: 12 }, (_, i) => dir(i * 30, s * 87));
    strap(L, D.map((d) => on(d, GR - 0.3)), (i) => D[i], 0.16, 0.16, true);
  }
  L.mat('metal', [240, 243, 246], { flood: 0.6, tint: 'cool' });
  for (const k in LAND) plate(L, LAND[k], GR - 0.14, GR, 0.12);
  for (const p of ISLES) plate(L, p, GR - 0.14, GR, 0.12);
  L.mat('metal', [255, 255, 255], { flood: 0.75, tint: 'cool' });
  for (const p of HILLS) plate(L, p, GR + 0.02, GR + 0.2, 0.12);
  // orbits, with the fine wires that hold them
  L.mat('metal', [226, 230, 236], { flood: 0.65, tint: 'cool' });
  for (const o of ORBITS) {
    const P = orbit(o, 72);
    strap(L, P, (i) => unit(add(P[i], [0, 0, GY], -1)), 0.09, 0.07, true);
    for (let i = 0; i < 72; i += 9) {
      const d = unit(add(P[i], [0, 0, GY], -1));
      L.rod(P[i], on(d, GR - 0.3), 0.03, 3);
    }
  }
  // the base: three slim legs that draw together and open again under the globe
  L.mat('metal', [150, 156, 162], { flood: 0.7, tint: 'cool' });
  const prof = [[5.6, 0], [4.1, 1.1], [2.9, 2.5], [2.2, 4], [2.3, 5.2], [3.3, 6.3], [5.3, 7.05]];
  for (let k = 0; k < 3; k++) {
    const a = 0.52 + (k * TAU) / 3,
      c = Math.cos(a),
      s = Math.sin(a),
      P = prof.map(([r, y]) => [c * r, s * r, y]);
    strap(
      L,
      P,
      (i) => {
        const p = P[Math.max(0, i - 1)],
          q = P[Math.min(6, i + 1)];
        return unit(cross(unit(add(q, p, -1)), [-s, c, 0]));
      },
      (i) => [0.95, 0.75, 0.6, 0.52, 0.5, 0.45, 0.4][i],
      (i) => [0.42, 0.36, 0.3, 0.28, 0.27, 0.24, 0.2][i],
    );
  }
  for (const [r, y, w] of [[5.4, 7.15, 0.2], [2.25, 4.6, 0.22]]) {
    const n = 24;
    strap(L, L.ring(0, 0, r, n).map((q) => [...q, y]), (i) => [Math.cos((i / n) * TAU), Math.sin((i / n) * TAU), 0], w, 0.16, true);
  }
}

// ---------- pool, planting, fountains, floodlights ----------
function pool(L) {
  // coping round the water, 95 m across
  L.mat('stone', [178, 172, 162]);
  L.lathe(0, 0, [[0.42, 46], [-0.5, 46]], 72);
  L.lathe(0, 0, [[0.42, 47.5], [0.42, 46]], 72, { smooth: false });
  L.lathe(0, 0, [[-0.5, 47.5], [0.42, 47.5]], 72);
  // the island under the globe: low wall, hedge, paving round the legs
  L.lathe(0, 0, [[-0.4, 18.3], [0.38, 18.3]], 48);
  L.lathe(0, 0, [[0.38, 18.3], [0.38, 17.6]], 48, { smooth: false });
  L.mat('concrete', [46, 72, 34]);
  L.lathe(0, 0, [[0, 17.5], [0.95, 17.3], [1.15, 16.9], [1.1, 16.2], [0, 15.9]], 40);
  L.lathe(0, 0, [[0, 9.6], [0.75, 9.4], [0.85, 8.4], [0, 8]], 28);
  L.mat('stone', [160, 156, 148]);
  L.cyl(0, 0, 7.4, -0.3, 0.3, 32);
  for (let k = 0; k < 3; k++) {
    const a = 0.52 + (k * TAU) / 3;
    L.box(Math.cos(a) * 5.4, Math.sin(a) * 5.4, 2, 2.6, 0.2, 0.7, a);
  }
  // 48 pairs of jets just inside the edge: a stream going up, strands falling back, a little mist at the top
  const N = 48;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    for (const g of [-0.6, 0.6]) {
      const u = c * 42.5 - s * g,
        v = s * 42.5 + c * g,
        h = 5.2 + 0.5 * Math.sin(i * 2.4 + g * 3),
        x = u - c * 0.55,
        z = v - s * 0.55;
      L.mat('cable', [232, 240, 245], { flood: 0.35, tint: 'cool' });
      L.rod([u, v, -0.1], [u - c * 0.28, v - s * 0.28, h * 0.62], 0.06, 3, 0.075);
      L.rod([u - c * 0.28, v - s * 0.28, h * 0.62], [x, z, h], 0.075, 3, 0.05);
      for (let k = 0; k < 3; k++) {
        const t = a + Math.PI + (k - 1) * 1.1 + 0.3 * Math.sin(i * 5.1 + k),
          q = (r, y) => [x + Math.cos(t) * r, z + Math.sin(t) * r, y];
        L.rod(q(0, h), q(0.42, h * 0.86), 0.05, 3, 0.04);
        L.rod(q(0.42, h * 0.86), q(0.95, 0), 0.04, 3, 0.015);
      }
      L.mat('bars', [205, 214, 220], { flood: 0.15, tint: 'cool' });
      const A = L.ring(x, z, 0.5, 4, a);
      for (let k = 0; k < 4; k++) L.quad([x, z, h * 0.55], [x, z, h * 0.55], [...A[(k + 1) % 4], h * 0.9], [...A[k], h * 0.9], 900);
    }
  }
  // floodlights on the coping, aimed at the globe
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.25) / 24) * TAU,
      c = Math.cos(a),
      s = Math.sin(a),
      P = (r, t, y) => [c * r - s * t, s * r + c * t, y];
    L.mat('concrete', [58, 60, 62]);
    L.box(c * 46.8, s * 46.8, 0.25, 0.44, 0.4, 0.72, a);
    L.mat('glow', [150, 162, 180]);
    L.quad(P(46.66, 0.18, 0.46), P(46.66, -0.18, 0.46), P(46.66, -0.18, 0.68), P(46.66, 0.18, 0.68));
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    L.light(Math.cos(a) * 14, Math.sin(a) * 14, 17, [0.42, 0.47, 0.55]);
    L.light(Math.cos(a + 0.5) * 42, Math.sin(a + 0.5) * 42, 15, [0.22, 0.25, 0.3]);
  }
}

// ---------- New York State Pavilion: the Tent of Tomorrow ----------
const PH = -1.198 - 0.413; // heading of the long axis
const COLS = [-11.2, 15.1, 39.1, 61.2, 80.8, 100.1, 120.9, 144.5, 168.2, 196.1, 221.3, 242, 261.5, 281.2, 301.6, 324]; // from the map outline
const oval = (L, deg, a, b) => {
  const [u, v] = L.local([13146.5, 3734]),
    x = Math.cos(deg * RAD) * a,
    y = Math.sin(deg * RAD) * b;
  return [u + x * Math.cos(PH) - y * Math.sin(PH), v + x * Math.sin(PH) + y * Math.cos(PH)];
};
const ovals = (L, a, b, n) => Array.from({ length: n }, (_, i) => oval(L, (i / n) * 360, a, b));
const PA = 49.3,
  PB = 36.6;
function pavilion(L) {
  const WHITE = [226, 222, 212],
    RED = [186, 48, 40],
    YEL = [222, 176, 78];
  // columns, white with six red stripes
  const n = 18;
  for (const red of [false, true]) {
    L.mat('concrete', red ? RED : WHITE, { flood: 0.45 });
    for (const t of COLS) {
      const [u, v] = oval(L, t, PA, PB),
        P = L.ring(u, v, 1.85, n);
      for (let k = 0; k < n; k++) if ((k % 3 === 0) === red) L.quad([...P[k], -0.3], [...P[(k + 1) % n], -0.3], [...P[(k + 1) % n], 30.5], [...P[k], 30.5]);
      if (!red) L.flat(P, 30.5, 'same');
    }
    // striped wall between the columns, open at the four ends
    COLS.forEach((t, i) => {
      if (i % 4 === 0) return;
      const e = i === 15 ? COLS[0] + 360 : COLS[i + 1],
        a = oval(L, t, PA, PB),
        b = oval(L, e, PA, PB),
        m = 14,
        at = (k) => [mix(a[0], b[0], k / m), mix(a[1], b[1], k / m)];
      for (let k = 0; k < m; k++) {
        if ((k % 2 === 0) !== red) continue;
        const p = at(k),
          q = at(k + 1),
          l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        L.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, l, 0.3, -0.2, 2.6, Math.atan2(q[1] - p[1], q[0] - p[0]));
      }
    });
  }
  // crown: a deep trussed ring round the column heads
  L.mat('metal', YEL, { flood: 0.6 });
  const m = 64,
    ring = (o, y) => ovals(L, PA + o, PB + o, m).map((q) => [...q, y]),
    [ctr0, ctr1] = L.local([13146.5, 3734]),
    out = (P) => (i) => unit([P[i][0] - ctr0, P[i][1] - ctr1, 0]);
  for (const o of [-2.3, 2.3]) {
    const lo = ring(o, 27.4),
      hi = ring(o, 31.6);
    strap(L, lo, out(lo), 0.3, 0.22, true);
    strap(L, hi, out(hi), 0.38, 0.22, true);
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m;
      L.beam(i % 2 ? hi[i] : lo[i], i % 2 ? lo[j] : hi[j], 0.11);
      if (o > 0 && i % 2 === 0) {
        L.beam(lo[i], ring(-o, 27.4)[i], 0.12);
        L.beam(hi[i], ring(-o, 31.6)[i], 0.12);
      }
    }
  }
  // what is left of the cable roof: spokes to a small tension ring hung in the middle
  L.mat('cable', [92, 92, 92]);
  const hub = (y) => ovals(L, 9.5, 7, 24).map((q) => [...q, y]),
    H = [hub(24.6), hub(20.8)];
  for (const P of H) strap(L, P, out(P), 0.2, 0.2, true);
  for (let i = 0; i < 24; i += 2) L.beam(H[0][i], H[1][i], 0.1);
  for (let i = 0; i < 48; i++) {
    if (i % 11 === 4 || i === 30) continue;
    const t = i * 7.5;
    L.rod([...oval(L, t, PA - 2.3, PB - 2.3), 31.5], [...oval(L, t, 9.5, 7), 24.6], 0.06, 3);
    if (i % 5) L.rod([...oval(L, t, PA - 2.3, PB - 2.3), 27.5], [...oval(L, t, 9.5, 7), 20.8], 0.06, 3);
  }
  // terrazzo floor with the map of the state
  L.mat('concrete', [150, 142, 130]);
  L.flat(ovals(L, 47.6, 35, 48), 0.1, 'same');
  L.mat('concrete', [186, 192, 188]);
  const NYS = [-79.76, 42.27, -79.76, 42, -75.35, 42, -74.7, 41.36, -73.95, 40.7, -73.65, 41, -73.5, 42.05, -73.25, 42.75, -73.35, 45, -74.7, 45, -76.3, 44.2, -76.2, 43.55, -79.05, 43.27, -78.9, 42.85],
    LI = [-74, 40.6, -72.5, 40.8, -71.9, 41.05, -72.6, 40.98, -73.7, 40.85],
    place = (f, y) => {
      const P = [];
      for (let i = 0; i < f.length; i += 2) {
        const x = (f[i] + 76.1) * 9.6,
          z = (f[i + 1] - 42.75) * 12.6,
          c = Math.cos(PH),
          s = Math.sin(PH);
        P.push([ctr0 + x * c - z * s, ctr1 + x * s + z * c]);
      }
      L.flat(P, y, 'same');
    };
  place(NYS, 0.16);
  place(LI, 0.16);
  // the two crescent mezzanines, from the map
  const DECKS = [
    [[13117.4, 3744.6], [13118, 3741.8], [13120, 3747.4], [13123.4, 3753], [13128.4, 3757.8], [13134.8, 3761.4], [13141.8, 3763.4], [13148.8, 3763.6], [13155.2, 3762.2], [13161.6, 3759.2], [13158.6, 3763], [13154.4, 3766.6], [13149.2, 3769.2], [13143.4, 3771.2], [13137.2, 3771.8], [13131.8, 3770.8], [13127, 3767.8], [13122.6, 3762.8], [13119.6, 3757.2], [13118, 3750.8]],
    [[13136.6, 3707.6], [13129.6, 3710.4], [13136.8, 3703.4], [13142.8, 3699.8], [13149, 3697.6], [13156, 3697], [13161.8, 3698.6], [13166, 3701.4], [13169.8, 3705.8], [13172.6, 3711], [13174.4, 3716.8], [13175.2, 3723.2], [13174.6, 3729.8], [13172.4, 3723], [13168.6, 3716.8], [13163.8, 3712.2], [13158.2, 3708.8], [13150.8, 3706.4], [13143.2, 3706.2]],
  ];
  for (const D of DECKS) {
    const P = D.map((q) => L.local(q));
    L.mat('concrete', [196, 190, 178], { flood: 0.25 });
    L.prism(P, 4.6, 5.5, { roof: 'same', bottom: true });
    L.prism(P, 5.5, 6.5, { roof: false });
    wallIn(L, area2(P) < 0 ? P.slice().reverse() : P, 5.5, 6.5);
    P.forEach((q, i) => i % 2 && L.cyl(...q, 0.35, 0, 4.6, 8, 0.35, false));
  }
}

// ---------- the three observation towers ----------
const TOWERS = [
  [13092.6, 3776.8, 69, 9.85],
  [13098.8, 3786.2, 46, 9.6],
  [13103.4, 3779, 18, 9.8],
];
function towers(L) {
  for (const [x, n, H, R] of TOWERS) {
    const [u, v] = L.local([x, n]);
    L.mat('concrete', [198, 190, 174], { flood: 0.5 });
    L.lathe(u, v, [[-0.4, 2.3], [H - 9, 2.05]], 20);
    // saucer
    L.lathe(u, v, [[H - 9, 2.05], [H - 7.4, 3.4]], 32);
    L.lathe(u, v, [[H - 7.4, 3.4], [H - 5.6, R - 0.5]], 32);
    L.lathe(u, v, [[H - 5.6, R - 0.5], [H - 5.3, R], [H - 4.1, R]], 32, { smooth: false });
    L.lathe(u, v, [[H - 4.1, R], [H - 4.1, R - 0.25], [H - 5.1, R - 0.25], [H - 5.1, 2.8]], 32, { smooth: false });
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      L.beam([u + c * 2.1, v + s * 2.1, H - 8.6], [u + c * (R - 0.6), v + s * (R - 0.6), H - 5.85], 0.16);
    }
    // the drum on the deck and its round roof
    L.lathe(u, v, [[H - 5.1, 2.8], [H - 1.7, 2.8]], 20);
    L.lathe(u, v, [[H - 1.7, 2.8], [H - 1.2, 6.4], [H - 0.8, 6.4]], 28, { smooth: false });
    L.lathe(u, v, [[H - 0.8, 6.4], [H - 0.3, 3.5], [H, 0]], 28);
    // guide rails of the outside lifts
    L.mat('metal', [150, 146, 136]);
    if (H > 20)
      for (const g of [-0.7, 0.7])
        for (const a of [2.2, 5.3]) {
          const p = [u + Math.cos(a) * 2.45 - Math.sin(a) * g, v + Math.sin(a) * 2.45 + Math.cos(a) * g];
          L.beam([...p, 0], [...p, H - 8.2], 0.09);
        }
    L.mat('metal', [168, 164, 154]);
    const rail = L.ring(u, v, R - 0.12, 32).map((q) => [...q, H - 3.3]);
    strap(L, rail, (i) => unit([rail[i][0] - u, rail[i][1] - v, 0]), 0.05, 0.05, true);
    for (let i = 0; i < 32; i += 2) L.beam([rail[i][0], rail[i][1], H - 4.1], rail[i], 0.04);
    L.mat('glow', [120, 88, 50]);
    L.lathe(u, v, [[H - 2.1, 2.86], [H - 1.8, 2.86]], 20);
    if (H > 20) L.bead(u, v, H + 0.6);
    L.light(u, v, 16, [0.34, 0.28, 0.2]);
  }
}

// ---------- Arthur Ashe Stadium ----------
function octo(L, hu, hv, c) {
  const [u, v] = L.local([12917.3, 4441]);
  return [
    [hu, c - hv],
    [hu, hv - c],
    [hu - c, hv],
    [c - hu, hv],
    [-hu, hv - c],
    [-hu, c - hv],
    [c - hu, -hv],
    [hu - c, -hv],
  ].map(([a, b]) => [u + a, v + b]);
}
function stadium(L) {
  const [cu, cv] = L.local([12917.3, 4441]),
    o8 = (hu, hv, c) => octo(L, hu, hv, c),
    P = (u, v, y) => [cu + u, cv + v, y];
  // court: green surround, blue court, white lines, net
  const lit = { flood: 1, tint: 'cool' };
  L.mat('awning', [70, 112, 88], lit);
  L.flat(o8(13.5, 22.5, 4), 0.05, 'same');
  L.mat('awning', [44, 88, 164], lit);
  L.flat(L.rect(cu, cv, 13.2, 27.6), 0.09, 'same');
  L.mat('awning', [236, 238, 240], lit);
  const line = (u, v, lu, lv) => L.flat(L.rect(cu + u, cv + v, lu, lv), 0.13, 'same');
  for (const s of [-1, 1]) {
    line(s * 5.49, 0, 0.12, 23.77);
    line(s * 4.12, 0, 0.12, 23.77);
    line(0, s * 11.88, 10.97, 0.14);
    line(0, s * 6.4, 8.23, 0.12);
    L.box(cu + s * 6.4, cv, 0.12, 0.12, 0, 1.15);
  }
  line(0, 0, 0.12, 12.8);
  L.box(cu, cv, 12.8, 0.05, 0.96, 1.05);
  L.mat('cable', [40, 44, 48]);
  L.box(cu, cv, 12.8, 0.03, 0.12, 0.96);
  // seats
  const low = (t) => o8(mix(13.5, 33, t), mix(22.5, 42, t), mix(4, 15, t)),
    up = (t) => o8(mix(36, 74, t), mix(45, 74, t), mix(17, 36, t));
  L.mat('awning', [30, 62, 122], { flood: 0.4, tint: 'cool' });
  wallIn(L, low(0), 0, 1.3);
  const tier = (f, n, y0, rise) => {
    for (let i = 0; i < n; i++) {
      L.mat('awning', [36, 72, 138], { flood: 0.4, tint: 'cool' });
      wallIn(L, f(i / n), y0 + i * rise, y0 + (i + 1) * rise);
      L.mat('awning', [54, 98, 178], { flood: 0.4, tint: 'cool' });
      band(L, f(i / n), y0 + (i + 1) * rise, f((i + 1) / n), y0 + (i + 1) * rise);
    }
    // aisles
    L.mat('concrete', [176, 178, 180], { flood: 0.3, tint: 'cool' });
    const A = f(0),
      B = f(1);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8,
        l = Math.hypot(B[j][0] - B[i][0], B[j][1] - B[i][1]),
        k = Math.max(2, Math.round(l / 15));
      for (let q = 0; q <= k; q++) {
        const t = q / k,
          p = (Q) => [mix(Q[i][0], Q[j][0], t), mix(Q[i][1], Q[j][1], t)],
          a = p(A),
          b = p(B),
          e = [((B[j][0] - B[i][0]) / l) * 0.6, ((B[j][1] - B[i][1]) / l) * 0.6];
        if (q === k) continue; // the next side draws this corner
        L.quad(
          [a[0] + e[0], a[1] + e[1], y0 + rise + 0.12],
          [a[0] - e[0], a[1] - e[1], y0 + rise + 0.12],
          [b[0] - e[0], b[1] - e[1], y0 + (n + 1) * rise + 0.12],
          [b[0] + e[0], b[1] + e[1], y0 + (n + 1) * rise + 0.12],
        );
      }
    }
  };
  tier(low, 20, 1.3, 0.42); // to 9.7
  tier(up, 34, 17.6, 0.65); // to 39.7
  // two floors of boxes between the tiers
  L.mat('concrete', [196, 198, 200], { flood: 0.3, tint: 'cool' });
  band(L, o8(33, 42, 15), 9.7, o8(35, 44, 16.4), 9.7);
  for (const y of [13, 16.8]) {
    band(L, o8(33.6, 42.6, 15.4), y, o8(35.2, 44.2, 16.6), y, true);
    wallIn(L, o8(33.6, 42.6, 15.4), y, y + 0.8);
    band(L, o8(33.6, 42.6, 15.4), y + 0.8, o8(36, 45, 17), y + 0.8);
  }
  L.facade('glass', [90, 110, 130]);
  wallIn(L, o8(35, 44, 16.4), 9.7, 13);
  wallIn(L, o8(35, 44, 16.4), 13.8, 16.8);
  // promenade behind the top row, and its parapet
  L.mat('concrete', [170, 172, 174], { flood: 0.2 });
  band(L, up(1), 39.7, o8(79.3, 79.3, 39.6), 39.7);
  wallIn(L, o8(79.2, 79.2, 39.5), 39.7, 41);
  // outside: brick arcade, open decks, steel-blue upper wall leaning out
  const base = o8(76, 76, 38);
  L.mat('brick', [150, 84, 66]);
  L.foot(base);
  for (let i = 0; i < 8; i++) {
    const a = base[i],
      b = base[(i + 1) % 8],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      k = Math.round(l / 9.5);
    L.mat('brick', [150, 84, 66], { flood: 0.25 });
    L.wall(a, b, 0, 8, 1, Array.from({ length: k }, (_, j) => ({ c: ((j + 0.5) * l) / k, w: 6.2, y0: 0.2, y1: 6.4, kind: 'segment', glass: [62, 50, 34] })));
  }
  for (const y of [8, 13.8, 19.6]) {
    L.mat('concrete', [188, 184, 176], { flood: 0.25 });
    L.prism(o8(77.4, 77.4, 38.6), y, y + 0.9, { roof: 'same', bottom: true });
  }
  L.facade('modern', [120, 122, 126]);
  for (const y of [8.9, 14.7, 20.5]) L.prism(o8(71.5, 71.5, 35.5), y, y + 4.9, { roof: false, base: y, top: y + 4.9 });
  L.mat('metal', [186, 190, 194], { flood: 0.25 });
  const post = o8(76.6, 76.6, 38.2);
  for (let i = 0; i < 8; i++) {
    const a = post[i],
      b = post[(i + 1) % 8],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      k = Math.round(l / 9.5),
      r = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let j = 0; j < k; j++) L.box(mix(a[0], b[0], j / k), mix(a[1], b[1], j / k), 0.8, 0.8, 8.9, 25.4, r);
  }
  const WALL = [70, 98, 122];
  L.mat('metal', WALL, { flood: 0.3, tint: 'cool' });
  band(L, o8(71.5, 71.5, 35.5), 25.4, o8(76.8, 76.8, 38.4), 25.4, true);
  L.loft(o8(76.8, 76.8, 38.4), 25.4, o8(79.5, 79.5, 39.8), 41);
  band(L, o8(79.2, 79.2, 39.5), 41, o8(79.5, 79.5, 39.8), 41);
  L.mat('metal', [214, 218, 222], { flood: 0.35, tint: 'cool' });
  for (const [y, h] of [[25.3, 0.7], [35.4, 0.35], [40.6, 0.6]]) {
    const q = mix(76.8, 79.5, (y - 25.4) / 15.6) + 0.25;
    L.prism(o8(q, q, q / 2), y, y + h, { roof: 'same', bottom: true });
  }
  // stair towers on the four short sides
  for (const [a, b, r] of [[1, 1, 0.785], [-1, 1, 2.356], [-1, -1, 3.927], [1, -1, 5.498]]) {
    const x = cu + a * 57.6,
      y = cv + b * 57.6,
      g = L.ground(x, y);
    L.mat('brick', [150, 84, 66], { flood: 0.25 });
    L.box(x, y, 9, 13, Math.min(g, 0) - 0.4, 37, r);
    L.mat('concrete', [196, 192, 184], { flood: 0.25 });
    L.box(x, y, 9.6, 13.6, 37, 37.8, r);
    L.mat('glow', [78, 60, 36]);
    const c = Math.cos(r),
      s = Math.sin(r);
    for (const t of [-3.6, 3.6]) L.box(x + c * 4.5 - s * t, y + s * 4.5 + c * t, 0.1, 1.1, 2.6, 34, r);
  }
  L.mat('trim', [236, 238, 240], { flood: 1 });
  const NAME = 'ARTHUR ASHE STADIUM';
  L.text(NAME, P(-L.textWidth(NAME, 3.2) / 2, -79.3, 30.2), 0, 3.2, 0.2);
  roof(L, cu, cv, o8);
  for (const [u, v] of [[0, -84], [-30, -86], [30, -86], [84, 0], [-84, 0], [0, 80], [60, -62], [-60, -62]]) L.light(cu + u, cv + v, 16, [0.5, 0.46, 0.4]);
}
// the retractable roof (2016), standing open: a white tent on eight steel legs, two panels parked north and south of the hole
function roof(L, cu, cv, o8) {
  const W = [234, 237, 240],
    P = (u, v, y) => [cu + u, cv + v, y],
    white = (f) => L.mat('awning', W, { flood: f, tint: 'cool' });
  const eave = o8(82, 82, 40),
    knee = o8(58, 58, 27),
    ledge = o8(47, 47, 14),
    hole = o8(38, 38, 0.4);
  white(0.42);
  L.prism(eave, 46.2, 48, { roof: false });
  band(L, knee, 55.6, eave, 48);
  band(L, ledge, 57.6, knee, 55.6);
  band(L, hole, 57.6, ledge, 57.6);
  white(0.6);
  wallIn(L, hole, 55.8, 57.6);
  band(L, knee, 53.8, eave, 46.2, true);
  band(L, hole, 55.8, knee, 53.8, true);
  // seams of the fabric
  L.mat('metal', [190, 196, 202], { flood: 0.35, tint: 'cool' });
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8,
      l = Math.hypot(eave[j][0] - eave[i][0], eave[j][1] - eave[i][1]),
      k = Math.round(l / 14);
    for (let q = 0; q < k; q++) {
      const f = (R, y) => [mix(R[i][0], R[j][0], q / k), mix(R[i][1], R[j][1], q / k), y];
      L.beam(f(eave, 48.1), f(knee, 55.7), 0.14);
      L.beam(f(knee, 55.7), f(ledge, 57.7), 0.14);
      // trusses under the fabric
      L.beam(f(eave, 45.4), f(o8(66, 66, 31), 47.4), 0.18);
      L.beam(f(o8(66, 66, 31), 47.4), f(knee, 53.6), 0.16);
      L.beam(f(o8(66, 66, 31), 47.4), f(eave, 46.3), 0.14);
    }
  }
  // eight legs outside the corners, each branching to the eave
  eave.forEach((c, i) => {
    const a = eave[(i + 7) % 8],
      b = eave[(i + 1) % 8],
      to = (e, d) => {
        const l = Math.hypot(e[0] - c[0], e[1] - c[1]);
        return [c[0] + ((e[0] - c[0]) / l) * d, c[1] + ((e[1] - c[1]) / l) * d];
      },
      g = L.ground(...c);
    L.mat('metal', [226, 230, 234], { flood: 0.5, tint: 'cool' });
    const n = unit([c[0] - cu, c[1] - cv, 0]);
    strap(L, [[...c, g - 0.5], [...c, 46.4]], () => n, 0.95, 0.7);
    for (const e of [a, b]) {
      L.beam([...c, 26], [...to(e, 15), 46.2], 0.42);
      L.beam([...to(e, 7.4), 36], [...c, 42], 0.2);
    }
    L.beam([...c, 40.5], [cu + (c[0] - cu) * 0.82, cv + (c[1] - cv) * 0.82, 49], 0.35);
    L.mat('concrete', [170, 168, 162]);
    L.cyl(...c, 1.9, g - 0.5, 1.4, 12);
  });
  // rails and the two sliding panels
  for (const s of [-1, 1]) {
    L.mat('metal', [206, 211, 216], { flood: 0.35, tint: 'cool' });
    L.beam(P(s * 38.8, -77, 58.7), P(s * 38.8, 77, 58.7), 0.4);
    for (const v of [-76, -66, -56, 56, 66, 76]) {
      const d = Math.abs(v),
        y = d > 58 ? mix(55.6, 48, (d - 58) / 24) : 56;
      L.beam(P(s * 38.8, v, y), P(s * 38.8, v, 58.5), 0.28);
    }
    white(0.5);
    const near = 38.6,
      wide = 40.4,
      R = (i, y) => L.rect(cu, cv + s * (near + 18.6), 2 * wide - i * 2, 37.2 - i * 2);
    L.prism(R(0), 59.1, 60.5, { roof: false, bottom: true });
    L.loft(R(0), 60.5, R(3), 61.7, { roof: 'same' });
    L.mat('metal', [190, 196, 202], { flood: 0.35, tint: 'cool' });
    for (let k = -4; k <= 4; k++) L.beam(P(k * 9, s * (near + 3), 61.72), P(k * 9, s * (near + 34.2), 61.72), 0.12);
  }
  // sports lights round the hole and four big screens under the roof
  L.mat('glow', [170, 174, 178]);
  for (let k = -5; k <= 5; k++)
    for (const s of [-1, 1]) {
      L.box(cu + s * 37.6, cv + k * 6.6, 0.5, 2.6, 55.2, 55.8, 0, true);
      L.box(cu + k * 6.6, cv + s * 37.6, 2.6, 0.5, 55.2, 55.8, 0, true);
    }
  for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const q = Math.SQRT1_2,
      c = [a * 52, b * 52],
      e = [-b * q * 7.5, a * q * 7.5];
    // facing the court: left to right as the court sees it
    const l = [c[0] - e[0] * a * b, c[1] - e[1] * a * b],
      r = [c[0] + e[0] * a * b, c[1] + e[1] * a * b],
      flip = (r[0] - l[0]) * -c[1] - (r[1] - l[1]) * -c[0] > 0 ? [l, r] : [r, l],
      [m, w] = flip;
    L.mat('led', [60, 120, 220], { base: 43.4, top: 51.6, seed: 40 + a * 20 + b * 7 });
    L.quad(P(...m, 43.4), P(...w, 43.4), P(...w, 51.6), P(...m, 51.6));
    L.mat('metal', [70, 74, 80]);
    L.quad(P(w[0] + a * 0.4, w[1] + b * 0.4, 43.2), P(m[0] + a * 0.4, m[1] + b * 0.4, 43.2), P(m[0] + a * 0.4, m[1] + b * 0.4, 51.8), P(w[0] + a * 0.4, w[1] + b * 0.4, 51.8));
  }
}

// ---------- from far away ----------
function farGlobe(L) {
  // the bars blur into a grey veil
  L.mat('bars', [172, 180, 188], { flood: 0.9, tint: 'cool' });
  const g = (i, j) => on(dir(i * 30, -90 + j * 22.5), GR - 0.3);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 8; j++) {
      if (j === 0) L.tri(g(i, 0), g(i + 1, 1), g(i, 1));
      else if (j === 7) L.tri(g(i, 7), g(i + 1, 7), g(i, 8));
      else L.quad(g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1), 3000);
    }
  L.mat('metal', [214, 220, 226], { flood: 0.95, tint: 'cool' });
  for (const k in LAND) plate(L, LAND[k], GR, GR, 0.7, false);
  L.mat('metal', [150, 156, 162], { flood: 0.7, tint: 'cool' });
  L.lathe(0, 0, [[0, 4.6], [4.2, 1.8], [7, 4.6]], 6);
}
function farPavilion(L) {
  L.mat('concrete', [214, 170, 160], { flood: 0.45 });
  for (const t of COLS) L.box(...oval(L, t, PA, PB), 3.4, 3.4, 0, 30.5);
  L.mat('metal', [222, 176, 78], { flood: 0.6 });
  L.prism(ovals(L, PA + 2.3, PB + 2.3, 20), 28, 31.6, { roof: false });
  wallIn(L, ovals(L, PA - 2.3, PB - 2.3, 20), 28, 31.6);
  for (const [x, n, H, R] of TOWERS) {
    const [u, v] = L.local([x, n]);
    L.mat('concrete', [198, 190, 174], { flood: 0.5 });
    L.lathe(u, v, [[0, 2.2], [H - 8.5, 2.1], [H - 5.4, R], [H - 4.1, R], [H - 4.1, 2.8], [H - 1.7, 2.8], [H - 1.2, 6.4], [H, 0]], 10, { smooth: false });
    if (H > 20) L.bead(u, v, H + 0.6);
  }
}
function farStadium(L) {
  const o8 = (a, c) => octo(L, a, a, c);
  L.mat('brick', [150, 84, 66]);
  L.prism(o8(77, 38.5), -2.5, 9, { roof: false });
  L.mat('concrete', [130, 130, 130]);
  L.prism(o8(74, 37), 9, 25.4, { roof: false });
  L.mat('metal', [70, 98, 122], { flood: 0.3, tint: 'cool' });
  L.loft(o8(76.8, 38.4), 25.4, o8(79.5, 39.8), 41);
  L.mat('awning', [54, 98, 178], { flood: 0.4 });
  band(L, o8(14, 4), 3, o8(79.5, 39.8), 41);
  L.mat('awning', [234, 237, 240], { flood: 0.42, tint: 'cool' });
  L.prism(o8(82, 40), 46.2, 48, { roof: false });
  band(L, o8(38, 0.4), 57.6, o8(82, 40), 48);
  band(L, o8(38, 0.4), 55.8, o8(82, 40), 46.2, true);
  const [cu, cv] = L.local([12917.3, 4441]);
  for (const s of [-1, 1]) L.box(cu, cv + s * 57.2, 80, 37, 58, 61.4, 0, true);
  for (const c of o8(82, 40)) L.box(...c, 1.8, 1.8, -2, 46.5);
}
