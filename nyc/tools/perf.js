// Measure speed, memory and download size.
//   node tools/perf.js [--phone] [--tier high] [--base OTHER/web] [--only ids] [VIEW ...]
// With --base, the other copy is measured too, in turns with this one, and the change is shown.
// VIEW is x,n,h,yaw,pitch,hour. Times come from a machine without a graphics card, so "draw" is a stand-in for shader work:
// compare it only between two runs of the same view.
const { serve, slot, browser } = require('./lib.js'),
  path = require('path');
const a = process.argv.slice(2),
  o = { tier: '' },
  views = [];
while (a.length) {
  const k = a.shift();
  if (k === '--phone') o.phone = 1;
  else if (k.startsWith('--')) o[k.slice(2)] = a.shift();
  else views.push(k);
}
if (!views.length) views.push('1186,5262,1.8,1.22,0.05,20', '884,-800,1.8,1.55,0.08,14', '-900,-1500,120,1.2,-0.05,20');
const patch = () => {
  // count what the page asks of the graphics card
  const G = WebGL2RenderingContext.prototype,
    c = (window.__c = { buf: 0, tex: 0, prog: 0, uni: 0, up: 0 }),
    bs = new WeakMap(),
    ts = new WeakMap();
  let vao = null,
    now = {};
  const B = {
    0x8058: 4,
    0x881a: 8,
    0x8c3a: 4,
    0x822d: 2,
    0x8229: 1,
    0x822b: 2,
    0x81a6: 4,
    0x81a5: 2,
    0x8cac: 4,
    0x88f0: 4,
    0x8814: 16,
    0x822e: 4,
    0x822f: 4,
    0x8c41: 3,
    0x8c43: 4,
  };
  const w = (n, f) => {
    const q = G[n];
    G[n] = function (...x) {
      f.call(this, x);
      return q.apply(this, x);
    };
  };
  w('bindBuffer', ([t, b]) => (now[t] = b));
  w('bindTexture', ([t, b]) => (now['t' + t] = b));
  w('bindRenderbuffer', ([, b]) => (now.r = b));
  w('bufferData', ([t, d]) => {
    const n = typeof d === 'number' ? d : d?.byteLength || 0,
      b = now[t];
    if (b) ((c.buf += n - (bs.get(b) || 0)), bs.set(b, n));
    c.up += n;
  });
  w('bufferSubData', ([, , d, , l]) => (c.up += l ? l * d.BYTES_PER_ELEMENT : d.byteLength));
  w('deleteBuffer', ([b]) => b && ((c.buf -= bs.get(b) || 0), bs.delete(b)));
  const tex = (k, n) => k && ((c.tex += n - (ts.get(k) || 0)), ts.set(k, n));
  w('texStorage2D', ([t, l, f, W, H]) => tex(now['t' + t], W * H * (B[f] || 4) * (l > 1 ? 4 / 3 : 1)));
  w('texStorage3D', ([t, l, f, W, H, D]) => tex(now['t' + t], W * H * D * (B[f] || 4) * (l > 1 ? 4 / 3 : 1)));
  w('texImage2D', ([t, l, f, W, H]) => l === 0 && typeof H === 'number' && tex(now['t' + t], W * H * (B[f] || 4)));
  w('renderbufferStorage', ([, f, W, H]) => tex(now.r, W * H * (B[f] || 4)));
  w('renderbufferStorageMultisample', ([, s, f, W, H]) => tex(now.r, W * H * s * (B[f] || 4)));
  w('deleteTexture', ([b]) => b && ((c.tex -= ts.get(b) || 0), ts.delete(b)));
  w('deleteRenderbuffer', ([b]) => b && ((c.tex -= ts.get(b) || 0), ts.delete(b)));
  w('useProgram', () => c.prog++);
  for (const n of [
    'uniform1f',
    'uniform1i',
    'uniform2fv',
    'uniform3fv',
    'uniform4fv',
    'uniform2f',
    'uniform3f',
    'uniform4f',
    'uniformMatrix4fv',
    'uniformMatrix3fv',
  ])
    w(n, () => c.uni++);
};
async function open(b, root) {
  const srv = await serve(0, root),
    ctx = await b.newContext(
      o.phone
        ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
        : { viewport: { width: 1280, height: 720 } },
    ),
    p = await ctx.newPage();
  let bytes = 0;
  p.on('response', async (r) => {
    try {
      bytes += (await r.body()).length;
    } catch {}
  });
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('[error]', m.text().slice(0, 300)));
  await p.addInitScript(patch);
  if (o.tier) await p.addInitScript((t) => localStorage.setItem('nyc-look', JSON.stringify({ tier: t })), o.tier);
  const t = Date.now();
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?still=1${o.only !== undefined ? '&only=' + o.only : ''}`);
  await p.waitForFunction(() => window.NYC && NYC.loaded.sky, null, { timeout: 90000 });
  return { p, srv, ctx, start: Date.now() - t, bytes: () => bytes };
}
const at = (P, v) =>
  P.p.evaluate(async (v) => {
    const [x, n, h, yaw, pitch, hour] = v.split(',').map(Number);
    NYC.goTo(x, n, h, yaw, pitch, 'fly');
    NYC.opt.hour = hour || 14;
    const t0 = performance.now(),
      gl = NYC.renderer.getContext();
    let stall = 0,
      l = t0;
    // streaming: the longest single hold-up of the page is what a visitor feels as a stutter
    for (;;) {
      const s = performance.now();
      NYC.step(0.13);
      stall = Math.max(stall, performance.now() - s);
      if ((NYC.loaded.pend === 0 && NYC.settled()) || performance.now() - t0 > 40000) break;
      l = performance.now();
      await new Promise((r) => setTimeout(r, 16));
      stall = Math.max(stall, performance.now() - l - 16);
    }
    const stream = performance.now() - t0,
      px = new Uint8Array(4),
      med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
    for (let i = 0; i < 40; i++) NYC.step(0.05);
    NYC.goTo(x, n, h, yaw, pitch, 'fly', true);
    NYC.render(20);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const st = [],
      su = [],
      fu = [],
      c0 = { ...__c };
    for (let i = 0; i < 9; i++) {
      let t = performance.now();
      for (let k = 0; k < 8; k++) NYC.step(0.016);
      st.push((performance.now() - t) / 8);
      t = performance.now();
      NYC.render(20);
      su.push(performance.now() - t);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      fu.push(performance.now() - t);
    }
    const g = NYC.renderer.info;
    return {
      'stream ms': stream,
      'longest stall ms': stall,
      'step ms': med(st),
      'submit ms': med(su),
      'draw ms': med(fu),
      'draw calls': g.render.calls,
      'k triangles': g.render.triangles / 1e3,
      'programs used': (__c.prog - c0.prog) / 9,
      'uniform calls': (__c.uni - c0.uni) / 9,
      'KB uploaded a frame': (__c.up - c0.up) / 9 / 1024,
      'buffer MB': __c.buf / 1048576,
      'texture MB': __c.tex / 1048576,
      'JS heap MB': performance.memory.usedJSHeapSize / 1048576,
    };
  }, v);
(async () => {
  await slot();
  const b = await browser(),
    P = [await open(b)];
  if (o.base) P.push(await open(b, path.resolve(o.base)));
  const f = (v) => (v < 10 ? v.toFixed(2) : v.toFixed(0)),
    row = (k, x) =>
      console.log(
        k.padEnd(22) +
          x.map((v) => f(v).padStart(9)).join('') +
          (x[1] ? `${(((x[0] - x[1]) / x[1]) * 100).toFixed(0)}%`.padStart(8) : ''),
      );
  console.log(o.phone ? 'phone' : 'desktop', await P[0].p.evaluate(() => NYC.opt.tier), o.base ? '   this, base, change' : '');
  row(
    'start ms',
    P.map((q) => q.start),
  );
  for (const v of views) {
    const r = [];
    for (const q of P) r.push(await at(q, v));
    console.log('\nview ' + v);
    for (const k in r[0])
      row(
        k,
        r.map((q) => q[k]),
      );
  }
  row(
    '\nMB downloaded',
    P.map((q) => q.bytes() / 1048576),
  );
  await b.close();
  for (const q of P) q.srv.close();
  process.exit(0);
})().catch((e) => {
  console.log('FAILED', e.message);
  process.exit(1);
});
