'use strict';
/* Kiểm thử Prim/Kruskal (v0.11.0): metadata, ví dụ chuẩn W/W2/K, ca biên, ngẫu nhiên so với tham chiếu độc lập (graph2-ref.js). */
const H = require('./harness');
const Ref = require('./graph2-ref');
const eq = H.eq;

const IDS = ['prim', 'kruskal'];

// Dựng input vô hướng từ văn bản nhập tay (qua parseInput thật của app)
function fromText(AS, text, start) {
  const cat = AS.getCategory('graph');
  const r = cat.parseInput(text);
  if (!r.ok) throw new Error('parseInput lỗi: ' + r.error);
  return cat.makeInput(r.value, start || 0, { directed: false });
}

function stepsOf(AS, id, input) { return AS.utils.collectSteps(AS.get(id), input).steps; }

// Chạy qua player thật: trả { state, stats, steps }
function finalOf(AS, id, input) {
  const cat = AS.getCategory('graph');
  const steps = stepsOf(AS, id, input);
  const p = AS.createPlayer({ category: cat, steps: steps, initialState: cat.initState(input, AS.get(id)) });
  p.seek(steps.length);
  return { state: p.getState(), stats: p.getStats(), steps: steps, player: p };
}

// Chuỗi quyết định "A u v w / R u v w"
function decisions(steps) {
  return steps.filter(function (s) { return s.type === 'accept' || s.type === 'reject'; }).map(function (s) { return (s.type === 'accept' ? 'A ' : 'R ') + s.u + ' ' + s.v + ' ' + s.w; }).join('; ');
}

const W = '0-1:4, 0-2:3, 1-2:1, 1-3:2, 2-3:5, 2-4:6, 3-4:7, 3-5:8, 4-5:9';
const W2 = '0-1:2, 0-2:5, 1-2:3, 3-4:4, 3-5:1, 4-5:1, 6';
const K = '0-1, 0-2, 0-3, 1-2, 1-3, 2-3';

// Ví dụ chuẩn: [tên, văn bản, {prim: [...], kruskal: [...]}]; mỗi mảng = [tổng, visit, edge, kết luận, quyết định]
const EXAMPLES = [
  ['W', W, { prim: [34, 6, 18, 'Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 20', 'A 0 2 3; A 2 1 1; A 1 3 2; R 0 1 4; R 2 3 5; A 2 4 6; R 3 4 7; A 3 5 8; R 4 5 9'],
    kruskal: [17, 0, 8, 'Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 20', 'A 1 2 1; A 1 3 2; A 0 2 3; R 0 1 4; R 2 3 5; A 2 4 6; R 3 4 7; A 3 5 8'] }],
  ['W2', W2, { prim: [26, 7, 12, 'Rừng khung nhỏ nhất: 3 cây, 4 cạnh, tổng trọng số 7', 'A 0 1 2; A 1 2 3; R 0 2 5; A 3 5 1; A 5 4 1; R 3 4 4'],
    kruskal: [13, 0, 6, 'Rừng khung nhỏ nhất: 3 cây, 4 cạnh, tổng trọng số 7', 'A 3 5 1; A 4 5 1; A 0 1 2; A 1 2 3; R 3 4 4; R 0 2 5'] }],
  ['K', K, { prim: [23, 4, 12, 'Cây khung nhỏ nhất: 3 cạnh, tổng trọng số 3', 'A 0 1 1; A 0 2 1; A 0 3 1; R 1 2 1; R 1 3 1; R 2 3 1'],
    kruskal: [7, 0, 3, 'Cây khung nhỏ nhất: 3 cạnh, tổng trọng số 3', 'A 0 1 1; A 0 2 1; A 0 3 1'] }]
];

function metaTests(T, env) {
  const AS = env.AS;
  const spec = { prim: H.read('docs/specs/v0.11.0-prim.md'), prim141: H.read('docs/specs/v0.14.1-sua-do-phuc-tap.md'), kruskal: H.read('docs/specs/v0.11.0-kruskal.md') };
  const NAME = { prim: 'Minimum Spanning Tree (Prim)', kruskal: 'Minimum Spanning Tree (Kruskal)' };
  const TASK = { prim: 'mst-prim', kruskal: 'mst-kruskal' };
  const TAGS = { prim: ['finished', 'mst', 'pq'], kruskal: ['components', 'mst'] };
  const SPACE = { prim: 'O(E)', kruskal: 'O(V + E)' };
  const TIME = { prim: 'O(E²)', kruskal: 'O(E log E)' };
  const PC = { prim: 14, kruskal: 8 };
  IDS.forEach(function (id) {
    const a = AS.get(id), bad = [];
    if (a.name !== NAME[id]) bad.push('name ' + a.name);
    if (a.category !== 'graph' || a.shortestPath !== false || a.wholeGraph !== true || a.weighted !== true || a.task !== TASK[id]) bad.push('cờ/task');
    if (!eq(a.complexity, { best: TIME[id], avg: TIME[id], worst: TIME[id], space: SPACE[id] })) bad.push('complexity');
    if (!eq(a.requires, { directed: false }) || !eq(a.legendTags, TAGS[id])) bad.push('requires/legendTags');
    if (a.pseudocode.length !== PC[id] || typeof a.verify !== 'function' || !a.description) bad.push('pseudocode ' + a.pseudocode.length);
    // Mã giả nguyên văn từ khối ``` của spec: dòng "n  nội dung" (n 1 hoặc 2 chữ số)
    const blk = spec[id].split('### 3.4')[1].split('```')[1].split('\n').filter(function (l) { return /^\s?\d+  /.test(l); }).map(function (l) { return l.replace(/^\s?\d+  /, ''); });
    if (!eq(blk, a.pseudocode)) bad.push('mã giả ≠ spec: ' + blk.length + ' dòng spec');
    // Prim: mô tả theo spec 0.14.1 (thay spec 0.11.0); Kruskal giữ spec 0.11.0
    const desc = (id === 'prim' ? spec.prim141.match(/## 1\. Minimum Spanning Tree \(Prim\)[\s\S]*?description: '([^']+)'/) : spec[id].match(/description: '([^']+)'/));
    if (!desc || desc[1] !== a.description) bad.push('description ≠ spec');
    T.check('G2-META-' + id, bad.length === 0, id + ': tên chốt, cờ, task, độ phức tạp, requires, legendTags, mã giả (' + a.pseudocode.length + ' dòng) và mô tả nguyên văn spec. Sai: ' + (bad.join(', ') || 'không'));
  });
}

function exampleTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  EXAMPLES.forEach(function (ex) {
    IDS.forEach(function (id) {
      const input = fromText(AS, ex[1]);
      const want = ex[2][id], bad = [];
      const f = finalOf(AS, id, input);
      const ref = Ref[id](input);
      if (f.steps.length !== want[0]) bad.push('tổng ' + f.steps.length + ' ≠ ' + want[0]);
      if (f.stats.visits !== want[1] || f.stats.edges !== want[2]) bad.push('bộ đếm ' + f.stats.visits + '/' + f.stats.edges);
      if (f.steps[f.steps.length - 1].msg !== 'Hoàn tất! ' + want[3] + '.') bad.push('done "' + f.steps[f.steps.length - 1].msg + '"');
      if (decisions(f.steps) !== want[4]) bad.push('quyết định ' + decisions(f.steps));
      if (!eq(f.steps, ref.steps)) bad.push('step (kể cả msg) ≠ tham chiếu độc lập');
      if (f.state.fault !== null || cat.test.verify(input, f.state) || AS.get(id).verify(input, f.state)) bad.push('fault/verify');
      const col = cat.resultColumn.map(function (c) { return c.text(f.state); });
      if (col[3] !== want[3]) bad.push('cột Kết luận "' + col[3] + '"');
      T.check('EX-' + id + '-' + ex[0], bad.length === 0, id + ' ' + ex[0] + ': ' + want[0] + ' step, Đỉnh thăm ' + want[1] + ', Cạnh xét ' + want[2] + ', "' + want[3] + '", quyết định khớp spec. ' + bad.join(' | '));
    });
  });
  // Cột kết quả: Prim độ sâu/hàng chờ; Kruskal "—"
  const cols = function (id, txt) { const f = finalOf(AS, id, fromText(AS, txt)); return cat.resultColumn.map(function (c) { return c.text(f.state); }).slice(0, 3).join(' | '); };
  const vals = function (id, txt) { const f = finalOf(AS, id, fromText(AS, txt)); return cat.resultColumn.slice(1, 3).map(function (c) { return c.value(f.state); }).join(','); };
  const okCols = cols('prim', W) === '0 → 2 → 1 → 3 → 4 → 5 | 4 | 5' && cols('prim', W2) === '0 → 1 → 2 → 3 → 5 → 4 → 6 | 2 | 2' && cols('prim', K) === '0 → 1 → 2 → 3 | 1 | 4' &&
    cols('kruskal', W) === '— | — | —' && vals('kruskal', W) === '-1,-1';
  T.check('EX-columns', okCols, 'cột bảng tổng kết: Prim W/W2/K (thứ tự thăm, độ sâu 4/2/1, hàng chờ 5/2/4), Kruskal "—" và value −1: ' + cols('prim', W) + ' ; ' + cols('kruskal', W));
  // Msg nguyên văn spec (Prim W #1-#6, #21, #34; W2 #13, #25, #26; Kruskal W)
  const pw = stepsOf(AS, 'prim', fromText(AS, W)).map(function (s) { return s.msg; });
  const pw2 = stepsOf(AS, 'prim', fromText(AS, W2)).map(function (s) { return s.msg; });
  const kw = stepsOf(AS, 'kruskal', fromText(AS, W)).map(function (s) { return s.msg; });
  const kw2 = stepsOf(AS, 'kruskal', fromText(AS, W2)).map(function (s) { return s.msg; });
  const D = '\u2013';
  const lit = [
    pw[0] === 'PQ rỗng, đỉnh 0 chưa trong cây → bắt đầu cây thứ 1 từ gốc 0: đưa 0 vào cây (thứ tự 1)',
    pw[1] === 'Xét cạnh 0 ' + D + ' 1 (w = 4): đỉnh 1 chưa trong cây → đưa 0' + D + '1:4 vào PQ: PQ = [0' + D + '1:4]',
    pw[2] === 'Xét cạnh 0 ' + D + ' 2 (w = 3): đỉnh 2 chưa trong cây → đưa 0' + D + '2:3 vào PQ: PQ = [0' + D + '2:3, 0' + D + '1:4]',
    pw[3] === 'Lấy 0' + D + '2:3 nhỏ nhất khỏi PQ: đỉnh 2 chưa trong cây → nhận cạnh 0 ' + D + ' 2 (w = 3) vào T, tổng trọng số 3: PQ = [0' + D + '1:4]',
    pw[4] === 'Đưa đỉnh 2 vào cây (thứ tự 2), cha của 2 là 0',
    pw[5] === 'Xét cạnh 2 ' + D + ' 0 (w = 3): đỉnh 0 đã trong cây → bỏ qua',
    pw[20] === 'Lấy 0' + D + '1:4 nhỏ nhất khỏi PQ: đỉnh 1 đã trong cây → loại cạnh 0 ' + D + ' 1 (w = 4) vì tạo chu trình: PQ = [2' + D + '3:5, 2' + D + '4:6, 3' + D + '4:7, 3' + D + '5:8]',
    pw[33] === 'Hoàn tất! Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 20.',
    pw2[12] === 'PQ rỗng, đỉnh 3 chưa trong cây → bắt đầu cây thứ 2 từ gốc 3: đưa 3 vào cây (thứ tự 4)',
    pw2[24] === 'PQ rỗng, đỉnh 6 chưa trong cây → bắt đầu cây thứ 3 từ gốc 6: đưa 6 vào cây (thứ tự 7)',
    pw2[25] === 'Hoàn tất! Rừng khung nhỏ nhất: 3 cây, 4 cạnh, tổng trọng số 7.',
    kw[0] === 'Xét cạnh thứ 1/9 đã sắp: 1 ' + D + ' 2 (w = 1); find(1) = 1, find(2) = 2 → khác tập',
    kw[1] === 'Nhận cạnh 1 ' + D + ' 2 (w = 1) vào T, hợp hai tập thành {1, 2} (đại diện 1): T có 1 cạnh, tổng trọng số 1',
    kw[4] === 'Xét cạnh thứ 3/9 đã sắp: 0 ' + D + ' 2 (w = 3); find(0) = 0, find(2) = 1 → khác tập',
    kw[5] === 'Nhận cạnh 0 ' + D + ' 2 (w = 3) vào T, hợp hai tập thành {0, 1, 2, 3} (đại diện 0): T có 3 cạnh, tổng trọng số 6',
    kw[6] === 'Xét cạnh thứ 4/9 đã sắp: 0 ' + D + ' 1 (w = 4); find(0) = 0, find(1) = 0 → cùng tập',
    kw[7] === 'Bỏ cạnh 0 ' + D + ' 1 (w = 4): hai đầu đã cùng tập (đại diện 0) → thêm vào sẽ tạo chu trình',
    kw[15] === 'Nhận cạnh 3 ' + D + ' 5 (w = 8) vào T, hợp hai tập thành {0, 1, 2, 3, 4, 5} (đại diện 0): T có 5 cạnh, tổng trọng số 20; đã đủ 5 cạnh → dừng',
    kw[16] === 'Hoàn tất! Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 20.',
    kw2[12] === 'Hoàn tất! Rừng khung nhỏ nhất: 3 cây, 4 cạnh, tổng trọng số 7.'
  ];
  const badLit = lit.map(function (x, i) { return x ? null : i; }).filter(function (x) { return x !== null; });
  T.check('EX-msg-literal', badLit.length === 0, '19 msg nguyên văn spec (Prim W #1–#6/#21/#34, W2 #13/#25/#26; Kruskal W #1/#2/#5–#8/#16/#17, W2 #13); ca sai: ' + (badLit.join(',') || 'không'));
}

// Ca biên theo spec: [tên, văn bản, tổng Prim, thăm, cạnh xét Prim, tổng Kruskal, cạnh xét Kruskal, kết luận]
const EDGE = [
  ['n=1', '0', 2, 1, 0, 1, 0, 'Cây khung nhỏ nhất: 0 cạnh, tổng trọng số 0'],
  ['6 đỉnh cô lập', '0, 1, 2, 3, 4, 5', 7, 6, 0, 1, 0, 'Rừng khung nhỏ nhất: 6 cây, 0 cạnh, tổng trọng số 0'],
  ['C6 w=5', '0-1:5, 1-2:5, 2-3:5, 3-4:5, 4-5:5, 5-0:5', 25, 6, 12, 11, 5, 'Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 25'],
  ['hai chiều khác w', '0-1:5, 1-0:3', 6, 2, 2, 3, 1, 'Cây khung nhỏ nhất: 1 cạnh, tổng trọng số 5'],
  ['W lộn xộn', '4-5:9, 4-3:7, 3-5:8, 2-4:6, 3-2:5, 3-1:2, 2-1:1, 2-0:3, 1-0:4', 34, 6, 18, 17, 8, 'Cây khung nhỏ nhất: 5 cạnh, tổng trọng số 20'],
  ['hợp hai tập có nhãn', '0-1:1, 2-3:1, 1-2:2', 3 * 3 + 4 + 1, 4, 6, 7, 3, 'Cây khung nhỏ nhất: 3 cạnh, tổng trọng số 4']
];

function edgeTests(T, env) {
  const AS = env.AS;
  const bad = [];
  EDGE.forEach(function (c) {
    const input = fromText(AS, c[1]);
    const p = finalOf(AS, 'prim', input), k = finalOf(AS, 'kruskal', input);
    const tag = c[0] + ': ';
    if (p.steps.length !== c[2] || p.stats.visits !== c[3] || p.stats.edges !== c[4]) bad.push(tag + 'Prim ' + p.steps.length + '/' + p.stats.visits + '/' + p.stats.edges);
    if (k.steps.length !== c[5] || k.stats.visits !== 0 || k.stats.edges !== c[6]) bad.push(tag + 'Kruskal ' + k.steps.length + '/' + k.stats.edges);
    [p, k].forEach(function (f) { if (f.steps[f.steps.length - 1].msg !== 'Hoàn tất! ' + c[7] + '.') bad.push(tag + 'kết luận ' + f.steps[f.steps.length - 1].msg); });
  });
  // Đường 16 đỉnh: Prim 62 step, 15 accept, 0 reject, hàng chờ 1, độ sâu 15; Kruskal 31 step, không reject
  const e = []; for (let i = 0; i < 15; i++) e.push(i + '-' + (i + 1) + ':' + (9 - Math.floor(9 * i / 15)));
  const path = fromText(AS, e.join(', '));
  const p = finalOf(AS, 'prim', path), k = finalOf(AS, 'kruskal', path);
  const cnt = function (st, t) { return st.filter(function (s) { return s.type === t; }).length; };
  if (p.steps.length !== 62 || cnt(p.steps, 'accept') !== 15 || cnt(p.steps, 'reject') !== 0 || p.state.maxFrontier !== 1 || p.stats.edges !== 30) bad.push('đường 16 Prim ' + p.steps.length);
  if (k.steps.length !== 31 || cnt(k.steps, 'reject') !== 0 || k.stats.edges !== 15 || !k.state.comp.every(function (x) { return x === 1; })) bad.push('đường 16 Kruskal ' + k.steps.length);
  // C6 theo thứ tự quyết định (spec Prim §6: A 0 1 5, A 0 5 5, A 1 2 5, A 2 3 5, A 3 4 5, R 5 4 5) và Kruskal (nhận 0-1, 0-5, 1-2, 2-3, 3-4)
  const c6 = fromText(AS, '0-1:5, 1-2:5, 2-3:5, 3-4:5, 4-5:5, 5-0:5');
  if (decisions(stepsOf(AS, 'prim', c6)) !== 'A 0 1 5; A 0 5 5; A 1 2 5; A 2 3 5; A 3 4 5; R 5 4 5') bad.push('C6 Prim ' + decisions(stepsOf(AS, 'prim', c6)));
  if (decisions(stepsOf(AS, 'kruskal', c6)) !== 'A 0 1 5; A 0 5 5; A 1 2 5; A 2 3 5; A 3 4 5') bad.push('C6 Kruskal ' + decisions(stepsOf(AS, 'kruskal', c6)));
  // Hợp hai tập có nhãn: nhãn giữ nhỏ, compCount = 2, comp toàn 1
  const lab = finalOf(AS, 'kruskal', fromText(AS, '0-1:1, 2-3:1, 1-2:2')).state;
  if (!eq(lab.comp, [1, 1, 1, 1]) || lab.compCount !== 2) bad.push('nhãn ' + lab.comp + ' compCount ' + lab.compCount);
  // W2 nhãn cuối Kruskal
  const w2 = finalOf(AS, 'kruskal', fromText(AS, W2)).state;
  if (!eq(w2.comp, [2, 2, 2, 1, 1, 1, 0]) || w2.compCount !== 2) bad.push('W2 nhãn ' + w2.comp + ' ' + w2.compCount);
  // W: mst/rejected/cursor/compCount Kruskal; Prim parent
  const kw = finalOf(AS, 'kruskal', fromText(AS, W)).state;
  if (!eq(kw.mst, [2, 3, 1, 5, 7]) || !eq(kw.rejected, [0, 4, 6]) || kw.cursor !== 8 || kw.compCount !== 1 || !eq(kw.sorted, [2, 3, 1, 0, 4, 5, 6, 7, 8])) bad.push('state Kruskal W');
  const pw = finalOf(AS, 'prim', fromText(AS, W)).state;
  if (!eq(pw.parent.map(function (x) { return x < 0 ? null : x; }), [null, 2, 0, 1, 2, 3]) || !eq(pw.mst, [1, 2, 3, 5, 7]) || !eq(pw.rejected, [0, 4, 6, 8])) bad.push('cha Prim W ' + pw.parent);
  // Đổi s không đổi step; công tắc không có hướng
  const s0 = stepsOf(AS, 'prim', fromText(AS, W, 0)), s4 = stepsOf(AS, 'prim', fromText(AS, W, 4));
  const k0 = stepsOf(AS, 'kruskal', fromText(AS, W, 0)), k5 = stepsOf(AS, 'kruskal', fromText(AS, W, 5));
  if (!eq(s0, s4) || !eq(k0, k5)) bad.push('đổi s đổi step');
  T.check('EDGE-mst', bad.length === 0, EDGE.length + ' ca biên + đường 16, C6, nhãn tập, W2, state W, đổi s theo spec §6. Sai: ' + (bad.slice(0, 5).join(' | ') || 'không'));
}

// Đồ thị ngẫu nhiên vô hướng có trọng số (nhiều trùng trọng số để thử tie-break)
function randomInputs(AS, total, wmax) {
  const rng = AS.utils.createRng(4242);
  const out = [];
  for (let t = 0; t < total; t++) {
    const n = AS.utils.randomInt(rng, 1, 16), m = AS.utils.randomInt(rng, 0, Math.min(3 * n, 24));
    const edges = [], weights = [];
    for (let k = 0; k < m; k++) {
      const u = AS.utils.randomInt(rng, 0, n - 1), v = AS.utils.randomInt(rng, 0, n - 1);
      if (u === v) continue;
      edges.push(t % 3 === 0 ? [v, u] : [u, v]);
      weights.push(AS.utils.randomInt(rng, 1, t % 2 ? 3 : wmax));
    }
    const data = { n: n, edges: edges, weights: weights, pos: AS.graphData.circleLayout(n), layout: 'circle' };
    out.push(AS.getCategory('graph').makeInput(data, AS.utils.randomInt(rng, 0, n - 1), { directed: false }));
  }
  return out;
}

function randomTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('graph');
  const bad = [];
  let runs = 0;
  randomInputs(AS, 500, 9).concat(AS.graphCases.all(AS.utils.createRng(9), 0).filter(function (c) { return !c.input.directed; }).map(function (c) { return c.input; })).forEach(function (input, k) {
    const ref = { prim: Ref.prim(input), kruskal: Ref.kruskal(input) };
    const m = input.edges.length;
    const msf = Ref.msfByPrimArray(input);
    if (m <= 14 && Ref.msfByBruteForce(input) !== msf) bad.push('#' + k + ' tham chiếu vét cạnh ≠ Prim mảng');
    const concl = {};
    IDS.forEach(function (id) {
      runs++;
      const f = finalOf(AS, id, input), tag = id + '#' + k + ' ';
      if (!eq(f.steps, ref[id].steps)) { bad.push(tag + 'step ≠ tham chiếu'); return; }
      if (f.state.fault !== null) bad.push(tag + 'fault ' + f.state.fault);
      const v = cat.test.verify(input, f.state) || AS.get(id).verify(input, f.state);
      if (v) bad.push(tag + 'verify ' + v);
      if (f.state.totalWeight !== msf) bad.push(tag + 'tổng ' + f.state.totalWeight + ' ≠ ' + msf);
      if (id === 'prim' && f.steps.length !== input.n + 3 * m + 1) bad.push(tag + 'tổng step ≠ n+3m+1');
      f.steps.forEach(function (s) {
        const okLine = id === 'prim' ? { visit: [4, 11], edge: [14], accept: [10], reject: [8], done: [null] } : { edge: [4], accept: [8], reject: [6], done: [null] };
        if (!okLine[s.type] || okLine[s.type].indexOf(s.line) < 0) bad.push(tag + s.type + ' line ' + s.line);
      });
      concl[id] = cat.resultColumn[3].text(f.state);
    });
    if (concl.prim !== concl.kruskal) bad.push('#' + k + ' kết luận Prim ≠ Kruskal');
  });
  T.check('RND-mst', bad.length === 0, runs + ' lần chạy (Prim/Kruskal × ~' + (runs / 2) + ' đồ thị vô hướng) khớp tham chiếu độc lập: step + msg, fault null, verify, tổng = MSF (vét cạnh/Prim mảng), n+3m+1, line, Prim = Kruskal. ' + bad.slice(0, 4).join(' | '));
}

module.exports = { IDS: IDS, W: W, W2: W2, K: K, fromText: fromText, stepsOf: stepsOf, finalOf: finalOf, decisions: decisions, randomInputs: randomInputs,
  metaTests: metaTests, exampleTests: exampleTests, edgeTests: edgeTests, randomTests: randomTests };
