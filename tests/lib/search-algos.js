'use strict';
/* Kiểm thử Linear Search và Binary Search (spec v0.6.0: T1-T10, L1-L9, B1-B9). Gọi từ tests/run-selftest.js nhóm search. */
const H = require('./harness');
const Ref = require('./search-ref');
const V = require('./version');

const eq = H.eq;
const sig = function (s) { return s.type + ':' + s.line + ':' + (s.i === undefined ? '' : 'i' + s.i) + (s.range ? 'r' + s.range + '' : ''); };
const ALG = { 'linear-search': Ref.linear, 'binary-search': Ref.binary };

const LIN_PC = ['với i từ 0 đến n − 1:', '  nếu a[i] = x:', '    trả về i', 'trả về −1'];
const BIN_PC = ['lo ← 0; hi ← n − 1', 'trong khi lo ≤ hi:', '  mid ← ⌊(lo + hi) / 2⌋', '  nếu a[mid] = x:', '    trả về mid', '  ngược lại nếu a[mid] < x:',
  '    lo ← mid + 1', '  ngược lại:', '    hi ← mid − 1', 'trả về −1'];
const LIN_DESC = 'Duyệt lần lượt từng phần tử từ đầu mảng và so sánh với x cho tới khi gặp phần tử bằng x hoặc đi hết mảng. Không cần mảng đã sắp xếp: ở đây mảng tình cờ đã sắp nhưng thuật toán không tận dụng điều đó. Nếu x xuất hiện nhiều lần, trả về vị trí đầu tiên.';
const BIN_DESC = 'Chỉ dùng được trên mảng đã sắp xếp. Mỗi lần so sánh x với phần tử ở giữa vùng đang xét: bằng thì tìm thấy, nhỏ hơn x thì bỏ nửa trái, lớn hơn x thì bỏ nửa phải. Vì mỗi bước loại khoảng một nửa vùng nên chỉ cần tối đa ⌊log₂ n⌋ + 1 lần so sánh (khoảng 8 lần với 200 phần tử).';

const steps = function (AS, id, a, x) { return AS.utils.collectSteps(AS.get(id), { array: a, target: x }).steps; };
const cmpCount = function (st) { return st.filter(function (s) { return s.type === 'compare'; }).length; };

function metaTests(T, env) {
  const AS = env.AS;
  const lin = AS.get('linear-search'), bin = AS.get('binary-search');
  T.check('L1', lin.category === 'searching' && lin.name === 'Linear Search' && eq(lin.complexity, { best: 'O(1)', avg: 'O(n)', worst: 'O(n)', space: 'O(1)' }) &&
    lin.requiresSorted === false && lin.description === LIN_DESC && eq(lin.pseudocode, LIN_PC) && lin.stable === undefined && lin.inPlace === undefined,
    'metadata + 4 dòng mã giả khớp nguyên văn; không có stable/inPlace');
  T.check('B1-B9meta', bin.category === 'searching' && bin.name === 'Binary Search' && eq(bin.complexity, { best: 'O(1)', avg: 'O(log n)', worst: 'O(log n)', space: 'O(1)' }) &&
    bin.requiresSorted === true && bin.description === BIN_DESC && eq(bin.pseudocode, BIN_PC) && bin.stable === undefined && bin.inPlace === undefined,
    'metadata + 10 dòng mã giả khớp nguyên văn; không có stable/inPlace');
  T.check('registry-list', eq(AS.listByCategory('searching').map(function (a) { return a.id; }), V.SEARCH_IDS), 'listByCategory(searching)=' + V.SEARCH_IDS.join(','));
}

// Ví dụ chạy tay (L2, B7) và ca biên (§6)
function exampleTests(T, env) {
  const AS = env.AS;
  const A = [3, 8, 15, 21, 30];
  const bad = [];
  const exp = function (name, id, a, x, sigs, total, cmp, res) {
    const st = steps(AS, id, a, x);
    if (!eq(st.map(sig), sigs)) bad.push(name + ' chuỗi step=' + st.map(sig).join(','));
    const p = AS.createPlayer({ category: AS.getCategory('searching'), steps: st, initialState: AS.getCategory('searching').initState({ array: a, target: x }) });
    p.seek(p.total);
    const stats = p.getStats();
    if (st.length !== total || stats.comparisons !== cmp || stats.accesses !== cmp || p.getState().result !== res) bad.push(name + ' tổng=' + st.length + ' cmp=' + stats.comparisons + ' acc=' + stats.accesses + ' result=' + p.getState().result);
  };
  exp('L-5.1', 'linear-search', A, 21, ['range:1:r0,4', 'compare:2:i0', 'compare:2:i1', 'compare:2:i2', 'compare:2:i3', 'found:3:i3', 'done:null:'], 7, 4, 3);
  exp('L-5.2', 'linear-search', A, 10, ['range:1:r0,4', 'compare:2:i0', 'compare:2:i1', 'compare:2:i2', 'compare:2:i3', 'compare:2:i4', 'notFound:4:', 'done:null:'], 8, 5, -1);
  exp('B-A', 'binary-search', A, 30, ['range:1:r0,4', 'compare:4:i2', 'range:7:r3,4', 'compare:4:i3', 'range:7:r4,4', 'compare:4:i4', 'found:5:i4', 'done:null:'], 8, 3, 4);
  exp('B-B', 'binary-search', A, 10, ['range:1:r0,4', 'compare:4:i2', 'range:9:r0,1', 'compare:4:i0', 'range:7:r1,1', 'compare:4:i1', 'notFound:10:', 'done:null:'], 8, 3, -1);
  T.check('L2-B7', bad.length === 0, bad.join(' | ') || '4 ví dụ tính tay: chuỗi (type, line, i/range), tổng step, So sánh = Truy cập, result khớp spec');
  // msg nguyên văn của ví dụ
  const m = steps(AS, 'binary-search', A, 30).map(function (s) { return s.msg; });
  const lm = steps(AS, 'linear-search', A, 10).map(function (s) { return s.msg; });
  T.check('L2-B7-msg', m[0] === 'Bắt đầu: tìm x = 30 trong a[0..4] (5 phần tử)' && m[1] === 'mid = ⌊(0 + 4) / 2⌋ = 2. So sánh a[2] = 15 với x = 30: 15 < 30 → bỏ a[0..2], tìm bên phải' &&
    m[2] === 'lo = 3: vùng tìm kiếm còn a[3..4] (2 phần tử)' && m[7] === 'Hoàn tất! Tìm thấy x = 30 tại a[4].' &&
    lm[5] === 'So sánh a[4] = 30 với x = 10: 30 ≠ 10 → đã xét hết mảng' && lm[6] === 'Không tìm thấy x = 10: đã xét hết 5 phần tử → trả về −1' && lm[7] === 'Hoàn tất! Không tìm thấy x = 10 trong mảng (kết quả −1).',
    'msg nguyên văn của một số step ví dụ');
  // Ca biên: [tên, mảng, x, linear(step, cmp, result), binary(step, cmp, result)]
  const E = [
    ['n=0', [], 5, [2, 0, -1], [2, 0, -1]], ['n=1 có', [7], 7, [4, 1, 0], [4, 1, 0]], ['n=1 không', [7], 5, [4, 1, -1], [4, 1, -1]],
    ['x đầu', A, 3, [4, 1, 0], [6, 2, 0]], ['x cuối', A, 30, [8, 5, 4], [8, 3, 4]], ['x<min', A, 1, [8, 5, -1], [6, 2, -1]], ['x>max', A, 99, [8, 5, -1], [8, 3, -1]],
    ['x giữa 2 ô', A, 10, [8, 5, -1], [8, 3, -1]], ['x=18', A, 18, [8, 5, -1], [6, 2, -1]], ['x=15', A, 15, [6, 3, 2], [4, 1, 2]],
    ['trùng có', [5, 5, 5, 5, 5], 5, [4, 1, 0], [4, 1, 2]], ['trùng không', [5, 5, 5, 5, 5], 6, [8, 5, -1], [8, 3, -1]],
    ['nhiều bản trùng', [2, 4, 4, 4, 9], 4, [5, 2, 1], [4, 1, 2]], ['n chẵn x cuối', [3, 8, 15, 21, 30, 42], 42, [9, 6, 5], [8, 3, 5]],
    ['n chẵn x đầu', [3, 8, 15, 21, 30, 42], 3, [4, 1, 0], [6, 2, 0]]
  ];
  const b2 = [];
  E.forEach(function (c) {
    [['linear-search', c[3]], ['binary-search', c[4]]].forEach(function (p) {
      const st = steps(AS, p[0], c[1], c[2]);
      const res = st.filter(function (s) { return s.type === 'found'; }).length ? st.filter(function (s) { return s.type === 'found'; })[0].i : -1;
      if (st.length !== p[1][0] || cmpCount(st) !== p[1][1] || res !== p[1][2]) b2.push(p[0] + ' ' + c[0] + ': step=' + st.length + ' cmp=' + cmpCount(st) + ' res=' + res + ' kỳ vọng ' + p[1]);
    });
  });
  // Binary [3,8,15,21,30] x=1/40 chuỗi compare
  const seq = function (a, x) { return steps(AS, 'binary-search', a, x).filter(function (s) { return s.type === 'compare'; }).map(function (s) { return s.i; }).join(','); };
  if (seq(A, 1) !== '2,0' || seq(A, 40) !== '2,3,4' || seq(A, 18) !== '2,3' || seq([3, 8, 15, 21, 30, 42], 42) !== '2,4,5') b2.push('chuỗi compare Binary sai');
  T.check('L-edge-B-edge', b2.length === 0, b2.join(' | ') || E.length + ' ca biên × 2 thuật toán khớp bảng §6 (step, So sánh, kết quả) + 4 chuỗi mid');
}

// So khớp mô hình tham chiếu + quy tắc T2-T10 trên nhiều input
function ruleTests(T, env) {
  const AS = env.AS;
  const rng = AS.utils.createRng(20260);
  const cat = AS.getCategory('searching');
  const bad = [];
  let runs = 0;
  const check = function (id, a, x) {
    const st = steps(AS, id, a, x);
    const ref = ALG[id](a, x);
    runs++;
    const tag = id + ' ' + JSON.stringify(a.length > 12 ? a.slice(0, 12) : a) + ' x=' + x + ': ';
    if (!eq(st, ref)) { bad.push(tag + 'khác mô hình tham chiếu'); return; }
    const n = a.length;
    const last = st[st.length - 1], pre = st[st.length - 2];
    const concl = st.filter(function (s) { return s.type === 'found' || s.type === 'notFound'; });
    if (last.type !== 'done' || last.line !== null || st.filter(function (s) { return s.type === 'done'; }).length !== 1) bad.push(tag + 'done');
    if (concl.length !== 1 || concl[0] !== pre) bad.push(tag + 'found/notFound không đúng một và kề done');
    if (n === 0 ? !(st.length === 2 && st[0].type === 'notFound') : !(st[0].type === 'range' && eq(st[0].range, [0, n - 1]) && st[0].line === 1)) bad.push(tag + 'step đầu');
    if (pre.type === 'found') { const c = st[st.length - 3]; if (!(c.type === 'compare' && c.i === pre.i && a[pre.i] === x)) bad.push(tag + 'found không ngay sau compare cùng i'); }
    let prev = null;
    st.forEach(function (s) {
      if (['range', 'compare', 'found', 'notFound', 'done'].indexOf(s.type) < 0 || !s.msg) bad.push(tag + 'type/msg');
      if (s.type === 'compare' && (s.j !== undefined || s.value !== undefined || s.range !== undefined)) bad.push(tag + 'compare thừa trường');
      if (s.type === 'range') {
        if (prev && !(s.range[0] >= prev[0] && s.range[1] <= prev[1] && (s.range[0] > prev[0] || s.range[1] < prev[1]) && s.range[0] <= s.range[1])) bad.push(tag + 'range không thu hẹp thực sự');
        prev = s.range;
      }
      if (s.line !== null && !(s.line >= 1 && s.line <= AS.get(id).pseudocode.length)) bad.push(tag + 'line ngoài mã giả');
    });
    const c = cmpCount(st);
    if (id === 'linear-search') {
      const k = a.indexOf(x);
      const want = n === 0 ? 2 : k >= 0 ? k + 4 : n + 3;
      if (st.length !== want || c !== (k >= 0 ? k + 1 : n)) bad.push(tag + 'công thức step/compare Linear');
      if (k >= 0 && pre.i !== k) bad.push(tag + 'không trả về chỉ số đầu tiên');
      if (st.filter(function (s) { return s.type === 'range'; }).length !== (n >= 1 ? 1 : 0)) bad.push(tag + 'số range Linear');
      st.filter(function (s) { return s.type === 'compare'; }).forEach(function (s, q) { if (s.i !== q) bad.push(tag + 'compare không tăng liên tiếp'); });
    } else {
      if (n >= 1 && c > Math.floor(Math.log2(n)) + 1) bad.push(tag + 'vượt cận log2 n + 1: ' + c);
      if (st.length !== (n === 0 ? 2 : 2 * c + 2)) bad.push(tag + 'công thức 2c+2');
      let rg = [0, n - 1];
      st.forEach(function (s, q) {
        if (s.type === 'range') rg = s.range;
        if (s.type === 'compare' && s.i !== Math.floor((rg[0] + rg[1]) / 2)) bad.push(tag + 'mid sai vùng');
        if (s.type === 'compare' && s.line !== 4) bad.push(tag + 'compare line≠4');
        void q;
      });
    }
    // bộ đếm qua core
    const p = AS.createPlayer({ category: cat, steps: st, initialState: cat.initState({ array: a, target: x }) });
    p.seek(p.total);
    const stats = p.getStats();
    if (stats.comparisons !== c || stats.accesses !== c) bad.push(tag + 'bộ đếm');
    const r = cat.test.verify({ array: a, target: x }, p.getState());
    if (r !== null) bad.push(tag + 'verify: ' + r);
    st.forEach(function (s) { const e = cat.test.validateStep(s, { array: a, target: x }); if (e) bad.push(tag + 'validateStep: ' + e); });
  };
  // test.inputs của nhóm + 400 ca ngẫu nhiên
  cat.test.inputs(AS.utils.createRng(5), 100).forEach(function (c) { Object.keys(ALG).forEach(function (id) { check(id, c.input.array, c.input.target); }); });
  for (let k = 0; k < 400; k++) {
    const n = AS.utils.randomInt(rng, 0, 60);
    const a = [];
    for (let i = 0; i < n; i++) a.push(AS.utils.randomInt(rng, 0, k % 3 === 0 ? 12 : 999));
    a.sort(function (p, q) { return p - q; });
    const x = k % 2 ? (n ? a[AS.utils.randomInt(rng, 0, n - 1)] : 3) : AS.utils.randomInt(rng, 0, k % 3 === 0 ? 14 : 999);
    Object.keys(ALG).forEach(function (id) { check(id, a, x); });
  }
  T.check('T2-T10-ref', bad.length === 0, bad.slice(0, 5).join(' | ') || runs + ' lượt chạy: khớp mô hình tham chiếu độc lập (type, line, i/range, msg), quy tắc T2-T10, L3-L9, B2-B6, bộ đếm, verify/validateStep');
  // n = 200 (B4: ≤ 8)
  const big = []; for (let i = 0; i < 200; i++) big.push(i * 4);
  let worst = 0;
  for (let x = -1; x <= 800; x++) worst = Math.max(worst, cmpCount(steps(AS, 'binary-search', big, x)));
  T.check('B4-200', worst <= 8 && worst === 8 && steps(AS, 'binary-search', big, 799).length <= 18 && steps(AS, 'linear-search', big, 5).length === 203,
    'Binary n=200: số compare tối đa=' + worst + ' (≤ 8); Linear không thấy: ' + steps(AS, 'linear-search', big, 5).length + ' step (kỳ vọng 203)');
  // L8: không sửa input, tất định
  const a0 = [1, 3, 3, 3, 9]; const snap = JSON.stringify(a0);
  const inp = { array: a0, target: 3 };
  const s1 = AS.get('binary-search').run(inp); const out = []; for (let r = s1.next(); !r.done; r = s1.next()) out.push(r.value);
  T.check('T7', JSON.stringify(a0) === snap && inp.target === 3 && eq(steps(AS, 'binary-search', a0, 3), out), 'run không sửa input; hai lần chạy cho chuỗi giống nhau');
}

module.exports = { metaTests, exampleTests, ruleTests };
