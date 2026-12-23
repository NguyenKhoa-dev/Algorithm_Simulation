/* Dữ liệu đồ thị dùng chung (AlgoSim.graphData): nhập tay, chuẩn hóa cạnh, danh sách kề, duyệt tham chiếu; sinh đồ thị nằm ở graph-gen.js. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const GEN = AS.graphGen;
  const MAX_N = GEN.MAX_N;
  const MAX_ITEMS = 300;
  const circleLayout = GEN.circleLayout;

  // ---------- Nhập tay danh sách cạnh ----------
  const MSG_EMPTY = 'Vui lòng nhập danh sách cạnh, ví dụ: 0-1, 1-2, 2-3.';

  // Kiểm một mục đã chuẩn hóa; trả { ok, error } hoặc { ok, nums }
  function parseItem(t) {
    if (!/^\d+-\d+$/.test(t) && !/^\d+$/.test(t)) {
      return { ok: false, error: 'Mục "' + t + '" không hợp lệ: dùng dạng u-v (vd 0-1) hoặc một số đỉnh đơn lẻ.' };
    }
    const nums = t.split('-').map(Number);
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] > MAX_N - 1) {
        return { ok: false, error: 'Đỉnh "' + t.split('-')[i] + '" vượt giới hạn: chỉ dùng đỉnh từ 0 đến 15 (tối đa 16 đỉnh).' };
      }
    }
    if (nums.length === 2 && nums[0] === nums[1]) {
      return { ok: false, error: 'Cạnh "' + t + '" không hợp lệ: không hỗ trợ khuyên (cạnh nối một đỉnh với chính nó).' };
    }
    return { ok: true, nums: nums };
  }

  // Các câu ghi chú sau khi đã dựng danh sách cạnh
  function buildNote(edges, dups, used, n) {
    const notes = [];
    if (dups > 0) notes.push('Đã bỏ ' + dups + ' cạnh trùng lặp.');
    const both = edges.filter(function (e) {
      return edges.some(function (f) { return f[0] === e[1] && f[1] === e[0]; });
    })[0];
    if (both) {
      notes.push('Có cặp cạnh hai chiều (vd ' + both[0] + '-' + both[1] + ' và ' + both[1] + '-' + both[0] +
        '): khi vô hướng, hai cạnh được gộp làm một.');
    }
    const lone = [];
    for (let v = 0; v < n; v++) if (!used[v]) lone.push(v);
    if (lone.length) notes.push('Đỉnh ' + lone.join(', ') + ' không có cạnh nào (đỉnh cô lập).');
    return notes.join(' ');
  }

  function parseInput(text) {
    const trimmed = String(text).trim();
    if (trimmed === '') return { ok: false, error: MSG_EMPTY };
    const items = trimmed.replace(/\s*(->|-)\s*/g, '-').split(/[\s,;]+/).filter(function (t) { return t !== ''; });
    if (items.length > MAX_ITEMS) return { ok: false, error: 'Tối đa ' + MAX_ITEMS + ' mục (bạn đã nhập ' + items.length + ').' };
    const edges = [];
    const seen = {};
    const used = {};
    let dups = 0;
    let maxV = -1;
    for (let i = 0; i < items.length; i++) {
      const r = parseItem(items[i]);
      if (!r.ok) return r;
      r.nums.forEach(function (x) { used[x] = true; maxV = Math.max(maxV, x); });
      if (r.nums.length === 1) continue;
      const key = r.nums[0] + '-' + r.nums[1];
      if (seen[key]) { dups++; continue; }
      seen[key] = true;
      edges.push(r.nums);
    }
    const n = maxV + 1;
    const value = { n: n, edges: edges, pos: circleLayout(n), layout: 'circle' };
    const note = buildNote(edges, dups, used, n);
    return note ? { ok: true, value: value, note: note } : { ok: true, value: value };
  }

  // ---------- Đỉnh bắt đầu ----------
  function parseTarget(text, data) {
    const t = String(text).trim();
    if (t === '') return { ok: false, error: 'Vui lòng nhập đỉnh bắt đầu.' };
    if (!/^\d+$/.test(t)) return { ok: false, error: 'Đỉnh "' + t + '" không hợp lệ: chỉ chấp nhận số nguyên không âm.' };
    if (data && Number(t) >= data.n) {
      return { ok: false, error: 'Đỉnh "' + t + '" không tồn tại: đồ thị có ' + data.n + ' đỉnh (0–' + (data.n - 1) + ').' };
    }
    return { ok: true, value: Number(t) };
  }

  // 'first' → 0; 'random' → đỉnh có bậc (ra) ≥ 1 nếu có, không thì bất kỳ
  function pickTarget(data, mode, rng, options) {
    rng = rng || Math.random;
    if (mode === 'first') return 0;
    const directed = !!(options && options.directed);
    const deg = Array(data.n).fill(0);
    data.edges.forEach(function (e) { deg[e[0]]++; if (!directed) deg[e[1]]++; });
    let cands = [];
    for (let v = 0; v < data.n; v++) if (deg[v] >= 1) cands.push(v);
    if (cands.length === 0) for (let v = 0; v < data.n; v++) cands.push(v);
    return cands[U.randomInt(rng, 0, cands.length - 1)];
  }

  // ---------- Chuẩn hóa, input, danh sách kề ----------
  // Có hướng: bỏ trùng cặp có thứ tự; vô hướng: [min, max] rồi bỏ trùng; sắp tăng theo (u, v)
  function normalize(edges, directed) {
    const seen = {};
    const out = [];
    edges.forEach(function (e) {
      const u = directed ? e[0] : Math.min(e[0], e[1]);
      const v = directed ? e[1] : Math.max(e[0], e[1]);
      if (!seen[u + '-' + v]) { seen[u + '-' + v] = true; out.push([u, v]); }
    });
    return out.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  }

  function makeInput(data, start, options) {
    const directed = !!(options && options.directed);
    return {
      n: data.n, edges: normalize(data.edges, directed), directed: directed, start: start,
      pos: data.pos.map(function (p) { return p.slice(); }), layout: data.layout
    };
  }

  function edgeIndex(edges, directed, u, v) {
    const a = directed ? u : Math.min(u, v);
    const b = directed ? v : Math.max(u, v);
    for (let k = 0; k < edges.length; k++) if (edges[k][0] === a && edges[k][1] === b) return k;
    return -1;
  }

  // Danh sách kề (mỗi danh sách tăng dần)
  function neighbors(input) {
    const adj = [];
    for (let k = 0; k < input.n; k++) adj.push([]);
    input.edges.forEach(function (e) {
      adj[e[0]].push(e[1]);
      if (!input.directed) adj[e[1]].push(e[0]);
    });
    adj.forEach(function (a) { a.sort(function (x, y) { return x - y; }); });
    return adj;
  }

  // Duyệt tham chiếu từ input.start: { order, parent } (parent = -1 cho gốc và đỉnh chưa thăm)
  function traverse(input, kind) {
    const adj = neighbors(input);
    const seen = Array(input.n).fill(false);
    const parent = Array(input.n).fill(-1);
    const order = [];
    function visit(v, from) { seen[v] = true; parent[v] = from; order.push(v); }
    if (kind === 'dfs') {
      (function dfs(u) {
        visit(u, parent[u]);
        adj[u].forEach(function (v) { if (!seen[v]) { parent[v] = u; dfs(v); } });
      })(input.start);
    } else {
      visit(input.start, -1);
      for (let h = 0; h < order.length; h++) {
        adj[order[h]].forEach(function (v) { if (!seen[v]) visit(v, order[h]); });
      }
    }
    return { order: order, parent: parent };
  }

  // Mảng boolean: đỉnh nào tới được từ input.start
  function reachable(input) {
    const seen = Array(input.n).fill(false);
    traverse(input, 'bfs').order.forEach(function (v) { seen[v] = true; });
    return seen;
  }

  // Chu trình khép bởi cạnh u → v trên cây cha: đi từ v lên tổ tiên chung gần nhất L, rồi xuống u.
  // Trả về [v, …, L, …, u] hoặc null nếu hai đỉnh không cùng cây
  function cycleNodes(parent, u, v) {
    const chain = function (x) { const c = []; for (; x >= 0; x = parent[x]) c.push(x); return c; };
    const a = chain(u);
    const b = chain(v);
    for (let i = 0; i < b.length; i++) {
      const at = a.indexOf(b[i]);
      if (at >= 0) return b.slice(0, i + 1).concat(a.slice(0, at).reverse());
    }
    return null;
  }

  AS.graphData = {
    MIN_N: GEN.MIN_N, MAX_N: MAX_N, KINDS: GEN.KINDS,
    createInput: GEN.createInput, parseInput: parseInput, parseTarget: parseTarget, pickTarget: pickTarget,
    circleLayout: circleLayout, normalize: normalize, makeInput: makeInput, edgeIndex: edgeIndex,
    neighbors: neighbors, traverse: traverse, reachable: reachable, cycleNodes: cycleNodes
  };
})(window.AlgoSim);
