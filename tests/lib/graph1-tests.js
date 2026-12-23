'use strict';
/* Kiểm thử 5 thuật toán Đồ thị đợt 1 (spec v0.10.0: CC*, CD*, B*, K*): metadata, ví dụ U/U'/D/D', ca biên, ngẫu nhiên so với
   mô hình tham chiếu độc lập (graph1-ref.js), kết luận, state và verify. Gọi từ tests/run-selftest.js nhóm graph1. */
const H = require('./harness');
const R = require('./graph1-ref');
const eq = H.eq;

const IDS = ['connected-components', 'cycle-detection', 'bipartite-check', 'topo-kahn', 'topo-dfs'];
const NAMES = { 'connected-components': 'Connected Components (BFS)', 'cycle-detection': 'Cycle Detection (DFS)', 'bipartite-check': 'Bipartite Check (BFS)', 'topo-kahn': 'Topological Sort (Kahn)', 'topo-dfs': 'Topological Sort (DFS)' };
const TASK = { 'connected-components': 'components', 'cycle-detection': 'cycle', 'bipartite-check': 'bipartite', 'topo-kahn': 'topo-kahn', 'topo-dfs': 'topo-dfs' };
const REQ = { 'connected-components': { directed: false }, 'bipartite-check': { directed: false }, 'topo-kahn': { directed: true }, 'topo-dfs': { directed: true } };
const TAGS = { 'connected-components': ['components', 'tree'], 'cycle-detection': ['finished', 'tree', 'cycle'], 'bipartite-check': ['sides', 'tree', 'cycle'], 'topo-kahn': ['finished', 'stuck'], 'topo-dfs': ['finished', 'tree', 'cycle'] };
const LINES = { // type → line hợp lệ theo mã giả từng thuật toán (edge: tập)
  'connected-components': { visit: [4, 10], push: [5, 11], pop: [7], edge: [9] },
  'cycle-detection': { push: [2], visit: [3], edge: [5, 7], cycle: [8], pop: [9] },
  'bipartite-check': { visit: [3, 9], push: [4, 10], pop: [6], edge: [8, 11], cycle: [12] },
  'topo-kahn': { visit: [4, 11], push: [5, 12], pop: [7], edge: [9] },
  'topo-dfs': { push: [2], visit: [3], edge: [5, 6], cycle: [5], pop: [7] }
};
const applies = function (id, directed) { return !REQ[id] || REQ[id].directed === directed; };

function mk(AS, n, edges, directed) {
  return AS.getCategory('graph').makeInput({ n: n, edges: edges, pos: AS.graphData.circleLayout(n), layout: 'circle' }, 0, { directed: !!directed });
}
const parseE = function (s) { return s.split(',').map(function (x) { return x.trim().split(/->|-/).map(Number); }).filter(function (e) { return e.length === 2; }); };
const run = function (AS, id, input) { return AS.utils.collectSteps(AS.get(id), input).steps; };
const count = function (st, t) { return st.filter(function (s) { return s.type === t; }).length; };

function metaTests(T, env) {
  const AS = env.AS;
  const PC = { 'cycle-detection': 13, 'bipartite-check': 13, 'topo-kahn': 14 };
  IDS.forEach(function (id) {
    const a = AS.get(id);
    const bad = [];
    if (!a) { T.check('META-' + id, false, 'chưa đăng ký'); return; }
    if (a.name !== NAMES[id]) bad.push('name ' + a.name);
    if (a.category !== 'graph' || a.shortestPath !== false || a.wholeGraph !== true || a.task !== TASK[id]) bad.push('category/shortestPath/wholeGraph/task');
    if (!eq(a.complexity, { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' })) bad.push('complexity');
    if (!eq(a.requires, REQ[id])) bad.push('requires ' + JSON.stringify(a.requires));
    if (!eq(a.legendTags, TAGS[id])) bad.push('legendTags ' + JSON.stringify(a.legendTags));
    if (a.pseudocode.length < 1 || a.pseudocode.length > 15 || (PC[id] && a.pseudocode.length !== PC[id])) bad.push('pseudocode ' + a.pseudocode.length + ' dòng');
    if (typeof a.verify !== 'function' || !a.description) bad.push('verify/description');
    T.check('META-' + id, bad.length === 0, id + ': metadata đúng spec (' + a.pseudocode.length + ' dòng mã giả). Sai: ' + (bad.join(', ') || 'không'));
  });
  const kahn = AS.get('topo-kahn');
  T.check('K-pseudo', kahn.pseudocode[0] === 'indeg[v] ← số cạnh đi vào v, với mọi v; L ← []' && kahn.pseudocode[12] === 'nếu L có ít hơn n đỉnh: có chu trình, các đỉnh còn lại bị kẹt' &&
    AS.get('cycle-detection').pseudocode[6] === '    ngược lại nếu v trong S và (có hướng hoặc v ≠ cha[u]):' && AS.get('bipartite-check').pseudocode[10] === '        ngược lại nếu phía[v] = phía[u]:', 'mã giả Kahn/Cycle/Bipartite nguyên văn các dòng then chốt');
}

// Ví dụ chuẩn: [id, tên, n, cạnh, có hướng, tổng, kết luận]
function examples() {
  const U = '0-1, 0-2, 1-3, 2-3, 4-5', U2 = U + ', 1-2', D = '0->1, 0->2, 1->3, 2->3, 3->4, 5->4', D2 = D + ', 4->1';
  return [
    ['connected-components', 'U', 7, U, false, 32, '3 thành phần: {0, 1, 2, 3}, {4, 5}, {6}'],
    ['bipartite-check', 'U', 7, U, false, 32, 'Hai phía: A = {0, 3, 4, 6}, B = {1, 2, 5}'],
    ['cycle-detection', 'U', 7, U, false, 16, 'Có chu trình: 0 – 1 – 3 – 2 – 0'],
    ['bipartite-check', "U'", 7, U2, false, 14, 'Không hai phía: chu trình lẻ 2 – 0 – 1 – 2'],
    ['cycle-detection', "U'", 7, U2, false, 12, 'Có chu trình: 0 – 1 – 2 – 0'],
    ['topo-kahn', 'D', 6, D, true, 25, 'Thứ tự tô-pô: 0 → 5 → 1 → 2 → 3 → 4'],
    ['topo-dfs', 'D', 6, D, true, 25, 'Thứ tự tô-pô: 5 → 0 → 2 → 1 → 3 → 4'],
    ['cycle-detection', 'D', 6, D, true, 25, 'Không có chu trình'],
    ['topo-kahn', "D'", 6, D2, true, 14, 'Không có thứ tự tô-pô: 3 đỉnh kẹt do chu trình {1, 3, 4}'],
    ['topo-dfs', "D'", 6, D2, true, 14, 'Không có thứ tự tô-pô: có chu trình 1 → 3 → 4 → 1'],
    ['cycle-detection', "D'", 6, D2, true, 14, 'Có chu trình: 1 → 3 → 4 → 1']
  ];
}

function exampleTests(T, env) {
  const AS = env.AS;
  examples().forEach(function (x) {
    const input = mk(AS, x[2], parseE(x[3]), x[4]);
    const st = run(AS, x[0], input);
    const ref = R.REF[x[0]](input);
    const bad = [];
    if (st.length !== x[5]) bad.push('tổng ' + st.length + ' ≠ ' + x[5]);
    if (st[st.length - 1].msg !== 'Hoàn tất! ' + x[6] + '.') bad.push('done: ' + st[st.length - 1].msg);
    if (ref.concl !== x[6] || ref.sigs.length !== x[5]) bad.push('mô hình tham chiếu lệch spec: ' + ref.concl + '/' + ref.sigs.length);
    if (!eq(st.map(R.sig), ref.sigs)) bad.push('chuỗi step ≠ tham chiếu');
    T.check('EX-' + x[0] + '-' + x[1], bad.length === 0, x[0] + ' ' + x[1] + ': ' + x[5] + ' step, "' + x[6] + '". ' + bad.join(' | '));
  });
}

// Ca biên: [id, n, cạnh, có hướng, tổng, thăm, cạnh xét, kết luận (hoặc null)]
function edgeCases() {
  const e16 = []; for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) e16.push(i + '->' + j);
  return [
    ['cycle-detection', 1, '', false, 4, 1, 0, 'Không có chu trình'], ['cycle-detection', 1, '', true, 4, 1, 0, 'Không có chu trình'],
    ['cycle-detection', 6, '', false, 19, 6, 0, 'Không có chu trình'], ['cycle-detection', 4, '0-1, 1-2, 2-3', false, 19, 4, 6, 'Không có chu trình'],
    ['cycle-detection', 4, '0->1, 1->2, 2->3', true, 16, 4, 3, 'Không có chu trình'], ['cycle-detection', 3, '0-1, 0-2, 1-2', false, 12, 3, 4, 'Có chu trình: 0 – 1 – 2 – 0'],
    ['cycle-detection', 6, '0-1, 1-2, 2-3, 3-4, 4-5, 0-5', false, 24, 6, 10, 'Có chu trình: 0 – 1 – 2 – 3 – 4 – 5 – 0'],
    ['cycle-detection', 4, '0-1, 0-2, 0-3, 1-2, 1-3, 2-3', false, 12, 3, 4, 'Có chu trình: 0 – 1 – 2 – 0'],
    ['cycle-detection', 7, '0-1, 2-3, 4-5, 4-6, 5-6', false, 28, 7, 8, 'Có chu trình: 4 – 5 – 6 – 4'],
    ['cycle-detection', 2, '0->1, 1->0', true, 8, 2, 2, 'Có chu trình: 0 → 1 → 0'], ['cycle-detection', 2, '0-1, 1-0', false, 9, 2, 2, 'Không có chu trình'],
    ['cycle-detection', 6, '0->1, 2->3, 3->4, 4->2, 4->5', true, 18, 5, 4, 'Có chu trình: 2 → 3 → 4 → 2'],
    ['topo-kahn', 1, '', true, 4, 1, 0, 'Thứ tự tô-pô: 0'], ['topo-kahn', 4, '', true, 13, 4, 0, 'Thứ tự tô-pô: 0 → 1 → 2 → 3'],
    ['topo-kahn', 5, '0->1, 1->2, 2->3, 3->4', true, 20, 5, 4, 'Thứ tự tô-pô: 0 → 1 → 2 → 3 → 4'], ['topo-kahn', 5, '4->3, 3->2, 2->1, 1->0', true, 20, 5, 4, 'Thứ tự tô-pô: 4 → 3 → 2 → 1 → 0'],
    ['topo-kahn', 2, '0->1, 1->0', true, 1, 0, 0, 'Không có thứ tự tô-pô: 2 đỉnh kẹt do chu trình {0, 1}'], ['topo-kahn', 3, '0->1, 1->2, 2->0', true, 1, 0, 0, 'Không có thứ tự tô-pô: 3 đỉnh kẹt do chu trình {0, 1, 2}'],
    ['topo-kahn', 6, '0->1, 2->3, 3->4, 4->2, 4->5', true, 8, 2, 1, 'Không có thứ tự tô-pô: 4 đỉnh kẹt do chu trình {2, 3, 4, 5}'],
    ['topo-kahn', 16, e16.join(', '), true, 169, 16, 120, 'Thứ tự tô-pô: 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13 → 14 → 15'],
    ['topo-kahn', 4, '3->1, 0->3, 2->1, 0->2', true, 17, 4, 4, 'Thứ tự tô-pô: 0 → 2 → 3 → 1'],
    ['topo-dfs', 1, '', true, 4, 1, 0, 'Thứ tự tô-pô: 0'], ['topo-dfs', 2, '0->1, 1->0', true, 8, 2, 2, 'Không có thứ tự tô-pô: có chu trình 0 → 1 → 0'],
    ['connected-components', 1, '', false, 4, 1, 0, '1 thành phần: {0}'], ['connected-components', 6, '', false, 19, 6, 0, '6 thành phần: {0}, {1}, {2}, {3}, {4}, {5}'],
    ['bipartite-check', 1, '', false, 4, 1, 0, 'Hai phía: A = {0}, B = {}'], ['bipartite-check', 3, '0-1, 0-2, 1-2', false, 14, 3, 4, 'Không hai phía: chu trình lẻ 2 – 0 – 1 – 2'],
    ['bipartite-check', 5, '0-1, 0-4, 1-2, 2-3, 3-4', false, 24, 5, 8, 'Không hai phía: chu trình lẻ 3 – 4 – 0 – 1 – 2 – 3'],
    ['bipartite-check', 4, '0-1, 0-2, 0-3, 1-2, 1-3, 2-3', false, 17, 4, 5, 'Không hai phía: chu trình lẻ 2 – 0 – 1 – 2'],
    ['bipartite-check', 6, '0-1, 1-2, 2-3, 3-4, 4-5, 0-5', false, 3 * 6 + 12 + 1, 6, 12, 'Hai phía: A = {0, 2, 4}, B = {1, 3, 5}']
  ];
}

function edgeTests(T, env) {
  const AS = env.AS;
  const bad = [];
  edgeCases().forEach(function (c) {
    const input = mk(AS, c[1], c[2] ? parseE(c[2]) : [], c[3]);
    const st = run(AS, c[0], input);
    const tag = c[0] + ' n=' + c[1] + ' [' + c[2].slice(0, 30) + '] ';
    if (st.length !== c[4]) bad.push(tag + 'tổng ' + st.length + ' ≠ ' + c[4]);
    if (count(st, 'visit') !== c[5] || count(st, 'edge') !== c[6]) bad.push(tag + 'thăm/cạnh ' + count(st, 'visit') + '/' + count(st, 'edge') + ' ≠ ' + c[5] + '/' + c[6]);
    if (st[st.length - 1].msg !== 'Hoàn tất! ' + c[7] + '.') bad.push(tag + 'done "' + st[st.length - 1].msg + '"');
  });
  T.check('EDGE-table', bad.length === 0, edgeCases().length + ' ca biên trong bảng spec (tổng step, đỉnh thăm, cạnh xét, kết luận). Sai: ' + bad.slice(0, 4).join(' | '));
  // Đổi s không đổi step (T15) và nhập lộn xộn = U (CD5)
  const msgs = IDS.map(function (id) {
    const a = mk(AS, 7, parseE('0-1, 0-2, 1-3, 2-3, 4-5'), applies(id, true));
    const b = AS.getCategory('graph').makeInput({ n: a.n, edges: a.edges, pos: a.pos, layout: a.layout }, 5, { directed: a.directed });
    return eq(run(AS, id, a), run(AS, id, b));
  });
  const messy = eq(run(AS, 'cycle-detection', mk(AS, 7, parseE('4-5, 3-2, 1-0, 2-0, 3-1'), false)), run(AS, 'cycle-detection', mk(AS, 7, parseE('0-1, 0-2, 1-3, 2-3, 4-5'), false)));
  T.check('T15-startInvariant', msgs.every(Boolean) && messy, 'đổi đỉnh bắt đầu (0 → 5) không đổi step của 5 thuật toán: ' + msgs.join(',') + '; nhập lộn xộn = U: ' + messy);
}

// Đồ thị ngẫu nhiên tất định
function randomInputs(AS, total) {
  const rng = AS.utils.createRng(777);
  const out = [];
  for (let t = 0; t < total; t++) {
    const n = AS.utils.randomInt(rng, 1, 16), directed = t % 2 === 0, m = AS.utils.randomInt(rng, 0, Math.min(2 * n, 20));
    const e = [];
    const perm = Array.from({ length: n }, function (_, i) { return i; }).sort(function () { return AS.utils.randomInt(rng, 0, 2) - 1; });
    for (let k = 0; k < m; k++) {
      const u = AS.utils.randomInt(rng, 0, n - 1), v = AS.utils.randomInt(rng, 0, n - 1);
      if (u === v) continue;
      e.push(t % 4 === 0 ? [perm[Math.min(u, v)], perm[Math.max(u, v)]] : [u, v]); // t%4==0: DAG có hướng
    }
    out.push(mk(AS, n, e, directed));
  }
  return out;
}

function randomTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const bad = [];
  let runs = 0;
  randomInputs(AS, 400).forEach(function (input, k) {
    IDS.forEach(function (id) {
      if (!applies(id, input.directed)) return;
      runs++;
      const tag = id + '#' + k + ' ';
      const algo = AS.get(id);
      const st = run(AS, id, input);
      const ref = R.REF[id](input);
      if (!eq(st.map(R.sig), ref.sigs)) { bad.push(tag + 'step ≠ tham chiếu'); return; }
      if (st[st.length - 1].msg !== 'Hoàn tất! ' + ref.concl + '.') bad.push(tag + 'kết luận "' + st[st.length - 1].msg + '" ≠ "' + ref.concl + '"');
      const V = count(st, 'visit'), P = count(st, 'pop'), E = count(st, 'edge'), C = count(st, 'cycle');
      if (st.length !== 2 * V + P + E + C + 1) bad.push(tag + 'công thức tổng step');
      st.forEach(function (s) { if (s.type !== 'done' && LINES[id][s.type].indexOf(s.line) < 0) bad.push(tag + s.type + ' line ' + s.line); });
      const f = cat.initState(input, algo);
      st.forEach(function (x) { cat.applyStep(f, x); });
      if (f.fault !== null) bad.push(tag + 'fault ' + f.fault);
      const vr = cat.test.verify(input, f) || algo.verify(input, f);
      if (vr) bad.push(tag + 'verify: ' + vr);
      checkState(id, ref, f, bad, tag);
    });
  });
  T.check('RND-ref', bad.length === 0, runs + ' lần chạy (400 đồ thị × thuật toán áp dụng được) khớp mô hình tham chiếu độc lập: chuỗi step, kết luận, 2V+P+E+C+1, line, state, verify. ' + bad.slice(0, 4).join(' | '));
}

// So state cuối với tham chiếu độc lập: nhãn thành phần (d), chu trình/xung đột đầu tiên (a, b), thứ tự Kahn FIFO (c)
function checkState(id, ref, f, bad, tag) {
  if (id === 'connected-components') {
    if (f.compCount !== ref.groups.length) bad.push(tag + 'compCount');
    ref.groups.forEach(function (g, i) { g.forEach(function (v) { if (f.comp[v] !== i + 1) bad.push(tag + 'nhãn ' + v); }); });
  }
  if (id === 'bipartite-check' || id === 'cycle-detection' || id === 'topo-dfs') {
    const nodes = ref.nodes || null;
    if ((f.cycle === null) !== (nodes === null)) bad.push(tag + 'có/không cycle');
    else if (nodes && !eq(f.cycle.nodes, nodes)) bad.push(tag + 'cycle.nodes ' + f.cycle.nodes + ' ≠ ' + nodes);
    if (id === 'bipartite-check' && ref.conflict && !(f.cycle.u === ref.conflict[0] && f.cycle.v === ref.conflict[1])) bad.push(tag + 'xung đột đầu tiên ' + f.cycle.u + ',' + f.cycle.v + ' ≠ ' + ref.conflict);
    if (id !== 'bipartite-check' && !eq(f.popped, ref.popped)) bad.push(tag + 'popped');
  }
  if (id === 'topo-kahn' && !eq(f.popped, ref.out)) bad.push(tag + 'thứ tự FIFO ' + f.popped + ' ≠ ' + ref.out);
}

// Kahn không có nguồn: chỉ một step done; player/tua không lỗi
function kahnNoSourceTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const input = mk(AS, 3, [[0, 1], [1, 2], [2, 0]], true);
  const r = AS.utils.collectSteps(AS.get('topo-kahn'), input);
  const p = AS.createPlayer({ category: cat, steps: r.steps, initialState: cat.initState(input, AS.get('topo-kahn')) });
  const bad = [];
  if (r.steps.length !== 1 || r.steps[0].type !== 'done') bad.push('steps=' + r.steps.length);
  if (p.total !== 1) bad.push('total ' + p.total);
  p.seek(1); const s1 = JSON.stringify(p.getState());
  p.stepBack(); p.stepForward(); p.reset(); p.seek(1);
  if (JSON.stringify(p.getState()) !== s1) bad.push('tua không nhất quán');
  const st = p.getState();
  if (!st.done || st.order.length !== 0 || !eq(st.indeg, [1, 1, 1]) || st.fault !== null) bad.push('state cuối ' + JSON.stringify([st.done, st.order, st.indeg, st.fault]));
  if (AS.get('topo-kahn').verify(input, st) || cat.test.verify(input, st)) bad.push('verify không null');
  T.check('K-noSource', bad.length === 0, 'Kahn không có nguồn (0→1→2→0): 1 step done, player seek/back/reset nhất quán, verify null. ' + bad.join(' | '));
}

module.exports = { IDS: IDS, mk: mk, parseE: parseE, run: run, applies: applies, REQ: REQ, metaTests: metaTests, exampleTests: exampleTests, edgeTests: edgeTests, randomTests: randomTests, kahnNoSourceTests: kahnNoSourceTests, randomInputs: randomInputs };
