'use strict';
/* Chuỗi step nhóm Tìm đường: bảng chạy tay trong spec (P1, P11, P12, P13), bảng ca biên, so với tham chiếu độc lập trên nhiều lưới. */
const U = require('./path1-util');
const R = require('./path1-ref');

// Chuỗi chép tay từ docs/specs (token xem path1-util.js) + danh sách dòng mã giả
const SPEC = {
  'P1/grid-bfs': ['S5E/...', 'grid-bfs',
    'O0/n/0/0 C0/0 X0/1 O1/0/1/1 X0/3 O3/0/1/1 C1/1 X1/2 O2/1/2/2 X1/4 O4/1/2/2 X1/0 C3/1 X3/0 X3/4 C2/2 F2/2 P2 P1 P0 D',
    '1 3 8 9 8 9 3 8 9 8 9 8 3 8 8 3 5 6 6 6 null'],
  'P1/dijkstra': ['S5E/...', 'dijkstra',
    'O0/n/0/0 C0/0 X0/1 O1/0/5/5 X0/3 O3/0/1/1 C3/1 X3/0 X3/4 O4/3/2/2 C4/2 X4/1 X4/5 O5/4/3/3 X4/3 C5/3 X5/2 O2/5/4/4 X5/4 C2/4 F2/4 P2 P5 P4 P3 P0 D',
    '1 5 10 11 10 11 5 8 10 11 5 10 10 11 8 5 10 11 8 5 6 13 13 13 13 13 null'],
  'P1/astar': ['S5E/...', 'astar',
    'O0/n/0/2 C0/0 X0/1 O1/0/5/6 X0/3 O3/0/1/4 C3/1 X3/0 X3/4 O4/3/2/4 C4/2 X4/1 X4/5 O5/4/3/4 X4/3 C5/3 X5/2 O2/5/4/4 X5/4 C2/4 F2/4 P2 P5 P4 P3 P0 D',
    '1 5 12 13 12 13 5 10 12 13 5 12 12 13 10 5 12 13 10 5 7 8 8 8 8 8 null'],
  'P11/grid-bfs': ['S.#E/..#.', 'grid-bfs',
    'O0/n/0/0 C0/0 X0/1 O1/0/1/1 X0/4 O4/0/1/1 C1/1 X1/5 O5/1/2/2 X1/0 C4/1 X4/0 X4/5 C5/2 X5/1 X5/4 N D',
    '1 3 8 9 8 9 3 8 9 8 3 8 8 3 8 8 10 null'],
  'P12/dijkstra': ['S5./.5E/...', 'dijkstra',
    'O0/n/0/0 C0/0 X0/1 O1/0/5/5 X0/3 O3/0/1/1 C3/1 X3/0 X3/4 O4/3/6/6 X3/6 O6/3/2/2 C6/2 X6/3 X6/7 O7/6/3/3 C7/3 X7/4 X7/8 O8/7/4/4 X7/6 C8/4 X8/5 O5/8/5/5 X8/7 C1/5 X1/2 O2/1/6/6 X1/4 X1/0 C5/5 F5/5 P5 P8 P7 P6 P3 P0 D',
    '1 5 10 11 10 11 5 8 10 11 10 11 5 8 10 11 5 10 10 11 8 5 10 11 8 5 10 11 10 8 5 6 13 13 13 13 13 13 null'],
  'P13/astar': ['S2#E/...3', 'astar',
    'O0/n/0/3 C0/0 X0/1 O1/0/2/4 X0/4 O4/0/1/5 C1/2 X1/5 O5/1/3/6 X1/0 C4/1 X4/0 X4/5 O5/4/2/5 C5/2 X5/1 X5/6 O6/5/3/5 X5/4 C6/3 X6/7 O7/6/6/7 X6/5 K5/3 C7/6 X7/3 O3/7/7/7 X7/6 C3/7 F3/7 P3 P7 P6 P5 P4 P0 D',
    '1 5 12 13 12 13 5 12 13 10 5 10 12 13 5 10 12 13 10 5 12 13 10 4 5 12 13 10 5 7 8 8 8 8 8 8 null']
};

// Bảng ca biên: [văn bản | 'E5x7', thuật toán, tổng step, duyệt, xét, vào, chi phí, số ô, kết luận]
const NO = 'Không có đường', OPT = 'Tối ưu';
const BOUNDS = [
  ['SE', 'grid-bfs', 9, 2, 1, 2, 1, 2, OPT], ['S#E', 'grid-bfs', 4, 1, 0, 1, -1, -1, NO], ['S...E', 'grid-bfs', 24, 5, 7, 5, 4, 5, OPT],
  ['S/./././E', 'grid-bfs', 24, 5, 7, 5, 4, 5, OPT], ['E5x7', 'grid-bfs', 197, 35, 114, 35, 10, 11, OPT],
  ['S98765432E/..........', 'grid-bfs', 98, 18, 49, 19, 45, 10, 'Không tối ưu (nhỏ nhất 11)'],
  ['S5E/...', 'grid-bfs', 21, 4, 7, 5, 6, 3, 'Không tối ưu (nhỏ nhất 4)'], ['S.#E/..#.', 'grid-bfs', 18, 4, 8, 4, -1, -1, NO],
  ['SE', 'dijkstra', 9, 2, 1, 2, 1, 2, OPT], ['S#E', 'dijkstra', 4, 1, 0, 1, -1, -1, NO], ['S...E', 'dijkstra', 24, 5, 7, 5, 4, 5, OPT],
  ['S/./././E', 'dijkstra', 24, 5, 7, 5, 4, 5, OPT], ['E5x7', 'dijkstra', 197, 35, 114, 35, 10, 11, OPT],
  ['S98765432E/..........', 'dijkstra', 108, 20, 54, 20, 11, 12, OPT], ['S5E/...', 'dijkstra', 27, 5, 9, 6, 4, 5, OPT],
  ['S5./.5E/...', 'dijkstra', 39, 7, 15, 9, 5, 6, OPT],
  ['SE', 'astar', 9, 2, 1, 2, 1, 2, OPT], ['S#E', 'astar', 4, 1, 0, 1, -1, -1, NO], ['S...E', 'astar', 24, 5, 7, 5, 4, 5, OPT],
  ['S/./././E', 'astar', 24, 5, 7, 5, 4, 5, OPT], ['E5x7', 'astar', 71, 11, 28, 19, 10, 11, OPT],
  ['S98765432E/..........', 'astar', 76, 12, 30, 20, 11, 12, OPT], ['S5E/...', 'astar', 27, 5, 9, 6, 4, 5, OPT],
  ['S2#E/...3', 'astar', 37, 7, 13, 8, 7, 6, OPT]
];

const gridOf = function (t) { return t === 'E5x7' ? U.emptyGrid(5, 7) : U.fromText(t); };

function specTests(T, env) {
  const AS = env.AS;
  const bad = [];
  Object.keys(SPEC).forEach(function (k) {
    const sp = SPEC[k], steps = U.run(AS, sp[1], gridOf(sp[0]));
    if (U.tokens(steps) !== sp[2]) bad.push(k + ' token: ' + U.tokens(steps));
    if (U.lineList(steps) !== sp[3]) bad.push(k + ' line: ' + U.lineList(steps));
    const ref = R.steps(gridOf(sp[0]), U.ALGO[sp[1]]);
    if (U.tokens(ref) !== sp[2] || U.lineList(ref) !== sp[3]) bad.push(k + ' tham chiếu độc lập lệch bảng spec');
  });
  T.check('PATH-spec-seq', bad.length === 0, Object.keys(SPEC).length + ' chuỗi chép tay từ spec (P1 ×3, P11 BFS, P12 Dijkstra, P13 A* có skip ở #24): type, trường, line khớp từng step. Sai: ' + (bad.join(' | ') || 'không'));
}

// Msg nguyên văn của P1 / P13 (bảng spec), dò vài step quan trọng
function msgTests(T, env) {
  const AS = env.AS, bad = [];
  const m = function (id, text, i, want) {
    const s = U.run(AS, id, gridOf(text))[i - 1];
    if (!s || s.msg !== want) bad.push(id + ' ' + text + ' #' + i + ': «' + (s && s.msg) + '»');
  };
  m('grid-bfs', 'S5E/...', 1, 'Bắt đầu: đưa S (0, 0) vào hàng đợi Q với g = 0');
  m('grid-bfs', 'S5E/...', 15, 'Xét ô kề bên phải (1, 1): đã có trong hàng đợi → bỏ qua');
  m('grid-bfs', 'S5E/...', 21, 'Hoàn tất! Tìm thấy đường đi từ S tới E: 2 bước, 3 ô, đã duyệt 4 ô.');
  m('grid-bfs', 'S.#E/..#.', 17, 'Hàng đợi rỗng mà chưa tới E → không có đường đi từ S tới E');
  m('grid-bfs', 'S.#E/..#.', 18, 'Hoàn tất! Không có đường đi từ S tới E; đã duyệt 4 ô.');
  m('dijkstra', 'S5E/...', 3, 'Xét ô kề bên phải (0, 1): chưa thăm, g mới = 0 + 5 = 5 → cập nhật');
  m('dijkstra', 'S5E/...', 12, 'Xét ô kề bên trên (0, 1): g mới = 2 + 5 = 7 ≥ 5 → giữ nguyên');
  m('dijkstra', 'S5E/...', 7, 'Lấy (1, 0) có g nhỏ nhất khỏi PQ (g = 1), đánh dấu đã duyệt');
  m('dijkstra', 'S5E/...', 27, 'Hoàn tất! Tìm thấy đường đi từ S tới E: chi phí 4, 5 ô, đã duyệt 5 ô.');
  m('astar', 'S5E/...', 1, 'Bắt đầu: đưa S (0, 0) vào PQ với g = 0, h = 2, f = 2');
  m('astar', 'S5E/...', 4, 'Đưa (0, 1) vào PQ: g = 5, cha = (0, 0), h = 1, f = 6');
  m('astar', 'S5E/...', 7, 'Lấy (1, 0) có f nhỏ nhất khỏi PQ (f = 4, g = 1), đánh dấu đã duyệt');
  m('astar', 'S2#E/...3', 13, 'Xét ô kề bên phải (1, 1): g mới = 1 + 1 = 2 < 3 → cập nhật');
  m('astar', 'S2#E/...3', 14, 'Cập nhật (1, 1): g = 2 (cũ 3), cha = (1, 0); thêm bản ghi mới vào PQ, h = 3, f = 5');
  m('astar', 'S2#E/...3', 24, 'Lấy (1, 1) khỏi PQ: bản ghi cũ (g = 3), ô đã duyệt với g = 2 → bỏ qua');
  m('astar', 'S2#E/...3', 30, '(0, 3) là đích E → tìm thấy đường đi, chi phí 7');
  m('astar', 'S2#E/...3', 31, 'Truy vết từ đích E (0, 3) theo cha');
  m('astar', 'S2#E/...3', 36, 'Về tới S (0, 0): đường đi gồm 6 ô');
  T.check('PATH-spec-msg', bad.length === 0, '18 msg nguyên văn lấy từ bảng spec (BFS, Dijkstra, A*; các nhánh check, open cập nhật, skip, found, path, done). Sai: ' + (bad.join(' | ') || 'không'));
}

function boundTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), bad = [];
  BOUNDS.forEach(function (b) {
    const input = gridOf(b[0]), steps = U.run(AS, b[1], input);
    const s = cat.initState(input, AS.get(b[1]));
    steps.forEach(function (st) { cat.applyStep(s, st); });
    const c = R.counters(steps);
    const got = [steps.length, c.closed, c.checks, c.opens, cat.resultColumn[0].value(s), cat.resultColumn[1].value(s), cat.resultColumn[2].text(s)];
    const want = b.slice(2);
    if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(b[1] + ' ' + b[0] + ': ' + JSON.stringify(got) + ' ≠ ' + JSON.stringify(want));
    // công thức tổng step O + C + K + X + L + 2 và R = O − C − K
    const L = steps.filter(function (x) { return x.type === 'path'; }).length;
    if (steps.length !== c.opens + c.closed + c.skips + c.checks + L + 2) bad.push(b[1] + ' ' + b[0] + ': công thức tổng step sai');
  });
  T.check('PATH-bounds', bad.length === 0, BOUNDS.length + ' dòng bảng ca biên của spec (P1–P8, P11, P12, A1 × thuật toán): tổng step, 3 bộ đếm, chi phí, số ô, kết luận. Sai: ' + (bad.join(' | ') || 'không'));
}

// Chuỗi đầy đủ (gồm msg, line) của app = tham chiếu độc lập trên nhiều lưới nhỏ + sinh tự động; ước lượng cả bộ đếm/kết quả
function differentialTests(T, env) {
  const AS = env.AS, bad = [];
  let cases = 0, skips = { astar: 0, dijkstra: 0, 'grid-bfs': 0 };
  const grids = U.manyGrids(AS, 400, 12345).map(function (g) { return { name: 'rnd', input: g }; })
    .concat(U.generated(AS, [9, 21], 6).map(function (g) { return { name: g.kind + g.size + '#' + g.seed, input: g.input }; }));
  grids.forEach(function (g) {
    U.IDS.forEach(function (id) {
      cases++;
      const got = U.run(AS, id, g.input), want = R.steps(g.input, U.ALGO[id]);
      const d = U.diffSteps(got, want);
      if (d && bad.length < 6) bad.push(id + ' ' + g.name + ' ' + g.input.rows + 'x' + g.input.cols + ': ' + d);
      skips[id] += got.filter(function (s) { return s.type === 'skip'; }).length;
    });
  });
  T.check('PATH-diff', bad.length === 0, cases + ' lần chạy (400 lưới ngẫu nhiên có tường/chi phí + 60 lưới sinh tự động × 3 thuật toán): type, trường, line, msg khớp tham chiếu độc lập. Sai: ' + (bad.join(' | ') || 'không'));
  T.check('PATH-noskip', skips.dijkstra === 0 && skips['grid-bfs'] === 0 && skips.astar > 0, 'tổng skip trên cùng tập ca: BFS ' + skips['grid-bfs'] + ', Dijkstra ' + skips.dijkstra + ' (phải 0), A* ' + skips.astar + ' (phải > 0)');
}

// Chứng nhận độc lập: tối ưu, đường liên tục không qua tường, BFS ít bước nhất, kết luận "có đường" đúng
function certTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), bad = [];
  const grids = U.manyGrids(AS, 300, 777).concat(U.generated(AS, [9, 21, 41], 4).map(function (g) { return g.input; }));
  grids.forEach(function (g) {
    const mc = R.minCost(g), mm = R.minMoves(g);
    if (mc !== AS.gridRef.minCost(g) || mm !== AS.gridRef.minMoves(g)) bad.push('gridRef.minCost/minMoves lệch Bellman-Ford/BFS lớp');
    U.IDS.forEach(function (id) {
      const s = cat.initState(g, AS.get(id));
      U.run(AS, id, g).forEach(function (st) { cat.applyStep(s, st); });
      if (s.fault !== null) bad.push(id + ' fault: ' + s.fault);
      if ((s.outcome === 'found') !== (mc >= 0)) { bad.push(id + ' kết luận sai'); return; }
      if (mc < 0) return;
      const p = s.path;
      for (let i = 0; i < p.length; i++) {
        if (g.cost[p[i]] === 0) bad.push(id + ' đường qua tường');
        if (i > 0 && R.manh(g, p[i - 1], p[i]) !== 1) bad.push(id + ' đường đứt');
      }
      if (p[0] !== g.goal || p[p.length - 1] !== g.start) bad.push(id + ' đường không từ E về S');
      const real = p.slice(0, -1).reduce(function (a, v) { return a + g.cost[v]; }, 0);
      if (s.pathCost !== real) bad.push(id + ' pathCost ≠ tổng chi phí thật');
      if (id !== 'grid-bfs' && real !== mc) bad.push(id + ' không tối ưu: ' + real + ' ≠ ' + mc);
      if (id === 'grid-bfs' && p.length - 1 !== mm) bad.push('BFS không ít bước nhất');
    });
  });
  T.check('PATH-cert', bad.length === 0, grids.length + ' lưới × 3 thuật toán: Dijkstra/A* chi phí = Bellman-Ford, BFS số bước = BFS theo lớp, đường liên tục không qua tường, fault = null. Sai: ' + (bad.slice(0, 5).join(' | ') || 'không'));
}

module.exports = { specTests: specTests, msgTests: msgTests, boundTests: boundTests, differentialTests: differentialTests, certTests: certTests, SPEC: SPEC, BOUNDS: BOUNDS };
