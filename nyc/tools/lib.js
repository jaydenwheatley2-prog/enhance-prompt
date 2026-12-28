// Shared by the test tools: a small file server for web/, a queue so only a few browsers run at once, and a browser.
const fs = require('fs'),
  path = require('path'),
  http = require('http'),
  WEB = path.join(__dirname, '../web');
const TYPE = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.css': 'text/css',
};
const ids = (d, root = WEB) =>
  fs
    .readdirSync(path.join(root, 'js', d))
    .filter((f) => f.endsWith('.js') && f !== 'list.js' && f !== 'all.js')
    .map((f) => f.slice(0, -3))
    .sort();
// js/landmarks/all.js, js/ground/all.js and js/life/list.js are made from whatever files are in the folder, so nobody edits a shared list
const listFile = (d, root) =>
  `// Made by tools/list.js from the files in this folder. Do not edit.\nexport default ${JSON.stringify(ids(d, root))};\n`;
// every landmark (or ground) file in one script. Files that do not parse are left out, and reported
const bundle = (only, root = WEB, dir = 'landmarks') =>
  ids(dir, root)
    .filter((i) => only === undefined || only.split(',').includes(i))
    .map((i) => {
      const src = fs.readFileSync(path.join(root, 'js', dir, i + '.js'), 'utf8');
      try {
        new (require('vm').Script)(`(() => {${src}\n})`, { filename: i + '.js' });
      } catch (e) {
        const m = `${i}.js does not parse: ${e.message} ${String(e.stack).split('\n')[0]}`;
        console.error(m);
        return only === undefined ? '' : `postMessage({type:'error',of:'landmark',id:'${i}',msg:${JSON.stringify(m)}});`;
      }
      return `markFileRun('${i}', () => {\n${src}\n});\n`;
    })
    .join('');
exports.bundle = bundle;
exports.ids = ids;
exports.listFile = listFile;
exports.serve = (port = 0, root = WEB) =>
  new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]),
        m = u.match(/^\/js\/(life)\/list\.js$/),
        g = u.match(/^\/js\/(landmarks|ground)\/all\.js$/),
        only = new URL(q.url, 'http://x').searchParams.get('only') ?? undefined,
        f = path.join(root, u === '/' ? 'index.html' : u);
      try {
        const b = m ? listFile(m[1], root) : g ? bundle(only, root, g[1]) : f.startsWith(root) ? fs.readFileSync(f) : null;
        if (b === null) throw 0;
        r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
        r.end(b);
      } catch {
        r.writeHead(404);
        r.end();
      }
    });
    s.listen(port, '127.0.0.1', () => ok(s));
  });
// at most N browsers across every process on this machine
const Q = '/tmp/nyc-slots',
  N = 3;
exports.slot = async () => {
  fs.mkdirSync(Q, { recursive: true });
  for (;;) {
    for (let i = 0; i < N; i++) {
      const f = `${Q}/${i}`;
      try {
        fs.writeFileSync(f, String(process.pid), { flag: 'wx' });
        process.on('exit', () => {
          try {
            fs.unlinkSync(f);
          } catch {}
        });
        return;
      } catch {
        try {
          process.kill(+fs.readFileSync(f, 'utf8'), 0);
        } catch (e) {
          if (e.code === 'ESRCH')
            try {
              fs.unlinkSync(f);
            } catch {}
        }
      }
    }
    await new Promise((r) => setTimeout(r, 200 + Math.random() * 300));
  }
};
exports.browser = () =>
  require('playwright').chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
