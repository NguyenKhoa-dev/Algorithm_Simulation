/* Depth-First Search (DFS) trên lưới: ngăn xếp tường minh, đánh dấu khi lấy ra, mở lại ô đang ở ngăn xếp.
   Bỏ qua chi phí ô (weighted: false), không đọc input.cost, dừng khi lấy E ra. */
(function (AS) {
  'use strict';

  const D = AS.gridData;
  const M = AS.gridMsg;
  const MODE = 'dfs';

  function* run(input) {
    const n = input.rows * input.cols;
    const S = input.start;
    const E = input.goal;
    const status = new Array(n).fill(0);
    const g = new Array(n).fill(-1);
    const parent = new Array(n).fill(-1);
    const stack = [[S, 0]];
    let closed = 0;
    status[S] = 1;
    g[S] = 0;
    yield { type: 'open', line: 1, v: S, from: null, g: 0, f: 0, msg: M.openRoot(input, MODE, S, 0, 0) };
    while (stack.length > 0) {
      const rec = stack.pop();
      const u = rec[0];
      if (status[u] === 2) {
        yield { type: 'skip', line: 4, v: u, g: rec[1], msg: M.skip(input, u, rec[1], g[u], MODE) };
        continue;
      }
      status[u] = 2;
      closed++;
      yield { type: 'close', line: 5, v: u, g: rec[1], msg: M.close(input, MODE, u, rec[1], rec[1]) };
      if (u === E) {
        yield { type: 'found', line: 7, v: E, g: g[E], msg: M.found(input, MODE, E, g[E]) };
        const trace = M.pathSteps(input, parent, 8);
        yield* trace;
        yield { type: 'done', line: null, msg: M.done(MODE, true, g[E], trace.length, closed) };
        return;
      }
      for (const nb of D.neighbors(input, u)) {
        const v = nb.v;
        const kind = status[v] === 2 ? 'closed' : status[v] === 1 ? 'queued' : 'fresh';
        yield { type: 'check', line: 10, u: u, v: v, msg: M.check(input, MODE, nb.d, v, { kind: kind }) };
        if (kind === 'closed') continue;
        const old = kind === 'queued' ? g[v] : undefined;
        g[v] = g[u] + 1;
        parent[v] = u;
        status[v] = 1;
        stack.push([v, g[v]]);
        yield { type: 'open', line: 11, v: v, from: u, g: g[v], f: g[v], msg: M.open(input, MODE, v, u, g[v], 0, g[v], old) };
      }
    }
    yield { type: 'notFound', line: 12, msg: M.notFound(MODE) };
    yield { type: 'done', line: null, msg: M.done(MODE, false, -1, 0, closed) };
  }

  // So khớp tham chiếu; chứng nhận: cha của mỗi ô đã duyệt (≠ S) là ô kề duyệt gần nhất trước nó; kết luận có/không đường
  function verify(input, st) {
    const ref = AS.gridRef.search(input, { priority: 'lifo', weighted: false });
    if (st.order.join(',') !== ref.order.join(',')) return 'DFS lưới: thứ tự duyệt khác tham chiếu';
    if (st.path.join(',') !== ref.path.join(',')) return 'DFS lưới: đường đi khác tham chiếu';
    if (st.seq !== ref.opens) return 'DFS lưới: số lượt vào ngăn xếp ' + st.seq + ', tham chiếu ' + ref.opens;
    const skips = st.seq - st.order.length - st.open.length; // K = O − C − R
    if (skips !== ref.skips) return 'DFS lưới: số bản ghi cũ bị bỏ ' + skips + ', tham chiếu ' + ref.skips;
    const checks = st.order.reduce(function (sum, u) { return sum + (u === input.goal ? 0 : D.neighbors(input, u).length); }, 0);
    if (checks !== ref.checks) return 'DFS lưới: số ô kề đã xét ' + checks + ', tham chiếu ' + ref.checks;
    const C = input.cols;
    const adj = function (a, b) { return Math.abs(((a / C) | 0) - ((b / C) | 0)) + Math.abs(a % C - b % C) === 1; };
    for (let i = 1; i < st.order.length; i++) {
      let j = i - 1;
      while (j >= 0 && !adj(st.order[j], st.order[i])) j--;
      if (j < 0 || st.parent[st.order[i]] !== st.order[j]) return 'DFS lưới: cha của ô ' + st.order[i] + ' không phải ô kề duyệt gần nhất';
    }
    if ((st.outcome === 'found') !== (AS.gridRef.minMoves(input) !== -1)) return 'DFS lưới: kết luận có/không có đường sai';
    return null;
  }

  AS.register({
    id: 'grid-dfs', category: 'pathfinding', name: 'Depth-First Search (DFS)',
    complexity: { best: 'O(1)', avg: 'O(V)', worst: 'O(V)', space: 'O(V)' },
    weighted: false, optimal: false, heuristic: false, priority: 'lifo', legendTags: ['label-g'],
    description: 'Đi sâu theo một hướng bằng ngăn xếp (vào sau ra trước): luôn đi tiếp từ ô kề được đẩy vào sau cùng, chỉ quay lui khi bị kẹt. Ô được đánh dấu khi lấy ra nên có thể bị đẩy vào nhiều lần; bản ghi cũ bị bỏ qua. DFS không bảo đảm đường đi ngắn nhất hay chi phí nhỏ nhất: đường tìm được thường dài và vòng vèo.',
    explain: {
      idea: 'Như đi mê cung kiểu cứ đâm theo một lối tới khi cụt mới quay lại ngã rẽ gần nhất để thử lối khác. DFS dùng ngăn xếp (như chồng đĩa: đĩa đặt lên sau được lấy ra trước) để nhớ các ô đang chờ đi tiếp.',
      steps: [
        'Đẩy S lên ngăn xếp St.',
        'Lấy ô trên đỉnh St; nếu ô đó đã duyệt thì bỏ qua (bản ghi cũ), ngược lại đánh dấu đã duyệt.',
        'Nếu ô vừa lấy là E thì dừng và lần theo ô cha từ E về S để có đường đi.',
        'Xét 4 ô kề trên, phải, dưới, trái; ô chưa duyệt (kể cả ô đang chờ) được ghi ô cha rồi đẩy lên đỉnh St.',
        'Ô kề đẩy sau cùng (bên trái) được đi tiếp trước; St rỗng mà chưa tới E là không có đường.'
      ],
      pros: [
        'Chỉ cần một ngăn xếp, cài đặt đơn giản, chạy O(V) với V là số ô.',
        'Luôn trả lời đúng có hay không có đường từ S tới E.'
      ],
      cons: [
        'Không bảo đảm đường ít bước nhất hay rẻ nhất; đường thường vòng vèo, có thể rất dài.',
        'Bỏ qua chi phí ô, không biết hướng của E; kết quả phụ thuộc thứ tự xét ô kề.'
      ],
      whenToUse: 'Dùng khi chỉ cần biết có đường hay không, hoặc để khám phá và sinh mê cung; không nên dùng khi cần đường ngắn hay rẻ.'
    },
    pseudocode: [
      'đẩy S vào ngăn xếp St; g[S] ← 0; cha[S] ← null',
      'trong khi St khác rỗng:',
      '  u ← lấy đỉnh St',
      '  nếu u đã duyệt: bỏ qua (bản ghi cũ)',
      '  đánh dấu u đã duyệt',
      '  nếu u = E:',
      '    báo tìm thấy: g[E] bước',
      '    truy vết từ E theo cha[] về S; dừng',
      '  với mỗi ô kề v của u (trên, phải, dưới, trái):',
      '    nếu v chưa duyệt:',
      '      g[v] ← g[u] + 1; cha[v] ← u; đẩy v lên đỉnh St',
      'báo không có đường đi từ S tới E'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
