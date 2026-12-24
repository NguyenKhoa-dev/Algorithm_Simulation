/* Tham chiếu độc lập cho nhóm Tìm đường (AlgoSim.gridRef): ô tới được, chi phí/số bước nhỏ nhất, mô phỏng tập mở.
   Không dùng chung mã với thuật toán (tự dựng ô kề, tự chọn bản ghi nhỏ nhất bằng quét tuyến tính). */
(function (AS) {
  'use strict';

  const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]];

  // Danh sách ô kề đi được của k theo thứ tự trên, phải, dưới, trái
  function around(g, k) {
    const r = Math.floor(k / g.cols);
    const c = k % g.cols;
    const out = [];
    MOVES.forEach(function (m) {
      const rr = r + m[0];
      const cc = c + m[1];
      if (rr >= 0 && rr < g.rows && cc >= 0 && cc < g.cols && g.cost[rr * g.cols + cc] > 0) out.push(rr * g.cols + cc);
    });
    return out;
  }

  // Mảng bool: ô nào tới được từ S
  function reachable(g) {
    const seen = new Array(g.rows * g.cols).fill(false);
    const stack = [g.start];
    seen[g.start] = true;
    while (stack.length) {
      const u = stack.pop();
      around(g, u).forEach(function (v) { if (!seen[v]) { seen[v] = true; stack.push(v); } });
    }
    return seen;
  }

  // Số bước ít nhất từ S tới E (bỏ qua chi phí); -1 nếu không có đường
  function minMoves(g) {
    const dist = new Array(g.rows * g.cols).fill(-1);
    const q = [g.start];
    dist[g.start] = 0;
    for (let h = 0; h < q.length; h++) {
      around(g, q[h]).forEach(function (v) { if (dist[v] < 0) { dist[v] = dist[q[h]] + 1; q.push(v); } });
    }
    return dist[g.goal];
  }

  // Chi phí nhỏ nhất từ S tới E (cộng cost của các ô đi vào); -1 nếu không có đường. Dùng các thùng theo khoảng cách
  function minCost(g) {
    const n = g.rows * g.cols;
    const dist = new Array(n).fill(-1);
    const buckets = [[g.start]];
    dist[g.start] = 0;
    const done = new Array(n).fill(false);
    for (let d = 0; d < buckets.length; d++) {
      const list = buckets[d] || [];
      for (let i = 0; i < list.length; i++) {
        const u = list[i];
        if (done[u] || dist[u] !== d) continue;
        done[u] = true;
        if (u === g.goal) return d;
        around(g, u).forEach(function (v) {
          const nd = d + g.cost[v];
          if (dist[v] < 0 || nd < dist[v]) { dist[v] = nd; (buckets[nd] = buckets[nd] || []).push(v); }
        });
      }
    }
    return -1;
  }

  function heuristic(g, v) {
    return Math.abs(Math.floor(v / g.cols) - Math.floor(g.goal / g.cols)) + Math.abs(v % g.cols - g.goal % g.cols);
  }

  // Mô phỏng tập mở theo quy ước: khóa (f tăng, g giảm, seq tăng); dừng khi lấy E ra.
  // Luật mở ô suy từ priority: 'g'/'g+h' khi cải thiện g; 'h' khi ô chưa thăm; 'lifo' khi ô chưa duyệt.
  // o = { priority: 'g' | 'g+h' | 'h' | 'lifo', weighted }; 'lifo' lấy bản ghi seq lớn nhất
  function search(g, o) {
    const n = g.rows * g.cols;
    const status = new Array(n).fill(0);
    const gv = new Array(n).fill(-1);
    const parent = new Array(n).fill(-1);
    const keyOf = function (v, gg) { return o.priority === 'h' ? heuristic(g, v) : o.priority === 'g+h' ? gg + heuristic(g, v) : gg; };
    const recs = [[keyOf(g.start, 0), 0, 0, g.start]];
    const res = { order: [], opens: 1, checks: 0, skips: 0, path: [], cost: -1, outcome: 'notFound' };
    status[g.start] = 1;
    gv[g.start] = 0;
    while (recs.length) {
      let best = 0;
      for (let i = 1; i < recs.length; i++) {
        const a = recs[i];
        const b = recs[best];
        const better = o.priority === 'lifo' ? a[2] > b[2] : (a[0] - b[0] || b[1] - a[1] || a[2] - b[2]) < 0;
        if (better) best = i;
      }
      const u = recs.splice(best, 1)[0][3];
      if (status[u] === 2) { res.skips++; continue; }
      status[u] = 2;
      res.order.push(u);
      if (u === g.goal) { res.outcome = 'found'; break; }
      around(g, u).forEach(function (v) {
        res.checks++;
        if (status[v] === 2) return;
        const ng = gv[u] + (o.weighted ? g.cost[v] : 1);
        if (o.priority === 'h' ? status[v] !== 0 : o.priority !== 'lifo' && gv[v] !== -1 && ng >= gv[v]) return;
        gv[v] = ng;
        parent[v] = u;
        status[v] = 1;
        recs.push([keyOf(v, ng), ng, res.opens++, v]);
      });
    }
    if (res.outcome === 'found') {
      res.cost = gv[g.goal];
      for (let x = g.goal; x !== -1; x = parent[x]) res.path.push(x);
    }
    return res;
  }

  AS.gridRef = { reachable: reachable, minMoves: minMoves, minCost: minCost, search: search };
})(window.AlgoSim);
