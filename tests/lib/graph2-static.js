'use strict';
/* Rà soát tĩnh đợt Đồ thị đợt 2 (W12, W13): file mới/đổi < 300 dòng, không import/export, không console.log/debug, không chuỗi version trong comment,
   không toàn cục ngoài AlgoSim, core/ui/app không đổi (so với 0.10.0), token dark+light, thứ tự <script>. Trả về mảng { id, ok, evidence }. */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const Hist = require('./history');
const V = require('./version');

const lines = function (f) { return H.read(f).split('\n'); };
const JS = ['js/categories/graph-mst.js', 'js/renderers/graph-weights.js', 'js/renderers/graph-strip-mst.js', 'js/algorithms/graph/prim.js', 'js/algorithms/graph/kruskal.js',
  'js/categories/graph-gen.js', 'js/categories/graph-data.js', 'js/categories/graph-ref.js', 'js/categories/graph-msg.js', 'js/categories/graph.js', 'js/categories/graph-test.js',
  'js/categories/graph-cases.js', 'js/renderers/graph-nodes.js', 'js/renderers/graph-style.js', 'js/renderers/graph-strip.js'].concat(
  V.GRAPH_IDS.map(function (id) { return 'js/algorithms/graph/' + id + '.js'; }));
const CSS = ['css/tokens.css', 'css/views.css', 'css/step-panel.css'];

function run() {
  const res = [];
  const add = function (id, ok, ev) { res.push({ id: id, ok: !!ok, evidence: ev }); };
  const big = JS.concat(CSS).filter(function (f) { return lines(f).length >= 300; }).map(function (f) { return f + ' ' + lines(f).length; });
  add('W12-lines', big.length === 0, big.join(', ') || (JS.length + CSS.length) + ' file JS/CSS mới/đổi đều < 300 dòng (lớn nhất ' + Math.max.apply(null, JS.concat(CSS).map(function (f) { return lines(f).length; })) + ')');
  const hits = [];
  JS.forEach(function (f) {
    const src = H.read(f);
    if (/^\s*(import|export)\s/m.test(src)) hits.push(f + ': import/export');
    if (/console\.(log|debug)/.test(src)) hits.push(f + ': console.log/debug');
    if (/\b\d+\.\d+\.\d+\b/.test(src.split('\n').filter(function (l) { return /\/\/|\/\*|\*\//.test(l); }).join('\n'))) hits.push(f + ': chuỗi version trong comment');
    if (!/^\/\*[\s\S]*?\*\/\s*\n?\(function \(AS\) \{\n  'use strict';/.test(src) && !/^\/\/[^\n]*\n\(function \(AS\) \{/.test(src) && !/\(function \(AS\) \{\s*\n\s*'use strict';/.test(src)) hits.push(f + ': không bọc IIFE + use strict');
  });
  ['js/algorithms/graph/prim.js', 'js/algorithms/graph/kruskal.js'].forEach(function (f) {
    if (/document|window\.(?!AlgoSim)|setTimeout|setInterval|requestAnimationFrame|Promise|async |await |\bnew Date\b|Math\.random/.test(H.read(f).replace(/\(window\.AlgoSim\)/g, ''))) hits.push(f + ': DOM/hẹn giờ/async/ngẫu nhiên');
  });
  add('W12-forbidden', hits.length === 0, hits.join(' | ') || JS.length + ' file JS: không import/export, console.log/debug, version trong comment; có IIFE; Prim/Kruskal không DOM/hẹn giờ/async/random');
  // Không toàn cục mới: nạp toàn bộ chỉ để lại window.AlgoSim và sandbox không rò rỉ
  const env = H.load();
  const leaked = Object.keys(env.sandbox).filter(function (k) { return ['window', 'console', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'structuredClone'].indexOf(k) < 0; });
  add('W12-globals', Object.keys(env.window).join() === 'AlgoSim' && leaked.length === 0 && !!env.AS.graphMst && !!env.AS.graphWeights && !!env.AS.graphStripMst, 'window chỉ có AlgoSim; không rò rỉ toàn cục; AS.graphMst/graphWeights/graphStripMst có mặt: ' + (leaked.join(',') || 'không rò rỉ'));
  // core/ui/app không đổi so với 0.10.0 (trừ namespace)
  const ch = Hist.git(['diff', '--name-only', Hist.COMMITS['0.10.0']]);
  if (ch === null) { res.push({ id: 'W12-frozen', ok: true, warn: true, evidence: 'SKIP: không có git' }); } else {
    const files = ch.split('\n').filter(Boolean).filter(function (f) { return /^js\/(core|ui)\//.test(f) || f === 'js/app.js'; }).filter(function (f) { return f !== 'js/core/namespace.js' && f !== 'js/ui/step-panel.js' && f !== 'js/ui/sidebar.js' && Hist.V0140_FILES.indexOf(f) < 0; }); // bản vá 0.13.1 chỉ đổi đúng hai file ui này
    add('W12-frozen', files.length === 0, files.join(', ') || 'js/core (trừ namespace.js), js/ui, js/app.js không đổi so với 0.10.0');
  }
  // Token mới có đủ dark/light
  const css = H.read('css/tokens.css');
  const li = css.indexOf('\nhtml.light');
  const miss = [];
  ['graph-edge-mst', 'graph-edge-rejected', 'graph-edge-pq', 'graph-weight-text', 'graph-weight-bg'].forEach(function (n) {
    const re = new RegExp('--' + n + ':\\s*#[0-9a-fA-F]{6}');
    if (!re.test(css.slice(0, li))) miss.push('dark ' + n);
    if (!re.test(css.slice(li))) miss.push('light ' + n);
  });
  add('W9-tokens', miss.length === 0, miss.join(', ') || '5 token mới (edge-mst/rejected/pq, weight-text/bg) có cả dark lẫn light');
  // Mọi file mới/đổi của test graph2-* < 300 dòng
  const tl = fs.readdirSync(path.join(H.ROOT, 'tests/lib')).filter(function (n) { return /^graph2-/.test(n); }).filter(function (n) { return lines('tests/lib/' + n).length >= 300; });
  add('W12-testLines', tl.length === 0, tl.join(', ') || 'file test graph2-* đều < 300 dòng');
  // Thứ tự script đợt này
  const order = H.scriptOrder();
  const at = function (f) { return order.indexOf(f); };
  const seq = ['js/categories/graph-msg.js', 'js/categories/graph-mst.js', 'js/categories/graph-cases.js', 'js/categories/graph-test.js', 'js/categories/graph.js', 'js/categories/grid-data.js', 'js/categories/pathfinding.js', 'js/categories/upcoming.js'];
  const rseq = ['js/renderers/graph-strip.js', 'js/renderers/graph-strip-mst.js', 'js/renderers/graph-layout.js', 'js/renderers/graph-style.js', 'js/renderers/graph-weights.js', 'js/renderers/graph-nodes.js', 'js/renderers/grid-style.js', 'js/renderers/grid-cells.js'];
  const chain = function (l) { return l.every(function (f, i) { return at(f) >= 0 && (i === 0 || at(l[i - 1]) < at(f)); }); };
  const once = JS.slice(0, 5).concat(['js/ui/view-utils.js']).every(function (f) { return order.filter(function (o) { return o === f; }).length === 1; });
  add('W12-scriptOrder', chain(seq) && chain(rseq) && at('js/algorithms/graph/topo-dfs.js') + 1 === at('js/algorithms/graph/prim.js') && at('js/algorithms/graph/prim.js') + 1 === at('js/algorithms/graph/kruskal.js') &&
    at('js/algorithms/graph/kruskal.js') + 1 === at('js/algorithms/pathfinding/grid-bfs.js') && at('js/algorithms/pathfinding/grid-dfs.js') + 1 === at('js/ui/view-utils.js') && once, 'thứ tự <script> đợt 2: categories (msg → mst → cases → test → graph), renderers (strip → strip-mst → layout → style → weights → nodes), topo-dfs → prim → kruskal → ui; mỗi file đúng một thẻ');
  const html = H.read('index.html');
  add('W9-legendComment', /mstEdge\|rejectedEdge\|pqEdge\|weight\)/.test(html), 'comment tpl-legend-item liệt kê data-token mới');
  return res;
}

module.exports = { run: run };
