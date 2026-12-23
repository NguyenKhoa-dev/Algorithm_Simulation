'use strict';
/* Kiểm thử cấp nhóm Đồ thị (spec v0.9.0-nhom-do-thi: G2-G9, G13). Gọi từ tests/run-selftest.js nhóm graph. */
const H = require('./harness');
const Ref = require('./graph-ref');
const eq = H.eq;

const throwsMsg = function (fn) { try { fn(); } catch (e) { return String(e.message); } return null; };

// Số thành phần liên thông (vô hướng) và kích thước nhỏ nhất, tự tính từ danh sách cạnh
function components(d) {
  const adj = Ref.adjOf({ n: d.n, edges: d.edges.map(function (e) { return [Math.min(e[0], e[1]), Math.max(e[0], e[1])]; }), directed: false });
  const comp = Array(d.n).fill(-1);
  const sizes = [];
  for (let s = 0; s < d.n; s++) {
    if (comp[s] >= 0) continue;
    let size = 0;
    const st = [s];
    comp[s] = sizes.length;
    while (st.length) { const u = st.pop(); size++; adj[u].forEach(function (v) { if (comp[v] < 0) { comp[v] = sizes.length; st.push(v); } }); }
    sizes.push(size);
  }
  return sizes;
}

function checkGenerated(kind, n, d, bad) {
  const tag = kind + n + ': ';
  const keys = {};
  if (d.n !== n || d.pos.length !== n) bad.push(tag + 'n/pos sai');
  d.edges.forEach(function (e) {
    if (e[0] === e[1]) bad.push(tag + 'khuyên');
    if (e[0] < 0 || e[1] < 0 || e[0] >= n || e[1] >= n) bad.push(tag + 'ngoài miền');
    const k = Math.min(e[0], e[1]) + '-' + Math.max(e[0], e[1]);
    if (keys[k]) bad.push(tag + 'trùng ' + k);
    keys[k] = true;
  });
  d.pos.forEach(function (p) { if (!(p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1)) bad.push(tag + 'pos ngoài [0,1]'); });
  const comps = components(d);
  const total = n * (n - 1) / 2;
  if (kind === 'dag') return; // dag: tính chất riêng ở nhóm graph1 (không bảo đảm liên thông, spec đợt §4.7)
  if (kind === 'sparse' && (comps.length !== 1 || d.edges.length !== n - 1 + Math.floor(n / 5))) bad.push(tag + 'sparse ' + d.edges.length + ' cạnh, ' + comps.length + ' tp');
  if (kind === 'dense' && (comps.length !== 1 || d.edges.length !== Math.min(total, Math.max(n, Math.ceil(0.4 * total))))) bad.push(tag + 'dense ' + d.edges.length);
  if (kind === 'tree' && (comps.length !== 1 || d.edges.length !== n - 1)) bad.push(tag + 'tree');
  if (kind === 'grid' && comps.length !== 1) bad.push(tag + 'grid không liên thông');
  if (kind === 'disconnected' && (comps.length !== (n >= 9 ? 3 : 2) || Math.min.apply(null, comps) < 2)) bad.push(tag + 'disconnected ' + comps.join('/'));
  if (kind !== 'disconnected' && kind !== 'grid' && kind !== 'tree' && kind !== 'dag' && d.layout !== 'circle') bad.push(tag + 'layout');
}

function dataTests(T, env) {
  const AS = env.AS;
  const G = AS.graphData;
  const cat = AS.getCategory('graph');
  const rng = AS.utils.createRng(2024);
  const sc = cat.inputSchema;
  const okSchema = sc.size.min === 4 && sc.size.max === 16 && sc.size.default === 8 && sc.size.label === 'Số đỉnh' && sc.defaultKind === 'sparse' &&
    eq(sc.kinds.map(function (k) { return k.id + '|' + k.label; }), ['sparse|Thưa', 'dense|Dày', 'tree|Cây', 'grid|Lưới', 'disconnected|Không liên thông', 'dag|Phân tầng (DAG)']) &&
    sc.target.label === 'Đỉnh bắt đầu (s)' && eq(sc.target.modes.map(function (m) { return m.id + '|' + m.label; }), ['first|Đỉnh 0', 'random|Ngẫu nhiên']) && sc.target.defaultMode === 'first' &&
    sc.options.length === 1 && sc.options[0].id === 'directed' && sc.options[0].label === 'Có hướng' && sc.options[0].type === 'toggle' && sc.options[0].default === false &&
    sc.manual.inputMode === 'text' && sc.manual.inputLabel === 'Nhập danh sách cạnh' && sc.manual.placeholder === 'VD: 0-1:4, 1-2:7, 2-3';
  T.check('G2', okSchema && cat.canvasLabel === 'Đồ thị mô phỏng thuật toán duyệt' && cat.name === 'Đồ thị' && cat.icon === 'network' && cat.renderer === 'graph-nodes' &&
    eq(AS.listByCategory('graph').map(function (a) { return a.id; }), ['bfs', 'dfs', 'connected-components', 'cycle-detection', 'bipartite-check', 'topo-kahn', 'topo-dfs', 'prim', 'kruskal']), 'schema nhóm Đồ thị (size 4–16/8, 6 kiểu gồm Phân tầng (DAG), target, options.directed=false), 9 thuật toán theo thứ tự đăng ký, renderer graph-nodes');

  // G3: sinh dữ liệu
  const bad = [];
  G.KINDS.forEach(function (kind) {
    [4, 9, 16].forEach(function (n) {
      for (let t = 0; t < 200; t++) {
        const d = cat.createInput({ size: n, kind: kind }, rng);
        checkGenerated(kind, n, d, bad);
        if (kind !== 'disconnected' && kind !== 'dag' && t % 20 === 0) {
          const inp = G.makeInput(d, 0, { directed: true });
          if (G.reachable(inp).filter(Boolean).length !== n) bad.push(kind + n + ': có hướng s=0 không thăm đủ');
        }
      }
    });
  });
  const a = cat.createInput({ size: 12, kind: 'dense' }, AS.utils.createRng(5));
  const b = cat.createInput({ size: 12, kind: 'dense' }, AS.utils.createRng(5));
  const kinds = [4, 20, 7].map(function (x) { return cat.createInput({ size: x, kind: 'sparse' }, rng).n; });
  const e1 = throwsMsg(function () { cat.createInput({ size: 8, kind: 'zzz' }, rng); });
  const dd = cat.createInput({ size: 16, kind: 'dense' }, rng);
  const g7 = cat.createInput({ size: 7, kind: 'grid' }, rng);
  T.check('G3', bad.length === 0 && eq(a, b) && eq(kinds, [4, 16, 7]) && e1 === 'Kiểu dữ liệu không hợp lệ: zzz' && dd.edges.length === 48 && g7.n === 7 && components(g7).length === 1,
    '6 kind (dag chỉ kiểm hợp lệ chung; tính chất riêng ở nhóm graph1) × n=4,9,16 × 200 lần đúng tính chất (liên thông, số cạnh, số thành phần, không khuyên/trùng, pos∈[0,1]²); có hướng s=0 thăm đủ; cùng seed → cùng kết quả; kẹp 4–16; kind lạ ném "' + e1 + '"; dense16=48 cạnh; lưới n=7 liên thông. ' + bad.slice(0, 3).join(';'));

  // G4: parseInput
  const p = cat.parseInput;
  const m = function (t) { const r = p(t); return r.ok ? 'ok' : r.error; };
  const ok1 = p('0 -> 1, 1 - 2'), ok2 = p('0-1, 1-0, 0-1'), ok3 = p('5'), ok4 = p('0-1; 2-3 7');
  const lines = [
    m('') === 'Vui lòng nhập danh sách cạnh, ví dụ: 0-1:4, 1-2:7, 2-3.', m('   ') === 'Vui lòng nhập danh sách cạnh, ví dụ: 0-1:4, 1-2:7, 2-3.',
    m('0-1, a') === 'Mục "a" không hợp lệ: dùng dạng u-v hoặc u-v:w (vd 0-1 hoặc 0-1:5), hoặc một số đỉnh đơn lẻ.',
    m('0-1-2') === 'Mục "0-1-2" không hợp lệ: dùng dạng u-v hoặc u-v:w (vd 0-1 hoặc 0-1:5), hoặc một số đỉnh đơn lẻ.',
    m('0-16') === 'Đỉnh "16" vượt giới hạn: chỉ dùng đỉnh từ 0 đến 15 (tối đa 16 đỉnh).',
    m('20') === 'Đỉnh "20" vượt giới hạn: chỉ dùng đỉnh từ 0 đến 15 (tối đa 16 đỉnh).',
    m('3-3') === 'Cạnh "3-3" không hợp lệ: không hỗ trợ khuyên (cạnh nối một đỉnh với chính nó).',
    m(new Array(301).fill('0-1').join(' ')) === 'Tối đa 300 mục (bạn đã nhập 301).', p(new Array(300).fill('0-1').join(' ')).ok,
    m('x-16, 3-3') === 'Mục "x-16" không hợp lệ: dùng dạng u-v hoặc u-v:w (vd 0-1 hoặc 0-1:5), hoặc một số đỉnh đơn lẻ.',
    m('0-16, 3-3') === 'Đỉnh "16" vượt giới hạn: chỉ dùng đỉnh từ 0 đến 15 (tối đa 16 đỉnh).',
    ok1.ok && ok1.value.n === 3 && eq(ok1.value.edges, [[0, 1], [1, 2]]) && ok1.note === undefined && ok1.value.layout === 'circle' && ok1.value.pos.length === 3,
    ok2.ok && eq(ok2.value.edges, [[0, 1], [1, 0]]) && ok2.note === 'Đã bỏ 1 cạnh trùng lặp. Có cặp cạnh hai chiều (vd 0-1 và 1-0): khi vô hướng, hai cạnh được gộp làm một.',
    ok3.ok && ok3.value.n === 6 && ok3.value.edges.length === 0 && ok3.note === 'Đỉnh 0, 1, 2, 3, 4 không có cạnh nào (đỉnh cô lập).',
    ok4.ok && ok4.value.n === 8 && eq(ok4.value.edges, [[0, 1], [2, 3]]) && ok4.note === 'Đỉnh 4, 5, 6 không có cạnh nào (đỉnh cô lập).',
    p('0-15').ok && p('0-15').value.n === 16, p('0').ok && p('0').value.n === 1
  ];
  const idx = lines.map(function (x, i) { return x ? null : i; }).filter(function (x) { return x !== null; });
  T.check('G4', idx.length === 0, 'parseInput: mọi thông báo lỗi/note nguyên văn, "->" và "-" có khoảng trắng, n suy từ cạnh; ca sai: ' + (idx.join(',') || 'không'));

  // G5: parseTarget, pickTarget
  const pt = cat.parseTarget;
  const d8 = { n: 8, edges: [[0, 1]], pos: [], layout: 'circle' };
  const tl = [pt('', d8).error === 'Vui lòng nhập đỉnh bắt đầu.', pt('x', d8).error === 'Đỉnh "x" không hợp lệ: chỉ chấp nhận số nguyên không âm.',
    pt('-1', d8).error === 'Đỉnh "-1" không hợp lệ: chỉ chấp nhận số nguyên không âm.', pt('8', d8).error === 'Đỉnh "8" không tồn tại: đồ thị có 8 đỉnh (0–7).',
    pt('7', d8).ok && pt('7', d8).value === 7, pt(' 3 ', d8).value === 3, pt('99').ok && pt('99').value === 99];
  const pb = [];
  for (let t = 0; t < 300; t++) {
    const d = { n: 6, edges: [[0, 3], [3, 5]], pos: [], layout: 'circle' };
    const und = cat.pickTarget(d, 'random', rng, {});
    const dir = cat.pickTarget(d, 'random', rng, { directed: true });
    if ([0, 3, 5].indexOf(und) < 0) pb.push('vô hướng ' + und);
    if ([0, 3].indexOf(dir) < 0) pb.push('có hướng ' + dir);
  }
  const none = cat.pickTarget({ n: 5, edges: [], pos: [], layout: 'circle' }, 'random', rng, {});
  T.check('G5', tl.every(Boolean) && pb.length === 0 && cat.pickTarget(d8, 'first', rng, {}) === 0 && none >= 0 && none < 5,
    'parseTarget 3 lỗi nguyên văn + hợp lệ; pickTarget random chỉ chọn đỉnh có bậc (ra) ≥ 1 trên 300 lần, không cạnh → bất kỳ; first = 0. ' + tl.map(Number).join('') + pb.slice(0, 2).join(';'));

  // G6: makeInput chuẩn hóa
  const mess = { n: 4, edges: [[3, 0], [0, 3], [2, 0], [1, 0], [2, 1]], pos: G.circleLayout(4), layout: 'circle' };
  const iu = cat.makeInput(mess, 2, {}), id = cat.makeInput(mess, 2, { directed: true }), i0 = cat.makeInput(mess, 1, undefined);
  const before = JSON.stringify(mess);
  T.check('G6', eq(iu.edges, [[0, 1], [0, 2], [0, 3], [1, 2]]) && iu.directed === false && iu.start === 2 &&
    eq(id.edges, [[0, 3], [1, 0], [2, 0], [2, 1], [3, 0]]) && id.directed === true && i0.directed === false && JSON.stringify(mess) === before &&
    eq(iu.pos, mess.pos) && iu.pos !== mess.pos && iu.pos[0] !== mess.pos[0],
    'vô hướng: gộp u-v/v-u và sắp tăng; có hướng: giữ cả hai chiều, sắp tăng; options vắng → vô hướng; data không bị sửa, pos là bản sao. ' + JSON.stringify([iu.edges, id.edges]));
}

// Dựng state bằng tay để kiểm applyStep
function applyTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const data = { n: 4, edges: [[0, 1], [0, 2], [1, 3]], pos: AS.graphData.circleLayout(4), layout: 'circle' };
  const input = cat.makeInput(data, 0, {});
  const run = function (steps) { const s = cat.initState(input); steps.forEach(function (x) { cat.applyStep(s, x); }); return s; };
  const V = function (v, from) { return { type: 'visit', line: 1, msg: 'm', v: v, from: from }; };
  const P = function (v, ds) { return { type: 'push', line: 1, msg: 'm', v: v, ds: ds || 'queue' }; };
  const Q = function (v, ds) { return { type: 'pop', line: 1, msg: 'm', v: v, ds: ds || 'queue' }; };
  const E = function (u, v) { return { type: 'edge', line: 1, msg: 'm', u: u, v: v }; };
  const s0 = cat.initState(input);
  const init = s0.order.length === 0 && eq(s0.orderOf, [-1, -1, -1, -1]) && eq(s0.parent, [-1, -1, -1, -1]) && eq(s0.depth, [-1, -1, -1, -1]) && s0.frontierKind === null &&
    s0.current === null && s0.activeEdge === null && eq(s0.examined, [false, false, false]) && s0.done === false && s0.fault === null && s0.maxFrontier === 0;
  const q1 = run([V(0, null), P(0), Q(0), E(0, 1)]);
  const q2 = run([V(0, null), P(0), Q(0), E(0, 1), V(1, 0), P(1)]);
  const st1 = run([P(0, 'stack'), V(0, null)]);
  const st2 = run([P(0, 'stack'), V(0, null), E(0, 1), P(1, 'stack'), V(1, 0), Q(1, 'stack')]);
  const st3 = run([P(0, 'stack'), V(0, null), Q(0, 'stack')]);
  const dn = run([V(0, null), P(0), Q(0), E(0, 1), V(1, 0), P(1), { type: 'done', line: null, msg: 'm' }]);
  const rows = [
    ['queue: pop đặt current, edge đặt activeEdge và examined', q1.current === 0 && eq(q1.activeEdge, [0, 1]) && eq(q1.examined, [true, false, false]) && q1.fault === null],
    ['mỗi step xóa activeEdge của step trước', q2.activeEdge === null && eq(q2.frontier, [1]) && q2.parent[1] === 0 && q2.depth[1] === 1 && q2.orderOf[1] === 1 && q2.maxFrontier === 1],
    ['stack: push đặt current = v', st1.current === 0 && st1.frontierKind === 'stack' && eq(st1.frontier, [0]) && st1.fault === null],
    ['stack: pop đặt current = phần tử cuối mới', st2.current === 0 && eq(st2.frontier, [0]) && st2.maxFrontier === 2 && st2.fault === null],
    ['stack: pop hết → current = null', st3.current === null && st3.frontier.length === 0],
    ['done: done=true, current=null, giữ order/examined/parent', dn.done && dn.current === null && eq(dn.order, [0, 1]) && eq(dn.examined, [true, false, false]) && dn.parent[1] === 0],
    ['fault: visit lặp đỉnh', /đã được thăm/.test(run([V(0, null), V(0, null)]).fault || '')],
    ['fault: visit đầu tiên khác start', run([V(1, null)]).fault !== null],
    ['fault: visit gốc thứ hai (from null)', run([V(0, null), V(1, null)]).fault !== null],
    ['fault: visit from chưa thăm', run([V(0, null), V(2, 3)]).fault !== null],
    ['fault: push đổi ds', run([P(0, 'queue'), P(1, 'stack')]).fault !== null],
    ['fault: pop khi rỗng', run([Q(0)]).fault !== null],
    ['fault: pop sai phần tử (queue lấy cuối)', run([V(0, null), P(0), V(1, 0), P(1), Q(1)]).fault !== null],
    ['fault: pop sai phần tử (stack lấy đầu)', run([P(0, 'stack'), P(1, 'stack'), Q(0, 'stack')]).fault !== null],
    ['fault: pop khác ds', run([P(0, 'queue'), Q(0, 'stack')]).fault !== null],
    ['fault: edge khi u ≠ current', run([V(0, null), P(0), E(0, 1)]).fault !== null],
    ['fault: edge u chưa thăm', run([E(3, 1)]).fault !== null],
    ['fault: giữ lỗi ĐẦU TIÊN', /đã được thăm/.test(run([V(0, null), V(0, null), Q(2)]).fault || '')]
  ];
  const badRows = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  // cloneState độc lập và giống hệt
  const c = cat.cloneState(q2);
  c.order.push(9); c.frontier.push(9); c.edges[0][0] = 9; c.pos[0][0] = 9; c.examined[1] = true;
  const cloneOk = eq(q2.order, [0, 1]) && eq(q2.frontier, [1]) && q2.edges[0][0] === 0 && q2.pos[0][0] !== 9 && q2.examined[1] === false && eq(cat.cloneState(q2), q2) &&
    cat.cloneState(q1).activeEdge !== q1.activeEdge;
  T.check('G7-state', badRows.length === 0 && init && cloneOk, 'initState/applyStep/cloneState: ' + rows.length + ' hành vi (current theo ds, done giữ order/examined, 10 luật fault); cloneState sao sâu. Sai: ' + (badRows.join(' | ') || 'không'));
}

function metaTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const algos = AS.listByCategory('graph');
  T.check('G7-meta', eq(cat.stepTypes, ['visit', 'push', 'pop', 'edge', 'cycle', 'accept', 'reject', 'done']) &&
    eq(cat.statKeys.map(function (k) { return [k.key, k.label, k.inc]; }), [['visits', 'Đỉnh đã thăm', { visit: 1 }], ['edges', 'Cạnh đã xét', { edge: 1 }]]) &&
    eq(cat.legend.map(function (l) { return l.key + '|' + l.label + '|' + (l.tag || ''); }), ['unvisited|Chưa thăm|', 'frontier|Trong hàng đợi / ngăn xếp|', 'current|Đang xét|', 'finished|Đã xong|finished', 'unreachable|Không tới được|reach', 'stuck|Kẹt do chu trình|stuck', 'comp|Thành phần|components', 'sideA|Phía A|sides', 'sideB|Phía B|sides', 'activeEdge|Cạnh đang xét|', 'treeEdge|Cạnh cây duyệt|tree', 'cycleEdge|Chu trình / cạnh xung đột|cycle', 'mstEdge|Cạnh cây khung|mst', 'rejectedEdge|Cạnh bị loại|mst', 'pqEdge|Cạnh trong hàng đợi ưu tiên|pq', 'weight|Trọng số (số trên cạnh)|mst', 'start|Đỉnh bắt đầu (s)|reach']) &&
    eq(cat.stepFilters.map(function (f) { return f.id + '|' + f.label + '|' + f.types.join('+'); }), ['visit|Thăm đỉnh|visit+done', 'frontier|Hàng đợi / ngăn xếp|push+pop', 'edge|Xét cạnh|edge', 'cycle|Chu trình / xung đột|cycle', 'mst|Nhận / loại cạnh|accept+reject']) &&
    eq(cat.infoFields, [{ key: 'shortestPath', label: 'Đường đi ngắn nhất', summary: true }, { key: 'wholeGraph', label: 'Duyệt toàn đồ thị' }, { key: 'weighted', label: 'Dùng trọng số' }]) &&
    eq(cat.resultColumn.map(function (r) { return r.label + '|' + (typeof r.value); }), ['Thứ tự thăm|undefined', 'Độ sâu cây|function', 'Hàng chờ tối đa|function', 'Kết luận|undefined']) &&
    algos.length === 9 && algos[0].wholeGraph === false && algos[1].wholeGraph === false && algos[0].shortestPath === true && algos[1].shortestPath === false && algos.every(function (a) { return a.stable === undefined && a.inPlace === undefined && typeof a.verify === 'function'; }),
    'stepTypes (có cycle), statKeys (visit/edge), legend 17 mục + tag đúng thứ tự, 5 bộ lọc, infoFields shortestPath + wholeGraph + weighted, resultColumn 4 cột, BFS Có/DFS Không, 9 thuật toán, không stable/inPlace');
}

function validateTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const mk = function (edges, directed) { return cat.makeInput({ n: 4, edges: edges, pos: AS.graphData.circleLayout(4), layout: 'circle' }, 0, { directed: directed }); };
  const u = mk([[0, 1], [1, 2]], false), d = mk([[0, 1], [1, 2]], true);
  const vs = cat.test.validateStep;
  const base = { line: 1, msg: 'm' };
  const t = function (o) { return Object.assign({}, base, o); };
  const rows = [
    ['hợp lệ: visit gốc', vs(t({ type: 'visit', v: 0, from: null }), u) === null],
    ['hợp lệ: edge vô hướng đảo chiều', vs(t({ type: 'edge', u: 1, v: 0 }), u) === null],
    ['hợp lệ: done', vs({ type: 'done', line: null, msg: 'm' }, u) === null],
    ['bắt: cạnh không tồn tại', vs(t({ type: 'edge', u: 0, v: 3 }), u) !== null],
    ['bắt: cạnh sai chiều khi có hướng', vs(t({ type: 'edge', u: 1, v: 0 }), d) !== null],
    ['bắt: visit from sai chiều khi có hướng', vs(t({ type: 'visit', v: 0, from: 1 }), d) !== null],
    ['bắt: visit from = v', vs(t({ type: 'visit', v: 1, from: 1 }), u) !== null],
    ['bắt: ds lạ', vs(t({ type: 'push', v: 0, ds: 'heap' }), u) !== null],
    ['bắt: push thiếu ds', vs(t({ type: 'push', v: 0 }), u) !== null],
    ['bắt: trường thừa i', vs(t({ type: 'push', v: 0, ds: 'queue', i: 1 }), u) !== null],
    ['bắt: trường thừa range', vs(t({ type: 'edge', u: 0, v: 1, range: [0, 1] }), u) !== null],
    ['bắt: type lạ', vs(t({ type: 'swap', i: 0, j: 1 }), u) !== null],
    ['bắt: v ngoài miền', vs(t({ type: 'pop', v: 4, ds: 'queue' }), u) !== null],
    ['bắt: v không nguyên', vs(t({ type: 'visit', v: 0.5, from: null }), u) !== null],
    ['bắt: done có trường thừa', vs({ type: 'done', line: null, msg: 'm', v: 1 }, u) !== null]
  ];
  const miss = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  // verify: sửa tay state cuối của BFS
  const AL = AS.get('bfs');
  const fin = function (input) { const r = AS.utils.collectSteps(AL, input); return H.applyAll(AS, cat, input, r.steps); };
  const inp = mk([[0, 1], [1, 2], [2, 3]], false);
  const ok = cat.test.verify(inp, fin(inp)) === null && AL.verify(inp, fin(inp)) === null;
  const mut = [
    ['thiếu đỉnh tới được', function (s) { s.order.pop(); }],
    ['thăm đỉnh không tới được', function (s) { s.order.push(9); }],
    ['parent sai cạnh', function (s) { s.parent[3] = 0; }],
    ['frontier còn phần tử', function (s) { s.frontier.push(1); }],
    ['cạnh tới được chưa xét', function (s) { s.examined[0] = false; }],
    ['fault khác null', function (s) { s.fault = 'lỗi'; }],
    ['chưa done', function (s) { s.done = false; }],
    ['độ sâu sai', function (s) { s.depth[3] = 7; }]
  ];
  const survived = mut.filter(function (m) { const s = fin(inp); m[1](s); return cat.test.verify(inp, s) === null; }).map(function (m) { return m[0]; });
  const own = [['order', function (s) { s.order = [0, 2, 1, 3]; }], ['parent', function (s) { s.parent[2] = 0; }]];
  const ownSurv = own.filter(function (m) { const s = fin(inp); m[1](s); const r = AL.verify(inp, s); return typeof r !== 'string' || r === ''; }).map(function (m) { return m[0]; });
  T.check('G8', miss.length === 0 && ok && survived.length === 0 && ownSurv.length === 0,
    'validateStep: ' + rows.length + ' ca; verify nhóm bắt ' + mut.length + '/' + mut.length + ' đột biến state; verify BFS bắt sửa order/parent. Sai: ' + [miss.join(' | '), survived.join(' | '), ownSurv.join(' | ')].join(' / '));
}

function registryTests(T, env) {
  const AS = env.AS;
  const base = AS.getCategory('graph');
  let k = 0;
  const reg = function (mod) {
    const sc = JSON.parse(JSON.stringify(base.inputSchema));
    const def = Object.assign({}, base, { id: 'tmp' + (k++), inputSchema: sc });
    mod(def, sc);
    return throwsMsg(function () { AS.registerCategory(def); });
  };
  const has = function (msg, part) { return msg !== null && msg.indexOf(part) >= 0; };
  const rows = [
    ['options sai type', has(reg(function (d, s) { s.options[0].type = 'select'; }), 'tùy chọn "directed" có "type" không hỗ trợ.')],
    ['options trùng id', has(reg(function (d, s) { s.options.push({ id: 'directed', label: 'x', type: 'toggle' }); }), 'tùy chọn "directed" bị trùng id.')],
    ['options thiếu label', has(reg(function (d, s) { s.options[0].label = ''; }), 'thiếu "label"')],
    ['options id sai', has(reg(function (d, s) { s.options[0].id = '1a'; }), '"id" không hợp lệ')],
    ['options default sai kiểu', has(reg(function (d, s) { s.options[0].default = 'no'; }), '"default" không phải boolean')],
    ['options hint sai kiểu', has(reg(function (d, s) { s.options[0].hint = 5; }), '"hint" không phải chuỗi')],
    ['options không phải mảng', has(reg(function (d, s) { s.options = {}; }), '"options" phải là mảng')],
    ['có options thiếu makeInput', has(reg(function (d, s) { delete d.target; d.inputSchema = { size: s.size, kinds: s.kinds, defaultKind: 'sparse', manual: s.manual, options: s.options }; d.makeInput = undefined; }), 'thiếu hàm "makeInput"')],
    ['resultColumn mảng rỗng', has(reg(function (d) { d.resultColumn = []; }), '"resultColumn" cần')],
    ['resultColumn thiếu text', has(reg(function (d) { d.resultColumn = [{ label: 'x' }]; }), '"resultColumn" cần')],
    ['resultColumn value không phải hàm', has(reg(function (d) { d.resultColumn = [{ label: 'x', text: function () { return ''; }, value: 3 }]; }), '"resultColumn" cần')],
    ['sizeOf không phải hàm', has(reg(function (d) { d.sizeOf = 5; }), '"sizeOf" phải là hàm')],
    ['canvasLabel rỗng', has(reg(function (d) { d.canvasLabel = ''; }), '"canvasLabel" phải là chuỗi không rỗng')],
    ['manual.inputHint sai kiểu', has(reg(function (d, s) { s.manual.inputHint = 3; }), '"manual.inputHint" phải là chuỗi')],
    ['manual.inputMode sai kiểu', has(reg(function (d, s) { s.manual.inputMode = 3; }), '"manual.inputMode" phải là chuỗi')],
    ['hợp lệ vẫn đăng ký được', reg(function () {}) === null]
  ];
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  const mkAlgo = function (extra) {
    const a = Object.assign({ id: 'zz' + (k++), category: 'graph', name: 'x', description: 'x', complexity: { best: 'a', avg: 'a', worst: 'a', space: 'a' }, shortestPath: true, wholeGraph: false, weighted: false, pseudocode: ['x'], run: function* () {} }, extra);
    return throwsMsg(function () { AS.register(a); });
  };
  const rows2 = [
    ['verify không phải hàm', has(mkAlgo({ verify: 5 }), '"verify" phải là hàm')],
    ['thiếu shortestPath', has(mkAlgo({ shortestPath: undefined }), 'thiếu trường "shortestPath"')],
    ['thiếu wholeGraph', has(mkAlgo({ wholeGraph: undefined }), 'thiếu trường "wholeGraph"')],
    ['thiếu weighted', has(mkAlgo({ weighted: undefined }), 'thiếu trường "weighted"')],
    ['verify là hàm hợp lệ', mkAlgo({ verify: function () { return null; } }) === null]
  ];
  const bad2 = rows2.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  // Nhóm cũ không khai báo trường mới và không thuật toán nào có verify
  const old = ['sorting', 'searching'].every(function (c) {
    const cc = AS.getCategory(c);
    return cc.inputSchema.options === undefined && cc.sizeOf === undefined && cc.canvasLabel === undefined && cc.inputSchema.manual.inputHint === undefined &&
      AS.listByCategory(c).every(function (a) { return a.verify === undefined; });
  });
  T.check('G13', bad.length === 0 && bad2.length === 0 && old, 'registry báo lỗi đúng ' + (rows.length + rows2.length) + ' ca (options, resultColumn, sizeOf, canvasLabel, manual.input*, verify, shortestPath); Sắp xếp/Tìm kiếm không có trường mới. Sai: ' + bad.concat(bad2).join(' | '));
}

module.exports = { dataTests: dataTests, applyTests: applyTests, metaTests: metaTests, validateTests: validateTests, registryTests: registryTests, components: components };
