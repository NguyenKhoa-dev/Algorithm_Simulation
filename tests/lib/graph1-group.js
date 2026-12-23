'use strict';
/* Kiểm thử cấp nhóm/giao kèo của đợt Đồ thị đợt 1 (spec v0.10.0 §3-§4: T1, T2, T7, T8, T9, T10, T11, T14, T16).
   So sánh hồi quy với bản 0.9.1 bằng git (chỉ đọc); không có git → SKIP (ghi WARN). */
const vm = require('vm');
const H = require('./harness');
const Hist = require('./history');
const R = require('./graph1-ref');
const G = require('./graph1-tests');
const eq = H.eq;
const throwsMsg = function (fn) { try { fn(); } catch (e) { return String(e.message); } return null; };
const has = function (m, part) { return m !== null && m.indexOf(part) >= 0; };

// Nạp bản 0.9.1 từ git vào vm riêng; null nếu không có git
function loadHead() {
  const html = Hist.git(['show', Hist.COMMITS['0.9.1'] + ':index.html']);
  if (html === null) return null;
  const sandbox = { window: {}, console: { log: function () {}, info: function () {}, warn: function () {}, error: function () {}, table: function () {}, debug: function () {} }, performance: { now: function () { return 0; } }, requestAnimationFrame: function () { return 1; }, cancelAnimationFrame: function () {} };
  const logs = [];
  sandbox.console.table = function (rows) { logs.push(rows); };
  const ctx = vm.createContext(sandbox);
  const re = /<script\s+[^>]*src="(js\/(?:core|categories|renderers|algorithms)\/[^"]+)"/g;
  let m;
  while ((m = re.exec(html))) vm.runInContext(Hist.git(['show', Hist.COMMITS['0.9.1'] + ':' + m[1]]), ctx, { filename: 'HEAD:' + m[1] });
  return { AS: sandbox.window.AlgoSim, tables: logs };
}

function registryTests(T, env) {
  const AS = env.AS;
  const base = AS.getCategory('graph');
  let k = 0;
  const mkAlgo = function (extra) {
    return throwsMsg(function () {
      AS.register(Object.assign({ id: 'zz' + (k++), category: 'graph', name: 'x', description: 'x', complexity: { best: 'a', avg: 'a', worst: 'a', space: 'a' }, shortestPath: true, wholeGraph: false, weighted: false, pseudocode: ['x'], run: function* () {} }, extra));
    });
  };
  const reg = function (mod) {
    const sc = JSON.parse(JSON.stringify(base.inputSchema));
    const def = Object.assign({}, base, { id: 'tmp' + (k++), inputSchema: sc, legend: base.legend.map(function (l) { return Object.assign({}, l); }) });
    mod(def, sc);
    return throwsMsg(function () { AS.registerCategory(def); });
  };
  const rows = [
    ['requires rỗng', has(mkAlgo({ requires: {} }), '"requires" phải là object không rỗng.')],
    ['requires mảng', has(mkAlgo({ requires: [true] }), '"requires" phải là object không rỗng.')],
    ['requires chuỗi', has(mkAlgo({ requires: 'directed' }), '"requires" phải là object không rỗng.')],
    ['requires khóa lạ', has(mkAlgo({ requires: { zzz: true } }), '"requires" dùng tùy chọn "zzz" không có trong nhóm.')],
    ['requires giá trị không boolean', has(mkAlgo({ requires: { directed: 'yes' } }), '"requires.directed" phải là boolean.')],
    ['legendTags tag lạ', has(mkAlgo({ legendTags: ['nope'] }), '"legendTags" có tag "nope" không có trong legend của nhóm.')],
    ['legendTags không phải mảng chuỗi', has(mkAlgo({ legendTags: [5] }), '"legendTags"')],
    ['requires + legendTags hợp lệ', mkAlgo({ requires: { directed: true }, legendTags: ['tree'] }) === null],
    ['requiredOnHint không phải chuỗi', has(reg(function (d, s) { s.options[0].requiredOnHint = 5; }), 'tùy chọn "directed" có "requiredOnHint" không phải chuỗi.')],
    ['requiredOffHint rỗng', has(reg(function (d, s) { s.options[0].requiredOffHint = ''; }), '"requiredOffHint" không phải chuỗi.')],
    ['legend tag sai dạng', has(reg(function (d) { d.legend[0].tag = 'Bad Tag'; }), 'legend "unvisited" có "tag" không hợp lệ.')],
    ['legend tag hợp lệ', reg(function (d) { d.legend[0].tag = 'ok-tag'; }) === null]
  ];
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('T1', bad.length === 0, 'registry báo đúng nguyên văn ' + rows.length + ' ca requires/legendTags/gợi ý/tag. Sai: ' + (bad.join(' | ') || 'không'));
  // T2: unmetRequirement
  const U = AS.unmetRequirement, g = function (id) { return AS.get(id); };
  const sc = JSON.parse(JSON.stringify(base.inputSchema));
  delete sc.options[0].requiredOnHint; delete sc.options[0].requiredOffHint;
  AS.registerCategory(Object.assign({}, base, { id: 'tmpq', inputSchema: sc }));
  const mkq = function (id, req) { return AS.register({ id: id, category: 'tmpq', name: 'x', description: 'x', complexity: { best: 'a', avg: 'a', worst: 'a', space: 'a' }, shortestPath: false, wholeGraph: false, weighted: false, pseudocode: ['x'], run: function* () {}, requires: req }); };
  const qon = mkq('qon', { directed: true }), qoff = mkq('qoff', { directed: false });
  const t2 = [
    U(g('bfs'), { directed: true }) === null, U(g('bubble-sort'), {}) === null, U(undefined, {}) === null,
    U(g('connected-components'), {}) === null, U(g('connected-components'), { directed: false }) === null,
    U(g('connected-components'), { directed: true }) === 'Chỉ cho đồ thị vô hướng', U(g('bipartite-check'), { directed: true }) === 'Chỉ cho đồ thị vô hướng',
    U(g('topo-kahn'), {}) === 'Cần bật "Có hướng"', U(g('topo-dfs'), { directed: false }) === 'Cần bật "Có hướng"', U(g('topo-kahn'), { directed: true }) === null,
    U(g('cycle-detection'), {}) === null && U(g('cycle-detection'), { directed: true }) === null,
    U(qon, {}) === 'Cần bật "Có hướng"', U(qoff, { directed: true }) === 'Cần tắt "Có hướng"', U(qoff, undefined) === null
  ];
  T.check('T2', t2.every(Boolean), 'AS.unmetRequirement: null khi không requires / thiếu khóa dùng default / gợi ý tùy biến và mặc định (bật/tắt): ' + t2.map(Number).join(''));
}

function stateTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const input = G.mk(AS, 5, [[0, 1], [1, 2], [3, 4]], true);
  const s0 = cat.initState(input);
  const sc = cat.initState(input, AS.get('connected-components'));
  const sk = cat.initState(input, AS.get('topo-kahn'));
  const fake = cat.initState(input, { task: 'zzz', wholeGraph: 1 });
  const keys = ['wholeGraph', 'task', 'comp', 'compCount', 'popped', 'indeg', 'cycle'];
  const sortIn = AS.getCategory('sorting').createInput({ size: 8, kind: 'random' }, AS.utils.createRng(1));
  const sorting = eq(AS.getCategory('sorting').initState(sortIn), AS.getCategory('sorting').initState(sortIn, AS.get('bubble-sort')));
  const ok = s0.wholeGraph === false && s0.task === 'traverse' && eq(s0.indeg, [0, 1, 1, 0, 1]) && sc.wholeGraph === true && sc.task === 'components' && sk.task === 'topo-kahn' &&
    fake.wholeGraph === false && fake.task === 'traverse' && keys.every(function (x) { return x in s0; }) && eq(cat.cloneState(sk), sk) && cat.cloneState(sk).indeg !== sk.indeg &&
    eq(cat.initState(G.mk(AS, 3, [[0, 1]], false)).indeg, [0, 0, 0]);
  T.check('T8', ok && sorting, 'initState(input, algo): thiếu algo → wholeGraph=false/task=traverse; algo → wholeGraph/task; indeg theo cạnh vào (có hướng) hoặc 0 (vô hướng); cloneState sâu; Sắp xếp không đổi (' + sorting + ')');

  // T9: applyStep
  const run = function (id, input2, extra) {
    const s = cat.initState(input2, AS.get(id));
    G.run(AS, id, input2).forEach(function (x) { cat.applyStep(s, x); });
    (extra || []).forEach(function (x) { cat.applyStep(s, x); });
    return s;
  };
  const up = G.mk(AS, 3, G.parseE('0-1, 0-2, 1-2'), false), dd = G.mk(AS, 6, G.parseE('0->1, 0->2, 1->3, 2->3, 3->4, 5->4, 4->1'), true);
  const du = G.mk(AS, 6, G.parseE('0->1, 0->2, 1->3, 2->3, 3->4, 5->4'), true);
  const cc = run('connected-components', G.mk(AS, 7, G.parseE('0-1, 0-2, 1-3, 2-3, 4-5'), false));
  const cyU = run('cycle-detection', up), cyD = run('cycle-detection', dd), kD = run('topo-kahn', du), tD = run('topo-dfs', du);
  const fresh = function (id, inp) { return cat.initState(inp, AS.get(id)); };
  const f1 = fresh('cycle-detection', up); [{ type: 'push', v: 0, ds: 'stack' }, { type: 'visit', v: 0, from: null }, { type: 'cycle', u: 0, v: 1 }].forEach(function (x) { cat.applyStep(f1, x); });
  const f2 = run('cycle-detection', up, [{ type: 'push', v: 0, ds: 'stack' }]);
  const f3 = fresh('topo-kahn', du); [{ type: 'visit', v: 0, from: null }, { type: 'push', v: 0, ds: 'queue' }, { type: 'pop', v: 0, ds: 'queue' }, { type: 'edge', u: 0, v: 1 }, { type: 'edge', u: 0, v: 1 }].forEach(function (x) { cat.applyStep(f3, x); });
  const f4 = fresh('topo-kahn', du); cat.applyStep(f4, { type: 'visit', v: 1, from: null });
  const f5 = fresh('topo-kahn', du); [{ type: 'visit', v: 0, from: null }, { type: 'push', v: 0, ds: 'queue' }, { type: 'pop', v: 0, ds: 'queue' }, { type: 'edge', u: 0, v: 1 }].forEach(function (x) { cat.applyStep(f5, x); });
  const rows = [
    ['comp/compCount CC', cc.compCount === 3 && eq(cc.comp, [1, 1, 1, 1, 2, 2, 3])],
    ['cycle.nodes tam giác (LCA)', eq(cyU.cycle, { u: 2, v: 0, nodes: [0, 1, 2] })],
    ['cycle.nodes D\' = [1,3,4]', eq(cyD.cycle.nodes, [1, 3, 4]) && cyD.cycle.u === 4 && cyD.cycle.v === 1],
    ['popped Kahn D', eq(kD.popped, [0, 5, 1, 2, 3, 4]) && eq(kD.indeg, [0, 0, 0, 0, 0, 0])],
    ['popped tô-pô DFS D', eq(tD.popped, [4, 3, 1, 2, 0, 5]) && tD.cycle === null],
    ['indeg giảm một lần mỗi cạnh', f5.indeg[1] === 0 && f5.fault === null],
    ['fault: step sau cycle', f2.fault === 'sau cycle chỉ được là done.'],
    ['fault: cycle không sau edge', f1.fault !== null && /cycle: không đứng ngay sau edge/.test(f1.fault)],
    ['fault: xét cạnh có hướng hai lần', f3.fault !== null && /bị xét hai lần/.test(f3.fault)],
    ['fault: Kahn visit khi indeg ≠ 0', f4.fault !== null && /còn bậc vào 1/.test(f4.fault)],
    ['không fault ở 5 chuỗi đúng', [cc, cyU, cyD, kD, tD].every(function (s) { return s.fault === null; })]
  ];
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('T9', bad.length === 0, 'applyStep: ' + rows.length + ' hành vi (comp, popped, indeg, cycle.nodes theo LCA, 4 luật fault mới). Sai: ' + (bad.join(' | ') || 'không') + ' | fault f2=' + f2.fault);

  // T10: verify bắt đột biến state cuối
  const mut = [
    ['CC: thiếu đỉnh', cc, 'connected-components', function (s) { s.order.pop(); }], ['CC: frontier còn', cc, 'connected-components', function (s) { s.frontier.push(1); }],
    ['CC: cạnh chưa xét', cc, 'connected-components', function (s) { s.examined[0] = false; }], ['CC: chu trình giả', cc, 'connected-components', function (s) { s.cycle = { u: 0, v: 1, nodes: [0, 2] }; }],
    ['CC: nhãn sai', cc, 'connected-components', function (s) { s.comp[3] = 2; }], ['CC: popped thiếu', cc, 'connected-components', function (s) { s.popped.pop(); }],
    ['Cycle: bỏ sót chu trình', cyU, 'cycle-detection', function (s) { s.cycle = null; }], ['Cycle: nodes sai', cyU, 'cycle-detection', function (s) { s.cycle.nodes = [0, 1]; }],
    ['Cycle D: báo chu trình giả', kD, 'cycle-detection', function (s) { s.cycle = { u: 3, v: 1, nodes: [1, 3] }; }],
    ['Kahn: thứ tự sai', kD, 'topo-kahn', function (s) { s.popped = [5, 0, 1, 2, 3, 4]; s.order = s.popped.slice(); }], ['Kahn: indeg còn', kD, 'topo-kahn', function (s) { s.indeg[2] = 1; }],
    ['DFS: popped sai', tD, 'topo-dfs', function (s) { s.popped = [4, 3, 2, 1, 0, 5]; }], ['DFS: đỉnh chưa thăm', tD, 'topo-dfs', function (s) { s.order.pop(); }]
  ];
  const surv = mut.filter(function (m) {
    const inp = m[1] === cyU ? up : (m[1] === cc ? G.mk(AS, 7, G.parseE('0-1, 0-2, 1-3, 2-3, 4-5'), false) : du);
    const s = cat.cloneState(m[1]); m[3](s);
    return !(cat.test.verify(inp, s) || AS.get(m[2]).verify(inp, s));
  }).map(function (m) { return m[0]; });
  T.check('T10', surv.length === 0, 'verify (nhóm + riêng) bắt ' + (mut.length - surv.length) + '/' + mut.length + ' đột biến state cuối. Sống sót: ' + (surv.join(' | ') || 'không'));
}

module.exports = { registryTests: registryTests, stateTests: stateTests, loadHead: loadHead, throwsMsg: throwsMsg };
