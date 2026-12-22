'use strict';
/* Kiểm thử step "read" cấp nhóm Sắp xếp (spec v0.5.0-buoc-doc: D2-D9, D11 phần logic). Gọi từ tests/run-selftest.js nhóm batch3. */
const cp = require('child_process');
const vm = require('vm');
const H = require('./harness');
const V = require('./version');
const Hist = require('./history');

const eq = H.eq;
const run = function (AS, id, input) { return AS.utils.collectSteps(AS.get(id), input).steps; };
const lists = function (cat) { return cat.stepFilters.map(function (f) { return f.id; }); };

function stateTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const bad = [];
  const chk = function (n, ok) { if (!ok) bad.push(n); };
  // D3
  const s = cat.initState([1, 2, 3]);
  cat.applyStep(s, { type: 'read', i: 1 });
  chk('read=[1]', eq(s.read, [1]) && s.compare.length === 0 && s.swap.length === 0);
  chk('read không đổi array/pivot/range/sorted/done', eq(s.array, [1, 2, 3]) && s.pivot === null && s.range === null && eq(s.sorted, [false, false, false]) && s.done === false);
  cat.applyStep(s, { type: 'compare', i: 0, j: 2 });
  chk('compare xóa read', eq(s.read, []) && eq(s.compare, [0, 2]));
  cat.applyStep(s, { type: 'read', i: 2 });
  cat.applyStep(s, { type: 'done' });
  chk('done xóa read', eq(s.read, []));
  const t = cat.initState([4, 5, 6]);
  t.pivot = 1; t.range = [0, 1]; t.sorted[2] = true;
  cat.applyStep(t, { type: 'read', i: 2 });
  chk('read giữ nguyên pivot/range/sorted', t.pivot === 1 && eq(t.range, [0, 1]) && t.sorted[2] === true && eq(t.read, [2]));
  cat.applyStep(t, { type: 'set', i: 0, value: 9 });
  chk('set xóa read', eq(t.read, []) && eq(t.swap, [0]));
  T.check('D3', bad.length === 0, bad.join('; ') || 'applyStep read: read=[i], 3 trường khác không đổi, mọi step khác (compare/set/done) xóa read');
  // D4
  const KEYS = 'array,compare,swap,read,pivot,range,sorted,done';
  const i0 = cat.initState([3, 1, 2]);
  const c0 = cat.cloneState(i0);
  i0.read = [1]; i0.range = [0, 1];
  const c1 = cat.cloneState(i0);
  c1.read.push(2); c1.range[0] = 2;
  T.check('D4', Object.keys(i0).join() === KEYS && Object.keys(c0).join() === KEYS && Object.keys(c1).join() === KEYS && eq(i0.read, [1]) && eq(i0.range, [0, 1]) &&
    JSON.stringify(cat.cloneState(i0)) === JSON.stringify(i0) && c0.read !== i0.read,
    'khóa initState=' + Object.keys(cat.initState([1])).join() + '; cloneState cùng thứ tự; read độc lập; stringify(clone)===stringify(gốc)');
  // D5
  const v = cat.test.validateStep;
  const inp = [1, 2, 3, 4, 5];
  const E1 = 'read: i ngoài [0, n-1].', E2 = 'read: không được có j, value hoặc range.';
  const cases = [[{ type: 'read', i: 0 }, null], [{ type: 'read', i: 4 }, null], [{ type: 'read', i: 5 }, E1], [{ type: 'read', i: -1 }, E1], [{ type: 'read', i: 1.5 }, E1],
    [{ type: 'read' }, E1], [{ type: 'read', i: null }, E1], [{ type: 'read', i: 1, j: 2 }, E2], [{ type: 'read', i: 1, value: 3 }, E2], [{ type: 'read', i: 1, range: [0, 1] }, E2],
    [{ type: 'xyz' }, 'type không hợp lệ.']];
  const bd = cases.filter(function (c) { return v(c[0], inp) !== c[1]; }).map(function (c) { return JSON.stringify(c[0]) + '->' + v(c[0], inp); });
  T.check('D5', bd.length === 0, bd.join('; ') || cases.length + ' ca validateStep read khớp thông báo nguyên văn');
}

function metaTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  // D6
  T.check('D6', eq(cat.stepTypes, ['compare', 'swap', 'set', 'pivot', 'markSorted', 'range', 'read', 'done']), JSON.stringify(cat.stepTypes));
  // D7
  const keys = cat.statKeys;
  const tbl = { compare: [1, 0, 0, 2], swap: [0, 1, 2, 4], set: [0, 0, 1, 1], pivot: [0, 0, 0, 0], markSorted: [0, 0, 0, 0], range: [0, 0, 0, 0], read: [0, 0, 0, 1], done: [0, 0, 0, 0] };
  const bad = Object.keys(tbl).filter(function (t) {
    const c = AS.stats.create(keys);
    AS.stats.apply(c, keys, { type: t });
    return !eq(Object.keys(c).map(function (k) { return c[k]; }), tbl[t]);
  });
  const lab = keys.map(function (k) { return k.key + ':' + k.label + ':' + k.dom; }).join(',');
  T.check('D7', bad.length === 0 && lab === 'comparisons:So sánh:compares,swaps:Hoán đổi:swaps,writes:Ghi:writes,accesses:Truy cập mảng:accesses', 'sai: ' + (bad.join() || 'không') + '; statKeys=' + lab);
  // D8 (phần dữ liệu)
  const want = 'default:Chưa sắp xếp|compare:Đang so sánh|read:Đang đọc|swap:Hoán đổi / ghi|pivot:Pivot|range:Đoạn đang xét|sorted:Đã đúng vị trí';
  T.check('D8-data', cat.legend.map(function (l) { return l.key + ':' + l.label; }).join('|') === want, JSON.stringify(cat.legend));
  // D9 (phần dữ liệu) + phân hoạch
  const f = cat.stepFilters;
  const cnt = {};
  f.forEach(function (x) { x.types.forEach(function (t) { cnt[t] = (cnt[t] || 0) + 1; }); });
  T.check('D9-data', eq(f.slice(0, 4).map(function (x) { return x.id; }), ['compare', 'write', 'sorted', 'partition']) && f.length === 5 && eq(f[4], { id: 'read', label: 'Đọc', types: ['read'] }) &&
    cat.stepTypes.every(function (t) { return cnt[t] === 1; }), 'bộ lọc=' + lists(cat).join() + '; phân hoạch ' + cat.stepTypes.length + ' type, mỗi type đúng 1 bộ lọc');
}

// D2: tám thuật toán cũ không đổi (không read; chuỗi step và state từng bước khớp với sorting.js của bản 0.4.0)
function oldAlgoTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const bad = [];
  const inputs = [[], [7], [2, 1], [5, 1, 4, 2, 8], [3, 3, 3, 3], [9, 8, 7, 6, 5, 4, 3, 2, 1, 0], [5, 2, 4, 1, 3, 9, 0, 7, 6, 8, 3, 1]];
  V.ALGO_IDS_V040.forEach(function (id) {
    inputs.forEach(function (inp) {
      if (run(AS, id, inp).some(function (s) { return s.type === 'read'; })) bad.push(id + ' có read');
    });
  });
  T.check('D2-noread', bad.length === 0, bad.join('; ') || '8 thuật toán cũ × ' + inputs.length + ' đầu vào: không có step read');
  // So state từng bước với sorting.js của bản 0.4.0 (commit cố định, bỏ trường read mới)
  const old = cp.spawnSync('git', ['show', Hist.COMMITS['0.4.0'] + ':js/categories/sorting.js'], { cwd: H.ROOT, encoding: 'utf8' });
  if (old.status !== 0 || !old.stdout) { T.check('D2-state', true, 'BỎ QUA (SKIP): không đọc được ' + Hist.COMMITS['0.4.0'] + ':js/categories/sorting.js', true); return; }
  const e0 = H.load();
  let OLD = null;
  // Nạp sorting.js cũ vào namespace riêng: chỉ lấy initState/applyStep/cloneState
  const ctx = vm.createContext({ window: { AlgoSim: Object.assign({}, e0.AS, { registerCategory: function (c) { OLD = c; } }) } });
  vm.runInContext(old.stdout, ctx);
  if (!OLD) { T.check('D2-state', false, 'không nạp được sorting.js cũ'); return; }
  const diff = [];
  let steps = 0;
  V.ALGO_IDS_V040.forEach(function (id) {
    inputs.forEach(function (inp) {
      const st = run(AS, id, inp);
      const a = cat.initState(inp), b = OLD.initState(inp);
      st.forEach(function (s, k) {
        cat.applyStep(a, s); OLD.applyStep(b, s); steps++;
        const na = JSON.parse(JSON.stringify(a)); delete na.read;
        if (!eq(na, JSON.parse(JSON.stringify(b))) || a.read.length !== 0) { if (diff.length < 3) diff.push(id + ' bước ' + (k + 1)); }
      });
    });
  });
  const oldStats = OLD.statKeys.map(function (k) { return k.key; }).join();
  T.check('D2-state', diff.length === 0 && oldStats === cat.statKeys.map(function (k) { return k.key; }).join(), diff.join('; ') || 'state từng bước (8 thuật toán × ' + inputs.length + ' đầu vào, ' + steps + ' step) giống hệt bản 0.4.0 (trừ read luôn rỗng); statKeys cùng key');
}

function run3(T, env) { stateTests(T, env); metaTests(T, env); oldAlgoTests(T, env); }
module.exports = { run: run3 };
