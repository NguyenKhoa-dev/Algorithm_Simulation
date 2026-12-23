'use strict';
/* Thử đột biến 5 thuật toán Đồ thị đợt 1: sửa nhẹ mã nguồn trong bộ nhớ (không ghi file); mỗi đột biến phải bị mô hình tham chiếu
   độc lập (graph1-ref.js) bắt trên ví dụ chuẩn + 300 đồ thị ngẫu nhiên. Chạy: node tests/run-selftest.js --only=graph1-mutation */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const R = require('./graph1-ref');
const G = require('./graph1-tests');

const DONE_CYC = "yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.cycle(input, nodes) + '.' };\n          return;";
const MUT = [
  ['cycle-detection', '} else if (onStack[v]) {', '} else if (seen[v]) {', 'coi đỉnh đen là chu trình'],
  ['cycle-detection', '} else if (!directed && v === parent[u]) {', '} else if (false) {', 'không bỏ qua cạnh về cha (vô hướng)'],
  ['cycle-detection', '} else if (!directed && v === parent[u]) {', '} else if (v === parent[u]) {', 'bỏ qua cạnh về cha cả khi có hướng'],
  ['cycle-detection', DONE_CYC, DONE_CYC.replace('\n          return;', ''), 'không dừng ở chu trình đầu tiên'],
  ['cycle-detection', 'frames.slice(frames.findIndex(function (g) { return g.u === v; }))', 'frames.slice(0)', 'chu trình lấy cả ngăn xếp'],
  ['cycle-detection', 'onStack[u] = false;', '', 'quên bỏ đánh dấu trong ngăn xếp khi pop'],
  ['bipartite-check', '} else if (side(v) !== side(u)) {', '} else if (true) {', 'không bao giờ báo xung đột'],
  ['bipartite-check', "M.bipartite(input, [], [], nodes) + '.' };\n            return;", "M.bipartite(input, [], [], nodes) + '.' };", 'không dừng ở xung đột đầu tiên'],
  ['bipartite-check', 'const u = q.shift();', 'const u = q.pop();', 'hàng đợi LIFO'],
  ['bipartite-check', 'depth[v] = depth[u] + 1;', 'depth[v] = depth[u];', 'độ sâu không tăng'],
  ['bipartite-check', 'const nodes = AS.graphData.cycleNodes(parent, u, v);', 'const nodes = [v, u];', 'chu trình lẻ sai'],
  ['topo-kahn', 'const u = q.shift();', 'const u = q.pop();', 'Kahn dùng LIFO thay FIFO'],
  ['topo-kahn', 'const zero = indeg[v] === 0;', 'const zero = indeg[v] <= 1;', 'đưa vào hàng đợi khi bậc vào còn 1'],
  ['topo-kahn', 'if (indeg[x] !== 0) continue;', 'if (indeg[x] > 1) continue;', 'nguồn có bậc vào 1'],
  ['topo-kahn', 'input.edges.forEach(function (e) { indeg[e[1]]++; });', 'input.edges.forEach(function (e) { indeg[e[0]]++; });', 'bậc vào tính theo đuôi cạnh'],
  ['topo-kahn', 'if (!seen[v]) stuck.push(v);', 'if (!seen[v] && v % 2 === 0) stuck.push(v);', 'bỏ sót đỉnh kẹt'],
  ['connected-components', 'const u = q.shift();', 'const u = q.pop();', 'BFS dùng ngăn xếp'],
  ['connected-components', 'label[v] = c;', 'label[v] = c + 1;', 'nhãn thành phần sai'],
  ['connected-components', 'seen[x] = true;\n      label[x] = c;', 'label[x] = c;', 'gốc không đánh dấu đã thăm'],
  ['topo-dfs', 'L.unshift(u);', 'L.push(u);', 'thêm vào cuối L thay vì đầu'],
  ['topo-dfs', 'if (onStack[v]) {', 'if (seen[v]) {', 'coi đỉnh đen là chu trình'],
  ['topo-dfs', "M.topo(input, [], null, nodes) + '.' };\n          return;", "M.topo(input, [], null, nodes) + '.' };", 'không dừng ở chu trình đầu tiên'],
  ['topo-dfs', 'onStack[u] = false;', '', 'quên bỏ đánh dấu xám khi pop']
];

function killed(AS, id) {
  const cat = AS.getCategory('graph');
  const inputs = G.randomInputs(AS, 300);
  for (let k = 0; k < inputs.length; k++) {
    const inp = inputs[k];
    if (!G.applies(id, inp.directed)) continue;
    const r = { steps: [] };
    const it = AS.get(id).run(JSON.parse(JSON.stringify(inp)));
    for (let nx = it.next(); !nx.done; nx = it.next()) {
      r.steps.push(nx.value);
      if (r.steps.length > 2000) return true; // vòng lặp vô hạn cũng coi là bị bắt
    }
    const ref = R.REF[id](inp);
    if (JSON.stringify(r.steps.map(R.sig)) !== JSON.stringify(ref.sigs)) return true;
    if (r.steps[r.steps.length - 1].msg !== 'Hoàn tất! ' + ref.concl + '.') return true;
    const f = cat.initState(inp, AS.get(id));
    r.steps.forEach(function (s) { cat.applyStep(f, s); });
    if (f.fault || cat.test.verify(inp, f) || AS.get(id).verify(inp, f)) return true;
  }
  return false;
}

function run(T) {
  const real = fs.readFileSync;
  const survived = [];
  MUT.forEach(function (mu, k) {
    const rel = 'js/algorithms/graph/' + mu[0] + '.js';
    const file = path.join(H.ROOT, rel);
    const src = H.read(rel);
    const mutated = src.replace(mu[1], mu[2]);
    if (mutated === src) { survived.push('#' + k + ' không áp dụng được: ' + mu[3]); return; }
    fs.readFileSync = function (p) { return path.resolve(String(p)) === file ? mutated : real.apply(fs, arguments); };
    let dead = false;
    try { dead = killed(H.load().AS, mu[0]); } catch (e) { dead = true; } finally { fs.readFileSync = real; }
    if (!dead) survived.push('#' + k + ' ' + mu[0] + ': ' + mu[3]);
  });
  T.check('MUT-v0100', survived.length === 0, survived.join(' | ') || MUT.length + ' đột biến (chu trình/xung đột đầu tiên, FIFO, nhãn, đỉnh đen/xám, không dừng sớm...) đều bị bắt bởi tham chiếu độc lập');
}

module.exports = { run: run, MUT: MUT };
