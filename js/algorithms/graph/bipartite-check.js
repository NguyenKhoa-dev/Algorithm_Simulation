/* Bipartite Check (BFS): tô hai phía theo độ chẵn lẻ của độ sâu, dừng ở cạnh nối hai đỉnh cùng phía. Chỉ đồ thị vô hướng. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;

  function* run(input) {
    const adj = AS.graphData.neighbors(input);
    const seen = Array(input.n).fill(false);
    const depth = Array(input.n).fill(-1);
    const parent = Array(input.n).fill(-1);
    let count = 0;
    const side = function (w) { return depth[w] % 2 === 0 ? 'A' : 'B'; };

    for (let x = 0; x < input.n; x++) {
      if (seen[x]) continue;
      seen[x] = true;
      depth[x] = 0;
      count++;
      const q = [x];
      yield { type: 'visit', line: 3, v: x, from: null, msg: 'Đỉnh ' + x + ' chưa thăm: mở cây mới từ ' + x + ', xếp ' + x + ' vào phía A (thứ tự ' + count + ')' };
      yield { type: 'push', line: 4, v: x, ds: 'queue', msg: 'Thêm ' + x + ' vào cuối hàng đợi: Q = ' + M.list(q) };
      while (q.length > 0) {
        const u = q.shift();
        yield { type: 'pop', line: 6, v: u, ds: 'queue', msg: 'Lấy ' + u + ' khỏi đầu hàng đợi, xét các đỉnh kề của ' + u + ': Q = ' + M.list(q) };
        for (const v of adj[u]) {
          if (!seen[v]) {
            yield { type: 'edge', line: 8, u: u, v: v, msg: M.edge(input, u, v, true) };
            seen[v] = true;
            parent[v] = u;
            depth[v] = depth[u] + 1;
            count++;
            q.push(v);
            yield { type: 'visit', line: 9, v: v, from: u, msg: 'Đánh dấu đỉnh ' + v + ' đã thăm (thứ tự ' + count + '), cha của ' + v + ' là ' + u + ', xếp ' + v + ' vào phía ' + side(v) };
            yield { type: 'push', line: 10, v: v, ds: 'queue', msg: 'Thêm ' + v + ' vào cuối hàng đợi: Q = ' + M.list(q) };
          } else if (side(v) !== side(u)) {
            yield { type: 'edge', line: 11, u: u, v: v, msg: 'Xét cạnh ' + u + ' – ' + v + ': đỉnh ' + v + ' đã thăm, ở phía ' + side(v) + ' khác phía ' + side(u) + ' của ' + u + ' → hợp lệ, bỏ qua' };
          } else {
            const nodes = AS.graphData.cycleNodes(parent, u, v);
            yield { type: 'edge', line: 11, u: u, v: v, msg: 'Xét cạnh ' + u + ' – ' + v + ': đỉnh ' + v + ' đã thăm và cùng phía ' + side(u) + ' với ' + u + ' → xung đột' };
            yield { type: 'cycle', line: 12, u: u, v: v, msg: 'Hai đỉnh ' + u + ', ' + v + ' cùng phía ' + side(u) + ' lại kề nhau → có chu trình lẻ ' + M.cycleText(input, nodes) + '. Đồ thị không hai phía, dừng.' };
            yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.bipartite(input, [], [], nodes) + '.' };
            return;
          }
        }
      }
    }
    const verts = depth.map(function (_, v) { return v; });
    const A = verts.filter(function (v) { return depth[v] % 2 === 0; });
    const B = verts.filter(function (v) { return depth[v] % 2 === 1; });
    yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.bipartite(input, A, B, null) + '.' };
  }

  // So khớp rừng BFS tham chiếu (tiền tố khi dừng sớm), kết luận ⇔ isBipartite, rồi chứng nhận tô màu / chu trình lẻ
  function verify(input, st) {
    const P = 'Bipartite: ';
    const ref = AS.graphRef.forest(input, 'bfs');
    const k = st.order.length;
    if (st.order.join() !== ref.order.slice(0, k).join() || (st.cycle === null && k !== input.n)) {
      return P + 'thứ tự thăm [' + st.order.join(', ') + '] không khớp tham chiếu [' + ref.order.join(', ') + ']';
    }
    for (const v of st.order) if (st.parent[v] !== ref.parent[v]) return P + 'cha của đỉnh ' + v + ' là ' + st.parent[v] + ', tham chiếu là ' + ref.parent[v];
    if ((st.cycle === null) !== AS.graphRef.isBipartite(input)) return P + 'kết luận "' + (st.cycle === null ? 'hai phía' : 'không hai phía') + '" trái với tham chiếu';
    if (st.cycle === null) {
      for (const e of input.edges) if (st.depth[e[0]] % 2 === st.depth[e[1]] % 2) return P + 'cạnh ' + e[0] + ' – ' + e[1] + ' nối hai đỉnh cùng phía';
      return null;
    }
    if (st.depth[st.cycle.u] % 2 !== st.depth[st.cycle.v] % 2) return P + 'cạnh xung đột ' + st.cycle.u + ' – ' + st.cycle.v + ' không cùng phía';
    if (st.cycle.nodes.length % 2 === 0) return P + 'chu trình báo ra có ' + st.cycle.nodes.length + ' đỉnh, không phải chu trình lẻ';
    return null;
  }

  AS.register({
    id: 'bipartite-check', category: 'graph', name: 'Bipartite Check (BFS)',
    complexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    shortestPath: false, wholeGraph: true, weighted: false, task: 'bipartite',
    requires: { directed: false }, legendTags: ['sides', 'tree', 'cycle'],
    description: 'Kiểm tra có chia được các đỉnh thành hai phía A, B sao cho mọi cạnh nối hai phía khác nhau hay không. Duyệt theo chiều rộng bằng hàng đợi từ từng đỉnh chưa thăm: gốc ở phía A, mỗi đỉnh mới ở phía đối diện với cha. Gặp cạnh nối hai đỉnh cùng phía thì đồ thị có chu trình lẻ, không hai phía. Chỉ dùng cho đồ thị vô hướng.',
    explain: {
      idea: 'Như chia lớp thành hai đội sao cho hai bạn hay cãi nhau (nối bằng một cạnh) luôn ở hai đội khác nhau. Xếp bạn đầu tiên vào đội A, người cãi với bạn ấy vào đội B, cứ thế đổi đội qua từng tầng; nếu hai người cùng đội lại cãi nhau thì không chia được.',
      steps: [
        'Xét lần lượt các đỉnh 0..n−1; gặp đỉnh chưa thăm thì xếp nó vào phía A và đưa vào hàng đợi (vào trước ra trước).',
        'Lấy đỉnh u ở đầu hàng đợi, xét các đỉnh kề theo số tăng dần.',
        'Đỉnh kề chưa thăm: xếp vào phía đối diện với u, rồi thêm vào cuối hàng đợi.',
        'Đỉnh kề đã thăm ở phía khác u: hợp lệ, bỏ qua. Cùng phía với u: có chu trình lẻ (vòng có số đỉnh lẻ) → dừng.',
        'Không gặp xung đột nào: đồ thị hai phía, kết quả là hai nhóm A và B.'
      ],
      pros: [
        'Một lần duyệt O(V + E) (V số đỉnh, E số cạnh) vừa kết luận vừa đưa ra cách chia A, B cụ thể.',
        'Khi thất bại, chỉ ra luôn chu trình lẻ làm bằng chứng.'
      ],
      cons: [
        'Chỉ dùng cho đồ thị vô hướng.',
        'Chỉ trả lời chia hai được hay không; bài chia ba nhóm trở lên khó hơn nhiều và không giải được bằng cách này.'
      ],
      whenToUse: 'Khi cần chia đối tượng thành hai nhóm không xung đột, ví dụ xếp các môn vào hai ca thi sao cho hai môn có chung sinh viên không cùng ca. Chỉ cho đồ thị vô hướng.'
    },
    pseudocode: [
      'với mỗi x = 0..n−1:',
      '  nếu x chưa thăm:',
      '    đánh dấu x đã thăm; cha[x] ← −1; phía[x] ← A',
      '    Q ← [x]',
      '    trong khi Q khác rỗng:',
      '      u ← lấy phần tử đầu của Q',
      '      với mỗi v kề u (tăng dần):',
      '        nếu v chưa thăm:',
      '          đánh dấu v đã thăm; cha[v] ← u; phía[v] ← phía đối diện phía[u]',
      '          thêm v vào cuối Q',
      '        ngược lại nếu phía[v] = phía[u]:',
      '          báo chu trình lẻ qua cạnh u – v; dừng: không hai phía',
      'kết luận: đồ thị hai phía (A, B)'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
