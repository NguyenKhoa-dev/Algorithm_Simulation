/* Minimum Spanning Tree (Kruskal): sắp cạnh tăng theo trọng số, nhận cạnh nối hai tập khác nhau (union-find). Chỉ đồ thị vô hướng. */
(function (AS) {
  'use strict';

  const M = AS.graphMsg;

  function* run(input) {
    const n = input.n;
    const m = input.edges.length;
    // Sắp (w, u, v): edges đã sắp (u, v) nên sắp ổn định theo w là đủ
    const order = input.edges.map(function (_, k) { return k; });
    order.sort(function (a, b) { return input.weights[a] - input.weights[b] || a - b; });
    const root = [];
    for (let v = 0; v < n; v++) root.push(v);
    const find = function (x) { while (root[x] !== x) { root[x] = root[root[x]]; x = root[x]; } return x; };
    let taken = 0;
    let total = 0;
    for (let p = 0; p < m && taken < n - 1; p++) {
      const k = order[p];
      const u = input.edges[k][0];
      const v = input.edges[k][1];
      const w = input.weights[k];
      const a = find(u);
      const b = find(v);
      const same = a === b;
      yield {
        type: 'edge', line: 4, u: u, v: v,
        msg: 'Xét cạnh thứ ' + (p + 1) + '/' + m + ' đã sắp: ' + M.wedge(u, v, w) + '; find(' + u + ') = ' + a + ', find(' + v + ') = ' + b +
          (same ? ' → cùng tập' : ' → khác tập')
      };
      if (same) {
        yield { type: 'reject', line: 6, u: u, v: v, w: w, msg: 'Bỏ cạnh ' + M.wedge(u, v, w) + ': hai đầu đã cùng tập (đại diện ' + a + ') → thêm vào sẽ tạo chu trình' };
        continue;
      }
      const r = Math.min(a, b);
      root[Math.max(a, b)] = r;
      taken++;
      total += w;
      const members = [];
      for (let x = 0; x < n; x++) if (find(x) === r) members.push(x);
      yield {
        type: 'accept', line: 8, u: u, v: v, w: w,
        msg: 'Nhận cạnh ' + M.wedge(u, v, w) + ' vào T, hợp hai tập thành ' + M.set(members) + ' (đại diện ' + r + '): T có ' + taken +
          ' cạnh, tổng trọng số ' + total + (taken === n - 1 ? '; đã đủ ' + (n - 1) + ' cạnh → dừng' : '')
      };
    }
    yield { type: 'done', line: null, msg: 'Hoàn tất! ' + M.mst(n, taken, total) + '.' };
  }

  // Phần kiểm tra độc lập của Kruskal (tiền tố "Kruskal: ")
  function checkOrder(input, st) {
    const m = input.edges.length;
    const key = function (k) { return [input.weights[k], input.edges[k][0], input.edges[k][1]]; };
    if (st.sorted.slice().sort(function (a, b) { return a - b; }).join() !== Array.from({ length: m }, function (_, k) { return k; }).join()) {
      return 'Kruskal: danh sách đã sắp không phải hoán vị của các cạnh';
    }
    for (let i = 1; i < m; i++) {
      const a = key(st.sorted[i - 1]);
      const b = key(st.sorted[i]);
      if (a[0] > b[0] || (a[0] === b[0] && (a[1] > b[1] || (a[1] === b[1] && a[2] > b[2])))) return 'Kruskal: danh sách đã sắp sai thứ tự (w, u, v) ở vị trí ' + i;
    }
    return null;
  }

  function checkDecisions(st) {
    const at = function (k) { return st.sorted.indexOf(k); };
    const merged = st.mst.concat(st.rejected).sort(function (a, b) { return at(a) - at(b); });
    if (merged.join() !== st.sorted.slice(0, st.cursor).join()) return 'Kruskal: cạnh nhận/loại không khớp thứ tự đã sắp';
    const inc = function (list) { return list.every(function (k, i) { return i === 0 || at(list[i - 1]) < at(k); }); };
    if (!inc(st.mst) || !inc(st.rejected)) return 'Kruskal: thứ tự quyết định không tăng theo danh sách đã sắp';
    if (st.mst.length === st.n - 1 && st.cursor > 0 && st.sorted[st.cursor - 1] !== st.mst[st.mst.length - 1]) return 'Kruskal: xét thừa cạnh sau khi đã đủ n − 1 cạnh';
    return null;
  }

  function checkLabels(input, st) {
    const lone = [];
    const labels = {};
    for (let v = 0; v < input.n; v++) if (st.comp[v] === 0) lone.push(v); else labels[st.comp[v]] = true;
    const ends = {};
    for (let i = 0; i < st.mst.length; i++) {
      const e = input.edges[st.mst[i]];
      if (st.comp[e[0]] === 0 || st.comp[e[0]] !== st.comp[e[1]]) return 'Kruskal: hai đầu cạnh đã nhận ' + e.join('-') + ' phải cùng nhãn tập khác 0';
      ends[e[0]] = ends[e[1]] = true;
    }
    if (lone.some(function (v) { return ends[v]; })) return 'Kruskal: đỉnh nhãn 0 lại là đầu của cạnh đã nhận';
    if (Object.keys(labels).length + lone.length !== input.n - st.mst.length) return 'Kruskal: số tập không khớp n − số cạnh đã nhận';
    return Object.keys(labels).some(function (c) { return Number(c) > Math.floor(input.n / 2); }) ? 'Kruskal: nhãn tập vượt n/2' : null;
  }

  function verify(input, st) {
    const R = AS.graphRef;
    if (input.directed) return 'Kruskal: chỉ áp dụng cho đồ thị vô hướng';
    const bad = checkOrder(input, st);
    if (bad) return bad;
    const ref = R.kruskal(input);
    if (st.mst.join() !== ref.accepted.join()) return 'Kruskal: cạnh nhận [' + st.mst.join(', ') + '] khác tham chiếu [' + ref.accepted.join(', ') + ']';
    if (st.rejected.join() !== ref.rejected.join()) return 'Kruskal: cạnh loại [' + st.rejected.join(', ') + '] khác tham chiếu [' + ref.rejected.join(', ') + ']';
    if (st.sorted.slice(0, st.cursor).join() !== ref.examined.join()) return 'Kruskal: cạnh đã xét khác tham chiếu';
    const dec = checkDecisions(st);
    if (dec) return dec;
    if (st.cursor !== input.edges.length && st.mst.length !== input.n - 1) return 'Kruskal: dừng khi chưa hết cạnh và chưa đủ n − 1 cạnh';
    const cert = R.mstCertificate(input, st.mst);
    if (cert) return 'Kruskal: ' + cert;
    if (st.totalWeight !== R.msfWeight(input)) return 'Kruskal: tổng trọng số ' + st.totalWeight + ' khác ' + R.msfWeight(input);
    if (st.order.length !== 0) return 'Kruskal: không được thăm đỉnh';
    return checkLabels(input, st);
  }

  AS.register({
    id: 'kruskal', category: 'graph', name: 'Minimum Spanning Tree (Kruskal)',
    complexity: { best: 'O(E log E)', avg: 'O(E log E)', worst: 'O(E log E)', space: 'O(V + E)' },
    shortestPath: false, wholeGraph: true, weighted: true, task: 'mst-kruskal',
    requires: { directed: false }, legendTags: ['components', 'mst'],
    description: 'Tìm cây khung nhỏ nhất (rừng khung nếu đồ thị không liên thông) của đồ thị vô hướng có trọng số: sắp mọi cạnh tăng theo trọng số rồi xét lần lượt, nhận cạnh nếu hai đầu thuộc hai tập khác nhau và bỏ cạnh nếu hai đầu đã cùng tập (vì sẽ tạo chu trình). Các tập đỉnh được quản lý bằng union-find, mỗi tập một màu, đại diện là đỉnh nhỏ nhất. Dừng khi đã đủ n − 1 cạnh hoặc hết cạnh; kết quả cho biết các cạnh được chọn và tổng trọng số.',
    explain: {
      idea: 'Như làm đường nối các làng với ít tiền nhất: xếp mọi đoạn đường theo giá từ rẻ đến đắt, xét từng đoạn và chỉ làm đoạn nối hai nhóm làng chưa thông nhau; đoạn nối hai làng vốn đã thông thì bỏ vì chỉ tạo đường vòng.',
      steps: [
        'Sắp mọi cạnh tăng dần theo trọng số (bằng nhau thì theo số hiệu đỉnh).',
        'Ban đầu mỗi đỉnh là một nhóm riêng.',
        'Xét lần lượt từng cạnh: dùng union-find (bảng tra nhanh đỉnh thuộc nhóm nào) tìm nhóm của hai đầu.',
        'Hai đầu khác nhóm: nhận cạnh và gộp hai nhóm làm một. Cùng nhóm: bỏ cạnh vì sẽ tạo vòng.',
        'Dừng khi đã nhận đủ n − 1 cạnh hoặc hết cạnh; thiếu cạnh nghĩa là đồ thị không liên thông, kết quả là rừng khung.'
      ],
      pros: [
        'Luôn cho tổng trọng số nhỏ nhất; ý tưởng “chọn cạnh rẻ nhất còn hợp lệ” rất dễ nhớ.',
        'Tự xử lý đồ thị không liên thông, cho rừng khung mà không cần chọn gốc.',
        'Dừng sớm khi đủ n − 1 cạnh, không cần xét các cạnh đắt còn lại.'
      ],
      cons: [
        'Chỉ dùng cho đồ thị vô hướng có trọng số.',
        'Phải sắp xếp toàn bộ cạnh trước, tốn O(E log E); cần thêm bộ nhớ O(V + E).',
        'Các cạnh được chọn rải rác khắp nơi, cây không lớn dần từ một điểm như Prim.'
      ],
      whenToUse: 'Khi cần mạng nối với tổng chi phí nhỏ nhất và đã có sẵn danh sách cạnh, nhất là đồ thị thưa (ít cạnh), ví dụ nối các trạm phát sóng. Chỉ cho đồ thị vô hướng.'
    },
    pseudocode: [
      "E' ← mọi cạnh sắp tăng theo (w, u, v)",
      'mỗi đỉnh v là một tập riêng: gốc[v] ← v; T ← {}',
      "trong khi |T| < n − 1 và E' còn cạnh:",
      "  u – v (w) ← cạnh kế tiếp của E'; a ← find(u); b ← find(v)",
      '  nếu a = b:',
      '    bỏ u – v (hai đầu đã cùng tập → tạo chu trình)',
      '  ngược lại:',
      '    nhận u – v vào T; gốc[max(a, b)] ← min(a, b)'
    ],
    run: run,
    verify: verify
  });
})(window.AlgoSim);
