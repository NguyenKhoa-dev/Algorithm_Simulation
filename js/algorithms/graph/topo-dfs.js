/* Topological Sort (DFS): DFS đệ quy ba màu trên toàn đồ thị có hướng; đỉnh xong được thêm vào đầu L; gặp đỉnh xám thì có chu trình, dừng. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;

  function* run(input) {
    const adj = AS.graphData.neighbors(input);
    const seen = Array(input.n).fill(false);
    const onStack = Array(input.n).fill(false);
    const frames = []; // mỗi khung: { u, k } với k = vị trí kế tiếp trong adj[u]
    const L = [];
    let count = 0;
    let trees = 0;
    const stack = function () { return M.list(frames.map(function (f) { return f.u; })); };

    // Vào DFS(v): đẩy lên ngăn xếp (xám) rồi đánh dấu đã thăm
    function* enter(v, from) {
      frames.push({ u: v, k: 0 });
      onStack[v] = true;
      yield { type: 'push', line: 2, v: v, ds: 'stack', msg: 'Gọi DFS(' + v + '): đẩy ' + v + ' lên ngăn xếp: S = ' + stack() };
      seen[v] = true;
      count++;
      const msg = from === null
        ? 'Đỉnh ' + v + ' chưa thăm → mở cây DFS thứ ' + trees + ' từ ' + v + ': đánh dấu đã thăm (thứ tự ' + count + ')'
        : 'Đánh dấu đỉnh ' + v + ' đã thăm (thứ tự ' + count + '), cha của ' + v + ' là ' + from;
      yield { type: 'visit', line: 3, v: v, from: from, msg: msg };
    }

    for (let x = 0; x < input.n; x++) {
      if (seen[x]) continue;
      trees++;
      yield* enter(x, null);
      while (frames.length > 0) {
        const f = frames[frames.length - 1];
        const u = f.u;
        if (f.k >= adj[u].length) {
          frames.pop();
          onStack[u] = false;
          L.unshift(u);
          yield { type: 'pop', line: 7, v: u, ds: 'stack', msg: 'Đỉnh ' + u + ' đã xét hết đỉnh kề → lấy ' + u + ' khỏi ngăn xếp (đã xong), thêm ' + u + ' vào đầu L: S = ' + stack() + ', L = ' + M.list(L) };
          continue;
        }
        const v = adj[u][f.k++];
        const pre = 'Xét cạnh ' + u + ' → ' + v + ': ';
        if (onStack[v]) {
          const nodes = frames.slice(frames.findIndex(function (g) { return g.u === v; })).map(function (g) { return g.u; });
          yield { type: 'edge', line: 5, u: u, v: v, msg: pre + 'đỉnh ' + v + ' đang trong ngăn xếp (xám) → phát hiện chu trình' };
          yield { type: 'cycle', line: 5, u: u, v: v, msg: 'Cạnh ' + u + ' → ' + v + ' quay về đỉnh ' + v + ' đang trong ngăn xếp: có chu trình ' + M.cycleText(input, nodes) + ', nên không có thứ tự tô-pô. Dừng.' };
          yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.topo(input, [], null, nodes) + '.' };
          return;
        }
        if (!seen[v]) {
          yield { type: 'edge', line: 6, u: u, v: v, msg: M.edge(input, u, v, true) };
          yield* enter(v, u);
        } else {
          yield { type: 'edge', line: 6, u: u, v: v, msg: pre + 'đỉnh ' + v + ' đã xong (đã ở trong L) → bỏ qua' };
        }
      }
    }
    yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.topo(input, L, null, null) + '.' };
  }

  function isPrefix(part, whole) { return part.length <= whole.length && part.every(function (x, i) { return x === whole[i]; }); }

  // So khớp rừng DFS tham chiếu và chứng nhận: thứ tự tô-pô hợp lệ, hoặc chu trình nằm trên ngăn xếp và không bỏ sót cạnh ngược
  function verify(input, fs) {
    const R = AS.graphRef;
    const ref = R.forest(input, 'dfs');
    const cyc = fs.cycle;
    if ((cyc !== null) !== R.hasCycle(input)) return 'Kết luận chu trình sai: thuật toán báo ' + (cyc ? 'có' : 'không') + ', tham chiếu ' + (cyc ? 'không' : 'có');
    const same = function (x, y) { return cyc === null ? x.join() === y.join() : isPrefix(x, y); };
    if (!same(fs.order, ref.order)) return 'Thứ tự thăm sai: được [' + fs.order.join(', ') + '], cần [' + ref.order.join(', ') + ']';
    for (const v of fs.order) if (fs.parent[v] !== ref.parent[v]) return 'Cha của đỉnh ' + v + ' sai: được ' + fs.parent[v] + ', cần ' + ref.parent[v];
    if (!same(fs.popped, ref.popped)) return 'Thứ tự xong (pop) sai: được [' + fs.popped.join(', ') + '], cần [' + ref.popped.join(', ') + ']';
    if (cyc === null) {
      const L = fs.popped.slice().reverse();
      return R.isTopoOrder(input, L) ? null : 'Danh sách L = [' + L.join(', ') + '] không phải thứ tự tô-pô';
    }
    const at = fs.frontier.indexOf(cyc.v);
    if (at < 0 || fs.frontier[fs.frontier.length - 1] !== cyc.u || fs.frontier.slice(at).join() !== cyc.nodes.join()) {
      return 'Chu trình không khớp ngăn xếp: nodes [' + cyc.nodes.join(', ') + '], ngăn xếp [' + fs.frontier.join(', ') + ']';
    }
    for (let k = 0; k < input.edges.length; k++) {
      const a = input.edges[k][0];
      const b = input.edges[k][1];
      if (!fs.examined[k] || (a === cyc.u && b === cyc.v)) continue;
      for (let x = a; x >= 0; x = fs.parent[x]) if (x === b) return 'Bỏ sót chu trình ở cạnh ' + a + ' → ' + b;
    }
    return null;
  }

  AS.register({
    id: 'topo-dfs', category: 'graph', name: 'Topological Sort (DFS)',
    complexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    shortestPath: false, wholeGraph: true, weighted: false, task: 'topo-dfs',
    requires: { directed: true }, legendTags: ['finished', 'tree', 'cycle'],
    description: 'Sắp xếp tô-pô bằng DFS: duyệt theo chiều sâu toàn đồ thị có hướng; khi một đỉnh đã xét hết đỉnh kề (quay lui) thì đưa nó vào đầu danh sách L, nên L cuối cùng là thứ tự tô-pô (đảo ngược thứ tự xong). Dùng ngăn xếp lời gọi đệ quy với ba màu trắng/xám/đen; gặp cạnh tới đỉnh xám (đang trong ngăn xếp) nghĩa là có chu trình, không tồn tại thứ tự tô-pô.',
    pseudocode: [
      'hàm DFS(u):',
      '  đẩy u lên S (u thành xám)',
      '  đánh dấu u đã thăm',
      '  với mỗi v kề u (tăng dần):',
      '    nếu v đang trong S: có chu trình u → v; dừng',
      '    nếu v chưa thăm: cha[v] ← u; DFS(v)',
      '  lấy u khỏi S (u thành đen); thêm u vào đầu L',
      'L ← []',
      'với mỗi x = 0..n−1:',
      '  nếu x chưa thăm: cha[x] ← −1; DFS(x)',
      'trả về L (thứ tự tô-pô)'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
