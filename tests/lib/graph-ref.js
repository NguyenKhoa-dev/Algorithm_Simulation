'use strict';
/* Mô hình tham chiếu độc lập cho BFS/DFS (viết từ spec v0.9.0, không dùng AS.graphData/AS.graphMsg).
   ref(kind, input) trả về mảng step đầy đủ { type, line, msg, ...trường } đúng như spec yêu cầu. */

// Danh sách kề tăng dần, tự dựng từ input.edges (đã chuẩn hóa)
function adjOf(input) {
  const adj = [];
  for (let k = 0; k < input.n; k++) adj.push([]);
  input.edges.forEach(function (e) { adj[e[0]].push(e[1]); if (!input.directed) adj[e[1]].push(e[0]); });
  return adj.map(function (a) { return a.sort(function (x, y) { return x - y; }); });
}

const lst = function (a) { return '[' + a.join(', ') + ']'; };
const visitMsg = function (v, from, k) {
  return from === null ? 'Bắt đầu từ đỉnh s = ' + v + ': đánh dấu đã thăm (thứ tự ' + k + ')'
    : 'Đánh dấu đỉnh ' + v + ' đã thăm (thứ tự ' + k + '), cha của ' + v + ' là ' + from;
};
const edgeMsg = function (input, u, v, fresh) {
  return 'Xét cạnh ' + u + (input.directed ? ' \u2192 ' : ' \u2013 ') + v + ': đỉnh ' + v + (fresh ? ' chưa thăm → thăm ' + v : ' đã thăm → bỏ qua');
};
function doneMsg(input, order) {
  const o = order.join(' → ');
  if (order.length === input.n) return 'Hoàn tất! Đã thăm cả ' + input.n + ' đỉnh theo thứ tự: ' + o + '.';
  const miss = [];
  for (let v = 0; v < input.n; v++) if (order.indexOf(v) < 0) miss.push(v);
  return 'Hoàn tất! Đã thăm ' + order.length + '/' + input.n + ' đỉnh theo thứ tự: ' + o + '. Không tới được từ đỉnh ' + input.start + ': ' + miss.join(', ') + '.';
}

function bfs(input) {
  const adj = adjOf(input);
  const steps = [];
  const seen = {};
  const order = [input.start];
  const q = [input.start];
  seen[input.start] = true;
  steps.push({ type: 'visit', line: 1, v: input.start, from: null, msg: visitMsg(input.start, null, 1) });
  steps.push({ type: 'push', line: 2, v: input.start, ds: 'queue', msg: 'Thêm ' + input.start + ' vào cuối hàng đợi: Q = ' + lst(q) });
  while (q.length) {
    const u = q.shift();
    steps.push({ type: 'pop', line: 4, v: u, ds: 'queue', msg: 'Lấy ' + u + ' khỏi đầu hàng đợi, xét các đỉnh kề của ' + u + ': Q = ' + lst(q) });
    adj[u].forEach(function (v) {
      const fresh = !seen[v];
      steps.push({ type: 'edge', line: 6, u: u, v: v, msg: edgeMsg(input, u, v, fresh) });
      if (!fresh) return;
      seen[v] = true; order.push(v); q.push(v);
      steps.push({ type: 'visit', line: 7, v: v, from: u, msg: visitMsg(v, u, order.length) });
      steps.push({ type: 'push', line: 8, v: v, ds: 'queue', msg: 'Thêm ' + v + ' vào cuối hàng đợi: Q = ' + lst(q) });
    });
  }
  steps.push({ type: 'done', line: null, msg: doneMsg(input, order) });
  return steps;
}

function dfs(input) {
  const adj = adjOf(input);
  const steps = [];
  const seen = {};
  const order = [];
  const S = [];
  function call(u, from) {
    S.push(u);
    steps.push({ type: 'push', line: 2, v: u, ds: 'stack', msg: 'Gọi DFS(' + u + '): đẩy ' + u + ' lên ngăn xếp: S = ' + lst(S) });
    seen[u] = true; order.push(u);
    steps.push({ type: 'visit', line: 3, v: u, from: from, msg: visitMsg(u, from, order.length) });
    adj[u].forEach(function (v) {
      const fresh = !seen[v];
      steps.push({ type: 'edge', line: 5, u: u, v: v, msg: edgeMsg(input, u, v, fresh) });
      if (fresh) call(v, u);
    });
    S.pop();
    steps.push({ type: 'pop', line: 7, v: u, ds: 'stack', msg: 'Đỉnh ' + u + ' đã xét hết đỉnh kề → quay lui, lấy ' + u + ' khỏi ngăn xếp: S = ' + lst(S) });
  }
  call(input.start, null);
  steps.push({ type: 'done', line: null, msg: doneMsg(input, order) });
  return steps;
}

// Chuẩn hóa khóa để so sánh không phụ thuộc thứ tự thuộc tính
const canon = function (st) { const o = {}; Object.keys(st).sort().forEach(function (k) { o[k] = st[k]; }); return JSON.stringify(o); };
const same = function (a, b) { return a.length === b.length && a.every(function (s, i) { return canon(s) === canon(b[i]); }); };
function firstDiff(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (!a[i] || !b[i] || canon(a[i]) !== canon(b[i])) return '#' + (i + 1) + ' được ' + (a[i] ? canon(a[i]) : '∅') + ' cần ' + (b[i] ? canon(b[i]) : '∅');
  }
  return null;
}

// Số liệu suy ra từ chuỗi step: tổng step, bộ đếm, thứ tự, độ sâu cây, hàng chờ tối đa
function summary(steps) {
  const depth = {};
  let visits = 0, edges = 0, maxQ = 0, q = 0, maxDepth = 0;
  const order = [];
  steps.forEach(function (s) {
    if (s.type === 'visit') { visits++; order.push(s.v); depth[s.v] = s.from === null ? 0 : depth[s.from] + 1; maxDepth = Math.max(maxDepth, depth[s.v]); }
    if (s.type === 'edge') edges++;
    if (s.type === 'push') { q++; maxQ = Math.max(maxQ, q); }
    if (s.type === 'pop') q--;
  });
  return { total: steps.length, visits: visits, edges: edges, order: order, depth: maxDepth, maxQ: maxQ };
}

module.exports = { adjOf: adjOf, bfs: bfs, dfs: dfs, same: same, firstDiff: firstDiff, canon: canon, summary: summary, doneMsg: doneMsg };
