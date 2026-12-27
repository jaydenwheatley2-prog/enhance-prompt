// Write js/landmarks/all.js and js/life/list.js from the files present. The dev server makes them on the fly; hosting needs the files.
const { listFile, bundle, ids } = require('./lib.js'),
  fs = require('fs'),
  js = __dirname + '/../web/js/';
fs.writeFileSync(js + 'landmarks/all.js', '// Made by tools/list.js from the files in this folder. Do not edit.\n' + bundle());
fs.writeFileSync(js + 'life/list.js', listFile('life'));
console.log('landmarks', ids('landmarks').length, 'street life', ids('life').length);
