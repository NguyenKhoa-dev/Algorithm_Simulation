/* Sinh đồ thị và bố cục (AlgoSim.graphGen): 6 kiểu đồ thị, tọa độ đỉnh trong [0, 1]², createInput. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const MIN_N = 4;
  const MAX_N = 16;
  const KINDS = ['sparse', 'dense', 'tree', 'grid', 'disconnected', 'dag'];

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

  // ---------- Đồ thị phân tầng không chu trình (DAG) ----------
  // Số đỉnh mỗi tầng: L = clamp(⌈n/3⌉, 2, 5) tầng, chia đều (tầng đầu nhận phần dư)
  function layerSizes(n) {
    const L = U.clamp(Math.ceil(n / 3), 2, 5);
    const sizes = [];
    for (let t = 0; t < L; t++) sizes.push(Math.floor(n / L) + (t < n % L ? 1 : 0));
    return sizes;
  }

  // Số hiệu đỉnh xáo trộn (Fisher–Yates) chia theo tầng, mỗi tầng sắp tăng
  function layerMembers(n, sizes, rng) {
    const perm = [];
    for (let k = 0; k < n; k++) perm.push(k);
    for (let i = n - 1; i >= 1; i--) {
      const j = U.randomInt(rng, 0, i);
      const t = perm[i]; perm[i] = perm[j]; perm[j] = t;
    }
    let at = 0;
    return sizes.map(function (m) {
      const part = perm.slice(at, at + m).sort(function (x, y) { return x - y; });
      at += m;
      return part;
    });
  }

  function pickFrom(list, rng) { return list[U.randomInt(rng, 0, list.length - 1)]; }

  function dagEdges(layers, n, rng) {
    const edges = [];
    const has = {};
    const out = {};
    const add = function (p, w) { edges.push([p, w]); has[p + '-' + w] = true; out[p] = true; };
    for (let t = 1; t < layers.length; t++) layers[t].forEach(function (w) { add(pickFrom(layers[t - 1], rng), w); });
    for (let t = 0; t < layers.length - 1; t++) {
      layers[t].forEach(function (p) { if (!out[p]) add(p, pickFrom(layers[t + 1], rng)); });
    }
    const cand = [];
    for (let t = 0; t < layers.length - 1; t++) {
      layers[t].forEach(function (p) {
        layers[t + 1].forEach(function (w) { if (!has[p + '-' + w]) cand.push([p, w]); });
      });
    }
    for (let i = cand.length - 1; i >= 1; i--) {
      const j = U.randomInt(rng, 0, i);
      const t = cand[i]; cand[i] = cand[j]; cand[j] = t;
    }
    cand.slice(0, Math.min(Math.floor(n / 4), cand.length)).forEach(function (e) { edges.push(e); });
    return edges;
  }

  function layersLayout(layers, n) {
    const pos = Array(n);
    layers.forEach(function (list, t) {
      list.forEach(function (v, j) { pos[v] = [(j + 0.5) / list.length, t / (layers.length - 1)]; });
    });
    return pos;
  }

  function dagInput(n, rng) {
    const layers = layerMembers(n, layerSizes(n), rng);
    return { n: n, edges: dagEdges(layers, n, rng), pos: layersLayout(layers, n), layout: 'layers' };
  }

  function buildInput(opts, rng) {
    rng = rng || Math.random;
    const n = U.clamp(Math.round(opts.size), MIN_N, MAX_N);
    const kind = opts.kind;
    if (KINDS.indexOf(kind) < 0) throw new Error('Kiểu dữ liệu không hợp lệ: ' + kind);
    if (kind === 'dag') return dagInput(n, rng);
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

  // ---------- Trọng số tất định (không tiêu thụ rng của bên gọi) ----------
  // Băm FNV-1a 32 bit của cấu trúc đồ thị làm hạt giống: cùng cấu trúc thì cùng trọng số nguyên 1..9
  function weightsFor(n, edges) {
    const text = n + '|' + edges.map(function (e) { return e[0] + '-' + e[1]; }).join(',');
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    const r = U.createRng(h);
    return edges.map(function () { return U.randomInt(r, 1, 9); });
  }

  // Dữ liệu { n, edges, weights, pos, layout }: cấu trúc sinh đúng như trước, trọng số gắn thêm
  function createInput(opts, rng) {
    const d = buildInput(opts, rng);
    return { n: d.n, edges: d.edges, weights: weightsFor(d.n, d.edges), pos: d.pos, layout: d.layout };
  }

  AS.graphGen = {
    MIN_N: MIN_N, MAX_N: MAX_N, KINDS: KINDS, circleLayout: circleLayout, createInput: createInput, weightsFor: weightsFor
  };
})(window.AlgoSim);
