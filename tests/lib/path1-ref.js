'use strict';
/* Tham chiếu ĐỘC LẬP cho nhóm Tìm đường (v0.12.0): không dùng AS.gridRef / AS.gridData / AS.gridMsg.
   Sinh chuỗi step mong đợi (type, trường, line, msg) của grid-bfs, dijkstra, astar bằng quét tuyến tính, và chi phí/số bước nhỏ nhất
   bằng cách khác (Bellman-Ford theo vòng lặp, BFS theo lớp). Msg dựng từ mẫu nguyên văn trong docs/specs/_quy-uoc-tim-duong.md §4. */

const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const DIR = ['trên', 'phải', 'dưới', 'trái'];

// Dòng mã giả theo spec từng thuật toán (tên khóa: step/nhánh)
const LINES = {
  bfs: { open0: 1, close: 3, found: 5, path: 6, check: 8, checkClosed: 8, open: 9, notFound: 10 },
  dijkstra: { open0: 1, skip: 4, close: 5, found: 6, path: 13, check: 10, checkClosed: 8, open: 11, notFound: 12 },
  astar: { open0: 1, skip: 4, close: 5, found: 7, path: 8, check: 12, checkClosed: 10, open: 13, notFound: 14 }
};

// Phân tích chuỗi nhập tay theo định dạng của spec (độc lập với parseInput của app)
function parse(text) {
  const rows = text.split('/');
  const cols = rows[0].length;
  const flat = rows.join('');
  return {
    rows: rows.length, cols: cols,
    cost: flat.split('').map(function (ch) { return ch === '#' ? 0 : /[2-9]/.test(ch) ? Number(ch) : 1; }),
    start: flat.indexOf('S'), goal: flat.indexOf('E')
  };
}

function around(g, k) {
  const r = Math.floor(k / g.cols), c = k % g.cols, out = [];
  MOVES.forEach(function (m, d) {
    const rr = r + m[0], cc = c + m[1];
    if (rr >= 0 && rr < g.rows && cc >= 0 && cc < g.cols && g.cost[rr * g.cols + cc] > 0) out.push({ v: rr * g.cols + cc, d: d });
  });
  return out;
}

const at = function (g, k) { return '(' + Math.floor(k / g.cols) + ', ' + (k % g.cols) + ')'; };
const manh = function (g, a, b) { return Math.abs(Math.floor(a / g.cols) - Math.floor(b / g.cols)) + Math.abs(a % g.cols - b % g.cols); };

// Chi phí nhỏ nhất: Bellman-Ford lặp tới khi ổn định; -1 nếu không có đường
function minCost(g) {
  const n = g.rows * g.cols, INF = 1e9, dist = new Array(n).fill(INF);
  dist[g.start] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (let u = 0; u < n; u++) {
      if (dist[u] === INF) continue;
      around(g, u).forEach(function (nb) { if (dist[u] + g.cost[nb.v] < dist[nb.v]) { dist[nb.v] = dist[u] + g.cost[nb.v]; changed = true; } });
    }
  }
  return dist[g.goal] === INF ? -1 : dist[g.goal];
}

// Số bước ít nhất: BFS theo lớp; -1 nếu không có đường
function minMoves(g) {
  let layer = [g.start];
  const seen = {};
  seen[g.start] = true;
  for (let d = 0; layer.length; d++) {
    if (layer.indexOf(g.goal) >= 0) return d;
    const next = [];
    layer.forEach(function (u) { around(g, u).forEach(function (nb) { if (!seen[nb.v]) { seen[nb.v] = true; next.push(nb.v); } }); });
    layer = next;
  }
  return -1;
}

// Chuỗi step mong đợi. algo: 'bfs' | 'dijkstra' | 'astar'
function steps(g, algo) {
  const L = LINES[algo], w = algo !== 'bfs', pq = algo === 'bfs' ? 'hàng đợi Q' : 'PQ';
  const n = g.rows * g.cols, st = new Array(n).fill(0), gv = new Array(n).fill(-1), par = new Array(n).fill(-1);
  const H = function (v) { return algo === 'astar' ? manh(g, v, g.goal) : 0; };
  const tail = function (v) { return algo === 'astar' ? ', h = ' + H(v) + ', f = ' + (gv[v] + H(v)) : ''; };
  const out = [], recs = [];
  let seq = 0, closed = 0;
  const open = function (v, from, g2, old) {
    const f = g2 + H(v);
    const tl = algo === 'astar' ? ', h = ' + H(v) + ', f = ' + f : '';
    let msg;
    if (from === null) msg = 'Bắt đầu: đưa S ' + at(g, v) + ' vào ' + pq + ' với g = 0' + tl;
    else if (old !== undefined) msg = 'Cập nhật ' + at(g, v) + ': g = ' + g2 + ' (cũ ' + old + '), cha = ' + at(g, from) + '; thêm bản ghi mới vào PQ' + tl;
    else msg = 'Đưa ' + at(g, v) + ' vào ' + pq + ': g = ' + g2 + ', cha = ' + at(g, from) + tl;
    out.push({ type: 'open', line: from === null ? L.open0 : L.open, v: v, from: from, g: g2, f: f, msg: msg });
    recs.push([f, g2, seq++, v]);
    gv[v] = g2; par[v] = from === null ? -1 : from; st[v] = 1;
  };
  open(g.start, null, 0);
  let found = false;
  while (recs.length) {
    let b = 0;
    if (algo === 'bfs') b = 0; else {
      for (let i = 1; i < recs.length; i++) {
        const x = recs[i], y = recs[b];
        if (x[0] < y[0] || (x[0] === y[0] && (x[1] > y[1] || (x[1] === y[1] && x[2] < y[2])))) b = i;
      }
    }
    const rec = recs.splice(b, 1)[0], u = rec[3];
    if (st[u] === 2) {
      out.push({ type: 'skip', line: L.skip, v: u, g: rec[1], msg: 'Lấy ' + at(g, u) + ' khỏi PQ: bản ghi cũ (g = ' + rec[1] + '), ô đã duyệt với g = ' + gv[u] + ' → bỏ qua' });
      continue;
    }
    st[u] = 2; closed++;
    const cm = algo === 'bfs' ? 'Lấy ' + at(g, u) + ' khỏi đầu hàng đợi (g = ' + rec[1] + '), đánh dấu đã duyệt'
      : algo === 'dijkstra' ? 'Lấy ' + at(g, u) + ' có g nhỏ nhất khỏi PQ (g = ' + rec[1] + '), đánh dấu đã duyệt'
        : 'Lấy ' + at(g, u) + ' có f nhỏ nhất khỏi PQ (f = ' + rec[0] + ', g = ' + rec[1] + '), đánh dấu đã duyệt';
    out.push({ type: 'close', line: L.close, v: u, g: rec[1], msg: cm });
    if (u === g.goal) { found = true; break; }
    around(g, u).forEach(function (nb) {
      const v = nb.v, head = 'Xét ô kề bên ' + DIR[nb.d] + ' ' + at(g, v) + ': ';
      if (st[v] === 2) { out.push({ type: 'check', line: L.checkClosed, u: u, v: v, msg: head + 'đã duyệt → bỏ qua' }); return; }
      const ng = gv[u] + (w ? g.cost[v] : 1), calc = 'g mới = ' + gv[u] + ' + ' + (w ? g.cost[v] : 1) + ' = ' + ng, old = gv[v];
      if (algo === 'bfs') {
        if (st[v] === 1) { out.push({ type: 'check', line: L.check, u: u, v: v, msg: head + 'đã có trong hàng đợi → bỏ qua' }); return; }
        out.push({ type: 'check', line: L.check, u: u, v: v, msg: head + 'chưa thăm → đưa vào hàng đợi' });
        open(v, u, ng); return;
      }
      if (old === -1) { out.push({ type: 'check', line: L.check, u: u, v: v, msg: head + 'chưa thăm, ' + calc + ' → cập nhật' }); open(v, u, ng); return; }
      if (ng < old) { out.push({ type: 'check', line: L.check, u: u, v: v, msg: head + calc + ' < ' + old + ' → cập nhật' }); open(v, u, ng, old); return; }
      out.push({ type: 'check', line: L.check, u: u, v: v, msg: head + calc + ' ≥ ' + old + ' → giữ nguyên' });
    });
  }
  if (!found) {
    out.push({ type: 'notFound', line: L.notFound, msg: pq.replace('hàng đợi Q', 'Hàng đợi') + ' rỗng mà chưa tới E → không có đường đi từ S tới E' });
    out.push({ type: 'done', line: null, msg: 'Hoàn tất! Không có đường đi từ S tới E; đã duyệt ' + closed + ' ô.' });
    return out;
  }
  out.push({ type: 'found', line: L.found, v: g.goal, g: gv[g.goal], msg: at(g, g.goal) + ' là đích E → tìm thấy đường đi, ' + (w ? 'chi phí ' + gv[g.goal] : gv[g.goal] + ' bước') });
  const cells = [];
  for (let x = g.goal; x !== -1; x = par[x]) cells.push(x);
  cells.forEach(function (v, i) {
    const msg = i === 0 ? 'Truy vết từ đích E ' + at(g, v) + ' theo cha' : i === cells.length - 1 ? 'Về tới S ' + at(g, v) + ': đường đi gồm ' + cells.length + ' ô' : 'Truy vết: ' + at(g, v) + ' thuộc đường đi';
    out.push({ type: 'path', line: L.path, v: v, msg: msg });
  });
  let pc = 0;
  cells.forEach(function (v) { if (v !== g.start) pc += g.cost[v]; });
  out.push({ type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy đường đi từ S tới E: ' + (w ? 'chi phí ' + gv[g.goal] : (cells.length - 1) + ' bước') + ', ' + cells.length + ' ô, đã duyệt ' + closed + ' ô.' });
  out.pathCost = pc; out.pathLen = cells.length; out.closed = closed;
  return out;
}

// Bộ đếm theo bảng quy ước §2 tính thẳng từ danh sách step
function counters(list) {
  const c = { closed: 0, checks: 0, opens: 0, skips: 0 };
  list.forEach(function (s) { if (s.type === 'close') c.closed++; else if (s.type === 'check') c.checks++; else if (s.type === 'open') c.opens++; else if (s.type === 'skip') c.skips++; });
  return c;
}

module.exports = { parse: parse, around: around, minCost: minCost, minMoves: minMoves, steps: steps, counters: counters, manh: manh, LINES: LINES };
