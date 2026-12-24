'use strict';
/* verify nhóm (grid-test) và verify riêng từng thuật toán: sửa tay state cuối của chuỗi thật, verify phải báo lỗi (T7, P12, B7, A7). */
const U = require('./path1-util');

function finalState(AS, id, g) {
  const cat = AS.getCategory('pathfinding'), s = cat.initState(g, AS.get(id));
  U.run(AS, id, g).forEach(function (st) { cat.applyStep(s, st); });
  return s;
}
const copy = function (s) { return JSON.parse(JSON.stringify(s)); };

function groupVerifyTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), bad = [];
  const found = U.fromText('S5E/...'), none = U.fromText('S.#E/..#.');
  const S1 = finalState(AS, 'dijkstra', found), S0 = finalState(AS, 'dijkstra', none);
  const v = function (g, s) { return cat.test.verify(g, s); };
  if (v(found, S1) !== null || v(none, S0) !== null || v(found, finalState(AS, 'grid-bfs', found)) !== null) bad.push('state hợp lệ bị báo lỗi');
  const rows = [
    ['done = false', found, function (s) { s.done = false; }],
    ['fault khác null', found, function (s) { s.fault = 'lỗi'; }],
    ['kết luận notFound dù E tới được', found, function (s) { s.outcome = 'notFound'; }],
    ['kết luận found dù E không tới được', none, function (s) { s.outcome = 'found'; s.path = [3, 0]; }],
    ['cha không phải ô kề', found, function (s) { s.parent[5] = 0; }],
    ['cha chưa duyệt', found, function (s) { s.status[s.parent[5]] = 1; }],
    ['g ≠ g[cha] + chi phí', found, function (s) { s.g[5] += 1; }],
    ['ô không tới được bị mở', none, function (s) { s.status[3] = 1; }],
    ['ô chưa thăm mà có cha', found, function (s) { s.status[1] = 0; s.parent[1] = 0; }],
    ['S không có g = 0', found, function (s) { s.g[0] = 1; }],
    ['S có cha', found, function (s) { s.parent[0] = 3; }],
    ['notFound mà tập mở còn phần tử', none, function (s) { s.open.push([1, 1, 9, 1]); }],
    ['notFound mà ô tới được chưa duyệt', none, function (s) { s.status[5] = 0; s.parent[5] = -1; }],
    ['notFound mà path không rỗng', none, function (s) { s.path = [0, 1]; }],
    ['đường đi không bắt đầu từ E', found, function (s) { s.path.shift(); }],
    ['đường đi không kết thúc ở S', found, function (s) { s.path.pop(); }],
    ['đường đi bị đứt', found, function (s) { s.path.splice(1, 1); }],
    ['đường đi không theo cha', found, function (s) { s.parent[5] = 2; s.path = [2, 5, 4, 3, 0]; s.parent[2] = 4; }],
    ['pathCost sai', found, function (s) { s.pathCost += 1; }],
    ['pathCost ≠ g[E] (weighted)', found, function (s) { s.g[2] += 1; }],
    ['trường tĩnh cost bị đổi', found, function (s) { s.cost = s.cost.slice(); s.cost[1] = 9; }],
    ['trường tĩnh goal bị đổi', found, function (s) { s.goal = 5; }]
  ];
  rows.forEach(function (r) {
    const base = r[1] === none ? S0 : S1, s = copy(base);
    r[2](s);
    if (!v(r[1], s)) bad.push(r[0]);
  });
  // State của BFS (weighted = false): pathCost sai chỉ bị bắt bởi kiểm pathCost = tổng chi phí thật
  const sb = copy(finalState(AS, 'grid-bfs', found));
  sb.pathCost += 1;
  if (!v(found, sb)) bad.push('BFS: pathCost sai không bị bắt');
  // Đường đi qua tường: dựng lưới có tường, đường E→S đi xuyên tường nhưng liên tục
  const gw = U.fromText('S#E'), sw = copy(finalState(AS, 'dijkstra', U.fromText('SE')));
  Object.assign(sw, { rows: 1, cols: 3, cost: gw.cost, start: 0, goal: 2, path: [2, 1, 0], parent: [-1, 0, 1], g: [0, 1, 2], status: [2, 2, 2], outcome: 'found', pathCost: 1, bestCost: -1, weighted: false });
  if (!v(gw, sw)) bad.push('đường đi qua tường');
  T.check('PATH-verify-group', bad.length === 0, rows.length + 2 + ' sửa tay state cuối (done/fault/kết luận/cha/g/tập mở/đường đi đứt/qua tường/pathCost/trường tĩnh): verify nhóm đều báo lỗi, state thật không bị báo. Sai: ' + (bad.join(' | ') || 'không'));
}

function algoVerifyTests(T, env) {
  const AS = env.AS, bad = [], cases = [['grid-bfs', 'S5./.5E/...'], ['dijkstra', 'S5./.5E/...'], ['astar', 'S2#E/...3'], ['astar', 'S5E/...']];
  cases.forEach(function (cs) {
    const g = U.fromText(cs[1]), base = finalState(AS, cs[0], g), a = AS.get(cs[0]);
    if (a.verify(g, base) !== null) { bad.push(cs[0] + ' ' + cs[1] + ': state thật bị báo ' + a.verify(g, base)); return; }
    const tw = {
      'đảo thứ tự duyệt': function (s) { const t = s.order[1]; s.order[1] = s.order[2]; s.order[2] = t; },
      'đổi đường đi': function (s) { s.path = s.path.slice(1); },
      'đổi seq (số lượt vào tập mở)': function (s) { s.seq += 1; },
      'bớt một phần tử tập mở (đổi số skip)': function (s) { s.open.push([9, 9, 9, 1]); },
      'bỏ một ô đã duyệt': function (s) { s.order.pop(); },
      'đổi kết luận': function (s) { s.outcome = 'notFound'; },
      'pathCost lệch nhỏ nhất': function (s) { s.pathCost += 1; }
    };
    Object.keys(tw).forEach(function (name) {
      if (cs[0] === 'grid-bfs' && name === 'pathCost lệch nhỏ nhất') return; // BFS chỉ chứng nhận ít bước nhất
      const s = copy(base);
      tw[name](s);
      if (!a.verify(g, s)) bad.push(cs[0] + ' ' + cs[1] + ': ' + name);
    });
  });
  // Đặc thù: Dijkstra phải bắt "ô mở hai lần"; A* bắt f giảm; BFS bắt skip; chứng nhận độc lập (chi phí không tối ưu)
  const g = U.fromText('S5./.5E/...'), dj = AS.get('dijkstra'), s1 = copy(finalState(AS, 'dijkstra', g));
  s1.seq = s1.status.filter(function (x) { return x !== 0; }).length + 1;
  if (!dj.verify(g, s1)) bad.push('Dijkstra: seq > số ô mở');
  const bf = finalState(AS, 'grid-bfs', g), bfa = AS.get('grid-bfs');
  if (bfa.verify(g, bf) !== null) bad.push('BFS: không báo lỗi tối ưu trên lưới có chi phí (BFS chỉ cần ít bước nhất)');
  const a1 = AS.get('astar'), gA = U.fromText('S2#E/...3'), sa = copy(finalState(AS, 'astar', gA));
  sa.f[sa.order[3]] = 0;
  if (!a1.verify(gA, sa)) bad.push('A*: f giảm không bị bắt');
  T.check('PATH-verify-algo', bad.length === 0, 'verify riêng 3 thuật toán: state thật không bị báo, 7 kiểu sửa tay × 4 ca + ca đặc thù (Dijkstra seq, A* f không giảm) đều bị bắt. Sai: ' + (bad.join(' | ') || 'không'));
}

module.exports = { groupVerifyTests: groupVerifyTests, algoVerifyTests: algoVerifyTests };
