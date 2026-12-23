'use strict';
/* Tham chiếu ĐỘC LẬP cho Prim/Kruskal (v0.11.0), không dùng AS.graphRef và không đọc mã thuật toán:
   - chuỗi step mong đợi (type, line, trường, msg) dựng lại từ spec;
   - trọng số rừng khung nhỏ nhất bằng vét cạn (m <= 14) và Prim mảng O(V^2) theo từng thành phần. */

const DASH = '\u2013';
const wedge = function (u, v, w) { return u + ' ' + DASH + ' ' + v + ' (w = ' + w + ')'; };
const etext = function (u, v, w) { return u + DASH + v + ':' + w; };
const ptext = function (pq) { return '[' + pq.map(function (x) { return etext(x[1], x[2], x[0]); }).join(', ') + ']'; };
const setText = function (a) { return '{' + a.join(', ') + '}'; };

function adjacency(input) {
  const adj = [];
  for (let v = 0; v < input.n; v++) adj.push([]);
  input.edges.forEach(function (e, k) { adj[e[0]].push([e[1], input.weights[k]]); adj[e[1]].push([e[0], input.weights[k]]); });
  adj.forEach(function (a) { a.sort(function (x, y) { return x[0] - y[0]; }); });
  return adj;
}

function conclusion(n, count, total) {
  const c = n - count;
  return (c === 1 ? 'Cây khung nhỏ nhất: ' : 'Rừng khung nhỏ nhất: ' + c + ' cây, ') + count + ' cạnh, tổng trọng số ' + total;
}

// Chọn mục PQ nhỏ nhất theo (w, u, v) bằng quét tuyến tính
function popMin(pq) {
  let b = 0;
  for (let i = 1; i < pq.length; i++) {
    const x = pq[i], y = pq[b];
    if (x[0] < y[0] || (x[0] === y[0] && (x[1] < y[1] || (x[1] === y[1] && x[2] < y[2])))) b = i;
  }
  return pq.splice(b, 1)[0];
}

// Prim lazy theo spec: trả { steps, order, mst (danh sách [u,v,w]), total, maxPq }
function prim(input) {
  const adj = adjacency(input);
  const inT = [], steps = [], pq = [], order = [], mst = [];
  let total = 0, maxPq = 0, trees = 0;
  for (let v = 0; v < input.n; v++) inT.push(false);
  function expand(u) {
    adj[u].forEach(function (a) {
      const y = a[0], w = a[1];
      const fresh = !inT[y];
      if (fresh) pq.push([w, u, y]);
      maxPq = Math.max(maxPq, pq.length);
      const sorted = pq.slice().sort(function (p, q) { return p[0] - q[0] || p[1] - q[1] || p[2] - q[2]; });
      steps.push({ type: 'edge', line: 14, u: u, v: y,
        msg: 'Xét cạnh ' + wedge(u, y, w) + ': đỉnh ' + y + (fresh ? ' chưa trong cây → đưa ' + etext(u, y, w) + ' vào PQ: PQ = ' + ptext(sorted) : ' đã trong cây → bỏ qua') });
    });
  }
  for (let x = 0; x < input.n; x++) {
    if (inT[x]) continue;
    inT[x] = true; order.push(x); trees++;
    steps.push({ type: 'visit', line: 4, v: x, from: null, msg: 'PQ rỗng, đỉnh ' + x + ' chưa trong cây → bắt đầu cây thứ ' + trees + ' từ gốc ' + x + ': đưa ' + x + ' vào cây (thứ tự ' + order.length + ')' });
    expand(x);
    while (pq.length) {
      const t = popMin(pq);
      const w = t[0], u = t[1], v = t[2];
      const rest = ptext(pq.slice().sort(function (p, q) { return p[0] - q[0] || p[1] - q[1] || p[2] - q[2]; }));
      const head = 'Lấy ' + etext(u, v, w) + ' nhỏ nhất khỏi PQ: đỉnh ' + v;
      if (inT[v]) {
        steps.push({ type: 'reject', line: 8, u: u, v: v, w: w, msg: head + ' đã trong cây → loại cạnh ' + wedge(u, v, w) + ' vì tạo chu trình: PQ = ' + rest });
        continue;
      }
      inT[v] = true; order.push(v); total += w; mst.push([u, v, w]);
      steps.push({ type: 'accept', line: 10, u: u, v: v, w: w, msg: head + ' chưa trong cây → nhận cạnh ' + wedge(u, v, w) + ' vào T, tổng trọng số ' + total + ': PQ = ' + rest });
      steps.push({ type: 'visit', line: 11, v: v, from: u, msg: 'Đưa đỉnh ' + v + ' vào cây (thứ tự ' + order.length + '), cha của ' + v + ' là ' + u });
      expand(v);
    }
  }
  steps.push({ type: 'done', line: null, msg: 'Hoàn tất! ' + conclusion(input.n, mst.length, total) + '.' });
  return { steps: steps, order: order, mst: mst, total: total, maxPq: maxPq };
}

// Kruskal theo spec: nhãn tập bằng mảng nhãn (không dùng union-find), đại diện = đỉnh nhỏ nhất của tập
function kruskal(input) {
  const n = input.n, m = input.edges.length;
  const es = input.edges.map(function (e, k) { return [input.weights[k], Math.min(e[0], e[1]), Math.max(e[0], e[1])]; });
  es.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; });
  const set = [];
  for (let v = 0; v < n; v++) set.push(v);
  const rep = function (x) { let r = x; for (let v = 0; v < n; v++) if (set[v] === set[x] && v < r) r = v; return r; };
  const steps = [], mst = [];
  let total = 0, examined = 0;
  for (let p = 0; p < m && mst.length < n - 1; p++) {
    const w = es[p][0], u = es[p][1], v = es[p][2];
    const a = rep(u), b = rep(v);
    examined++;
    steps.push({ type: 'edge', line: 4, u: u, v: v,
      msg: 'Xét cạnh thứ ' + (p + 1) + '/' + m + ' đã sắp: ' + wedge(u, v, w) + '; find(' + u + ') = ' + a + ', find(' + v + ') = ' + b + (a === b ? ' → cùng tập' : ' → khác tập') });
    if (a === b) {
      steps.push({ type: 'reject', line: 6, u: u, v: v, w: w, msg: 'Bỏ cạnh ' + wedge(u, v, w) + ': hai đầu đã cùng tập (đại diện ' + a + ') → thêm vào sẽ tạo chu trình' });
      continue;
    }
    const old = set[v];
    for (let x = 0; x < n; x++) if (set[x] === old) set[x] = set[u];
    mst.push([u, v, w]); total += w;
    const members = [];
    for (let x = 0; x < n; x++) if (set[x] === set[u]) members.push(x);
    steps.push({ type: 'accept', line: 8, u: u, v: v, w: w,
      msg: 'Nhận cạnh ' + wedge(u, v, w) + ' vào T, hợp hai tập thành ' + setText(members) + ' (đại diện ' + Math.min(a, b) + '): T có ' + mst.length + ' cạnh, tổng trọng số ' + total +
        (mst.length === n - 1 ? '; đã đủ ' + (n - 1) + ' cạnh → dừng' : '') });
  }
  steps.push({ type: 'done', line: null, msg: 'Hoàn tất! ' + conclusion(n, mst.length, total) + '.' });
  return { steps: steps, mst: mst, total: total, examined: examined };
}

// Số thành phần liên thông (nhãn lan truyền)
function components(input) {
  const lab = [];
  for (let v = 0; v < input.n; v++) lab.push(v);
  let ch = true;
  while (ch) { ch = false; input.edges.forEach(function (e) { const a = Math.min(lab[e[0]], lab[e[1]]); if (lab[e[0]] !== a || lab[e[1]] !== a) { lab[e[0]] = lab[e[1]] = a; ch = true; } }); }
  return lab.filter(function (x, i) { return x === i; }).length;
}

// Độc lập 1: Prim mảng O(V^2) từng thành phần
function msfByPrimArray(input) {
  const n = input.n, adj = adjacency(input), done = [], best = [];
  let total = 0;
  for (let v = 0; v < n; v++) { done.push(false); best.push(Infinity); }
  for (let r = 0; r < n; r++) {
    if (done[r]) continue;
    best[r] = 0;
    for (;;) {
      let u = -1;
      for (let v = 0; v < n; v++) if (!done[v] && best[v] < Infinity && (u < 0 || best[v] < best[u])) u = v;
      if (u < 0) break;
      done[u] = true; total += best[u];
      adj[u].forEach(function (a) { if (!done[a[0]] && a[1] < best[a[0]]) best[a[0]] = a[1]; });
    }
  }
  return total;
}

// Độc lập 2: vét cạnh mọi tập con (m <= 14) lấy tập không chu trình, đủ n - c cạnh, nhẹ nhất
function msfByBruteForce(input) {
  const m = input.edges.length, need = input.n - components(input);
  let best = Infinity;
  for (let mask = 0; mask < (1 << m); mask++) {
    let cnt = 0, sum = 0;
    for (let k = 0; k < m; k++) if (mask & (1 << k)) { cnt++; sum += input.weights[k]; }
    if (cnt !== need || sum >= best) continue;
    const lab = [];
    for (let v = 0; v < input.n; v++) lab.push(v);
    let ok = true;
    for (let k = 0; k < m && ok; k++) {
      if (!(mask & (1 << k))) continue;
      const a = lab[input.edges[k][0]], b = lab[input.edges[k][1]];
      if (a === b) { ok = false; break; }
      for (let v = 0; v < input.n; v++) if (lab[v] === b) lab[v] = a;
    }
    if (ok) best = sum;
  }
  return best === Infinity ? 0 : best;
}

// Chữ ký step: type:line:trường (không msg)
function sig(s) {
  return s.type + ':' + s.line + ':' + [s.u, s.v, s.w, s.from].map(function (x) { return x === undefined ? '' : String(x); }).join(',');
}

module.exports = { prim: prim, kruskal: kruskal, msfByPrimArray: msfByPrimArray, msfByBruteForce: msfByBruteForce, components: components, sig: sig, conclusion: conclusion };
