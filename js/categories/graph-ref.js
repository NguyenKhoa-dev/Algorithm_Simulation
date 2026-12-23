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

  // ---------- Cây khung nhỏ nhất (vô hướng; weights thiếu thì mọi cạnh nặng 1) ----------
  const weightAt = function (input, k) { return input.weights ? input.weights[k] : 1; };

  // Prim lazy: vòng ngoài 0..n−1, PQ thứ tự (w, u, v), kề tăng dần.
  // accepted/rejected: chỉ số cạnh theo thứ tự quyết định; maxPq: số mục PQ lớn nhất
  function prim(input) {
    const adj = G.neighbors(input);
    const inTree = Array(input.n).fill(false);
    const out = { order: [], parent: Array(input.n).fill(-1), accepted: [], rejected: [], maxPq: 0 };
    const pq = [];
    const add = function (u) {
      adj[u].forEach(function (v) {
        if (inTree[v]) return;
        pq.push([weightAt(input, G.edgeIndex(input.edges, false, u, v)), u, v]);
        out.maxPq = Math.max(out.maxPq, pq.length);
      });
      pq.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; });
    };
    for (let x = 0; x < input.n; x++) {
      if (inTree[x]) continue;
      inTree[x] = true;
      out.order.push(x);
      add(x);
      while (pq.length) {
        const top = pq.shift();
        const k = G.edgeIndex(input.edges, false, top[1], top[2]);
        if (inTree[top[2]]) { out.rejected.push(k); continue; }
        out.accepted.push(k);
        inTree[top[2]] = true;
        out.order.push(top[2]);
        out.parent[top[2]] = top[1];
        add(top[2]);
      }
    }
    return out;
  }

  // Union-find tối giản (nén đường đi); trả hàm find và union
  function dsu(n) {
    const root = [];
    for (let v = 0; v < n; v++) root.push(v);
    const find = function (x) { while (root[x] !== x) { root[x] = root[root[x]]; x = root[x]; } return x; };
    return { find: find, union: function (a, b) { root[find(a)] = find(b); } };
  }

  // Kruskal: sắp (w, u, v), dừng khi đủ n − 1 cạnh. examined = chỉ số cạnh đã xét theo thứ tự
  function kruskal(input) {
    const key = function (k) { return [weightAt(input, k), input.edges[k][0], input.edges[k][1]]; };
    const idx = input.edges.map(function (_, k) { return k; }).sort(function (a, b) {
      const x = key(a); const y = key(b);
      return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
    });
    const set = dsu(input.n);
    const out = { accepted: [], rejected: [], examined: [] };
    for (let p = 0; p < idx.length && out.accepted.length < input.n - 1; p++) {
      const e = input.edges[idx[p]];
      out.examined.push(idx[p]);
      if (set.find(e[0]) === set.find(e[1])) { out.rejected.push(idx[p]); continue; }
      set.union(e[0], e[1]);
      out.accepted.push(idx[p]);
    }
    return out;
  }

  // Tổng trọng số rừng khung nhỏ nhất: Prim kiểu mảng O(V²) trên từng thành phần
  function msfWeight(input) {
    const n = input.n;
    const w = [];
    for (let v = 0; v < n; v++) w.push(Array(n).fill(0));
    input.edges.forEach(function (e, k) { w[e[0]][e[1]] = w[e[1]][e[0]] = weightAt(input, k); });
    const done = Array(n).fill(false);
    let total = 0;
    for (let x = 0; x < n; x++) {
      if (done[x]) continue;
      const best = Array(n).fill(Infinity);
      best[x] = 0;
      for (;;) {
        let u = -1;
        for (let v = 0; v < n; v++) if (!done[v] && best[v] < Infinity && (u < 0 || best[v] < best[u])) u = v;
        if (u < 0) break;
        done[u] = true;
        total += best[u];
        for (let v = 0; v < n; v++) if (!done[v] && w[u][v] > 0 && w[u][v] < best[v]) best[v] = w[u][v];
      }
    }
    return total;
  }

  // Trọng số lớn nhất trên đường nối a → b trong rừng (danh sách cạnh idx); -1 nếu không nối được
  function pathMax(input, idx, a, b) {
    const seen = Array(input.n).fill(-1);
    seen[a] = 0;
    const stack = [a];
    while (stack.length) {
      const u = stack.pop();
      idx.forEach(function (k) {
        const e = input.edges[k];
        const v = e[0] === u ? e[1] : e[1] === u ? e[0] : -1;
        if (v >= 0 && seen[v] < 0) { seen[v] = Math.max(seen[u], weightAt(input, k)); stack.push(v); }
      });
    }
    return seen[b];
  }

  // Chứng nhận rừng khung nhỏ nhất: null hoặc mô tả lỗi (không dựa vào thuật toán nào)
  function mstCertificate(input, idx) {
    if (!Array.isArray(idx)) return 'tập cạnh cây khung không phải mảng';
    const set = dsu(input.n);
    const used = {};
    for (let i = 0; i < idx.length; i++) {
      const k = idx[i];
      if (!Number.isInteger(k) || k < 0 || k >= input.edges.length) return 'chỉ số cạnh ' + k + ' không hợp lệ';
      if (used[k]) return 'cạnh ' + input.edges[k].join('-') + ' xuất hiện hai lần';
      used[k] = true;
      const e = input.edges[k];
      if (set.find(e[0]) === set.find(e[1])) return 'cạnh ' + e.join('-') + ' tạo chu trình trong cây khung';
      set.union(e[0], e[1]);
    }
    const want = input.n - componentCount(input);
    if (idx.length !== want) return 'cây khung có ' + idx.length + ' cạnh, phải có ' + want;
    for (let k = 0; k < input.edges.length; k++) {
      if (used[k]) continue;
      const e = input.edges[k];
      if (weightAt(input, k) < pathMax(input, idx, e[0], e[1])) return 'cạnh ' + e.join('-') + ' nhẹ hơn một cạnh trên đường nối hai đầu nó trong cây (cây không nhỏ nhất)';
    }
    const total = idx.reduce(function (t, k) { return t + weightAt(input, k); }, 0);
    return total === msfWeight(input) ? null : 'tổng trọng số ' + total + ' khác ' + msfWeight(input);
  }

  AS.graphRef = {
    forest: forest, kahn: kahn, isTopoOrder: isTopoOrder, componentCount: componentCount,
    hasCycle: hasCycle, isBipartite: isBipartite, cycleCertificate: cycleCertificate,
    prim: prim, kruskal: kruskal, msfWeight: msfWeight, mstCertificate: mstCertificate
  };
})(window.AlgoSim);
