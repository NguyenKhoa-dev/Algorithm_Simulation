/* Dijkstra trên lưới: hàng đợi ưu tiên lazy theo g, chi phí vào ô, dừng khi lấy E ra. */
(function (AS) {
  'use strict';

  const D = AS.gridData;
  const M = AS.gridMsg;
  const MODE = 'dijkstra';

  function* run(input) {
    const n = input.rows * input.cols;
    const S = input.start;
    const E = input.goal;
    const status = new Array(n).fill(0);
    const g = new Array(n).fill(-1);
    const parent = new Array(n).fill(-1);
    const pq = [];
    let seq = 0;
    let closed = 0;
    status[S] = 1;
    g[S] = 0;
    D.pqInsert(pq, [0, 0, seq++, S]);
    yield { type: 'open', line: 1, v: S, from: null, g: 0, f: 0, msg: M.openRoot(input, MODE, S, 0, 0) };
    while (pq.length > 0) {
      const rec = pq.shift();
      const u = rec[3];
      if (status[u] === 2) {
        // Nhánh của bản lazy tổng quát; trên lưới chi phí-vào-ô không bao giờ chạy (mỗi ô chỉ có một bản ghi)
        yield { type: 'skip', line: 4, v: u, g: rec[1], msg: M.skip(input, u, rec[1], g[u]) };
        continue;
      }
      status[u] = 2;
      closed++;
      yield { type: 'close', line: 5, v: u, g: rec[1], msg: M.close(input, MODE, u, rec[1], rec[0]) };
      if (u === E) {
        yield { type: 'found', line: 6, v: E, g: g[E], msg: M.found(input, MODE, E, g[E]) };
        const trace = M.pathSteps(input, parent, 13);
        yield* trace;
        yield { type: 'done', line: null, msg: M.done(MODE, true, g[E], trace.length, closed) };
        return;
      }
      for (const nb of D.neighbors(input, u)) {
        const v = nb.v;
        if (status[v] === 2) {
          yield { type: 'check', line: 8, u: u, v: v, msg: M.check(input, MODE, nb.d, v, { kind: 'closed' }) };
          continue;
        }
        const w = D.stepCost(input, v, true);
        const gNew = g[u] + w;
        const old = g[v];
        const kind = old === -1 ? 'fresh' : gNew < old ? 'improve' : 'keep';
        yield { type: 'check', line: 10, u: u, v: v, msg: M.check(input, MODE, nb.d, v, { kind: kind, gu: g[u], w: w, gNew: gNew, old: old }) };
        if (kind === 'keep') continue;
        g[v] = gNew;
        parent[v] = u;
        status[v] = 1;
        D.pqInsert(pq, [gNew, gNew, seq++, v]);
        yield {
          type: 'open', line: 11, v: v, from: u, g: gNew, f: gNew,
          msg: M.open(input, MODE, v, u, gNew, 0, gNew, kind === 'improve' ? old : undefined)
        };
      }
    }
    yield { type: 'notFound', line: 12, msg: M.notFound(MODE) };
    yield { type: 'done', line: null, msg: M.done(MODE, false, -1, 0, closed) };
  }

  // So khớp tham chiếu, chứng nhận chi phí nhỏ nhất và định lý "không bao giờ có skip" của mô hình chi phí-theo-ô
  function verify(input, st) {
    const ref = AS.gridRef.search(input, { priority: 'g', weighted: true });
    if (st.order.join(',') !== ref.order.join(',')) return 'Dijkstra: thứ tự duyệt khác tham chiếu';
    if (st.path.join(',') !== ref.path.join(',')) return 'Dijkstra: đường đi khác tham chiếu';
    if (st.outcome !== ref.outcome) return 'Dijkstra: kết luận ' + st.outcome + ' khác tham chiếu ' + ref.outcome;
    if (st.seq !== ref.opens) return 'Dijkstra: số lượt vào PQ ' + st.seq + ', tham chiếu ' + ref.opens;
    const skips = st.seq - st.order.length - st.open.length;
    if (skips !== ref.skips) return 'Dijkstra: số bản ghi cũ bị bỏ ' + skips + ', tham chiếu ' + ref.skips;
    const mc = AS.gridRef.minCost(input);
    if (st.outcome === 'found' ? st.pathCost !== mc : mc !== -1) return 'Dijkstra: chi phí không nhỏ nhất (nhỏ nhất ' + mc + ')';
    const touched = st.status.filter(function (x) { return x !== 0; }).length;
    if (st.seq !== touched) return 'Dijkstra: có ô được mở nhiều hơn một lần (' + st.seq + ' lượt, ' + touched + ' ô)';
    for (let i = 1; i < st.order.length; i++) {
      if (st.g[st.order[i]] < st.g[st.order[i - 1]]) return 'Dijkstra: g theo thứ tự duyệt bị giảm';
    }
    return null;
  }

  AS.register({
    id: 'dijkstra', category: 'pathfinding', name: 'Dijkstra',
    complexity: { best: 'O(1)', avg: 'O(V log V)', worst: 'O(V log V)', space: 'O(V)' },
    weighted: true, optimal: true, heuristic: false, priority: 'g', legendTags: ['label-g'],
    description: 'Dùng hàng đợi ưu tiên PQ, luôn lấy ra ô có chi phí g (tính từ S) nhỏ nhất rồi mới xét ô kề. Vì mọi chi phí ô đều dương, ô được lấy ra đã có g nhỏ nhất, nên đường tới E bảo đảm chi phí nhỏ nhất. Không dùng heuristic nên loang đều theo chi phí về mọi hướng.',
    explain: {
      idea: 'Hình dung nước chảy từ S trên địa hình chỗ dễ đi, chỗ lầy lội: nước luôn tràn tới chỗ có tổng chi phí từ S nhỏ nhất trước. Vì vậy khi nước chạm E, đường nước đã đi chính là đường rẻ nhất.',
      steps: [
        'Gán g[S] = 0 (g: chi phí đã đi từ S), đưa S vào PQ (hàng đợi ưu tiên, luôn trả ra ô có g nhỏ nhất).',
        'Lấy khỏi PQ ô có g nhỏ nhất và đánh dấu đã duyệt; nếu đó là E thì dừng.',
        'Với mỗi ô kề chưa duyệt: g mới = g của ô hiện tại + chi phí đi vào ô kề (1 đến 9).',
        'Nếu ô kề chưa có g hoặc g mới nhỏ hơn: ghi g mới, nhớ ô cha rồi đưa ô kề vào PQ.',
        'Lần theo ô cha từ E về S để có đường; PQ rỗng mà chưa tới E là không có đường.'
      ],
      pros: [
        'Luôn tìm được đường có tổng chi phí nhỏ nhất, vì mọi chi phí ô đều dương (1 đến 9).',
        'Trên lưới toàn chi phí 1, thứ tự duyệt và đường đi giống hệt BFS.'
      ],
      cons: [
        'Không biết E nằm hướng nào nên loang đều mọi phía, thường duyệt nhiều ô hơn A*.',
        'Cần hàng đợi ưu tiên, mỗi lần lấy hay đưa ô tốn thêm công: tổng O(V log V).'
      ],
      whenToUse: 'Dùng khi các ô có chi phí khác nhau và cần chắc chắn có đường rẻ nhất. Ngoài lưới, đây là cách kinh điển tìm đường ngắn nhất trên bản đồ đường phố.'
    },
    pseudocode: [
      'g[S] ← 0; đưa S vào PQ với g = 0',
      'trong khi PQ khác rỗng:',
      '  u ← lấy ô có g nhỏ nhất khỏi PQ',
      '  nếu u đã duyệt: bỏ qua (bản ghi cũ)',
      '  đánh dấu u đã duyệt',
      '  nếu u = E: tìm thấy đường đi, dừng vòng lặp',
      '  với mỗi ô kề v của u (trên, phải, dưới, trái):',
      '    nếu v đã duyệt: bỏ qua',
      '    g mới ← g[u] + cost[v]',
      '    nếu g[v] chưa có hoặc g mới < g[v]:',
      '      g[v] ← g mới; cha[v] ← u; đưa v vào PQ với g[v]',
      'nếu chưa tìm thấy: không có đường đi',
      'truy vết từ E theo cha[] về S'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
