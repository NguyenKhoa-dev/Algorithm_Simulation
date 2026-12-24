'use strict';
/* Thử đột biến v0.13.0 (Greedy, DFS, luật priority/lifo, msg mode, renderer, kiểm tra cũ không đổi): sửa mã trong bộ nhớ (không ghi file),
   mỗi đột biến phải làm ít nhất một nhóm test FAIL. Chạy: node tests/run-selftest.js --only=path2-mutation */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const Seq = require('./path2-seq');
const St = require('./path2-state');
const Fz = require('./path2-frozen');
const Rn = require('./path2-render');
const P1S = require('./path1-seq');
const P1T = require('./path1-state');
const P1M = require('./path1-meta');

const GRE = 'js/algorithms/pathfinding/greedy-best-first.js', DFS = 'js/algorithms/pathfinding/grid-dfs.js', BFS = 'js/algorithms/pathfinding/grid-bfs.js';
const STATE = 'js/categories/grid-state.js', REF = 'js/categories/grid-ref.js', MSG = 'js/categories/grid-msg.js', DATA = 'js/categories/grid-data.js', PATHC = 'js/categories/pathfinding.js', REN = 'js/renderers/grid-cells.js';

const G = {
  seq: [Seq.specTests, Seq.msgTests, Seq.boundTests],
  diff: [Seq.differentialTests, Seq.certTests, Seq.weightTests],
  state: [St.faultTests, St.initTests, St.tamperTests, St.verifyTests, St.playerTests],
  old: [P1S.specTests, P1S.msgTests, P1S.boundTests, P1T.faultTests, P1M.registryTests, P1M.metaTests],
  frozen: [function (T, env) { Fz.run(T, env); }],
  render: [function (T, env) { Rn.run(T, env); }]
};
const ORDER = ['seq', 'diff', 'state', 'old', 'frozen', 'render'];

// [file, tìm, thay, mô tả, nhóm bắt chính]
const MUT = [
  [GRE, '[h(v), g[v], seq++, v]', '[g[v], g[v], seq++, v]', 'Greedy: khóa PQ là g thay vì h', 'seq'],
  [GRE, '[h(v), g[v], seq++, v]', '[h(v) + g[v], g[v], seq++, v]', 'Greedy: khóa PQ là g + h (thành A*)', 'seq'],
  [GRE, "if (kind !== 'fresh') continue;", "if (kind === 'closed') continue;", 'Greedy: cho cập nhật ô đang ở PQ', 'diff'],
  [GRE, 'D.pqInsert(pq, [h(S), 0, seq++, S]);', 'D.pqInsert(pq, [0, 0, seq++, S]);', 'Greedy: khóa gốc không có h(S)', 'seq'],
  [GRE, "type: 'close', line: 3", "type: 'close', line: 2", 'Greedy: close sai dòng', 'seq'],
  [GRE, "type: 'open', line: 9", "type: 'open', line: 8", 'Greedy: open sai dòng', 'seq'],
  [GRE, 'return D.manhattan(input, v, E); };', 'return Math.floor(D.manhattan(input, v, E) / 2); };', 'Greedy: h yếu (một nửa Manhattan)', 'seq'],
  [GRE, 'g[v] = g[u] + 1;', 'g[v] = g[u] + input.cost[v];', 'Greedy: dùng chi phí ô', 'diff'],
  [GRE, "const MODE = 'greedy';", "const MODE = 'astar';", 'Greedy: msg theo mode astar', 'seq'],
  [GRE, 'parent[v] = u;', 'parent[v] = S;', 'Greedy: cha luôn là S', 'diff'],
  [GRE, 'if (u === E) {', 'if (u === E && closed > 100000) {', 'Greedy: không dừng khi lấy E', 'seq'],
  [GRE, "type: 'notFound', line: 10", "type: 'notFound', line: 9", 'Greedy: notFound sai dòng', 'diff'],
  [GRE, 'st.f[v] !== Math.abs(', 'false && st.f[v] !== Math.abs(', 'Greedy verify: bỏ kiểm khóa Manhattan', 'state'],
  [DFS, 'const rec = stack.pop();', 'const rec = stack.shift();', 'DFS: lấy bản ghi seq NHỎ nhất (thành BFS)', 'seq'],
  [DFS, "if (kind === 'closed') continue;", "if (kind !== 'fresh') continue;", 'DFS: cấm đẩy lại ô đang trong ngăn xếp', 'seq'],
  [DFS, 'if (status[u] === 2) {', 'if (false) {', 'DFS: quên nhánh skip', 'seq'],
  [DFS, "type: 'close', line: 5", "type: 'close', line: 4", 'DFS: close sai dòng', 'seq'],
  [DFS, "type: 'skip', line: 4", "type: 'skip', line: 5", 'DFS: skip sai dòng', 'seq'],
  [DFS, 'M.open(input, MODE, v, u, g[v], 0, g[v], old)', 'M.open(input, MODE, v, u, g[v], 0, g[v])', 'DFS: msg open mất "(cũ …)"', 'seq'],
  [DFS, 'f: g[v], msg: M.open', 'f: 0, msg: M.open', 'DFS: open có f ≠ g', 'diff'],
  [DFS, "status[v] = 1;\n        stack.push", "status[v] = 2;\n        stack.push", 'DFS: đánh dấu đã duyệt khi đẩy vào', 'seq'],
  [DFS, 'stack.push([v, g[v]]);', 'stack.push([v, g[u]]);', 'DFS: bản ghi ngăn xếp mang g sai', 'seq'],
  [DFS, 'parent[v] = u;', 'parent[v] = S;', 'DFS: cha luôn là S', 'diff'],
  [DFS, "const MODE = 'dfs';", "const MODE = 'bfs';", 'DFS: msg theo mode bfs', 'seq'],
  [DFS, 'if (u === E) {', 'if (u === E && closed > 100000) {', 'DFS: không dừng khi lấy E', 'seq'],
  [DFS, 'g[v] = g[u] + 1;', 'g[v] = g[u] + input.cost[v];', 'DFS: dùng chi phí ô', 'diff'],
  [DFS, 'st.parent[st.order[i]] !== st.order[j]', 'false', 'DFS verify: bỏ chứng nhận cha = ô kề duyệt gần nhất', 'state'],
  [DFS, 'if (skips !== ref.skips)', 'if (false)', 'DFS verify: bỏ so số skip', 'state'],
  [DFS, "stack.push([v, g[v]]);\n        yield { type: 'open', line: 11", "stack.unshift([v, g[v]]);\n        yield { type: 'open', line: 11", 'DFS: đẩy vào đáy ngăn xếp', 'seq'],
  [STATE, "if (s.status[v] !== 0) setFault(s, 'open: với priority \"h\" chỉ được mở ô chưa thăm.');", '', 'state: bỏ luật GB11 (priority h chỉ mở ô chưa thăm)', 'state'],
  [STATE, "if (s.priority === 'h') {\n      if (s.status[v] !== 0)", "if (s.priority === 'zz') {\n      if (s.status[v] !== 0)", 'state: luật GB11 không áp cho priority h', 'state'],
  [STATE, "else if (s.priority !== 'lifo' && s.g[v] !== -1 && g >= s.g[v])", "else if (s.g[v] !== -1 && g >= s.g[v])", 'state: lifo bị áp luật cải thiện g', 'state'],
  [STATE, "if (s.priority === 'lifo') { s.open.unshift(rec); return; }", "if (s.priority === 'lifo') { s.open.push(rec); return; }", 'state: lifo lấy bản ghi cũ nhất', 'state'],
  [STATE, "['g', 'g+h', 'h', 'lifo']", "['g', 'g+h', 'h']", 'state: PRIORITIES thiếu lifo', 'state'],
  [STATE, "return s.priority === 'h' ? h : s.priority === 'g+h' ? g + h : g;", "return s.priority === 'h' ? g : s.priority === 'g+h' ? g + h : g;", 'state: wantF của h là g', 'state'],
  [STATE, "else if (s.priority !== 'lifo'", "else if (true", 'state: luật cải thiện áp cho mọi priority còn lại', 'state'],
  [REF, "o.priority === 'lifo' ? a[2] > b[2]", "o.priority === 'lifo' ? a[2] < b[2]", 'ref: lifo lấy seq nhỏ nhất', 'state'],
  [REF, "o.priority === 'h' ? status[v] !== 0 :", "o.priority === 'h' ? false :", 'ref: priority h không chặn ô status 1', 'state'],
  [MSG, "(mode === 'greedy' ? 'PQ' : 'hàng đợi')", "(mode === 'greedy' ? 'hàng đợi' : 'hàng đợi')", 'msg: Greedy nói "hàng đợi" thay PQ', 'seq'],
  [MSG, "' khỏi đỉnh ngăn xếp (g = '", "' khỏi đầu ngăn xếp (g = '", 'msg: DFS close sai chữ', 'seq'],
  [MSG, "return mode === 'greedy' ? ', h = ' + h : '';", "return '';", 'msg: Greedy mất đuôi ", h = …"', 'seq'],
  [MSG, "mode === 'bfs' || mode === 'greedy' || mode === 'dfs'", "mode === 'bfs' || mode === 'greedy'", 'msg: DFS nói "chi phí" thay "bước"', 'seq'],
  [MSG, "(mode === 'dfs' ? 'đỉnh ngăn xếp' : 'PQ')", "'PQ'", 'msg: skip DFS nói PQ', 'seq'],
  [MSG, "'Đẩy lại ' + cell(g, v) + ' lên đỉnh ngăn xếp: g = '", "'Đẩy ' + cell(g, v) + ' lên đỉnh ngăn xếp: g = '", 'msg: bỏ chữ "lại" khi đẩy lại', 'seq'],
  [MSG, "mode === 'dfs' ? 'Ngăn xếp' : 'PQ'", "mode === 'dfs' ? 'PQ' : 'PQ'", 'msg: notFound DFS nói PQ', 'seq'],
  [MSG, "'chưa thăm → đưa vào PQ'", "'chưa thăm → đưa vào hàng đợi'", 'msg: Greedy check fresh sai chữ', 'seq'],
  [MSG, "if (mode === 'astar') return ', h = ' + h + ', f = ' + f;", "if (mode === 'astar') return ', h = ' + h;", 'msg: A* mất ", f = …" (thuật toán cũ phải không đổi)', 'frozen'],
  [MSG, "'Hàng đợi' : mode === 'dfs'", "'Hàng đợi ' : mode === 'dfs'", 'msg: BFS notFound thêm dấu cách (thuật toán cũ phải không đổi)', 'frozen'],
  [DATA, '(rec[0] - o[0] || o[1] - rec[1] || rec[2] - o[2]) < 0', '(rec[0] - o[0] || rec[1] - o[1] || rec[2] - o[2]) < 0', 'pqInsert: hòa f chọn g nhỏ trước', 'seq'],
  [PATHC, "{ key: 'cell-num-h', label: 'Số trên ô: h (Manhattan tới E)', tag: 'label-h' }", "{ key: 'cell-num-h', label: 'Số trên ô: h', tag: 'label-h' }", 'legend: sai nhãn cell-num-h', 'seq'],
  [REN, "st.priority === 'g+h' || st.priority === 'h' ? st.f[k] : st.g[k]", "st.priority === 'g+h' ? st.f[k] : st.g[k]", 'renderer: Greedy hiện g thay vì f', 'render'],
  [REN, "st.priority === 'g+h' || st.priority === 'h' ? st.f[k] : st.g[k]", "st.g[k]", 'renderer: A* hiện g thay vì f', 'render']
];

function failing(env, groups) {
  const bad = [], T = { check: function (id, ok) { if (!ok) bad.push(id); } };
  groups.forEach(function (g) { G[g].forEach(function (fn) { try { fn(T, env); } catch (e) { bad.push('EXCEPTION ' + e.message); } }); });
  return bad;
}

function run(T) {
  const real = fs.readFileSync, survived = [], notApplied = [];
  const base = failing(H.load(), ORDER);
  if (base.length) survived.push('ĐỐI CHỨNG: bản gốc bị coi là lỗi: ' + base.join(','));
  MUT.forEach(function (mu, i) {
    const file = path.join(H.ROOT, mu[0]), src = H.read(mu[0]), mutated = src.replace(mu[1], mu[2]);
    if (mutated === src) { notApplied.push('#' + i + ' ' + mu[3]); return; }
    fs.readFileSync = function (p) { return path.resolve(String(p)) === file ? mutated : real.apply(fs, arguments); };
    let dead = false;
    try {
      const env = H.load();
      fs.readFileSync = real; // nhóm frozen tự dựng môi trường cũ qua git; môi trường mới đã nạp xong
      dead = failing(env, [mu[4]]).length > 0 || failing(env, ORDER.filter(function (x) { return x !== mu[4]; })).length > 0;
    } catch (e) { dead = true; } finally { fs.readFileSync = real; }
    if (!dead) survived.push('#' + i + ' ' + mu[0] + ': ' + mu[3]);
  });
  T.check('MUT-v0130', survived.length === 0 && notApplied.length === 0, survived.concat(notApplied.map(function (x) { return 'KHÔNG ÁP DỤNG ' + x; })).join(' | ') ||
    MUT.length + ' đột biến (khóa h/g/g+h, cập nhật ô trong PQ, seq nhỏ nhất, cấm đẩy lại, bỏ skip, mark khi đẩy, dòng mã giả, msg mode, luật GB11, luật lifo, wantF, tham chiếu lifo/h, verify, renderer g/f, thuật toán cũ đổi msg) đều bị bắt');
}

module.exports = { run: run, MUT: MUT };
