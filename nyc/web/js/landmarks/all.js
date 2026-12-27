// Made by tools/list.js from the files in this folder. Do not edit.
markFileRun('liberty', () => {
// Statue of Liberty. The star fort and pedestal come from map data; the copper figure stands on them.
landmark({
  name: 'Statue of Liberty',
  at: [-3761, -2303],
  yaw: 0,
  top: 93,
  range: 2600,
  build(L) {
    figure(L, 18);
  },
  far(L) {
    figure(L, 8);
  },
});
function figure(L, n) {
  const y = 46.9;
  L.mat('copper', [104, 158, 138]);
  L.lathe(0, 0, [[y, 5.2], [y + 2, 5], [y + 9, 4.3], [y + 17, 3.9], [y + 23, 3.5], [y + 27, 3], [y + 30, 3.1], [y + 32, 2.2], [y + 33.4, 1.1]], n);
  L.lathe(0, 0, [[y + 33.2, 1.1], [y + 34, 1.55], [y + 35.6, 1.7], [y + 37, 1.45], [y + 38, 0.8], [y + 38.4, 0]], n);
  L.rod([-2.4, 0, y + 30.5], [-3.7, 0, y + 36], 1, 8);
  L.rod([-3.7, 0, y + 36], [-3.9, 0, y + 42.6], 0.7, 8);
  L.mat('glow', [255, 190, 90]);
  L.lathe(-3.9, 0, [[y + 43.4, 1], [y + 44.6, 1.15], [y + 46.1, 0]], 8);
}

});
