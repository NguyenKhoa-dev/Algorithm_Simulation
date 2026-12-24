'use strict';
/* Renderer grid-cells (v0.13.0): số trên ô là f khi priority ∈ {g+h, h}, ngược lại g. Chạy renderer thật trong Node với canvas giả
   (ghi lại fillText) và document/getComputedStyle giả; so chữ vẽ ra với giá trị mong đợi tính từ state theo quy tắc QU §0.1. */
const U = require('./path1-util');

function fakeEnv(env) {
  const sb = env.sandbox, texts = [];
  sb.document = { documentElement: { className: 'dark' } };
  sb.getComputedStyle = function () { return { getPropertyValue: function () { return '#336699'; } }; };
  env.window.devicePixelRatio = 1;
  env.window.addEventListener = function () {};
  env.window.removeEventListener = function () {};
  const ctx = new Proxy({ textAlign: 'left', measureText: function (s) { return { width: String(s).length * 5 }; }, fillText: function (s) { texts.push({ s: String(s), align: this.textAlign }); } }, {
    get: function (t, k) { return k in t ? t[k] : function () {}; },
    set: function (t, k, v) { t[k] = v; return true; }
  });
  const canvas = { getContext: function () { return ctx; }, getBoundingClientRect: function () { return { width: 400, height: 300 }; }, width: 0, height: 0 };
  return { texts: texts, canvas: canvas, ctx: ctx };
}

function numbersDrawn(env, id, input, upto) {
  const AS = env.AS, f = fakeEnv(env), cat = AS.getCategory('pathfinding');
  const r = AS.getRenderer('grid-cells').create(f.canvas);
  const st = cat.initState(input, AS.get(id));
  U.run(AS, id, input).slice(0, upto).forEach(function (s) { cat.applyStep(st, s); });
  r.draw(st);
  const got = f.texts.filter(function (t) { return t.align === 'center' && /^\d+$/.test(t.s); }).map(function (t) { return Number(t.s); }).sort(function (a, b) { return a - b; });
  const useF = st.priority === 'g+h' || st.priority === 'h';
  const want = [];
  for (let k = 0; k < st.rows * st.cols; k++) {
    const val = useF ? st.f[k] : st.g[k];
    if (st.cost[k] !== 0 && k !== st.start && k !== st.goal && val >= 0) want.push(val);
  }
  want.sort(function (a, b) { return a - b; });
  const diffGF = st.status.some(function (x, k) { return x !== 0 && st.f[k] !== st.g[k]; });
  return { got: got, want: want, diffGF: diffGF, priority: st.priority };
}

function run(T, env) {
  const AS = env.AS, bad = [], rows = [];
  const P15 = U.fromText('.../.#./.#E/.#./S#./...'), P1 = U.fromText('S5E/...');
  [['greedy-best-first', P15, 20], ['greedy-best-first', P1, 11], ['astar', P1, 14], ['dijkstra', P1, 14], ['grid-bfs', P1, 12], ['grid-dfs', P1, 17], ['grid-dfs', P15, 25]].forEach(function (c) {
    const r = numbersDrawn(env, c[0], c[1], c[2]);
    rows.push(c[0] + '/' + r.priority + ':' + r.got.join(','));
    if (r.got.length === 0) bad.push(c[0] + ' không vẽ số nào');
    if (JSON.stringify(r.got) !== JSON.stringify(r.want)) bad.push(c[0] + ' bước ' + c[2] + ': vẽ [' + r.got + '] ≠ mong đợi [' + r.want + ']');
    if (c[0] === 'greedy-best-first' && !r.diffGF) bad.push('ca Greedy không phân biệt được g và f');
  });
  T.check('PATH2-render', bad.length === 0, 'renderer thật + canvas giả: số trên ô = f (Greedy h, A* g+h), = g (BFS, Dijkstra, DFS) trên 7 trạng thái giữa chừng (Greedy có ô g ≠ f). Vẽ: ' + rows.join(' ; ') + '. Sai: ' + (bad.join(' | ') || 'không'));
}

module.exports = { run: run };
