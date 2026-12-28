// Street life: loads every file in js/life/ and gives each one a small, stable set of tools. See AGENTS.md.
import * as THREE from '../lib/three.module.min.js';
import { Parts } from './props.js';

export const lives = [];
let uid = 0;

export function makeApi(core) {
  const { eye, opt, U, S, mk, add, scene, Land, tiles, glow, cell, ground, tier } = core;
  const api = {
    THREE,
    Parts,
    eye, // camera: x, y, z, yaw, pitch and g (ground height under it). Read only
    opt, // the visitor's settings: hour, rain, fog, traffic... Read only
    ground, // (x, z) -> height of the land or water there
    vehicle: core.vehicle, // register a kind of car: see AGENTS.md
    place: core.place, // (edge, direction 1 or -1, metres along, metres to the right) -> [x, y, z, dirX, dirZ]
    nodeEdges: core.nodeEdges, // (x, z) -> [[edge, direction leaving this corner], ...] for street corners near the camera
    cars: core.cars, // moving cars near the camera: x, y, z, hx, hz (heading), v (m/s), kind
    get time() {
      return U.uTime.value;
    },
    get night() {
      return U.uNight.value; // 0 by day, 1 at night
    },
    get scale() {
      return { low: 0.35, medium: 0.65, high: 1, ultra: 1.3 }[tier()]; // multiply your counts by this
    },
    // 0 open ground, 1 inside a building, 2 water, or null where the city is not loaded
    kind(x, z) {
      return core.loadedAt(x, z) ? cell(x, z)[0] : null;
    },
    // height to stand on: the ground, or a bridge deck if `from` is already up there
    floor(x, z, from = -1e9) {
      const g = ground(x, z),
        d = cell(x, z)[1];
      return d > 0.2 && from > g + d - 1.6 ? g + d : g;
    },
    // loaded 500 m tiles within r metres, nearest first. Each has t.d (distance), t.ox, t.oz (its corner in world x, z) and t.g:
    //   lamps [x,y,z,yaw,type]*, trees [x,y,z,packed]*, sig [x,y,z,yaw,width]* (traffic lights), misc [x,y,z,id,yaw]*, signs [{s,x,y,z,dx,dz}]
    //   x and z are relative to ox, oz; y is the real height
    tiles(r) {
      const l = [];
      for (const T of tiles.values())
        if (T.state === 2 && T.d < r) {
          T.ox = -22500 + T.tx * 500;
          T.oz = 25500 - T.ty * 500;
          l.push(T);
        }
      return l.sort((a, b) => a.d - b.d);
    },
    // streets and rail lines as edges: p [[x,y,z],...], cu (metres at each point), len, k (0 motorway .. 6 residential, 7 service, 12 rail),
    //   f (bits 1,2: one way along / against), hw (kerb to centre), sw (building line to centre, 0 if no pavement), ta, tb (junction size at each end), up (raised), nm (name)
    streets: (r) => api.tiles(r).flatMap((T) => core.edgesOf(T, 'ne', 'np', 'edges')),
    rails: (r) => api.tiles(r).flatMap((T) => core.edgesOf(T, 're', 'rp', 'rail')),
    // what a driver heading (hx, hz) sees at the lights now: 'green', 'yellow' or 'red'
    signal(hx, hz, t = U.uTime.value) {
      const ph = (t / 36 + (Math.abs(hz) > 0.7 ? 0 : 0.5)) % 1;
      return ph < 0.44 ? 'green' : ph < 0.49 ? 'yellow' : 'red';
    },
    // is a sphere in front of the camera?
    seen(x, y, z, r = 2) {
      const dx = x - eye.x,
        dy = y - eye.y,
        dz = z - eye.z,
        c = Math.cos(eye.pitch);
      return (
        dx * Math.cos(eye.yaw) * c + dy * Math.sin(eye.pitch) - dz * Math.sin(eye.yaw) * c > -r - 0.2 * Math.hypot(dx, dy, dz) * 0
      );
    },
    // a pool of light on the ground for this frame only: call every step. Shared by everyone, so use a few, and only near the camera
    light(x, z, r, [a, b, c]) {
      if (glow.length < 260) glow.push([x, z, r, a, b, c]);
    },
    // repeatable random numbers
    rand(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    // Many copies of one small model, lit like everything else.
    //   geo: from new api.Parts()...geo(). max: most copies. mirror: also draw in reflections.
    //   vertex: GLSL run on `vec3 p` (the model position) before placing it, with vPart, iB, uTime, position, normal to hand.
    //   fragment: GLSL that may change alb, ro, me, em (glow). vI is iB, vL the model position, k the part number.
    // Each frame: b.begin(); b.put(x, y, z, yaw, [a, b, c, d]) for each copy; b.end(). The four numbers arrive as iB / vI.
    // Built-in parts: 0 plain, 1 and 2 warm lamp, 3 metal, 4 cool lamp, 5 green lamp, 20 uses vI.rgb as its colour
    batch({ geo, max, mirror = false, vertex = '', fragment = '', transparent = false, order = 0 }) {
      const g = new THREE.InstancedBufferGeometry(),
        at = (n) => new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
      for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
      g.index = geo.index;
      g.setAttribute('iA', at(max));
      g.setAttribute('iB', at(max));
      g.instanceCount = 0;
      const m = new THREE.Mesh(
        g,
        mk(
          S.propVert.replace('/*VERTEX*/', vertex),
          S.propFrag.replace('/*FRAGMENT*/', `if(k==20) alb=vI.rgb;\n${fragment}`),
          { uOn: { value: 1 } },
          transparent ? { transparent: true, depthWrite: false, side: THREE.DoubleSide } : {},
        ),
      );
      m.frustumCulled = false;
      add(m, order, mirror);
      const A = g.attributes.iA,
        B = g.attributes.iB;
      return {
        mesh: m,
        n: 0,
        begin() {
          this.n = 0;
        },
        put(x, y, z, yaw, b) {
          if (this.n >= max) return false;
          const i = this.n++ * 4;
          A.array[i] = x;
          A.array[i + 1] = y;
          A.array[i + 2] = z;
          A.array[i + 3] = yaw;
          if (b) B.array.set(b, i);
          return true;
        },
        end() {
          g.instanceCount = this.n;
          m.visible = this.n > 0;
          if (!this.n) return;
          A.clearUpdateRanges();
          B.clearUpdateRanges();
          A.addUpdateRange(0, this.n * 4);
          B.addUpdateRange(0, this.n * 4);
          A.needsUpdate = B.needsUpdate = true;
        },
      };
    },
    // Soft round puffs that catch the street light: steam, spray, exhaust. put(x, y, z, size, opacity 0..1, seed)
    puffs(max, tint = [1, 1, 1]) {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const A = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage),
        B = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iA', A);
      g.setAttribute('iB', B);
      const m = new THREE.Mesh(
        g,
        mk(
          S.puffVert,
          S.puffFrag,
          { uTint: { value: new THREE.Vector3(...tint) } },
          {
            transparent: true,
            premultipliedAlpha: true,
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
            depthWrite: false,
            side: THREE.DoubleSide,
          },
        ),
      );
      m.frustumCulled = false;
      add(m, 9, false);
      return {
        mesh: m,
        n: 0,
        begin() {
          this.n = 0;
        },
        put(x, y, z, size, a, seed) {
          if (this.n >= max) return;
          A.setXYZW(this.n, x, y, z, size);
          B.setXY(this.n++, a, seed);
        },
        end() {
          g.instanceCount = this.n;
          m.visible = this.n > 0;
          A.needsUpdate = B.needsUpdate = true;
        },
      };
    },
    // for anything a batch cannot do: your own mesh. material: api.material(vertexGLSL, fragmentGLSL, uniforms, options) gets the shared lighting code
    add: (mesh, { mirror = false, order = 0 } = {}) => {
      mesh.frustumCulled = false;
      return add(mesh, order, mirror);
    },
    remove: (mesh) => scene.remove(mesh),
    material: mk,
    // a switch in the Look panel. Returns { on }, remembered between visits
    option(label, on = true) {
      const id = 'life-' + label.toLowerCase().replace(/\W+/g, '-'),
        o = { on };
      try {
        const s = localStorage.getItem(id);
        if (s !== null) o.on = s === '1';
      } catch {}
      const r = document.createElement('div'),
        l = document.createElement('label'),
        c = document.createElement('input');
      r.className = 'r';
      l.htmlFor = c.id = id;
      l.textContent = label;
      c.type = 'checkbox';
      c.checked = o.on;
      c.onchange = () => {
        o.on = c.checked;
        try {
          localStorage.setItem(id, o.on ? '1' : '0');
        } catch {}
      };
      r.append(l, c);
      document.getElementById('stats').before(r);
      return o;
    },
    uid: () => ++uid,
  };
  return api;
}

export async function loadLife(core, only) {
  const api = makeApi(core);
  let list = [];
  try {
    list = (await import('./life/list.js')).default;
  } catch {}
  if (only !== null) list = list.filter((i) => only.split(',').includes(i));
  const mods = await Promise.allSettled(list.map((i) => import(`./life/${i}.js`)));
  mods.forEach((m, i) => {
    try {
      if (m.status === 'rejected') throw m.reason;
      const l = m.value.init(api) || {};
      lives.push({ id: list[i], step: l.step ? (dt) => l.step(dt) : null, ms: 0, bad: 0 });
    } catch (e) {
      console.error(`street life "${list[i]}" did not start: ${(e && e.stack) || e}`);
    }
  });
}
// one broken add-on must never stop the page: it is switched off after three errors
export function stepLife(dt) {
  for (const l of lives) {
    if (!l.step || l.bad > 2) continue;
    const t = performance.now();
    try {
      l.step(dt);
    } catch (e) {
      if (++l.bad > 2) console.error(`street life "${l.id}" stopped: ${(e && e.stack) || e}`);
    }
    l.ms += (performance.now() - t - l.ms) * 0.05;
  }
}
