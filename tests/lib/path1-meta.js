'use strict';
/* Khai báo nhóm Tìm đường (T1, T2, T5, T8), metadata + mã giả 3 thuật toán đối chiếu nguyên văn với spec (P9, B1). */
const H = require('./harness');
const V = require('./version');
const U = require('./path1-util');
const eq = H.eq;

// Trích khối ``` đầu tiên sau tiêu đề chứa "pseudocode" hoặc "Mã giả" của file spec; bỏ số dòng ở đầu
function specPseudo(file) {
  const md = H.read(file);
  const i = md.search(/###? [0-9.]*\s*(`pseudocode`|Mã giả)/);
  const block = /```\n([\s\S]*?)```/.exec(md.slice(i))[1];
  const rows = block.split('\n').filter(Boolean);
  const w = /^\s*\d+\s+/.exec(rows[0])[0].length; // bề rộng cột số dòng, lấy từ dòng 1 (không thụt)
  return rows.map(function (l) { return l.slice(w); });
}

// description: ghép mọi chuỗi '...' từ dòng "description" tới hết cụm
function specDescription(file) {
  const md = H.read(file);
  const i = md.indexOf('description');
  const seg = md.slice(i, md.indexOf('\n\n', i) > 0 ? md.indexOf('\n\n', i) : undefined).replace(/^description[^']*?(?=')/, '');
  const m = seg.match(/'((?:[^'\\]|\\.)*)'/g) || [];
  return m.map(function (x) { return x.slice(1, -1); }).join('');
}

const SPECS = {
  'grid-bfs': 'docs/specs/v0.12.0-grid-bfs.md', dijkstra: 'docs/specs/v0.12.0-dijkstra.md', astar: 'docs/specs/v0.12.0-astar.md',
  'greedy-best-first': 'docs/specs/v0.13.0-greedy-best-first.md', 'grid-dfs': 'docs/specs/v0.13.0-grid-dfs.md'
};
const META = {
  'grid-bfs': { name: 'Breadth-First Search (BFS)', complexity: { best: 'O(1)', avg: 'O(V)', worst: 'O(V)', space: 'O(V)' }, weighted: false, optimal: false, heuristic: false, priority: 'g', legendTags: ['label-g'], lines: 10 },
  dijkstra: { name: 'Dijkstra', complexity: { best: 'O(1)', avg: 'O(V log V)', worst: 'O(V log V)', space: 'O(V)' }, weighted: true, optimal: true, heuristic: false, priority: 'g', legendTags: ['label-g'], lines: 13 },
  astar: { name: 'A* (Manhattan)', complexity: { best: 'O(1)', avg: 'O(V log V)', worst: 'O(V log V)', space: 'O(V)' }, weighted: true, optimal: true, heuristic: true, priority: 'g+h', legendTags: ['label-f'], lines: 14 },
  'greedy-best-first': { name: 'Greedy Best-First Search', complexity: { best: 'O(1)', avg: 'O(V log V)', worst: 'O(V log V)', space: 'O(V)' }, weighted: false, optimal: false, heuristic: true, priority: 'h', legendTags: ['label-h'], lines: 10 },
  'grid-dfs': { name: 'Depth-First Search (DFS)', complexity: { best: 'O(1)', avg: 'O(V)', worst: 'O(V)', space: 'O(V)' }, weighted: false, optimal: false, heuristic: false, priority: 'lifo', legendTags: ['label-g'], lines: 12 }
};

function registryTests(T, env) {
  const AS = env.AS, cats = AS.listCategories(), cat = AS.getCategory('pathfinding');
  T.check('PATH-T1', eq(cats.map(function (c) { return c.id + ':' + c.enabled; }), ['sorting:true', 'searching:true', 'graph:true', 'pathfinding:true']) && cat.name === 'Tìm đường' && cat.icon === 'route' &&
    cats.every(function (c) { return c.enabled; }), 'listCategories: ' + cats.map(function (c) { return c.id + ':' + c.enabled; }) + ' (không còn nhóm enabled:false ⇒ không tab "Sắp ra mắt")');
  T.check('PATH-T1-order', eq(AS.listByCategory('pathfinding').map(function (a) { return a.id; }), V.PATH_IDS), 'thứ tự đăng ký: ' + AS.listByCategory('pathfinding').map(function (a) { return a.id; }));
  const s = cat.inputSchema;
  T.check('PATH-T2', eq(s.size, { label: 'Số cột', min: 9, max: 41, step: 2, default: 21 }) && eq(s.kinds.map(function (k) { return k.id + '/' + k.label; }), ['empty/Trống', 'walls/Tường ngẫu nhiên', 'maze/Mê cung', 'terrain/Địa hình có chi phí', 'blocked/Không có đường']) &&
    s.defaultKind === 'walls' && s.target === undefined && s.options === undefined && s.manual.inputMode === 'text' && s.manual.label === 'Nhập tay' && s.manual.inputLabel === 'Nhập lưới' &&
    s.manual.placeholder === 'VD: S..#/.#../...E' && s.manual.inputHint === 'Mỗi hàng là một dãy ký tự, các hàng cách nhau bởi dấu /. S = bắt đầu, E = đích, # = tường, . = ô trống, chữ số 2–9 = ô có chi phí cao (1 như ô trống). Tối đa 25 hàng × 41 cột.' &&
    cat.canvasLabel === 'Lưới ô vuông mô phỏng thuật toán tìm đường' && cat.sizeOf({ cols: 17 }) === 17 && cat.renderer === 'grid-cells' &&
    cat.makeInput === undefined && cat.pickTarget === undefined, 'inputSchema khớp §4.2 (size, 5 kind, defaultKind, manual.*), không target/options, canvasLabel, sizeOf = cols');
  const sk = cat.statKeys.map(function (k) { return k.key + '/' + k.label + '/' + JSON.stringify(k.inc); });
  const lg = cat.legend.map(function (l) { return l.key + (l.tag ? '@' + l.tag : ''); });
  T.check('PATH-T5', eq(cat.stepTypes, ['open', 'close', 'skip', 'check', 'found', 'notFound', 'path', 'done']) &&
    eq(sk, ['closed/Ô đã duyệt/{"close":1}', 'checks/Ô kề đã xét/{"check":1}', 'opens/Lượt vào tập mở/{"open":1}']) &&
    eq(lg, ['cell-empty', 'cell-wall', 'cell-cost', 'cell-open', 'cell-closed', 'cell-current', 'cell-check', 'cell-path', 'cell-start', 'cell-goal', 'cell-num-g@label-g', 'cell-num-f@label-f', 'cell-num-h@label-h']) &&
    eq(cat.stepFilters.map(function (f) { return f.id + ':' + f.types.join('+'); }), ['expand:close+skip', 'open:open', 'check:check', 'result:found+notFound+path+done']) &&
    eq(cat.infoFields.map(function (f) { return f.key + '/' + f.label + '/' + !!f.summary; }), ['weighted/Dùng chi phí ô/false', 'optimal/Bảo đảm chi phí nhỏ nhất/true', 'heuristic/Dùng heuristic/false']) &&
    eq(cat.resultColumn.map(function (c) { return c.label + '/' + (typeof c.value); }), ['Chi phí đường đi/function', 'Số ô trên đường/function', 'Kết luận/undefined']),
  'stepTypes, statKeys (3), legend (13, tag label-g/label-f/label-h; nhãn cell-num-g đổi), stepFilters (4), infoFields (3), resultColumn (3) đúng §7');
}

function metaTests(T, env) {
  const AS = env.AS, bad = [];
  V.PATH_IDS.forEach(function (id) {
    const a = AS.get(id), m = META[id];
    ['name', 'weighted', 'optimal', 'heuristic', 'priority'].forEach(function (k) { if (a[k] !== m[k]) bad.push(id + '.' + k + '=' + a[k]); });
    if (!eq(a.complexity, m.complexity)) bad.push(id + '.complexity ' + JSON.stringify(a.complexity));
    if (!eq(a.legendTags, m.legendTags)) bad.push(id + '.legendTags');
    if (a.category !== 'pathfinding' || a.heuristic !== (a.priority === 'g+h' || a.priority === 'h')) bad.push(id + ' category/heuristic≡(priority∈{g+h,h})');
    const ps = specPseudo(SPECS[id]);
    if (ps.length !== m.lines || !eq(a.pseudocode, ps)) bad.push(id + '.pseudocode ≠ spec (' + a.pseudocode.length + ' dòng vs ' + ps.length + '): ' + JSON.stringify(ps.filter(function (x, i) { return x !== a.pseudocode[i]; }).slice(0, 2)));
    const d = specDescription(SPECS[id]);
    if (!d || a.description !== d) bad.push(id + '.description ≠ spec');
    if (typeof a.verify !== 'function') bad.push(id + ' thiếu verify riêng');
    if (a.pseudocode.length > 15 || a.pseudocode.some(function (l) { return /^\s*\d+[ .)]/.test(l); })) bad.push(id + ' mã giả >15 dòng hoặc có số dòng');
  });
  T.check('PATH-meta', bad.length === 0, '5 thuật toán: metadata (name, complexity, weighted/optimal/heuristic/priority, legendTags), pseudocode (10/13/14/10/12 dòng) và description khớp NGUYÊN VĂN spec trích tự động. Sai: ' + (bad.join(' | ') || 'không'));
}

function selfTestTests(T, env) {
  const AS = env.AS;
  const r = AS.selfTest({ verbose: false });
  T.check('PATH-T8', r.ok === true && r.failures.length === 0 && r.algorithms === V.ALL_ALGO_COUNT && r.cases === V.SELFTEST_CASES,
    'selfTest: ok=' + r.ok + ', ' + r.algorithms + ' thuật toán, ' + r.cases + ' ca, lỗi=' + r.failures.length);
  const cat = AS.getCategory('pathfinding'), list = cat.test.inputs(AS.utils.createRng(1), 30);
  const names = list.map(function (c) { return c.name; });
  const need = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11', 'P12', 'P13', 'P14', 'P15'].filter(function (p) { return !names.some(function (n) { return n.indexOf(p + ' ') === 0; }); });
  const g = list.filter(function (c) { return c.name.indexOf('G ') === 0; });
  T.check('PATH-T8-cases', need.length === 0 && g.length === 10 + 30 && list.length === 15 + 40, 'test.inputs(rng, 30): ' + list.length + ' ca; thiếu ca quy ước: ' + (need.join(',') || 'không') + '; ca G: ' + g.length + ' (10 cố định + 30 ngẫu nhiên)');
}

module.exports = { registryTests: registryTests, metaTests: metaTests, selfTestTests: selfTestTests, specPseudo: specPseudo };
