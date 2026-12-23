/* Móc kiểm thử nhóm Đồ thị (AlgoSim.graphTest): sinh ca, kiểm từng step, kiểm trạng thái cuối. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const G = AS.graphData;

  // Dựng input từ danh sách cạnh viết tay (bố cục tròn)
  function mk(name, n, edges, s, directed) {
    const data = { n: n, edges: edges, pos: G.circleLayout(n), layout: 'circle' };
    return { name: name, input: G.makeInput(data, s, { directed: !!directed }) };
  }

  function path(n) { const e = []; for (let k = 0; k + 1 < n; k++) e.push([k, k + 1]); return e; }

  function handCases() {
    const star = []; for (let k = 1; k <= 6; k++) star.push([0, k]);
    const k5 = []; for (let u = 0; u < 5; u++) for (let v = u + 1; v < 5; v++) k5.push([u, v]);
    const bin = []; for (let k = 1; k < 7; k++) bin.push([Math.floor((k - 1) / 2), k]);
    const grid = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if (c < 2) grid.push([3 * r + c, 3 * r + c + 1]);
      if (r < 2) grid.push([3 * r + c, 3 * r + c + 3]);
    }
    const cyc = path(6); cyc.push([5, 0]);
    const dag = [[0, 1], [0, 2], [1, 3], [2, 3]];
    const mess = [[0, 3], [0, 1], [0, 2], [1, 3]];
    return [
      mk('1 đỉnh vô hướng', 1, [], 0, false), mk('1 đỉnh có hướng', 1, [], 0, true),
      mk('một cạnh s=0', 2, [[0, 1]], 0), mk('một cạnh s=1', 2, [[0, 1]], 1),
      mk('một cạnh có hướng s=1', 2, [[0, 1]], 1, true),
      mk('đường s=0', 5, path(5), 0), mk('đường s=2', 5, path(5), 2),
      mk('chu trình 6', 6, cyc, 0), mk('sao s=3', 7, star, 3), mk('K5', 5, k5, 0),
      mk('cây nhị phân 7', 7, bin, 0), mk('lưới 3x3 s=4', 9, grid, 4),
      mk('không liên thông s=0', 6, [[0, 1], [1, 2], [3, 4]], 0), mk('không liên thông s=5', 6, [[0, 1], [1, 2], [3, 4]], 5),
      mk('có hướng chu trình s=1', 3, [[0, 1], [1, 2], [2, 0]], 1, true),
      mk('DAG s=0', 4, dag, 0, true), mk('DAG s=3', 4, dag, 3, true),
      mk('hai chiều s=0', 3, [[0, 1], [1, 0], [1, 2]], 0, true), mk('hai chiều s=2', 3, [[0, 1], [1, 0], [1, 2]], 2, true),
      mk('cạnh lộn xộn vô hướng', 4, mess, 0, false), mk('cạnh lộn xộn có hướng', 4, mess, 0, true)
    ];
  }

  function generatedCases(rng) {
    const out = [];
    G.KINDS.forEach(function (kind) {
      const d = G.createInput({ size: 16, kind: kind }, rng);
      out.push({ name: kind + ' 16 vô hướng', input: G.makeInput(d, G.pickTarget(d, 'random', rng, {}), {}) });
    });
    ['sparse', 'dense', 'grid'].forEach(function (kind) {
      const d = G.createInput({ size: 16, kind: kind }, rng);
      out.push({ name: kind + ' 16 có hướng', input: G.makeInput(d, 0, { directed: true }) });
    });
    return out;
  }

  function inputs(rng, randomCases) {
    const list = handCases().concat(generatedCases(rng));
    for (let k = 1; k <= randomCases; k++) {
      const n = U.randomInt(rng, 1, 16);
      const edges = [];
      const tries = U.randomInt(rng, 0, 2 * n);
      for (let t = 0; t < tries; t++) {
        const u = U.randomInt(rng, 0, n - 1);
        const v = U.randomInt(rng, 0, n - 1);
        if (u !== v) edges.push([u, v]);
      }
      list.push(mk('ngẫu nhiên #' + k, n, edges, U.randomInt(rng, 0, n - 1), k % 2 === 0));
    }
    return list;
  }

  // ---------- Kiểm từng step ----------
  const FIELDS = { visit: ['v', 'from'], push: ['v', 'ds'], pop: ['v', 'ds'], edge: ['u', 'v'], done: [] };

  function hasArc(input, u, v) {
    return G.edgeIndex(input.edges, input.directed, u, v) >= 0;
  }

  function validateStep(step, input) {
    const allowed = FIELDS[step.type];
    if (!allowed) return 'type không hợp lệ.';
    const extra = Object.keys(step).filter(function (k) { return k !== 'type' && k !== 'line' && k !== 'msg' && allowed.indexOf(k) < 0; });
    if (extra.length) return step.type + ': trường thừa ' + extra.join(', ') + '.';
    const idx = function (x) { return Number.isInteger(x) && x >= 0 && x < input.n; };
    if (step.type === 'done') return null;
    if (step.type === 'visit') {
      if (!idx(step.v)) return 'visit: v ngoài [0, n-1].';
      if (step.from === null) return null;
      if (!idx(step.from) || step.from === step.v) return 'visit: from phải là null hoặc đỉnh khác v.';
      return hasArc(input, step.from, step.v) ? null : 'visit: không có cạnh từ from tới v.';
    }
    if (step.type === 'edge') {
      if (!idx(step.u) || !idx(step.v)) return 'edge: u hoặc v ngoài [0, n-1].';
      return hasArc(input, step.u, step.v) ? null : 'edge: cạnh không tồn tại.';
    }
    if (!idx(step.v)) return step.type + ': v ngoài [0, n-1].';
    return step.ds === 'queue' || step.ds === 'stack' ? null : step.type + ': ds phải là queue hoặc stack.';
  }

  // ---------- Kiểm trạng thái cuối (chung cho mọi thuật toán duyệt) ----------
  function checkStatic(input, s) {
    if (s.n !== input.n || s.directed !== input.directed || s.start !== input.start) return 'Trường tĩnh của state không khớp input.';
    if (!U.deepEqual(s.edges, input.edges) || !U.deepEqual(s.pos, input.pos)) return 'Cạnh hoặc vị trí đỉnh trong state bị đổi.';
    return null;
  }

  function checkTree(input, s) {
    for (let i = 1; i < s.order.length; i++) {
      const v = s.order[i];
      const p = s.parent[v];
      if (p < 0 || s.orderOf[p] < 0 || s.orderOf[p] >= s.orderOf[v]) return 'Cha của đỉnh ' + v + ' chưa được thăm trước nó.';
      if (!hasArc(input, p, v)) return 'Không có cạnh từ cha ' + p + ' tới đỉnh ' + v + '.';
      if (s.depth[v] !== s.depth[p] + 1) return 'Độ sâu của đỉnh ' + v + ' sai.';
    }
    return s.parent[input.start] === -1 && s.depth[input.start] === 0 ? null : 'Gốc phải có cha −1 và độ sâu 0.';
  }

  function verify(input, s) {
    if (s.done !== true) return 'Trạng thái chưa done.';
    if (s.fault !== null) return 'Bước không nhất quán: ' + s.fault;
    const bad = checkStatic(input, s);
    if (bad) return bad;
    const reach = G.reachable(input);
    const want = reach.filter(Boolean).length;
    if (s.order[0] !== input.start) return 'Đỉnh đầu tiên được thăm phải là đỉnh bắt đầu.';
    if (s.order.length !== want) return 'Số đỉnh đã thăm ' + s.order.length + ' khác số đỉnh tới được ' + want + '.';
    for (let i = 0; i < s.order.length; i++) {
      if (!reach[s.order[i]] || s.orderOf[s.order[i]] !== i) return 'Đỉnh ' + s.order[i] + ' được thăm sai (không tới được hoặc trùng).';
    }
    const tree = checkTree(input, s);
    if (tree) return tree;
    if (s.frontier.length !== 0) return 'Hàng đợi/ngăn xếp còn phần tử.';
    for (let k = 0; k < input.edges.length; k++) {
      if (s.examined[k] !== reach[input.edges[k][0]]) return 'Cạnh ' + input.edges[k].join('-') + ' xét sai (đã xét: ' + s.examined[k] + ').';
    }
    return null;
  }

  AS.graphTest = { inputs: inputs, validateStep: validateStep, verify: verify };
})(window.AlgoSim);
