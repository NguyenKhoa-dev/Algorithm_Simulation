/* Ca kiểm thử viết tay và sinh ngẫu nhiên cho nhóm Đồ thị (AlgoSim.graphCases). Mọi ca có options: { directed }; weights song song edges (thiếu thì mọi cạnh nặng 1). */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const G = AS.graphData;

  // Dựng ca từ danh sách cạnh viết tay (bố cục tròn)
  function mk(name, n, edges, s, directed, weights) {
    const data = { n: n, edges: edges, weights: weights, pos: G.circleLayout(n), layout: 'circle' };
    return { name: name, input: G.makeInput(data, s, { directed: !!directed }), options: { directed: !!directed } };
  }

  function fromData(name, data, s, directed) {
    return { name: name, input: G.makeInput(data, s, { directed: directed }), options: { directed: directed } };
  }

  function path(n) { const e = []; for (let k = 0; k + 1 < n; k++) e.push([k, k + 1]); return e; }

  function cycleEdges(n) { const e = path(n); e.push([n - 1, 0]); return e; }

  function complete(n) {
    const e = [];
    for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) e.push([u, v]);
    return e;
  }

  // Ca đã có từ BFS/DFS
  function classicCases() {
    const star = []; for (let k = 1; k <= 6; k++) star.push([0, k]);
    const bin = []; for (let k = 1; k < 7; k++) bin.push([Math.floor((k - 1) / 2), k]);
    const grid = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if (c < 2) grid.push([3 * r + c, 3 * r + c + 1]);
      if (r < 2) grid.push([3 * r + c, 3 * r + c + 3]);
    }
    const dag = [[0, 1], [0, 2], [1, 3], [2, 3]];
    const mess = [[0, 3], [0, 1], [0, 2], [1, 3]];
    return [
      mk('1 đỉnh vô hướng', 1, [], 0, false), mk('1 đỉnh có hướng', 1, [], 0, true),
      mk('một cạnh s=0', 2, [[0, 1]], 0), mk('một cạnh s=1', 2, [[0, 1]], 1),
      mk('một cạnh có hướng s=1', 2, [[0, 1]], 1, true),
      mk('đường s=0', 5, path(5), 0), mk('đường s=2', 5, path(5), 2),
      mk('chu trình 6', 6, cycleEdges(6), 0), mk('sao s=3', 7, star, 3), mk('K5', 5, complete(5), 0),
      mk('cây nhị phân 7', 7, bin, 0), mk('lưới 3x3 s=4', 9, grid, 4),
      mk('không liên thông s=0', 6, [[0, 1], [1, 2], [3, 4]], 0), mk('không liên thông s=5', 6, [[0, 1], [1, 2], [3, 4]], 5),
      mk('có hướng chu trình s=1', 3, [[0, 1], [1, 2], [2, 0]], 1, true),
      mk('DAG s=0', 4, dag, 0, true), mk('DAG s=3', 4, dag, 3, true),
      mk('hai chiều s=0', 3, [[0, 1], [1, 0], [1, 2]], 0, true), mk('hai chiều s=2', 3, [[0, 1], [1, 0], [1, 2]], 2, true),
      mk('cạnh lộn xộn vô hướng', 4, mess, 0, false), mk('cạnh lộn xộn có hướng', 4, mess, 0, true)
    ];
  }

  // Ca của đợt toàn đồ thị: ví dụ chuẩn U, U', D, D' và các ca biên
  function wholeGraphCases() {
    const u = [[0, 1], [0, 2], [1, 3], [2, 3], [4, 5]];
    const d = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [5, 4]];
    const back = path(16).map(function (e) { return [e[1], e[0]]; });
    return [
      mk('U s=0', 7, u, 0), mk('U s=6', 7, u, 6), mk('U\' = U + 1-2', 7, u.concat([[1, 2]]), 0),
      mk('C6 vô hướng', 6, cycleEdges(6), 0), mk('C5 vô hướng', 5, cycleEdges(5), 0), mk('tam giác', 3, [[0, 1], [0, 2], [1, 2]], 0),
      mk('K4 vô hướng', 4, complete(4), 0), mk('6 đỉnh cô lập', 6, [], 0), mk('chu trình lẻ ở thành phần cuối', 7, [[0, 1], [2, 3], [4, 5], [4, 6], [5, 6]], 0),
      mk('chu trình chẵn ở thành phần cuối', 6, [[0, 1], [2, 3], [2, 4], [3, 5], [4, 5]], 0),
      mk('đường 16 vô hướng', 16, path(16), 7), mk('cạnh lộn xộn U', 7, [[4, 5], [3, 2], [1, 0], [2, 0], [3, 1]], 5),
      mk('D s=0', 6, d, 0, true), mk('D s=5', 6, d, 5, true), mk('D\' = D + 4->1', 6, d.concat([[4, 1]]), 0, true),
      mk('chuỗi dài có hướng', 16, path(16), 0, true), mk('chuỗi ngược có hướng', 16, back, 0, true),
      mk('hai chiều 0↔1', 2, [[0, 1], [1, 0]], 0, true), mk('chu trình 3 có hướng', 3, [[0, 1], [1, 2], [2, 0]], 0, true),
      mk('DAG + chu trình không tới được từ 0', 6, [[0, 1], [2, 3], [3, 4], [4, 2], [4, 5]], 0, true),
      mk('có hướng không cạnh', 4, [], 0, true), mk('cạnh tới đỉnh đã xong rồi chu trình', 4, [[0, 1], [0, 2], [2, 1], [2, 3], [3, 2]], 0, true),
      mk('bắc cầu đủ 4 đỉnh', 4, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], 0, true)
    ];
  }

  // Ca cây khung (vô hướng): ví dụ chuẩn W, W2, K và các ca biên; trọng số theo từng cạnh
  function mstCases() {
    const w = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]];
    const ww = [4, 3, 1, 2, 5, 6, 7, 8, 9];
    const w2 = [[0, 1], [0, 2], [1, 2], [3, 4], [3, 5], [4, 5]];
    const down = path(16).map(function (_, k) { return 9 - Math.floor(9 * k / 15); });
    const k6 = complete(6);
    const mess = w.map(function (e) { return [e[1], e[0]]; }).reverse();
    return [
      mk('MST W', 6, w, 0, false, ww), mk('MST W s=5', 6, w, 5, false, ww),
      mk('MST W2', 7, w2, 0, false, [2, 5, 3, 4, 1, 1]), mk('MST K', 4, complete(4), 0, false),
      mk('MST n=1', 1, [], 0, false), mk('MST 6 đỉnh cô lập', 6, [], 0, false),
      mk('MST đường 16 trọng số không tăng', 16, path(16), 0, false, down.slice(0, 15)),
      mk('MST C6 cùng trọng số 5', 6, cycleEdges(6), 0, false, [5, 5, 5, 5, 5, 5]),
      mk('MST K6 trọng số weightsFor', 6, k6, 0, false, G.weightsFor(6, k6)),
      mk('MST W cạnh lộn xộn', 6, mess, 3, false, ww.slice().reverse()),
      mk('MST hai chiều khác trọng số', 2, [[0, 1], [1, 0]], 0, false, [5, 3]),
      mk('MST hợp hai tập có nhãn', 4, [[0, 1], [2, 3], [1, 2]], 0, false, [1, 1, 2])
    ];
  }

  function generatedCases(rng) {
    const out = [];
    G.KINDS.forEach(function (kind) {
      const d = G.createInput({ size: 16, kind: kind }, rng);
      out.push({ name: kind + ' 16 vô hướng', input: G.makeInput(d, G.pickTarget(d, 'random', rng, {}), {}), options: { directed: false } });
    });
    ['sparse', 'dense', 'grid', 'tree', 'dag', 'disconnected'].forEach(function (kind) {
      out.push(fromData(kind + ' 16 có hướng', G.createInput({ size: 16, kind: kind }, rng), 0, true));
    });
    return out;
  }

  function randomCases(rng, count) {
    const list = [];
    for (let k = 1; k <= count; k++) {
      const n = U.randomInt(rng, 1, 16);
      const edges = [];
      const tries = U.randomInt(rng, 0, 2 * n);
      for (let t = 0; t < tries; t++) {
        const a = U.randomInt(rng, 0, n - 1);
        const b = U.randomInt(rng, 0, n - 1);
        if (a !== b) edges.push([a, b]);
      }
      list.push(mk('ngẫu nhiên #' + k, n, edges, U.randomInt(rng, 0, n - 1), k % 2 === 0, G.weightsFor(n, edges)));
    }
    return list;
  }

  AS.graphCases = {
    mk: mk,
    all: function (rng, count) {
      return classicCases().concat(wholeGraphCases(), mstCases(), generatedCases(rng), randomCases(rng, count));
    }
  };
})(window.AlgoSim);
