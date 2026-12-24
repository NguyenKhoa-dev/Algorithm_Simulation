'use strict';
/* Kiểu dữ liệu dag (T11), hồi quy so với bản 0.9.1 qua git (T11, T16, T17), selfTest theo requires (T7), cột Kết luận (T14). */
const V = require('./version');
const H = require('./harness');
const Grp = require('./graph1-group');
const R = require('./graph1-ref');
const G = require('./graph1-tests');
const eq = H.eq;

function dagTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const bad = [];
  [4, 9, 16].forEach(function (n) {
    const L = Math.min(5, Math.max(2, Math.ceil(n / 3)));
    const sizes = [];
    for (let t = 0; t < L; t++) sizes.push(Math.floor(n / L) + (t < n % L ? 1 : 0));
    for (let it = 0; it < 200; it++) {
      const d = cat.createInput({ size: n, kind: 'dag' }, AS.utils.createRng(1000 + it));
      const tag = 'dag' + n + '#' + it + ' ';
      const layer = d.pos.map(function (p) { return Math.round(p[1] * (L - 1)); });
      const cnt = Array(L).fill(0);
      layer.forEach(function (t) { cnt[t]++; });
      if (d.n !== n || d.layout !== 'layers') bad.push(tag + 'n/layout ' + d.layout);
      if (!eq(cnt, sizes)) bad.push(tag + 'kích thước tầng ' + cnt);
      if (d.pos.some(function (p) { return !(p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1); })) bad.push(tag + 'pos');
      const seen = {}, deg = Array(n).fill(0), hasIn = Array(n).fill(false);
      d.edges.forEach(function (e) {
        const k = Math.min(e[0], e[1]) + '-' + Math.max(e[0], e[1]);
        if (e[0] === e[1] || seen[k]) bad.push(tag + 'khuyên/trùng');
        seen[k] = true;
        if (layer[e[1]] !== layer[e[0]] + 1) bad.push(tag + 'cạnh ' + e + ' không nối tầng liền kề xuôi');
        deg[e[0]]++; deg[e[1]]++; hasIn[e[1]] = true;
      });
      if (deg.some(function (x) { return x < 1; })) bad.push(tag + 'đỉnh bậc 0');
      for (let v = 0; v < n; v++) if (layer[v] >= 1 && !hasIn[v]) bad.push(tag + 'đỉnh ' + v + ' không có cạnh vào');
      const dir = G.mk(AS, n, d.edges, true);
      if (R.REF['topo-kahn'](dir).stuck.length !== 0) bad.push(tag + 'có chu trình khi có hướng');
      if (R.REF['bipartite-check'](G.mk(AS, n, d.edges, false)).conflict !== null) bad.push(tag + 'vô hướng không hai phía');
      const d2 = cat.createInput({ size: n, kind: 'dag' }, AS.utils.createRng(1000 + it));
      if (it % 20 === 0 && !eq(d, d2)) bad.push(tag + 'cùng seed khác kết quả');
    }
  });
  T.check('T11-dag', bad.length === 0, 'kiểu dag n=4,9,16 × 200: tầng đúng công thức, cạnh nối tầng liền kề, bậc ≥ 1, có đỉnh vào, không chu trình khi có hướng, luôn hai phía, tất định. ' + bad.slice(0, 3).join(' | '));
}

function headTests(T, env) {
  const head = Grp.loadHead();
  if (!head) { T.check('T11-T16-head', true, 'SKIP: không đọc được git (0.9.1)', true); return; }
  const AS = env.AS, HA = head.AS;
  // 5 kiểu cũ: cùng seed → cùng dữ liệu
  const bad = [];
  ['sparse', 'dense', 'tree', 'grid', 'disconnected'].forEach(function (kind) {
    for (let n = 4; n <= 16; n++) for (let seed = 1; seed <= 15; seed++) {
      const a = AS.getCategory('graph').createInput({ size: n, kind: kind }, AS.utils.createRng(seed));
      const b = HA.getCategory('graph').createInput({ size: n, kind: kind }, HA.utils.createRng(seed));
      // v0.11 thêm trường weights (kiểm riêng ở nhóm graph2); phần còn lại phải y hệt
      const strip = { n: a.n, edges: a.edges, pos: a.pos, layout: a.layout };
      if (!eq(strip, b) || !Array.isArray(a.weights)) bad.push(kind + n + '/' + seed);
    }
  });
  T.check('T11-oldKinds', bad.length === 0, '5 kiểu cũ × n=4..16 × 15 seed cho dữ liệu y hệt bản 0.9.1 (sau khi tách graph-gen). Sai: ' + bad.slice(0, 3).join(' | '));
  // BFS/DFS: chuỗi step giống hệt 0.9.1 trên đồ thị ngẫu nhiên + kiểu sinh sẵn
  const cases = G.randomInputs(AS, 300);
  ['sparse', 'dense', 'tree', 'grid', 'disconnected'].forEach(function (kind) {
    [5, 9, 16].forEach(function (n) {
      const d = AS.getCategory('graph').createInput({ size: n, kind: kind }, AS.utils.createRng(n));
      [false, true].forEach(function (dr) { cases.push(AS.getCategory('graph').makeInput(d, n - 1, { directed: dr })); });
    });
  });
  const bad2 = [];
  let total = 0;
  cases.forEach(function (inp, k) {
    const s = k % 5 === 0 ? Math.min(inp.n - 1, 3) : 0;
    const input = Object.assign({}, inp, { start: s });
    ['bfs', 'dfs'].forEach(function (id) {
      total++;
      const a = AS.utils.collectSteps(AS.get(id), JSON.parse(JSON.stringify(input))).steps;
      const b = HA.utils.collectSteps(HA.get(id), JSON.parse(JSON.stringify(input))).steps;
      if (JSON.stringify(a) !== JSON.stringify(b)) bad2.push(id + '#' + k);
    });
  });
  T.check('T16-steps', bad2.length === 0, 'BFS/DFS: ' + total + ' lần chạy cho chuỗi step (type, trường, line, msg) giống hệt bản 0.9.1. Sai: ' + bad2.slice(0, 3).join(' | '));
  // selfTest: số ca của 16 thuật toán Sắp xếp/Tìm kiếm không đổi
  const rowsOf = function (e) { e.AS.selfTest({ verbose: true }); const t = e.tables || e.logs.filter(function (l) { return l.method === 'table'; }).map(function (l) { return l.args[0]; }); return t[t.length - 1]; };
  const cur = rowsOf(env), old = rowsOf(head);
  const oldMap = {};
  old.forEach(function (r) { oldMap[r['Thuật toán']] = r; });
  const diff = cur.filter(function (r) { const o = oldMap[r['Thuật toán']]; return o && !/BFS|DFS/.test(r['Thuật toán']) && o['Số ca'] !== r['Số ca']; }).map(function (r) { return r['Thuật toán']; });
  const sortSearch = old.filter(function (r) { return !/BFS|DFS/.test(r['Thuật toán']); }).length;
  T.check('T7-oldCases', diff.length === 0 && sortSearch === 16, 'selfTest: số ca của ' + sortSearch + ' thuật toán Sắp xếp/Tìm kiếm bằng bản 0.9.1. Lệch: ' + (diff.join(',') || 'không'));
  // T17 BFS/DFS giữ số ca ≥ cũ (ca cũ vẫn có mặt)
  const g = function (rows, n) { return rows.filter(function (r) { return r['Thuật toán'] === n; })[0]['Số ca']; };
  T.check('T7-bfsdfs', g(cur, 'Breadth-First Search (BFS)') >= g(old, 'Breadth-First Search (BFS)') && g(cur, 'Depth-First Search (DFS)') >= g(old, 'Depth-First Search (DFS)'),
    'BFS/DFS giữ ' + g(cur, 'Breadth-First Search (BFS)') + '/' + g(cur, 'Depth-First Search (DFS)') + ' ca (bản cũ ' + g(old, 'Breadth-First Search (BFS)') + '/' + g(old, 'Depth-First Search (DFS)') + ')');
}

function selfTestTests(T, env) {
  const AS = env.AS;
  const r = AS.selfTest({ verbose: true });
  const rows = env.logs.filter(function (l) { return l.method === 'table'; }).pop().args[0];
  const by = {};
  rows.forEach(function (x) { by[x['Thuật toán']] = x; });
  const bad = [];
  G.IDS.forEach(function (id) { const x = by[AS.get(id).name]; if (!x || x['Số ca'] < 1 || x['Lỗi'] !== 0) bad.push(id + ' ' + JSON.stringify(x)); });
  // CD2: Cycle Detection có ca ở cả hai chế độ
  const cases = AS.getCategory('graph').test.inputs(AS.utils.createRng(1), 30);
  const modes = ['cycle-detection'].map(function () { return [false, true].map(function (m) { return cases.filter(function (c) { return !!c.options.directed === m; }).length; }); })[0];
  const everyOpt = cases.every(function (c) { return c.options && typeof c.options.directed === 'boolean'; });
  const kahnN = cases.filter(function (c) { return !AS.unmetRequirement(AS.get('topo-kahn'), c.options); }).length;
  const ccN = cases.filter(function (c) { return !AS.unmetRequirement(AS.get('connected-components'), c.options); }).length;
  T.check('T7', r.ok && r.algorithms === V.ALL_ALGO_COUNT && bad.length === 0 && modes[0] > 0 && modes[1] > 0 && everyOpt && by[AS.get('topo-kahn').name]['Số ca'] === kahnN && by[AS.get('connected-components').name]['Số ca'] === ccN && kahnN + ccN === cases.length,
    'selfTest ok=' + r.ok + ', ' + r.algorithms + ' thuật toán, ' + r.cases + ' ca; 5 thuật toán mới đều có ca > 0, 0 lỗi; mọi ca có options.directed; ca hai chế độ ' + modes + '; Kahn chỉ chạy ' + kahnN + ' ca có hướng, CC ' + ccN + ' ca vô hướng (bỏ ca không hợp). ' + bad.join(' | '));
  // requires: thuật toán không còn ca nào → lỗi "(không có ca)" (nhóm tạm chỉ có ca vô hướng)
  const AS2 = H.load().AS;
  const base = AS2.getCategory('graph');
  AS2.registerCategory(Object.assign({}, base, { id: 'tmpz', test: Object.assign({}, base.test, { inputs: function (rng, n) { return base.test.inputs(rng, n).filter(function (c) { return !c.options.directed; }); } }) }));
  AS2.register({ id: 'zz-none', category: 'tmpz', name: 'zz', description: 'x', complexity: { best: 'a', avg: 'a', worst: 'a', space: 'a' }, shortestPath: false, wholeGraph: false, weighted: false, pseudocode: ['x'], run: function* () {}, requires: { directed: true } });
  const f = AS2.selfTest({ verbose: false }).failures.filter(function (x) { return x.algorithm === 'zz-none'; });
  T.check('T7-noCase', f.length === 1 && f[0].caseName === '(không có ca)' && f[0].reason === 'Không có ca kiểm thử nào thỏa "requires".', 'thuật toán không có ca thỏa requires → đúng một lỗi "(không có ca)": ' + JSON.stringify(f.map(function (x) { return x.caseName; })));
}

function conclusionTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const col = cat.resultColumn;
  const fin = function (id, n, e, d) { const input = G.mk(AS, n, G.parseE(e), d); const s = cat.initState(input, AS.get(id)); G.run(AS, id, input).forEach(function (x) { cat.applyStep(s, x); }); return s; };
  const text = function (i, s) { return col[i].text(s); };
  const kahn = fin('topo-kahn', 6, '0->1, 0->2, 1->3, 2->3, 3->4, 5->4', true), bfs = fin('bfs', 4, '0-1, 1-2', false), dfs = fin('dfs', 4, '0->1, 1->2', true);
  const U = fin('connected-components', 7, '0-1, 0-2, 1-3, 2-3, 4-5', false);
  const ok = col.length === 4 && col[3].label === 'Kết luận' && text(3, bfs) === '—' && text(3, dfs) === '—' && text(1, kahn) === '—' && col[1].value(kahn) === -1 && text(1, bfs) === '2' &&
    text(3, kahn) === 'Thứ tự tô-pô: 0 → 5 → 1 → 2 → 3 → 4' && text(3, U) === '3 thành phần: {0, 1, 2, 3}, {4, 5}, {6}' && col[2].value(kahn) === 3 && text(2, kahn) === '3';
  const rows = G.IDS.map(function (id) { return AS.get(id).task; });
  T.check('T14-columns', ok && eq(rows, ['components', 'cycle', 'bipartite', 'topo-kahn', 'topo-dfs']), 'cột Kết luận: BFS/DFS "—"; Kahn Độ sâu cây "—" (value −1), Hàng chờ tối đa 3; Kết luận Kahn/CC đúng nguyên văn §4.5');
}

module.exports = { dagTests: dagTests, headTests: headTests, selfTestTests: selfTestTests, conclusionTests: conclusionTests };
