/* Mẫu giải thích (msg) tiếng Việt của nhóm Tìm đường (AlgoSim.gridMsg).
   mode: 'bfs' (hàng đợi Q) | 'dijkstra' (PQ, khóa g) | 'astar' (PQ, khóa f = g + h). */
(function (AS) {
  'use strict';

  const D = AS.gridData;
  const DIR_NAMES = ['trên', 'phải', 'dưới', 'trái'];

  function cell(g, k) {
    const p = D.rc(g, k);
    return '(' + p[0] + ', ' + p[1] + ')';
  }

  function dir(d) { return DIR_NAMES[d]; }

  function queue(mode) { return mode === 'bfs' ? 'hàng đợi Q' : 'PQ'; }

  // Đuôi ", h = …, f = …" chỉ có ở A*
  function hf(mode, h, f) { return mode === 'astar' ? ', h = ' + h + ', f = ' + f : ''; }

  function openRoot(g, mode, v, h, f) {
    return 'Bắt đầu: đưa S ' + cell(g, v) + ' vào ' + queue(mode) + ' với g = 0' + hf(mode, h, f);
  }

  // info.kind: closed | queued | fresh | improve | keep; gu, w, gNew, old cho các nhánh có tính g mới
  function check(g, mode, d, v, info) {
    const head = 'Xét ô kề bên ' + dir(d) + ' ' + cell(g, v) + ': ';
    const calc = 'g mới = ' + info.gu + ' + ' + info.w + ' = ' + info.gNew;
    switch (info.kind) {
      case 'closed': return head + 'đã duyệt → bỏ qua';
      case 'queued': return head + 'đã có trong hàng đợi → bỏ qua';
      case 'fresh': return head + (mode === 'bfs' ? 'chưa thăm → đưa vào hàng đợi' : 'chưa thăm, ' + calc + ' → cập nhật');
      case 'improve': return head + calc + ' < ' + info.old + ' → cập nhật';
      default: return head + calc + ' ≥ ' + info.old + ' → giữ nguyên';
    }
  }

  // old = g cũ khi cải thiện (undefined nếu đưa vào lần đầu)
  function open(g, mode, v, from, gv, h, f, old) {
    const hfText = hf(mode, h, f);
    if (old !== undefined) {
      return 'Cập nhật ' + cell(g, v) + ': g = ' + gv + ' (cũ ' + old + '), cha = ' + cell(g, from) + '; thêm bản ghi mới vào PQ' + hfText;
    }
    return 'Đưa ' + cell(g, v) + ' vào ' + queue(mode) + ': g = ' + gv + ', cha = ' + cell(g, from) + hfText;
  }

  function close(g, mode, v, gv, f) {
    if (mode === 'bfs') return 'Lấy ' + cell(g, v) + ' khỏi đầu hàng đợi (g = ' + gv + '), đánh dấu đã duyệt';
    if (mode === 'dijkstra') return 'Lấy ' + cell(g, v) + ' có g nhỏ nhất khỏi PQ (g = ' + gv + '), đánh dấu đã duyệt';
    return 'Lấy ' + cell(g, v) + ' có f nhỏ nhất khỏi PQ (f = ' + f + ', g = ' + gv + '), đánh dấu đã duyệt';
  }

  function skip(g, v, gv, gCur) {
    return 'Lấy ' + cell(g, v) + ' khỏi PQ: bản ghi cũ (g = ' + gv + '), ô đã duyệt với g = ' + gCur + ' → bỏ qua';
  }

  function found(g, mode, v, gv) {
    return cell(g, v) + ' là đích E → tìm thấy đường đi, ' + (mode === 'bfs' ? gv + ' bước' : 'chi phí ' + gv);
  }

  function notFound(mode) {
    return (mode === 'bfs' ? 'Hàng đợi' : 'PQ') + ' rỗng mà chưa tới E → không có đường đi từ S tới E';
  }

  // Các step path từ E về S theo mảng cha; line = dòng mã giả của bước truy vết
  function pathSteps(g, parent, line) {
    const cells = [];
    for (let x = g.goal; x !== -1; x = parent[x]) cells.push(x);
    return cells.map(function (v, i) {
      let msg = 'Truy vết: ' + cell(g, v) + ' thuộc đường đi';
      if (i === 0) msg = 'Truy vết từ đích E ' + cell(g, v) + ' theo cha';
      else if (i === cells.length - 1) msg = 'Về tới S ' + cell(g, v) + ': đường đi gồm ' + cells.length + ' ô';
      return { type: 'path', line: line, v: v, msg: msg };
    });
  }

  // found: gv = g[E]; len = số ô trên đường; closed = số ô đã duyệt
  function done(mode, isFound, gv, len, closed) {
    if (!isFound) return 'Hoàn tất! Không có đường đi từ S tới E; đã duyệt ' + closed + ' ô.';
    const head = 'Hoàn tất! Tìm thấy đường đi từ S tới E: ';
    return head + (mode === 'bfs' ? (len - 1) + ' bước' : 'chi phí ' + gv) + ', ' + len + ' ô, đã duyệt ' + closed + ' ô.';
  }

  AS.gridMsg = {
    cell: cell, dir: dir, queue: queue, openRoot: openRoot, check: check, open: open, close: close, skip: skip,
    found: found, notFound: notFound, pathSteps: pathSteps, done: done
  };
})(window.AlgoSim);
