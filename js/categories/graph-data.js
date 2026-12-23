/* Dữ liệu đồ thị dùng chung (AlgoSim.graphData): nhập tay, chuẩn hóa cạnh, danh sách kề, duyệt tham chiếu; sinh đồ thị nằm ở graph-gen.js. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const GEN = AS.graphGen;
  const MAX_N = GEN.MAX_N;
  const MAX_ITEMS = 300;
  const circleLayout = GEN.circleLayout;

  // ---------- Nhập tay danh sách cạnh (u-v hoặc u-v:w) ----------
  const MSG_EMPTY = 'Vui lòng nhập danh sách cạnh, ví dụ: 0-1:4, 1-2:7, 2-3.';
  const RANGE = 'chỉ dùng số nguyên từ 1 đến 9';

  function bad(error) { return { ok: false, error: error }; }

  // Trọng số: chuỗi sau dấu ':'; trả { ok, w } hoặc lỗi
  function parseWeight(text, u, v) {
    const edge = '"' + u + '-' + v + '"';
    if (text === '') return bad('Cạnh ' + edge + ' thiếu trọng số sau dấu ":" (dùng số nguyên từ 1 đến 9).');
    if (!/^\d+$/.test(text)) return bad('Trọng số "' + text + '" của cạnh ' + edge + ' không hợp lệ: ' + RANGE + '.');
    const w = Number(text);
    if (w < 1 || w > 9) return bad('Trọng số ' + w + ' của cạnh ' + edge + ' ngoài phạm vi: ' + RANGE + '.');
    return { ok: true, w: w };
  }

  // Kiểm một mục đã chuẩn hóa; trả { ok: false, error } hoặc { ok: true, nums, w }
  function parseItem(t) {
    const m = /^(\d+)(?:-(\d+))?(?::(\S*))?$/.exec(t);
    if (!m) return bad('Mục "' + t + '" không hợp lệ: dùng dạng u-v hoặc u-v:w (vd 0-1 hoặc 0-1:5), hoặc một số đỉnh đơn lẻ.');
    if (m[2] === undefined && m[3] !== undefined) return bad('Mục "' + t + '" không hợp lệ: trọng số chỉ ghi sau một cạnh (vd 0-1:5).');
    const nums = m[2] === undefined ? [Number(m[1])] : [Number(m[1]), Number(m[2])];
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] > MAX_N - 1) return bad('Đỉnh "' + m[i + 1] + '" vượt giới hạn: chỉ dùng đỉnh từ 0 đến 15 (tối đa 16 đỉnh).');
    }
    if (nums.length === 2 && nums[0] === nums[1]) return bad('Cạnh "' + t + '" không hợp lệ: không hỗ trợ khuyên (cạnh nối một đỉnh với chính nó).');
    if (m[3] === undefined) return { ok: true, nums: nums, w: 1 };
    const pw = parseWeight(m[3], nums[0], nums[1]);
    return pw.ok ? { ok: true, nums: nums, w: pw.w } : pw;
  }

  // Cặp hai chiều đầu tiên (u-v viết trước v-u); diff = chỉ lấy cặp khác trọng số
  function firstPair(edges, weights, diff) {
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        if (edges[j][0] === edges[i][1] && edges[j][1] === edges[i][0] && (!diff || weights[i] !== weights[j])) return i;
      }
    }
    return -1;
  }

  // Các câu ghi chú sau khi đã dựng danh sách cạnh; dupDiff = cặp trùng đầu tiên khác trọng số (hoặc null)
  function buildNote(edges, weights, dups, dupDiff, used, n) {
    const notes = [];
    if (dups > 0) notes.push('Đã bỏ ' + dups + ' cạnh trùng lặp.');
    if (dupDiff) notes.push('Cạnh ' + dupDiff.key + ' được nhập nhiều lần với trọng số khác nhau: giữ trọng số viết trước (' + dupDiff.w + ').');
    const both = firstPair(edges, weights, false);
    if (both >= 0) {
      const e = edges[both];
      notes.push('Có cặp cạnh hai chiều (vd ' + e[0] + '-' + e[1] + ' và ' + e[1] + '-' + e[0] +
        '): khi vô hướng, hai cạnh được gộp làm một.');
    }
    const bothDiff = firstPair(edges, weights, true);
    if (bothDiff >= 0) {
      const e = edges[bothDiff];
      notes.push('Khi vô hướng, cặp ' + e[0] + '-' + e[1] + ' và ' + e[1] + '-' + e[0] +
        ' có trọng số khác nhau: giữ trọng số của cạnh viết trước (' + weights[bothDiff] + ').');
    }
    const lone = [];
    for (let v = 0; v < n; v++) if (!used[v]) lone.push(v);
    if (lone.length) notes.push('Đỉnh ' + lone.join(', ') + ' không có cạnh nào (đỉnh cô lập).');
    return notes.join(' ');
  }

  function parseInput(text) {
    const trimmed = String(text).trim();
    if (trimmed === '') return bad(MSG_EMPTY);
    const items = trimmed.replace(/\s*(->|-)\s*/g, '-').replace(/\s*:\s*/g, ':').split(/[\s,;]+/).filter(function (t) { return t !== ''; });
    if (items.length > MAX_ITEMS) return bad('Tối đa ' + MAX_ITEMS + ' mục (bạn đã nhập ' + items.length + ').');
    const edges = [];
    const weights = [];
    const seen = {};
    const used = {};
    let dups = 0;
    let dupDiff = null;
    let maxV = -1;
    for (let i = 0; i < items.length; i++) {
      const r = parseItem(items[i]);
      if (!r.ok) return r;
      r.nums.forEach(function (x) { used[x] = true; maxV = Math.max(maxV, x); });
      if (r.nums.length === 1) continue;
      const key = r.nums[0] + '-' + r.nums[1];
      if (key in seen) {
        dups++;
        if (!dupDiff && weights[seen[key]] !== r.w) dupDiff = { key: key, w: weights[seen[key]] };
        continue;
      }
      seen[key] = edges.length;
      edges.push(r.nums);
      weights.push(r.w);
    }
    const n = maxV + 1;
    const value = { n: n, edges: edges, weights: weights, pos: circleLayout(n), layout: 'circle' };
    const note = buildNote(edges, weights, dups, dupDiff, used, n);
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
  // Có hướng: bỏ trùng cặp có thứ tự; vô hướng: [min, max] rồi bỏ trùng; sắp tăng theo (u, v).
  // Giữ cạnh (và trọng số) đứng trước; weights thiếu thì chỉ chuẩn hóa cạnh (out.weights = null)
  function normalizeWeighted(edges, weights, directed) {
    const seen = {};
    const out = [];
    edges.forEach(function (e, k) {
      const u = directed ? e[0] : Math.min(e[0], e[1]);
      const v = directed ? e[1] : Math.max(e[0], e[1]);
      if (!seen[u + '-' + v]) { seen[u + '-' + v] = true; out.push({ e: [u, v], w: weights ? weights[k] : 1 }); }
    });
    out.sort(function (a, b) { return a.e[0] - b.e[0] || a.e[1] - b.e[1]; });
    return { edges: out.map(function (x) { return x.e; }), weights: out.map(function (x) { return x.w; }) };
  }

  function normalize(edges, directed) { return normalizeWeighted(edges, null, directed).edges; }

  // Thiếu data.weights thì mọi cạnh có trọng số 1
  function makeInput(data, start, options) {
    const directed = !!(options && options.directed);
    const norm = normalizeWeighted(data.edges, data.weights || null, directed);
    return {
      n: data.n, edges: norm.edges, weights: norm.weights, directed: directed, start: start,
      pos: data.pos.map(function (p) { return p.slice(); }), layout: data.layout
    };
  }

  function edgeIndex(edges, directed, u, v) {
    const a = directed ? u : Math.min(u, v);
    const b = directed ? v : Math.max(u, v);
    for (let k = 0; k < edges.length; k++) if (edges[k][0] === a && edges[k][1] === b) return k;
    return -1;
  }

  // Trọng số cạnh u – v (vô hướng: hai chiều); không có cạnh thì -1
  function weightOf(input, u, v) {
    const k = edgeIndex(input.edges, input.directed, u, v);
    return k < 0 ? -1 : (input.weights ? input.weights[k] : 1);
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
    weightOf: weightOf, weightsFor: GEN.weightsFor,
    neighbors: neighbors, traverse: traverse, reachable: reachable, cycleNodes: cycleNodes
  };
})(window.AlgoSim);
