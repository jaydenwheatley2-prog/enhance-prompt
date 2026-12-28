// Interface: station sign, borough map, look panel, keyboard, mouse and touch.
const $ = (id) => document.getElementById(id);
export const BORO = [
  ['', '#8c8c8c', 'New Jersey and Long Island'],
  ['M', '#a86cb0', 'Manhattan'],
  ['X', '#a5a368', 'Bronx'],
  ['B', '#79b4b7', 'Brooklyn'],
  ['Q', '#5b9450', 'Queens'],
  ['S', '#c08464', 'Staten Island'],
];
const SOLID = ['#6b6e75', '#8f4d9a', '#7d7a35', '#2f7f86', '#3f7a36', '#a55f3d'];
// name, borough, note, x east, y north, height, yaw, pitch, mode
const SPOTS = [
  ['Downtown skyline', 1, 'From the East River', 190, -745, 9, 2.12, 0.13, 'fly'],
  ['Times Square', 1, 'Street level, under the screens', 1186, 5262, 1.72, 1.22, 0.2, 'walk'],
  ['Brooklyn Bridge', 3, 'Over the river, beside the cables', 560, -560, 52, 2.35, -0.06, 'fly'],
  ['Wall Street towers', 1, 'Above the Financial District', -150, -1500, 260, 1.75, -0.28, 'fly'],
  ['Statue of Liberty', 1, 'Upper New York Bay', -3640, -2420, 40, 2.36, 0.22, 'fly'],
  ['Central Park', 1, 'Looking south to Midtown', 2700, 7350, 120, -1.95, -0.08, 'fly'],
  ['Dumbo', 3, 'Cobbled streets by the bridges', 940, -800, 1.72, 1.9, 0.12, 'walk'],
  ['Coney Island', 3, 'Boardwalk and beach', 1800, -15350, 26, 1.5, -0.08, 'fly'],
  ['Flushing', 4, 'Main Street', 14329, 5522, 1.72, 1.9, 0.08, 'walk'],
  ['LaGuardia Airport', 4, 'Runways and terminals', 10000, 6400, 150, 0.9, -0.22, 'fly'],
  ['John F. Kennedy Airport', 4, 'Runways and terminals', 18150, -8050, 130, 0.75, -0.2, 'fly'],
  ['Yankee Stadium', 2, 'South Bronx', 5950, 12750, 110, 1.1, -0.25, 'fly'],
  ['George Washington Bridge', 2, 'Over the Hudson', 3900, 15350, 40, 1.15, 0.14, 'fly'],
  ['Verrazzano-Narrows Bridge', 5, 'Between Staten Island and Brooklyn', -3500, -12100, 40, 1.75, 0.12, 'fly'],
  ['St. George ferry', 5, 'North shore of Staten Island', -5930, -7180, 26, -2.55, -0.02, 'fly'],
  ['Newark Liberty Airport', 0, 'New Jersey', -15400, -4200, 220, 1.1, -0.25, 'fly'],
];

const WATER = [
  ['East River', 450, -500],
  ['East River', 2500, 1500],
  ['East River', 4300, 5500],
  ['East River', 9000, 10000],
  ['East River', 14500, 9800],
  ['Hudson River', -2000, 1500],
  ['Hudson River', -500, 5500],
  ['Hudson River', 1500, 9000],
  ['Hudson River', 4000, 15000],
  ['Hudson River', 6500, 22000],
  ['Upper New York Bay', -1800, -2200],
  ['Upper New York Bay', -3500, -5000],
  ['Upper New York Bay', -3000, -7500],
  ['The Narrows', -3800, -11500],
  ['Lower New York Bay', -5000, -17000],
  ['Lower New York Bay', -9000, -20000],
  ['Lower New York Bay', -1500, -20000],
  ['Harlem River', 5700, 10500],
  ['Harlem River', 6400, 14500],
  ['Jamaica Bay', 13500, -11500],
  ['Newark Bay', -11500, -5500],
  ['Kill Van Kull', -9500, -7300],
  ['Arthur Kill', -17000, -10000],
  ['Arthur Kill', -21000, -18000],
  ['Flushing Bay', 12200, 6100],
  ['Long Island Sound', 20000, 15000],
  ['Atlantic Ocean', 4500, -19000],
  ['Atlantic Ocean', 12000, -18000],
  ['Atlantic Ocean', 21000, -16500],
];

export function initUI({ city, eye, opt, input, loaded, goTo, setMode, setTier, GRADES, canvas, edges, touch }) {
  const paths = {};
  for (const [n, l] of Object.entries(city.map)) {
    const p = new Path2D();
    for (const r of l) {
      for (let i = 0; i < r.length; i += 2) i ? p.lineTo(r[i], -r[i + 1]) : p.moveTo(r[i], -r[i + 1]);
      p.closePath();
    }
    paths[n] = p;
  }
  const order = ['', 'Manhattan', 'Bronx', 'Brooklyn', 'Queens', 'Staten Island'],
    probe = document.createElement('canvas').getContext('2d');
  const boro = (x, z) => {
    for (let i = 1; i < 6; i++) if (probe.isPointInPath(paths[order[i]], x, z)) return i;
    return 0;
  };
  const save = () => {
    try {
      const { hour, rain, fog, bloom, refl, grade, drops, traffic, tier } = opt;
      localStorage.setItem('nyc-look', JSON.stringify({ hour, rain, fog, bloom, refl, grade, drops, traffic, tier }));
    } catch {}
  };

  // ---- drawing the borough map
  const drawMap = (c, dark, view) => {
    const r = c.getBoundingClientRect(),
      pr = Math.min(2, devicePixelRatio || 1);
    c.width = r.width * pr;
    c.height = r.height * pr;
    const g = c.getContext('2d');
    g.scale(pr, pr);
    const B = view || { s: Math.min(r.width / 47000, r.height / 48500), x: 1900, z: 700 };
    const X = (x) => r.width / 2 + (x - B.x) * B.s,
      Y = (z) => r.height / 2 + (z - B.z) * B.s;
    g.fillStyle = dark ? '#0c1a22' : '#a6cdc9';
    g.fillRect(0, 0, r.width, r.height);
    g.save();
    g.translate(r.width / 2 - B.x * B.s, r.height / 2 - B.z * B.s);
    g.scale(B.s, B.s);
    g.lineJoin = 'round';
    g.lineWidth = 1.4 / B.s;
    g.strokeStyle = dark ? '#05080c' : '#111';
    for (const i of [0, 5, 4, 3, 2, 1]) {
      g.fillStyle = dark ? ['#1b1d22', '#5b3363', '#55532c', '#2b5a60', '#2c5128', '#744a34'][i] : i ? BORO[i][1] : '#c0c0c0';
      g.fill(paths[order[i]]);
      g.stroke(paths[order[i]]);
    }
    g.restore();
    if (dark) return B;
    g.textAlign = 'center';
    g.fillStyle = '#000';
    const f = Math.max(15, Math.min(27, 600 * B.s * 1.3));
    g.font = `700 ${f}px "Times New Roman",Times,serif`;
    for (const [t, x, z, a] of [
      ['Bronx', 10400, -16300, 0],
      ['Queens', 15500, -1500, 0],
      ['Brooklyn', 4200, 6600, 0],
      ['Staten Island', -12600, 14600, 0],
      ['Manhattan', 1900, -6300, -1.02],
    ]) {
      g.save();
      g.translate(X(x), Y(z));
      g.rotate(a);
      g.fillText(t, 0, f * 0.35);
      g.restore();
    }
    g.fillStyle = '#8b1a10';
    g.font = `italic 700 ${Math.max(13, f * 0.62)}px "Times New Roman",Times,serif`;
    for (const [t, x, z] of r.width < 600
      ? [
          ['LaGuardia', 10721, -7448],
          ['JFK', 18355, 7307],
          ['Newark Liberty', -14792, 2206],
        ]
      : [
          ['LaGuardia Airport', 10721, -7448],
          ['John F. Kennedy Airport', 18355, 7307],
          ['Newark Liberty Airport', -14792, 2206],
        ]) {
      const hw = g.measureText(t).width / 2 + 6,
        px = X(x);
      g.fillText(t, px > 0 && px < r.width ? Math.max(hw, Math.min(r.width - hw, px)) : px, Y(z) - 9);
      g.beginPath();
      g.arc(X(x), Y(z), 4, 0, 7);
      g.fill();
    }
    if (B.s > 0.022) {
      g.fillStyle = '#101820';
      g.font = '600 13px "Helvetica Neue",Arial,sans-serif';
      const used = [];
      for (const [n, x, y] of city.hoods) {
        const px = X(x),
          py = Y(-y);
        if (
          px < 0 ||
          py < 0 ||
          px > r.width ||
          py > r.height ||
          used.some((u) => Math.abs(u[0] - px) < 90 && Math.abs(u[1] - py) < 18)
        )
          continue;
        used.push([px, py]);
        g.fillText(n, px, py);
      }
    }
    g.save();
    g.translate(X(eye.x), Y(eye.z));
    g.rotate(-eye.yaw);
    g.beginPath();
    g.moveTo(17, 0);
    g.lineTo(-10, 10);
    g.lineTo(-5, 0);
    g.lineTo(-10, -10);
    g.closePath();
    g.fillStyle = '#fccc0a';
    g.strokeStyle = '#000';
    g.lineWidth = 2.5;
    g.stroke();
    g.fill();
    g.restore();
    return B;
  };
  drawMap($('art'), true);
  let mv = null;
  const mc = $('mapc');
  const redraw = () => {
    mv = drawMap(mc, false, mv);
  };
  const pts = new Map();
  let md = null,
    moved = 0;
  mc.addEventListener('pointerdown', (e) => {
    mc.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.offsetX, e.offsetY]);
    moved = 0;
    md = null;
  });
  mc.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.offsetX - p[0],
      dy = e.offsetY - p[1];
    if (pts.size === 2) {
      const o = [...pts].find(([k]) => k !== e.pointerId)[1],
        a = Math.hypot(p[0] - o[0], p[1] - o[1]),
        b = Math.hypot(e.offsetX - o[0], e.offsetY - o[1]);
      zoom(b / Math.max(1, a), (e.offsetX + o[0]) / 2, (e.offsetY + o[1]) / 2);
      moved = 99;
    } else {
      moved += Math.hypot(dx, dy);
      if (moved > 6) {
        mv.x -= dx / mv.s;
        mv.z -= dy / mv.s;
        redraw();
      }
    }
    p[0] = e.offsetX;
    p[1] = e.offsetY;
  });
  const up = (e) => {
    if (pts.delete(e.pointerId) && moved <= 6 && e.type === 'pointerup') {
      const r = mc.getBoundingClientRect(),
        x = mv.x + (e.offsetX - r.width / 2) / mv.s,
        z = mv.z + (e.offsetY - r.height / 2) / mv.s;
      goTo(x, -z, 170, eye.yaw, -0.3, 'fly');
      showMap(false);
      sync();
    }
  };
  mc.addEventListener('pointerup', up);
  mc.addEventListener('pointercancel', up);
  const zoom = (k, x, y) => {
    const r = mc.getBoundingClientRect(),
      s = Math.max(Math.min(r.width / 60000, r.height / 60000), Math.min(0.25, mv.s * k)),
      wx = mv.x + (x - r.width / 2) / mv.s,
      wz = mv.z + (y - r.height / 2) / mv.s;
    mv = { s, x: wx - (x - r.width / 2) / s, z: wz - (y - r.height / 2) / s };
    redraw();
  };
  mc.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY);
    },
    { passive: false },
  );
  const showMap = (on) => {
    $('map').hidden = !on;
    $('bmap').setAttribute('aria-expanded', on);
    if (on) {
      mv = null;
      redraw();
      list('');
      if (!touch) $('find').focus();
    } else canvas.focus();
  };
  const list = (q) => {
    const ul = $('list');
    ul.textContent = '';
    const add = (name, b, note, go) => {
      const li = document.createElement('li'),
        bt = document.createElement('button'),
        i = document.createElement('i'),
        d = document.createElement('div'),
        s = document.createElement('small');
      i.textContent = BORO[b][0];
      i.style.background = SOLID[b];
      d.textContent = name;
      s.textContent = note;
      d.append(s);
      bt.append(i, d);
      bt.onclick = () => {
        go();
        showMap(false);
        sync();
      };
      li.append(bt);
      ul.append(li);
    };
    q = q.trim().toLowerCase();
    if (!q) {
      for (const [n, b, note, ...a] of SPOTS) add(n, b, note, () => goTo(...a));
      return;
    }
    const rank = (n) => {
        n = n.toLowerCase();
        return n.startsWith(q) ? 0 : n.includes(' ' + q) ? 1 : n.includes(q) ? 2 : 9;
      },
      res = [];
    for (const s of SPOTS) res.push([rank(s[0]), 0, s[0], s[1], s[2], () => goTo(...s.slice(3))]);
    for (const [n, x, y, b] of city.hoods)
      res.push([rank(n), 1, n, b, 'Neighbourhood, ' + BORO[b][2], () => goTo(x, y - 260, 130, 1.5708, -0.3, 'fly')]);
    for (const [n, x, y, h, b] of city.landmarks)
      res.push([
        rank(n),
        2,
        n,
        b,
        `Building, ${h} m tall`,
        () => goTo(x - 60 - h * 0.7, y - 160 - h * 0.9, Math.max(50, h * 0.72), 1.0, -0.08, 'fly'),
      ]);
    const hit = res
      .filter((r) => r[0] < 9)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .slice(0, 40);
    for (const r of hit) add(...r.slice(2));
    if (!hit.length) {
      const li = document.createElement('li');
      li.textContent = 'No match. Try a neighbourhood or a building name.';
      li.style.padding = '10px 8px';
      ul.append(li);
    }
  };
  $('find').addEventListener('input', (e) => list(e.target.value));
  $('find').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('list').querySelector('button')?.click();
  });
  $('bmap').onclick = () => showMap($('map').hidden);
  $('mclose').onclick = () => showMap(false);
  addEventListener('resize', () => {
    if (!$('map').hidden) redraw();
  });

  // ---- look panel
  $('sgrade').innerHTML = Object.keys(GRADES)
    .map((k) => `<option>${k}</option>`)
    .join('');
  const bind = (id, k, chk) =>
    $(id).addEventListener(chk ? 'change' : 'input', (e) => {
      opt[k] = chk ? e.target.checked : +e.target.value;
      save();
    });
  bind('srain', 'rain');
  bind('sfog', 'fog');
  bind('sbloom', 'bloom');
  bind('crefl', 'refl', 1);
  bind('cdrops', 'drops', 1);
  bind('ctraf', 'traffic', 1);
  $('sgrade').onchange = (e) => {
    opt.grade = e.target.value;
    save();
  };
  $('stier').onchange = (e) => {
    setTier(e.target.value);
    save();
  };
  $('time').addEventListener('input', (e) => {
    opt.hour = +e.target.value;
    clock();
    save();
  });
  $('blook').onclick = () => {
    const h = $('look').hidden;
    $('look').hidden = !h;
    $('blook').setAttribute('aria-expanded', h);
  };
  $('bhide').onclick = () => {
    const b = document.body.classList.toggle('bare');
    $('bhide').textContent = b ? 'Show' : 'Hide';
    $('bhide').setAttribute('aria-pressed', b);
    $('bmap').hidden = $('blook').hidden = b;
    if (b) {
      $('look').hidden = true;
      $('blook').setAttribute('aria-expanded', false);
    }
  };
  const clock = () => {
    const h = opt.hour % 24,
      m = Math.floor(h * 60),
      H = Math.floor(m / 60),
      a = H % 12 || 12;
    $('clock').textContent = `${a}:${String(m % 60).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`;
  };
  if (touch) $('help').style.bottom = 'calc(max(14px, var(--sb)) + 214px)'; // clear of the stick and lift buttons
  const hint = () => {
    $('help').textContent = touch
      ? opt.mode === 'walk'
        ? 'Stick to walk. Drag the view to look.'
        : 'Stick to fly. Drag the view to look. Up and Down change height.'
      : opt.mode === 'walk'
        ? 'W A S D to walk, Shift to run. Drag to look. M for the map.'
        : 'W A S D to fly, E up, Q down, Shift faster. Drag to look. M for the map.';
    $('help').style.opacity = 1;
    clearTimeout(hint.t);
    hint.t = setTimeout(() => ($('help').style.opacity = 0), 9000);
  };
  const sync = () => {
    $('srain').value = opt.rain;
    $('sfog').value = opt.fog;
    $('sbloom').value = opt.bloom;
    $('crefl').checked = opt.refl;
    $('cdrops').checked = opt.drops;
    $('ctraf').checked = opt.traffic;
    $('sgrade').value = opt.grade;
    $('stier').value = opt.tier;
    $('time').value = opt.hour;
    clock();
    $('mwalk').setAttribute('aria-pressed', opt.mode === 'walk');
    $('mfly').setAttribute('aria-pressed', opt.mode !== 'walk');
    $('lift').hidden = !touch || opt.mode === 'walk';
    $('stick').hidden = !touch;
    hint();
  };
  const mode = (m) => {
    setMode(m);
    sync();
  };
  $('mwalk').onclick = () => mode('walk');
  $('mfly').onclick = () => {
    if (opt.mode === 'walk') eye.y += 6;
    mode('fly');
  };

  // ---- controls
  const keys = new Set(),
    typing = (e) => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox';
  let sx = 0,
    sy = 0,
    lift = 0;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('map').hidden) showMap(false);
      else if (!$('look').hidden) $('blook').click();
      return;
    }
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyM') {
      e.preventDefault();
      showMap($('map').hidden);
      return;
    }
    if (e.code === 'KeyF') {
      opt.mode === 'walk' ? $('mfly').click() : $('mwalk').click();
      return;
    }
    if (e.target.type === 'range' && e.code.startsWith('Arrow')) return;
    if (e.code === 'Space' && e.target.tagName === 'BUTTON') return;
    keys.add(e.code);
    if (/Arrow|Space/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  const drag = new Map();
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.focus();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = drag.get(e.pointerId);
    if (!p) return;
    const k = e.pointerType === 'touch' ? 0.0052 : 0.0034;
    eye.yaw += (e.clientX - p[0]) * k;
    eye.pitch += (e.clientY - p[1]) * k;
    p[0] = e.clientX;
    p[1] = e.clientY;
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => drag.delete(e.pointerId));
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (opt.mode !== 'walk') {
        const k = -e.deltaY * 0.0016 * Math.max(12, eye.y),
          c = Math.cos(eye.pitch);
        eye.vx += Math.cos(eye.yaw) * c * k;
        eye.vz -= Math.sin(eye.yaw) * c * k;
        eye.vy += Math.sin(eye.pitch) * k;
      }
    },
    { passive: false },
  );
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const st = $('stick'),
    nub = st.firstElementChild,
    sm = (e) => {
      const r = st.getBoundingClientRect();
      let x = (e.clientX - r.left - r.width / 2) / 46,
        y = (e.clientY - r.top - r.height / 2) / 46;
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      sx = x;
      sy = y;
      nub.style.transform = `translate(${x * 40}px,${y * 40}px)`;
    };
  st.addEventListener('pointerdown', (e) => {
    st.setPointerCapture(e.pointerId);
    sm(e);
  });
  st.addEventListener('pointermove', (e) => {
    if (st.hasPointerCapture(e.pointerId)) sm(e);
  });
  for (const n of ['pointerup', 'pointercancel'])
    st.addEventListener(n, () => {
      sx = sy = 0;
      nub.style.transform = '';
    });
  for (const [id, v] of [
    ['goup', 1],
    ['godn', -1],
  ]) {
    $(id).addEventListener('pointerdown', (e) => {
      $(id).setPointerCapture(e.pointerId);
      lift = v;
    });
    for (const n of ['pointerup', 'pointercancel']) $(id).addEventListener(n, () => (lift = 0));
    $(id).addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---- station sign
  let t = 0,
    done = false,
    since = 0;
  const where = () => {
    let m = 45,
      nm = '';
    for (const e of edges())
      if (e.nm)
        for (let i = 1; i < e.p.length; i++) {
          const a = e.p[i - 1],
            b = e.p[i],
            dx = b[0] - a[0],
            dz = b[2] - a[2],
            l = dx * dx + dz * dz || 1,
            k = Math.max(0, Math.min(1, ((eye.x - a[0]) * dx + (eye.z - a[2]) * dz) / l)),
            d = Math.hypot(a[0] + dx * k - eye.x, a[2] + dz * k - eye.z);
          if (d < m) {
            m = d;
            nm = e.nm;
          }
        }
    let h = '',
      hm = 1500;
    for (const [n, x, y] of city.hoods) {
      const d = Math.hypot(x - eye.x, -y - eye.z);
      if (d < hm) {
        hm = d;
        h = n;
      }
    }
    const b = boro(eye.x, eye.z),
      area = BORO[b][2];
    $('bul').textContent = BORO[b][0] || 'NY';
    $('bul').style.background = SOLID[b];
    $('bul').style.fontSize = b ? '' : '15px';
    if (!b) {
      // open water, or the land across it
      const land = probe.isPointInPath(paths[''], eye.x, eye.z);
      let wd = 1e9,
        wn = '';
      for (const [n, x, y] of WATER) {
        const d = Math.hypot(x - eye.x, y + eye.z);
        if (d < wd) {
          wd = d;
          wn = n;
        }
      }
      const side = eye.x < 6000 ? 'New Jersey' : 'Long Island',
        on = eye.y < 90 && nm ? nm : '';
      $('street').textContent = land ? on || h || side : on || wn;
      $('area').textContent = land ? (on || h ? side : 'Outside the city') : on ? wn : 'New York City';
      return;
    }
    const main = eye.y < 90 && nm ? nm : h || area;
    $('street').textContent = main;
    $('area').textContent = main === h || !h ? (main === area ? 'New York City' : area) : h === area ? area : `${h}, ${area}`;
  };
  sync();
  return {
    sync,
    tick(dt) {
      const k = (c) => (keys.has(c) ? 1 : 0);
      input.f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - sy;
      input.s = k('KeyD') - k('KeyA') + sx;
      input.u = k('KeyE') + k('Space') - k('KeyQ') - k('KeyC') + lift;
      input.fast = keys.has('ShiftLeft') || keys.has('ShiftRight') || (Math.hypot(sx, sy) > 0.97 && opt.mode === 'walk');
      eye.yaw += (k('ArrowLeft') - k('ArrowRight')) * dt * 1.5;
      t += dt;
      since += dt;
      if (!done) {
        const p =
          Math.min(1, (loaded.tex + loaded.n + (loaded.sky ? 2 : 0)) / 9) * 0.6 +
          (loaded.sky && loaded.pend !== undefined && loaded.n ? (1 - loaded.close / Math.max(1, loaded.closeAll)) * 0.4 : 0);
        if ($('prog')) $('prog').style.width = Math.max(2, p * 100) + '%';
        if ($('loadmsg'))
          $('loadmsg').textContent =
            `Loading real streets and buildings for all five boroughs. ${(loaded.bytes / 1e6).toFixed(1)} MB of map so far.`;
        if (loaded.sky && loaded.n && (loaded.close === 0 || since > 25)) {
          done = true;
          loaded.ready = 1;
          $('load')?.classList.add('off');
          setTimeout(() => $('load')?.remove(), 1000);
          hint();
        }
      }
      if (t > 0.5) {
        t = 0;
        where();
        if (!$('look').hidden) $('stats').textContent = `${(loaded.bytes / 1e6).toFixed(1)} MB of map streamed so far.`;
      }
    },
  };
}
