/* Mẫu giải thích (msg) dùng chung cho các thuật toán duyệt đồ thị (AlgoSim.graphMsg). */
(function (AS) {
  'use strict';

  // [a, b, c]
  function list(a) { return '[' + a.join(', ') + ']'; }

  // Đỉnh đầu tiên (gốc) hoặc đỉnh khác với cha; k = thứ tự thăm (1-based)
  function visit(v, from, k) {
    if (from === null) return 'Bắt đầu từ đỉnh s = ' + v + ': đánh dấu đã thăm (thứ tự ' + k + ')';
    return 'Đánh dấu đỉnh ' + v + ' đã thăm (thứ tự ' + k + '), cha của ' + v + ' là ' + from;
  }

  // Xét cạnh u – v (vô hướng) hoặc u → v (có hướng)
  function edge(input, u, v, fresh) {
    const arrow = input.directed ? ' → ' : ' – ';
    return 'Xét cạnh ' + u + arrow + v + ': đỉnh ' + v + (fresh ? ' chưa thăm → thăm ' + v : ' đã thăm → bỏ qua');
  }

  // Thông báo kết thúc; liệt kê đỉnh không tới được nếu có
  function done(input, order) {
    const n = input.n;
    const o = order.join(' → ');
    if (order.length === n) return 'Hoàn tất! Đã thăm cả ' + n + ' đỉnh theo thứ tự: ' + o + '.';
    const seen = {};
    order.forEach(function (v) { seen[v] = true; });
    const miss = [];
    for (let v = 0; v < n; v++) if (!seen[v]) miss.push(v);
    return 'Hoàn tất! Đã thăm ' + order.length + '/' + n + ' đỉnh theo thứ tự: ' + o +
      '. Không tới được từ đỉnh ' + input.start + ': ' + miss.join(', ') + '.';
  }

  AS.graphMsg = { list: list, visit: visit, edge: edge, done: done };
})(window.AlgoSim);
