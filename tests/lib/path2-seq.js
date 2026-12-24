'use strict';
/* Chuỗi step Greedy Best-First + DFS lưới (v0.13.0): chuỗi chép tay từ spec, bảng ca biên, so tham chiếu độc lập (path2-ref),
   chứng nhận tính chất, độc lập chi phí ô. */
const U = require('./path1-util');
const R = require('./path1-ref');
const R2 = require('./path2-ref');
const H = require('./harness');

const MODE = { 'greedy-best-first': 'greedy', 'grid-dfs': 'dfs' };
const IDS = ['greedy-best-first', 'grid-dfs'];
const P15 = '.../.#./.#E/.#./S#./...';

// Chuỗi chép tay từ bảng trong spec (token xem path1-util.js); dòng mã giả suy từ luật dòng của spec (GB6, D2)
const SPEC = {
  'P1/greedy': ['S5E/...', 'greedy-best-first', 'O0/n/0/2 C0/0 X0/1 O1/0/1/1 X0/3 O3/0/1/3 C1/1 X1/2 O2/1/2/0 X1/4 O4/1/2/2 X1/0 C2/2 F2/2 P2 P1 P0 D'],
  'P15/greedy': [P15, 'greedy-best-first', 'O12/n/0/4 C12/0 X12/9 O9/12/1/3 X12/15 O15/12/1/5 C9/1 X9/6 O6/9/2/2 X9/12 C6/2 X6/3 O3/6/3/3 X6/9 C3/3 X3/0 O0/3/4/4 X3/6 C0/4 X0/1 O1/0/5/3 X0/3 C1/5 X1/2 O2/1/6/2 X1/0 C2/6 X2/5 O5/2/7/1 X2/1 C5/7 X5/2 X5/8 O8/5/8/0 C8/8 F8/8 P8 P5 P2 P1 P0 P3 P6 P9 P12 D'],
  'P1/dfs': ['S5E/...', 'grid-dfs', 'O0/n/0/0 C0/0 X0/1 O1/0/1/1 X0/3 O3/0/1/1 C3/1 X3/0 X3/4 O4/3/2/2 C4/2 X4/1 O1/4/3/3 X4/5 O5/4/3/3 X4/3 C5/3 X5/2 O2/5/4/4 X5/4 C2/4 F2/4 P2 P5 P4 P3 P0 D'],
  'P11/dfs': ['S.#E/..#.', 'grid-dfs', 'O0/n/0/0 C0/0 X0/1 O1/0/1/1 X0/4 O4/0/1/1 C4/1 X4/0 X4/5 O5/4/2/2 C5/2 X5/1 O1/5/3/3 X5/4 C1/3 X1/5 X1/0 K1/1 N D'],
  'P14/dfs': ['SE/../..', 'grid-dfs', 'O0/n/0/0 C0/0 X0/1 O1/0/1/1 X0/2 O2/0/1/1 C2/1 X2/0 X2/3 O3/2/2/2 X2/4 O4/2/2/2 C4/2 X4/2 X4/5 O5/4/3/3 C5/3 X5/3 O3/5/4/4 X5/4 C3/4 X3/1 O1/3/5/5 X3/5 X3/2 C1/5 F1/5 P1 P3 P5 P4 P2 P0 D']
};
const LINE_RULE = {
  greedy: { O: 9, C: 3, X: 8, F: 5, P: 6, N: 10, K: 0 }, dfs: { O: 11, C: 5, X: 10, F: 7, P: 8, N: 12, K: 4 }
};
// Dòng mã giả theo luật: open đầu = 1, done = null
function ruleLines(tokens, mode) {
  return tokens.split(' ').map(function (t, i) { return t === 'D' ? 'null' : i === 0 ? 1 : LINE_RULE[mode][t[0]]; }).join(' ');
}

// Bảng ca biên: [văn bản | 'E5x7', thuật toán, tổng step, duyệt, xét, vào, chi phí, số ô, kết luận]
const NO = 'Không có đường', OPT = 'Tối ưu', GREEDY = 'greedy-best-first', DFS = 'grid-dfs';
const BOUNDS = [
  ['S5E/...', GREEDY, 18, 3, 5, 5, 6, 3, 'Không tối ưu (nhỏ nhất 4)'], ['SE', GREEDY, 9, 2, 1, 2, 1, 2, OPT], ['S#E', GREEDY, 4, 1, 0, 1, -1, -1, NO],
  ['S...E', GREEDY, 24, 5, 7, 5, 4, 5, OPT], ['S/./././E', GREEDY, 24, 5, 7, 5, 4, 5, OPT], ['E5x7', GREEDY, 71, 11, 28, 19, 10, 11, OPT],
  ['S98765432E/..........', GREEDY, 67, 10, 26, 19, 45, 10, 'Không tối ưu (nhỏ nhất 11)'], ['S.#E/..#.', GREEDY, 18, 4, 8, 4, -1, -1, NO],
  ['S5./.5E/...', GREEDY, 23, 4, 7, 6, 7, 4, 'Không tối ưu (nhỏ nhất 5)'], ['S2#E/...3', GREEDY, 32, 6, 11, 7, 8, 6, 'Không tối ưu (nhỏ nhất 7)'],
  ['SE/../..', GREEDY, 11, 2, 2, 3, 1, 2, OPT], [P15, GREEDY, 46, 9, 16, 10, 8, 9, 'Không tối ưu (nhỏ nhất 6)'],
  ['S5E/...', DFS, 28, 5, 9, 7, 4, 5, OPT], ['SE', DFS, 9, 2, 1, 2, 1, 2, OPT], ['S#E', DFS, 4, 1, 0, 1, -1, -1, NO], ['S...E', DFS, 24, 5, 7, 5, 4, 5, OPT],
  ['S/./././E', DFS, 24, 5, 7, 5, 4, 5, OPT], ['E5x7', DFS, 72, 11, 28, 20, 10, 11, OPT], ['S98765432E/..........', DFS, 77, 12, 30, 21, 11, 12, OPT],
  ['S.#E/..#.', DFS, 20, 4, 8, 5, -1, -1, NO], ['S5./.5E/...', DFS, 35, 6, 12, 9, 5, 6, OPT], ['S2#E/...3', DFS, 33, 6, 11, 8, 7, 6, OPT],
  ['SE/../..', DFS, 34, 6, 12, 8, 5, 6, 'Không tối ưu (nhỏ nhất 1)'], [P15, DFS, 36, 7, 12, 8, 6, 7, OPT],
  // Số tính thêm của analyst cho thuật toán cũ trên ca mới (QU §5)
  ['SE/../..', 'grid-bfs', 11, 2, 2, 3, 1, 2, OPT], [P15, 'grid-bfs', 60, 13, 24, 14, 6, 7, OPT], ['SE/../..', 'dijkstra', 11, 2, 2, 3, 1, 2, OPT],
  ['SE/../..', 'astar', 11, 2, 2, 3, 1, 2, OPT], [P15, 'astar', 48, 10, 18, 11, 6, 7, OPT]
];
const gridOf = function (t) { return t === 'E5x7' ? U.emptyGrid(5, 7) : U.fromText(t); };

function specTests(T, env) {
  const AS = env.AS, bad = [];
  Object.keys(SPEC).forEach(function (k) {
    const sp = SPEC[k], mode = MODE[sp[1]], g = gridOf(sp[0]), steps = U.run(AS, sp[1], g), want = ruleLines(sp[2], mode);
    if (U.tokens(steps) !== sp[2]) bad.push(k + ' token: ' + U.tokens(steps));
    if (U.lineList(steps) !== want) bad.push(k + ' line: ' + U.lineList(steps));
    const ref = R2.steps(g, mode);
    if (U.tokens(ref) !== sp[2] || U.lineList(ref) !== want) bad.push(k + ' tham chiếu độc lập lệch bảng spec');
  });
  T.check('PATH2-spec-seq', bad.length === 0, Object.keys(SPEC).length + ' chuỗi chép tay từ spec (Greedy P1 18 step, P15 46 step; DFS P1 28, P11 20 có skip, P14 34 có "đẩy lại"): type, trường, line khớp từng step, cả app và tham chiếu độc lập. Sai: ' + (bad.join(' | ') || 'không'));
}

// Msg nguyên văn lấy từ bảng spec §5
function msgTests(T, env) {
  const AS = env.AS, bad = [];
  const m = function (id, text, i, want) {
    const s = U.run(AS, id, gridOf(text))[i - 1];
    if (!s || s.msg !== want) bad.push(id + ' ' + text + ' #' + i + ': «' + (s && s.msg) + '»');
  };
  const g = 'greedy-best-first', d = 'grid-dfs';
  m(g, 'S5E/...', 1, 'Bắt đầu: đưa S (0, 0) vào PQ với g = 0, h = 2');
  m(g, 'S5E/...', 2, 'Lấy (0, 0) có h nhỏ nhất khỏi PQ (h = 2, g = 0), đánh dấu đã duyệt');
  m(g, 'S5E/...', 3, 'Xét ô kề bên phải (0, 1): chưa thăm → đưa vào PQ');
  m(g, 'S5E/...', 4, 'Đưa (0, 1) vào PQ: g = 1, cha = (0, 0), h = 1');
  m(g, 'S5E/...', 12, 'Xét ô kề bên trái (0, 0): đã duyệt → bỏ qua');
  m(g, 'S5E/...', 14, '(0, 2) là đích E → tìm thấy đường đi, 2 bước');
  m(g, 'S5E/...', 15, 'Truy vết từ đích E (0, 2) theo cha');
  m(g, 'S5E/...', 16, 'Truy vết: (0, 1) thuộc đường đi');
  m(g, 'S5E/...', 17, 'Về tới S (0, 0): đường đi gồm 3 ô');
  m(g, 'S5E/...', 18, 'Hoàn tất! Tìm thấy đường đi từ S tới E: 2 bước, 3 ô, đã duyệt 3 ô.');
  m(d, 'S5E/...', 1, 'Bắt đầu: đưa S (0, 0) vào ngăn xếp với g = 0');
  m(d, 'S5E/...', 2, 'Lấy (0, 0) khỏi đỉnh ngăn xếp (g = 0), đánh dấu đã duyệt');
  m(d, 'S5E/...', 3, 'Xét ô kề bên phải (0, 1): chưa thăm → đẩy vào ngăn xếp');
  m(d, 'S5E/...', 4, 'Đẩy (0, 1) lên đỉnh ngăn xếp: g = 1, cha = (0, 0)');
  m(d, 'S5E/...', 12, 'Xét ô kề bên trên (0, 1): đã có trong ngăn xếp nhưng chưa duyệt → đẩy lại lên đỉnh');
  m(d, 'S5E/...', 13, 'Đẩy lại (0, 1) lên đỉnh ngăn xếp: g = 3 (cũ 1), cha = (1, 1); bản ghi cũ nằm lại bên dưới');
  m(d, 'S5E/...', 8, 'Xét ô kề bên trên (0, 0): đã duyệt → bỏ qua');
  m(d, 'S5E/...', 22, '(0, 2) là đích E → tìm thấy đường đi, 4 bước');
  m(d, 'S5E/...', 28, 'Hoàn tất! Tìm thấy đường đi từ S tới E: 4 bước, 5 ô, đã duyệt 5 ô.');
  m(d, 'S.#E/..#.', 18, 'Lấy (0, 1) khỏi đỉnh ngăn xếp: bản ghi cũ (g = 1), ô đã duyệt với g = 3 → bỏ qua');
  m(d, 'S.#E/..#.', 19, 'Ngăn xếp rỗng mà chưa tới E → không có đường đi từ S tới E');
  m(d, 'S.#E/..#.', 20, 'Hoàn tất! Không có đường đi từ S tới E; đã duyệt 4 ô.');
  m(d, 'SE/../..', 23, 'Đẩy lại (0, 1) lên đỉnh ngăn xếp: g = 5 (cũ 1), cha = (1, 1); bản ghi cũ nằm lại bên dưới');
  m(d, 'SE/../..', 19, 'Đẩy lại (1, 1) lên đỉnh ngăn xếp: g = 4 (cũ 2), cha = (2, 1); bản ghi cũ nằm lại bên dưới');
  // Greedy P11: nhánh check "đã có trong PQ" (5 → 4) phải xuất hiện đúng một lần
  const q = U.run(AS, g, gridOf('S.#E/..#.')).filter(function (x) { return x.msg === 'Xét ô kề bên trái (1, 0): đã có trong PQ → bỏ qua'; });
  if (q.length !== 1 || q[0].u !== 5 || q[0].v !== 4) bad.push('Greedy P11 thiếu check 5→4 đã có trong PQ');
  m(g, 'S#E', 3, 'PQ rỗng mà chưa tới E → không có đường đi từ S tới E');
  m(d, 'S#E', 3, 'Ngăn xếp rỗng mà chưa tới E → không có đường đi từ S tới E');
  T.check('PATH2-spec-msg', bad.length === 0, '25 msg nguyên văn từ bảng spec Greedy/DFS (mode greedy/dfs: open, close, check 3 nhánh, đẩy lại, skip, found, path, done, notFound). Sai: ' + (bad.join(' | ') || 'không'));
}

function boundTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), bad = [];
  BOUNDS.forEach(function (b) {
    const input = gridOf(b[0]), steps = U.run(AS, b[1], input), s = cat.initState(input, AS.get(b[1]));
    steps.forEach(function (st) { cat.applyStep(s, st); });
    const c = R.counters(steps);
    const got = [steps.length, c.closed, c.checks, c.opens, cat.resultColumn[0].value(s), cat.resultColumn[1].value(s), cat.resultColumn[2].text(s)];
    if (JSON.stringify(got) !== JSON.stringify(b.slice(2))) bad.push(b[1] + ' ' + b[0] + ': ' + JSON.stringify(got) + ' ≠ ' + JSON.stringify(b.slice(2)));
    const L = steps.filter(function (x) { return x.type === 'path'; }).length;
    if (steps.length !== c.opens + c.closed + c.skips + c.checks + L + 2) bad.push(b[1] + ' ' + b[0] + ': công thức tổng step sai');
    if (b[1] === GREEDY && c.skips !== 0) bad.push('Greedy ' + b[0] + ' có skip');
  });
  T.check('PATH2-bounds', bad.length === 0, BOUNDS.length + ' dòng bảng ca biên (Greedy §6 ×12, DFS §6 ×12, số analyst tính thêm cho BFS/Dijkstra/A* trên P14/P15): tổng step, 3 bộ đếm, chi phí, số ô, kết luận, công thức O+C+K+X+L+2. Sai: ' + (bad.join(' | ') || 'không'));
}

// Chuỗi đầy đủ của app = tham chiếu độc lập trên nhiều lưới
function differentialTests(T, env) {
  const AS = env.AS, bad = [], skips = { greedy: 0, dfs: 0 };
  let cases = 0;
  const grids = U.manyGrids(AS, 500, 24681).map(function (g) { return { name: 'rnd', input: g }; })
    .concat(U.generated(AS, [9, 21, 41], 6).map(function (g) { return { name: g.kind + g.size + '#' + g.seed, input: g.input }; }));
  grids.forEach(function (g) {
    IDS.forEach(function (id) {
      cases++;
      const got = U.run(AS, id, g.input), want = R2.steps(g.input, MODE[id]), d = U.diffSteps(got, want);
      if (d && bad.length < 6) bad.push(id + ' ' + g.name + ' ' + g.input.rows + 'x' + g.input.cols + ': ' + d);
      skips[MODE[id]] += got.filter(function (s) { return s.type === 'skip'; }).length;
    });
  });
  T.check('PATH2-diff', bad.length === 0, cases + ' lần chạy (500 lưới ngẫu nhiên + 90 lưới sinh tự động × Greedy/DFS): type, trường, line, msg khớp tham chiếu độc lập. Sai: ' + (bad.join(' | ') || 'không'));
  T.check('PATH2-skips', skips.greedy === 0 && skips.dfs > 0, 'tổng skip: Greedy ' + skips.greedy + ' (phải 0), DFS ' + skips.dfs + ' (phải > 0)');
}

function applyAll(AS, id, g) {
  const cat = AS.getCategory('pathfinding'), s = cat.initState(g, AS.get(id));
  U.run(AS, id, g).forEach(function (st) { cat.applyStep(s, st); });
  return s;
}

// Chứng nhận độc lập tính chất từng thuật toán (không dùng app để suy ra kỳ vọng)
function certTests(T, env) {
  const AS = env.AS, bad = [];
  const grids = U.manyGrids(AS, 400, 97531).concat(U.generated(AS, [9, 21, 41], 4).map(function (g) { return g.input; }));
  grids.forEach(function (g) {
    const mm = R.minMoves(g);
    IDS.forEach(function (id) {
      const steps = U.run(AS, id, g), s = applyAll(AS, id, g);
      const tag = id + ' ' + g.rows + 'x' + g.cols;
      if (s.fault !== null) bad.push(tag + ' fault: ' + s.fault);
      if ((s.outcome === 'found') !== (mm >= 0)) { bad.push(tag + ' kết luận sai'); return; }
      const closes = steps.filter(function (x) { return x.type === 'close'; }).map(function (x) { return x.v; });
      if (id === GREEDY) {
        const opens = {};
        steps.forEach(function (x) { if (x.type === 'open') { opens[x.v] = (opens[x.v] || 0) + 1; if (x.f !== R.manh(g, x.v, g.goal)) bad.push(tag + ' f ≠ h ô ' + x.v); } });
        if (Object.keys(opens).some(function (k) { return opens[k] > 1; })) bad.push(tag + ' ô vào PQ hai lần');
        if (steps.some(function (x) { return x.type === 'skip'; })) bad.push(tag + ' có skip');
      } else {
        // cha của mỗi ô duyệt (≠ S) là ô kề duyệt gần nhất trước nó
        for (let i = 1; i < closes.length; i++) {
          let j = i - 1;
          while (j >= 0 && R.manh(g, closes[j], closes[i]) !== 1) j--;
          if (j < 0 || s.parent[closes[i]] !== closes[j]) { bad.push(tag + ' cha ô ' + closes[i] + ' không phải ô kề duyệt gần nhất'); break; }
        }
        steps.filter(function (x) { return x.type === 'open'; }).forEach(function (x) { if (x.f !== x.g) bad.push(tag + ' f ≠ g'); });
      }
      if (mm < 0) return;
      const p = s.path;
      for (let i = 0; i < p.length; i++) {
        if (g.cost[p[i]] === 0) bad.push(tag + ' đường qua tường');
        if (i > 0 && R.manh(g, p[i - 1], p[i]) !== 1) bad.push(tag + ' đường đứt');
      }
      if (p[0] !== g.goal || p[p.length - 1] !== g.start || p.length - 1 !== s.g[g.goal] || p.length - 1 < mm) bad.push(tag + ' đường sai đầu/cuối/độ dài');
      const real = p.slice(0, -1).reduce(function (a, v) { return a + g.cost[v]; }, 0);
      if (s.pathCost !== real) bad.push(tag + ' pathCost ≠ tổng chi phí thật');
      if (real < R.minCost(g)) bad.push(tag + ' chi phí nhỏ hơn tối ưu (vô lý)');
    });
  });
  T.check('PATH2-cert', bad.length === 0, grids.length + ' lưới × 2 thuật toán: fault = null, kết luận có/không đường = BFS lớp; Greedy mỗi ô vào PQ một lần + f = Manhattan; DFS cha = ô kề duyệt gần nhất + f = g; đường liên tục không qua tường, pathCost đúng. Sai: ' + (bad.slice(0, 5).join(' | ') || 'không'));
}

// D6/GB10: không phụ thuộc chi phí ô; mã nguồn không chạm input.cost; h chỉ qua gridData.manhattan
function weightTests(T, env) {
  const AS = env.AS, bad = [];
  const flat = function (g) { return Object.assign({}, g, { cost: g.cost.map(function (c) { return c > 0 ? 1 : 0; }) }); };
  const grids = ['S5E/...', 'S98765432E/..........', 'S2#E/...3', 'S5./.5E/...'].map(U.fromText).concat(U.manyGrids(AS, 150, 1357));
  grids.forEach(function (g) {
    IDS.forEach(function (id) {
      const a = JSON.stringify(U.run(AS, id, g)), b = JSON.stringify(U.run(AS, id, flat(g)));
      if (a !== b && bad.length < 4) bad.push(id + ' phụ thuộc chi phí ô');
    });
  });
  IDS.forEach(function (id) {
    const src = H.read('js/algorithms/pathfinding/' + id + '.js');
    if (/\.cost\b|stepCost|\bcost\[/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/input\.cost/g, 'input.cost'))) bad.push(id + ' có truy cập cost/stepCost');
  });
  const gsrc = H.read('js/algorithms/pathfinding/greedy-best-first.js');
  if (!/D\.manhattan\(input, v, E\)/.test(gsrc)) bad.push('Greedy không tính h qua gridData.manhattan');
  T.check('PATH2-weight', bad.length === 0, (grids.length * 2) + ' cặp chạy (chi phí thật vs mọi ô chi phí 1) cho chuỗi giống hệt gồm msg; mã nguồn hai thuật toán không có .cost/stepCost; Greedy tính h bằng AS.gridData.manhattan. Sai: ' + (bad.join(' | ') || 'không'));
}

module.exports = { specTests: specTests, msgTests: msgTests, boundTests: boundTests, differentialTests: differentialTests, certTests: certTests, weightTests: weightTests, IDS: IDS, MODE: MODE, gridOf: gridOf, applyAll: applyAll };
