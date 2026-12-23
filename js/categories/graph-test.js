/* Móc kiểm thử nhóm Đồ thị (AlgoSim.graphTest): sinh ca, kiểm từng step, kiểm trạng thái cuối. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const G = AS.graphData;

  function inputs(rng, randomCases) { return AS.graphCases.all(rng, randomCases); }

  // ---------- Kiểm từng step ----------
  const FIELDS = { visit: ['v', 'from'], push: ['v', 'ds'], pop: ['v', 'ds'], edge: ['u', 'v'], cycle: ['u', 'v'], accept: ['u', 'v', 'w'], reject: ['u', 'v', 'w'], done: [] };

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
    if (step.type === 'accept' || step.type === 'reject') {
      if (!idx(step.u) || !idx(step.v)) return step.type + ': u hoặc v ngoài [0, n-1].';
      if (!hasArc(input, step.u, step.v)) return step.type + ': cạnh không tồn tại.';
      return step.w === G.weightOf(input, step.u, step.v) ? null : step.type + ': w phải bằng trọng số của cạnh.';
    }
    if (step.type === 'edge' || step.type === 'cycle') {
      if (!idx(step.u) || !idx(step.v)) return step.type + ': u hoặc v ngoài [0, n-1].';
      return hasArc(input, step.u, step.v) ? null : step.type + ': cạnh không tồn tại.';
    }
    if (!idx(step.v)) return step.type + ': v ngoài [0, n-1].';
    return step.ds === 'queue' || step.ds === 'stack' ? null : step.type + ': ds phải là queue hoặc stack.';
  }

  // ---------- Kiểm trạng thái cuối (chung cho mọi thuật toán duyệt) ----------
  function checkStatic(input, s) {
    if (s.n !== input.n || s.directed !== input.directed || s.start !== input.start) return 'Trường tĩnh của state không khớp input.';
    if (!U.deepEqual(s.edges, input.edges) || !U.deepEqual(s.pos, input.pos)) return 'Cạnh hoặc vị trí đỉnh trong state bị đổi.';
    if (!U.deepEqual(s.weights, input.weights || input.edges.map(function () { return 1; }))) return 'Trọng số trong state bị đổi.';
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

  // Cây cha nhiều gốc: thứ tự thăm không trùng, cha thăm trước con, có cạnh cha – con, độ sâu đúng
  function checkParents(input, s) {
    for (let i = 0; i < s.order.length; i++) {
      const v = s.order[i];
      if (s.orderOf[v] !== i) return 'Đỉnh ' + v + ' bị thăm trùng.';
      const p = s.parent[v];
      if (p < 0) {
        if (s.depth[v] !== 0) return 'Gốc ' + v + ' phải có độ sâu 0.';
      } else if (s.orderOf[p] < 0 || s.orderOf[p] >= i || !hasArc(input, p, v) || s.depth[v] !== s.depth[p] + 1) {
        return 'Cây cha sai ở đỉnh ' + v + '.';
      }
    }
    return null;
  }

  // Trạng thái cuối của đồ thị đã duyệt (nhiều gốc): cây cha, hàng đợi/ngăn xếp, cạnh đã xét, chứng nhận chu trình
  function verifyWhole(input, s) {
    if (s.done !== true) return 'Trạng thái chưa done.';
    if (s.fault !== null) return 'Bước không nhất quán: ' + s.fault;
    const bad = checkStatic(input, s);
    if (bad) return bad;
    const parents = checkParents(input, s);
    if (parents) return parents;
    const seen = function (v) { return s.orderOf[v] >= 0; };
    const tail = function (e) { return input.directed ? seen(e[0]) : seen(e[0]) || seen(e[1]); };
    for (let k = 0; k < input.edges.length; k++) {
      if (s.examined[k] && !tail(input.edges[k])) return 'Cạnh ' + input.edges[k].join('-') + ' được xét từ đỉnh chưa thăm.';
    }
    if (s.cycle !== null) {
      const err = AS.graphRef.cycleCertificate(input, s.cycle.nodes);
      return err ? 'Chu trình báo ra không hợp lệ: ' + err : null;
    }
    if (s.frontier.length !== 0) return 'Hàng đợi/ngăn xếp còn phần tử mà không có chu trình.';
    if (s.popped.length !== s.order.length || s.popped.slice().sort(function (a, b) { return a - b; }).join() !== s.order.slice().sort(function (a, b) { return a - b; }).join()) {
      return 'Tập đỉnh đã lấy ra khác tập đỉnh đã thăm.';
    }
    for (let k = 0; k < input.edges.length; k++) {
      if (tail(input.edges[k]) && !s.examined[k]) return 'Cạnh ' + input.edges[k].join('-') + ' của đỉnh đã thăm chưa được xét.';
    }
    if (s.task !== 'topo-kahn' && s.order.length !== input.n) return 'Chỉ thăm ' + s.order.length + '/' + input.n + ' đỉnh.';
    return null;
  }

  // ---------- Bài toán cây khung ----------
  function sameList(a, b) { return a.join() === b.join(); }

  function verifyPrimState(input, s) {
    if (s.pq.length !== 0 || s.order.length !== input.n) return 'Prim: hàng đợi ưu tiên phải rỗng và thăm đủ ' + input.n + ' đỉnh.';
    const parents = checkParents(input, s);
    if (parents) return parents;
    if (!s.examined.every(Boolean)) return 'Prim: còn cạnh chưa được xét.';
    const viaParent = [];
    for (let v = 0; v < input.n; v++) if (s.parent[v] >= 0) viaParent.push(G.edgeIndex(input.edges, false, s.parent[v], v));
    const byNum = function (a, b) { return a - b; };
    return sameList(viaParent.sort(byNum), s.mst.slice().sort(byNum)) ? null : 'Prim: cạnh cha – con khác tập cạnh đã nhận.';
  }

  function verifyKruskalState(input, s) {
    const m = input.edges.length;
    if (s.order.length !== 0) return 'Kruskal: không được thăm đỉnh.';
    if (s.cursor !== s.mst.length + s.rejected.length) return 'Kruskal: con trỏ cạnh khác số cạnh đã quyết định.';
    if (s.cursor !== m && s.mst.length !== input.n - 1) return 'Kruskal: dừng khi chưa hết cạnh và chưa đủ n − 1 cạnh.';
    const done = s.sorted.slice(0, s.cursor);
    for (let k = 0; k < m; k++) {
      if (s.examined[k] !== (done.indexOf(k) >= 0)) return 'Kruskal: cạnh ' + input.edges[k].join('-') + ' xét sai (đã xét: ' + s.examined[k] + ').';
    }
    return null;
  }

  function verifyMst(input, s) {
    if (s.done !== true) return 'Trạng thái chưa done.';
    if (s.fault !== null) return 'Bước không nhất quán: ' + s.fault;
    const bad = checkStatic(input, s);
    if (bad) return bad;
    if (s.frontier.length !== 0 || s.cycle !== null) return 'Bài toán cây khung không dùng hàng đợi/ngăn xếp hay chu trình.';
    const sum = s.mst.reduce(function (t, k) { return t + s.weights[k]; }, 0);
    if (s.totalWeight !== sum) return 'Tổng trọng số ' + s.totalWeight + ' khác tổng các cạnh đã nhận ' + sum + '.';
    const cert = AS.graphRef.mstCertificate(input, s.mst);
    if (cert) return 'Cây khung không hợp lệ: ' + cert;
    return s.task === 'mst-prim' ? verifyPrimState(input, s) : verifyKruskalState(input, s);
  }

  function verify(input, s) {
    if (AS.graphMst.isMst(s.task)) return verifyMst(input, s);
    if (s.wholeGraph) return verifyWhole(input, s);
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
