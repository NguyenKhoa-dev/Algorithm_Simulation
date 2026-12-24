/* BFS: duyệt theo chiều rộng bằng hàng đợi, đánh dấu khi đưa vào hàng đợi, duyệt kề tăng dần, chỉ thành phần chứa s. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;

  function* run(input) {
    const adj = AS.graphData.neighbors(input);
    const s = input.start;
    const seen = Array(input.n).fill(false);
    const order = [];
    const q = [];
    seen[s] = true;
    order.push(s);
    yield { type: 'visit', line: 1, v: s, from: null, msg: M.visit(s, null, 1) };
    q.push(s);
    yield { type: 'push', line: 2, v: s, ds: 'queue', msg: 'Thêm ' + s + ' vào cuối hàng đợi: Q = ' + M.list(q) };
    while (q.length > 0) {
      const u = q.shift();
      yield { type: 'pop', line: 4, v: u, ds: 'queue', msg: 'Lấy ' + u + ' khỏi đầu hàng đợi, xét các đỉnh kề của ' + u + ': Q = ' + M.list(q) };
      for (const v of adj[u]) {
        const fresh = !seen[v];
        yield { type: 'edge', line: 6, u: u, v: v, msg: M.edge(input, u, v, fresh) };
        if (!fresh) continue;
        seen[v] = true;
        order.push(v);
        yield { type: 'visit', line: 7, v: v, from: u, msg: M.visit(v, u, order.length) };
        q.push(v);
        yield { type: 'push', line: 8, v: v, ds: 'queue', msg: 'Thêm ' + v + ' vào cuối hàng đợi: Q = ' + M.list(q) };
      }
    }
    yield { type: 'done', line: null, msg: M.done(input, order) };
  }

  // Thứ tự thăm và cây cha phải bằng duyệt tham chiếu
  function verify(input, finalState) {
    const ref = AS.graphData.traverse(input, 'bfs');
    if (finalState.order.join(',') !== ref.order.join(',')) {
      return 'BFS: thứ tự thăm [' + finalState.order.join(', ') + '] khác tham chiếu [' + ref.order.join(', ') + ']';
    }
    for (let v = 0; v < input.n; v++) {
      if (finalState.parent[v] !== ref.parent[v]) {
        return 'BFS: cha của đỉnh ' + v + ' là ' + finalState.parent[v] + ', tham chiếu là ' + ref.parent[v];
      }
    }
    return null;
  }

  AS.register({
    id: 'bfs', category: 'graph', name: 'Breadth-First Search (BFS)',
    complexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    shortestPath: true, wholeGraph: false, weighted: false,
    legendTags: ['finished', 'reach', 'tree'],
    description: 'Duyệt đồ thị theo từng lớp bằng hàng đợi (vào trước ra trước): thăm mọi đỉnh kề của s, rồi các đỉnh cách s hai cạnh, cứ thế lan rộng dần. Mỗi đỉnh được đánh dấu ngay khi đưa vào hàng đợi nên chỉ vào hàng đợi một lần. Cây cha thu được cho đường đi ít cạnh nhất từ s tới mọi đỉnh tới được.',
    explain: {
      idea: 'Giống tin đồn lan trong lớp: bạn s kể cho những người ngồi cạnh, những người này lại kể tiếp cho người cạnh họ. Ai cách s một bước biết trước, ai cách hai bước biết sau, nên BFS thăm đỉnh theo từng “vòng” khoảng cách.',
      steps: [
        'Đánh dấu s đã thăm và đưa s vào hàng đợi (danh sách xếp hàng: ai vào trước được lấy ra trước).',
        'Lấy đỉnh u ở đầu hàng đợi ra, xét lần lượt các đỉnh kề của u theo số tăng dần.',
        'Gặp đỉnh kề chưa thăm: đánh dấu ngay, ghi cha của nó là u, rồi thêm vào cuối hàng đợi.',
        'Đỉnh kề đã thăm thì bỏ qua. Lặp lại tới khi hàng đợi rỗng.',
        'Lần theo “cha” ngược từ một đỉnh về s là được đường đi ít cạnh nhất.'
      ],
      pros: [
        'Cho đường đi qua ít cạnh nhất từ s tới mọi đỉnh tới được.',
        'Nhanh: O(V + E) (V số đỉnh, E số cạnh), vì mỗi đỉnh vào hàng đợi đúng một lần.'
      ],
      cons: [
        'Bỏ qua trọng số: đường ít cạnh nhất chưa chắc có tổng trọng số nhỏ nhất.',
        'Chỉ thăm phần đồ thị đi tới được từ s; đỉnh ở thành phần khác không được thăm.',
        'Hàng đợi có thể phình to khi một vòng có rất nhiều đỉnh.'
      ],
      whenToUse: 'Khi cần đường đi ít bước nhất trên đồ thị không trọng số (hoặc mọi cạnh như nhau), ví dụ số lần chuyển tiếp ít nhất giữa hai người trên mạng xã hội. Dùng được cho cả đồ thị vô hướng lẫn có hướng.'
    },
    pseudocode: [
      'đánh dấu s đã thăm; cha[s] ← −1',
      'Q ← [s]',
      'trong khi Q khác rỗng:',
      '  u ← lấy phần tử đầu của Q',
      '  với mỗi v kề u (tăng dần):',
      '    nếu v chưa thăm:',
      '      đánh dấu v đã thăm; cha[v] ← u',
      '      thêm v vào cuối Q'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
