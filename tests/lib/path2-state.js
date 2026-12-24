'use strict';
/* State/fault/verify của Greedy và DFS lưới (v0.13.0): luật open theo priority (GB11), luật lấy bản ghi 'lifo', chỉnh tay chuỗi step,
   verify riêng bắt lỗi (GB9, D7), tua/lùi, initState. */
const H = require('./harness');
const U = require('./path1-util');
const R = require('./path1-ref');
const S2 = require('./path2-seq');

const o = function (v, from, g, f) { return { type: 'open', line: 1, v: v, from: from, g: g, f: f, msg: 'x' }; };
const c = function (v, g) { return { type: 'close', line: 1, v: v, g: g, msg: 'x' }; };
const k = function (v, g) { return { type: 'skip', line: 1, v: v, g: g, msg: 'x' }; };
const x = function (u, v) { return { type: 'check', line: 1, u: u, v: v, msg: 'x' }; };

function applyFake(AS, g, steps, algo) {
  const cat = AS.getCategory('pathfinding'), s = cat.initState(g, algo);
  steps.forEach(function (st) { cat.applyStep(s, st); });
  return s;
}

function faultTests(T, env) {
  const AS = env.AS, G3 = U.fromText('S../.../..E'), P1 = U.fromText('S5E/...');
  const hAlgo = { weighted: false, priority: 'h' }, lAlgo = { weighted: false, priority: 'lifo' }, gAlgo = { weighted: false, priority: 'g' };
  const has = function (s, part) { return s.fault !== null && s.fault.indexOf(part) >= 0; };
  // Greedy 3×3 tới khi duyệt ô 5 (1,2): ô 4 đang ở PQ (status 1)
  const pre = [o(0, null, 0, 4), c(0, 0), x(0, 1), o(1, 0, 1, 3), x(0, 3), o(3, 0, 1, 3), c(1, 1), x(1, 2), o(2, 1, 2, 2), x(1, 4), o(4, 1, 2, 2), x(1, 0),
    c(2, 2), x(2, 5), o(5, 2, 3, 1), x(2, 1), c(5, 3), x(5, 2), x(5, 8), o(8, 5, 4, 0), x(5, 4)];
  // Cùng ô 4 nhưng theo BFS (priority g, f = g): đưa ô 4 lần hai từ ô 3 với g bằng g cũ
  const gSeq = [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), x(0, 3), o(3, 0, 1, 1), c(1, 1), x(1, 2), o(2, 1, 2, 2), x(1, 4), o(4, 1, 2, 2), x(1, 0), c(3, 1), x(3, 0), x(3, 4), o(4, 3, 2, 2)];
  const reopen = pre.concat([o(4, 5, 4, 2)]);
  const GB11 = 'open: với priority "h" chỉ được mở ô chưa thăm.';
  const rows = [
    ['priority h: chuỗi tới trước step mở lại không fault', applyFake(AS, G3, pre, hAlgo).fault === null],
    ['GB11: open ô đang status 1 (priority h) → fault đúng chữ', applyFake(AS, G3, reopen, hAlgo).fault === GB11],
    ['priority h: mở ô status 0 (open 8) không fault', applyFake(AS, G3, pre.slice(0, 20), hAlgo).fault === null],
    ['priority h: f sai (f ≠ h) fault', has(applyFake(AS, G3, [o(0, null, 0, 0)], hAlgo), 'f sai')],
    ['priority g: mở lại ô đang trong hàng đợi với g bằng g cũ vẫn báo lỗi cũ "không nhỏ hơn"', has(applyFake(AS, G3, gSeq, gAlgo), 'g mới không nhỏ hơn g[4]') && !has(applyFake(AS, G3, gSeq, gAlgo), 'chỉ được mở ô chưa thăm')]
  ];
  // lifo: chuỗi DFS thật của P1 (mở lại ô 1 với g 3 > 1) không fault; tua tay sai thì fault
  const dfsP1 = U.run(AS, 'grid-dfs', P1);
  const reopens = dfsP1.filter(function (s) { return s.type === 'open' && s.v === 1; }).length;
  rows.push(['DFS P1 thật: ô 1 mở hai lần (g 1 rồi 3), fault = null', reopens === 2 && applyAlgo(AS, 'grid-dfs', P1, dfsP1).fault === null]);
  const lifoPre = [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), x(0, 3), o(3, 0, 1, 1)];
  rows.push(['lifo: close bản ghi cũ (không phải seq lớn nhất) → fault', has(applyFake(AS, P1, lifoPre.concat([c(1, 1)]), lAlgo), 'khác bản ghi nhỏ nhất')]);
  rows.push(['lifo: close bản ghi mới nhất không fault', applyFake(AS, P1, lifoPre.concat([c(3, 1)]), lAlgo).fault === null]);
  rows.push(['lifo: skip ô chưa duyệt → fault', has(applyFake(AS, P1, lifoPre.concat([k(3, 1)]), lAlgo), 'chưa duyệt')]);
  rows.push(['lifo: open ô đã duyệt → fault', has(applyFake(AS, P1, lifoPre.concat([c(3, 1), x(3, 0), o(0, 3, 2, 2)]), lAlgo), 'đã duyệt')]);
  rows.push(['lifo: f ≠ g → fault', has(applyFake(AS, P1, [o(0, null, 0, 1)], lAlgo), 'f sai')]);
  rows.push(['priority h + weighted false: g = g[from] + 1 (bước)', has(applyFake(AS, P1, [o(0, null, 0, 2), c(0, 0), x(0, 1), o(1, 0, 5, 1)], hAlgo), 'g không bằng')]);
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('PATH2-fault', bad.length === 0, rows.length + ' luật fault v0.13.0: GB11 (priority h chỉ mở ô status 0, đúng chữ), priority g giữ lỗi cũ, lifo cho mở lại với g lớn hơn nhưng vẫn cấm ô đã duyệt/close sai bản ghi. Sai: ' + (bad.join(' | ') || 'không'));
}

function applyAlgo(AS, id, g, steps) { return applyFake(AS, g, steps, AS.get(id)); }

function initTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), g = U.fromText('S5E/...');
  const gs = cat.initState(g, AS.get('greedy-best-first')), ds = cat.initState(g, AS.get('grid-dfs'));
  const lab = {};
  cat.legend.forEach(function (l) { lab[l.key] = l.label + '|' + l.tag; });
  const legendOk = cat.legend.length === 13 && lab['cell-num-g'] === 'Số trên ô: g (từ S)|label-g' && lab['cell-num-f'] === 'Số trên ô: f = g + h|label-f' && lab['cell-num-h'] === 'Số trên ô: h (Manhattan tới E)|label-h' &&
    ['greedy-best-first', 'grid-dfs', 'astar', 'dijkstra', 'grid-bfs'].every(function (id) { const t = AS.get(id).legendTags; return t.length === 1 && cat.legend.filter(function (l) { return l.tag === t[0]; }).length === 1; });
  T.check('PATH2-legend', legendOk, 'legend 13 mục; nhãn cell-num-g/f/h đúng chữ + tag; mỗi thuật toán khai báo đúng một legendTags khớp đúng một mục legend: ' + JSON.stringify(lab));
  T.check('PATH2-init', gs.priority === 'h' && gs.weighted === false && ds.priority === 'lifo' && ds.weighted === false && cat.initState(g, AS.get('astar')).priority === 'g+h' && cat.initState(g, AS.get('dijkstra')).priority === 'g' && cat.initState(g, AS.get('grid-bfs')).priority === 'g',
    'initState: Greedy priority=' + gs.priority + ' weighted=' + gs.weighted + '; DFS priority=' + ds.priority + ' weighted=' + ds.weighted + '; BFS/Dijkstra=g, A*=g+h giữ nguyên');
}

const copy = function (s) { return JSON.parse(JSON.stringify(s)); };

// Chỉnh tay chuỗi/state: selfTest-level (validateStep, fault, verify nhóm, verify riêng) phải bắt
function caught(AS, id, g, steps) {
  const cat = AS.getCategory('pathfinding'), s = applyAlgo(AS, id, g, steps);
  if (steps.some(function (st) { return cat.test.validateStep(st, g) !== null; })) return true;
  return s.fault !== null || !!cat.test.verify(g, s) || !!AS.get(id).verify(g, s);
}

function tamperTests(T, env) {
  const AS = env.AS, bad = [], counts = [];
  const cases = [['greedy-best-first', 'S5E/...'], ['greedy-best-first', '.../.#./.#E/.#./S#./...'], ['greedy-best-first', 'S2#E/...3'], ['grid-dfs', 'S5E/...'], ['grid-dfs', 'S.#E/..#.'], ['grid-dfs', 'SE/../..']];
  const first = function (s, f) { return s.findIndex(f); };
  const tweak = {
    'đổi thứ tự hai check liền nhau': function (s) { const i = first(s, function (t, j) { return t.type === 'check' && s[j + 1] && s[j + 1].type === 'check'; }); if (i < 0) return null; const t = s[i]; s[i] = s[i + 1]; s[i + 1] = t; return s; },
    'bỏ một open "đẩy/đưa vào"': function (s) { const i = first(s, function (t) { return t.type === 'open' && t.from !== null; }); if (i < 0) return null; s.splice(i, 1); return s; },
    'đổi f của một open': function (s) { const i = first(s, function (t) { return t.type === 'open' && t.from !== null; }); if (i < 0) return null; s[i].f += 1; return s; },
    'đổi from của một open': function (s) { const i = first(s, function (t) { return t.type === 'open' && t.from !== null && t.from !== 0; }); if (i < 0) return null; s[i].from = 0; return s; },
    'đổi g của close': function (s) { const i = first(s, function (t) { return t.type === 'close' && t.g > 0; }); if (i < 0) return null; s[i].g++; return s; },
    'đổi close sang ô khác': function (s) { const i = first(s, function (t) { return t.type === 'close' && t.g > 0; }); if (i < 0) return null; s[i].v = s[i].v === 0 ? 1 : 0; return s; },
    'đảo hai close liền (cách một nhóm check)': function (s) { const idx = s.map(function (t, j) { return t.type === 'close' ? j : -1; }).filter(function (j) { return j >= 0; }); if (idx.length < 3) return null; const t = s[idx[1]]; s[idx[1]] = s[idx[2]]; s[idx[2]] = t; return s; },
    'đổi skip thành close': function (s) { const i = first(s, function (t) { return t.type === 'skip'; }); if (i < 0) return null; s[i] = Object.assign({}, s[i], { type: 'close' }); return s; },
    'bỏ skip': function (s) { const i = first(s, function (t) { return t.type === 'skip'; }); if (i < 0) return null; s.splice(i, 1); return s; },
    'bỏ step found': function (s) { const i = first(s, function (t) { return t.type === 'found'; }); if (i < 0) return null; s.splice(i, 1); return s; },
    'đảo hai step path': function (s) { const i = first(s, function (t) { return t.type === 'path'; }); if (i < 0 || s[i + 1].type !== 'path') return null; const t = s[i]; s[i] = s[i + 1]; s[i + 1] = t; return s; },
    'cắt cụt trước done': function (s) { s.splice(s.length - 2, 1); return s; }
  };
  Object.keys(tweak).forEach(function (name) {
    let applied = 0;
    cases.forEach(function (cs) {
      const g = U.fromText(cs[1]), steps = copy(U.run(AS, cs[0], g)), mut = tweak[name](steps);
      if (!mut) return;
      applied++;
      if (!caught(AS, cs[0], g, mut)) bad.push(name + ' @ ' + cs[0] + ' ' + cs[1]);
    });
    counts.push(applied);
    if (applied === 0) bad.push(name + ' không áp dụng được');
  });
  const clean = cases.every(function (cs) { const g = U.fromText(cs[1]); return !caught(AS, cs[0], g, U.run(AS, cs[0], g)); });
  T.check('PATH2-tamper', bad.length === 0 && clean, 'chỉnh tay ' + Object.keys(tweak).length + ' kiểu × 6 ca (số lần áp dụng: ' + counts.join(',') + '): validateStep/fault/verify nhóm/verify riêng đều bắt; chuỗi gốc không bị báo (' + clean + '). Sai: ' + (bad.join(' | ') || 'không'));
}

// verify riêng: sửa state cuối; D7: tham chiếu mất nhánh 'lifo' / 'h' thì verify báo lỗi
function verifyTests(T, env) {
  const AS = env.AS, bad = [];
  const finals = {};
  [['greedy-best-first', 'S5E/...'], ['greedy-best-first', '.../.#./.#E/.#./S#./...'], ['grid-dfs', 'S5E/...'], ['grid-dfs', 'S.#E/..#.'], ['grid-dfs', 'SE/../..']].forEach(function (cs) {
    const g = U.fromText(cs[1]), a = AS.get(cs[0]), base = applyAlgo(AS, cs[0], g, U.run(AS, cs[0], g));
    finals[cs[0] + cs[1]] = true;
    if (a.verify(g, base) !== null) { bad.push(cs[0] + ' ' + cs[1] + ': state thật bị báo ' + a.verify(g, base)); return; }
    const tw = {
      'đảo thứ tự duyệt': function (s) { if (s.order.length < 3) return false; const t = s.order[1]; s.order[1] = s.order[2]; s.order[2] = t; return true; },
      'đổi đường đi': function (s) { if (!s.path.length) return false; s.path = s.path.slice(1); return true; },
      'đổi seq': function (s) { s.seq += 1; return true; },
      'bỏ một ô đã duyệt': function (s) { if (!s.order.length) return false; s.order.pop(); return true; },
      'đổi kết luận': function (s) { s.outcome = s.outcome === 'found' ? 'notFound' : 'found'; return true; },
      'đổi cha của một ô đã duyệt': function (s) { const v = s.order[s.order.length - 1]; if (s.order.length < 3 || s.parent[v] === s.order[0]) return false; s.parent[v] = s.order[0]; return true; },
      'đổi f của một ô (chỉ Greedy: f = h)': function (s) { const v = s.order[1]; if (v === undefined || s.priority !== 'h') return false; s.f[v] += 1; return true; }
    };
    Object.keys(tw).forEach(function (name) {
      const s = copy(base);
      if (!tw[name](s)) return;
      if (!a.verify(g, s) && !AS.getCategory('pathfinding').test.verify(g, s)) bad.push(cs[0] + ' ' + cs[1] + ': ' + name);
    });
  });
  // Chứng nhận độc lập đứng một mình: tham chiếu giả khớp state đã sửa, chỉ còn phần chứng nhận có thể bắt
  const sole = function (id, text, tamper) {
    const g = U.fromText(text), a = AS.get(id), s = copy(applyAlgo(AS, id, g, U.run(AS, id, g))), real = AS.gridRef.search;
    tamper(s);
    AS.gridRef.search = function (gg, o2) { const r = real(gg, o2); return Object.assign({}, r, { order: s.order.slice(), path: s.path.slice(), opens: s.seq, skips: s.seq - s.order.length - s.open.length }); };
    const err = a.verify(g, s);
    AS.gridRef.search = real;
    if (!err) bad.push(id + ' ' + text + ': chứng nhận độc lập không bắt (tham chiếu giả khớp state)');
  };
  sole('grid-dfs', 'SE/../..', function (s) { s.parent[3] = 2; });
  sole('greedy-best-first', 'S5E/...', function (s) { s.status[s.open[0][3]] = 0; });
  // verify đứng riêng (không qua verify nhóm): thêm phần tử ảo vào tập mở làm số skip lệch tham chiếu
  { const g = U.fromText('SE/../..'), a = AS.get('grid-dfs'), s = copy(applyAlgo(AS, 'grid-dfs', g, U.run(AS, 'grid-dfs', g))); s.open.push([9, 9, 9, 1]); if (!a.verify(g, s)) bad.push('DFS verify không bắt số skip lệch'); }
  // GB9/D7: tham chiếu hỏng nhánh priority → verify phải báo lỗi
  const e2 = H.load(), A2 = e2.AS, realSearch = A2.gridRef.search;
  const mangle = function (from) { A2.gridRef.search = function (g, o2) { return realSearch(g, Object.assign({}, o2, { priority: o2.priority === from ? 'g' : o2.priority })); }; };
  const g1 = U.fromText('S5E/...'), g15 = U.fromText('.../.#./.#E/.#./S#./...');
  const dfsFinal = applyAlgo(A2, 'grid-dfs', g1, U.run(A2, 'grid-dfs', g1)), grFinal = applyAlgo(A2, 'greedy-best-first', g15, U.run(A2, 'greedy-best-first', g15));
  mangle('lifo');
  if (!A2.get('grid-dfs').verify(g1, dfsFinal)) bad.push('DFS verify không bắt tham chiếu mất nhánh lifo (P1)');
  mangle('h');
  if (!A2.get('greedy-best-first').verify(g15, grFinal)) bad.push('Greedy verify không bắt tham chiếu mất nhánh h (P15)');
  A2.gridRef.search = realSearch;
  T.check('PATH2-verify', bad.length === 0, 'verify riêng Greedy/DFS: state thật không bị báo; 7 kiểu sửa tay state cuối trên 5 ca bị bắt; tham chiếu mất nhánh lifo (DFS P1) / h (Greedy P15) thì verify báo lỗi. Sai: ' + (bad.join(' | ') || 'không'));
}

// Tua/lùi bất kỳ = chạy thẳng; bộ đếm = đếm theo type
function playerTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), bad = [], rng = AS.utils.createRng(4242);
  const grids = ['S.#E/..#.', 'SE/../..', '.../.#./.#E/.#./S#./...'].map(U.fromText).concat(U.generated(AS, [21], 1).map(function (q) { return q.input; }));
  grids.forEach(function (g) {
    S2.IDS.forEach(function (id) {
      const steps = U.run(AS, id, g), mk = function () { return AS.createPlayer({ category: cat, steps: steps, initialState: cat.initState(g, AS.get(id)) }); }, pl = mk();
      for (let t = 0; t < 25; t++) {
        const kk = AS.utils.randomInt(rng, 0, steps.length), ref = mk();
        pl.seek(kk);
        for (let i = 0; i < kk; i++) ref.stepForward();
        if (!AS.utils.deepEqual(pl.getState(), ref.getState()) || !AS.utils.deepEqual(pl.getStats(), ref.getStats())) { bad.push(id + ' tua ' + kk); break; }
        const cn = R.counters(steps.slice(0, kk)), st = pl.getStats();
        if (st.closed !== cn.closed || st.checks !== cn.checks || st.opens !== cn.opens) { bad.push(id + ' bộ đếm ' + kk); break; }
      }
      for (let i = steps.length; i > 0; i--) pl.stepBack();
      if (!AS.utils.deepEqual(pl.getState(), cat.initState(g, AS.get(id)))) bad.push(id + ' lùi về 0 khác initState');
    });
  });
  T.check('PATH2-player', bad.length === 0, grids.length + ' lưới × 2 thuật toán × 25 lần tua ngẫu nhiên: state/stats bằng chạy thẳng, bộ đếm đúng, lùi hết về initState. Sai: ' + (bad.slice(0, 4).join(' | ') || 'không'));
}

module.exports = { faultTests: faultTests, initTests: initTests, tamperTests: tamperTests, verifyTests: verifyTests, playerTests: playerTests };
