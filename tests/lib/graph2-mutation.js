'use strict';
/* Thử đột biến Prim/Kruskal/trọng số (v0.11.0): sửa nhẹ mã trong bộ nhớ (không ghi file); mỗi đột biến phải bị tham chiếu độc lập
   (graph2-ref.js) hoặc test dữ liệu bắt. Chạy: node tests/run-selftest.js --only=graph2-mutation */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const Ref = require('./graph2-ref');
const T2 = require('./graph2-tests');

const PRIM = 'js/algorithms/graph/prim.js', KRU = 'js/algorithms/graph/kruskal.js', GEN = 'js/categories/graph-gen.js', DATA = 'js/categories/graph-data.js';
// [file, tìm, thay, mô tả, loại bắt: 'algo' (so step với tham chiếu) | 'gen' | 'data']
const MUT = [
  [PRIM, '(pq[at][0] - item[0] || pq[at][1] - item[1] || pq[at][2] - item[2]) < 0', '(pq[at][0] - item[0] || pq[at][2] - item[2] || pq[at][1] - item[1]) < 0', 'tie-break theo (w, v, u) thay vì (w, u, v)', 'algo'],
  [PRIM, '(pq[at][0] - item[0] || pq[at][1] - item[1] || pq[at][2] - item[2]) < 0', '(pq[at][0] - item[0]) <= 0', 'tie-break FIFO sau cùng trọng số', 'algo'],
  [PRIM, '(pq[at][0] - item[0] || pq[at][1] - item[1] || pq[at][2] - item[2]) < 0', '(pq[at][0] - item[0] || pq[at][1] - item[1] || pq[at][2] - item[2]) > 0', 'PQ lớn → nhỏ (max-heap)', 'algo'],
  [PRIM, 'if (fresh) insertSorted(pq, [w, u, y]);', 'insertSorted(pq, [w, u, y]);', 'đưa cả cạnh tới đỉnh đã trong cây vào PQ', 'algo'],
  [PRIM, 'insertSorted(pq, [w, u, y])', 'insertSorted(pq, [w, y, u])', 'mục PQ ghi (w, v, u) ngược đầu', 'algo'],
  [PRIM, 'if (inTree[v]) {', 'if (false) {', 'không bao giờ reject', 'algo'],
  [PRIM, 'total += w;', 'total += 1;', 'tổng trọng số cộng 1 thay vì w', 'algo'],
  [PRIM, 'for (let x = 0; x < n; x++) {\n      if (inTree[x]) continue;', 'for (let x = n - 1; x >= 0; x--) {\n      if (inTree[x]) continue;', 'vòng ngoài giảm dần', 'algo'],
  [PRIM, "type: 'accept', line: 10", "type: 'accept', line: 9", 'accept sai dòng mã giả', 'algo'],
  [PRIM, "type: 'visit', line: 11, v: v, from: u", "type: 'visit', line: 11, v: v, from: null", 'visit sau accept mất from', 'algo'],
  [PRIM, 'const top = pq.shift();', 'const top = pq.pop();', 'lấy phần tử lớn nhất khỏi PQ', 'algo'],
  [PRIM, 'taken++;\n        total += w;', 'total += w;', 'không đếm cạnh nhận (kết luận sai)', 'algo'],
  [KRU, 'p < m && taken < n - 1', 'p < m', 'không dừng sớm khi đủ n−1 cạnh', 'algo'],
  [KRU, 'p < m && taken < n - 1', 'p < m && taken < n - 2', 'dừng sớm một cạnh', 'algo'],
  [KRU, 'root[Math.max(a, b)] = r;', 'root[r] = Math.max(a, b);', 'union sai chiều (gốc nhỏ nối vào gốc lớn)', 'algo'],
  [KRU, 'input.weights[a] - input.weights[b] || a - b', 'input.weights[a] - input.weights[b] || b - a', 'cùng trọng số lấy cạnh sau trước', 'algo'],
  [KRU, 'input.weights[a] - input.weights[b] || a - b', 'input.weights[b] - input.weights[a] || a - b', 'sắp giảm dần theo trọng số', 'algo'],
  [KRU, 'const same = a === b;', 'const same = a !== b;', 'đảo điều kiện cùng tập', 'algo'],
  [KRU, 'const r = Math.min(a, b);', 'const r = Math.max(a, b);', 'đại diện là đỉnh lớn nhất', 'algo'],
  [KRU, 'total += w;', 'total += 1;', 'tổng trọng số cộng 1', 'algo'],
  [KRU, "type: 'reject', line: 6", "type: 'reject', line: 5", 'reject sai dòng mã giả', 'algo'],
  [KRU, "'; đã đủ ' + (n - 1) + ' cạnh → dừng'", "''", 'bỏ hậu tố dừng sớm', 'algo'],
  [KRU, 'const k = order[p];', 'const k = order[m - 1 - p];', 'xét cạnh theo thứ tự ngược', 'algo'],
  [GEN, 'const r = U.createRng(h);', 'const r = U.createRng(h + 1);', 'hạt giống băm lệch (FNV khác spec)', 'gen'],
  [GEN, "e[0] + '-' + e[1]", "e[0] + '-' + e[1] + 'x'", 'chuỗi băm khác spec', 'gen'],
  [GEN, 'const d = buildInput(opts, rng);', 'const d = buildInput(opts, rng); rng();', 'createInput tiêu thụ thêm một giá trị rng', 'gen'],
  [GEN, 'U.randomInt(r, 1, 9)', 'U.randomInt(r, 1, 10)', 'trọng số ngoài 1..9', 'gen'],
  [DATA, 'if (!seen[u + \'-\' + v]) { seen[u + \'-\' + v] = true; out.push({ e: [u, v], w: weights ? weights[k] : 1 }); }', 'seen[u + \'-\' + v] = true; out.push({ e: [u, v], w: weights ? weights[k] : 1 });', 'không bỏ cạnh trùng khi chuẩn hóa', 'data'],
  [DATA, 'w: weights ? weights[k] : 1', 'w: 1', 'chuẩn hóa mất trọng số', 'data'],
  [DATA, 'return k < 0 ? -1 : (input.weights ? input.weights[k] : 1);', 'return k < 0 ? 0 : (input.weights ? input.weights[k] : 1);', 'weightOf không có cạnh trả 0', 'data']
];

// Bắt đột biến thuật toán: so step + msg với tham chiếu, fault, verify trên 300 đồ thị + ví dụ chuẩn
function killedAlgo(AS, id) {
  const cat = AS.getCategory('graph');
  const inputs = ['W', 'W2', 'K'].map(function (k) { return T2.fromText(AS, T2[k]); }).concat(T2.randomInputs(AS, 300, 9));
  for (let k = 0; k < inputs.length; k++) {
    const input = inputs[k];
    const steps = [];
    const it = AS.get(id).run(JSON.parse(JSON.stringify(input)));
    for (let nx = it.next(); !nx.done; nx = it.next()) { steps.push(nx.value); if (steps.length > 3000) return true; }
    if (JSON.stringify(steps) !== JSON.stringify(Ref[id](input).steps)) return true;
    const f = cat.initState(input, AS.get(id));
    steps.forEach(function (s) { cat.applyStep(f, s); });
    if (f.fault || cat.test.verify(input, f) || AS.get(id).verify(input, f)) return true;
  }
  return false;
}

// Bắt đột biến sinh dữ liệu/chuẩn hóa: so với tham chiếu FNV-1a độc lập, rng và các hành vi makeInput/weightOf
function killedData(AS, kind) {
  const cat = AS.getCategory('graph');
  for (let seed = 1; seed <= 8; seed++) {
    const r = AS.utils.createRng(seed), r0 = AS.utils.createRng(seed);
    const a = cat.createInput({ size: 12, kind: 'sparse' }, r);
    // rng tham chiếu: tiêu thụ đúng bằng lệnh sinh cấu trúc (bản không trọng số = số lần gọi của createInput nguyên gốc)
    const b = cat.createInput({ size: 12, kind: 'sparse' }, r0);
    if (JSON.stringify(a) !== JSON.stringify(b) || r() !== r0()) return true;
    let h = 2166136261;
    (a.n + '|' + a.edges.map(function (e) { return e[0] + '-' + e[1]; }).join(',')).split('').forEach(function (c) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; });
    const rr = AS.utils.createRng(h);
    const want = a.edges.map(function () { return AS.utils.randomInt(rr, 1, 9); });
    if (JSON.stringify(want) !== JSON.stringify(a.weights)) return true;
  }
  if (kind === 'gen') {
    // rng sau createInput phải bằng rng sau buildInput = giá trị rng kế tiếp khi chỉ dựng cấu trúc: so qua số lần tiêu thụ ổn định giữa 2 kích thước
    const r1 = AS.utils.createRng(5);
    const d1 = cat.createInput({ size: 8, kind: 'tree' }, r1);
    const OLD = require('./graph2-data').loadV0100();
    if (OLD) {
      const r2 = OLD.utils.createRng(5);
      const d2 = OLD.getCategory('graph').createInput({ size: 8, kind: 'tree' }, r2);
      if (JSON.stringify([d1.n, d1.edges, d1.pos]) !== JSON.stringify([d2.n, d2.edges, d2.pos]) || r1() !== r2()) return true;
    }
  }
  const pos = AS.graphData.circleLayout(4);
  const b = cat.makeInput({ n: 4, edges: [[1, 0], [0, 1], [2, 1], [1, 2]], weights: [5, 3, 7, 2], pos: pos, layout: 'circle' }, 0, { directed: false });
  if (JSON.stringify(b.edges) !== '[[0,1],[1,2]]' || JSON.stringify(b.weights) !== '[5,7]') return true;
  const c = cat.makeInput({ n: 4, edges: [[0, 1]], weights: [6], pos: pos, layout: 'circle' }, 0, { directed: false });
  return AS.graphData.weightOf(c, 0, 3) !== -1 || AS.graphData.weightOf(c, 1, 0) !== 6;
}

function run(T) {
  const real = fs.readFileSync;
  const survived = [];
  // Đối chứng: bản gốc không được coi là bị bắt
  const base = H.load().AS;
  if (killedAlgo(base, 'prim') || killedAlgo(base, 'kruskal') || killedData(base, 'gen')) survived.push('ĐỐI CHỨNG: bản gốc bị coi là lỗi');
  MUT.forEach(function (mu, k) {
    const file = path.join(H.ROOT, mu[0]);
    const src = H.read(mu[0]);
    const mutated = src.replace(mu[1], mu[2]);
    if (mutated === src) { survived.push('#' + k + ' không áp dụng được: ' + mu[3]); return; }
    fs.readFileSync = function (p) { return path.resolve(String(p)) === file ? mutated : real.apply(fs, arguments); };
    let dead = false;
    try {
      const AS = H.load().AS;
      dead = mu[4] === 'algo' ? killedAlgo(AS, mu[0].indexOf('prim') > 0 ? 'prim' : 'kruskal') : killedData(AS, mu[4]);
    } catch (e) { dead = true; } finally { fs.readFileSync = real; }
    if (!dead) survived.push('#' + k + ' ' + mu[0] + ': ' + mu[3]);
  });
  T.check('MUT-v0110', survived.length === 0, survived.join(' | ') || MUT.length + ' đột biến (tie-break, max-PQ, không dừng sớm, union sai chiều, sắp ngược, thiếu reject, tổng sai, hạt băm, rng thêm, chuẩn hóa...) đều bị bắt');
}

module.exports = { run: run, MUT: MUT };
