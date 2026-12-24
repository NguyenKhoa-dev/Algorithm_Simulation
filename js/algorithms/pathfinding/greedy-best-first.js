/* Greedy Best-First Search trên lưới: hàng đợi ưu tiên theo h (Manhattan tới E), mỗi ô vào một lần, không cập nhật.
   Bỏ qua chi phí ô (weighted: false), không đọc input.cost, dừng khi lấy E ra. */
(function (AS) {
  'use strict';

  const D = AS.gridData;
  const M = AS.gridMsg;
  const MODE = 'greedy';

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
      status[u] = 2;
      closed++;
      yield { type: 'close', line: 3, v: u, g: rec[1], msg: M.close(input, MODE, u, rec[1], rec[0]) };
      if (u === E) {
        yield { type: 'found', line: 5, v: E, g: g[E], msg: M.found(input, MODE, E, g[E]) };
        const trace = M.pathSteps(input, parent, 6);
        yield* trace;
        yield { type: 'done', line: null, msg: M.done(MODE, true, g[E], trace.length, closed) };
        return;
      }
      for (const nb of D.neighbors(input, u)) {
        const v = nb.v;
        const kind = status[v] === 2 ? 'closed' : status[v] === 1 ? 'queued' : 'fresh';
        yield { type: 'check', line: 8, u: u, v: v, msg: M.check(input, MODE, nb.d, v, { kind: kind }) };
        if (kind !== 'fresh') continue;
        g[v] = g[u] + 1;
        parent[v] = u;
        status[v] = 1;
        D.pqInsert(pq, [h(v), g[v], seq++, v]);
        yield { type: 'open', line: 9, v: v, from: u, g: g[v], f: h(v), msg: M.open(input, MODE, v, u, g[v], h(v), h(v)) };
      }
    }
    yield { type: 'notFound', line: 10, msg: M.notFound(MODE) };
    yield { type: 'done', line: null, msg: M.done(MODE, false, -1, 0, closed) };
  }

  // So khớp tham chiếu, mỗi ô vào PQ đúng một lần, khóa đúng bằng Manhattan tự tính
  function verify(input, st) {
    const ref = AS.gridRef.search(input, { priority: 'h', weighted: false });
    if (st.order.join(',') !== ref.order.join(',')) return 'Greedy: thứ tự duyệt khác tham chiếu';
    if (st.path.join(',') !== ref.path.join(',')) return 'Greedy: đường đi khác tham chiếu';
    if (st.seq !== ref.opens) return 'Greedy: số lượt vào PQ ' + st.seq + ', tham chiếu ' + ref.opens;
    if (st.seq - st.order.length - st.open.length !== 0 || ref.skips !== 0) return 'Greedy: không được có bản ghi bị bỏ (skip)';
    const checks = st.order.reduce(function (sum, u) { return sum + (u === input.goal ? 0 : D.neighbors(input, u).length); }, 0);
    if (checks !== ref.checks) return 'Greedy: số ô kề đã xét ' + checks + ', tham chiếu ' + ref.checks;
    const seen = st.status.filter(function (x) { return x !== 0; }).length;
    if (st.seq !== seen) return 'Greedy: có ô vào PQ nhiều hơn một lần';
    const gr = Math.floor(input.goal / input.cols);
    const gc = input.goal % input.cols;
    for (let v = 0; v < st.status.length; v++) {
      if (st.status[v] !== 0 && st.f[v] !== Math.abs(Math.floor(v / input.cols) - gr) + Math.abs(v % input.cols - gc)) {
        return 'Greedy: khóa của ô ' + v + ' khác khoảng cách Manhattan tới E';
      }
    }
    return null;
  }

  AS.register({
    id: 'greedy-best-first', category: 'pathfinding', name: 'Greedy Best-First Search',
    complexity: { best: 'O(1)', avg: 'O(V log V)', worst: 'O(V log V)', space: 'O(V)' },
    weighted: false, optimal: false, heuristic: true, priority: 'h', legendTags: ['label-h'],
    description: 'Luôn lấy ra ô có h nhỏ nhất, với h là khoảng cách Manhattan tới E, nên lao thẳng về phía đích và thường duyệt rất ít ô. Thuật toán không xét quãng đường đã đi lẫn chi phí ô khi chọn, nên không bảo đảm đường đi ngắn nhất hay rẻ nhất. Mỗi ô chỉ vào hàng đợi ưu tiên một lần, không cập nhật.',
    explain: {
      idea: 'Như đi trong phố lạ, chỉ nhìn tháp đồng hồ ở đích và luôn rẽ về phía gần nó nhất, không màng đường đã đi dài hay tốn bao nhiêu. Thuật toán luôn chọn ô có h nhỏ nhất (h: số ô ngang + dọc còn lại tới E).',
      steps: [
        'Tính h(S) là khoảng cách Manhattan từ S tới E, đưa S vào PQ (hàng đợi ưu tiên theo h).',
        'Lấy khỏi PQ ô có h nhỏ nhất (hòa thì ưu tiên ô đã đi nhiều bước hơn), đánh dấu đã duyệt; nếu là E thì dừng.',
        'Xét 4 ô kề; ô chưa từng vào PQ thì nhớ ô cha, ghi số bước g rồi đưa vào PQ với khóa h.',
        'Ô đã vào PQ thì bỏ qua, không bao giờ cập nhật lại, kể cả khi có lối tới nó ngắn hơn.',
        'Lần theo ô cha từ E về S để có đường; PQ rỗng mà chưa tới E là không có đường.'
      ],
      pros: [
        'Thường tới E rất nhanh và duyệt rất ít ô khi đường đi thông thoáng.',
        'Mỗi ô vào PQ đúng một lần, không cần cập nhật, cách làm đơn giản.'
      ],
      cons: [
        'Không bảo đảm đường ít bước nhất; bỏ qua chi phí ô nên cũng không bảo đảm rẻ nhất.',
        'Dễ lao vào ngõ cụt hướng về E rồi phải vòng ra, đường tìm được có thể dài.'
      ],
      whenToUse: 'Dùng khi cần nhanh chóng có một đường bất kỳ tới E và chấp nhận đường chưa tốt nhất, ví dụ nhân vật game cần phản ứng tức thì trên bản đồ ít vật cản.'
    },
    pseudocode: [
      'đưa S vào PQ với khóa h(S); g[S] ← 0; cha[S] ← null',
      'trong khi PQ khác rỗng:',
      '  u ← lấy ô h nhỏ nhất (hòa: g lớn trước); đánh dấu đã duyệt',
      '  nếu u = E:',
      '    báo tìm thấy: g[E] bước',
      '    truy vết từ E theo cha[] về S; dừng',
      '  với mỗi ô kề v của u (trên, phải, dưới, trái):',
      '    nếu v chưa thăm (chưa vào PQ):',
      '      g[v] ← g[u] + 1; cha[v] ← u; đưa v vào PQ với khóa h(v)',
      'báo không có đường đi từ S tới E'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
