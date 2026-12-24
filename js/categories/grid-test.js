/* Móc kiểm thử nhóm Tìm đường (AlgoSim.gridTest): sinh ca, kiểm từng step, kiểm trạng thái cuối. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const D = AS.gridData;
  const KINDS = ['empty', 'walls', 'maze', 'terrain', 'blocked'];

  // ---------- Sinh ca ----------
  function fromText(text) { return D.parseInput(text).value; }

  function emptyGrid(rows, cols) {
    return { rows: rows, cols: cols, cost: new Array(rows * cols).fill(1), start: 0, goal: rows * cols - 1 };
  }

  const FIXED = [
    ['P1 ví dụ chuẩn', 'S5E/...'], ['P2 S kề E', 'SE'], ['P3 S không có ô kề', 'S#E'], ['P4 lưới một hàng', 'S...E'],
    ['P5 lưới một cột', 'S/./././E'], ['P7 E bị vây', 'S...../...###/...#E#/...###'],
    ['P8 đủ chữ số 2–9', 'S98765432E/..........'], ['P9 tường chắn giữa', 'S.#.E/..#../.....'],
    ['P11 không đường, đủ ba nhánh check', 'S.#E/..#.'], ['P12 đi vòng vùng đắt', 'S5./.5E/...'],
    ['P13 A* sinh skip', 'S2#E/...3'], ['P14 DFS đi vòng dù E kề S', 'SE/../..'],
    ['P15 Greedy đi đường vòng', '.../.#./.#E/.#./S#./...']
  ];

  function inputs(rng, randomCases) {
    const list = FIXED.map(function (f) { return { name: f[0], input: fromText(f[1]) }; });
    list.splice(5, 0, { name: 'P6 5×7 trống', input: emptyGrid(5, 7) });
    list.push({ name: 'P10 25×41 trống', input: emptyGrid(25, 41) });
    const seed = function () { return U.createRng(Math.floor(rng() * 2147483647)); };
    KINDS.forEach(function (kind) {
      [9, 41].forEach(function (size) {
        list.push({ name: 'G ' + kind + ' ' + size, input: AS.gridGen.createInput({ size: size, kind: kind }, seed()) });
      });
    });
    for (let i = 0; i < randomCases; i++) {
      const kind = KINDS[i % KINDS.length];
      const size = 2 * U.randomInt(rng, 4, 20) + 1;
      list.push({ name: 'G ngẫu nhiên ' + kind + ' ' + size, input: AS.gridGen.createInput({ size: size, kind: kind }, seed()) });
    }
    return list;
  }

  // ---------- Kiểm từng step ----------
  const FIELDS = {
    open: ['v', 'from', 'g', 'f'], close: ['v', 'g'], skip: ['v', 'g'], check: ['u', 'v'],
    found: ['v', 'g'], notFound: [], path: ['v'], done: []
  };

  function validateStep(step, input) {
    const allowed = FIELDS[step.type];
    if (!allowed) return 'type không hợp lệ.';
    const extra = Object.keys(step).filter(function (k) { return k !== 'type' && k !== 'line' && k !== 'msg' && allowed.indexOf(k) < 0; });
    if (extra.length) return step.type + ': trường thừa ' + extra.join(', ') + '.';
    const missing = allowed.filter(function (k) { return !Object.prototype.hasOwnProperty.call(step, k); });
    if (missing.length) return step.type + ': thiếu trường ' + missing.join(', ') + '.';
    const n = input.rows * input.cols;
    const ok = function (x) { return Number.isInteger(x) && x >= 0 && x < n && input.cost[x] > 0; };
    const adj = function (a, b) { return ok(a) && ok(b) && D.manhattan(input, a, b) === 1; };
    const num = function (x) { return Number.isInteger(x) && x >= 0; };
    switch (step.type) {
      case 'open':
        if (step.from === null) return step.v === input.start && step.g === 0 && num(step.f) ? null : 'open: bước gốc phải có v = S, g = 0, f nguyên ≥ 0.';
        return adj(step.from, step.v) && num(step.g) && num(step.f) ? null : 'open: from phải là ô kề của v; g, f nguyên ≥ 0.';
      case 'close': case 'skip':
        return ok(step.v) && num(step.g) ? null : step.type + ': v phải là ô đi được và g nguyên ≥ 0.';
      case 'check': return adj(step.u, step.v) ? null : 'check: u và v phải là hai ô kề nhau, không phải tường.';
      case 'found': return step.v === input.goal && num(step.g) ? null : 'found: v phải là E và g nguyên ≥ 0.';
      case 'path': return ok(step.v) ? null : 'path: v phải là ô đi được.';
      default: return null;
    }
  }

  // ---------- Kiểm trạng thái cuối ----------
  function checkTree(input, s, reach) {
    for (let v = 0; v < s.status.length; v++) {
      if (s.status[v] !== 0 && !reach[v]) return 'Ô ' + v + ' không tới được nhưng đã được mở.';
      if (s.status[v] === 0 && s.parent[v] !== -1) return 'Ô ' + v + ' chưa thăm nhưng có cha.';
      if (s.status[v] === 0 || v === s.start) continue;
      const p = s.parent[v];
      if (p < 0 || s.status[p] !== 2 || D.manhattan(s, p, v) !== 1) return 'Cha của ô ' + v + ' không phải ô kề đã duyệt.';
      if (s.g[v] !== s.g[p] + D.stepCost(s, v, s.weighted)) return 'g của ô ' + v + ' không bằng g[cha] + chi phí bước.';
    }
    return s.parent[s.start] === -1 && s.g[s.start] === 0 && s.status[s.start] === 2 ? null : 'Ô S phải đã duyệt, g = 0, không có cha.';
  }

  function checkPath(input, s) {
    const p = s.path;
    if (p.length < 2 || p[0] !== s.goal || p[p.length - 1] !== s.start) return 'Đường đi phải đi từ E về S.';
    let cost = 0;
    for (let i = 0; i < p.length; i++) {
      if (input.cost[p[i]] <= 0) return 'Đường đi đi qua tường.';
      if (i > 0 && (s.parent[p[i - 1]] !== p[i] || D.manhattan(s, p[i - 1], p[i]) !== 1)) return 'Đường đi không theo cha hoặc bị đứt.';
      if (p[i] !== s.start) cost += input.cost[p[i]];
    }
    if (s.pathCost !== cost) return 'pathCost ' + s.pathCost + ' khác tổng chi phí thật ' + cost + '.';
    if (s.weighted) return s.pathCost === s.g[s.goal] ? null : 'pathCost khác g[E].';
    return p.length === s.g[s.goal] + 1 ? null : 'Số ô trên đường khác g[E] + 1.';
  }

  function verify(input, s) {
    if (s.done !== true) return 'Trạng thái chưa done.';
    if (s.fault !== null) return 'Bước không nhất quán: ' + s.fault;
    if (s.rows !== input.rows || s.cols !== input.cols || s.start !== input.start || s.goal !== input.goal || !U.deepEqual(s.cost, input.cost)) {
      return 'Trường tĩnh của state không khớp input.';
    }
    const reach = AS.gridRef.reachable(input);
    if ((s.outcome === 'found') !== reach[input.goal]) return 'Kết luận ' + s.outcome + ' không khớp việc E có tới được hay không.';
    const tree = checkTree(input, s, reach);
    if (tree) return tree;
    if (s.outcome === 'notFound') {
      if (s.open.length !== 0) return 'notFound mà tập mở còn phần tử.';
      for (let v = 0; v < reach.length; v++) if (reach[v] && s.status[v] !== 2) return 'Ô ' + v + ' tới được nhưng chưa duyệt.';
      return s.path.length === 0 ? null : 'Không có đường mà path không rỗng.';
    }
    return checkPath(input, s);
  }

  AS.gridTest = { inputs: inputs, validateStep: validateStep, verify: verify };
})(window.AlgoSim);
