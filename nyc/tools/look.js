// Take pictures of the map and lay them out on one sheet.
//   node tools/look.js OUT.jpg [options] VIEW VIEW ...
// VIEW  x,n,h,yaw,pitch[,hour[,mode]]   x metres east, n metres north, h metres above the ground there
//       @id[,distance[,height[,bearing[,hour]]]]   a landmark, seen from `bearing` degrees (0 = from the east, 90 = from the north)
// options  --size 640x360  --tier low|medium|high  --rain 0..1  --fog 0..1  --grade "Neon noir"
//          --only id,id    load only these add-on files (landmarks or street life)
//          --solo          no surrounding city: just the land and the add-ons. Much faster
//          --wait 4        run street life for this many seconds before each picture
const { serve, slot, browser } = require('./lib.js'),
  fs = require('fs');
(async () => {
  const a = process.argv.slice(2),
    out = a.shift(),
    o = { size: '640x360', tier: 'medium', wait: '3' },
    views = [];
  while (a.length) {
    const k = a.shift();
    if (k === '--solo') o.solo = 1;
    else if (k.startsWith('--')) o[k.slice(2)] = a.shift();
    else views.push(k);
  }
  const [W, H] = o.size.split('x').map(Number),
    t0 = Date.now();
  await slot();
  const srv = await serve(),
    b = await browser(),
    p = await b.newPage({ viewport: { width: W, height: H } });
  let n = 0;
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text()) && n++ < 12)
      console.log('[' + m.type() + ']', m.text().slice(0, 1200));
  });
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message, (e.stack || '').slice(0, 500)));
  await p.addInitScript((t) => localStorage.setItem('nyc-look', JSON.stringify({ tier: t })), o.tier);
  const q = new URLSearchParams({ still: 1, ...(o.only !== undefined && { only: o.only }), ...(o.solo && { solo: 1 }) });
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?${q}`);
  await p
    .waitForFunction(() => window.NYC && NYC.loaded.sky, null, { timeout: 60000 })
    .catch(() => console.log('the page did not start'));
  const info = await p.evaluate(
    async ({ views, o, W, H }) => {
      const cols = Math.ceil(Math.sqrt(views.length)),
        c = document.createElement('canvas');
      c.width = cols * W;
      c.height = Math.ceil(views.length / cols) * H;
      const x = c.getContext('2d'),
        r = [];
      if (o.rain !== undefined) NYC.opt.rain = +o.rain;
      if (o.fog !== undefined) NYC.opt.fog = +o.fog;
      if (o.grade) NYC.opt.grade = o.grade;
      document.getElementById('load')?.remove();
      for (let i = 0; i < views.length; i++) {
        let v = views[i].split(',');
        if (v[0][0] === '@') {
          const L = NYC.landmarks.get(v[0].slice(1));
          if (!L) {
            r.push('no landmark ' + v[0]);
            continue;
          }
          const d = +(v[1] || Math.max(60, L.top * 1.4)),
            h = +(v[2] || 2 + L.top * 0.45),
            be = ((v[3] === undefined || v[3] === '' ? 225 : +v[3]) * Math.PI) / 180,
            X = L.x + Math.cos(be) * d,
            Y = L.n + Math.sin(be) * d,
            abs = L.gy + h,
            aim = L.gy + (L.look ?? L.top * 0.45);
          v = [X, Y, Math.max(1.6, abs - NYC.ground(X, -Y)), be + Math.PI, Math.atan2(aim - abs, d), v[4] || 20.4, 'fly'];
        }
        const [px, pn, ph, yaw, pitch, hour, mode] = v;
        NYC.goTo(+px, +pn, +ph, +yaw, +pitch, mode || 'fly');
        if (hour) NYC.opt.hour = +hour;
        const t = performance.now();
        for (;;) {
          NYC.step(0.13);
          if ((NYC.loaded.pend === 0 && NYC.settled()) || performance.now() - t > 30000) break;
          await new Promise((r) => setTimeout(r, 30));
        }
        for (let k = 0; k < +o.wait / 0.08; k++) NYC.step(0.08);
        NYC.goTo(+px, +pn, +ph, +yaw, +pitch, mode || 'fly', true);
        NYC.render(20 + i);
        x.drawImage(document.getElementById('view'), (i % cols) * W, ((i / cols) | 0) * H, W, H);
        const g = NYC.renderer.info.render;
        r.push({
          view: views[i],
          eye: [NYC.eye.x, NYC.eye.y, NYC.eye.z].map((v) => +v.toFixed(1)).join(),
          tris: g.triangles,
          draws: g.calls,
          glError: NYC.renderer.getContext().getError(),
        });
      }
      return {
        r,
        url: c.toDataURL('image/jpeg', 0.9),
        marks: [...NYC.landmarks.values()]
          .filter((l) => l.tris)
          .map((l) => `${l.id}: ${l.tris} triangles near, ${l.farTris} far, ${l.top.toFixed(0)} m tall`),
        life: NYC.life(),
      };
    },
    { views, o, W, H },
  );
  for (const l of info.r) console.log(JSON.stringify(l));
  if (o.only) for (const l of [...info.marks, ...info.life]) console.log(l);
  fs.mkdirSync(require('path').dirname(require('path').resolve(out)), { recursive: true });
  fs.writeFileSync(out, Buffer.from(info.url.split(',')[1], 'base64'));
  console.log('saved', out, Date.now() - t0 + ' ms');
  await b.close();
  srv.close();
  process.exit(0);
})().catch((e) => {
  console.log('FAILED', e.message);
  process.exit(1);
});
