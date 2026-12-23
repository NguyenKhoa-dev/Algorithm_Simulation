'use strict';
/* Kiểm thử BFS/DFS (spec v0.9.0-bfs F1-F9, v0.9.0-dfs P1-P8, quy ước D1-D12): metadata, ví dụ trong spec, ca biên, so với mô hình tham chiếu. */
const H = require('./harness');
const Ref = require('./graph-ref');
const eq = H.eq;

const PSEUDO = {
  bfs: ['đánh dấu s đã thăm; cha[s] ← −1', 'Q ← [s]', 'trong khi Q khác rỗng:', '  u ← lấy phần tử đầu của Q', '  với mỗi v kề u (tăng dần):',
    '    nếu v chưa thăm:', '      đánh dấu v đã thăm; cha[v] ← u', '      thêm v vào cuối Q'],
  dfs: ['hàm DFS(u):', '  đẩy u lên S', '  đánh dấu u đã thăm', '  với mỗi v kề u (tăng dần):', '    nếu v chưa thăm:', '      cha[v] ← u; DFS(v)', '  lấy u khỏi S (quay lui)', 'cha[s] ← −1; DFS(s)']
};
const NAMES = { bfs: 'Breadth-First Search (BFS)', dfs: 'Depth-First Search (DFS)' };
const LINES = { bfs: { visit: [1, 7], push: [2, 8], pop: [4], edge: [6] }, dfs: { push: [2], visit: [3], edge: [5], pop: [7] } };
const CX = { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' };

function mk(AS, n, edges, s, directed) {
  const cat = AS.getCategory('graph');
  return cat.makeInput({ n: n, edges: edges, pos: AS.graphData.circleLayout(n), layout: 'circle' }, s, { directed: !!directed });
}
const range = function (n) { const a = []; for (let i = 0; i < n; i++) a.push(i); return a; };
const pathE = function (n) { return range(n - 1).map(function (k) { return [k, k + 1]; }); };
const complete = function (n) { const e = []; for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) e.push([u, v]); return e; };
const star = function (k) { return range(k).map(function (i) { return [0, i + 1]; }); };
const binTree = function (n) { return range(n - 1).map(function (i) { return [Math.floor(i / 2), i + 1]; }); };
const grid3 = function () { const e = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { if (c < 2) e.push([3 * r + c, 3 * r + c + 1]); if (r < 2) e.push([3 * r + c, 3 * r + c + 3]); } return e; };

function steps(AS, id, input) { return AS.utils.collectSteps(AS.get(id), input).steps; }

function metaTests(T, env) {
  const AS = env.AS;
  const desc = {
    bfs: 'Duyệt đồ thị theo từng lớp bằng hàng đợi (vào trước ra trước): thăm mọi đỉnh kề của s, rồi các đỉnh cách s hai cạnh, cứ thế lan rộng dần. Mỗi đỉnh được đánh dấu ngay khi đưa vào hàng đợi nên chỉ vào hàng đợi một lần. Cây cha thu được cho đường đi ít cạnh nhất từ s tới mọi đỉnh tới được.',
    dfs: 'Duyệt theo chiều sâu: từ đỉnh đang xét, đi ngay sang đỉnh kề chưa thăm đầu tiên và tiếp tục đi sâu; khi hết đường thì quay lui. Dùng ngăn xếp (chính là ngăn xếp lời gọi đệ quy), nên ngăn xếp luôn là đường đi từ đỉnh bắt đầu tới đỉnh hiện tại. Cây DFS không bảo đảm đường đi ít cạnh nhất.'
  };
  ['bfs', 'dfs'].forEach(function (id) {
    const a = AS.get(id);
    const bad = [];
    if (a.name !== NAMES[id]) bad.push('name');
    if (a.category !== 'graph') bad.push('category');
    if (!eq(a.complexity, CX)) bad.push('complexity');
    if (a.shortestPath !== (id === 'bfs')) bad.push('shortestPath');
    if (a.description !== desc[id]) bad.push('description');
    if (!eq(a.pseudocode, PSEUDO[id])) bad.push('pseudocode');
    if (a.pseudocode.length > 15) bad.push('>15 dòng');
    if (typeof a.verify !== 'function') bad.push('verify');
    T.check(id === 'bfs' ? 'F1+F7+D8-bfs' : 'P1+P6+D8-dfs', bad.length === 0, id + ': metadata/mã giả nguyên văn spec (' + a.pseudocode.length + ' dòng), shortestPath=' + a.shortestPath + '. Sai: ' + (bad.join(',') || 'không'));
  });
}

// Đọc bảng ví dụ từ file spec để đối chiếu từng step (type, trường, line, msg)
function specRows(file, heading, cols) {
  const txt = H.read(file);
  const i = txt.indexOf(heading);
  if (i < 0) return null;
  const rows = [];
  txt.slice(i).split('\n').slice(1).some(function (l) {
    if (/^#{2,3} /.test(l)) return rows.length > 0;
    const m = l.match(/^\|\s*(\d+)\s*\|(.*)\|\s*$/);
    if (m) { const c = m[2].split('|').map(function (x) { return x.trim(); }); if (c.length === cols) rows.push([Number(m[1])].concat(c)); }
    return false;
  });
  return rows;
}

// "visit v=1 from=0" | "visit 1 from 0" | "push v=1" | "push 1" | "edge 0,1" | "pop v=0" | "done"
function parseStepText(t, line, id) {
  let m;
  const ds = id === 'bfs' ? 'queue' : 'stack';
  const ln = line === 'null' ? null : Number(line);
  if ((m = t.match(/^visit (?:v=)?(\d+) from[= ](\w+)$/))) return { type: 'visit', line: ln, v: Number(m[1]), from: m[2] === 'null' ? null : Number(m[2]) };
  if ((m = t.match(/^(push|pop) (?:v=)?(\d+)$/))) return { type: m[1], line: ln, v: Number(m[2]), ds: ds };
  if ((m = t.match(/^edge (\d+),(\d+)$/))) return { type: 'edge', line: ln, u: Number(m[1]), v: Number(m[2]) };
  if (t === 'done') return { type: 'done', line: null };
  return null;
}

function exampleTests(T, env) {
  const AS = env.AS;
  const A = function (n, e, s, d) { return mk(AS, n, e, s, d); };
  const spec = [
    ['bfs', 'docs/specs/v0.9.0-bfs.md', '### 5.1', 4, A(6, [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]], 0, false), 33, 'F3-A'],
    ['bfs', 'docs/specs/v0.9.0-bfs.md', '### 5.2', 4, A(6, [[0, 1], [0, 2], [1, 3], [2, 1], [3, 0], [4, 5], [5, 0]], 0, true), 18, 'F3-B'],
    ['dfs', 'docs/specs/v0.9.0-dfs.md', '### 5.1', 4, A(5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], 0, false), 26, 'P4-5.1'],
    ['dfs', 'docs/specs/v0.9.0-dfs.md', '### 5.2', 4, A(6, [[0, 1], [0, 3], [1, 2], [2, 0], [2, 3], [4, 0], [4, 5]], 0, true), 18, 'P4-5.2']
  ];
  spec.forEach(function (x) {
    const id = x[0];
    const rows = specRows(x[1], x[2], x[3]);
    const got = steps(AS, id, x[4]);
    const bad = [];
    if (!rows || rows.length !== x[5]) { bad.push('đọc spec được ' + (rows ? rows.length : 0) + ' dòng, cần ' + x[5]); } else {
      rows.forEach(function (r, k) {
        // BFS: [#, line, step, msg, Q]; DFS: [#, step, L, S, msg]
        const stepText = id === 'bfs' ? r[2] : r[1];
        const line = id === 'bfs' ? r[1] : r[2];
        const msg = id === 'bfs' ? r[3] : r[4];
        const want = parseStepText(stepText, line, id);
        const g = got[k];
        if (!want || !g) { bad.push('#' + (k + 1) + ' không đọc được "' + stepText + '"'); return; }
        const gm = Object.assign({}, g); delete gm.msg;
        if (Ref.canon(gm) !== Ref.canon(want)) bad.push('#' + (k + 1) + ' step ' + Ref.canon(gm) + ' ≠ spec ' + Ref.canon(want));
        const msgWant = msg.replace(/ \(3 đang trong Q\)$/, '');
        if (g.msg !== msgWant) bad.push('#' + (k + 1) + ' msg "' + g.msg + '" ≠ "' + msgWant + '"');
      });
    }
    T.check(x[6], bad.length === 0 && got.length === x[5], id + ': ví dụ spec ' + x[2] + ' khớp từng dòng (type, trường, line, msg nguyên văn), tổng ' + got.length + ' step. ' + bad.slice(0, 3).join(' | '));
  });
}

// Ca biên: [tên, n, cạnh, s, có hướng, tổng, thăm, cạnh xét, thứ tự, độ sâu, hàng chờ tối đa]
function table(id) {
  const common = [
    ['n=1', 1, [], 0, false, 4, 1, 0, [0], 0, 1], ['n=1 có hướng', 1, [], 0, true, 4, 1, 0, [0], 0, 1],
    ['đường từ đầu', 5, pathE(5), 0, false, 24, 5, 8, [0, 1, 2, 3, 4], 4, id === 'bfs' ? 1 : 5],
    ['K4', 4, complete(4), 0, false, 25, 4, 12, [0, 1, 2, 3], id === 'bfs' ? 1 : 3, id === 'bfs' ? 3 : 4],
    ['cây nhị phân 7', 7, binTree(7), 0, false, 34, 7, 12, id === 'bfs' ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 3, 4, 2, 5, 6], 2, id === 'bfs' ? 4 : 3],
    ['chu trình có hướng', 3, [[0, 1], [1, 2], [2, 0]], 0, true, 13, 3, 3, [0, 1, 2], 2, id === 'bfs' ? 1 : 3],
    ['không liên thông n=5 s=2', 5, [[0, 1], [2, 3], [3, 4]], 2, false, 14, 3, 4, [2, 3, 4], 2, id === 'bfs' ? 1 : 3]
  ];
  if (id === 'bfs') {
    return common.concat([
      ['s cô lập', 4, [[0, 1], [1, 2]], 3, false, 4, 1, 0, [3], 0, 1], ['đường từ giữa', 5, pathE(5), 2, false, 24, 5, 8, [2, 1, 3, 0, 4], 2, 2],
      ['C5', 5, [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]], 0, false, 26, 5, 10, [0, 1, 4, 2, 3], 2, 2], ['sao từ lá', 5, star(4), 3, false, 24, 5, 8, [3, 0, 1, 2, 4], 2, 3],
      ['K16', 16, complete(16), 0, false, 289, 16, 240, range(16), 1, 15], ['lưới 3x3', 9, grid3(), 0, false, 52, 9, 24, [0, 1, 3, 2, 4, 6, 5, 7, 8], 4, 3],
      ['có hướng s không cạnh ra', 3, [[0, 2], [1, 2]], 2, true, 4, 1, 0, [2], 0, 1], ['hai chiều có hướng', 2, [[0, 1], [1, 0]], 0, true, 9, 2, 2, [0, 1], 1, 1],
      ['cạnh trùng vô hướng', 2, [[0, 1], [1, 0]], 0, false, 9, 2, 2, [0, 1], 1, 1], ['lộn xộn vô hướng', 4, [[3, 0], [2, 0], [1, 0], [2, 1]], 0, false, 21, 4, 8, [0, 1, 2, 3], 1, 3],
      ['mẫu QU vô hướng', 5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], 0, false, 26, 5, 10, [0, 1, 2, 3, 4], 3, 2],
      ['mẫu QU có hướng', 5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], 0, true, 21, 5, 5, [0, 1, 2, 3, 4], 3, 2]
    ]);
  }
  return common.concat([
    ['s cô lập', 6, [[0, 1], [1, 2], [3, 4]], 5, false, 4, 1, 0, [5], 0, 1], ['không liên thông s=0', 6, [[0, 1], [1, 2], [3, 4]], 0, false, 14, 3, 4, [0, 1, 2], 2, 3],
    ['có hướng đỉnh 1 không cạnh ra', 2, [[0, 1]], 1, true, 4, 1, 0, [1], 0, 1], ['đường từ giữa', 5, pathE(5), 2, false, 24, 5, 8, [2, 1, 0, 3, 4], 2, 3],
    ['đường 16', 16, pathE(16), 0, false, 79, 16, 30, range(16), 15, 16], ['chu trình 6', 6, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 5]], 0, false, 31, 6, 12, range(6), 5, 6],
    ['sao 6 lá s=3', 7, star(6), 3, false, 34, 7, 12, [3, 0, 1, 2, 4, 5, 6], 2, 3], ['K5', 5, complete(5), 0, false, 36, 5, 20, range(5), 4, 5],
    ['lưới 3x3 s=4', 9, grid3(), 4, false, 52, 9, 24, [4, 1, 0, 3, 6, 7, 8, 5, 2], 8, 9],
    ['chu trình có hướng s=1', 3, [[0, 1], [1, 2], [2, 0]], 1, true, 13, 3, 3, [1, 2, 0], 2, 3],
    ['hai chiều có hướng s=0', 3, [[0, 1], [1, 0], [1, 2]], 0, true, 13, 3, 3, [0, 1, 2], 2, 3], ['hai chiều có hướng s=2', 3, [[0, 1], [1, 0], [1, 2]], 2, true, 4, 1, 0, [2], 0, 1],
    ['lộn xộn vô hướng', 4, [[0, 3], [0, 1], [0, 2], [1, 3]], 0, false, 21, 4, 8, [0, 1, 3, 2], 2, 3], ['lộn xộn có hướng', 4, [[0, 3], [0, 1], [0, 2], [1, 3]], 0, true, 17, 4, 4, [0, 1, 3, 2], 2, 3],
    ['mẫu QU vô hướng', 5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], 0, false, 26, 5, 10, [0, 1, 3, 2, 4], 3, 4],
    ['mẫu QU có hướng', 5, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], 0, true, 21, 5, 5, [0, 1, 3, 4, 2], 3, 4]
  ]);
}

function edgeTests(T, env) {
  const AS = env.AS;
  ['bfs', 'dfs'].forEach(function (id) {
    const bad = [];
    const rows = table(id);
    rows.forEach(function (r) {
      const input = mk(AS, r[1], r[2], r[3], r[4]);
      const st = steps(AS, id, input);
      const sm = Ref.summary(st);
      const got = [sm.total, sm.visits, sm.edges, sm.order.join(), sm.depth, sm.maxQ].join('|');
      const want = [r[5], r[6], r[7], r[8].join(), r[9], r[10]].join('|');
      if (got !== want) bad.push(r[0] + ': ' + got + ' ≠ ' + want);
      const last = st[st.length - 1];
      const notReach = r[1] - r[6];
      if (notReach > 0 && !/Không tới được từ đỉnh /.test(last.msg)) bad.push(r[0] + ': done thiếu "Không tới được"');
      if (notReach === 0 && /Không tới được/.test(last.msg)) bad.push(r[0] + ': done có "Không tới được" thừa');
      if (!Ref.same(st, Ref[id](input))) bad.push(r[0] + ': khác mô hình tham chiếu: ' + Ref.firstDiff(st, Ref[id](input)));
    });
    // s cô lập: msg done nguyên văn
    const iso = steps(AS, id, id === 'bfs' ? mk(AS, 4, [[0, 1], [1, 2]], 3, false) : mk(AS, 6, [[0, 1], [1, 2], [3, 4]], 5, false));
    const want = id === 'bfs' ? 'Hoàn tất! Đã thăm 1/4 đỉnh theo thứ tự: 3. Không tới được từ đỉnh 3: 0, 1, 2.' : 'Hoàn tất! Đã thăm 1/6 đỉnh theo thứ tự: 5. Không tới được từ đỉnh 5: 0, 1, 2, 3, 4.';
    if (iso[iso.length - 1].msg !== want) bad.push('msg done s cô lập: ' + iso[iso.length - 1].msg);
    T.check(id === 'bfs' ? 'F9' : 'P5', bad.length === 0, id + ': bảng ca biên ' + rows.length + ' dòng (tổng step, thăm, cạnh, thứ tự, độ sâu, hàng chờ tối đa, done) khớp spec. ' + bad.slice(0, 3).join(' | '));
  });
}

// Bất biến cấu trúc (kiểm độc lập mô hình tham chiếu): D2-D7, D10, F2/F4/F5/F6, P1-P3/P5
function structural(AS, id, input, st) {
  const bad = [];
  const adj = Ref.adjOf(input);
  const reach = Ref.bfs(input).filter(function (s) { return s.type === 'visit'; }).map(function (s) { return s.v; });
  const E = reach.reduce(function (a, v) { return a + adj[v].length; }, 0);
  if (st.length !== 3 * reach.length + E + 1) bad.push('tổng step ' + st.length + ' ≠ 3V+E+1');
  const ds = id === 'bfs' ? 'queue' : 'stack';
  const cnt = { visit: {}, push: {}, pop: {} };
  st.forEach(function (s, k) {
    if (['visit', 'push', 'pop', 'edge', 'done'].indexOf(s.type) < 0) bad.push('type lạ');
    if (s.type !== 'done' && !(s.line >= 1 && s.line <= 8)) bad.push('line ' + s.line);
    if (s.type === 'done' && (s.line !== null || k !== st.length - 1)) bad.push('done sai');
    if (typeof s.msg !== 'string' || !s.msg) bad.push('msg rỗng');
    if ((s.type === 'push' || s.type === 'pop') && s.ds !== ds) bad.push('ds sai');
    if (s.type in cnt) cnt[s.type][s.v] = (cnt[s.type][s.v] || 0) + 1;
    const ok = LINES[id][s.type];
    if (ok && ok.indexOf(s.line) < 0) bad.push(s.type + ' line ' + s.line);
  });
  if (st.filter(function (s) { return s.type === 'done'; }).length !== 1) bad.push('không đúng một done');
  reach.forEach(function (v) { ['visit', 'push', 'pop'].forEach(function (t) { if (cnt[t][v] !== 1) bad.push(t + ' ' + v + ' ×' + cnt[t][v]); }); });
  ['visit', 'push', 'pop'].forEach(function (t) { if (Object.keys(cnt[t]).length !== reach.length) bad.push(t + ' có đỉnh không tới được'); });
  // liền nhau: BFS visit→push, DFS push→visit; edge fresh ngay trước cặp
  st.forEach(function (s, k) {
    if (s.type === (id === 'bfs' ? 'visit' : 'push')) {
      const nx = st[k + 1];
      if (!nx || nx.type !== (id === 'bfs' ? 'push' : 'visit') || nx.v !== s.v) bad.push('cặp visit/push không liền ở #' + (k + 1));
      if (s.from !== undefined && s.from !== null && !(st[k - 1].type === 'edge' && st[k - 1].u === s.from && st[k - 1].v === s.v)) bad.push('visit không ngay sau edge');
    }
    if (id === 'bfs' && s.type === 'visit' && s.from !== null) { const p = st[k - 1]; if (p.type !== 'edge' || p.u !== s.from) bad.push('visit không sau edge'); }
    if (id === 'dfs' && s.type === 'push' && k > 0) { const p = st[k - 1]; if (p.type !== 'edge' || p.v !== s.v) bad.push('push không sau edge'); }
  });
  // edge.u là đỉnh đang xét; v tăng dần đúng danh sách kề
  let cur = null, ptr = 0;
  const stack = [];
  st.forEach(function (s) {
    if (id === 'bfs' && s.type === 'pop') { cur = s.v; ptr = 0; }
    if (id === 'dfs' && s.type === 'push') { stack.push(s.v); cur = s.v; ptr = 0; }
    if (id === 'dfs' && s.type === 'pop') { stack.pop(); cur = stack.length ? stack[stack.length - 1] : null; ptr = cur === null ? 0 : adj[cur].indexOf(s.v) + 0; }
    if (s.type === 'edge' && id === 'bfs') { if (s.u !== cur || adj[cur][ptr] !== s.v) bad.push('edge sai thứ tự/đỉnh đang xét'); ptr++; }
    if (s.type === 'edge' && id === 'dfs' && s.u !== stack[stack.length - 1]) bad.push('edge.u không là đỉnh ngăn xếp');
  });
  // pop theo FIFO (BFS) = thứ tự visit
  if (id === 'bfs') {
    const pops = st.filter(function (s) { return s.type === 'pop'; }).map(function (s) { return s.v; });
    const vis = st.filter(function (s) { return s.type === 'visit'; }).map(function (s) { return s.v; });
    if (pops.join() !== vis.join()) bad.push('pop ≠ visit (FIFO)');
  }
  const sm = Ref.summary(st);
  if (id === 'dfs' && sm.maxQ !== sm.depth + 1) bad.push('hàng chờ tối đa ≠ độ sâu + 1');
  if (id === 'bfs') { // độ sâu = khoảng cách ngắn nhất
    const dist = {}; dist[input.start] = 0;
    const q = [input.start];
    while (q.length) { const u = q.shift(); adj[u].forEach(function (v) { if (dist[v] === undefined) { dist[v] = dist[u] + 1; q.push(v); } }); }
    const md = Math.max.apply(null, Object.keys(dist).map(function (k) { return dist[k]; }));
    if (md !== sm.depth) bad.push('độ sâu cây ' + sm.depth + ' ≠ khoảng cách lớn nhất ' + md);
  }
  return bad;
}

function randomTests(T, env) {
  const AS = env.AS;
  const rng = AS.utils.createRng(777);
  const ri = function (a, b) { return AS.utils.randomInt(rng, a, b); };
  const bad = { bfs: [], dfs: [] };
  const trials = 2000;
  const cat = AS.getCategory('graph');
  for (let t = 0; t < trials; t++) {
    const n = ri(1, 16);
    const edges = [];
    const tries = ri(0, 2 * n);
    for (let k = 0; k < tries; k++) { const u = ri(0, n - 1), v = ri(0, n - 1); if (u !== v) edges.push([u, v]); }
    const input = mk(AS, n, edges, ri(0, n - 1), t % 2 === 0);
    const snap = JSON.stringify(input);
    ['bfs', 'dfs'].forEach(function (id) {
      const st = steps(AS, id, input);
      const exp = Ref[id](input);
      if (!Ref.same(st, exp)) bad[id].push('ca ' + t + ': ' + Ref.firstDiff(st, exp));
      const sb = structural(AS, id, input, st);
      if (sb.length) bad[id].push('ca ' + t + ': ' + sb[0]);
      if (JSON.stringify(input) !== snap) bad[id].push('ca ' + t + ': input bị sửa');
      if (!Ref.same(st, steps(AS, id, input))) bad[id].push('ca ' + t + ': không tất định');
      if (t % 50 === 0) {
        const sm = Ref.summary(st);
        const p = AS.createPlayer({ category: cat, steps: st, initialState: cat.initState(input) });
        p.seek(st.length);
        const s = p.getStats();
        const fin = p.getState();
        if (s.visits !== sm.visits || s.edges !== sm.edges || p.total !== st.length) bad[id].push('ca ' + t + ': bộ đếm ' + JSON.stringify(s));
        if (fin.fault !== null) bad[id].push('ca ' + t + ': fault ' + fin.fault);
        const k = ri(0, st.length);
        p.seek(k);
        const a = JSON.stringify(p.getState()), b = JSON.stringify(H.applyAll(AS, cat, input, st.slice(0, k)));
        if (a !== b) bad[id].push('ca ' + t + ': seek ≠ chạy thẳng tại ' + k);
        const ref = AS.get(id).verify(input, fin);
        if (ref !== null) bad[id].push('ca ' + t + ': verify ' + ref);
      }
    });
  }
  ['bfs', 'dfs'].forEach(function (id) {
    T.check('D1-D7-' + id, bad[id].length === 0, id + ': ' + trials + ' đồ thị ngẫu nhiên (n 1–16, vô hướng/có hướng): chuỗi step bằng mô hình tham chiếu độc lập, bất biến cấu trúc D2–D6, D10, F2/F4–F6/P1–P3/P5, không sửa input, tất định, bộ đếm, seek = chạy thẳng, verify null. ' + bad[id].slice(0, 3).join(' | '));
  });
}

module.exports = { metaTests: metaTests, exampleTests: exampleTests, edgeTests: edgeTests, randomTests: randomTests, mk: mk, structural: structural, steps: steps };
