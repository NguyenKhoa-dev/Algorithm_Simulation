'use strict';
/* Tiện ích chung cho test nhóm Tìm đường (v0.12.0): chạy thuật toán, mã hóa step thành token, lưới mẫu, bộ sinh lưới ngẫu nhiên. */
const R = require('./path1-ref');

const ALGO = { 'grid-bfs': 'bfs', dijkstra: 'dijkstra', astar: 'astar' };
const IDS = ['grid-bfs', 'dijkstra', 'astar'];

function run(AS, id, input) {
  const r = AS.utils.collectSteps(AS.get(id), input);
  if (r.error) throw new Error(r.error);
  return r.steps;
}

// Token ngắn: O<v>/<from>/<g>/<f> C<v>/<g> K<v>/<g> X<u>/<v> F<v>/<g> P<v> N D
function token(s) {
  switch (s.type) {
    case 'open': return 'O' + s.v + '/' + (s.from === null ? 'n' : s.from) + '/' + s.g + '/' + s.f;
    case 'close': return 'C' + s.v + '/' + s.g;
    case 'skip': return 'K' + s.v + '/' + s.g;
    case 'check': return 'X' + s.u + '/' + s.v;
    case 'found': return 'F' + s.v + '/' + s.g;
    case 'path': return 'P' + s.v;
    case 'notFound': return 'N';
    default: return 'D';
  }
}
const tokens = function (steps) { return steps.map(token).join(' '); };
const lineList = function (steps) { return steps.map(function (s) { return s.line === null ? 'null' : s.line; }).join(' '); };

function emptyGrid(rows, cols) {
  return { rows: rows, cols: cols, cost: new Array(rows * cols).fill(1), start: 0, goal: rows * cols - 1 };
}

// Lưới từ chuỗi nhập tay, dùng bộ phân tích độc lập của tham chiếu
const fromText = function (t) { return R.parse(t); };

// Lưới ngẫu nhiên nhỏ: tường (p), chi phí 2–9, S/E ngẫu nhiên khác nhau; tất định theo rng
function randomGrid(AS, rng, o) {
  const U = AS.utils, rows = U.randomInt(rng, 1, o.maxRows || 6), cols = U.randomInt(rng, Math.max(1, 2 - rows + 1), o.maxCols || 8);
  const n = rows * cols;
  const cost = new Array(n).fill(1).map(function () {
    const x = rng();
    return x < (o.wall === undefined ? 0.25 : o.wall) ? 0 : x < 0.6 ? 1 : U.randomInt(rng, 2, 9);
  });
  const start = U.randomInt(rng, 0, n - 1);
  let goal = U.randomInt(rng, 0, n - 1);
  if (goal === start) goal = (start + 1) % n;
  cost[start] = 1; cost[goal] = 1;
  return { rows: rows, cols: cols, cost: cost, start: start, goal: goal };
}

// Danh sách ca ngẫu nhiên đa dạng (nhỏ + sinh tự động đủ 5 kiểu)
function manyGrids(AS, count, seed) {
  const rng = AS.utils.createRng(seed), out = [];
  for (let i = 0; i < count; i++) out.push(randomGrid(AS, rng, { wall: [0, 0.15, 0.3, 0.45][i % 4] }));
  return out;
}

const KINDS = ['empty', 'walls', 'maze', 'terrain', 'blocked'];
function generated(AS, sizes, seeds) {
  const out = [];
  sizes.forEach(function (size) {
    KINDS.forEach(function (kind) {
      for (let seed = 1; seed <= seeds; seed++) out.push({ size: size, kind: kind, seed: seed, input: AS.gridGen.createInput({ size: size, kind: kind }, AS.utils.createRng(seed * 7919 + size)) });
    });
  });
  return out;
}

// So hai chuỗi step đầy đủ (type, trường, line, msg); trả mô tả khác biệt đầu tiên hoặc null
function diffSteps(got, want) {
  const n = Math.max(got.length, want.length);
  for (let i = 0; i < n; i++) {
    const a = got[i], b = want[i];
    if (!a || !b) return 'độ dài ' + got.length + ' ≠ ' + want.length;
    if (JSON.stringify(a) !== JSON.stringify(Object.assign({}, b))) {
      if (token(a) !== token(b)) return '#' + (i + 1) + ' ' + token(a) + ' ≠ ' + token(b);
      if (a.line !== b.line) return '#' + (i + 1) + ' ' + token(a) + ' line ' + a.line + ' ≠ ' + b.line;
      return '#' + (i + 1) + ' ' + token(a) + ' msg «' + a.msg + '» ≠ «' + b.msg + '»';
    }
  }
  return null;
}

module.exports = { ALGO: ALGO, IDS: IDS, run: run, token: token, tokens: tokens, lineList: lineList, emptyGrid: emptyGrid, fromText: fromText,
  randomGrid: randomGrid, manyGrids: manyGrids, generated: generated, diffSteps: diffSteps, KINDS: KINDS };
