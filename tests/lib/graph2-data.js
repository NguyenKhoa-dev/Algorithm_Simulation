'use strict';
/* Kiểm thử dữ liệu có trọng số v0.11.0: sinh tất định (W1), nhập tay (W2), makeInput (W3), không hồi quy 7 thuật toán cũ so với bản 0.10.0 qua git (W4). */
const vm = require('vm');
const H = require('./harness');
const Hist = require('./history');
const T2 = require('./graph2-tests');
const eq = H.eq;

// Nạp toàn bộ app ở commit 0.10.0 (git chỉ đọc); null nếu không có git
function loadV0100() {
  const html = Hist.git(['show', Hist.COMMITS['0.10.0'] + ':index.html']);
  if (html === null) return null;
  const sandbox = { window: {}, console: { log: function () {}, info: function () {}, warn: function () {}, error: function () {}, table: function () {}, debug: function () {} },
    performance: { now: function () { return 0; } }, requestAnimationFrame: function () { return 1; }, cancelAnimationFrame: function () {} };
  const ctx = vm.createContext(sandbox);
  const re = /<script\s+[^>]*src="(js\/(?:core|categories|renderers|algorithms)\/[^"]+)"/g;
  let m;
  while ((m = re.exec(html))) vm.runInContext(Hist.git(['show', Hist.COMMITS['0.10.0'] + ':' + m[1]]), ctx, { filename: 'v0.10.0:' + m[1] });
  return sandbox.window.AlgoSim;
}

function generationTests(T, env) {
  const AS = env.AS, OLD = loadV0100();
  if (!OLD) { T.check('W1', true, 'SKIP: không đọc được git (0.10.0)', true); return; }
  const bad = [];
  let cases = 0;
  AS.graphGen.KINDS.forEach(function (kind) {
    [4, 9, 16].forEach(function (n) {
      for (let seed = 1; seed <= 20; seed++) {
        cases++;
        const r1 = AS.utils.createRng(seed), r0 = OLD.utils.createRng(seed);
        const a = AS.getCategory('graph').createInput({ size: n, kind: kind }, r1);
        const b = OLD.getCategory('graph').createInput({ size: n, kind: kind }, r0);
        const tag = kind + n + '/' + seed + ' ';
        if (!eq({ n: a.n, edges: a.edges, pos: a.pos, layout: a.layout }, b)) bad.push(tag + 'cấu trúc ≠ 0.10.0');
        if (r1() !== r0()) bad.push(tag + 'rng kế tiếp lệch');
        if (!Array.isArray(a.weights) || a.weights.length !== a.edges.length || !a.weights.every(function (w) { return Number.isInteger(w) && w >= 1 && w <= 9; })) bad.push(tag + 'weights');
        if (!eq(a.weights, AS.graphGen.weightsFor(a.n, a.edges.map(function (e) { return e.slice(); })))) bad.push(tag + 'weightsFor không tất định');
      }
    });
  });
  // Phân bố đều 1..9 trên cấu trúc dày; cùng cấu trúc ⇒ cùng trọng số; cấu trúc khác ⇒ (thường) khác
  const seen = {};
  for (let seed = 1; seed <= 30; seed++) AS.getCategory('graph').createInput({ size: 16, kind: 'dense' }, AS.utils.createRng(seed)).weights.forEach(function (w) { seen[w] = (seen[w] || 0) + 1; });
  const dist = Object.keys(seen).length === 9 && Object.keys(seen).every(function (k) { return seen[k] > 30; });
  if (!dist) bad.push('phân bố ' + JSON.stringify(seen));
  // Giá trị FNV-1a độc lập: tính tay chuỗi "3|0-1,1-2"
  let h = 2166136261; '3|0-1,1-2'.split('').forEach(function (c) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; });
  const rr = AS.utils.createRng(h);
  const want = [AS.utils.randomInt(rr, 1, 9), AS.utils.randomInt(rr, 1, 9)];
  if (!eq(AS.graphGen.weightsFor(3, [[0, 1], [1, 2]]), want)) bad.push('FNV-1a');
  T.check('W1', bad.length === 0, 'createInput 6 kiểu × n{4,9,16} × 20 seed (' + cases + ' ca): n/edges/pos/layout deepEqual 0.10.0, rng() kế tiếp bằng nhau, weights nguyên 1..9 đủ dài, tất định theo FNV-1a, phân bố đủ 9 giá trị. ' + bad.slice(0, 3).join(' | '));
}

function parseTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('graph'), p = cat.parseInput;
  const m = function (t) { const r = p(t); return r.ok ? 'ok' : r.error; };
  const note = function (t) { const r = p(t); return r.ok ? (r.note === undefined ? null : r.note) : 'LỖI'; };
  const w = function (t) { const r = p(t); return r.ok ? r.value.weights : null; };
  const rows = [
    ['0-1:5, 1-2 → [5,1]', eq(w('0-1:5, 1-2'), [5, 1]) && note('0-1:5, 1-2') === null],
    ['lỗi 3:5', m('3:5') === 'Mục "3:5" không hợp lệ: trọng số chỉ ghi sau một cạnh (vd 0-1:5).'],
    ['lỗi 0-1:', m('0-1:') === 'Cạnh "0-1" thiếu trọng số sau dấu ":" (dùng số nguyên từ 1 đến 9).'],
    ['lỗi 0-1:a', m('0-1:a') === 'Trọng số "a" của cạnh "0-1" không hợp lệ: chỉ dùng số nguyên từ 1 đến 9.'],
    ['lỗi 0-1:2.5', m('0-1:2.5') === 'Trọng số "2.5" của cạnh "0-1" không hợp lệ: chỉ dùng số nguyên từ 1 đến 9.'],
    ['lỗi 0-1:-3', m('0-1:-3') === 'Trọng số "-3" của cạnh "0-1" không hợp lệ: chỉ dùng số nguyên từ 1 đến 9.'],
    ['lỗi 0-1:0', m('0-1:0') === 'Trọng số 0 của cạnh "0-1" ngoài phạm vi: chỉ dùng số nguyên từ 1 đến 9.'],
    ['lỗi 0-1:12', m('0-1:12') === 'Trọng số 12 của cạnh "0-1" ngoài phạm vi: chỉ dùng số nguyên từ 1 đến 9.'],
    ['lỗi dạng sai', m('0-1-2') === 'Mục "0-1-2" không hợp lệ: dùng dạng u-v hoặc u-v:w (vd 0-1 hoặc 0-1:5), hoặc một số đỉnh đơn lẻ.'],
    ['thứ tự kiểm: đỉnh vượt trước trọng số', m('0-16:99') === 'Đỉnh "16" vượt giới hạn: chỉ dùng đỉnh từ 0 đến 15 (tối đa 16 đỉnh).'],
    ['thứ tự kiểm: khuyên trước trọng số', m('3-3:99').indexOf('không hỗ trợ khuyên (cạnh nối một đỉnh với chính nó).') > 0 && m('3-3:99').indexOf('99') !== m('3-3:99').indexOf('Trọng số') + 1],
    ['rỗng', m('') === 'Vui lòng nhập danh sách cạnh, ví dụ: 0-1:4, 1-2:7, 2-3.'],
    ['0 - 1 : 5 hợp lệ', eq(w('0 - 1 : 5'), [5])],
    ['0->1:5 có hướng', p('0->1:5').ok && eq(w('0->1:5'), [5])],
    ['05 đọc là 5', eq(p('05-1:03').value.edges, [[5, 1]]) && eq(w('05-1:03'), [3])],
    ['trùng: giữ trọng số viết trước + ghi chú', eq(w('0-1:5, 0-1:3'), [5]) && note('0-1:5, 0-1:3') === 'Đã bỏ 1 cạnh trùng lặp. Cạnh 0-1 được nhập nhiều lần với trọng số khác nhau: giữ trọng số viết trước (5).'],
    ['trùng cùng trọng số: không ghi chú mới', note('0-1:5, 0-1:5') === 'Đã bỏ 1 cạnh trùng lặp.'],
    ['hai chiều khác w', eq(w('0-1:5, 1-0:3'), [5, 3]) && note('0-1:5, 1-0:3') === 'Có cặp cạnh hai chiều (vd 0-1 và 1-0): khi vô hướng, hai cạnh được gộp làm một. Khi vô hướng, cặp 0-1 và 1-0 có trọng số khác nhau: giữ trọng số của cạnh viết trước (5).'],
    ['hai chiều cùng w: không câu mới', note('0-1:2, 1-0:2') === 'Có cặp cạnh hai chiều (vd 0-1 và 1-0): khi vô hướng, hai cạnh được gộp làm một.'],
    ['đỉnh cô lập sau cùng', note('0-1:5, 1-0:3, 5') === 'Có cặp cạnh hai chiều (vd 0-1 và 1-0): khi vô hướng, hai cạnh được gộp làm một. Khi vô hướng, cặp 0-1 và 1-0 có trọng số khác nhau: giữ trọng số của cạnh viết trước (5). Đỉnh 2, 3, 4 không có cạnh nào (đỉnh cô lập).'],
    ['trùng + khác w + hai chiều: thứ tự câu', (function () {
      const t = note('0-1:5, 0-1:3, 2-3:1, 3-2:4');
      return t.indexOf('Đã bỏ 1 cạnh trùng lặp.') === 0 && t.indexOf('nhiều lần với trọng số khác nhau') > 0 && t.indexOf('nhiều lần') < t.indexOf('hai chiều') && t.indexOf('hai chiều') < t.indexOf('có trọng số khác nhau: giữ trọng số của cạnh viết trước (1)');
    }())],
    ['n suy từ cạnh, bố cục tròn', p('0-9:2').value.n === 10 && p('0-9:2').value.layout === 'circle']
  ];
  // Đầu vào không trọng số: value.edges và note như 0.10.0
  const OLD = loadV0100();
  const legacy = ['0-1, 1-2', '0 -> 1, 1 - 2', '0-1, 1-0, 0-1', '5', '0-1; 2-3 7', '0-1, 1-0', '3-1, 1-3, 0-2, 2-0, 9', '7'];
  const legacyBad = legacy.filter(function (t) {
    if (!OLD) return false;
    const a = p(t), b = OLD.getCategory('graph').parseInput(t);
    return !(a.ok === b.ok && (a.ok ? eq(a.value.edges, b.value.edges) && a.note === b.note && a.value.n === b.value.n && a.value.weights.every(function (x) { return x === 1; }) : true));
  });
  rows.push(['input không trọng số = 0.10.0 (value.edges, note, n; w = 1)', legacyBad.length === 0]);
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('W2', bad.length === 0, 'parseInput có trọng số: ' + rows.length + ' hành vi (5 lỗi + đỉnh/khuyên trước trọng số, 2 ghi chú mới đúng điều kiện/thứ tự, khoảng trắng, ->, 05, legacy = 0.10.0). Sai: ' + (bad.join(' | ') || 'không'));
}

function makeInputTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('graph'), G = AS.graphData;
  const pos = G.circleLayout(4);
  const rows = [];
  const a = cat.makeInput({ n: 4, edges: [[0, 1], [1, 2]], pos: pos, layout: 'circle' }, 0, { directed: false });
  rows.push(['thiếu weights ⇒ toàn 1', eq(a.weights, [1, 1])]);
  const b = cat.makeInput({ n: 4, edges: [[1, 0], [0, 1], [2, 1], [1, 2]], weights: [5, 3, 7, 2], pos: pos, layout: 'circle' }, 0, { directed: false });
  rows.push(['gộp vô hướng giữ trọng số viết trước', eq(b.edges, [[0, 1], [1, 2]]) && eq(b.weights, [5, 7])]);
  const c = cat.makeInput({ n: 4, edges: [[1, 0], [0, 1], [2, 3], [0, 2]], weights: [5, 3, 7, 2], pos: pos, layout: 'circle' }, 0, { directed: true });
  rows.push(['có hướng: hai chiều giữ hai trọng số, sắp (u,v) kéo weights theo', eq(c.edges, [[0, 1], [0, 2], [1, 0], [2, 3]]) && eq(c.weights, [3, 2, 5, 7])]);
  const data = { n: 4, edges: [[0, 1], [1, 0], [2, 3]], weights: [5, 3, 7], pos: pos, layout: 'circle' };
  const snap = JSON.stringify(data);
  const u1 = cat.makeInput(data, 0, { directed: false }), d1 = cat.makeInput(data, 0, { directed: true }), u2 = cat.makeInput(data, 0, { directed: false });
  rows.push(['đổi công tắc qua lại không đổi data, trọng số giữ', JSON.stringify(data) === snap && eq(u1, u2) && eq(d1.weights, [5, 3, 7]) && eq(u1.weights, [5, 7])]);
  rows.push(['normalize cũ giữ chữ ký/kết quả', eq(G.normalize([[1, 0], [0, 1], [2, 3]], false), [[0, 1], [2, 3]]) && eq(G.normalize([[1, 0], [0, 1]], true), [[0, 1], [1, 0]])]);
  rows.push(['weightOf: hai chiều vô hướng, không có cạnh −1, thiếu weights = 1',
    G.weightOf(u1, 0, 1) === 5 && G.weightOf(u1, 1, 0) === 5 && G.weightOf(u1, 0, 3) === -1 && G.weightOf({ edges: [[0, 1]], directed: false }, 1, 0) === 1 && G.weightOf(d1, 1, 0) === 3 && G.weightOf(d1, 0, 1) === 5]);
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('W3', bad.length === 0, 'makeInput/normalize/weightOf có trọng số: ' + rows.length + ' hành vi. Sai: ' + (bad.join(' | ') || 'không'));
}

// W4: 7 thuật toán cũ cho chuỗi step giống hệt 0.10.0 trên mọi ca test.inputs của 0.10.0 (gắn weights ngẫu nhiên không đổi gì)
function regressionTests(T, env) {
  const AS = env.AS, OLD = loadV0100();
  if (!OLD) { T.check('W4', true, 'SKIP: không đọc được git (0.10.0)', true); return; }
  const OLDIDS = ['bfs', 'dfs', 'connected-components', 'cycle-detection', 'bipartite-check', 'topo-kahn', 'topo-dfs'];
  const cases = OLD.getCategory('graph').test.inputs(OLD.utils.createRng(12345), 150);
  const bad = [];
  let runs = 0;
  cases.forEach(function (c, k) {
    OLDIDS.forEach(function (id) {
      if (OLD.unmetRequirement(OLD.get(id), c.options) !== null) return;
      const oldSteps = OLD.utils.collectSteps(OLD.get(id), JSON.parse(JSON.stringify(c.input))).steps;
      [false, true].forEach(function (withW) {
        const inp = JSON.parse(JSON.stringify(c.input));
        if (withW) inp.weights = AS.graphGen.weightsFor(inp.n, inp.edges);
        const steps = AS.utils.collectSteps(AS.get(id), inp).steps;
        runs++;
        if (JSON.stringify(steps) !== JSON.stringify(oldSteps)) bad.push(id + '#' + k + (withW ? '+w' : ''));
        // Bộ đếm và state không đổi theo trọng số
        if (withW && k % 10 === 0) {
          const cat = AS.getCategory('graph');
          const f = cat.initState(inp, AS.get(id)); steps.forEach(function (s) { cat.applyStep(f, s); });
          if (f.fault !== null || f.totalWeight !== 0 || f.mst.length !== 0 || f.pq.length !== 0) bad.push(id + '#' + k + ' state cây khung không rỗng');
        }
      });
    });
  });
  // Legend/bộ đếm của thuật toán cũ như 0.10.0 (8 mục BFS; tag; statKeys)
  const oc = OLD.getCategory('graph'), nc = AS.getCategory('graph');
  const oldLegendKept = oc.legend.every(function (l, i) { return JSON.stringify(l) === JSON.stringify(nc.legend.filter(function (x) { return oc.legend.some(function (y) { return y.key === x.key; }); })[i]); });
  if (!oldLegendKept) bad.push('legend cũ đổi thứ tự/nội dung');
  if (JSON.stringify(oc.statKeys) !== JSON.stringify(nc.statKeys)) bad.push('statKeys đổi');
  OLDIDS.forEach(function (id) { if (!eq(OLD.get(id).legendTags, AS.get(id).legendTags) || AS.get(id).weighted !== false) bad.push(id + ' tag/weighted'); });
  T.check('W4', bad.length === 0, '7 thuật toán cũ: chuỗi step (type, trường, line, msg) giống hệt 0.10.0 trên ' + runs + ' lượt (' + cases.length + ' ca × có/không weights); legend, statKeys, legendTags không đổi; weighted=false. Sai: ' + bad.slice(0, 4).join(' | '));
}

module.exports = { loadV0100: loadV0100, generationTests: generationTests, parseTests: parseTests, makeInputTests: makeInputTests, regressionTests: regressionTests, T2: T2 };
