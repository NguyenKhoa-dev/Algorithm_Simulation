'use strict';
/* Ví dụ chạy tay + bảng ca biên + R5 của Counting Sort và Radix Sort (spec v0.5.0: CS6, CS8, R5, R7, R8). */
const H = require('./harness');
const A = require('./batch3-algos');

const eq = H.eq;
const rep = function (v, n) { return new Array(n).fill(v); };
const asc = function (n) { return Array.from({ length: n }, function (_, i) { return i + 1; }); };
const at = function (st, k) { return A.strip(st[k - 1]); };
const row = function (st, k, type, line, extra, msg) {
  const s = at(st, k);
  return s.type === type && s.line === line && s.msg === msg && Object.keys(extra).every(function (x) { return eq(s[x], extra[x]); });
};

function countingExample(T, env) {
  const AS = env.AS;
  const st = A.collect(AS, 'counting-sort', [3, 1, 3, 0, 2]);
  const bad = [];
  const rows = [
    [1, 'read', 3, { i: 0 }, 'Tìm max: đọc a[0] = 3, max hiện tại = 3'], [2, 'read', 3, { i: 1 }, 'Tìm max: đọc a[1] = 1, max hiện tại = 3'],
    [3, 'read', 3, { i: 2 }, 'Tìm max: đọc a[2] = 3, max hiện tại = 3'], [5, 'read', 3, { i: 4 }, 'Tìm max: đọc a[4] = 2, max hiện tại = 3 → k = 3, tạo mảng đếm C[0..3] toàn 0'],
    [6, 'read', 5, { i: 0 }, 'Đếm: đọc a[0] = 3 → C[3] = 1'], [8, 'read', 5, { i: 2 }, 'Đếm: đọc a[2] = 3 → C[3] = 2'],
    [11, 'range', 6, { range: [0, 4] }, 'Cộng dồn mảng đếm C[0..3]: giờ C[v] là số phần tử ≤ v, cho biết giá trị v kết thúc ở đâu trong mảng kết quả (C[3] = 5)'],
    [12, 'read', 10, { i: 4 }, 'Đọc a[4] = 2: giảm C[2] còn 2 → đặt 2 vào B[2] (mảng tạm)'], [14, 'read', 10, { i: 2 }, 'Đọc a[2] = 3: giảm C[3] còn 4 → đặt 3 vào B[4] (mảng tạm)'],
    [16, 'read', 10, { i: 0 }, 'Đọc a[0] = 3: giảm C[3] còn 3 → đặt 3 vào B[3] (mảng tạm)'],
    [17, 'set', 12, { i: 0, value: 0 }, 'Chép B[0] = 0 (mảng tạm) vào a[0]'], [18, 'markSorted', 13, { i: 0 }, 'a[0] = 0 đã đúng vị trí'],
    [19, 'markSorted', 13, { i: 1 }, 'a[1] đã là 1 (bằng B[1]) nên giữ nguyên; 1 đã đúng vị trí'], [25, 'markSorted', 13, { i: 4 }, 'a[4] = 3 đã đúng vị trí'],
    [26, 'done', null, {}, 'Hoàn tất! Mảng đã được sắp xếp tăng dần.']
  ];
  rows.forEach(function (r) { if (!row(st, r[0], r[1], r[2], r[3], r[4])) bad.push('#' + r[0] + ' ' + JSON.stringify(at(st, r[0]))); });
  const c = A.cnt(st), s = A.finalStats(AS, 'counting-sort', [3, 1, 3, 0, 2]);
  if (st.length !== 26 || c.read !== 15 || c.range !== 1 || c.set !== 4 || c.markSorted !== 5 || c.done !== 1) bad.push('phân bố ' + JSON.stringify(c));
  if (s.comparisons !== 0 || s.swaps !== 0 || s.writes !== 4 || s.accesses !== 19) bad.push('bộ đếm ' + JSON.stringify(s));
  T.check('CS-example', bad.length === 0, bad.join(' | ') || '[3,1,3,0,2]: 26 step (read 15, range 1, set 4, markSorted 5, done 1), 14 dòng bảng spec §5 khớp nguyên văn, bộ đếm (0,0,4,19); hai số 3 vào B[4] rồi B[3] (ổn định)');
}

function radixExample(T, env) {
  const AS = env.AS;
  const inp = [170, 45, 2, 802, 66];
  const st = A.collect(AS, 'radix-sort', inp);
  const bad = [];
  const rows = [
    [1, 'read', 2, { i: 0 }, 'Tìm max: đọc a[0] = 170, max hiện tại = 170'], [4, 'read', 2, { i: 3 }, 'Tìm max: đọc a[3] = 802, max hiện tại = 802'],
    [5, 'read', 2, { i: 4 }, 'Tìm max: đọc a[4] = 66, max hiện tại = 802 → max = 802 có 3 chữ số, cần 3 lượt'],
    [6, 'range', 4, { range: [0, 4] }, 'Lượt 1/3 (max = 802 có 3 chữ số): xét chữ số hàng đơn vị (exp = 1)'],
    [7, 'read', 7, { i: 0 }, 'Phân nhóm: đọc a[0] = 170, chữ số hàng đơn vị = 0 → nhóm 0'], [12, 'set', 12, { i: 1, value: 2 }, 'Chép 2 từ nhóm 2 (mảng phụ) vào a[1]'],
    [36, 'markSorted', 15, { range: [0, 4] }, 'Đã xong lượt cuối: a[0..4] đã có thứ tự, mọi phần tử đã đúng vị trí'], [37, 'done', null, {}, 'Hoàn tất! Mảng đã được sắp xếp tăng dần.']
  ];
  rows.forEach(function (r) { if (!row(st, r[0], r[1], r[2], r[3], r[4])) bad.push('#' + r[0] + ' ' + JSON.stringify(at(st, r[0]))); });
  const c = A.cnt(st), s = A.finalStats(AS, 'radix-sort', inp);
  if (st.length !== 37 || c.read !== 20 || c.range !== 3 || c.set !== 12 || c.markSorted !== 1 || c.done !== 1) bad.push('phân bố ' + JSON.stringify(c));
  if (s.comparisons !== 0 || s.swaps !== 0 || s.writes !== 12 || s.accesses !== 32) bad.push('bộ đếm ' + JSON.stringify(s));
  // set mỗi lượt: 3, 5, 4 (đếm giữa các range)
  const perPass = [];
  st.forEach(function (x) { if (x.type === 'range') perPass.push(0); else if (x.type === 'set') perPass[perPass.length - 1]++; });
  if (!eq(perPass, [3, 5, 4])) bad.push('set mỗi lượt=' + perPass);
  T.check('R7', bad.length === 0, bad.join(' | ') || '[170,45,2,802,66]: 37 step (read 20, range 3, set 12, markSorted 1, done 1), step #1,#4,#5,#6,#7,#12,#36,#37 khớp, set mỗi lượt 3/5/4, bộ đếm (0,0,12,32)');
  // R5: sau mỗi lượt, mảng = sắp ổn định theo chữ số của lượt đó
  const AS2 = env.AS;
  const cat = AS2.getCategory('sorting');
  const bad5 = [];
  [inp, [5, 3, 5, 1, 12, 112, 120, 999, 0, 10]].forEach(function (a0) {
    const s2 = A.collect(AS2, 'radix-sort', a0);
    const state = cat.initState(a0);
    let prev = a0.slice(), exp = null;
    const check = function () {
      if (exp === null) return;
      const want = prev.map(function (v, p) { return { v: v, p: p }; }).sort(function (x, y) { return (Math.floor(x.v / exp) % 10) - (Math.floor(y.v / exp) % 10) || x.p - y.p; }).map(function (o) { return o.v; });
      if (!eq(state.array, want)) bad5.push('sau lượt exp=' + exp + ' state=' + state.array + ' kỳ vọng=' + want);
      prev = state.array.slice();
    };
    s2.forEach(function (x) {
      if (x.type === 'range' || x.type === 'markSorted') { check(); exp = x.type === 'range' ? (exp === null ? 1 : exp * 10) : null; }
      cat.applyStep(state, x);
    });
  });
  T.check('R5', bad5.length === 0, bad5.slice(0, 3).join(' | ') || 'sau mỗi lượt mảng bằng kết quả sắp ổn định theo chữ số (2 đầu vào, kể cả có trùng chữ số)');
}

function edgeTests(T, env) {
  const AS = env.AS;
  const bad = [];
  const chk = function (id, name, inp, total, dist, st3) {
    const st = A.collect(AS, id, inp), c = A.cnt(st), s = A.finalStats(AS, id, inp);
    const d = {};
    Object.keys(dist).forEach(function (k) { d[k] = c[k] || 0; });
    if (st.length !== total || !eq(d, dist) || !eq([s.comparisons, s.swaps, s.writes, s.accesses], st3)) bad.push(id + ' ' + name + ': ' + st.length + ' ' + JSON.stringify(d) + ' ' + JSON.stringify(s));
  };
  const CS = 'counting-sort', RX = 'radix-sort';
  chk(CS, '[]', [], 1, { done: 1 }, [0, 0, 0, 0]);
  chk(CS, '[7]', [7], 2, { markSorted: 1, done: 1 }, [0, 0, 0, 0]);
  chk(CS, '[1,2]', [1, 2], 10, { read: 6, range: 1, set: 0, markSorted: 2 }, [0, 0, 0, 6]);
  chk(CS, '[2,1]', [2, 1], 12, { read: 6, range: 1, set: 2, markSorted: 2 }, [0, 0, 2, 8]);
  chk(CS, '5x10', rep(5, 10), 42, { read: 30, range: 1, set: 0, markSorted: 10 }, [0, 0, 0, 30]);
  chk(CS, '1..20', asc(20), 82, { read: 60, range: 1, set: 0, markSorted: 20 }, [0, 0, 0, 60]);
  chk(CS, '20..1', asc(20).reverse(), 102, { read: 60, range: 1, set: 20, markSorted: 20 }, [0, 0, 20, 80]);
  const z = A.collect(AS, CS, rep(0, 6));
  if (z.filter(function (s) { return s.type === 'range'; }).length !== 1 || z.length !== 4 * 6 + 0 + 2) bad.push('Counting toàn 0: ' + z.length);
  chk(RX, '[]', [], 1, { done: 1 }, [0, 0, 0, 0]);
  chk(RX, '[7]', [7], 2, { markSorted: 1, done: 1 }, [0, 0, 0, 0]);
  chk(RX, '5x10', rep(5, 10), 23, { read: 20, range: 1, set: 0 }, [0, 0, 0, 20]);
  chk(RX, '[0,0]', [0, 0], 7, { read: 4, range: 1, set: 0 }, [0, 0, 0, 4]);
  chk(RX, '1..20', asc(20), 102, { read: 60, range: 2, set: 38 }, [0, 0, 38, 98]);
  chk(RX, '20..1', asc(20).reverse(), 102, { read: 60, range: 2, set: 38 }, [0, 0, 38, 98]);
  const one = A.collect(AS, RX, [7]);
  if (!eq(one[0].range, [0, 0]) || one[0].line !== 15) bad.push('Radix [7] markSorted: ' + JSON.stringify(one[0]));
  // Lượt 1 của 1..20 xáo thành [10,20,1,11,2,12,...,9,19]; 20..1 thành [20,10,11,1,12,2,...,19,9]
  const cat = AS.getCategory('sorting');
  const firstPass = function (inp) {
    const st = A.collect(AS, RX, inp), s = cat.initState(inp);
    let ranges = 0;
    for (const x of st) { if (x.type === 'range' && ++ranges === 2) break; cat.applyStep(s, x); }
    return s.array;
  };
  const up = firstPass(asc(20)), dn = firstPass(asc(20).reverse());
  if (!eq(up.slice(0, 6), [10, 20, 1, 11, 2, 12]) || !eq(up.slice(-2), [9, 19])) bad.push('Radix 1..20 sau lượt 1: ' + up);
  if (!eq(dn.slice(0, 6), [20, 10, 11, 1, 12, 2]) || !eq(dn.slice(-2), [19, 9])) bad.push('Radix 20..1 sau lượt 1: ' + dn);
  T.check('CS-R-edge', bad.length === 0, bad.join(' | ') || 'bảng ca biên Counting (8 ca) và Radix (7 ca + 2 mảng sau lượt 1) khớp số step, phân bố type và bộ đếm');
}

module.exports = { run: function (T, env) { countingExample(T, env); radixExample(T, env); edgeTests(T, env); } };
