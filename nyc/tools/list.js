// Write js/landmarks/all.js, js/ground/all.js and js/life/list.js from the files present. The dev server makes them on the fly; hosting needs the files.
const { listFile, bundle, ids } = require('./lib.js'),
  fs = require('fs'),
  js = __dirname + '/../web/js/';
for (const d of ['landmarks', 'ground'])
  fs.writeFileSync(
    js + d + '/all.js',
    '// Made by tools/list.js from the files in this folder. Do not edit.\n' + bundle(undefined, undefined, d),
  );
fs.writeFileSync(js + 'life/list.js', listFile('life'));
console.log('landmarks', ids('landmarks').length, 'ground', ids('ground').length, 'street life', ids('life').length);
