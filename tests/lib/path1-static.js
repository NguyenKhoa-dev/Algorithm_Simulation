'use strict';
/* Rà soát tĩnh nhóm Tìm đường (T14, T15, P11): file mới/đổi < 300 dòng, không import/export, không console.log/debug, không version trong comment,
   thuật toán không DOM/hẹn giờ, không toàn cục mới, core/ui không đổi và không chứa chuỗi riêng nhóm, thứ tự <script>, token dark+light, swatch + chấm panel. */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const Hist = require('./history');
const V = require('./version');

const lines = function (f) { return H.read(f).split('\n'); };
const CAT = ['grid-data', 'grid-gen', 'grid-ref', 'grid-msg', 'grid-state', 'grid-test', 'pathfinding', 'upcoming'].map(function (n) { return 'js/categories/' + n + '.js'; });
const JS = CAT.concat(['js/renderers/grid-style.js', 'js/renderers/grid-cells.js', 'js/core/namespace.js'], V.PATH_IDS.map(function (id) { return 'js/algorithms/pathfinding/' + id + '.js'; }));
const CSS = ['css/tokens.css', 'css/views.css', 'css/step-panel.css'];
const TOK = ['empty', 'wall', 'cost', 'cost-mark', 'open', 'closed', 'closed-edge', 'current', 'check', 'path', 'path-line', 'start', 'goal', 'text', 'text-on', 'gap', 'ring', 'unreach'];

function run() {
  const res = [];
  const add = function (id, ok, ev) { res.push({ id: id, ok: !!ok, evidence: ev }); };
  const big = JS.concat(CSS).filter(function (f) { return lines(f).length >= 300; }).map(function (f) { return f + ' ' + lines(f).length; });
  add('PATH-lines', big.length === 0, big.join(', ') || (JS.length + CSS.length) + ' file JS/CSS mới/đổi đều < 300 dòng (lớn nhất ' + Math.max.apply(null, JS.concat(CSS).map(function (f) { return lines(f).length; })) + ')');
  const hits = [];
  JS.forEach(function (f) {
    const src = H.read(f);
    if (/^\s*(import|export)\s/m.test(src)) hits.push(f + ': import/export');
    if (/console\.(log|debug)/.test(src)) hits.push(f + ': console.log/debug');
    const comments = (src.match(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g) || []).join('\n');
    if (f !== 'js/core/namespace.js' && /\b\d+\.\d+\.\d+\b|\bv\d+\.\d+/.test(comments)) hits.push(f + ': chuỗi version trong comment');
    if (!/\(function \(AS\) \{\s*\n\s*'use strict';/.test(src) && f !== 'js/core/namespace.js') hits.push(f + ': không bọc IIFE + use strict');
    if (f !== 'js/core/namespace.js' && !/[ăâđêôơưáàảãạéèíìóòúùýỳ]/i.test(comments)) hits.push(f + ': comment không có tiếng Việt');
  });
  const pure = V.PATH_IDS.map(function (id) { return 'js/algorithms/pathfinding/' + id + '.js'; }).concat(['js/categories/grid-data.js', 'js/categories/grid-gen.js', 'js/categories/grid-ref.js', 'js/categories/grid-msg.js', 'js/categories/grid-state.js', 'js/categories/grid-test.js', 'js/categories/pathfinding.js']);
  pure.forEach(function (f) {
    const src = H.read(f).replace(/\(window\.AlgoSim\)/g, '');
    const m = src.match(/\bdocument\b|\bwindow\b|setTimeout|setInterval|requestAnimationFrame|Promise|\basync\b|\bawait\b|new Date|performance\./);
    if (m) hits.push(f + ': ' + m[0]);
    if (/Math\.random/.test(src) && f !== 'js/categories/grid-gen.js') hits.push(f + ': Math.random');
  });
  const gen = H.read('js/categories/grid-gen.js');
  if (/Math\.random/.test(gen.replace(/rng \|\| Math\.random/, ''))) hits.push('grid-gen.js: Math.random ngoài giá trị mặc định của rng');
  add('PATH-forbidden', hits.length === 0, hits.join(' | ') || JS.length + ' file JS: không import/export, console.log/debug, version trong comment, có IIFE + use strict + comment tiếng Việt; thuật toán và file nhóm không DOM/hẹn giờ/async/Date; Math.random chỉ là mặc định của rng');
  const env = H.load();
  const leaked = Object.keys(env.sandbox).filter(function (k) { return ['window', 'console', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'structuredClone'].indexOf(k) < 0; });
  const AS = env.AS;
  add('PATH-globals', Object.keys(env.window).join() === 'AlgoSim' && leaked.length === 0 && ['gridData', 'gridGen', 'gridRef', 'gridMsg', 'gridState', 'gridTest', 'gridStyle'].every(function (k) { return !!AS[k]; }),
    'window chỉ có AlgoSim; không rò rỉ toàn cục; AS.gridData/gridGen/gridRef/gridMsg/gridState/gridTest/gridStyle có mặt (' + (leaked.join(',') || 'không rò rỉ') + ')');
  // T14: core/ui/app không đổi (so với bản 0.11.0 đã commit, cả file chưa theo dõi) và không chứa chuỗi riêng nhóm
  const st = Hist.git(['status', '--porcelain']), df = Hist.git(['diff', '--name-only', Hist.COMMITS['0.11.0']]);
  if (st === null || df === null) { res.push({ id: 'PATH-T14-frozen', ok: true, warn: true, evidence: 'SKIP: không có git' }); } else {
    const all = st.split('\n').map(function (l) { return l.slice(3).replace(/"/g, ''); }).concat(df.split('\n')).filter(Boolean);
    const touched = all.filter(function (f) { return (/^js\/(core|ui)\//.test(f) || f === 'js/app.js') && f !== 'js/core/namespace.js' && f !== 'js/ui/step-panel.js' && f !== 'js/ui/sidebar.js' && Hist.V0140_FILES.indexOf(f) < 0; }); // bản vá 0.13.1 chỉ đổi đúng hai file ui này
    const others = all.filter(function (f) { return /^js\/(categories|renderers|algorithms)\//.test(f) && !/grid-|pathfinding|upcoming/.test(f) && Hist.explainOnly(f) !== true; });
    add('PATH-T14-frozen', touched.length === 0 && others.length === 0, 'so với 0.11.0: js/core (trừ namespace.js), js/ui, js/app.js, mọi file nhóm cũ không đổi. Đổi ngoài dự kiến: ' + (touched.concat(others).join(', ') || 'không'));
  }
  const gen2 = [];
  fs.readdirSync(path.join(H.ROOT, 'js/ui')).map(function (n) { return 'js/ui/' + n; }).concat(['js/app.js', 'js/core/utils.js', 'js/core/stats.js', 'js/core/registry.js', 'js/core/player.js', 'js/core/selftest.js']).forEach(function (f) {
    H.read(f).split('\n').forEach(function (l, i) { if (/pathfinding|gridData|gridState|gridRef|gridMsg|gridTest|grid-cells|\bgridGen\b|AS\.grid/.test(l)) gen2.push(f + ':' + (i + 1) + ' ' + l.trim()); });
  });
  add('PATH-T14-generic', gen2.length === 0, gen2.slice(0, 3).join(' | ') || 'js/core, js/ui, js/app.js không chứa pathfinding/gridData/gridState/gridRef/gridMsg/grid-cells (không nhánh theo nhóm)');
  // Thứ tự script và CSS
  const order = H.scriptOrder(), at = function (f) { return order.indexOf(f); }, html = H.read('index.html');
  const seq = ['graph.js', 'grid-data.js', 'grid-gen.js', 'grid-ref.js', 'grid-msg.js', 'grid-state.js', 'grid-test.js', 'pathfinding.js', 'upcoming.js'].map(function (n) { return 'js/categories/' + n; });
  const once = JS.filter(function (f) { return /^js\/(categories|renderers|algorithms)\//.test(f); }).concat(['js/renderers/grid-style.js']).every(function (f) { return order.filter(function (o) { return o === f; }).length === 1; });
  const css = (html.match(/css\/[a-z-]+\.css/g) || []).join();
  const tags = (html.match(/<script\b/g) || []).length;
  add('PATH-scripts', seq.every(function (f, i) { return i === 0 || at(seq[i - 1]) + 1 === at(f); }) && at('js/renderers/graph-nodes.js') + 1 === at('js/renderers/grid-style.js') && at('js/renderers/grid-style.js') + 1 === at('js/renderers/grid-cells.js') &&
    at('js/algorithms/graph/kruskal.js') + 1 === at('js/algorithms/pathfinding/grid-bfs.js') && at('js/algorithms/pathfinding/grid-bfs.js') + 1 === at('js/algorithms/pathfinding/dijkstra.js') && at('js/algorithms/pathfinding/dijkstra.js') + 1 === at('js/algorithms/pathfinding/astar.js') &&
    at('js/algorithms/pathfinding/astar.js') + 1 === at('js/algorithms/pathfinding/greedy-best-first.js') && at('js/algorithms/pathfinding/greedy-best-first.js') + 1 === at('js/algorithms/pathfinding/grid-dfs.js') && at('js/algorithms/pathfinding/grid-dfs.js') + 1 === at('js/ui/view-utils.js') && once && css === 'css/tokens.css,css/base.css,css/layout.css,css/views.css,css/explain.css,css/controls.css,css/step-panel.css' && tags === order.length + 3,
  'thứ tự <script> đúng spec §10 (graph → grid-data/gen/ref/msg/state/test → pathfinding → upcoming; graph-nodes → grid-style → grid-cells; kruskal → grid-bfs → dijkstra → astar → greedy → dfs → ui); mỗi file một thẻ (' + order.length + ' thẻ nội bộ); thứ tự CSS không đổi');
  // Token dark + light, swatch legend, chấm panel
  const tcss = H.read('css/tokens.css'), li = tcss.indexOf('html.light {'), miss = [];
  TOK.forEach(function (n) {
    const re = new RegExp('--grid-' + n + ':\\s*#[0-9a-fA-F]{6}');
    if (!re.test(tcss.slice(0, li))) miss.push('dark ' + n);
    if (!re.test(tcss.slice(li))) miss.push('light ' + n);
  });
  add('PATH-tokens', miss.length === 0, miss.join(', ') || TOK.length + ' token --grid-* có cả dark lẫn light');
  const views = H.read('css/views.css'), sp = H.read('css/step-panel.css');
  const cats = AS.getCategory('pathfinding').legend.map(function (l) { return l.key; });
  const noSw = cats.filter(function (k) { return views.indexOf('data-token="' + k + '"') < 0; });
  const noDot = ['open', 'close', 'skip', 'check', 'path'].filter(function (t) { return sp.indexOf('.step-row-dot[data-type="' + t + '"]') < 0; });
  const undef = (views + sp).match(/var\(--grid-[a-z-]+\)/g).map(function (x) { return x.slice(4, -1); }).filter(function (n, i, a) { return a.indexOf(n) === i && TOK.indexOf(n.slice(7)) < 0; });
  add('PATH-css', noSw.length === 0 && noDot.length === 0 && undef.length === 0, 'swatch legend đủ ' + cats.length + ' key; chấm panel đủ 5 type; mọi var(--grid-*) trong CSS đều là token đã định nghĩa. Thiếu swatch: ' + (noSw.join(',') || 'không') + '; thiếu chấm: ' + (noDot.join(',') || 'không') + '; var lạ: ' + (undef.join(',') || 'không'));
  // File test mới < 300 dòng
  const tl = fs.readdirSync(path.join(H.ROOT, 'tests/lib')).filter(function (n) { return /^path1-/.test(n); }).filter(function (n) { return lines('tests/lib/' + n).length >= 300; });
  add('PATH-testLines', tl.length === 0, tl.join(', ') || 'file test path1-* đều < 300 dòng');
  return res;
}

module.exports = { run: run };
