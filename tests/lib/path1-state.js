'use strict';
/* State/applyStep/validateStep/verify của nhóm Tìm đường: luật fault (T6), validateStep (T7), chỉnh tay chuỗi step phải bị bắt, tua/lùi và bộ đếm (P8). */
const H = require('./harness');
const U = require('./path1-util');
const R = require('./path1-ref');

const o = function (v, from, g, f) { return { type: 'open', line: 1, v: v, from: from, g: g, f: f, msg: 'x' }; };
const c = function (v, g) { return { type: 'close', line: 1, v: v, g: g, msg: 'x' }; };
const k = function (v, g) { return { type: 'skip', line: 1, v: v, g: g, msg: 'x' }; };
const x = function (u, v) { return { type: 'check', line: 1, u: u, v: v, msg: 'x' }; };
const F = function (v, g) { return { type: 'found', line: 1, v: v, g: g, msg: 'x' }; };
const p = function (v) { return { type: 'path', line: 1, v: v, msg: 'x' }; };
const N = { type: 'notFound', line: 1, msg: 'x' };
const D = { type: 'done', line: null, msg: 'x' };

function applyList(AS, id, input, steps, fakeAlgo) {
  const cat = AS.getCategory('pathfinding');
  const s = cat.initState(input, fakeAlgo || AS.get(id));
  steps.forEach(function (st) { cat.applyStep(s, st); });
  return s;
}

function faultTests(T, env) {
  const AS = env.AS, P1 = U.fromText('S5E/...'), W = U.fromText('S#E/...');
  const pre = [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 5, 5), x(0, 3), o(3, 0, 1, 1)]; // Dijkstra P1
  const f = function (id, steps, g) { return applyList(AS, id, g || P1, steps); };
  const has = function (s, part) { return s.fault !== null && s.fault.indexOf(part) >= 0; };
  const rows = [
    ['chuỗi P1 hợp lệ không fault', f('dijkstra', pre.concat([c(3, 1), x(3, 0), x(3, 4), o(4, 3, 2, 2)])).fault === null],
    ['open gốc v ≠ S', has(f('dijkstra', [o(1, null, 0, 0)]), 'bước gốc')],
    ['open gốc g ≠ 0', has(f('dijkstra', [o(0, null, 1, 1)]), 'bước gốc')],
    ['open gốc lần hai', has(f('dijkstra', [o(0, null, 0, 0), o(0, null, 0, 0)]), 'bước gốc')],
    ['step đầu không phải open gốc', has(f('dijkstra', [o(1, 0, 5, 5)]), 'step đầu')],
    ['open vào tường', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 3), o(1, 0, 1, 1)], W), 'tường')],
    ['open ô đã duyệt', has(f('dijkstra', pre.concat([c(3, 1), x(3, 0), o(0, 3, 2, 2)])), 'đã duyệt')],
    ['open from ≠ current', has(f('dijkstra', pre.concat([c(3, 1), x(3, 0), x(3, 4), o(4, 0, 2, 2)])), 'from không phải ô đang duyệt')],
    ['open không ngay sau check', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), o(1, 0, 5, 5)]), 'không đứng ngay sau check')],
    ['open sau check ô khác', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(3, 0, 1, 1)]), 'không đứng ngay sau check')],
    ['open g sai chi phí (Dijkstra, ô chi phí 5)', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1)]), 'g không bằng')],
    ['open g sai (BFS dùng chi phí ô)', has(f('grid-bfs', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 5, 5)]), 'g không bằng')],
    ['open không cải thiện (g ≥ g cũ)', has(f('dijkstra', pre.concat([c(3, 1), x(3, 0), x(3, 4), o(4, 3, 2, 2), c(4, 2), x(4, 1), o(1, 4, 7, 7)])), 'không nhỏ hơn')],
    ['open không cải thiện (g bằng g cũ, BFS)', has(f('grid-bfs', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), x(0, 3), o(3, 0, 1, 1), c(1, 1), x(1, 2), o(2, 1, 2, 2), x(1, 4), o(4, 1, 2, 2), x(1, 0), c(3, 1), x(3, 0), x(3, 4), o(4, 3, 2, 2)]), 'không nhỏ hơn')],
    ['open f sai (Dijkstra f ≠ g)', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 5, 6)]), 'f sai')],
    ['open f sai (A* thiếu h)', has(f('astar', [o(0, null, 0, 0)]), 'f sai')],
    ['open f đúng (A* g + h)', f('astar', [o(0, null, 0, 2)]).fault === null],
    ['priority h: f = h', applyList(AS, null, P1, [o(0, null, 0, 2)], { weighted: true, priority: 'h' }).fault === null && applyList(AS, null, P1, [o(0, null, 0, 0)], { weighted: true, priority: 'h' }).fault !== null],
    ['priority lạ → coi như g', applyList(AS, null, P1, [o(0, null, 0, 0)], { weighted: true, priority: '??' }).fault === null],
    ['close khi PQ rỗng', has(f('dijkstra', [c(0, 0)]), 'tập mở đang rỗng')],
    ['close khi chưa xét hết ô kề', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 5, 5), c(1, 5)]), 'chưa xét hết')],
    ['close sai (v, g) so với đầu PQ', has(f('dijkstra', [o(0, null, 0, 0), c(0, 1)]), 'khác bản ghi nhỏ nhất')],
    ['close ô khác đầu PQ', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 5, 5), x(0, 3), o(3, 0, 1, 1), c(1, 5)]), 'khác bản ghi nhỏ nhất')],
    ['skip ô chưa duyệt', has(f('dijkstra', [o(0, null, 0, 0), k(0, 0)]), 'chưa duyệt')],
    ['check khi chưa có ô đang duyệt', has(f('dijkstra', [o(0, null, 0, 0), x(0, 1)]), 'không có ô đang duyệt')],
    ['check u ≠ current', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(3, 4)]), 'u không phải')],
    ['check sai thứ tự ô kề (dưới trước phải)', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 3)]), 'ô kề kế tiếp')],
    ['check thừa (quá số ô kề)', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 5, 5), x(0, 3), o(3, 0, 1, 1), x(0, 3)]), 'ô kề kế tiếp')],
    ['step ≠ found sau close E', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), c(1, 1), x(1, 0)], U.fromText('SE')), 'sau close E phải là found')],
    ['found v ≠ E', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), c(1, 1), F(0, 1)], U.fromText('SE')), 'found')],
    ['found g sai', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), c(1, 1), F(1, 9)], U.fromText('SE')), 'found')],
    ['found không sau close E', has(f('dijkstra', [o(0, null, 0, 0), F(1, 0)], U.fromText('SE')), 'found')],
    ['notFound khi PQ chưa rỗng', has(f('dijkstra', [o(0, null, 0, 0), N]), 'notFound')],
    ['notFound khi còn ô kề chưa xét', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), N]), 'notFound')],
    ['path khi chưa found', has(f('dijkstra', [o(0, null, 0, 0), p(1)]), 'chưa tìm thấy')],
    ['path sai cha', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), c(1, 1), F(1, 1), p(0)], U.fromText('SE')), 'path')],
    ['path sau khi đã tới S', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), c(1, 1), F(1, 1), p(1), p(0), p(0)], U.fromText('SE')), 'đã truy vết tới S')],
    ['sau found chỉ path/done (check)', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), c(1, 1), F(1, 1), x(1, 0)], U.fromText('SE')), 'sau found')],
    ['sau notFound chỉ done', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), N, p(0)], U.fromText('S#E')), 'sau notFound')],
    ['done khi chưa kết luận', has(f('dijkstra', [o(0, null, 0, 0), D]), 'done')],
    ['done khi chưa truy vết tới S', has(f('dijkstra', [o(0, null, 0, 0), c(0, 0), x(0, 1), o(1, 0, 1, 1), c(1, 1), F(1, 1), p(1), D], U.fromText('SE')), 'done')],
    ['giữ lỗi đầu tiên', has(f('dijkstra', [o(1, null, 0, 0), c(0, 5), N]), 'bước gốc')]
  ];
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('PATH-T6-fault', bad.length === 0, rows.length + ' luật fault (quy ước §1.3: open/close/skip/check/found/notFound/path/done, priority g/g+h/h). Sai: ' + (bad.join(' | ') || 'không'));
}

function cloneTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), g = U.fromText('S5E/...');
  const s = cat.initState(g, AS.get('astar'));
  U.run(AS, 'astar', g).slice(0, 12).forEach(function (st) { cat.applyStep(s, st); });
  const cl = cat.cloneState(s), shared = [];
  Object.keys(s).forEach(function (key) { if (typeof s[key] === 'object' && s[key] !== null && s[key] === cl[key]) shared.push(key); });
  const snap = JSON.stringify(s);
  cl.status[0] = 9; cl.g[0] = 9; cl.f[0] = 9; cl.parent[0] = 9; cl.open[0][0] = 9; cl.order.push(7); cl.path.push(7);
  T.check('PATH-T6-clone', eq2(shared, ['cost']) && JSON.stringify(s) === snap, 'cloneState chỉ chia sẻ cost (' + shared + '); sửa bản sao không đổi bản gốc');
  const s0 = cat.initState(g, AS.get('dijkstra'));
  T.check('PATH-T6-init', s0.status.every(function (v) { return v === 0; }) && s0.open.length === 0 && s0.seq === 0 && s0.current === null && s0.outcome === null && s0.fault === null && s0.done === false && s0.bestCost === 4 && s0.weighted === true && s0.priority === 'g' &&
    cat.initState(g, AS.get('grid-bfs')).weighted === false && cat.initState(g).weighted === false && cat.initState(g).priority === 'g' && s0.cost !== g.cost, 'initState: trạng thái ban đầu, bestCost = 4 (P1), weighted/priority theo thuật toán, cost là bản sao');
}
const eq2 = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };

function validateTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), g = U.fromText('S#E/...'), v = function (s) { return cat.test.validateStep(s, g); };
  const rows = [
    ['open gốc đúng', v(o(0, null, 0, 0)) === null], ['open gốc v ≠ S', v(o(1, null, 0, 0)) !== null], ['open gốc g ≠ 0', v(o(0, null, 1, 1)) !== null],
    ['open from kề', v(o(3, 0, 1, 1)) === null], ['open from không kề', v(o(4, 0, 2, 2)) !== null], ['open vào tường', v(o(1, 0, 1, 1)) !== null],
    ['open ngoài lưới', v(o(9, 0, 1, 1)) !== null], ['open thiếu f', v({ type: 'open', line: 1, msg: 'x', v: 3, from: 0, g: 1 }) !== null],
    ['open trường thừa', v(Object.assign(o(3, 0, 1, 1), { i: 1 })) !== null], ['open g âm', v(o(3, 0, -1, 1)) !== null], ['open g thập phân', v(o(3, 0, 1.5, 1)) !== null],
    ['close đúng', v(c(3, 1)) === null], ['close tường', v(c(1, 1)) !== null], ['close ngoài lưới', v(c(-1, 1)) !== null], ['close thiếu g', v({ type: 'close', line: 1, msg: 'x', v: 3 }) !== null],
    ['skip đúng', v(k(3, 1)) === null], ['skip tường', v(k(1, 1)) !== null], ['check kề', v(x(0, 3)) === null], ['check không kề', v(x(0, 4)) !== null],
    ['check qua tường', v(x(0, 1)) !== null], ['check thiếu v', v({ type: 'check', line: 1, msg: 'x', u: 0 }) !== null], ['found E', v(F(2, 3)) === null],
    ['found v ≠ E', v(F(0, 3)) !== null], ['path ô đi được', v(p(3)) === null], ['path tường', v(p(1)) !== null], ['notFound', v(N) === null], ['notFound trường thừa', v(Object.assign({}, N, { v: 1 })) !== null],
    ['done', v(D) === null], ['type lạ', v({ type: 'swap', line: 1, msg: 'x', i: 0, j: 1 }) !== null], ['type compare lạ', v({ type: 'compare', line: 1, msg: 'x', i: 0, j: 1 }) !== null]
  ];
  const bad = rows.filter(function (r) { return !r[1]; }).map(function (r) { return r[0]; });
  T.check('PATH-T7-validate', bad.length === 0, rows.length + ' ca validateStep (trường thừa/thiếu, ngoài lưới, tường, không kề, found.v ≠ goal, open gốc sai, type lạ). Sai: ' + (bad.join(' | ') || 'không'));
}

// Chỉnh tay chuỗi step thật: verify nhóm/thuật toán/fault/validateStep phải bắt
function caught(AS, id, g, steps) {
  const cat = AS.getCategory('pathfinding'), s = applyList(AS, id, g, steps);
  if (steps.some(function (st) { return cat.test.validateStep(st, g) !== null; })) return true;
  return s.fault !== null || !!cat.test.verify(g, s) || !!AS.get(id).verify(g, s);
}

function tamperTests(T, env) {
  const AS = env.AS, bad = [], total = [];
  const cases = [['dijkstra', 'S5E/...'], ['astar', 'S2#E/...3'], ['grid-bfs', 'S5E/...'], ['dijkstra', 'S5./.5E/...'], ['astar', 'S5./.5E/...'], ['grid-bfs', 'S.#E/..#.']];
  const tweak = {
    'đổi thứ tự hai check liền nhau': function (s) { const i = s.findIndex(function (t, j) { return t.type === 'check' && s[j + 1] && s[j + 1].type === 'check'; }); if (i < 0) return null; const t = s[i]; s[i] = s[i + 1]; s[i + 1] = t; return s; },
    'đổi from của một open': function (s) { const i = s.findIndex(function (t) { return t.type === 'open' && t.from !== null && t.from !== 0; }); if (i < 0) return null; s[i].from = 0; return s; },
    'bỏ một check "đã duyệt"': function (s) { const i = s.findIndex(function (t, j) { return t.type === 'check' && /đã duyệt/.test(t.msg) && s[j + 1].type !== 'open'; }); if (i < 0) return null; s.splice(i, 1); return s; },
    'đổi g của close': function (s) { const i = s.findIndex(function (t) { return t.type === 'close' && t.g > 0; }); if (i < 0) return null; s[i].g++; return s; },
    'đổi f của một open': function (s) { const i = s.findIndex(function (t) { return t.type === 'open' && t.from !== null; }); if (i < 0) return null; s[i].f += 1; return s; },
    'bỏ một open': function (s) { const i = s.findIndex(function (t) { return t.type === 'open' && t.from !== null; }); if (i < 0) return null; s.splice(i, 1); return s; },
    'đảo hai step path': function (s) { const i = s.findIndex(function (t) { return t.type === 'path'; }); if (i < 0 || s[i + 1].type !== 'path') return null; const t = s[i]; s[i] = s[i + 1]; s[i + 1] = t; return s; },
    'bỏ step path cuối': function (s) { const i = s.map(function (t) { return t.type; }).lastIndexOf('path'); if (i < 0) return null; s.splice(i, 1); return s; },
    'đổi close sang ô khác': function (s) { const i = s.findIndex(function (t) { return t.type === 'close' && t.g > 0; }); if (i < 0) return null; s[i].v = s[i].v === 0 ? 1 : 0; return s; },
    'bỏ step found': function (s) { const i = s.findIndex(function (t) { return t.type === 'found'; }); if (i < 0) return null; s.splice(i, 1); return s; },
    'đổi notFound thành found': function (s) { const i = s.findIndex(function (t) { return t.type === 'notFound'; }); if (i < 0) return null; s[i] = F(s[0].v, 0); return s; },
    'bỏ skip': function (s) { const i = s.findIndex(function (t) { return t.type === 'skip'; }); if (i < 0) return null; s.splice(i, 1); return s; },
    'cắt cụt trước done': function (s) { s.splice(s.length - 2, 1); return s; }
  };
  Object.keys(tweak).forEach(function (name) {
    let applied = 0;
    cases.forEach(function (cs) {
      const g = U.fromText(cs[1]), steps = JSON.parse(JSON.stringify(U.run(AS, cs[0], g))), mut = tweak[name](steps);
      if (!mut) return;
      applied++;
      if (!caught(AS, cs[0], g, mut)) bad.push(name + ' @ ' + cs[0] + ' ' + cs[1]);
    });
    total.push(name + ':' + applied);
    if (applied === 0) bad.push(name + ' không áp dụng được trên ca nào');
  });
  const clean = cases.every(function (cs) { const g = U.fromText(cs[1]); return !caught(AS, cs[0], g, U.run(AS, cs[0], g)); });
  T.check('PATH-T7-tamper', bad.length === 0 && clean, 'chỉnh tay 13 kiểu trên 6 ca (' + total.join(', ') + '): validateStep/fault/verify nhóm/verify riêng đều bắt; chuỗi gốc không bị báo (' + clean + '). Sai: ' + (bad.join(' | ') || 'không'));
  // Qua selfTest thật: đăng ký thuật toán giả phát chuỗi bị sửa
  const e2 = H.load(), A2 = e2.AS, base = A2.get('dijkstra');
  A2.register(Object.assign({}, base, { id: 'tamper-dij', name: 'Tamper', run: function* (input) {
    const st = JSON.parse(JSON.stringify(U.run(A2, 'dijkstra', input))), i = st.findIndex(function (t, j) { return t.type === 'check' && st[j + 1].type === 'check'; });
    if (i >= 0) { const t = st[i]; st[i] = st[i + 1]; st[i + 1] = t; }
    yield* st;
  } }));
  const r = A2.selfTest({ verbose: false });
  T.check('PATH-T7-selftest', r.ok === false && r.failures.some(function (f) { return f.algorithm === 'tamper-dij' || f.algorithm === 'Tamper'; }) && r.failures.every(function (f) { return f.algorithm === 'tamper-dij' || f.algorithm === 'Tamper'; }),
    'selfTest thật FAIL khi thuật toán giả đảo hai check, và chỉ thuật toán giả bị báo (' + r.failures.length + ' lỗi)');
}

// Tua/lùi bất kỳ = chạy thẳng, bộ đếm = số step theo type (P8)
function playerTests(T, env) {
  const AS = env.AS, cat = AS.getCategory('pathfinding'), bad = [];
  const grids = [U.fromText('S5./.5E/...'), U.fromText('S2#E/...3'), U.fromText('S.#E/..#.')].concat(U.generated(AS, [21], 1).map(function (q) { return q.input; }));
  const rng = AS.utils.createRng(99);
  grids.forEach(function (g) {
    U.IDS.forEach(function (id) {
      const steps = U.run(AS, id, g), mk = function () { return AS.createPlayer({ category: cat, steps: steps, initialState: cat.initState(g, AS.get(id)) }); };
      const pl = mk();
      for (let t = 0; t < 25; t++) {
        const kk = AS.utils.randomInt(rng, 0, steps.length), ref = mk();
        pl.seek(kk);
        for (let i = 0; i < kk; i++) ref.stepForward();
        if (!AS.utils.deepEqual(pl.getState(), ref.getState()) || !AS.utils.deepEqual(pl.getStats(), ref.getStats())) { bad.push(id + ' tua ' + kk); break; }
        const cn = R.counters(steps.slice(0, kk)), st = pl.getStats();
        if (st.closed !== cn.closed || st.checks !== cn.checks || st.opens !== cn.opens) { bad.push(id + ' bộ đếm ' + kk + ': ' + JSON.stringify(st)); break; }
      }
      for (let i = steps.length; i > 0; i--) pl.stepBack();
      if (!AS.utils.deepEqual(pl.getState(), cat.initState(g, AS.get(id)))) bad.push(id + ' lùi về 0 khác initState');
    });
  });
  T.check('PATH-player', bad.length === 0, grids.length + ' lưới × 3 thuật toán × 25 lần tua ngẫu nhiên: state/stats bằng chạy thẳng, bộ đếm Ô đã duyệt/Ô kề đã xét/Lượt vào tập mở = đếm theo type, lùi hết về initState. Sai: ' + (bad.slice(0, 4).join(' | ') || 'không'));
}

module.exports = { faultTests: faultTests, cloneTests: cloneTests, validateTests: validateTests, tamperTests: tamperTests, playerTests: playerTests };
