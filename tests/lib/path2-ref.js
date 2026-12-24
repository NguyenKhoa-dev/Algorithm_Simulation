'use strict';
/* Tham chiếu ĐỘC LẬP cho Greedy Best-First và DFS trên lưới: không dùng AS.gridRef / AS.gridData / AS.gridMsg.
   Sinh chuỗi step mong đợi (type, trường, line, msg) bằng quét tuyến tính tập mở; msg dựng từ mẫu nguyên văn của
   docs/specs/v0.13.0-greedy-best-first.md §4 và docs/specs/v0.13.0-grid-dfs.md §4. Dùng lại parse/around/manh của path1-ref. */
const R = require('./path1-ref');

const DIR = ['trên', 'phải', 'dưới', 'trái'];
const LINES = {
  greedy: { open0: 1, close: 3, found: 5, path: 6, check: 8, open: 9, notFound: 10 },
  dfs: { open0: 1, skip: 4, close: 5, found: 7, path: 8, check: 10, open: 11, notFound: 12 }
};
const at = function (g, k) { return '(' + Math.floor(k / g.cols) + ', ' + (k % g.cols) + ')'; };

// Chọn chỉ số bản ghi lấy ra: Greedy (h tăng, g giảm, seq tăng); DFS seq lớn nhất
function pick(recs, algo) {
  let b = 0;
  for (let i = 1; i < recs.length; i++) {
    const x = recs[i], y = recs[b];
    const better = algo === 'dfs' ? x[2] > y[2] : (x[0] < y[0] || (x[0] === y[0] && (x[1] > y[1] || (x[1] === y[1] && x[2] < y[2]))));
    if (better) b = i;
  }
  return b;
}

// Phần chung: found + path + done
function finish(g, algo, out, gv, par, closed) {
  const L = LINES[algo];
  out.push({ type: 'found', line: L.found, v: g.goal, g: gv[g.goal], msg: at(g, g.goal) + ' là đích E → tìm thấy đường đi, ' + gv[g.goal] + ' bước' });
  const cells = [];
  for (let x = g.goal; x !== -1; x = par[x]) cells.push(x);
  cells.forEach(function (v, i) {
    const msg = i === 0 ? 'Truy vết từ đích E ' + at(g, v) + ' theo cha' : i === cells.length - 1 ? 'Về tới S ' + at(g, v) + ': đường đi gồm ' + cells.length + ' ô' : 'Truy vết: ' + at(g, v) + ' thuộc đường đi';
    out.push({ type: 'path', line: L.path, v: v, msg: msg });
  });
  out.push({ type: 'done', line: null, msg: 'Hoàn tất! Tìm thấy đường đi từ S tới E: ' + (cells.length - 1) + ' bước, ' + cells.length + ' ô, đã duyệt ' + closed + ' ô.' });
}

// algo: 'greedy' | 'dfs'
function steps(g, algo) {
  const L = LINES[algo], dfs = algo === 'dfs', q = dfs ? 'ngăn xếp' : 'PQ';
  const n = g.rows * g.cols, st = new Array(n).fill(0), gv = new Array(n).fill(-1), par = new Array(n).fill(-1);
  const H = function (v) { return dfs ? 0 : R.manh(g, v, g.goal); };
  const out = [], recs = [];
  let seq = 0, closed = 0;
  const open = function (v, from, g2, old) {
    const key = dfs ? g2 : H(v), where = dfs ? 'đỉnh ngăn xếp' : 'PQ';
    let msg;
    if (from === null) msg = 'Bắt đầu: đưa S ' + at(g, v) + ' vào ' + q + ' với g = 0' + (dfs ? '' : ', h = ' + H(v));
    else if (dfs) {
      msg = old === undefined ? 'Đẩy ' + at(g, v) + ' lên đỉnh ngăn xếp: g = ' + g2 + ', cha = ' + at(g, from)
        : 'Đẩy lại ' + at(g, v) + ' lên đỉnh ngăn xếp: g = ' + g2 + ' (cũ ' + old + '), cha = ' + at(g, from) + '; bản ghi cũ nằm lại bên dưới';
    } else msg = 'Đưa ' + at(g, v) + ' vào ' + where + ': g = ' + g2 + ', cha = ' + at(g, from) + ', h = ' + H(v);
    out.push({ type: 'open', line: from === null ? L.open0 : L.open, v: v, from: from, g: g2, f: key, msg: msg });
    recs.push([key, g2, seq++, v]);
    gv[v] = g2; par[v] = from === null ? -1 : from; st[v] = 1;
  };
  open(g.start, null, 0);
  while (recs.length) {
    const rec = recs.splice(pick(recs, algo), 1)[0], u = rec[3];
    if (st[u] === 2) {
      out.push({ type: 'skip', line: L.skip, v: u, g: rec[1], msg: 'Lấy ' + at(g, u) + ' khỏi đỉnh ngăn xếp: bản ghi cũ (g = ' + rec[1] + '), ô đã duyệt với g = ' + gv[u] + ' → bỏ qua' });
      continue;
    }
    st[u] = 2; closed++;
    out.push({ type: 'close', line: L.close, v: u, g: rec[1], msg: dfs ? 'Lấy ' + at(g, u) + ' khỏi đỉnh ngăn xếp (g = ' + rec[1] + '), đánh dấu đã duyệt'
      : 'Lấy ' + at(g, u) + ' có h nhỏ nhất khỏi PQ (h = ' + rec[0] + ', g = ' + rec[1] + '), đánh dấu đã duyệt' });
    if (u === g.goal) { finish(g, algo, out, gv, par, closed); return out; }
    R.around(g, u).forEach(function (nb) {
      const v = nb.v, head = 'Xét ô kề bên ' + DIR[nb.d] + ' ' + at(g, v) + ': ', s = st[v];
      let tail;
      if (s === 2) tail = 'đã duyệt → bỏ qua';
      else if (dfs) tail = s === 1 ? 'đã có trong ngăn xếp nhưng chưa duyệt → đẩy lại lên đỉnh' : 'chưa thăm → đẩy vào ngăn xếp';
      else tail = s === 1 ? 'đã có trong PQ → bỏ qua' : 'chưa thăm → đưa vào PQ';
      out.push({ type: 'check', line: L.check, u: u, v: v, msg: head + tail });
      if (s === 2 || (!dfs && s === 1)) return;
      open(v, u, gv[u] + 1, dfs && s === 1 ? gv[v] : undefined);
    });
  }
  out.push({ type: 'notFound', line: L.notFound, msg: (dfs ? 'Ngăn xếp' : 'PQ') + ' rỗng mà chưa tới E → không có đường đi từ S tới E' });
  out.push({ type: 'done', line: null, msg: 'Hoàn tất! Không có đường đi từ S tới E; đã duyệt ' + closed + ' ô.' });
  return out;
}

module.exports = { steps: steps, LINES: LINES };
