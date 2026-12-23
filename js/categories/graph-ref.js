/* Tham chiếu độc lập cho nhóm Đồ thị (AlgoSim.graphRef): rừng BFS/DFS, Kahn, kiểm tra thứ tự tô-pô, chu trình, hai phía.
   Chỉ dùng cho verify/kiểm thử; không dùng chung code với các generator thuật toán. */
(function (AS) {
  'use strict';

  const G = AS.graphData;

  // Rừng duyệt toàn đồ thị (vòng ngoài 0..n−1, kề tăng dần, không dừng sớm).
  // order: thứ tự thăm; parent (−1 = gốc); comp: nhãn cây 1..; popped: thứ tự xong (BFS: lấy khỏi hàng đợi; DFS: hậu thứ tự)
  function forest(input, kind) {
    const n = input.n;
    const adj = G.neighbors(input);
    const seen = Array(n).fill(false);
    const out = { order: [], parent: Array(n).fill(-1), comp: Array(n).fill(0), popped: [] };
    let label = 0;
    function mark(v, from) {
      seen[v] = true;
      out.order.push(v);
      out.parent[v] = from;
      out.comp[v] = label;
    }
    function dfs(u) {
      adj[u].forEach(function (v) { if (!seen[v]) { mark(v, u); dfs(v); } });
      out.popped.push(u);
    }
    for (let x = 0; x < n; x++) {
      if (seen[x]) continue;
      label++;
      mark(x, -1);
      if (kind === 'dfs') { dfs(x); continue; }
      const q = [x];
      for (let h = 0; h < q.length; h++) {
        adj[q[h]].forEach(function (v) { if (!seen[v]) { mark(v, q[h]); q.push(v); } });
        out.popped.push(q[h]);
      }
    }
    return out;
  }

  // Kahn: hàng đợi FIFO, nguồn tăng dần, kề tăng dần (chỉ có hướng). popped = thứ tự xuất
  function kahn(input) {
    const adj = G.neighbors(input);
    const indeg = Array(input.n).fill(0);
    input.edges.forEach(function (e) { indeg[e[1]]++; });
    const q = [];
    for (let v = 0; v < input.n; v++) if (indeg[v] === 0) q.push(v);
    for (let h = 0; h < q.length; h++) {
      adj[q[h]].forEach(function (v) { if (--indeg[v] === 0) q.push(v); });
    }
    return { popped: q };
  }

  // list là hoán vị của mọi đỉnh và mọi cạnh u → v có u đứng trước v
  function isTopoOrder(input, list) {
    if (list.length !== input.n) return false;
    const pos = Array(input.n).fill(-1);
    for (let i = 0; i < list.length; i++) {
      if (!(list[i] >= 0 && list[i] < input.n) || pos[list[i]] >= 0) return false;
      pos[list[i]] = i;
    }
    return input.edges.every(function (e) { return pos[e[0]] < pos[e[1]]; });
  }

  // Số thành phần liên thông (bỏ qua chiều cạnh) bằng union-find
  function componentCount(input) {
    const root = [];
    for (let v = 0; v < input.n; v++) root.push(v);
    const find = function (x) { while (root[x] !== x) { root[x] = root[root[x]]; x = root[x]; } return x; };
    let count = input.n;
    input.edges.forEach(function (e) {
      const a = find(e[0]);
      const b = find(e[1]);
      if (a !== b) { root[a] = b; count--; }
    });
    return count;
  }

  // Vô hướng: m > n − số thành phần; có hướng: Kahn không xuất đủ n đỉnh
  function hasCycle(input) {
    if (input.directed) return kahn(input).popped.length < input.n;
    return input.edges.length > input.n - componentCount(input);
  }

  // Tô hai màu bằng DFS lặp (bỏ qua chiều cạnh)
  function isBipartite(input) {
    const adj = [];
    for (let v = 0; v < input.n; v++) adj.push([]);
    input.edges.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });
    const color = Array(input.n).fill(-1);
    for (let x = 0; x < input.n; x++) {
      if (color[x] >= 0) continue;
      color[x] = 0;
      const st = [x];
      while (st.length) {
        const u = st.pop();
        for (let i = 0; i < adj[u].length; i++) {
          const v = adj[u][i];
          if (color[v] < 0) { color[v] = 1 - color[u]; st.push(v); } else if (color[v] === color[u]) return false;
        }
      }
    }
    return true;
  }

  // Chu trình nodes: đỉnh khác nhau, đủ dài (có hướng ≥ 2, vô hướng ≥ 3), mọi cặp liên tiếp và cặp đóng là cạnh đúng chiều
  function cycleCertificate(input, nodes) {
    if (!Array.isArray(nodes)) return 'chu trình không phải mảng';
    const min = input.directed ? 2 : 3;
    if (nodes.length < min) return 'chu trình quá ngắn (' + nodes.length + ' đỉnh)';
    if (nodes.some(function (v, i) { return nodes.indexOf(v) !== i; })) return 'chu trình lặp đỉnh';
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const b = nodes[(i + 1) % nodes.length];
      if (G.edgeIndex(input.edges, input.directed, a, b) < 0) return 'không có cạnh ' + a + (input.directed ? ' → ' : ' – ') + b;
    }
    return null;
  }

  AS.graphRef = {
    forest: forest, kahn: kahn, isTopoOrder: isTopoOrder,
    hasCycle: hasCycle, isBipartite: isBipartite, cycleCertificate: cycleCertificate
  };
})(window.AlgoSim);
