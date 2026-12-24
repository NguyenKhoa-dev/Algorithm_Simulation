/* Connected Components (BFS): vòng ngoài x = 0..n−1, đỉnh chưa thăm mở thành phần mới rồi BFS gom mọi đỉnh tới được. Chỉ đồ thị vô hướng. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;

  function* run(input) {
    const adj = AS.graphData.neighbors(input);
    const seen = Array(input.n).fill(false);
    const label = Array(input.n).fill(0);
    let count = 0;
    let c = 0;
    for (let x = 0; x < input.n; x++) {
      if (seen[x]) continue;
      c++;
      seen[x] = true;
      label[x] = c;
      count++;
      const q = [x];
      yield { type: 'visit', line: 4, v: x, from: null, msg: 'Đỉnh ' + x + ' chưa thăm → mở thành phần ' + c + ': đánh dấu ' + x + ' đã thăm (thứ tự ' + count + '), nhãn ' + c };
      yield { type: 'push', line: 5, v: x, ds: 'queue', msg: 'Thêm ' + x + ' vào cuối hàng đợi: Q = ' + M.list(q) };
      while (q.length > 0) {
        const u = q.shift();
        yield { type: 'pop', line: 7, v: u, ds: 'queue', msg: 'Lấy ' + u + ' khỏi đầu hàng đợi, xét các đỉnh kề của ' + u + ': Q = ' + M.list(q) };
        for (const v of adj[u]) {
          const fresh = !seen[v];
          yield { type: 'edge', line: 9, u: u, v: v, msg: M.edge(input, u, v, fresh) };
          if (!fresh) continue;
          seen[v] = true;
          label[v] = c;
          count++;
          q.push(v);
          yield { type: 'visit', line: 10, v: v, from: u, msg: 'Đánh dấu đỉnh ' + v + ' đã thăm (thứ tự ' + count + '), cha của ' + v + ' là ' + u + ', nhãn ' + c };
          yield { type: 'push', line: 11, v: v, ds: 'queue', msg: 'Thêm ' + v + ' vào cuối hàng đợi: Q = ' + M.list(q) };
        }
      }
    }
    const groups = [];
    for (let k = 1; k <= c; k++) groups.push(label.map(function (l, v) { return l === k ? v : -1; }).filter(function (v) { return v >= 0; }));
    yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.components(groups) + '.' };
  }

  // Số thành phần theo union-find cục bộ (độc lập với generator)
  function unionFindCount(input) {
    const root = [];
    for (let v = 0; v < input.n; v++) root.push(v);
    const find = function (x) { while (root[x] !== x) { root[x] = root[root[x]]; x = root[x]; } return x; };
    let count = input.n;
    input.edges.forEach(function (e) {
      const a = find(e[0]);
      const b = find(e[1]);
      if (a !== b) { root[a] = b; count--; }
    });
    return count;
  }

  // So khớp rừng BFS tham chiếu rồi chứng nhận nhãn bằng cạnh và union-find
  function verify(input, st) {
    const P = 'Connected Components: ';
    if (input.directed) return P + 'chỉ áp dụng cho đồ thị vô hướng';
    const ref = AS.graphRef.forest(input, 'bfs');
    if (st.order.join(',') !== ref.order.join(',')) return P + 'thứ tự thăm [' + st.order.join(', ') + '] khác tham chiếu [' + ref.order.join(', ') + ']';
    for (let v = 0; v < input.n; v++) {
      if (st.parent[v] !== ref.parent[v]) return P + 'cha của đỉnh ' + v + ' là ' + st.parent[v] + ', tham chiếu là ' + ref.parent[v];
      if (st.comp[v] !== ref.comp[v]) return P + 'nhãn của đỉnh ' + v + ' là ' + st.comp[v] + ', tham chiếu là ' + ref.comp[v];
      if (st.comp[v] < 1 || st.comp[v] > st.compCount) return P + 'đỉnh ' + v + ' có nhãn ngoài 1..' + st.compCount;
    }
    for (let k = 1; k <= st.compCount; k++) if (st.comp.indexOf(k) < 0) return P + 'nhãn ' + k + ' không có đỉnh nào';
    for (const e of input.edges) {
      if (st.comp[e[0]] !== st.comp[e[1]]) return P + 'cạnh ' + e[0] + ' – ' + e[1] + ' nối hai thành phần ' + st.comp[e[0]] + ' và ' + st.comp[e[1]];
    }
    const uf = unionFindCount(input);
    if (st.compCount !== uf) return P + 'có ' + st.compCount + ' thành phần, union-find đếm được ' + uf;
    if (st.cycle !== null || st.popped.length !== input.n) return P + 'trạng thái cuối không hợp lệ (cycle hoặc số đỉnh đã lấy ra)';
    return null;
  }

  AS.register({
    id: 'connected-components', category: 'graph', name: 'Connected Components (BFS)',
    complexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    shortestPath: false, wholeGraph: true, weighted: false, task: 'components',
    requires: { directed: false }, legendTags: ['components', 'tree'],
    description: 'Tìm các thành phần liên thông của đồ thị vô hướng: lần lượt xét các đỉnh 0..n−1, gặp đỉnh chưa thăm thì mở thành phần mới và chạy BFS bằng hàng đợi để gom mọi đỉnh tới được từ nó. Mỗi thành phần mang một nhãn (một màu). Kết quả cho biết đồ thị có bao nhiêu thành phần và mỗi thành phần gồm những đỉnh nào.',
    explain: {
      idea: 'Như chia một lớp thành các nhóm bạn chơi với nhau: chọn một bạn chưa có nhóm, gom bạn ấy cùng mọi người quen được qua bạn bè thành một nhóm, rồi chọn tiếp bạn chưa có nhóm. Mỗi nhóm là một thành phần liên thông (các đỉnh đi qua lại được với nhau).',
      steps: [
        'Xét lần lượt các đỉnh 0, 1, …, n−1; đỉnh đã có nhãn thì bỏ qua.',
        'Gặp đỉnh chưa thăm: tăng số thành phần c thêm 1, gán nhãn c cho nó và đưa vào hàng đợi (vào trước ra trước).',
        'Chạy BFS từ đỉnh đó: mỗi đỉnh kề chưa thăm được gán cùng nhãn c và thêm vào cuối hàng đợi.',
        'Hàng đợi rỗng là đã gom xong một thành phần; quay lại tìm đỉnh chưa thăm kế tiếp.',
        'Hết vòng ngoài: c là số thành phần, các đỉnh cùng nhãn thuộc cùng một thành phần.'
      ],
      pros: [
        'Một lần duyệt O(V + E) (V số đỉnh, E số cạnh) là biết số thành phần và mỗi đỉnh thuộc nhóm nào.',
        'Tìm ra cả đỉnh cô lập (không có cạnh): mỗi đỉnh như vậy là một thành phần riêng.'
      ],
      cons: [
        'Chỉ dùng cho đồ thị vô hướng; đồ thị có hướng cần khái niệm khác (thành phần liên thông mạnh).',
        'Đồ thị thay đổi (thêm hoặc bớt cạnh) thì phải chạy lại từ đầu.'
      ],
      whenToUse: 'Khi cần biết mạng có bị chia cắt không và chia thành mấy phần, ví dụ các khu vực mất kết nối trong lưới điện hay các nhóm bạn tách biệt. Chỉ cho đồ thị vô hướng.'
    },
    pseudocode: [
      'c ← 0',
      'với mỗi x = 0..n−1:',
      '  nếu x chưa thăm:',
      '    c ← c + 1; đánh dấu x đã thăm; nhãn[x] ← c; cha[x] ← −1',
      '    Q ← [x]',
      '    trong khi Q khác rỗng:',
      '      u ← lấy phần tử đầu của Q',
      '      với mỗi v kề u (tăng dần):',
      '        nếu v chưa thăm:',
      '          đánh dấu v đã thăm; nhãn[v] ← c; cha[v] ← u',
      '          thêm v vào cuối Q'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
