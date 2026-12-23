'use strict';
/* Kiểm thử cấp nhóm Tìm kiếm (spec v0.6.0-nhom-tim-kiem: S2-S7, S11, S12 phần logic). Gọi từ tests/run-selftest.js nhóm search. */
const H = require('./harness');
const V = require('./version');
const eq = H.eq;

const throwsMsg = function (fn) { try { fn(); } catch (e) { return String(e.message); } return null; };
const nonDec = function (a) { for (let i = 1; i < a.length; i++) if (a[i] < a[i - 1]) return false; return true; };
const strict = function (a) { for (let i = 1; i < a.length; i++) if (a[i] <= a[i - 1]) return false; return true; };

function dataTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('searching');
  const U = AS.utils;
  // S2: schema + sinh dữ liệu
  const sc = cat.inputSchema;
  const okSchema = sc.size.min === 5 && sc.size.max === 200 && sc.size.default === 20 && sc.defaultKind === 'uniform' &&
    eq(sc.kinds.map(function (k) { return k.id + '|' + k.label; }), ['uniform|Phân bố đều', 'skewed|Phân bố lệch', 'duplicates|Nhiều giá trị trùng']);
  const bad = [];
  const rng = U.createRng(99);
  ['uniform', 'skewed', 'duplicates'].forEach(function (kind) {
    [5, 200, 20, 37].forEach(function (n) {
      for (let t = 0; t < 200; t++) {
        const a = cat.createInput({ size: n, kind: kind }, rng);
        const mx = a[a.length - 1];
        if (a.length !== n || !nonDec(a) || a[0] < 0 || mx > 999) bad.push(kind + n + ' không giảm/miền/độ dài');
        if (kind !== 'duplicates' && !strict(a)) bad.push(kind + n + ' không tăng ngặt');
        if (kind === 'duplicates' && !(new Set(a).size >= 2 && new Set(a).size < n)) bad.push(kind + n + ' thiếu trùng hoặc <2 giá trị');
      }
    });
  });
  const clampOk = cat.createInput({ size: 1, kind: 'uniform' }, rng).length === 5 && cat.createInput({ size: 999, kind: 'uniform' }, rng).length === 200;
  const e1 = throwsMsg(function () { cat.createInput({ size: 10, kind: 'zzz' }, rng); });
  T.check('S2', okSchema && bad.length === 0 && clampOk && e1 === 'Kiểu dữ liệu không hợp lệ: zzz',
    'schema đúng; 3 kind × 4 cỡ × 200 lần: không giảm, 0–999, tăng ngặt (uniform/skewed), duplicates có trùng ≥2 giá trị; kẹp cỡ 5–200; kind lạ ném "' + e1 + '"; ' + (bad.slice(0, 3).join(';')));
  // S3: parseInput
  const p = cat.parseInput;
  const NOTE = 'Dãy đã được tự sắp xếp tăng dần vì tìm kiếm cần mảng có thứ tự.';
  const r1 = p('5, 3, 8, 1'), r2 = p('1 2 3'), r3 = p('7'), r4 = p('3;3 1');
  const errs = [p(''), p('1, a'), p('1, 1000'), p('-1 2'), p(new Array(201).fill('1').join(' ')), p('1.5')];
  const so = AS.getCategory('sorting').parseInput;
  const same = ['', '1, a', '1, 1000', '-1 2', new Array(201).fill('1').join(' '), '1.5'].every(function (t, i) { return !errs[i].ok && errs[i].error === so(t).error; });
  T.check('S3', r1.ok && eq(r1.value, [1, 3, 5, 8]) && r1.note === NOTE && r2.ok && eq(r2.value, [1, 2, 3]) && r2.note === undefined &&
    r3.ok && eq(r3.value, [7]) && r3.note === undefined && r4.ok && eq(r4.value, [1, 3, 3]) && r4.note === NOTE && same && p(new Array(200).fill('9').join(' ')).ok,
    'sắp tự động + note nguyên văn; đã sắp thì không note; 1 số hợp lệ; 6 lỗi (rỗng/chữ/ngoài miền/âm/>200/thập phân) trùng thông báo với Sắp xếp; 200 số hợp lệ');
  // S4: parseTarget, pickTarget
  const pt = cat.parseTarget;
  const tb = [pt(''), pt('abc'), pt('1000'), pt('-1'), pt(' 21 '), pt('0'), pt('999')];
  const okT = !tb[0].ok && tb[0].error === 'Vui lòng nhập giá trị cần tìm.' && tb[1].error === 'Giá trị "abc" không hợp lệ: chỉ chấp nhận số nguyên.' &&
    tb[2].error === 'Giá trị "1000" nằm ngoài miền cho phép (0–999).' && tb[3].error === 'Giá trị "-1" nằm ngoài miền cho phép (0–999).' &&
    tb[4].ok && tb[4].value === 21 && tb[5].value === 0 && tb[6].value === 999;
  const bp = [];
  for (let t = 0; t < 200; t++) {
    const kind = ['uniform', 'skewed', 'duplicates'][t % 3];
    const a = cat.createInput({ size: [5, 200, 20][t % 3 === 0 ? 0 : t % 2 ? 1 : 2], kind: kind }, rng);
    const pr = cat.pickTarget(a, 'present', rng), ab = cat.pickTarget(a, 'absent', rng);
    if (a.indexOf(pr) < 0) bp.push('present ngoài mảng');
    if (a.indexOf(ab) >= 0 || ab < Math.max(0, a[0] - 5) || ab > Math.min(999, a[a.length - 1] + 5)) bp.push('absent sai: ' + ab);
  }
  const edge = [cat.pickTarget([5, 5, 5], 'absent', rng), cat.pickTarget([0], 'absent', rng), cat.pickTarget([999], 'absent', rng)];
  const ed = edge[0] >= 0 && edge[0] <= 10 && edge[0] !== 5 && edge[1] >= 1 && edge[1] <= 5 && edge[2] >= 994 && edge[2] <= 998;
  const emp = cat.pickTarget([], 'present', rng);
  const mi = cat.makeInput([1, 2], 2);
  T.check('S4', okT && bp.length === 0 && ed && Number.isInteger(emp) && emp >= 0 && emp <= 999 && eq(mi, { array: [1, 2], target: 2 }) && sc.target.defaultMode === 'present' &&
    eq(sc.target.modes.map(function (m) { return m.id + '|' + m.label; }), ['present|Có trong mảng', 'absent|Không có trong mảng']),
    'parseTarget 7 ca (thông báo nguyên văn); 200 lần present ∈ mảng, absent ∉ mảng và trong [max(0,a0−5), min(999,an+5)]; biên 0/999/toàn trùng; mảng rỗng; makeInput; modes + defaultMode; ' + bp.slice(0, 2).join(';'));
}

function stateTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('searching');
  const bad = [];
  const inp = { array: [3, 8, 15], target: 8 };
  const s = cat.initState(inp);
  if (!eq(s, { array: [3, 8, 15], target: 8, range: null, compare: [], checked: [false, false, false], result: null, done: false })) bad.push('initState');
  if (s.array === inp.array) bad.push('initState dùng chung mảng');
  cat.applyStep(s, { type: 'range', range: [0, 2] });
  cat.applyStep(s, { type: 'compare', i: 1 });
  if (!eq(s.compare, [1]) || s.checked[1] !== true || !eq(s.range, [0, 2])) bad.push('compare');
  cat.applyStep(s, { type: 'found', i: 1 });
  if (s.result !== 1 || s.compare.length !== 0) bad.push('found (compare phải bị xóa)');
  cat.applyStep(s, { type: 'done' });
  if (s.done !== true || s.result !== 1 || !eq(s.range, [0, 2]) || s.checked[1] !== true) bad.push('done xóa range/checked/result');
  const t = cat.initState(inp); cat.applyStep(t, { type: 'notFound' });
  if (t.result !== -1) bad.push('notFound');
  const c = cat.cloneState(s); c.checked[0] = true; c.range[0] = 1; c.compare.push(5); c.array[0] = 0;
  if (s.checked[0] || s.range[0] !== 0 || s.compare.length || s.array[0] !== 3) bad.push('cloneState không sâu');
  const r = cat.initState(inp); const rc = cat.cloneState(r);
  if (rc.range !== null || !eq(rc, r)) bad.push('cloneState range null');
  const st = cat.stepTypes, sk = cat.statKeys;
  const meta = eq(st, ['range', 'compare', 'found', 'notFound', 'done']) &&
    eq(sk.map(function (k) { return k.key + '|' + k.label + '|' + JSON.stringify(k.inc); }), ['comparisons|So sánh|{"compare":1}', 'accesses|Truy cập mảng|{"compare":1}']) &&
    eq(cat.legend.map(function (l) { return l.key + '|' + l.label; }), ['default|Chưa xét', 'compare|Đang so sánh', 'eliminated|Đã loại', 'found|Tìm thấy', 'region|Vùng tìm kiếm', 'target|Giá trị cần tìm (x)']) &&
    eq(cat.stepFilters.map(function (f) { return f.id + '|' + f.label + '|' + f.types; }), ['compare|So sánh|compare', 'region|Vùng tìm kiếm|range', 'result|Kết quả|found,notFound,done']) &&
    eq(cat.infoFields, [{ key: 'requiresSorted', label: 'Cần mảng sắp xếp', summary: true }]) && cat.resultColumn.label === 'Kết quả' &&
    cat.resultColumn.text({ result: 3 }) === 'a[3]' && cat.resultColumn.text({ result: -1 }) === 'Không tìm thấy' && cat.resultColumn.value({ result: -1 }) === -1;
  const all = []; cat.stepFilters.forEach(function (f) { f.types.forEach(function (x) { all.push(x); }); });
  const cnt = AS.stats.create(sk);
  ['range', 'found', 'notFound', 'done'].forEach(function (ty) { AS.stats.apply(cnt, sk, { type: ty }); });
  AS.stats.apply(cnt, sk, { type: 'compare' });
  T.check('S5', bad.length === 0 && meta && eq(all.slice().sort(), st.slice().sort()) && cnt.comparisons === 1 && cnt.accesses === 1,
    'initState/applyStep/cloneState đúng §3.4; stepTypes, statKeys, legend (6), stepFilters (phân hoạch 5 type), infoFields, resultColumn đúng §3.5; bộ đếm chỉ tăng ở compare. ' + bad.join(';'));
  // S6: validateStep / verify
  const v = cat.test.validateStep, A = { array: [3, 8, 15, 21, 30], target: 15 };
  const vs = [
    [{ type: 'compare', i: 1, j: 2 }, 1], [{ type: 'compare', i: 9 }, 1], [{ type: 'compare', i: 1, value: 3 }, 1], [{ type: 'compare', i: 1 }, 0],
    [{ type: 'range', range: null }, 1], [{ type: 'range', range: [3, 1] }, 1], [{ type: 'range', range: [0, 5] }, 1], [{ type: 'range', range: [-1, 2] }, 1], [{ type: 'range', range: [0, 4] }, 0],
    [{ type: 'found', i: 1 }, 1], [{ type: 'found', i: 2 }, 0], [{ type: 'notFound' }, 1], [{ type: 'notFound', i: 1 }, 1], [{ type: 'xyz' }, 1], [{ type: 'done' }, 0]
  ];
  const bv = vs.filter(function (c) { return !!v(c[0], A) !== !!c[1]; }).map(function (c) { return JSON.stringify(c[0]); });
  const B = { array: [3, 8], target: 99 };
  const bv2 = (!v({ type: 'notFound' }, B) ? [] : ['notFound hợp lệ bị từ chối']);
  const fin = function (o) { return Object.assign({ array: [3, 8, 15], target: 8, result: 1, checked: [false, true, false], done: true }, o); };
  const I = { array: [3, 8, 15], target: 8 };
  const ver = cat.test.verify;
  const vok = ver(I, fin()) === null && !!ver(I, fin({ result: null })) && !!ver(I, fin({ result: 0 })) && !!ver(I, fin({ result: -1 })) &&
    !!ver(I, fin({ checked: [false, false, false] })) && !!ver(I, fin({ done: false })) && !!ver(I, fin({ array: [3, 9, 15] })) &&
    ver({ array: [3, 8], target: 5 }, fin({ array: [3, 8], target: 5, result: -1, checked: [true, true] })) === null;
  T.check('S6', bv.length === 0 && bv2.length === 0 && vok, 'validateStep ' + vs.length + ' ca (compare có j/value, range null/rỗng/ngoài miền, found sai ô, notFound khi có x, type lạ); verify bắt: result null, sai giá trị, −1 khi có x, found chưa compare, chưa done, mảng đổi. ' + bv.concat(bv2).join(';'));
  // S7: test.inputs
  const list = cat.test.inputs(AS.utils.createRng(3), 10);
  const names = list.map(function (c) { return c.name; });
  const has = function (arr, x) { return list.some(function (c) { return eq(c.input.array, arr) && c.input.target === x; }); };
  const asc20 = []; for (let i = 1; i <= 20; i++) asc20.push(i);
  const ev = []; for (let i = 1; i <= 20; i++) ev.push(i * 2);
  const need = has([], 5) && has([7], 7) && has([7], 3) && [1, 2, 0, 3].every(function (x) { return has([1, 2], x); }) && [1, 20, 10, 0, 21].every(function (x) { return has(asc20, x); }) &&
    has(ev, 21) && has([5, 5, 5, 5, 5, 5, 5, 5, 5, 5], 5) && has([5, 5, 5, 5, 5, 5, 5, 5, 5, 5], 6) && has([1, 3, 3, 3, 3, 7, 9], 3) && has([0, 500, 999], 0) && has([0, 500, 999], 999) &&
    list.filter(function (c) { return c.input.array.length === 200; }).length === 4 && list.length === 22 + 10 && list.every(function (c) { return nonDec(c.input.array); });
  const sr = AS.selfTest({ verbose: false });
  const srch = sr.ok && sr.algorithms === V.ALL_ALGO_COUNT && sr.failures.length === 0;
  T.check('S7', need && srch && names.length === list.length, 'test.inputs đủ ca §3.6 (22 ca cố định + ngẫu nhiên, 4 ca 200 phần tử, đều không giảm); selfTest ok=' + sr.ok + ' algorithms=' + sr.algorithms + ' cases=' + sr.cases);
}

// S11: lỗi đăng ký + S12 phần registry
function registryTests(T, env) {
  const base = function () { return env.AS.getCategory('searching'); };
  const bad = [];
  const tryCat = function (name, over, needle) {
    const e = H.load();
    const c = Object.assign({}, e.AS.getCategory('searching'), over(e.AS.getCategory('searching')), { id: 'tim-x' });
    const m = throwsMsg(function () { e.AS.registerCategory(c); });
    if (!m || m.indexOf(needle) < 0) bad.push(name + ' → ' + m);
  };
  const tg = function (mod) { return function (c) { return { inputSchema: Object.assign({}, c.inputSchema, { target: Object.assign({}, c.inputSchema.target, mod) }) }; }; };
  tryCat('modes rỗng', tg({ modes: [] }), 'target.modes');
  tryCat('modes trùng', tg({ modes: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }] }), 'trùng');
  tryCat('mode manual', tg({ modes: [{ id: 'manual', label: 'M' }], defaultMode: 'manual' }), 'manual');
  tryCat('defaultMode lạ', tg({ defaultMode: 'zzz' }), 'defaultMode');
  ['pickTarget', 'parseTarget', 'makeInput'].forEach(function (f) { tryCat('thiếu ' + f, function () { const o = {}; o[f] = undefined; return o; }, f); });
  tryCat('infoFields trùng key', function () { return { infoFields: [{ key: 'a', label: 'A' }, { key: 'a', label: 'B' }] }; }, 'trùng');
  tryCat('infoFields key dành riêng', function () { return { infoFields: [{ key: 'name', label: 'N' }] }; }, 'key');
  tryCat('infoFields summary lạ', function () { return { infoFields: [{ key: 'a', label: 'A', summary: 1 }] }; }, 'summary');
  tryCat('resultColumn.text không phải hàm', function () { return { resultColumn: { label: 'K', text: 'x' } }; }, 'resultColumn');
  const e2 = H.load();
  const AS = e2.AS;
  const mk = function (cat, over) {
    return Object.assign({ id: 'fake-y', category: cat, name: 'Y', description: 'd', complexity: { best: 'a', avg: 'b', worst: 'c', space: 'd' }, pseudocode: ['x'],
      run: function* () { yield { type: 'done', line: null, msg: 'ok' }; } }, over);
  };
  const m1 = throwsMsg(function () { AS.register(mk('searching', {})); });
  const m2 = throwsMsg(function () { AS.register(mk('sorting', { stable: true })); });
  const m3 = throwsMsg(function () { AS.register(mk('sorting', { inPlace: true })); });
  const m4 = throwsMsg(function () { AS.register(mk('searching', { requiresSorted: true, stable: true })); });
  T.check('S11', bad.length === 0 && m1 === '[AlgoSim] Thuật toán "fake-y" thiếu trường "requiresSorted".' && m2 === '[AlgoSim] Thuật toán "fake-y" thiếu trường "inPlace".' &&
    m3 === '[AlgoSim] Thuật toán "fake-y" thiếu trường "stable".' && m4 === null, 'registerCategory từ chối 12 cấu hình sai (đúng thông báo); thiếu requiresSorted/stable/inPlace báo đúng chữ cũ; searching không đòi stable. ' + bad.join(' | ') + ' [m1=' + m1 + ']');
  // S12: Sắp xếp giữ nguyên khai báo
  const so = AS.getCategory('sorting');
  const okS = eq(so.infoFields, [{ key: 'stable', label: 'Ổn định', summary: true }, { key: 'inPlace', label: 'Tại chỗ' }]) && so.inputSchema.target === undefined && so.resultColumn === undefined &&
    eq(so.inputSchema.kinds.map(function (k) { return k.id + '|' + k.label; }), ['random|Ngẫu nhiên', 'nearlySorted|Gần như đã sắp xếp', 'reversed|Đảo ngược', 'fewUnique|Nhiều giá trị trùng']) && so.legend.length === 7;
  void base;
  T.check('S12-decl', okS, 'Sắp xếp: infoFields stable(summary)+inPlace, không target/resultColumn, 4 kind đúng nhãn, legend 7: ' + JSON.stringify(so.inputSchema.kinds.map(function (k) { return k.id + '|' + k.label; })));
}

module.exports = { dataTests, stateTests, registryTests };
