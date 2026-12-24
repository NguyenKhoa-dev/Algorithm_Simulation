'use strict';
/* Rà soát tĩnh trên file đã đổi ở v0.13.0 (chỉ các file này): < 300 dòng, không import/export/console/DOM/hẹn giờ, không chuỗi version trong comment,
   không biến toàn cục mới, CSS swatch cell-num-h, file test path2-* < 300 dòng. */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const V = require('./version');

const JS = ['js/algorithms/pathfinding/greedy-best-first.js', 'js/algorithms/pathfinding/grid-dfs.js', 'js/categories/grid-state.js', 'js/categories/grid-ref.js',
  'js/categories/grid-msg.js', 'js/categories/grid-test.js', 'js/categories/pathfinding.js', 'js/renderers/grid-cells.js', 'js/core/namespace.js'];
const ALGO = JS.slice(0, 2);
const lines = function (f) { return H.read(f).split('\n').length - (H.read(f).endsWith('\n') ? 1 : 0); };

function run() {
  const res = [], add = function (id, ok, ev) { res.push({ id: id, ok: ok, evidence: ev }); };
  const big = JS.concat(['css/views.css']).filter(function (f) { return lines(f) >= 300; });
  add('PATH2-lines', big.length === 0, 'file đã đổi < 300 dòng: ' + JS.concat(['css/views.css']).map(function (f) { return path.basename(f) + '=' + lines(f); }).join(', '));
  const kw = JS.filter(function (f) { return /^\s*(import|export)\b/m.test(H.read(f)); });
  const cons = JS.filter(function (f) { return /console\.(log|debug)/.test(H.read(f)); });
  add('PATH2-noimport-console', kw.length === 0 && cons.length === 0, 'import/export: ' + (kw.join(',') || 'không') + '; console.log/debug: ' + (cons.join(',') || 'không'));
  const ver = JS.concat(['css/views.css', 'index.html']).filter(function (f) {
    return H.read(f).split('\n').some(function (l) { return /(\/\/|\/\*|\*|<!--)/.test(l) && /\bv?\d+\.\d+\.\d+\b/.test(l) && !/lucide@|tailwind|\.js\?|cdn/i.test(l) && !(f === 'js/core/namespace.js' && /VERSION/.test(l)); });
  });
  add('PATH2-noversion-comment', ver.length === 0, 'chuỗi version trong comment: ' + (ver.join(',') || 'không có'));
  const impure = ALGO.filter(function (f) { return /\b(document|window\.(?!AlgoSim)|setTimeout|setInterval|Promise|async|await|requestAnimationFrame|getContext)\b/.test(H.read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')); });
  add('PATH2-pure', impure.length === 0, 'thuật toán mới không động DOM/hẹn giờ/async: ' + (impure.join(',') || 'sạch'));
  const gen = ALGO.filter(function (f) { return !/^\(function \(AS\) \{\n  'use strict';/m.test(H.read(f)) || !/\}\)\(window\.AlgoSim\);\s*$/.test(H.read(f)); });
  add('PATH2-iife', gen.length === 0, 'file thuật toán mới bọc IIFE + use strict, không biến toàn cục: ' + (gen.join(',') || 'đạt'));
  const reg = ALGO.map(function (f) { return (H.read(f).match(/AS\.register\(/g) || []).length; });
  add('PATH2-register-once', reg.join() === '1,1', 'mỗi thuật toán gọi AS.register đúng một lần: ' + reg.join());
  const lg = H.read('css/views.css');
  add('PATH2-css-swatch', /\.legend-swatch\[data-token="cell-num-h"\]::after \{ content: "3"; \}/.test(lg) && /\[data-token="cell-num-g"\], \.legend-swatch\[data-token="cell-num-f"\], \.legend-swatch\[data-token="cell-num-h"\] \{[^}]*width: auto/.test(lg),
    'views.css: swatch cell-num-h dùng chung kiểu với num-g/num-f và hiện chữ "3"');
  const tl = fs.readdirSync(path.join(H.ROOT, 'tests/lib')).filter(function (n) { return /^path2-/.test(n); }).filter(function (n) { return lines('tests/lib/' + n) >= 300; });
  add('PATH2-testLines', tl.length === 0, 'file test path2-* đều < 300 dòng: ' + (tl.join(',') || 'đạt'));
  const idx = H.read('index.html'), cnt = ALGO.map(function (f) { return (idx.match(new RegExp('<script src="' + f.replace(/\./g, '\\.') + '"></script>', 'g')) || []).length; });
  add('PATH2-script-tags', cnt.join() === '1,1' && V.PATH_IDS.length === 5, 'mỗi file thuật toán mới đúng một thẻ <script>: ' + cnt.join());
  return res;
}

module.exports = { run: run };
