/* DFS: duyệt theo chiều sâu bản đệ quy (mô phỏng bằng ngăn xếp khung), tiền thứ tự, kề tăng dần, chỉ thành phần chứa s. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;

  function* run(input) {
    const adj = AS.graphData.neighbors(input);
    const seen = Array(input.n).fill(false);
    const order = [];
    const frames = []; // mỗi khung: { u, k } với k = vị trí kế tiếp trong adj[u]
    const stack = function () { return M.list(frames.map(function (f) { return f.u; })); };

    // Vào lời gọi DFS(v): đẩy v lên ngăn xếp rồi đánh dấu đã thăm
    function* enter(v, from) {
      frames.push({ u: v, k: 0 });
      yield { type: 'push', line: 2, v: v, ds: 'stack', msg: 'Gọi DFS(' + v + '): đẩy ' + v + ' lên ngăn xếp: S = ' + stack() };
      seen[v] = true;
      order.push(v);
      yield { type: 'visit', line: 3, v: v, from: from, msg: M.visit(v, from, order.length) };
    }

    yield* enter(input.start, null);
    while (frames.length > 0) {
      const f = frames[frames.length - 1];
      if (f.k < adj[f.u].length) {
        const v = adj[f.u][f.k++];
        const fresh = !seen[v];
        yield { type: 'edge', line: 5, u: f.u, v: v, msg: M.edge(input, f.u, v, fresh) };
        if (fresh) yield* enter(v, f.u);
      } else {
        frames.pop();
        yield { type: 'pop', line: 7, v: f.u, ds: 'stack', msg: 'Đỉnh ' + f.u + ' đã xét hết đỉnh kề → quay lui, lấy ' + f.u + ' khỏi ngăn xếp: S = ' + stack() };
      }
    }
    yield { type: 'done', line: null, msg: M.done(input, order) };
  }

  // Thứ tự thăm và cây cha phải bằng duyệt tham chiếu
  function verify(input, finalState) {
    const ref = AS.graphData.traverse(input, 'dfs');
    if (finalState.order.join(',') !== ref.order.join(',')) {
      return 'Thứ tự thăm DFS sai: được [' + finalState.order.join(', ') + '], cần [' + ref.order.join(', ') + ']';
    }
    for (let v = 0; v < input.n; v++) {
      if (finalState.parent[v] !== ref.parent[v]) {
        return 'Cha của đỉnh ' + v + ' sai: được ' + finalState.parent[v] + ', cần ' + ref.parent[v];
      }
    }
    return null;
  }

  AS.register({
    id: 'dfs', category: 'graph', name: 'Depth-First Search (DFS)',
    complexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    shortestPath: false, wholeGraph: false, weighted: false,
    legendTags: ['finished', 'reach', 'tree'],
    description: 'Duyệt theo chiều sâu: từ đỉnh đang xét, đi ngay sang đỉnh kề chưa thăm đầu tiên và tiếp tục đi sâu; khi hết đường thì quay lui. Dùng ngăn xếp (chính là ngăn xếp lời gọi đệ quy), nên ngăn xếp luôn là đường đi từ đỉnh bắt đầu tới đỉnh hiện tại. Cây DFS không bảo đảm đường đi ít cạnh nhất.',
    pseudocode: [
      'hàm DFS(u):',
      '  đẩy u lên S',
      '  đánh dấu u đã thăm',
      '  với mỗi v kề u (tăng dần):',
      '    nếu v chưa thăm:',
      '      cha[v] ← u; DFS(v)',
      '  lấy u khỏi S (quay lui)',
      'cha[s] ← −1; DFS(s)'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
