/* A* (Manhattan) trên lưới: hàng đợi ưu tiên lazy theo f = g + h, không mở lại ô đã duyệt, dừng khi lấy E ra. */
(function (AS) {
  'use strict';

  const D = AS.gridData;
  const M = AS.gridMsg;
  const MODE = 'astar';

  function* run(input) {
    const n = input.rows * input.cols;
    const S = input.start;
    const E = input.goal;
    const h = function (v) { return D.manhattan(input, v, E); };
    const status = new Array(n).fill(0);
    const g = new Array(n).fill(-1);
    const parent = new Array(n).fill(-1);
    const pq = [];
    let seq = 0;
    let closed = 0;
    status[S] = 1;
    g[S] = 0;
    D.pqInsert(pq, [h(S), 0, seq++, S]);
    yield { type: 'open', line: 1, v: S, from: null, g: 0, f: h(S), msg: M.openRoot(input, MODE, S, h(S), h(S)) };
    while (pq.length > 0) {
      const rec = pq.shift();
      const u = rec[3];
      if (status[u] === 2) {
        yield { type: 'skip', line: 4, v: u, g: rec[1], msg: M.skip(input, u, rec[1], g[u]) };
        continue;
      }
      status[u] = 2;
      closed++;
      yield { type: 'close', line: 5, v: u, g: rec[1], msg: M.close(input, MODE, u, rec[1], rec[0]) };
      if (u === E) {
        yield { type: 'found', line: 7, v: E, g: g[E], msg: M.found(input, MODE, E, g[E]) };
        const trace = M.pathSteps(input, parent, 8);
        yield* trace;
        yield { type: 'done', line: null, msg: M.done(MODE, true, g[E], trace.length, closed) };
        return;
      }
      for (const nb of D.neighbors(input, u)) {
        const v = nb.v;
        if (status[v] === 2) {
          yield { type: 'check', line: 10, u: u, v: v, msg: M.check(input, MODE, nb.d, v, { kind: 'closed' }) };
          continue;
        }
        const w = D.stepCost(input, v, true);
        const gNew = g[u] + w;
        const old = g[v];
        const kind = old === -1 ? 'fresh' : gNew < old ? 'improve' : 'keep';
        yield { type: 'check', line: 12, u: u, v: v, msg: M.check(input, MODE, nb.d, v, { kind: kind, gu: g[u], w: w, gNew: gNew, old: old }) };
        if (kind === 'keep') continue;
        g[v] = gNew;
        parent[v] = u;
        status[v] = 1;
        const f = gNew + h(v);
        D.pqInsert(pq, [f, gNew, seq++, v]);
        yield {
          type: 'open', line: 13, v: v, from: u, g: gNew, f: f,
          msg: M.open(input, MODE, v, u, gNew, h(v), f, kind === 'improve' ? old : undefined)
        };
      }
    }
    yield { type: 'notFound', line: 14, msg: M.notFound(MODE) };
    yield { type: 'done', line: null, msg: M.done(MODE, false, -1, 0, closed) };
  }

  // So khớp tham chiếu (thứ tự duyệt, đường đi, số open/skip/check), f không giảm, chứng nhận chi phí nhỏ nhất
  function verify(input, st) {
    const ref = AS.gridRef.search(input, { priority: 'g+h', weighted: true });
    if (st.order.join(',') !== ref.order.join(',')) return 'A*: thứ tự duyệt khác tham chiếu';
    if (st.path.join(',') !== ref.path.join(',')) return 'A*: đường đi khác tham chiếu';
    if (st.seq !== ref.opens) return 'A*: số lượt vào PQ ' + st.seq + ', tham chiếu ' + ref.opens;
    const skips = st.seq - st.order.length - st.open.length; // K = O − C − R
    if (skips !== ref.skips) return 'A*: số bản ghi cũ bị bỏ ' + skips + ', tham chiếu ' + ref.skips;
    const checks = st.order.reduce(function (sum, u) { return sum + (u === input.goal ? 0 : D.neighbors(input, u).length); }, 0);
    if (checks !== ref.checks) return 'A*: số ô kề đã xét ' + checks + ', tham chiếu ' + ref.checks;
    for (let i = 1; i < st.order.length; i++) { // h nhất quán ⇒ f lúc duyệt không giảm
      if (st.f[st.order[i]] < st.f[st.order[i - 1]]) return 'A*: f của ô duyệt sau nhỏ hơn ô duyệt trước';
    }
    const mc = AS.gridRef.minCost(input);
    if (st.outcome === 'found' ? st.pathCost !== mc : mc !== -1) return 'A*: chi phí không nhỏ nhất (nhỏ nhất ' + mc + ')';
    return null;
  }

  AS.register({
    id: 'astar', category: 'pathfinding', name: 'A* (Manhattan)',
    complexity: { best: 'O(1)', avg: 'O(V log V)', worst: 'O(V log V)', space: 'O(V)' },
    weighted: true, optimal: true, heuristic: true, priority: 'g+h', legendTags: ['label-f'],
    description: 'Giống Dijkstra nhưng lấy ra ô có f = g + h nhỏ nhất, với h là khoảng cách Manhattan tới E, nên tìm kiếm nghiêng về phía đích và thường duyệt ít ô hơn. Mỗi bước tốn ít nhất 1 nên h không bao giờ vượt chi phí thật, A* vẫn bảo đảm chi phí nhỏ nhất. Ô trong hàng đợi ưu tiên có thể được cập nhật g nhỏ hơn; bản ghi cũ bị bỏ qua khi lấy ra.',
    explain: {
      idea: 'Như người đi tìm đường trong thành phố: chọn ngã rẽ vừa tốn ít công đã đi, vừa có vẻ gần đích. A* ưu tiên ô có f = g + h nhỏ nhất (g: chi phí đã đi từ S, h: số ô ngang + dọc còn lại tới E), nên lao về phía E mà vẫn ra đường rẻ nhất.',
      steps: [
        'Gán g[S] = 0, tính h(S) là khoảng cách Manhattan (chênh hàng + chênh cột) tới E, đưa S vào PQ.',
        'Lấy khỏi PQ ô có f nhỏ nhất; nếu ô đó đã duyệt thì bỏ qua (bản ghi cũ), nếu là E thì dừng.',
        'Với mỗi ô kề chưa duyệt: g mới = g hiện tại + chi phí ô kề, f = g mới + h của ô kề.',
        'Nếu g mới tốt hơn g đang có: cập nhật g, ô cha và đưa ô kề vào PQ với f mới.',
        'Lần theo ô cha từ E về S để có đường; PQ rỗng mà chưa tới E là không có đường.'
      ],
      pros: [
        'Vẫn bảo đảm đường rẻ nhất: mỗi bước tốn ít nhất 1 nên h không bao giờ đoán quá chi phí thật.',
        'Nhờ h dẫn hướng về E, thường duyệt ít ô hơn Dijkstra rất nhiều.'
      ],
      cons: [
        'Khi tường chắn ngay hướng tới E, h bị “đánh lừa” và A* vẫn phải duyệt nhiều ô.',
        'Một ô có thể vào PQ nhiều lần khi tìm được g nhỏ hơn, tốn thêm bộ nhớ và công bỏ bản ghi cũ.'
      ],
      whenToUse: 'Lựa chọn mặc định khi biết vị trí E và cần đường rẻ nhất, như tìm đường trong game hay bản đồ; với lưới đi 4 hướng, khoảng cách Manhattan là h phù hợp.'
    },
    pseudocode: [
      'g[S] ← 0; cha[S] ← null; đưa S vào PQ với f = h(S)',
      'trong khi PQ khác rỗng:',
      '  u ← lấy bản ghi f nhỏ nhất khỏi PQ (hòa: g lớn trước)',
      '  nếu u đã duyệt: bỏ qua bản ghi cũ',
      '  đánh dấu u đã duyệt',
      '  nếu u = E:',
      '    báo tìm thấy: chi phí g[E]',
      '    truy vết từ E theo cha[] về S; dừng',
      '  với mỗi ô kề v của u (trên, phải, dưới, trái):',
      '    nếu v đã duyệt: bỏ qua',
      '    g mới ← g[u] + cost[v]',
      '    nếu g[v] chưa có hoặc g mới < g[v]:',
      '      g[v] ← g mới; cha[v] ← u; đưa v vào PQ với f = g[v] + h(v)',
      'báo không có đường đi từ S tới E'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
