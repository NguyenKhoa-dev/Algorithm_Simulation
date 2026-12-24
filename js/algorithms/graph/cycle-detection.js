/* Cycle Detection (DFS): DFS đệ quy (ngăn xếp khung) trên toàn đồ thị, gặp cạnh tới đỉnh còn trong ngăn xếp thì khép chu trình; dừng sớm. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;

  function* run(input) {
    const adj = AS.graphData.neighbors(input);
    const directed = input.directed;
    const a = M.arrow(input);
    const seen = Array(input.n).fill(false);
    const onStack = Array(input.n).fill(false);
    const parent = Array(input.n).fill(-1);
    const frames = []; // mỗi khung: { u, k } với k = vị trí kế tiếp trong adj[u]
    let count = 0;
    let trees = 0;
    const stack = function () { return M.list(frames.map(function (f) { return f.u; })); };

    // Vào DFS(v): đẩy lên ngăn xếp rồi đánh dấu đã thăm
    function* enter(v, from) {
      frames.push({ u: v, k: 0 });
      onStack[v] = true;
      parent[v] = from === null ? -1 : from;
      const head = from === null ? 'Đỉnh ' + v + ' chưa thăm → mở cây DFS thứ ' + trees + ': gọi DFS(' + v + '), đẩy ' + v : 'Gọi DFS(' + v + '): đẩy ' + v;
      yield { type: 'push', line: 2, v: v, ds: 'stack', msg: head + ' lên ngăn xếp: S = ' + stack() };
      seen[v] = true;
      count++;
      const tail = from === null ? v + ' là gốc của cây mới' : 'cha của ' + v + ' là ' + from;
      yield { type: 'visit', line: 3, v: v, from: from, msg: 'Đánh dấu đỉnh ' + v + ' đã thăm (thứ tự ' + count + '), ' + tail };
    }

    for (let x = 0; x < input.n; x++) {
      if (seen[x]) continue;
      trees++;
      yield* enter(x, null);
      while (frames.length > 0) {
        const f = frames[frames.length - 1];
        const u = f.u;
        if (f.k >= adj[u].length) {
          frames.pop();
          onStack[u] = false;
          yield { type: 'pop', line: 9, v: u, ds: 'stack', msg: 'Đỉnh ' + u + ' đã xét hết đỉnh kề → quay lui, lấy ' + u + ' khỏi ngăn xếp (đã xong): S = ' + stack() };
          continue;
        }
        const v = adj[u][f.k++];
        const pre = 'Xét cạnh ' + u + a + v + ': ';
        if (!seen[v]) {
          yield { type: 'edge', line: 5, u: u, v: v, msg: M.edge(input, u, v, true) };
          yield* enter(v, u);
        } else if (!directed && v === parent[u]) {
          yield { type: 'edge', line: 7, u: u, v: v, msg: pre + v + ' là cha của ' + u + ' (cạnh vừa đi xuống) → bỏ qua' };
        } else if (onStack[v]) {
          const nodes = frames.slice(frames.findIndex(function (g) { return g.u === v; })).map(function (g) { return g.u; });
          yield { type: 'edge', line: 7, u: u, v: v, msg: pre + 'đỉnh ' + v + ' đang nằm trong ngăn xếp → khép chu trình' };
          yield { type: 'cycle', line: 8, u: u, v: v, msg: 'Phát hiện chu trình: ' + M.cycleText(input, nodes) + ' → dừng' };
          yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.cycle(input, nodes) + '.' };
          return;
        } else {
          yield { type: 'edge', line: 7, u: u, v: v, msg: pre + 'đỉnh ' + v + ' đã xong (không còn trong ngăn xếp) → bỏ qua' };
        }
      }
    }
    yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.cycle(input, null) + '.' };
  }

  function isPrefix(part, whole) { return part.length <= whole.length && part.every(function (x, i) { return x === whole[i]; }); }

  // So khớp rừng DFS tham chiếu (tiền tố khi dừng sớm) và chứng nhận có/không chu trình độc lập
  function verify(input, st) {
    const ref = AS.graphRef.forest(input, 'dfs');
    const cyc = st.cycle;
    const same = function (x, y) { return cyc === null ? x.join() === y.join() : isPrefix(x, y); };
    if (!same(st.order, ref.order)) return 'Thứ tự thăm sai: được [' + st.order.join(', ') + '], cần tiền tố của [' + ref.order.join(', ') + ']';
    for (const v of st.order) if (st.parent[v] !== ref.parent[v]) return 'Cha của đỉnh ' + v + ' sai: được ' + st.parent[v] + ', cần ' + ref.parent[v];
    if (!same(st.popped, ref.popped)) return 'Thứ tự quay lui sai: được [' + st.popped.join(', ') + '], cần [' + ref.popped.join(', ') + ']';
    const has = AS.graphRef.hasCycle(input);
    if ((cyc !== null) !== has) return cyc !== null ? 'Báo có chu trình nhưng tham chiếu nói không có' : 'Bỏ sót chu trình: tham chiếu nói đồ thị có chu trình';
    if (cyc !== null) {
      const err = AS.graphRef.cycleCertificate(input, cyc.nodes);
      if (err) return 'Chu trình không hợp lệ: ' + err;
      if (st.frontier.slice(st.frontier.length - cyc.nodes.length).join() !== cyc.nodes.join()) return 'Chu trình không phải đoạn cuối ngăn xếp';
      return null;
    }
    if (input.directed) {
      return AS.graphRef.isTopoOrder(input, st.popped.slice().reverse()) ? null : 'Không chu trình nhưng đảo thứ tự quay lui không phải thứ tự tô-pô';
    }
    return input.edges.length === input.n - st.compCount ? null : 'Không chu trình nhưng m = ' + input.edges.length + ' ≠ n − số cây = ' + (input.n - st.compCount);
  }

  AS.register({
    id: 'cycle-detection', category: 'graph', name: 'Cycle Detection (DFS)',
    complexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    shortestPath: false, wholeGraph: true, weighted: false, task: 'cycle',
    legendTags: ['finished', 'tree', 'cycle'],
    description: 'Dùng DFS trên toàn đồ thị (thử lần lượt mọi đỉnh chưa thăm làm gốc) để kiểm tra đồ thị có chu trình không. Ngăn xếp lời gọi luôn là đường đi từ gốc tới đỉnh đang xét; gặp cạnh tới một đỉnh còn trong ngăn xếp là khép được chu trình (vô hướng: trừ cạnh vừa đi xuống từ cha). Kết quả: "Có chu trình" kèm một chu trình cụ thể, hoặc "Không có chu trình".',
    explain: {
      idea: 'Như đi dạo trong khu phố và nhớ con đường mình đang đi: nếu một ngã rẽ dẫn về đúng một nơi vẫn nằm trên con đường đó thì bạn vừa đi một vòng. DFS giữ con đường hiện tại trong ngăn xếp (các đỉnh đang đi dở) nên nhận ra ngay lúc khép vòng.',
      steps: [
        'Lấy lần lượt từng đỉnh chưa thăm (0..n−1) làm gốc và chạy DFS từ nó.',
        'Vào một đỉnh: đẩy lên ngăn xếp, đánh dấu đã thăm, rồi xét các đỉnh kề theo số tăng dần.',
        'Đỉnh kề chưa thăm: đi sâu vào nó. Đỉnh kề đã xong (đã rời ngăn xếp): bỏ qua.',
        'Đồ thị vô hướng: cạnh quay về đúng cha vừa đi xuống không tính là chu trình, bỏ qua.',
        'Đỉnh kề còn trong ngăn xếp: khép được chu trình → báo và dừng. Duyệt hết mà không gặp thì kết luận không có chu trình.'
      ],
      pros: [
        'Dùng được cho cả đồ thị vô hướng và có hướng (công tắc “Có hướng”).',
        'Dừng ngay ở chu trình đầu tiên và chỉ ra chu trình cụ thể, không chỉ trả lời có/không.',
        'Nhanh: tối đa O(V + E) (V số đỉnh, E số cạnh).'
      ],
      cons: [
        'Chỉ báo một chu trình (cái gặp đầu tiên), không liệt kê mọi chu trình.',
        'Chu trình tìm được chưa chắc là chu trình ngắn nhất.'
      ],
      whenToUse: 'Khi cần kiểm tra có “vòng lặp” không, ví dụ các môn tiên quyết vòng vô lý (A cần B, B lại cần A), hoặc mạng dây điện có mạch vòng. Nên chạy trước khi sắp xếp tô-pô.'
    },
    pseudocode: [
      'hàm DFS(u):',
      '  đẩy u lên S',
      '  đánh dấu u đã thăm',
      '  với mỗi v kề u (tăng dần):',
      '    nếu v chưa thăm:',
      '      cha[v] ← u; DFS(v)',
      '    ngược lại nếu v trong S và (có hướng hoặc v ≠ cha[u]):',
      '      báo chu trình v → … → u → v; dừng',
      '  lấy u khỏi S (quay lui)',
      'với mỗi x = 0..n−1:',
      '  nếu x chưa thăm:',
      '    cha[x] ← −1; DFS(x)',
      'báo "không có chu trình"'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
