'use strict';
/* Kiểm thử v0.2.0 tự động (nhóm K, L, P): registry stepFilters, step-model trong Node, ràng buộc tĩnh của file mới. */
const vm = require('vm');
const H = require('./harness');
const X = require('./expected');

const P = '[AlgoSim] ';
function msgOf(fn) { try { fn(); } catch (e) { return String(e.message); } return null; }

function stepsOf(AS, algoId, input) { return AS.utils.collectSteps(AS.get(algoId), input).steps; }

// ---------- K. Registry ----------
function registryFilterTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const f = cat.stepFilters;
  const want = [['compare', 'So sánh', ['compare']], ['write', 'Hoán đổi / ghi', ['swap', 'set']],
    ['sorted', 'Đúng vị trí', ['markSorted', 'done']], ['partition', 'Pivot / đoạn', ['pivot', 'range']]];
  // 4 bộ lọc gốc của v0.2.0 giữ nguyên và đứng đầu; bộ lọc thêm về sau (vd 'read') kiểm ở nhóm batch3
  T.check('K1', H.eq((f || []).slice(0, 4).map(function (x) { return [x.id, x.label, x.types]; }), want), JSON.stringify(f));
  const cnt = {};
  (f || []).forEach(function (x) { x.types.forEach(function (t) { cnt[t] = (cnt[t] || 0) + 1; }); });
  T.check('K2', cat.stepTypes.every(function (t) { return cnt[t] === 1; }) && Object.keys(cnt).length === cat.stepTypes.length,
    'số bộ lọc chứa mỗi type: ' + JSON.stringify(cnt));
  let seq = 0;
  const mk = function (sf) {
    const d = Object.assign({}, cat, { id: 'zz-test-' + (seq++) });
    if (sf === undefined) delete d.stepFilters; else d.stepFilters = sf;
    return d;
  };
  const ok = function (t) { return { id: 'a-b1', label: 'L', types: ['compare'] }; };
  const cases = [
    ['không phải mảng', 'x', 'Nhóm "zz-test-0": "stepFilters" phải là mảng.'],
    ["id 'Bad'", [{ id: 'Bad', label: 'L', types: ['compare'] }], 'Nhóm "zz-test-1": bộ lọc thứ 1 có "id" không hợp lệ.'],
    ["id 'all'", [{ id: 'all', label: 'L', types: ['compare'] }], 'Nhóm "zz-test-2": id "all" được dành cho bộ lọc "Tất cả".'],
    ['id trùng', [ok(), ok()], 'Nhóm "zz-test-3": bộ lọc "a-b1" bị trùng id.'],
    ['thiếu label', [{ id: 'q', types: ['compare'] }], 'Nhóm "zz-test-4": bộ lọc "q" thiếu "label".'],
    ['types rỗng', [{ id: 'q', label: 'L', types: [] }], 'Nhóm "zz-test-5": bộ lọc "q" phải có "types" là mảng chuỗi không rỗng, không trùng.'],
    ['types trùng', [{ id: 'q', label: 'L', types: ['x', 'x'] }], 'Nhóm "zz-test-6": bộ lọc "q" phải có "types" là mảng chuỗi không rỗng, không trùng.'],
    ['type lạ', [{ id: 'q', label: 'L', types: ['xyz'] }], 'Nhóm "zz-test-7": bộ lọc "q" có loại bước "xyz" không thuộc "stepTypes".'],
    ['thứ tự: all + thiếu label → báo all', [{ id: 'all', types: [] }], 'Nhóm "zz-test-8": id "all" được dành cho bộ lọc "Tất cả".'],
    ['phần tử không phải object', [null], 'Nhóm "zz-test-9": bộ lọc thứ 1 có "id" không hợp lệ.']
  ];
  const bad = [];
  cases.forEach(function (c) {
    const got = msgOf(function () { AS.registerCategory(mk(c[1])); });
    if (got !== P + c[2]) bad.push(c[0] + ': nhận ' + JSON.stringify(got) + ', kỳ vọng ' + JSON.stringify(P + c[2]));
  });
  T.check('K3', bad.length === 0, bad.join(' | ') || cases.length + ' ca lỗi ném đúng thông báo nguyên văn');
  const r1 = msgOf(function () { AS.registerCategory(mk(undefined)); });
  const r2 = msgOf(function () { AS.registerCategory(Object.assign({ id: 'zz-off', name: 'n', icon: 'i', enabled: false }, { stepFilters: 'bất kỳ' })); });
  T.check('K4', r1 === null && r2 === null, 'enabled không stepFilters: ' + r1 + '; disabled có stepFilters: ' + r2);
}

// ---------- L. Mô hình dữ liệu ----------
function loadModel(env) {
  const before = Object.keys(env.sandbox).sort().join(',') + '|' + Object.keys(env.window).sort().join(',');
  vm.runInContext(H.read('js/ui/step-model.js'), env.ctx, { filename: 'js/ui/step-model.js' });
  const after = Object.keys(env.sandbox).sort().join(',') + '|' + Object.keys(env.window).sort().join(',');
  return { model: env.AS.ui.stepModel, leaked: before === after ? '' : before + ' -> ' + after };
}

function filterDef(cat, id) { return id === 'all' ? null : cat.stepFilters.filter(function (f) { return f.id === id; })[0]; }
const IDS = ['all', 'compare', 'write', 'sorted', 'partition'];

// đếm thô O(N): các m khớp
function rawMatches(steps, def) {
  const out = [];
  for (let m = 0; m <= steps.length; m++) if (!def ? true : (m > 0 && def.types.indexOf(steps[m - 1].type) >= 0)) out.push(m);
  return out;
}

function modelTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const L = loadModel(env);
  const SM = L.model;
  T.check('L5', !L.leaked && typeof SM.create === 'function' && typeof env.sandbox.document === 'undefined',
    L.leaked ? 'rò rỉ toàn cục: ' + L.leaked : 'nạp được trong vm không document; không thêm toàn cục');
  const b = stepsOf(AS, 'bubble-sort', X.BUBBLE_INPUT);
  const M = function (id, steps) { return SM.create(steps || b, filterDef(cat, id)); };
  const rows = function (id, steps) { const m = M(id, steps); const o = []; for (let r = 0; r < m.matchCount; r++) o.push(m.rowAt(r)); return o; };
  const wantC = { all: Array.from({ length: 22 }, function (_, i) { return i; }), compare: [2, 4, 6, 8, 11, 12, 14, 17, 18], write: [3, 5, 7, 13],
    sorted: [9, 15, 19, 20, 21], partition: [1, 10, 16] };
  const badC = IDS.filter(function (id) { return !H.eq(rows(id), wantC[id]) || M(id).matchCount !== wantC[id].length; });
  const total4 = ['compare', 'write', 'sorted', 'partition'].reduce(function (s, id) { return s + M(id).matchCount; }, 0);
  T.check('L6a', badC.length === 0 && total4 === 21, 'C sai ở: ' + (badC.join(',') || 'không') + '; tổng 4 bộ lọc=' + total4);
  // bảng k × bộ lọc × showFuture: [k, fut, id, visible, anchor]
  const tbl = [[0, false, 'all', 1, 0], [0, false, 'compare', 0, -1], [0, true, 'compare', 9, -1], [12, false, 'all', 13, 12],
    [12, false, 'compare', 6, 5], [12, false, 'write', 3, 2], [12, true, 'write', 4, 2], [21, false, 'sorted', 5, 4]];
  const badT = tbl.filter(function (t) { const m = M(t[2]); return m.visibleCount(t[0], t[1]) !== t[3] || m.anchorRow(t[0]) !== t[4]; });
  const m12 = M('compare');
  const curOk = m12.rowAt(5) === 12 && M('write').rowAt(2) === 7;
  T.check('L6b', badT.length === 0 && curOk, 'ca sai: ' + JSON.stringify(badT) + '; dòng hiện tại k=12 compare r5=#' + m12.rowAt(5) + ', write neo #' + M('write').rowAt(2));
  const w = M('write');
  T.check('L6c', w.rowOf(13) === 3 && w.rowOf(12) === -1 && w.rowAt(-1) === -1 && w.rowAt(4) === -1 && M('all').rowOf(22) === -1 && M('all').rowOf(0) === 0,
    'rowOf(13)=' + w.rowOf(13) + ', rowOf(12)=' + w.rowOf(12) + ', rowAt ngoài=' + w.rowAt(4));
  const q = stepsOf(AS, 'quick-sort', X.QUICK_INPUT);
  const wantQ = { compare: [4, 5, 6, 7, 8, 14, 15, 17, 24], write: [3, 9, 13, 16, 18, 23, 25], sorted: [10, 19, 20, 26, 27, 28, 29], partition: [1, 2, 11, 12, 21, 22] };
  const badQ = Object.keys(wantQ).filter(function (id) { return !H.eq(rows(id, q), wantQ[id]); });
  const rev = stepsOf(AS, 'bubble-sort', X.desc(200));
  const wantR = { compare: 19900, write: 19900, sorted: 201, partition: 199 };
  const badR = Object.keys(wantR).filter(function (id) { return M(id, rev).matchCount !== wantR[id]; });
  const sumR = Object.keys(wantR).reduce(function (s, id) { return s + M(id, rev).matchCount; }, 0);
  T.check('L7', badQ.length === 0 && badR.length === 0 && sumR === rev.length && rev.length === 40200,
    'Quick sai: ' + (badQ.join(',') || 'không') + '; Bubble200 sai: ' + (badR.join(',') || 'không') + '; tổng=' + sumR + '/N=' + rev.length);
  const ub = SM.upperBound;
  T.check('L8', ub([], 5) === 0 && ub([1, 3, 5], 0) === 0 && ub([1, 3, 5], 3) === 2 && ub([1, 3, 5], 9) === 3,
    [ub([], 5), ub([1, 3, 5], 0), ub([1, 3, 5], 3), ub([1, 3, 5], 9)].join(','));
  // 9: bất biến so với đếm thô
  const s60 = stepsOf(AS, 'bubble-sort', X.desc(60));
  let seed = 12345; const rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const bad9 = []; let n9 = 0;
  const models = IDS.map(function (id) { return { id: id, m: M(id, s60), c: rawMatches(s60, filterDef(cat, id)) }; });
  for (let i = 0; i < 200; i++) {
    const k = Math.floor(rnd() * (s60.length + 1));
    models.forEach(function (o) {
      [false, true].forEach(function (fut) {
        n9++;
        const vis = o.c.filter(function (m) { return fut || m <= k; }).length;
        let anc = -1; o.c.forEach(function (m, r) { if (m <= k) anc = r; });
        if (o.m.visibleCount(k, fut) !== vis || o.m.anchorRow(k) !== anc) bad9.push(o.id + ' k=' + k + ' fut=' + fut);
      });
    });
  }
  // thêm biên k=0 và k=N đầy đủ
  models.forEach(function (o) { [0, s60.length].forEach(function (k) { [false, true].forEach(function (fut) {
    n9++;
    const vis = o.c.filter(function (m) { return fut || m <= k; }).length;
    let anc = -1; o.c.forEach(function (m, r) { if (m <= k) anc = r; });
    if (o.m.visibleCount(k, fut) !== vis || o.m.anchorRow(k) !== anc) bad9.push(o.id + ' k=' + k + ' fut=' + fut);
  }); }); });
  const rowOk = models.every(function (o) { return o.c.every(function (m, r) { return o.m.rowAt(r) === m && o.m.rowOf(m) === r; }); });
  T.check('L9', bad9.length === 0 && rowOk, n9 + ' tổ hợp (k × 5 bộ lọc × showFuture) khớp đếm thô; rowAt/rowOf nhất quán=' + rowOk + '; sai: ' + bad9.slice(0, 3).join(';'));
  const snap = JSON.stringify(b); const frozen = b.map(Object.freeze); Object.freeze(frozen);
  const mm = SM.create(frozen, cat.stepFilters[0]); mm.visibleCount(5, true); mm.anchorRow(5);
  T.check('L10', JSON.stringify(b) === snap, 'steps không đổi sau create (kể cả khi đóng băng, không ném lỗi ghi)');
}

// ---------- P. Rà soát tĩnh file mới ----------
function staticV020(add) {
  const files = ['js/ui/step-model.js', 'js/ui/virtual-list.js', 'js/ui/step-panel.js'];
  const sm = H.read('js/ui/step-model.js');
  const dom = /\b(document|requestAnimationFrame|getElementById|querySelector)\b|window\.(?!AlgoSim)/.exec(sm.replace(/\/\*[\s\S]*?\*\//g, ''));
  add('L5s', !dom, dom ? 'step-model.js dùng ' + dom[0] : 'step-model.js không chứa document/rAF/window ngoài AlgoSim');
  // 36: chỉ create() có vòng O(N), các hàm trả về thì không
  const ret = sm.slice(sm.indexOf('return {'));
  const loops = [];
  files.slice(1).forEach(function (f) {
    H.read(f).split('\n').forEach(function (l, i) {
      if (/\b(for|while)\b/.test(l) && /steps|total|\.length/.test(l) && !/pool\.length|need|rows\.|children/.test(l)) loops.push(f + ':' + (i + 1) + ': ' + l.trim());
    });
  });
  const stepLoops = H.read('js/ui/step-panel.js').split('\n').filter(function (l) { return /\b(for|while)\b|\.(forEach|map|filter|some|every|reduce)\(/.test(l) && /src\.steps|steps\./.test(l); });
  add('v2-36', !/\b(for|while)\b/.test(ret) && loops.length === 0 && stepLoops.length === 0,
    'vòng lặp trong hàm trả về của model: ' + (/\b(for|while)\b/.test(ret) ? 'CÓ' : 'không') + '; vòng nghi ngờ trong panel/list: ' + (loops.concat(stepLoops).join(' | ') || 'không'));
  const ctrl = H.read('js/ui/controls.js');
  add('v2-39', !/function\s+isEditable|isEditable\s*=/.test(ctrl) && /ui\.isEditable\s*=/.test(H.read('js/ui/view-utils.js')) && /ui\.isEditable\(/.test(ctrl),
    'controls.js không định nghĩa isEditable, dùng ui.isEditable; view-utils.js có định nghĩa');
  const all = files.concat(['js/core/registry.js']);
  const bad = [];
  all.forEach(function (f) {
    const t = H.read(f);
    if (/^\s*(import|export)\b/m.test(t)) bad.push(f + ': import/export');
    if (!/^\(function \(AS\) \{\s*\n\s*'use strict';/m.test(t)) bad.push(f + ': không bọc IIFE use strict');
  });
  add('v2-37', bad.length === 0, bad.join(' | ') || 'file mới bọc IIFE + use strict, không import/export');
}

module.exports = { registryFilterTests, modelTests, staticV020 };
