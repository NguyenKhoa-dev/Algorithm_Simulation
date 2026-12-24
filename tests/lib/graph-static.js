'use strict';
/* Rà soát tĩnh phát hành 0.9.0 (spec nhóm G14-G17, design D1-D7, K1). Trả về mảng { id, ok, evidence }. */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const V = require('./version');
const Hist = require('./history');

const NEW_JS = ['js/categories/graph-data.js', 'js/categories/graph-msg.js', 'js/categories/graph-test.js', 'js/categories/graph.js',
  'js/renderers/graph-nodes.js', 'js/renderers/graph-strip.js', 'js/algorithms/graph/bfs.js', 'js/algorithms/graph/dfs.js', 'js/ui/input-extras.js',
  'js/categories/graph-gen.js', 'js/categories/graph-ref.js', 'js/categories/graph-cases.js', 'js/renderers/graph-layout.js', 'js/renderers/graph-style.js'].concat(
  ['connected-components', 'cycle-detection', 'bipartite-check', 'topo-kahn', 'topo-dfs'].map(function (id) { return 'js/algorithms/graph/' + id + '.js'; }));
const CHANGED_JS = ['js/app.js', 'js/categories/upcoming.js', 'js/core/registry.js', 'js/core/selftest.js', 'js/ui/compare-view.js', 'js/ui/sidebar.js', 'js/ui/single-view.js'];
const CSS = ['css/layout.css', 'css/step-panel.css', 'css/tokens.css', 'css/views.css'];
const ALGO = ['js/algorithms/graph/bfs.js', 'js/algorithms/graph/dfs.js'].concat(['connected-components', 'cycle-detection', 'bipartite-check', 'topo-kahn', 'topo-dfs'].map(function (id) { return 'js/algorithms/graph/' + id + '.js'; }));

const TOKENS = {
  dark: { 'graph-node-unvisited': '#7d86b8', 'graph-node-frontier': '#56b4e9', 'graph-node-current': '#f0e442', 'graph-node-finished': '#2fbf8f', 'graph-node-unreachable': '#e8743b', 'graph-node-text': '#e8eaf6',
    'graph-node-text-on': '#0b1020', 'graph-start': '#f2f4ff', 'graph-edge': '#6b75a8', 'graph-edge-examined': '#b9c0ee', 'graph-edge-active': '#f0e442', 'graph-edge-tree': '#2fbf8f' },
  light: { 'graph-node-unvisited': '#6a729f', 'graph-node-frontier': '#0072b2', 'graph-node-current': '#8a6d00', 'graph-node-finished': '#00806a', 'graph-node-unreachable': '#c24e00', 'graph-node-text': '#1a1d33',
    'graph-node-text-on': '#ffffff', 'graph-start': '#1a1d33', 'graph-edge': '#7a83b0', 'graph-edge-examined': '#3b4170', 'graph-edge-active': '#8a6d00', 'graph-edge-tree': '#00806a' }
};

const lines = function (f) { return H.read(f).split('\n'); };

function fileRules() {
  const bad = [];
  NEW_JS.concat(CHANGED_JS, CSS).forEach(function (f) {
    const l = lines(f);
    if (l.length >= 300) bad.push(f + ' ' + l.length + ' dòng');
    l.forEach(function (t, i) {
      const at = f + ':' + (i + 1) + ' ';
      if (/\.js$/.test(f) && /^\s*(import|export)\b/.test(t)) bad.push(at + 'import/export');
      if (/\.js$/.test(f) && /console\.(log|debug)/.test(t)) bad.push(at + 'console.log/debug');
      if (/\d+\.\d+\.\d+/.test(t)) bad.push(at + 'chuỗi version');
    });
  });
  NEW_JS.forEach(function (f) {
    const txt = H.read(f);
    if (!/\(function \(AS\) \{\s*\n\s*'use strict';/.test(txt) || !/\}\)\(window\.AlgoSim\);\s*$/.test(txt)) bad.push(f + ' thiếu IIFE use strict');
    if (lines(f).some(function (t) { return /^(var|let|const|function)\s/.test(t); })) bad.push(f + ' khai báo cấp cao nhất');
    if (!/^\/\*.*[ăâêôơưđáàạảãéèẹẻẽíìịỉĩóòọỏõúùụủũýỳỵỷỹ]/.test(txt)) bad.push(f + ' comment đầu file không phải tiếng Việt');
    if (/\bwindow\.(?!AlgoSim)/.test(txt) && !/renderers/.test(f)) bad.push(f + ' đụng window khác AlgoSim');
  });
  ALGO.concat(['js/categories/graph-data.js', 'js/categories/graph-msg.js', 'js/categories/graph-test.js', 'js/categories/graph.js', 'js/categories/graph-gen.js', 'js/categories/graph-ref.js', 'js/categories/graph-cases.js']).forEach(function (f) {
    if (/\b(setTimeout|setInterval|Promise|async |await |document|getElementById|querySelector)\b/.test(H.read(f))) bad.push(f + ' dùng DOM/hẹn giờ/async');
  });
  return bad;
}

function run() {
  const res = [];
  const add = function (id, ok, ev) { res.push({ id: id, ok: !!ok, evidence: ev }); };
  const bad = fileRules();
  add('G16-files', bad.length === 0, bad.slice(0, 5).join(' | ') || NEW_JS.length + ' file mới + ' + CHANGED_JS.length + ' JS + ' + CSS.length + ' CSS đã đổi: < 300 dòng (graph-data=' + lines('js/categories/graph-data.js').length + '), IIFE, không import/export, không console.log/debug, không chuỗi version, không biến toàn cục, thuật toán/dữ liệu không DOM/hẹn giờ');
  // core/ui/app không chứa logic hay chuỗi riêng nhóm
  const generic = [];
  fs.readdirSync(path.join(H.ROOT, 'js/core')).map(function (n) { return 'js/core/' + n; })
    .concat(fs.readdirSync(path.join(H.ROOT, 'js/ui')).map(function (n) { return 'js/ui/' + n; }), ['js/app.js']).forEach(function (f) {
      lines(f).forEach(function (t, i) { if (/graph|directed|\bbfs\b|\bdfs\b|\bvisit\b|\bfrontier\b/i.test(t)) generic.push(f + ':' + (i + 1) + ': ' + t.trim()); });
    });
  add('G16-generic', generic.length === 0, generic.slice(0, 3).join(' | ') || 'js/core, js/ui, js/app.js không chứa graph/directed/bfs/dfs/visit/frontier (không nhánh theo id nhóm)');
  // Script: đúng một thẻ, đúng vị trí
  const html = H.read('index.html');
  const order = H.scriptOrder();
  const cnt = NEW_JS.map(function (f) { return order.filter(function (o) { return o === f; }).length; });
  const at = function (f) { return order.indexOf(f); };
  const chain = function (list) { return list.every(function (f, i) { return i === 0 || at(list[i - 1]) < at(f); }); };
  const adjacent = function (list) { return list.every(function (f, i) { return i === 0 || at(list[i - 1]) + 1 === at(f); }); };
  const g = function (x) { return 'js/algorithms/graph/' + x + '.js'; };
  const ordOk = chain(['searching', 'graph-gen', 'graph-data', 'graph-ref', 'graph-msg', 'graph-mst', 'graph-cases', 'graph-test', 'graph', 'grid-data', 'pathfinding', 'upcoming'].map(function (x) { return 'js/categories/' + x + '.js'; })) &&
    chain(['array-search', 'graph-strip', 'graph-strip-mst', 'graph-layout', 'graph-style', 'graph-weights', 'graph-nodes', 'grid-style', 'grid-cells'].map(function (x) { return 'js/renderers/' + x + '.js'; })) &&
    adjacent(['js/algorithms/searching/ternary.js'].concat(['bfs', 'dfs', 'connected-components', 'cycle-detection', 'bipartite-check', 'topo-kahn', 'topo-dfs', 'prim', 'kruskal'].map(g), ['grid-bfs', 'dijkstra', 'astar', 'greedy-best-first', 'grid-dfs'].map(function (x) { return 'js/algorithms/pathfinding/' + x + '.js'; }), ['js/ui/view-utils.js'])) &&
    at('js/ui/controls.js') < at('js/ui/input-extras.js') && at('js/ui/input-extras.js') + 1 === at('js/ui/sidebar.js');
  const css = (html.match(/css\/[a-z-]+\.css/g) || []).join();
  add('G16-script', cnt.every(function (c) { return c === 1; }) && ordOk && css === 'css/tokens.css,css/base.css,css/layout.css,css/views.css,css/explain.css,css/controls.css,css/step-panel.css', 'mỗi file mới đúng một thẻ <script> (' + cnt.join('') + '), thứ tự nạp đúng spec đợt §4.8 (categories, renderers, 9 thuật toán đồ thị liền nhau sau ternary (v0.11: thêm graph-mst, graph-strip-mst, graph-weights, prim, kruskal), input-extras ngay trước sidebar); thứ tự CSS không đổi');
  // Khung không đổi so với 0.8.0 (git chỉ đọc)
  const ch = Hist.git(['diff', '--name-only', Hist.COMMITS['0.8.0']]);
  if (ch === null) { res.push({ id: 'G14-frozen', ok: true, warn: true, evidence: 'SKIP: không có git' }); } else {
    const files = ch.split('\n').filter(Boolean);
    const frozen = ['js/core/player.js', 'js/core/stats.js', 'js/core/utils.js', 'js/ui/step-model.js', 'js/ui/virtual-list.js', 'js/ui/step-panel.js', 'js/ui/controls.js', 'js/ui/view-utils.js',
      'js/renderers/array-bars.js', 'js/renderers/array-search.js', 'js/categories/sorting.js', 'js/categories/searching.js', 'css/base.css', 'css/controls.css'];
    const PATCH_0131 = ['js/ui/step-panel.js', 'js/ui/sidebar.js']; // bản vá 0.13.1 chỉ được đổi đúng hai file này
    const touched = files.filter(function (f) { return PATCH_0131.indexOf(f) < 0 && frozen.indexOf(f) >= 0 || /^js\/algorithms\/(sorting|searching)\//.test(f) && Hist.explainOnly(f) !== true; });
    const allowed = ['CHANGELOG.md', 'README.md', 'index.html', 'js/app.js', 'js/categories/upcoming.js', 'js/core/namespace.js', 'js/core/registry.js', 'js/core/selftest.js', 'js/ui/compare-view.js',
      'js/ui/sidebar.js', 'js/ui/single-view.js', 'js/core/explain-check.js', 'css/explain.css'].concat(CSS, PATCH_0131);
    const later = /^js\/(algorithms\/pathfinding\/|categories\/(grid-|pathfinding)|renderers\/grid-|categories\/graph-mst|renderers\/graph-(strip-mst|weights)|algorithms\/graph\/(prim|kruskal))/;
    const unexpected = files.filter(function (f) { return /^(js|css)\//.test(f) && allowed.indexOf(f) < 0 && NEW_JS.indexOf(f) < 0 && !later.test(f) && Hist.explainOnly(f) !== true; });
    add('G14-frozen', touched.length === 0 && unexpected.length === 0, 'so với 0.8.0: không đổi player/stats/utils/step-model/virtual-list/step-panel/controls/view-utils, array-bars/array-search, sorting.js/searching.js, 16 thuật toán Sắp xếp + Tìm kiếm. Đổi ngoài dự kiến: ' + (touched.concat(unexpected).join(', ') || 'không'));
  }
  // Tài liệu và phiên bản
  const cl = H.read('CHANGELOG.md'), rd = H.read('README.md');
  // Mục lịch sử [0.9.0] (phiên bản hiện tại do test 49/50/53 kiểm theo V.VERSION)
  const m = new RegExp('^## \\[0\\.9\\.0\\] - ' + (V.HISTORY_DATES['0.9.0'] || V.RELEASE_DATE) + '\\n### Added\\n([\\s\\S]*?)\\n\\n### Changed\\n([\\s\\S]*?)\\n\\n## \\[0\\.8\\.0\\]', 'm').exec(cl);
  add('G17', !!m && /BFS/.test(m[1]) && /DFS/.test(m[1]) && /Sắp xếp và Tìm kiếm giữ nguyên/.test(m[2]) && /bfs\.js/.test(rd) && /dfs\.js/.test(rd) && /graph-nodes/.test(rd) && /input-extras/.test(rd),
    'CHANGELOG có mục lịch sử [0.9.0]: mục Added nhắc BFS/DFS + Changed ghi nhận tổng quát hóa, README nhắc bfs.js/dfs.js/graph-nodes/input-extras: ' + !!m);
  // Design D1, D5, D7, K1
  const tk = H.read('css/tokens.css');
  const root = tk.slice(0, tk.indexOf('html.light {')), light = tk.slice(tk.indexOf('html.light {'));
  const tbad = [];
  [['dark', root], ['light', light]].forEach(function (p) {
    Object.keys(TOKENS[p[0]]).forEach(function (k) {
      const mm = new RegExp('--' + k + ':\\s*(#[0-9a-fA-F]{6})').exec(p[1]);
      if (!mm || mm[1].toLowerCase() !== TOKENS[p[0]][k]) tbad.push(p[0] + ' ' + k + '=' + (mm && mm[1]));
    });
  });
  add('D1', tbad.length === 0, '12 token --graph-* × 2 theme đúng giá trị K5. Sai: ' + (tbad.join(', ') || 'không'));
  const vc = H.read('css/views.css'), sp = H.read('css/step-panel.css'), ly = H.read('css/layout.css');
  const keys = ['unvisited', 'frontier', 'current', 'finished', 'unreachable', 'activeEdge', 'treeEdge', 'start'];
  const miss = keys.filter(function (k) { return vc.indexOf('data-token="' + k + '"') < 0; })
    .concat(['visit', 'push', 'pop', 'edge'].filter(function (t) { return sp.indexOf('data-type="' + t + '"') < 0; }),
      ['.switch-track', '.switch-thumb', '.switch-state', '.switch-input:focus-visible', '.opt-row'].filter(function (c) { return ly.indexOf(c) < 0; }));
  add('D5', miss.length === 0, '8 swatch legend, 4 chấm panel, công tắc (track/thumb/state/focus/opt-row) có CSS. Thiếu: ' + (miss.join(', ') || 'không'));
  const ids = ['input-size-label', 'input-manual-label', 'input-manual-hint', 'options-block', 'input-options'].filter(function (i) { return html.indexOf('id="' + i + '"') < 0; });
  const hintHidden = /<p id="input-manual-hint"[^>]*class="[^"]*\bhidden\b/.test(html) && /<div id="options-block" class="hidden/.test(html);
  add('K1', ids.length === 0 && hintHidden && /aria-describedby="input-manual-hint input-manual-error"/.test(html), 'index.html có 5 id mới, #input-manual-hint và #options-block mặc định hidden, aria-describedby cập nhật. Thiếu: ' + (ids.join(',') || 'không'));
  return res;
}

module.exports = { run: run };
