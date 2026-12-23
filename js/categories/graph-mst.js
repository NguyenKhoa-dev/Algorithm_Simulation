/* State và luật applyStep cho bài toán cây khung nhỏ nhất của nhóm Đồ thị (AlgoSim.graphMst): Prim (hàng đợi ưu tiên) và Kruskal (tập đỉnh). */
(function (AS) {
  'use strict';

  const G = AS.graphData;
  const MST_TASKS = ['mst-prim', 'mst-kruskal'];

  function isMst(task) { return MST_TASKS.indexOf(task) >= 0; }

  // So sánh mục [w, u, v] theo thứ tự từ điển
  function cmp(a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; }

  // ---------- Khởi tạo và sao chép các trường thêm vào state ----------
  function initFields(input, task) {
    const m = input.edges.length;
    const weights = input.weights ? input.weights.slice() : Array(m).fill(1);
    const sorted = [];
    if (task === 'mst-kruskal') {
      for (let k = 0; k < m; k++) sorted.push(k);
      sorted.sort(function (a, b) { return cmp([weights[a]].concat(input.edges[a]), [weights[b]].concat(input.edges[b])); });
    }
    return { weights: weights, mst: [], rejected: [], totalWeight: 0, pq: [], sorted: sorted, cursor: 0 };
  }

  function cloneFields(s) {
    return {
      weights: s.weights.slice(), mst: s.mst.slice(), rejected: s.rejected.slice(), totalWeight: s.totalWeight,
      pq: s.pq.map(function (x) { return x.slice(); }), sorted: s.sorted.slice(), cursor: s.cursor
    };
  }

  function fault(s, text) { if (s.fault === null) s.fault = text; }

  // ---------- Prim ----------
  // Cạnh mst cuối còn một đầu chưa thăm (vừa accept, chờ visit đỉnh mới); trả đỉnh mới hoặc -1
  function pendingVertex(s) {
    if (s.mst.length === 0) return -1;
    const e = s.edges[s.mst[s.mst.length - 1]];
    if (s.orderOf[e[0]] < 0) return e[0];
    return s.orderOf[e[1]] < 0 ? e[1] : -1;
  }

  // Đầu mỗi step của Prim: kiểm luật "sau accept phải là visit đỉnh mới", gốc chỉ khi PQ rỗng
  function primGuard(s, step) {
    const pend = pendingVertex(s);
    if (pend >= 0 && step.type !== 'visit') fault(s, 'sau accept phải là visit đỉnh mới.');
    if (step.type !== 'visit') return;
    const from = step.from == null ? null : step.from;
    if (pend >= 0) {
      if (step.v !== pend || from === null || s.orderOf[from] < 0) fault(s, 'visit: phải là đỉnh mới của accept liền trước.');
    } else if (from !== null) fault(s, 'visit: đỉnh có cha chỉ được đứng ngay sau accept.');
    else if (s.pq.length > 0) fault(s, 'visit: gốc cây mới chỉ được mở khi hàng đợi ưu tiên rỗng.');
  }

  // Sau khi luật chung của visit/edge đã áp: Prim đặt current, chèn cạnh vào PQ
  function primAfter(s, step) {
    if (step.type === 'visit') s.current = step.v;
    if (step.type !== 'edge') return;
    const k = G.edgeIndex(s.edges, false, step.u, step.v);
    if (k < 0 || s.orderOf[step.v] >= 0) return;
    const item = [s.weights[k], step.u, step.v];
    let at = 0;
    while (at < s.pq.length && cmp(s.pq[at], item) < 0) at++;
    s.pq.splice(at, 0, item);
    s.maxFrontier = Math.max(s.maxFrontier, s.pq.length);
  }

  // ---------- Kruskal ----------
  function kruskalEdge(s, step) {
    s.activeEdge = [step.u, step.v];
    const k = G.edgeIndex(s.edges, false, step.u, step.v);
    if (s.cursor !== s.mst.length + s.rejected.length) fault(s, 'edge: cạnh trước chưa được nhận hoặc loại.');
    else if (s.mst.length === s.n - 1) fault(s, 'edge: đã đủ ' + (s.n - 1) + ' cạnh, không xét thêm.');
    else if (k < 0 || s.sorted[s.cursor] !== k) fault(s, 'edge: không phải cạnh kế tiếp trong danh sách đã sắp.');
    s.cursor++;
    if (k >= 0) s.examined[k] = true;
  }

  function sameSet(s, u, v) { return s.comp[u] === s.comp[v] && s.comp[u] !== 0; }

  // Hợp nhãn tập khi nhận cạnh u – v: giữ nhãn nhỏ hơn
  function mergeLabels(s, u, v) {
    const cu = s.comp[u];
    const cv = s.comp[v];
    if (cu === 0 && cv === 0) { s.compCount++; s.comp[u] = s.comp[v] = s.compCount; return; }
    if (cu === 0) { s.comp[u] = cv; return; }
    if (cv === 0) { s.comp[v] = cu; return; }
    if (cu === cv) return;
    const lo = Math.min(cu, cv);
    const hi = Math.max(cu, cv);
    s.comp = s.comp.map(function (c) { return c === hi ? lo : c; });
  }

  // ---------- accept / reject chung ----------
  function decide(s, step, prev) {
    const accept = step.type === 'accept';
    const label = step.type + ': ';
    s.activeEdge = [step.u, step.v];
    const k = G.edgeIndex(s.edges, false, step.u, step.v);
    if (!isMst(s.task)) fault(s, label + 'không dùng cho bài toán này.');
    else if (k < 0) fault(s, label + 'cạnh ' + step.u + ' – ' + step.v + ' không tồn tại.');
    else if (s.weights[k] !== step.w) fault(s, label + 'trọng số ' + step.w + ' khác trọng số cạnh ' + s.weights[k] + '.');
    else if (s.mst.indexOf(k) >= 0 || s.rejected.indexOf(k) >= 0) fault(s, label + 'cạnh ' + step.u + ' – ' + step.v + ' đã được quyết định.');
    if (s.task === 'mst-prim') popPq(s, step, accept);
    if (s.task === 'mst-kruskal') {
      if (!prev || prev[0] !== step.u || prev[1] !== step.v) fault(s, label + 'không đứng ngay sau edge ' + step.u + ', ' + step.v + '.');
      if (accept === sameSet(s, step.u, step.v)) fault(s, label + (accept ? 'hai đầu đã cùng tập.' : 'hai đầu khác tập.'));
      if (accept) mergeLabels(s, step.u, step.v);
    }
    if (k < 0) return;
    if (accept) { s.mst.push(k); s.totalWeight += step.w; } else s.rejected.push(k);
  }

  function popPq(s, step, accept) {
    const head = s.pq[0];
    if (!head || head[0] !== step.w || head[1] !== step.u || head[2] !== step.v) {
      fault(s, step.type + ': không phải cạnh nhỏ nhất của hàng đợi ưu tiên.');
    }
    s.pq.shift();
    s.current = null;
    if (s.orderOf[step.u] < 0) fault(s, step.type + ': đỉnh ' + step.u + ' chưa trong cây.');
    if (accept && s.orderOf[step.v] >= 0) fault(s, 'accept: đỉnh ' + step.v + ' đã trong cây.');
    if (!accept && s.orderOf[step.v] < 0) fault(s, 'reject: đỉnh ' + step.v + ' chưa trong cây.');
  }

  // Trả true nếu step đã được xử lý trọn vẹn ở đây; false: để luật chung của nhóm xử lý (rồi gọi after)
  function apply(s, step, prev) {
    if (s.task === 'mst-prim') primGuard(s, step);
    if (step.type === 'accept' || step.type === 'reject') { decide(s, step, prev); return true; }
    if (!isMst(s.task)) return false;
    if (step.type === 'push' || step.type === 'pop' || step.type === 'cycle') {
      fault(s, step.type + ': không dùng cho bài toán này.');
      return true;
    }
    if (s.task === 'mst-kruskal') {
      if (step.type === 'visit') { fault(s, 'visit: không dùng cho Kruskal.'); return true; }
      if (step.type === 'edge') { kruskalEdge(s, step); return true; }
      return false;
    }
    return false;
  }

  // Sau luật chung của visit/edge (chỉ Prim)
  function after(s, step) { if (s.task === 'mst-prim') primAfter(s, step); }

  AS.graphMst = { isMst: isMst, initFields: initFields, cloneFields: cloneFields, apply: apply, after: after };
})(window.AlgoSim);
