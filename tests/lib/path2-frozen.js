'use strict';
/* P13/D8 (v0.13.0): chuỗi step của grid-bfs, dijkstra, astar PHẢI không đổi so với bản phát hành 0.12.0 (commit 2c23ac7).
   Dựng môi trường "cũ" bằng cách phục vụ các file js/categories/grid-*.js + pathfinding.js từ git (chỉ đọc), rồi so JSON toàn bộ step
   (type, trường, line, msg) và state cuối trên P1–P15, lưới ngẫu nhiên và lưới sinh tự động. Không có git → ghi SKIP (đạt, kèm cảnh báo). */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const Hist = require('./history');
const U = require('./path1-util');

const OLD_FILES = ['js/categories/grid-data.js', 'js/categories/grid-gen.js', 'js/categories/grid-ref.js', 'js/categories/grid-msg.js', 'js/categories/grid-state.js',
  'js/categories/grid-test.js', 'js/categories/pathfinding.js', 'js/algorithms/pathfinding/grid-bfs.js', 'js/algorithms/pathfinding/dijkstra.js', 'js/algorithms/pathfinding/astar.js'];

function loadOld() {
  const real = fs.readFileSync, served = {};
  OLD_FILES.forEach(function (f) {
    const src = Hist.git(['show', Hist.COMMITS['0.12.0'] + ':' + f]);
    if (src === null) throw new Error('NOGIT');
    served[path.join(H.ROOT, f)] = src;
  });
  ['js/algorithms/pathfinding/greedy-best-first.js', 'js/algorithms/pathfinding/grid-dfs.js'].forEach(function (f) { served[path.join(H.ROOT, f)] = ''; }); // chưa có ở 0.12.0
  fs.readFileSync = function (p) { const k = path.resolve(String(p)); return served[k] !== undefined ? served[k] : real.apply(fs, arguments); };
  try { return H.load(); } finally { fs.readFileSync = real; }
}

function run(T, env) {
  let old;
  try { old = loadOld(); } catch (e) {
    if (e.message !== 'NOGIT') throw e;
    T.check('PATH2-frozen', true, 'SKIP: không đọc được git (' + e.message + '), bỏ qua so sánh với 0.12.0', true);
    return;
  }
  const AS = env.AS, OA = old.AS, bad = [];
  const cat = AS.getCategory('pathfinding'), ocat = OA.getCategory('pathfinding');
  const fixed = cat.test.inputs(AS.utils.createRng(5), 0).map(function (c) { return { name: c.name, input: c.input }; });
  const grids = fixed.concat(U.manyGrids(AS, 300, 8642).map(function (g) { return { name: 'rnd', input: g }; }),
    U.generated(AS, [9, 21, 41], 4).map(function (g) { return { name: g.kind + g.size, input: g.input }; }));
  let runs = 0;
  grids.forEach(function (g) {
    U.IDS.forEach(function (id) {
      runs++;
      const a = JSON.stringify(U.run(AS, id, g.input)), b = JSON.stringify(U.run(OA, id, g.input));
      if (a !== b && bad.length < 5) bad.push(id + ' ' + g.name + ': chuỗi step khác bản 0.12.0');
      const sa = cat.initState(g.input, AS.get(id)), sb = ocat.initState(g.input, OA.get(id));
      U.run(AS, id, g.input).forEach(function (st) { cat.applyStep(sa, st); });
      U.run(OA, id, g.input).forEach(function (st) { ocat.applyStep(sb, st); });
      if (JSON.stringify(sa) !== JSON.stringify(sb) && bad.length < 5) bad.push(id + ' ' + g.name + ': state cuối khác bản 0.12.0');
    });
  });
  const oldNames = ocat.test.inputs(OA.utils.createRng(5), 0).map(function (c) { return c.name; });
  const newNames = fixed.map(function (c) { return c.name; });
  const added = newNames.filter(function (n) { return oldNames.indexOf(n) < 0; });
  const kept = newNames.filter(function (n) { return oldNames.indexOf(n) >= 0; });
  if (kept.join('|') !== oldNames.join('|') || added.length !== 2 || !/^P14 /.test(added[0]) || !/^P15 /.test(added[1])) bad.push('danh sách ca cố định: chỉ được THÊM P14, P15 (' + oldNames.length + ' → ' + newNames.length + '; thêm: ' + added.join(',') + ')');
  T.check('PATH2-frozen', bad.length === 0, runs + ' lần chạy (' + fixed.length + ' ca cố định P1–P15 + 300 lưới ngẫu nhiên + 60 lưới sinh tự động) × {grid-bfs, dijkstra, astar}: JSON step (type, trường, line, msg) và state cuối giống hệt bản 0.12.0 (commit ' + Hist.COMMITS['0.12.0'] + '); ca cố định chỉ thêm P14, P15. Sai: ' + (bad.join(' | ') || 'không'));
}

module.exports = { run: run };
