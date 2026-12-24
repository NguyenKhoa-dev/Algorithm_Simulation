'use strict';
/* Thử đột biến nhóm Tìm đường: sửa nhẹ mã trong bộ nhớ (không ghi file), mỗi đột biến phải làm ít nhất một nhóm test chỉ định FAIL.
   Chạy: node tests/run-selftest.js --only=path1-mutation */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const Seq = require('./path1-seq');
const Dat = require('./path1-data');
const St = require('./path1-state');
const Ver = require('./path1-verify');

const BFS = 'js/algorithms/pathfinding/grid-bfs.js', DIJ = 'js/algorithms/pathfinding/dijkstra.js', AST = 'js/algorithms/pathfinding/astar.js';
const DATA = 'js/categories/grid-data.js', STATE = 'js/categories/grid-state.js', MSG = 'js/categories/grid-msg.js', GEN = 'js/categories/grid-gen.js', REF = 'js/categories/grid-ref.js', TEST = 'js/categories/grid-test.js';

// Nhóm test dùng để bắt: mỗi nhóm là danh sách hàm (T, env)
const G = {
  seq: [Seq.specTests, Seq.msgTests, Seq.boundTests],
  diff: [Seq.differentialTests, Seq.certTests],
  state: [St.faultTests, St.cloneTests, St.validateTests, St.playerTests],
  tamper: [St.tamperTests, Ver.groupVerifyTests, Ver.algoVerifyTests],
  data: [Dat.parseTests, Dat.generationTests],
  purity: [Dat.purityTests]
};

// [file, tìm, thay, mô tả, nhóm bắt]
const MUT = [
  [BFS, "status[v] === 1 ? 'queued' : 'closed'", "status[v] === 1 ? 'closed' : 'queued'", 'BFS: đổi nhãn nhánh đã duyệt/đã có trong hàng đợi', 'seq'],
  [BFS, 'D.stepCost(input, v, false)', 'D.stepCost(input, v, true)', 'BFS: dùng chi phí ô để tính g', 'seq'],
  [BFS, "type: 'close', line: 3", "type: 'close', line: 2", 'BFS: close sai dòng mã giả', 'seq'],
  [BFS, "if (kind !== 'fresh') continue;", "if (kind === 'closed') continue;", 'BFS: đưa ô đã có trong hàng đợi vào lần nữa', 'diff'],
  [BFS, 'const u = queue[head++];', 'const u = queue.pop();', 'BFS: lấy cuối hàng đợi (ngăn xếp)', 'seq'],
  [BFS, 'g: g[E], msg: M.found', 'g: g[E] + 1, msg: M.found', 'BFS: found sai g', 'seq'],
  [BFS, "type: 'notFound', line: 10", "type: 'notFound', line: 9", 'BFS: notFound sai dòng', 'diff'],
  [BFS, 'parent[v] = u;', 'parent[v] = S;', 'BFS: truy vết sai (cha luôn là S)', 'diff'],
  [DIJ, 'D.stepCost(input, v, true)', 'D.stepCost(input, v, false)', 'Dijkstra: bỏ qua chi phí ô', 'seq'],
  [DIJ, 'D.pqInsert(pq, [gNew, gNew, seq++, v]);', 'D.pqInsert(pq, [gNew, gNew, seq++, v]); pq.reverse();', 'Dijkstra: đảo PQ sau mỗi lần chèn', 'seq'],
  [DIJ, "kind = old === -1 ? 'fresh' : gNew < old ? 'improve' : 'keep'", "kind = old === -1 ? 'fresh' : gNew <= old ? 'improve' : 'keep'", 'Dijkstra: cập nhật khi bằng (< thành <=)', 'seq'],
  [DIJ, 'parent[v] = u;', 'parent[v] = S;', 'Dijkstra: truy vết sai', 'diff'],
  [DIJ, "type: 'close', line: 5", "type: 'close', line: 4", 'Dijkstra: close sai dòng', 'seq'],
  [DIJ, "type: 'check', line: 8", "type: 'check', line: 10", 'Dijkstra: check ô đã duyệt sai dòng', 'seq'],
  [DIJ, 'if (u === E) {', 'if (u === E && closed > 1000000) {', 'Dijkstra: không dừng khi lấy E (duyệt hết)', 'seq'],
  [AST, 'const f = gNew + h(v);', 'const f = gNew;', 'A*: bỏ heuristic trong f', 'seq'],
  [AST, 'D.pqInsert(pq, [h(S), 0, seq++, S]);', 'D.pqInsert(pq, [0, 0, seq++, S]);', 'A*: f gốc không có h(S)', 'seq'],
  [AST, 'const h = function (v) { return D.manhattan(input, v, E); };', 'const h = function (v) { return Math.floor(D.manhattan(input, v, E) / 2); };', 'A*: heuristic yếu (một nửa Manhattan)', 'seq'],
  [AST, 'const h = function (v) { return D.manhattan(input, v, E); };', 'const h = function (v) { return 2 * D.manhattan(input, v, E); };', 'A*: heuristic không chấp nhận được (gấp đôi)', 'seq'],
  [AST, 'if (status[u] === 2) {', 'if (false) {', 'A*: quên nhánh skip', 'seq'],
  [AST, "gNew < old ? 'improve' : 'keep'", "gNew <= old ? 'improve' : 'keep'", 'A*: cập nhật khi bằng', 'diff'],
  [AST, "type: 'skip', line: 4", "type: 'skip', line: 3", 'A*: skip sai dòng', 'seq'],
  [AST, "if (status[v] === 2) {\n          yield { type: 'check', line: 10", "if (false) {\n          yield { type: 'check', line: 10", 'A*: không bỏ qua ô đã duyệt (mở lại)', 'diff'],
  [AST, 'M.open(input, MODE, v, u, gNew, h(v), f, kind', 'M.open(input, MODE, v, u, gNew, 0, f, kind', 'A*: msg open thiếu h', 'seq'],
  [DATA, '[[-1, 0], [0, 1], [1, 0], [0, -1]]', '[[-1, 0], [1, 0], [0, 1], [0, -1]]', 'neighbors: thứ tự trên-dưới-phải-trái', 'seq'],
  [DATA, 'if (g.cost[v] > 0) list.push', 'if (g.cost[v] >= 0) list.push', 'neighbors: đi xuyên tường', 'seq'],
  [DATA, 'return weighted ? g.cost[v] : 1;', 'return weighted ? 1 : g.cost[v];', 'stepCost: đảo weighted', 'seq'],
  [DATA, '(rec[0] - o[0] || o[1] - rec[1] || rec[2] - o[2]) < 0', '(rec[0] - o[0] || rec[1] - o[1] || rec[2] - o[2]) < 0', 'pqInsert: hòa f chọn g NHỎ trước (A* mất tie-break)', 'seq'],
  [DATA, '(rec[0] - o[0] || o[1] - rec[1] || rec[2] - o[2]) < 0', '(rec[0] - o[0] || o[1] - rec[1] || o[2] - rec[2]) < 0', 'pqInsert: hòa đủ thì chọn seq lớn trước (LIFO)', 'seq'],
  [DATA, 'rows.length > MAX_ROWS', 'rows.length >= MAX_ROWS', 'parse: giới hạn 25 hàng lệch 1', 'data'],
  [DATA, '/[^SsEe#.1-9]/', '/[^SsEe#.0-9]/', 'parse: chấp nhận ký tự 0', 'data'],
  [DATA, 'rows[i].length > MAX_COLS', 'rows[i].length >= MAX_COLS', 'parse: giới hạn 41 cột lệch 1', 'data'],
  [DATA, '/[2-9]/.test(ch) ? Number(ch) : 1', '/[2-8]/.test(ch) ? Number(ch) : 1', 'parse: chữ số 9 thành 1', 'data'],
  [DATA, 'starts !== 1', 'starts < 1', 'parse: cho phép nhiều S', 'data'],
  [STATE, "if (from !== s.current) setFault(s, 'open: from không phải ô đang duyệt.');", '', 'state: bỏ luật open.from = current', 'state'],
  [STATE, "if (s.prevCheck !== v) setFault(s, 'open: không đứng ngay sau check của ô ' + v + '.');", '', 'state: bỏ luật open ngay sau check', 'state'],
  [STATE, "if (unfinished(s)) setFault(s, step.type + ': ô đang duyệt chưa xét hết ô kề.');", '', 'state: bỏ luật close khi chưa xét hết ô kề', 'state'],
  [STATE, "} else if (s.priority !== 'lifo' && s.g[v] !== -1 && g >= s.g[v]) {", "} else if (s.priority !== 'lifo' && s.g[v] !== -1 && g > s.g[v]) {", 'state: cho phép open không cải thiện khi bằng (luật nằm trong openRule)', 'state'],
  [STATE, "step.f !== wantF(s, v, step.g)", "false", 'state: bỏ kiểm f', 'state'],
  [STATE, 'if (inGrid(s, step.v) && step.v !== s.start) s.pathCost += s.cost[step.v];', 'if (inGrid(s, step.v) && step.v !== s.start) s.pathCost += 1;', 'state: pathCost đếm số bước thay vì chi phí', 'seq'],
  [STATE, 'status: s.status.slice(), g: s.g.slice()', 'status: s.status, g: s.g.slice()', 'cloneState: chia sẻ mảng status', 'state'],
  [STATE, "if (s.current === s.goal && s.outcome === null && type !== 'found')", "if (false)", 'state: bỏ luật sau close E phải found', 'state'],
  [STATE, 'weighted: !!(algo && algo.weighted === true)', 'weighted: true', 'initState: weighted luôn true', 'state'],
  [STATE, "else if (last === s.start) setFault(s, 'path: đã truy vết tới S rồi.');", '', 'state: bỏ luật path sau khi tới S', 'state'],
  [MSG, "'đã duyệt → bỏ qua'", "'đã duyệt → bỏ qua.'", 'msg: thêm dấu chấm vào nhánh check đã duyệt', 'seq'],
  [MSG, "' bước' : 'chi phí ' + gv", "' ô' : 'chi phí ' + gv", 'msg found: BFS nói "ô" thay "bước"', 'seq'],
  [MSG, "'Hoàn tất! Không có đường đi từ S tới E; đã duyệt '", "'Hoàn tất! Không có đường từ S tới E; đã duyệt '", 'msg done: sai chữ', 'seq'],
  [MSG, 'return cells.map(function (v, i) {', 'return cells.reverse().map(function (v, i) {', 'pathSteps: đảo thứ tự đường (S → E)', 'seq'],
  [GEN, 'const rows = 2 * Math.floor(7 * cols / 25) + 1;', 'const rows = 2 * Math.floor(7 * cols / 25) + 3;', 'gen: số hàng lệch', 'data'],
  [GEN, 'scatterWalls(L, cost, 0.30, rng)', 'scatterWalls(L, cost, 0.45, rng)', 'gen: mật độ tường walls 0.45', 'data'],
  [GEN, 'const mid = (L.cols - 1) / 2;\n    for (let r = 0; r < L.rows; r++) cost[r * L.cols + mid] = 0;', 'const mid = (L.cols - 1) / 2;\n    for (let r = 0; r < L.rows - 1; r++) cost[r * L.cols + mid] = 0;', 'gen: cột chắn của blocked thiếu một ô', 'data'],
  [GEN, 'cost[k] = 5;', 'cost[k] = 4;', 'gen: chi phí vũng 4', 'data'],
  [GEN, 'for (let i = Math.min(Math.floor(rooms / 12), between.length); i > 0; i--) {', 'for (let i = 0; i > 0; i--) {', 'gen: mê cung không phá thêm tường', 'data'],
  [GEN, 'const rand = rng || Math.random;', 'const rand = Math.random;', 'gen: bỏ qua rng truyền vào (không tất định)', 'data'],
  [GEN, 'cost[L.start] = 1;', 'cost[L.start] = 2;', 'gen: ô S chi phí 2', 'data'],
  [REF, 'const nd = d + g.cost[v];', 'const nd = d + 1;', 'ref.minCost: bỏ chi phí ô', 'diff'],
  [TEST, "if (s.pathCost !== cost) return 'pathCost ' + s.pathCost + ' khác tổng chi phí thật ' + cost + '.';", '', 'grid-test.verify: bỏ kiểm pathCost', 'tamper'],
  [TEST, "if (s.fault !== null) return 'Bước không nhất quán: ' + s.fault;", '', 'grid-test.verify: bỏ kiểm fault', 'tamper'],
  [TEST, 'return adj(step.u, step.v) ? null', 'return ok(step.u) ? null', 'validateStep: check không cần kề nhau', 'state']
];

// Chạy các nhóm; trả về danh sách id test FAIL
function failing(env, groups) {
  const bad = [], T = { check: function (id, ok) { if (!ok) bad.push(id); } };
  groups.forEach(function (g) { G[g].forEach(function (fn) { try { fn(T, env); } catch (e) { bad.push('EXCEPTION ' + e.message); } }); });
  return bad;
}

function run(T) {
  const real = fs.readFileSync, survived = [], notApplied = [];
  const base = failing(H.load(), ['seq', 'diff', 'state', 'tamper', 'data', 'purity']);
  if (base.length) survived.push('ĐỐI CHỨNG: bản gốc bị coi là lỗi: ' + base.join(','));
  MUT.forEach(function (mu, i) {
    const file = path.join(H.ROOT, mu[0]), src = H.read(mu[0]), mutated = src.replace(mu[1], mu[2]);
    if (mutated === src) { notApplied.push('#' + i + ' ' + mu[3]); return; }
    fs.readFileSync = function (p) { return path.resolve(String(p)) === file ? mutated : real.apply(fs, arguments); };
    let dead = false;
    try { dead = failing(H.load(), [mu[4]]).length > 0 || failing(H.load(), ['seq', 'diff', 'state', 'tamper', 'data', 'purity'].filter(function (x) { return x !== mu[4]; })).length > 0; } catch (e) { dead = true; } finally { fs.readFileSync = real; }
    if (!dead) survived.push('#' + i + ' ' + mu[0] + ': ' + mu[3]);
  });
  T.check('MUT-v0120', survived.length === 0 && notApplied.length === 0, survived.concat(notApplied.map(function (x) { return 'KHÔNG ÁP DỤNG ' + x; })).join(' | ') ||
    MUT.length + ' đột biến (tie-break g/seq, thứ tự ô kề, tường, chi phí, heuristic, quên skip, cập nhật khi bằng, truy vết, dòng mã giả, msg, luật fault, clone, sinh lưới, nhập tay, verify) đều bị bắt');
}

module.exports = { run: run, MUT: MUT };
