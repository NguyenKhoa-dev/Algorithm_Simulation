'use strict';
/* Mô hình tham chiếu ĐỘC LẬP cho 5 thuật toán Đồ thị đợt 1 (viết từ spec v0.10.0, không dùng AS.graphRef/graphData/graphMsg).
   Mỗi hàm nhận input đã chuẩn hóa { n, edges, directed } và trả { sigs, concl, ... }:
   sigs = chuỗi chữ ký step (type + trường, không gồm line/msg), concl = câu kết luận theo spec đợt §4.5. */

const num = function (a, b) { return a - b; };

// Danh sách kề tăng dần (ra nếu có hướng)
function adjOf(input) {
  const a = [];
  for (let k = 0; k < input.n; k++) a.push([]);
  input.edges.forEach(function (e) { a[e[0]].push(e[1]); if (!input.directed) a[e[1]].push(e[0]); });
  return a.map(function (x) { return x.sort(num); });
}

// Chữ ký một step thật
function sig(st) {
  switch (st.type) {
    case 'visit': return 'visit:' + st.v + ':' + st.from;
    case 'push': case 'pop': return st.type + ':' + st.v + ':' + st.ds;
    case 'edge': case 'cycle': return st.type + ':' + st.u + ':' + st.v;
    default: return st.type;
  }
}

const arrow = function (input) { return input.directed ? ' → ' : ' – '; };
const braces = function (a) { return '{' + a.join(', ') + '}'; };
const cycText = function (input, nodes) { return nodes.concat([nodes[0]]).join(arrow(input)); };

// ----- Thành phần liên thông (BFS, vô hướng) -----
function cc(input) {
  const adj = adjOf(input);
  const seen = [], groups = [], S = [];
  for (let x = 0; x < input.n; x++) {
    if (seen[x]) continue;
    seen[x] = true;
    const g = [x];
    groups.push(g);
    S.push('visit:' + x + ':null', 'push:' + x + ':queue');
    const q = [x];
    for (let h = 0; h < q.length; h++) {
      const u = q[h];
      S.push('pop:' + u + ':queue');
      adj[u].forEach(function (v) {
        S.push('edge:' + u + ':' + v);
        if (seen[v]) return;
        seen[v] = true; g.push(v); q.push(v);
        S.push('visit:' + v + ':' + u, 'push:' + v + ':queue');
      });
    }
  }
  S.push('done');
  const concl = groups.length + ' thành phần: ' + groups.map(function (g) { return braces(g.slice().sort(num)); }).join(', ');
  return { sigs: S, concl: concl, groups: groups };
}

// ----- Hai phía: xung đột ĐẦU TIÊN tính độc lập bằng khoảng cách BFS theo lớp -----
function levels(input, adj) {
  const dist = Array(input.n).fill(-1), par = Array(input.n).fill(-1), disc = [];
  for (let r = 0; r < input.n; r++) {
    if (dist[r] >= 0) continue;
    dist[r] = 0; disc.push(r);
    let layer = [r];
    while (layer.length) {
      const next = [];
      layer.forEach(function (u) { adj[u].forEach(function (v) { if (dist[v] < 0) { dist[v] = dist[u] + 1; par[v] = u; next.push(v); disc.push(v); } }); });
      layer = next;
    }
  }
  return { dist: dist, par: par, disc: disc };
}

const upChain = function (par, x) { const c = []; for (let y = x; y >= 0; y = par[y]) c.push(y); return c; };
// nodes = [v, …, LCA, …, u] theo spec §4.4
function lcaCycle(par, u, v) {
  const A = upChain(par, u), B = upChain(par, v);
  const li = B.findIndex(function (y) { return A.indexOf(y) >= 0; });
  return B.slice(0, li + 1).concat(A.slice(0, A.indexOf(B[li])).reverse());
}

function bip(input) {
  const adj = adjOf(input);
  const L = levels(input, adj);
  let hit = null;
  for (let i = 0; i < L.disc.length && !hit; i++) {
    const u = L.disc[i];
    for (let j = 0; j < adj[u].length; j++) if (L.dist[u] % 2 === L.dist[adj[u][j]] % 2) { hit = [u, adj[u][j]]; break; }
  }
  // Mô phỏng chuỗi step đến xung đột đầu tiên
  const seen = [], S = [], par = Array(input.n).fill(-1);
  const dist = Array(input.n).fill(-1);
  let stop = false;
  for (let x = 0; x < input.n && !stop; x++) {
    if (seen[x]) continue;
    seen[x] = true; dist[x] = 0;
    S.push('visit:' + x + ':null', 'push:' + x + ':queue');
    const q = [x];
    for (let h = 0; h < q.length && !stop; h++) {
      const u = q[h];
      S.push('pop:' + u + ':queue');
      for (let j = 0; j < adj[u].length && !stop; j++) {
        const v = adj[u][j];
        S.push('edge:' + u + ':' + v);
        if (!seen[v]) { seen[v] = true; par[v] = u; dist[v] = dist[u] + 1; q.push(v); S.push('visit:' + v + ':' + u, 'push:' + v + ':queue'); } else if (dist[v] % 2 === dist[u] % 2) { S.push('cycle:' + u + ':' + v); stop = true; }
      }
    }
  }
  S.push('done');
  if (hit) {
    const nodes = lcaCycle(par, hit[0], hit[1]);
    return { sigs: S, concl: 'Không hai phía: chu trình lẻ ' + cycText(input, nodes), conflict: hit, nodes: nodes };
  }
  const A = [], B = [];
  for (let v = 0; v < input.n; v++) (dist[v] % 2 === 0 ? A : B).push(v);
  return { sigs: S, concl: 'Hai phía: A = ' + braces(A) + ', B = ' + braces(B), conflict: null, A: A, B: B };
}

// ----- DFS ba màu: Phát hiện chu trình (cả hai chế độ) và tô-pô DFS (có hướng) -----
function dfs3(input, topo) {
  const adj = adjOf(input);
  const color = Array(input.n).fill(0), par = Array(input.n).fill(-1);
  const S = [], stack = [], popped = [];
  let found = null;
  function go(u, from) {
    color[u] = 1; par[u] = from; stack.push(u);
    S.push('push:' + u + ':stack', 'visit:' + u + ':' + from);
    for (let j = 0; j < adj[u].length && !found; j++) {
      const v = adj[u][j];
      S.push('edge:' + u + ':' + v);
      if (color[v] === 0) { go(v, u); continue; }
      if (!input.directed && v === par[u]) continue;
      if (color[v] === 1) { found = stack.slice(stack.indexOf(v)); S.push('cycle:' + u + ':' + v); }
    }
    if (found) return;
    color[u] = 2; stack.pop(); popped.push(u);
    S.push('pop:' + u + ':stack');
  }
  for (let x = 0; x < input.n && !found; x++) if (color[x] === 0) go(x, null);
  S.push('done');
  let concl;
  if (topo) concl = found ? 'Không có thứ tự tô-pô: có chu trình ' + cycText(input, found) : 'Thứ tự tô-pô: ' + popped.slice().reverse().join(' → ');
  else concl = found ? 'Có chu trình: ' + cycText(input, found) : 'Không có chu trình';
  return { sigs: S, concl: concl, nodes: found, popped: popped };
}

// ----- Kahn (FIFO) -----
function kahn(input) {
  const adj = adjOf(input);
  const indeg = Array(input.n).fill(0);
  input.edges.forEach(function (e) { indeg[e[1]]++; });
  const S = [], q = [], out = [], seen = [];
  for (let x = 0; x < input.n; x++) if (indeg[x] === 0) { seen[x] = true; q.push(x); S.push('visit:' + x + ':null', 'push:' + x + ':queue'); }
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    out.push(u);
    S.push('pop:' + u + ':queue');
    adj[u].forEach(function (v) {
      indeg[v]--;
      S.push('edge:' + u + ':' + v);
      if (indeg[v] === 0) { seen[v] = true; q.push(v); S.push('visit:' + v + ':' + u, 'push:' + v + ':queue'); }
    });
  }
  S.push('done');
  const stuck = [];
  for (let v = 0; v < input.n; v++) if (!seen[v]) stuck.push(v);
  const concl = stuck.length ? 'Không có thứ tự tô-pô: ' + stuck.length + ' đỉnh kẹt do chu trình ' + braces(stuck) : 'Thứ tự tô-pô: ' + out.join(' → ');
  return { sigs: S, concl: concl, out: out, stuck: stuck };
}

const REF = {
  'connected-components': cc, 'bipartite-check': bip, 'topo-kahn': kahn,
  'cycle-detection': function (i) { return dfs3(i, false); }, 'topo-dfs': function (i) { return dfs3(i, true); }
};

module.exports = { REF: REF, sig: sig, adjOf: adjOf, lcaCycle: lcaCycle, levels: levels };
