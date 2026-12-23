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

  // ---------- Kết luận của thuật toán duyệt toàn đồ thị (cùng chữ với msg done và cột "Kết luận") ----------
  // ' → ' khi có hướng, ' – ' khi vô hướng
  function arrow(input) { return input.directed ? ' → ' : ' – '; }

  // {0, 1}
  function set(a) { return '{' + a.join(', ') + '}'; }

  // Chu trình nodes khép lại ở đỉnh đầu: 0 – 1 – 3 – 2 – 0
  function cycleText(input, nodes) { return nodes.concat([nodes[0]]).join(arrow(input)); }

  // groups: mảng các thành phần (mỗi thành phần là mảng đỉnh tăng dần)
  function components(groups) {
    return groups.length + ' thành phần: ' + groups.map(set).join(', ');
  }

  function cycle(input, nodes) {
    return nodes ? 'Có chu trình: ' + cycleText(input, nodes) : 'Không có chu trình';
  }

  function bipartite(input, a, b, nodes) {
    if (nodes) return 'Không hai phía: chu trình lẻ ' + cycleText(input, nodes);
    return 'Hai phía: A = ' + set(a) + ', B = ' + set(b);
  }

  // list: thứ tự tô-pô; stuck: đỉnh kẹt (Kahn, rỗng/null nếu không); nodes: chu trình tìm được (DFS) hoặc null
  function topo(input, list, stuck, nodes) {
    if (nodes) return 'Không có thứ tự tô-pô: có chu trình ' + cycleText(input, nodes);
    if (stuck && stuck.length > 0) return 'Không có thứ tự tô-pô: ' + stuck.length + ' đỉnh kẹt do chu trình ' + set(stuck);
    return 'Thứ tự tô-pô: ' + list.join(' → ');
  }

  // Kết luận từ state cuối (cột "Kết luận"): suy từ comp, depth, popped, cycle theo state.task
  function conclusion(s) {
    const verts = [];
    for (let v = 0; v < s.n; v++) verts.push(v);
    const nodes = s.cycle ? s.cycle.nodes : null;
    if (s.task === 'components') {
      const groups = [];
      for (let c = 1; c <= s.compCount; c++) groups.push(verts.filter(function (v) { return s.comp[v] === c; }));
      return components(groups);
    }
    if (s.task === 'cycle') return cycle(s, nodes);
    if (s.task === 'bipartite') {
      const seen = verts.filter(function (v) { return s.depth[v] >= 0; });
      return bipartite(s, seen.filter(function (v) { return s.depth[v] % 2 === 0; }),
        seen.filter(function (v) { return s.depth[v] % 2 === 1; }), nodes);
    }
    if (s.task === 'topo-kahn') return topo(s, s.popped, verts.filter(function (v) { return s.orderOf[v] < 0; }), null);
    if (s.task === 'topo-dfs') return topo(s, s.popped.slice().reverse(), null, nodes);
    return '—';
  }

  AS.graphMsg = {
    list: list, visit: visit, edge: edge, done: done,
    arrow: arrow, set: set, cycleText: cycleText, components: components, cycle: cycle,
    bipartite: bipartite, topo: topo, conclusion: conclusion
  };
})(window.AlgoSim);
