// Ground height, shared by the page, the tile workers and (as a texture) the shaders.
// The surface is a 25 m grid of triangles split along the same diagonal everywhere, so all three agree exactly.
globalThis.Terrain = {
  G: 25,
  M: 0,
  X0: -22500,
  Y0: -25500,
  H: null,
  unpack(buf) {
    const b = new Uint8Array(buf),
      M = b[0] | (b[1] << 8),
      n = M * M,
      q = new Int16Array(n);
    let i = 2,
      o = 0;
    const vi = () => {
      let r = 0,
        m = 1,
        c;
      do {
        c = b[i++];
        r += (c & 127) * m;
        m *= 128;
      } while (c > 127);
      return r;
    };
    while (o < n) {
      const v = vi();
      if (v) q[o++] = v % 2 ? -(v + 1) / 2 : v / 2;
      else o += vi();
    }
    for (let k = 1; k < M; k++) {
      q[k] += q[k - 1];
      q[k * M] += q[(k - 1) * M];
    }
    for (let y = 1; y < M; y++) for (let x = 1, p = y * M + 1; x < M; x++, p++) q[p] += q[p - 1] + q[p - M] - q[p - M - 1];
    this.set(q, M);
    return q;
  },
  set(q, M) {
    this.H = q; // sixteenths of a metre
    this.M = M;
  },
  // x east, n north, metres from the map origin
  at(x, n) {
    const { H, M } = this;
    if (!H) return 0;
    const fx = (x - this.X0) / 25,
      fy = (n - this.Y0) / 25;
    if (!(fx >= 0 && fy >= 0 && fx < M - 1 && fy < M - 1)) return 0;
    const i = fx | 0,
      j = fy | 0,
      u = fx - i,
      v = fy - j,
      p = j * M + i,
      a = H[p],
      d = H[p + M + 1];
    return (u >= v ? a + (H[p + 1] - a) * u + (d - H[p + 1]) * v : a + (H[p + M] - a) * v + (d - H[p + M]) * u) / 16;
  },
  // uphill direction and steepness (rise over run)
  slope(x, n, r = 6) {
    return [(this.at(x + r, n) - this.at(x - r, n)) / (2 * r), (this.at(x, n + r) - this.at(x, n - r)) / (2 * r)];
  },
};
