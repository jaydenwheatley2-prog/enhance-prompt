// Small modelled objects: street lamps, signals, hydrants, benches, cars, trees.
import * as THREE from '../lib/three.module.min.js';

export class Parts {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }
  quad(a, b, c, d, col, part = 0) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...n) || 1;
    n = n.map((v) => v / l);
    for (const q of [a, b, c, a, c, d]) {
      this.p.push(...q);
      this.n.push(...n);
      this.c.push(...col, part);
    }
  }
  box(x0, y0, z0, x1, y1, z1, col, part) {
    const q = (a, b, c, d) => this.quad(a, b, c, d, col, part);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }
  tube(a, b, r0, r1, n, col, part) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
      s = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(),
      t = d.clone().cross(s),
      pt = (o, r, k) => {
        const g = (k / n) * 6.28318,
          c = Math.cos(g) * r,
          z = Math.sin(g) * r;
        return [o[0] + s.x * c + t.x * z, o[1] + s.y * c + t.y * z, o[2] + s.z * c + t.z * z];
      };
    for (let k = 0; k < n; k++) this.quad(pt(a, r0, k), pt(a, r0, k + 1), pt(b, r1, k + 1), pt(b, r1, k), col, part);
  }
  // side profile swept across the width, narrowing by `tuck` towards the top
  sweep(pr, w, tuck, col, part, mid) {
    const y0 = Math.min(...pr.map((p) => p[1])),
      y1 = Math.max(...pr.map((p) => p[1])),
      z = (p) => w - (tuck * (p[1] - y0)) / (y1 - y0);
    for (let i = 0; i < pr.length; i++) {
      const a = pr[i],
        b = pr[(i + 1) % pr.length];
      this.quad(
        [a[0], a[1], -z(a)],
        [a[0], a[1], z(a)],
        [b[0], b[1], z(b)],
        [b[0], b[1], -z(b)],
        mid ? mid(i, col) : col,
        mid ? mid(i, col, 1) : part,
      );
    }
    for (const s of [1, -1])
      for (let i = 1; i + 1 < pr.length; i++) {
        const f = (p) => [p[0], p[1], z(p) * s],
          q = [f(pr[0]), f(pr[i]), f(pr[i + 1])];
        if (s > 0) q.reverse();
        this.quad(q[0], q[1], q[2], q[2], col, part);
      }
  }
  geo() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute(
      'color',
      new THREE.BufferAttribute(new Uint8Array(this.c.map((v, i) => (i % 4 === 3 ? v : v * 255))), 4, true),
    );
    return g;
  }
}
const pole = [0.27, 0.28, 0.28],
  dk = [0.12, 0.13, 0.13];

export function lampGeo() {
  const P = new Parts();
  P.tube([0, 0, 0], [0, 0.9, 0], 0.17, 0.13, 8, pole);
  P.tube([0, 0.9, 0], [0, 8.3, 0], 0.1, 0.07, 6, pole);
  P.tube([0, 8.1, 0], [1.1, 8.75, 0], 0.06, 0.05, 5, pole);
  P.tube([1.1, 8.75, 0], [2.1, 8.8, 0], 0.05, 0.05, 5, pole);
  P.box(1.75, 8.68, -0.17, 2.65, 8.86, 0.17, pole, 0);
  P.quad([1.85, 8.67, -0.14], [2.6, 8.67, -0.14], [2.6, 8.67, 0.14], [1.85, 8.67, 0.14], [1, 1, 1], 1);
  P.box(1.95, 8.6, -0.12, 2.5, 8.68, 0.12, [1, 1, 1], 1);
  return P.geo();
}
export function parkLampGeo() {
  const P = new Parts();
  P.tube([0, 0, 0], [0, 0.6, 0], 0.2, 0.1, 8, dk);
  P.tube([0, 0.6, 0], [0, 3.3, 0], 0.07, 0.06, 6, dk);
  P.tube([0, 3.3, 0], [0, 3.42, 0], 0.16, 0.2, 8, dk);
  P.tube([0, 3.42, 0], [0, 3.9, 0], 0.17, 0.25, 8, [1, 1, 1], 2);
  P.tube([0, 3.9, 0], [0, 4.15, 0], 0.29, 0.03, 8, dk);
  return P.geo();
}
export function signalGeo() {
  const P = new Parts(),
    y = [0.86, 0.62, 0.06];
  P.tube([0, 0, 0], [0, 6.6, 0], 0.11, 0.08, 7, pole);
  P.tube([0, 6.1, 0], [0, 6.5, -4.5], 0.06, 0.045, 5, pole);
  for (const [yy, z] of [
    [4.2, 0],
    [5.6, -4.5],
    [5.4, -2.5],
  ]) {
    if (z === -2.5) continue;
    P.box(-0.42, yy - 0.5, z - 0.17, -0.1, yy + 0.55, z + 0.17, y);
    for (const [k, h] of [
      [1, 0.35],
      [2, 0.02],
      [3, -0.31],
    ]) {
      P.box(-0.62, yy + h + 0.11, z - 0.13, -0.42, yy + h + 0.15, z + 0.13, y);
      P.quad(
        [-0.425, yy + h - 0.12, z - 0.12],
        [-0.425, yy + h - 0.12, z + 0.12],
        [-0.425, yy + h + 0.12, z + 0.12],
        [-0.425, yy + h + 0.12, z - 0.12],
        [0, 0, 0],
        k,
      );
    }
  }
  P.box(-0.05, 5.0, -1.5, 0.0, 5.28, -0.15, [0.05, 0.32, 0.16], 0);
  return P.geo();
}
export function miscGeo(id) {
  const P = new Parts();
  if (id === 0) {
    const c = [0.1, 0.1, 0.1],
      s = [0.62, 0.62, 0.6];
    P.tube([0, 0, 0], [0, 0.1, 0], 0.17, 0.15, 8, c);
    P.tube([0, 0.1, 0], [0, 0.62, 0], 0.1, 0.1, 8, c);
    P.tube([0, 0.62, 0], [0, 0.8, 0], 0.12, 0.03, 8, s, 3);
    P.tube([-0.2, 0.48, 0], [0.2, 0.48, 0], 0.06, 0.06, 6, s, 3);
  } else if (id === 1) {
    const w = [0.38, 0.26, 0.16];
    for (let k = 0; k < 4; k++) P.box(-0.9, 0.44, -0.25 + k * 0.13, 0.9, 0.48, -0.15 + k * 0.13, w);
    for (let k = 0; k < 3; k++) P.box(-0.9, 0.58 + k * 0.14, 0.26 + k * 0.03, 0.9, 0.68 + k * 0.14, 0.3 + k * 0.03, w);
    for (const x of [-0.8, 0.8]) {
      P.box(x - 0.04, 0, -0.22, x + 0.04, 0.44, 0.26, dk);
      P.box(x - 0.04, 0.44, 0.22, x + 0.04, 0.98, 0.3, dk);
    }
  } else if (id === 2) {
    P.tube([0, 0, 0], [0, 0.85, 0], 0.24, 0.3, 8, [0.12, 0.2, 0.14]);
    P.tube([0, 0.85, 0], [0, 0.9, 0], 0.32, 0.3, 8, dk);
  } else if (id === 3) {
    P.box(-0.27, 0.18, -0.25, 0.27, 1.1, 0.25, [0.06, 0.14, 0.42]);
    P.tube([0, 1.1, -0.25], [0, 1.1, 0.25], 0.27, 0.27, 10, [0.06, 0.14, 0.42]);
  } else if (id === 4) {
    P.box(-2, 0, -0.05, -1.92, 2.5, 0.05, pole);
    P.box(1.92, 0, -0.05, 2, 2.5, 0.05, pole);
    P.box(-2.1, 2.45, -0.3, 2.1, 2.56, 1.4, pole);
    P.box(-1.9, 0.35, -0.03, 1.9, 2.35, -0.01, [0.1, 0.13, 0.14]);
    P.box(1.95, 0.3, 0.1, 2.05, 2.3, 1.25, [1, 1, 1], 4);
    P.box(-1.4, 0.45, 0.1, 1, 0.52, 0.5, dk);
  } else {
    const g = [0.06, 0.3, 0.18];
    for (const z of [-1.2, 1.2]) {
      P.box(-2.6, 0.95, z - 0.04, 2.6, 1.05, z + 0.04, g);
      for (let x = -2.6; x <= 2.6; x += 0.26) P.box(x - 0.015, 0, z - 0.015, x + 0.015, 1, z + 0.015, g);
    }
    P.box(-2.64, 0.95, -1.2, -2.56, 1.05, 1.2, g);
    for (const z of [-1.2, 1.2]) {
      P.tube([2.6, 0, z], [2.6, 2.4, z], 0.06, 0.05, 6, g);
      P.tube([2.6, 2.4, z], [2.6, 2.62, z], 0.05, 0.19, 8, [1, 1, 1], 5);
      P.tube([2.6, 2.62, z], [2.6, 2.84, z], 0.19, 0.04, 8, [1, 1, 1], 5);
    }
    P.box(2.55, 2.0, -1.1, 2.62, 2.32, 1.1, [0.02, 0.02, 0.02]);
    for (let k = 0; k < 5; k++)
      P.quad(
        [-2.2 + k * 0.8, 0.02 - 0 * k, 1.1],
        [-1.6 + k * 0.8, 0.02, 1.1],
        [-1.6 + k * 0.8, 0.02, -1.1],
        [-2.2 + k * 0.8, 0.02, -1.1],
        [0.25 - 0.04 * k, 0.25 - 0.04 * k, 0.24 - 0.04 * k],
      );
  }
  return P.geo();
}
export function carGeo() {
  const P = new Parts(),
    w = [1, 1, 1];
  P.sweep(
    [
      [-2.2, 0.32],
      [2.15, 0.32],
      [2.27, 0.5],
      [2.2, 0.72],
      [1.95, 0.82],
      [1.02, 0.95],
      [-1.55, 1],
      [-2.15, 0.97],
      [-2.27, 0.74],
      [-2.26, 0.48],
    ].reverse(),
    0.91,
    0.06,
    w,
    0,
  );
  P.sweep(
    [
      [1.1, 0.93],
      [0.32, 1.42],
      [-0.15, 1.47],
      [-0.95, 1.44],
      [-1.75, 0.98],
    ].reverse(),
    0.85,
    0.2,
    w,
    1,
  );
  P.sweep(
    [
      [0.36, 1.405],
      [-0.15, 1.478],
      [-1.0, 1.445],
    ].reverse(),
    0.67,
    0.01,
    w,
    0,
  );
  for (const s of [-1, 1])
    P.quad([-0.2, 0.95, s * 0.855], [-0.1, 0.95, s * 0.855], [-0.12, 1.45, s * 0.665], [-0.22, 1.45, s * 0.665], w, 0);
  for (const x of [-1.38, 1.38])
    for (const z of [-0.83, 0.83]) {
      P.tube([x, 0.34, z - 0.1], [x, 0.34, z + 0.1], 0.34, 0.34, 12, [0.1, 0.1, 0.1], 2);
      const s = Math.sign(z);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 6.283,
          b = ((k + 1) / 8) * 6.283,
          q = [
            [x, 0.34, z + s * 0.105],
            [x + Math.cos(a) * 0.3, 0.34 + Math.sin(a) * 0.3, z + s * 0.105],
            [x + Math.cos(b) * 0.3, 0.34 + Math.sin(b) * 0.3, z + s * 0.105],
          ];
        if (s < 0) q.reverse();
        P.quad(q[0], q[1], q[2], q[2], [0.45, 0.45, 0.46], 5);
      }
    }
  for (const z of [-0.62, 0.62]) {
    P.box(2.15, 0.56, z - 0.2, 2.27, 0.71, z + 0.2, w, 3);
    P.box(-2.285, 0.7, z - 0.24, -2.2, 0.85, z + 0.24, w, 4);
  }
  P.box(2.2, 0.36, -0.6, 2.285, 0.52, 0.6, [0.1, 0.1, 0.1], 2);
  P.box(-0.55, 1.47, -0.3, -0.3, 1.66, 0.3, w, 6);
  return P.geo();
}
export function treeGeos() {
  const mk = (far) => {
    const p = [],
      n = [],
      u = [],
      l = [],
      q = (pts, no, uv, lf) => {
        for (const i of [0, 1, 2, 0, 2, 3]) {
          p.push(...pts[i]);
          n.push(...(no.length === 4 ? no[i] : no));
          u.push(...uv[i]);
          l.push(lf);
        }
      };
    if (far) {
      for (const a of [0, 1.05, 2.09]) {
        const c = Math.cos(a) * 3.3,
          s = Math.sin(a) * 3.3;
        q(
          [
            [-c, 0.3, -s],
            [c, 0.3, s],
            [c, 9, s],
            [-c, 9, -s],
          ],
          [
            [-c * 0.3, 0.1, -s * 0.3],
            [c * 0.3, 0.1, s * 0.3],
            [c * 0.25, 0.9, s * 0.25],
            [-c * 0.25, 0.9, -s * 0.25],
          ],
          [
            [0.5, 0],
            [1, 0],
            [1, 1],
            [0.5, 1],
          ],
          1,
        );
      }
    } else {
      const tube = (a, b, r0, r1) => {
        for (let k = 0; k < 6; k++) {
          const f = (o, r, i) => {
              const t = (i / 6) * 6.283;
              return [o[0] + Math.cos(t) * r, o[1], o[2] - Math.sin(t) * r];
            },
            t = ((k + 0.5) / 6) * 6.283;
          q(
            [f(a, r0, k), f(a, r0, k + 1), f(b, r1, k + 1), f(b, r1, k)],
            [Math.cos(t), 0, -Math.sin(t)],
            [
              [0, 0],
              [0, 0],
              [0, 0],
              [0, 0],
            ],
            0,
          );
        }
      };
      tube([0, 0, 0], [0.1, 3.2, 0], 0.2, 0.14);
      let s = 5;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      const tips = [
        [1.7, 5.6, 0.5],
        [-1.5, 5.9, 0.8],
        [0.2, 6.6, -1.6],
        [0.4, 7.2, 1.1],
        [-0.6, 7.6, -0.3],
      ];
      for (const t of tips) tube([0.1, 3, 0], t, 0.1, 0.03);
      for (let k = 0; k < 74; k++) {
        const th = r() * 6.283,
          y = r() * 2 - 1,
          m = Math.sqrt(1 - y * y),
          rad = 0.55 + 0.45 * Math.sqrt(r()),
          c = [Math.cos(th) * m * 2.5 * rad, 5.9 + y * 2.6 * rad, Math.sin(th) * m * 2.5 * rad],
          no = [Math.cos(th) * m, y * 0.9 + 0.1, Math.sin(th) * m],
          w = 0.62 + r() * 0.4,
          a = r() * 6.283,
          b = (r() - 0.5) * 1.8,
          X = [Math.cos(a) * w, Math.sin(b) * w * 0.5, Math.sin(a) * w],
          Y = [Math.sin(a) * Math.sin(b) * w, Math.cos(b) * w, -Math.cos(a) * Math.sin(b) * w],
          g = (i, j) => [c[0] + X[0] * i + Y[0] * j, c[1] + X[1] * i + Y[1] * j, c[2] + X[2] * i + Y[2] * j];
        q(
          [g(-1, -1), g(1, -1), g(1, 1), g(-1, 1)],
          no,
          [
            [0, 0],
            [0.5, 0],
            [0.5, 1],
            [0, 1],
          ],
          1,
        );
      }
    }
    const g = new THREE.InstancedBufferGeometry();
    for (const [k, a, m] of [
      ['position', p, 3],
      ['normal', n, 3],
      ['uv', u, 2],
      ['leaf', l, 1],
    ])
      g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), m));
    return g;
  };
  return [mk(false), mk(true)];
}
export function leafTexture() {
  // left half: a leaf spray, right half: a whole distant tree
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');
  let s = 9;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const leaf = (px, py, l, a, v, ao) => {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.fillStyle = `rgb(${v},${ao},0)`;
    x.beginPath();
    x.ellipse(0, 0, l, l * 0.46, 0, 0, 7);
    x.fill();
    x.restore();
  };
  for (let i = 0; i < 210; i++) {
    const a = r() * 6.283,
      d = Math.pow(r(), 0.7) * 112;
    leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 7 + r() * 6, r() * 6.283, 70 + r() * 170, 150 + r() * 105);
  }
  x.fillStyle = 'rgb(20,150,0)';
  x.fillRect(380, 150, 8, 106);
  for (let i = 0; i < 1500; i++) {
    const a = r() * 6.283,
      d = Math.sqrt(r()),
      px = 384 + Math.cos(a) * d * 108,
      py = 104 + Math.sin(a) * d * 94 + (r() - 0.5) * 14;
    if (Math.sin(px * 0.13) * Math.cos(py * 0.11) > 0.82) continue;
    const t = 1 - (py - 10) / 190;
    leaf(px, py, 4 + r() * 5, r() * 6.283, 40 + t * 150 * (0.5 + r() * 0.5), 110 + t * 145);
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
