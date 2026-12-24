/* Topological Sort (Kahn): hàng đợi các đỉnh bậc vào 0, xuất vào L rồi giảm bậc vào các đỉnh kề. Chỉ đồ thị có hướng. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;

  function* run(input) {
    const n = input.n;
    const adj = AS.graphData.neighbors(input);
    const indeg = Array(n).fill(0);
    input.edges.forEach(function (e) { indeg[e[1]]++; });
    const q = [];
    const L = [];
    const seen = Array(n).fill(false);
    let count = 0;
    for (let x = 0; x < n; x++) {
      if (indeg[x] !== 0) continue;
      seen[x] = true;
      count++;
      q.push(x);
      yield { type: 'visit', line: 4, v: x, from: null, msg: 'Đỉnh ' + x + ' có bậc vào 0 → là nguồn, đánh dấu đã thăm (thứ tự ' + count + ')' };
      yield { type: 'push', line: 5, v: x, ds: 'queue', msg: 'Thêm ' + x + ' vào cuối hàng đợi: Q = ' + M.list(q) };
    }
    while (q.length > 0) {
      const u = q.shift();
      L.push(u);
      yield { type: 'pop', line: 7, v: u, ds: 'queue', msg: 'Lấy ' + u + ' khỏi đầu hàng đợi, thêm vào cuối kết quả: L = ' + M.list(L) + ', Q = ' + M.list(q) };
      for (const v of adj[u]) {
        indeg[v]--;
        const zero = indeg[v] === 0;
        const tail = zero ? ' → thăm ' + v : ' → chưa vào hàng đợi';
        yield { type: 'edge', line: 9, u: u, v: v, msg: 'Xét cạnh ' + u + ' → ' + v + ': bậc vào của ' + v + ' giảm còn ' + indeg[v] + tail };
        if (!zero) continue;
        seen[v] = true;
        count++;
        q.push(v);
        yield { type: 'visit', line: 11, v: v, from: u, msg: 'Bậc vào của ' + v + ' về 0: đánh dấu đã thăm (thứ tự ' + count + '), cha của ' + v + ' là ' + u };
        yield { type: 'push', line: 12, v: v, ds: 'queue', msg: 'Thêm ' + v + ' vào cuối hàng đợi: Q = ' + M.list(q) };
      }
    }
    const stuck = [];
    for (let v = 0; v < n; v++) if (!seen[v]) stuck.push(v);
    yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.topo(input, L, stuck, null) + '.' };
  }

  // So khớp Kahn tham chiếu, rồi chứng nhận: thứ tự tô-pô khi đủ đỉnh, đỉnh kẹt còn cạnh vào từ đỉnh kẹt
  function verify(input, st) {
    const R = AS.graphRef;
    const P = st.popped;
    const n = input.n;
    const ref = R.kahn(input).popped;
    if (P.join() !== ref.join()) return 'Kahn: thứ tự xuất [' + P.join(', ') + '] khác tham chiếu [' + ref.join(', ') + ']';
    if (st.order.join() !== P.join()) return 'Kahn: thứ tự thăm khác thứ tự xuất (hàng đợi phải FIFO)';
    const full = P.length === n;
    if (full === R.hasCycle(input)) return full ? 'Kahn: xuất đủ ' + n + ' đỉnh nhưng đồ thị có chu trình' : 'Kahn: còn đỉnh kẹt nhưng đồ thị không có chu trình';
    if (full && !R.isTopoOrder(input, P)) return 'Kahn: L không phải thứ tự tô-pô hợp lệ';
    const pos = Array(n).fill(-1);
    P.forEach(function (v, i) { pos[v] = i; });
    for (let v = 0; v < n; v++) {
      const ins = input.edges.filter(function (e) { return e[1] === v; }).map(function (e) { return e[0]; });
      if (pos[v] < 0) {
        const left = ins.filter(function (w) { return pos[w] < 0; }).length;
        if (left === 0) return 'Kahn: đỉnh kẹt ' + v + ' không có cạnh vào từ đỉnh kẹt';
        if (st.indeg[v] !== left) return 'Kahn: bậc vào còn lại của ' + v + ' là ' + st.indeg[v] + ', phải là ' + left;
      } else {
        if (st.indeg[v] !== 0) return 'Kahn: đỉnh đã xuất ' + v + ' còn bậc vào ' + st.indeg[v];
        const last = ins.reduce(function (b, w) { return b < 0 || pos[w] > pos[b] ? w : b; }, -1);
        if (st.parent[v] !== last) return 'Kahn: cha của ' + v + ' là ' + st.parent[v] + ', phải là ' + last;
      }
    }
    return null;
  }

  AS.register({
    id: 'topo-kahn', category: 'graph', name: 'Topological Sort (Kahn)',
    complexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    shortestPath: false, wholeGraph: true, weighted: false, task: 'topo-kahn',
    requires: { directed: true }, legendTags: ['finished', 'stuck'],
    description: 'Sắp xếp tô-pô bằng hàng đợi (vào trước ra trước) các đỉnh có bậc vào 0: lấy một đỉnh ra, ghi vào kết quả L rồi giảm bậc vào của các đỉnh nó trỏ tới; đỉnh nào về bậc vào 0 thì vào hàng đợi. Nếu hết hàng đợi mà L chưa đủ n đỉnh thì đồ thị có chu trình và các đỉnh còn lại bị kẹt. Chỉ dùng cho đồ thị có hướng.',
    explain: {
      idea: 'Như xếp lịch học các môn có môn tiên quyết: trước hết học những môn không cần môn nào khác; học xong môn nào thì gạch nó khỏi điều kiện của các môn sau, môn nào hết điều kiện thì được xếp học tiếp. Số điều kiện còn lại của một môn gọi là bậc vào.',
      steps: [
        'Đếm bậc vào của mọi đỉnh (số cạnh trỏ tới nó).',
        'Đưa mọi đỉnh có bậc vào 0 vào hàng đợi (vào trước ra trước), theo số tăng dần.',
        'Lấy đỉnh u ở đầu hàng đợi, ghi vào cuối kết quả L.',
        'Với mỗi cạnh u → v: giảm bậc vào của v đi 1; nếu về 0 thì thêm v vào cuối hàng đợi.',
        'Hàng đợi rỗng: L đủ n đỉnh là thứ tự tô-pô; thiếu thì đồ thị có chu trình, các đỉnh còn lại bị kẹt.'
      ],
      pros: [
        'Dễ hiểu, không cần đệ quy; chỉ tốn O(V + E) (V số đỉnh, E số cạnh).',
        'Phát hiện chu trình tự nhiên: các đỉnh bị kẹt khoanh vùng nơi có vòng lặp.'
      ],
      cons: [
        'Chỉ dùng cho đồ thị có hướng.',
        'Có chu trình thì chỉ biết các đỉnh bị kẹt, không chỉ ra một chu trình cụ thể.',
        'Một đồ thị thường có nhiều thứ tự tô-pô; thuật toán chỉ đưa ra một.'
      ],
      whenToUse: 'Khi cần xếp thứ tự công việc có ràng buộc “A phải trước B”, như lịch môn học, thứ tự cài gói phần mềm hay biên dịch tệp. Chỉ cho đồ thị có hướng.'
    },
    pseudocode: [
      'indeg[v] ← số cạnh đi vào v, với mọi v; L ← []',
      'với mỗi x = 0..n−1:',
      '  nếu indeg[x] = 0:',
      '    đánh dấu x đã thăm; cha[x] ← −1',
      '    thêm x vào cuối Q',
      'trong khi Q khác rỗng:',
      '  u ← lấy phần tử đầu của Q; thêm u vào cuối L',
      '  với mỗi v kề u (tăng dần):',
      '    indeg[v] ← indeg[v] − 1',
      '    nếu indeg[v] = 0:',
      '      đánh dấu v đã thăm; cha[v] ← u',
      '      thêm v vào cuối Q',
      'nếu L có ít hơn n đỉnh: có chu trình, các đỉnh còn lại bị kẹt',
      'ngược lại: L là một thứ tự tô-pô'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
