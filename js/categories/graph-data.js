/* Dữ liệu đồ thị dùng chung (AlgoSim.graphData): sinh đồ thị, bố cục, nhập tay, chuẩn hóa cạnh, danh sách kề, duyệt tham chiếu. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const MIN_N = 4;
  const MAX_N = 16;
  const MAX_ITEMS = 300;
  const KINDS = ['sparse', 'dense', 'tree', 'grid', 'disconnected'];

  function hasEdge(edges, u, v) {
    return edges.some(function (e) { return (e[0] === u && e[1] === v) || (e[0] === v && e[1] === u); });
  }

  // Cây ngẫu nhiên trên đỉnh lo..hi: mỗi đỉnh k nối với cha có chỉ số nhỏ hơn
  function randomTree(lo, hi, rng) {
    const edges = [];
    for (let k = lo + 1; k <= hi; k++) edges.push([U.randomInt(rng, lo, k - 1), k]);
    return edges;
  }

  // Thêm tối đa count cạnh ngẫu nhiên giữa các cặp chưa nối (theo cả hai chiều) trong [lo, hi]
  function addRandomEdges(edges, lo, hi, count, rng) {
    const cand = [];
    for (let u = lo; u <= hi; u++) {
      for (let v = u + 1; v <= hi; v++) if (!hasEdge(edges, u, v)) cand.push([u, v]);
    }
    for (let i = cand.length - 1; i >= 1; i--) {
      const j = U.randomInt(rng, 0, i);
      const t = cand[i]; cand[i] = cand[j]; cand[j] = t;
    }
    cand.slice(0, Math.min(count, cand.length)).forEach(function (p) {
      edges.push(rng() < 0.5 ? [p[0], p[1]] : [p[1], p[0]]);
    });
    return edges;
  }

  // ---------- Bố cục (tọa độ trong [0, 1]²) ----------
  function circleLayout(n) {
    const pos = [];
    for (let k = 0; k < n; k++) {
      const t = -Math.PI / 2 + 2 * Math.PI * k / n;
      pos.push(n === 1 ? [0.5, 0.5] : [0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t)]);
    }
    return pos;
  }

  function gridLayout(n, cols) {
    const rows = Math.ceil(n / cols);
    const pos = [];
    for (let k = 0; k < n; k++) {
      const c = k % cols;
      const r = Math.floor(k / cols);
      pos.push([cols === 1 ? 0.5 : c / (cols - 1), rows === 1 ? 0.5 : r / (rows - 1)]);
    }
    return pos;
  }

  // Cây gốc 0: lá nhận ô 0, 1, 2... theo thứ tự tiền thứ tự; nút trong nằm giữa con đầu và con cuối
  function treeLayout(n, edges) {
    const kids = [];
    for (let k = 0; k < n; k++) kids.push([]);
    edges.forEach(function (e) { kids[e[0]].push(e[1]); });
    kids.forEach(function (a) { a.sort(function (x, y) { return x - y; }); });
    const xs = Array(n).fill(0);
    const depth = Array(n).fill(0);
    let leaves = 0;
    let maxD = 0;
    (function walk(u, d) {
      depth[u] = d;
      maxD = Math.max(maxD, d);
      const c = kids[u];
      if (c.length === 0) { xs[u] = leaves++; return; }
      c.forEach(function (w) { walk(w, d + 1); });
      xs[u] = (xs[c[0]] + xs[c[c.length - 1]]) / 2;
    })(0, 0);
    return xs.map(function (x, k) {
      return [leaves === 1 ? 0.5 : x / (leaves - 1), maxD === 0 ? 0.5 : depth[k] / maxD];
    });
  }

  // ---------- Sinh đồ thị ----------
  function gridEdges(n, cols, rng) {
    const edges = [];
    for (let k = 0; k < n; k++) {
      const c = k % cols;
      if (c < cols - 1 && k + 1 < n) edges.push([k, k + 1]);
      if (k + cols < n && (c === 0 || rng() < 0.75)) edges.push([k, k + cols]);
    }
    return edges;
  }

  function disconnectedEdges(n, rng) {
    const c = n >= 9 ? 3 : 2;
    const edges = [];
    let lo = 0;
    for (let t = 0; t < c; t++) {
      const size = Math.floor(n / c) + (t < n % c ? 1 : 0);
      const hi = lo + size - 1;
      randomTree(lo, hi, rng).forEach(function (e) { edges.push(e); });
      addRandomEdges(edges, lo, hi, Math.floor(size / 4), rng);
      lo = hi + 1;
    }
    return edges;
  }

  function denseEdges(n, rng) {
    const total = n * (n - 1) / 2;
    const m = Math.min(total, Math.max(n, Math.ceil(0.4 * total)));
    const edges = randomTree(0, n - 1, rng);
    return addRandomEdges(edges, 0, n - 1, m - edges.length, rng);
  }

  function createInput(opts, rng) {
    rng = rng || Math.random;
    const n = U.clamp(Math.round(opts.size), MIN_N, MAX_N);
    const kind = opts.kind;
    if (KINDS.indexOf(kind) < 0) throw new Error('Kiểu dữ liệu không hợp lệ: ' + kind);
    if (kind === 'grid') {
      const cols = Math.ceil(Math.sqrt(n));
      return { n: n, edges: gridEdges(n, cols, rng), pos: gridLayout(n, cols), layout: 'grid' };
    }
    if (kind === 'tree') {
      const t = randomTree(0, n - 1, rng);
      return { n: n, edges: t, pos: treeLayout(n, t), layout: 'tree' };
    }
    let edges;
    if (kind === 'sparse') edges = addRandomEdges(randomTree(0, n - 1, rng), 0, n - 1, Math.floor(n / 5), rng);
    else if (kind === 'dense') edges = denseEdges(n, rng);
    else edges = disconnectedEdges(n, rng);
    return { n: n, edges: edges, pos: circleLayout(n), layout: 'circle' };
  }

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

  AS.graphData = {
    MIN_N: MIN_N, MAX_N: MAX_N, KINDS: KINDS,
    createInput: createInput, parseInput: parseInput, parseTarget: parseTarget, pickTarget: pickTarget,
    circleLayout: circleLayout, normalize: normalize, makeInput: makeInput, edgeIndex: edgeIndex,
    neighbors: neighbors, traverse: traverse, reachable: reachable
  };
})(window.AlgoSim);
