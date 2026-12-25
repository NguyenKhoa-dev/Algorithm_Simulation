/* Minimum Spanning Tree (Prim): nuôi cây từ một gốc, hàng đợi ưu tiên chứa cạnh từ cây ra ngoài (bản lazy). Chỉ đồ thị vô hướng. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;
  const G = AS.graphData;

  // Mục PQ [w, u, v] sắp theo thứ tự từ điển (w, u, v)
  function insertSorted(pq, item) {
    let at = 0;
    while (at < pq.length && (pq[at][0] - item[0] || pq[at][1] - item[1] || pq[at][2] - item[2]) < 0) at++;
    pq.splice(at, 0, item);
  }

  function* run(input) {
    const n = input.n;
    const adj = G.neighbors(input);
    const inTree = Array(n).fill(false);
    const pq = [];
    let count = 0;
    let trees = 0;
    let taken = 0;
    let total = 0;

    // THÊM(u): đọc kề tăng dần, đưa cạnh tới đỉnh chưa trong cây vào PQ
    function* expand(u) {
      for (const y of adj[u]) {
        const w = G.weightOf(input, u, y);
        const fresh = !inTree[y];
        if (fresh) insertSorted(pq, [w, u, y]);
        const tail = fresh ? ' → đưa ' + M.edgeText(u, y, w) + ' vào PQ: PQ = ' + M.pqText(pq) : ' → bỏ qua';
        yield {
          type: 'edge', line: 14, u: u, v: y,
          msg: 'Xét cạnh ' + M.wedge(u, y, w) + ': đỉnh ' + y + (fresh ? ' chưa trong cây' : ' đã trong cây') + tail
        };
      }
    }

    for (let x = 0; x < n; x++) {
      if (inTree[x]) continue;
      inTree[x] = true;
      count++;
      trees++;
      yield {
        type: 'visit', line: 4, v: x, from: null,
        msg: 'PQ rỗng, đỉnh ' + x + ' chưa trong cây → bắt đầu cây thứ ' + trees + ' từ gốc ' + x + ': đưa ' + x + ' vào cây (thứ tự ' + count + ')'
      };
      yield* expand(x);
      while (pq.length > 0) {
        const top = pq.shift();
        const w = top[0];
        const u = top[1];
        const v = top[2];
        const head = 'Lấy ' + M.edgeText(u, v, w) + ' nhỏ nhất khỏi PQ: đỉnh ' + v;
        if (inTree[v]) {
          yield { type: 'reject', line: 8, u: u, v: v, w: w, msg: head + ' đã trong cây → loại cạnh ' + M.wedge(u, v, w) + ' vì tạo chu trình: PQ = ' + M.pqText(pq) };
          continue;
        }
        inTree[v] = true;
        count++;
        taken++;
        total += w;
        yield {
          type: 'accept', line: 10, u: u, v: v, w: w,
          msg: head + ' chưa trong cây → nhận cạnh ' + M.wedge(u, v, w) + ' vào T, tổng trọng số ' + total + ': PQ = ' + M.pqText(pq)
        };
        yield { type: 'visit', line: 11, v: v, from: u, msg: 'Đưa đỉnh ' + v + ' vào cây (thứ tự ' + count + '), cha của ' + v + ' là ' + u };
        yield* expand(v);
      }
    }
    yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.mst(n, taken, total) + '.' };
  }

  // So khớp Prim tham chiếu (đúng thứ tự quyết định), rồi chứng nhận độc lập
  function verify(input, st) {
    const R = AS.graphRef;
    const ref = R.prim(input);
    if (input.directed) return 'Prim: chỉ áp dụng cho đồ thị vô hướng';
    if (st.order.join() !== ref.order.join()) return 'Prim: thứ tự thăm [' + st.order.join(', ') + '] khác tham chiếu [' + ref.order.join(', ') + ']';
    if (st.parent.join() !== ref.parent.join()) return 'Prim: cây cha [' + st.parent.join(', ') + '] khác tham chiếu [' + ref.parent.join(', ') + ']';
    if (st.mst.join() !== ref.accepted.join()) return 'Prim: cạnh nhận [' + st.mst.join(', ') + '] khác tham chiếu [' + ref.accepted.join(', ') + ']';
    if (st.rejected.join() !== ref.rejected.join()) return 'Prim: cạnh loại [' + st.rejected.join(', ') + '] khác tham chiếu [' + ref.rejected.join(', ') + ']';
    if (st.maxFrontier !== ref.maxPq) return 'Prim: hàng đợi ưu tiên lớn nhất ' + st.maxFrontier + ', phải là ' + ref.maxPq;
    const cert = R.mstCertificate(input, st.mst);
    if (cert) return 'Prim: ' + cert;
    if (st.totalWeight !== R.msfWeight(input)) return 'Prim: tổng trọng số ' + st.totalWeight + ' khác ' + R.msfWeight(input);
    if (st.mst.length + st.rejected.length !== input.edges.length) return 'Prim: số cạnh nhận + loại khác số cạnh';
    const roots = st.parent.filter(function (p) { return p < 0; }).length;
    if (roots !== st.compCount || roots !== input.n - st.mst.length) return 'Prim: số gốc ' + roots + ' không khớp số cây';
    return st.pq.length === 0 ? null : 'Prim: hàng đợi ưu tiên còn phần tử';
  }

  AS.register({
    id: 'prim', category: 'graph', name: 'Minimum Spanning Tree (Prim)',
    complexity: { best: 'O(E²)', avg: 'O(E²)', worst: 'O(E²)', space: 'O(E)' },
    shortestPath: false, wholeGraph: true, weighted: true, task: 'mst-prim',
    requires: { directed: false }, legendTags: ['finished', 'mst', 'pq'],
    description: 'Dựng cây khung nhỏ nhất của đồ thị vô hướng có trọng số: nuôi một cây từ đỉnh gốc, đưa mọi cạnh từ cây ra ngoài vào hàng đợi ưu tiên và mỗi lần lấy cạnh nhẹ nhất. Cạnh dẫn tới đỉnh mới thì được nhận vào cây, cạnh mà hai đầu đã trong cây thì bị loại vì tạo chu trình. Đồ thị không liên thông thì mở cây mới từ đỉnh nhỏ nhất còn lại và kết quả là rừng khung nhỏ nhất. Bản này cài hàng đợi ưu tiên bằng mảng luôn sắp xếp (mỗi lần chèn phải dịch các phần tử) nên tốn O(E²) thời gian với E là số cạnh; cài bằng heap nhị phân như sách giáo khoa thì chỉ O(E log E).',
    explain: {
      idea: 'Như kéo dây điện cho một làng: bắt đầu từ một nhà, mỗi lần chọn đoạn dây rẻ nhất nối một nhà đã có điện với một nhà chưa có. Lặp lại tới khi mọi nhà đều có điện, ta được cây khung nhỏ nhất (nối hết các đỉnh, không vòng, tổng trọng số nhỏ nhất).',
      steps: [
        'Bắt đầu từ đỉnh nhỏ nhất chưa trong cây làm gốc và đưa nó vào cây.',
        'Đưa mọi cạnh từ đỉnh vừa vào cây tới đỉnh ngoài cây vào hàng đợi ưu tiên (luôn lấy ra cạnh nhẹ nhất trước).',
        'Lấy cạnh nhẹ nhất ra: nếu đầu kia đã trong cây thì loại (sẽ tạo vòng); nếu chưa thì nhận cạnh, đưa đỉnh đó vào cây.',
        'Lặp lại bước 2–3 tới khi hàng đợi ưu tiên rỗng.',
        'Còn đỉnh chưa trong cây (đồ thị không liên thông) thì mở cây mới từ đỉnh nhỏ nhất còn lại; kết quả là rừng khung.'
      ],
      pros: [
        'Luôn cho tổng trọng số nhỏ nhất; cây lớn dần liền một khối nên dễ theo dõi.',
        'Không cần sắp xếp trước toàn bộ cạnh; chỉ xét các cạnh quanh phần cây đã có.'
      ],
      cons: [
        'Chỉ dùng cho đồ thị vô hướng có trọng số.',
        'Bản lazy giữ cả cạnh cũ trong hàng đợi nên có lượt lấy ra rồi loại; cần thêm bộ nhớ O(E).',
        'Hàng đợi ở đây là mảng luôn sắp xếp, mỗi lần chèn phải dịch phần tử nên tốn O(E²) thời gian; heap chỉ tốn O(E log E).'
      ],
      whenToUse: 'Khi cần nối mọi điểm với tổng chi phí nhỏ nhất, như đi dây điện, cáp mạng hay đường ống, nhất là khi muốn mạng lớn dần từ một điểm xuất phát. Chỉ cho đồ thị vô hướng.'
    },
    pseudocode: [
      'T ← {}; PQ ← rỗng; tổng ← 0',
      'với mỗi x = 0..n−1:',
      '  nếu x chưa trong cây:',
      '    đánh dấu x trong cây (gốc mới); THÊM(x)',
      '    trong khi PQ khác rỗng:',
      '      [w, u, v] ← lấy mục nhỏ nhất khỏi PQ',
      '      nếu v đã trong cây:',
      '        loại cạnh u – v (tạo chu trình)',
      '      ngược lại:',
      '        nhận u – v vào T; tổng ← tổng + w',
      '        đánh dấu v trong cây; cha[v] ← u; THÊM(v)',
      'hàm THÊM(u):',
      '  với mỗi v kề u (tăng dần):',
      '    nếu v chưa trong cây: đưa [w(u, v), u, v] vào PQ'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
