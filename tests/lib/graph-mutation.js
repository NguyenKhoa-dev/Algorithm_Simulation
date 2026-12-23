'use strict';
/* Thử đột biến BFS/DFS: sửa nhẹ mã nguồn trong bộ nhớ (không ghi file); mỗi đột biến phải bị mô hình tham chiếu bắt.
   Chạy: node tests/run-selftest.js --only=graph-mutation */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const Ref = require('./graph-ref');
const A = require('./graph-algos');

const MUT = [
  ['bfs', 'const u = q.shift();', 'const u = q.pop();'],
  ['bfs', 'for (const v of adj[u]) {', 'for (const v of adj[u].slice().reverse()) {'],
  ['bfs', "line: 6, u: u", "line: 5, u: u"],
  ['bfs', 'M.edge(input, u, v, fresh)', 'M.edge(input, u, v, !fresh)'],
  ['bfs', "type: 'visit', line: 7", "type: 'visit', line: 8"],
  ['bfs', 'if (!fresh) continue;', 'if (false) continue;'],
  ['bfs', "msg: M.visit(v, u, order.length)", "msg: M.visit(v, u, order.length + 1)"],
  ['bfs', "xét các đỉnh kề của ' + u + ': Q = ' + M.list(q)", "xét các đỉnh kề của ' + u + ': Q = ' + M.list(q.concat([u]))"],
  ['bfs', "from: u, msg", "from: s, msg"],
  ['bfs', "M.done(input, order)", "M.done(input, order.slice(1))"],
  ['bfs', 'seen[s] = true;\n    order.push(s);', 'order.push(s);'],
  ['dfs', 'adj[f.u][f.k++]', 'adj[f.u][adj[f.u].length - 1 - f.k++]'],
  ['dfs', "type: 'edge', line: 5", "type: 'edge', line: 4"],
  ['dfs', 'yield* enter(v, f.u)', 'yield* enter(v, input.start)'],
  ['dfs', "type: 'pop', line: 7", "type: 'pop', line: 6"],
  ['dfs', "type: 'push', line: 2", "type: 'push', line: 3"],
  ['dfs', 'M.edge(input, f.u, v, fresh)', 'M.edge(input, f.u, v, !fresh)'],
  ['dfs', "M.done(input, order)", "M.done(input, order.slice(1))"],
  ['dfs', 'seen[v] = true;\n      order.push(v);', 'order.push(v);\n      seen[v] = true;\n      order.push(v);'],
  ['dfs', "S = ' + stack() };\n      seen", "S = ' + stack().replace(']', ', 9]') };\n      seen"]
];

function run(T) {
  const real = fs.readFileSync;
  const survived = [];
  const inputsOf = function (AS) {
    const out = [];
    const rng = AS.utils.createRng(31);
    for (let t = 0; t < 150; t++) {
      const n = AS.utils.randomInt(rng, 1, 9);
      const e = [];
      for (let k = 0; k < 2 * n; k++) { const u = AS.utils.randomInt(rng, 0, n - 1), v = AS.utils.randomInt(rng, 0, n - 1); if (u !== v) e.push([u, v]); }
      out.push(A.mk(AS, n, e, AS.utils.randomInt(rng, 0, n - 1), t % 2 === 0));
    }
    return out;
  };
  MUT.forEach(function (mu, k) {
    const file = path.join(H.ROOT, 'js/algorithms/graph/' + mu[0] + '.js');
    const src = H.read('js/algorithms/graph/' + mu[0] + '.js');
    const mutated = src.replace(mu[1], mu[2]);
    if (mutated === src) { survived.push('#' + k + ' không áp dụng được (mẫu không khớp)'); return; }
    fs.readFileSync = function (p) { return path.resolve(String(p)) === file ? mutated : real.apply(fs, arguments); };
    let killed = false;
    try {
      const env = H.load();
      const cases = inputsOf(env.AS);
      for (let c = 0; c < cases.length && !killed; c++) {
        const got = A.steps(env.AS, mu[0], cases[c]);
        if (!Ref.same(got, Ref[mu[0]](cases[c]))) killed = true;
      }
    } catch (e) { killed = true; } finally { fs.readFileSync = real; }
    if (!killed) survived.push('#' + k + ' ' + mu[0] + ': ' + mu[2].slice(0, 50));
  });
  T.check('MUT-v090', survived.length === 0, survived.join(' | ') || MUT.length + ' đột biến (BFS ' + MUT.filter(function (m) { return m[0] === 'bfs'; }).length + ', DFS ' + MUT.filter(function (m) { return m[0] === 'dfs'; }).length + ') đều bị mô hình tham chiếu bắt trên 150 đồ thị');
}

module.exports = { run: run };
