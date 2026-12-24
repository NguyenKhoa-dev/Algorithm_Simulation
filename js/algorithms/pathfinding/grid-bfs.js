/* Breadth-First Search (BFS) trên lưới: hàng đợi FIFO, bỏ qua chi phí ô, dừng khi lấy E ra. Không đọc input.cost. */
(function (AS) {
  'use strict';

  const D = AS.gridData;
  const M = AS.gridMsg;
  const MODE = 'bfs';

  function* run(input) {
    const n = input.rows * input.cols;
    const S = input.start;
    const E = input.goal;
    const status = new Array(n).fill(0);
    const g = new Array(n).fill(-1);
    const parent = new Array(n).fill(-1);
    const queue = [S];
    let head = 0;
    let closed = 0;
    status[S] = 1;
    g[S] = 0;
    yield { type: 'open', line: 1, v: S, from: null, g: 0, f: 0, msg: M.openRoot(input, MODE, S, 0, 0) };
    while (head < queue.length) {
      const u = queue[head++];
      status[u] = 2;
      closed++;
      yield { type: 'close', line: 3, v: u, g: g[u], msg: M.close(input, MODE, u, g[u]) };
      if (u === E) {
        yield { type: 'found', line: 5, v: E, g: g[E], msg: M.found(input, MODE, E, g[E]) };
        const trace = M.pathSteps(input, parent, 6);
        yield* trace;
        yield { type: 'done', line: null, msg: M.done(MODE, true, g[E], trace.length, closed) };
        return;
      }
      for (const nb of D.neighbors(input, u)) {
        const v = nb.v;
        const kind = status[v] === 0 ? 'fresh' : status[v] === 1 ? 'queued' : 'closed';
        yield { type: 'check', line: 8, u: u, v: v, msg: M.check(input, MODE, nb.d, v, { kind: kind }) };
        if (kind !== 'fresh') continue;
        status[v] = 1;
        g[v] = g[u] + D.stepCost(input, v, false);
        parent[v] = u;
        queue.push(v);
        yield { type: 'open', line: 9, v: v, from: u, g: g[v], f: g[v], msg: M.open(input, MODE, v, u, g[v], 0, g[v]) };
      }
    }
    yield { type: 'notFound', line: 10, msg: M.notFound(MODE) };
    yield { type: 'done', line: null, msg: M.done(MODE, false, -1, 0, closed) };
  }

  // So khớp tham chiếu, rồi chứng nhận độc lập: đường đi ít bước nhất
  function verify(input, st) {
    const ref = AS.gridRef.search(input, { priority: 'g', weighted: false });
    if (st.order.join(',') !== ref.order.join(',')) return 'BFS lưới: thứ tự duyệt khác tham chiếu';
    if (st.path.join(',') !== ref.path.join(',')) return 'BFS lưới: đường đi khác tham chiếu';
    if (st.seq !== ref.opens) return 'BFS lưới: số lượt vào hàng đợi ' + st.seq + ', tham chiếu ' + ref.opens;
    const skips = st.seq - st.order.length - st.open.length; // K = O − C − R
    if (skips !== 0 || ref.skips !== 0) return 'BFS lưới: không được có bản ghi cũ (skip)';
    const checks = st.order.reduce(function (sum, u) { return sum + (u === input.goal ? 0 : D.neighbors(input, u).length); }, 0);
    if (checks !== ref.checks) return 'BFS lưới: số ô kề đã xét ' + checks + ', tham chiếu ' + ref.checks;
    const mm = AS.gridRef.minMoves(input);
    if (st.outcome === 'found' ? st.path.length - 1 !== mm : mm !== -1) return 'BFS lưới: đường đi không ít bước nhất (nhỏ nhất ' + mm + ')';
    return null;
  }

  AS.register({
    id: 'grid-bfs', category: 'pathfinding', name: 'Breadth-First Search (BFS)',
    complexity: { best: 'O(1)', avg: 'O(V)', worst: 'O(V)', space: 'O(V)' },
    weighted: false, optimal: false, heuristic: false, priority: 'g', legendTags: ['label-g'],
    description: 'Lan rộng từ S theo từng lớp bằng hàng đợi (vào trước ra trước): các ô cách S 1 bước, rồi 2 bước, cứ thế. Mỗi ô được đánh dấu ngay khi vào hàng đợi nên chỉ vào một lần. BFS coi mọi bước có giá 1 nên tìm được đường đi ít ô nhất, nhưng không bảo đảm chi phí nhỏ nhất khi lưới có ô chi phí cao.',
    explain: {
      idea: 'Giống giọt mực nhỏ xuống giấy: vết loang đều ra mọi phía, chạm các ô cách S 1 bước trước, rồi tới các ô cách 2 bước, 3 bước... Vòng loang đầu tiên chạm tới E cho biết số bước ít nhất từ S tới E.',
      steps: [
        'Đưa S vào hàng đợi Q (như xếp hàng: ô vào trước được xử lý trước).',
        'Lấy ô ở đầu Q ra và đánh dấu đã duyệt; nếu đó là E thì dừng.',
        'Xét 4 ô kề theo thứ tự trên, phải, dưới, trái; bỏ qua tường và ô đã từng vào Q.',
        'Với ô kề mới: số bước g = g của ô hiện tại + 1, nhớ ô cha rồi xếp vào cuối Q.',
        'Khi lấy được E, lần theo ô cha từ E ngược về S để có đường đi; Q rỗng mà chưa gặp E là không có đường.'
      ],
      pros: [
        'Luôn tìm được đường đi qua ít ô nhất (ít bước nhất).',
        'Đơn giản, chỉ cần một hàng đợi; mỗi ô vào Q đúng một lần nên chạy O(V), V là số ô.'
      ],
      cons: [
        'Bỏ qua chi phí ô: đường ít bước nhất có thể đi qua ô chi phí 9, không phải đường rẻ nhất.',
        'Loang đều mọi hướng, kể cả hướng ngược với E, nên thường duyệt rất nhiều ô.'
      ],
      whenToUse: 'Dùng khi mọi bước đi có giá như nhau (lưới không có ô chi phí cao) và cần đường ít bước nhất, ví dụ tìm lối ra ngắn nhất trong mê cung.'
    },
    pseudocode: [
      'đưa S vào Q; g[S] ← 0; cha[S] ← null',
      'trong khi Q khác rỗng:',
      '  u ← lấy đầu Q; đánh dấu u đã duyệt',
      '  nếu u = E:',
      '    báo tìm thấy: g[E] bước',
      '    truy vết từ E theo cha[] về S; dừng',
      '  với mỗi ô kề v của u (trên, phải, dưới, trái):',
      '    nếu v chưa thăm (chưa vào Q):',
      '      g[v] ← g[u] + 1; cha[v] ← u; đưa v vào Q',
      'báo không có đường đi từ S tới E'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
