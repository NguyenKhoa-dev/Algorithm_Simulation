'use strict';
/* Kiểm thử Jump Search và Interpolation Search (spec v0.7.0: J1-J10, I1-I12, T1-T12 phần logic).
   Gọi từ tests/run-selftest.js nhóm search. Mô hình tham chiếu: search2-ref.js; dữ liệu spec: search2-data.js. */
const H = require('./harness');
const Ref = require('./search2-ref');
const D = require('./search2-data');

const eq = H.eq;
const JP = ['m ← ⌊√n⌋; lo ← 0', 'trong khi lo < n:', '  hi ← min(lo + m, n) − 1', '  nếu a[hi] = x:', '    trả về hi', '  ngược lại nếu a[hi] < x:', '    lo ← hi + 1', '  ngược lại:',
  '    với i từ lo đến hi − 1:', '      nếu a[i] = x:', '        trả về i', '      nếu a[i] > x:', '        trả về −1', '    trả về −1', 'trả về −1'];
const IP = ['lo ← 0; hi ← n − 1', 'trong khi lo ≤ hi:', '  nếu a[lo] = x: trả về lo', '  nếu a[lo] > x: trả về −1', '  nếu a[hi] = x: trả về hi', '  nếu a[hi] < x: trả về −1',
  '  pos ← lo + ⌊(x − a[lo]) · (hi − lo) / (a[hi] − a[lo])⌋', '  nếu a[pos] = x:', '    trả về pos', '  ngược lại nếu a[pos] < x:', '    lo ← pos + 1', '  ngược lại:', '    hi ← pos − 1', 'trả về −1'];
const JD = 'Chỉ dùng được trên mảng đã sắp xếp. Chia mảng thành các khối m = ⌊√n⌋ phần tử, nhảy từng khối và so x với phần tử cuối khối; gặp khối có phần tử cuối ≥ x thì tìm tuần tự trong khối đó. Cần tối đa ⌊n/m⌋ + m − 1 lần so sánh (27 lần với 200 phần tử), nằm giữa Linear Search và Binary Search.';
const ID = 'Chỉ dùng được trên mảng đã sắp xếp. Thay vì luôn xét phần tử giữa, thuật toán đoán vị trí của x theo tỉ lệ giữa giá trị hai đầu vùng, giống như mở từ điển ở gần đúng trang cần tìm. Dữ liệu tăng đều thì thường chỉ cần vài lần đoán (trung bình O(log log n)); dữ liệu lệch có thể phải dò gần như từng phần tử (O(n)).';

const sg = function (s) { return s.type + ':' + s.line + ':' + (s.i === undefined ? '' : 'i' + s.i) + (s.range ? 'r' + s.range : ''); };
const steps = function (AS, id, a, x) { return AS.utils.collectSteps(AS.get(id), { array: a, target: x }).steps; };
const cmps = function (st) { return st.filter(function (s) { return s.type === 'compare'; }); };
const resOf = function (st) { const f = st.filter(function (s) { return s.type === 'found'; })[0]; return f ? f.i : -1; };

// Đổi chuỗi spec 'K4:2;R7:3,9;F5:2;NF14' thành mảng sig đầy đủ (kèm range đầu và done)
function expand(n, seq) {
  const out = n >= 1 ? ['range:1:r0,' + (n - 1)] : [];
  seq.split(';').forEach(function (t) {
    let m;
    if ((m = /^K(\d+):(\d+)$/.exec(t))) out.push('compare:' + m[1] + ':i' + m[2]);
    else if ((m = /^R(\d+):(\d+),(\d+)$/.exec(t))) out.push('range:' + m[1] + ':r' + m[2] + ',' + m[3]);
    else if ((m = /^F(\d+):(\d+)$/.exec(t))) out.push('found:' + m[1] + ':i' + m[2]);
    else if ((m = /^NF(\d+)$/.exec(t))) out.push('notFound:' + m[1] + ':');
    else out.push('?' + t);
  });
  out.push('done:null:');
  return out;
}

function metaTests(T, env) {
  const AS = env.AS;
  const j = AS.get('jump-search'), p = AS.get('interpolation-search');
  T.check('J1-J2', j.category === 'searching' && j.name === 'Jump Search' && eq(j.pseudocode, JP) && j.pseudocode.length === 15 && eq(j.complexity, { best: 'O(1)', avg: 'O(√n)', worst: 'O(√n)', space: 'O(1)' }) &&
    j.requiresSorted === true && j.description === JD && j.stable === undefined && j.inPlace === undefined, 'Jump: metadata, 15 dòng mã giả, description nguyên văn spec; không có stable/inPlace');
  T.check('I1-I2', p.category === 'searching' && p.name === 'Interpolation Search' && eq(p.pseudocode, IP) && p.pseudocode.length === 14 && eq(p.complexity, { best: 'O(1)', avg: 'O(log log n)', worst: 'O(n)', space: 'O(1)' }) &&
    p.requiresSorted === true && p.description === ID && p.stable === undefined && p.inPlace === undefined, 'Interpolation: metadata, 14 dòng mã giả, description nguyên văn spec; không có stable/inPlace');
}

// Ví dụ §5 (nguyên văn từng step) và bảng ca biên §6
function exampleTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('searching');
  const run = function (id, a, x) {
    const st = steps(AS, id, a, x);
    const p = AS.createPlayer({ category: cat, steps: st, initialState: cat.initState({ array: a, target: x }) });
    p.seek(p.total);
    return { st: st, stats: p.getStats(), state: p.getState() };
  };
  const bad = [];
  [['jump-search', D.J_EX], ['interpolation-search', D.I_EX]].forEach(function (g) {
    g[1].forEach(function (ex) {
      const r = run(g[0], ex[1], ex[2]);
      const want = ex[4].map(function (e) { return e[0] + ':' + e[1] + ':' + e[2]; });
      const got = r.st.map(function (s) { return s.type + ':' + s.line + ':' + (s.i === undefined ? '' : 'i' + s.i) + (s.range ? 'r' + s.range : ''); });
      if (!eq(want, got)) bad.push(ex[0] + ' chuỗi step: ' + got.join(','));
      ex[4].forEach(function (e, k) { if (r.st[k] && r.st[k].msg !== e[3]) bad.push(ex[0] + ' msg #' + (k + 1) + ': "' + r.st[k].msg + '"'); });
      if (r.st.length !== ex[4].length || r.stats.comparisons !== ex[3] || r.stats.accesses !== ex[3]) bad.push(ex[0] + ' tổng=' + r.st.length + ' cmp=' + r.stats.comparisons + ' acc=' + r.stats.accesses);
    });
  });
  const jA = run('jump-search', D.J_EX[0][1], 41), jB = run('jump-search', D.J_EX[1][1], 25);
  if (jA.state.result !== 7 || jB.state.result !== -1 || !eq(jB.state.checked.map(function (c, i) { return c ? i : -1; }).filter(function (v) { return v >= 0; }), [2, 3, 4, 5])) bad.push('Jump A/B result/checked');
  const iB = run('interpolation-search', D.I_EX[1][1], 65);
  if (!eq(iB.state.checked.map(function (c, i) { return c ? i : -1; }).filter(function (v) { return v >= 0; }), [0, 5, 6, 9])) bad.push('Interp B checked != 0,5,6,9');
  T.check('J9-I10-examples', bad.length === 0, bad.slice(0, 4).join(' | ') || '5 ví dụ tay (Jump A 11/5, B 9/4; Interp A 6/3, B 8/4, C 13/7): từng step (type, line, i/range, msg), tổng step, So sánh = Truy cập, result, checked khớp spec');
  const eb = [];
  [['jump-search', D.J_EDGE], ['interpolation-search', D.I_EDGE]].forEach(function (g) {
    g[1].forEach(function (c) {
      const r = run(g[0], c[1], c[2]);
      const got = r.st.map(sg);
      const want = expand(c[1].length, c[3]);
      if (!eq(got, want) || want.length !== c[4] || r.st.length !== c[4] || r.stats.comparisons !== c[5] || r.stats.accesses !== c[5] || r.state.result !== c[6])
        eb.push(g[0] + ' ' + c[0] + ': ' + got.join(',') + ' step=' + r.st.length + ' cmp=' + r.stats.comparisons + ' res=' + r.state.result);
    });
  });
  T.check('J9-I10-edge', eb.length === 0, eb.slice(0, 3).join(' | ') || (D.J_EDGE.length + D.I_EDGE.length) + ' ca biên §6 (Jump ' + D.J_EDGE.length + ', Interp ' + D.I_EDGE.length + '): chuỗi step, tổng step, So sánh, kết quả khớp bảng spec');
  const A9 = [1, 7, 7, 7, 7, 9, 10, 12, 15];
  const rj = function (a) { return resOf(steps(AS, 'jump-search', a, 7)); };
  T.check('J8-I9-dup', rj([7, 7, 7, 7, 7, 7, 7, 7, 7]) === 2 && rj(A9) === 2 && rj([1, 4, 5, 7, 7, 9, 10, 12, 15]) === 3 && resOf(steps(AS, 'interpolation-search', [7, 7, 7, 7, 7], 7)) === 0 &&
    resOf(steps(AS, 'interpolation-search', [1, 3, 3, 3, 3, 7, 9], 3)) === 1 && resOf(steps(AS, 'interpolation-search', [4, 4, 4, 9, 12], 4)) === 0, 'giá trị trùng: Jump 2/2/3, Interp 0/1/0 đúng spec');
}

// Quy tắc J3-J7, I3-I8, I11, T2-T10 và so khớp mô hình tham chiếu + bản kinh điển
function ruleTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('searching');
  const rng = AS.utils.createRng(70023);
  const bad = [];
  let runs = 0;
  const common = function (id, a, x, st, tag) {
    const n = a.length, last = st[st.length - 1], pre = st[st.length - 2];
    const concl = st.filter(function (s) { return s.type === 'found' || s.type === 'notFound'; });
    if (last.type !== 'done' || last.line !== null || st.filter(function (s) { return s.type === 'done'; }).length !== 1) bad.push(tag + 'done');
    if (concl.length !== 1 || concl[0] !== pre) bad.push(tag + 'found/notFound không đúng một và kề done');
    if (n === 0 ? !(st.length === 2 && st[0].type === 'notFound') : !(st[0].type === 'range' && eq(st[0].range, [0, n - 1]) && st[0].line === 1)) bad.push(tag + 'step đầu');
    if (pre.type === 'found') { const c = st[st.length - 3]; if (!(c.type === 'compare' && c.i === pre.i && a[pre.i] === x)) bad.push(tag + 'found không ngay sau compare cùng i'); }
    let prev = null;
    const seen = {};
    st.forEach(function (s) {
      if (['range', 'compare', 'found', 'notFound', 'done'].indexOf(s.type) < 0 || !s.msg || /NaN|Infinity|undefined/.test(s.msg)) bad.push(tag + 'type/msg ' + s.type);
      if (s.type === 'compare' && (s.j !== undefined || s.value !== undefined || s.range !== undefined)) bad.push(tag + 'compare thừa trường');
      if (s.type === 'found' && s.i === undefined) bad.push(tag + 'found thiếu i');
      if (s.type === 'range') {
        if (prev && !(s.range[0] >= prev[0] && s.range[1] <= prev[1] && (s.range[0] > prev[0] || s.range[1] < prev[1]) && s.range[0] <= s.range[1])) bad.push(tag + 'range không thu hẹp thực sự ' + s.range + ' sau ' + prev);
        prev = s.range;
      }
      if (s.type === 'compare') { if (seen[s.i]) bad.push(tag + 'ô ' + s.i + ' so hai lần'); seen[s.i] = 1; }
      if (s.line !== null && !(s.line >= 1 && s.line <= AS.get(id).pseudocode.length)) bad.push(tag + 'line ngoài mã giả');
    });
    const p = AS.createPlayer({ category: cat, steps: st, initialState: cat.initState({ array: a, target: x }) });
    p.seek(p.total);
    const c = cmps(st).length, stats = p.getStats();
    if (stats.comparisons !== c || stats.accesses !== c) bad.push(tag + 'bộ đếm');
    const r = cat.test.verify({ array: a, target: x }, p.getState());
    if (r !== null) bad.push(tag + 'verify: ' + r);
    st.forEach(function (s) { const e = cat.test.validateStep(s, { array: a, target: x }); if (e) bad.push(tag + 'validateStep: ' + e); });
    // tua/lùi nhất quán: về giữa rồi tới cuối giống chạy thẳng
    const q = AS.createPlayer({ category: cat, steps: st, initialState: cat.initState({ array: a, target: x }) });
    q.seek(q.total); q.seek(Math.floor(q.total / 3)); q.seek(q.total);
    if (!eq(q.getState(), p.getState()) || !eq(q.getStats(), stats)) bad.push(tag + 'tua không nhất quán');
    return c;
  };
  const jumpRules = function (a, x, st, tag, c) {
    const n = a.length;
    if (n === 0) return;
    const m = Math.floor(Math.sqrt(n));
    let lo = 0, J = 0, S = 0, r = 0, scanFrom = -1, scanPrev = -1, scanHi = -1;
    st.forEach(function (s, k) {
      if (s.type === 'range' && s.line === 7) lo = s.range[0];
      if (s.type === 'range' && s.line === 9) { r++; scanFrom = s.range[0]; scanPrev = -1; scanHi = s.range[1] + 1; }
      if (s.type === 'compare' && s.line === 4) { J++; if (s.i !== Math.min(lo + m, n) - 1) bad.push(tag + 'J3 i=' + s.i); }
      if (s.type === 'compare' && s.line === 10) {
        S++;
        const want = scanPrev < 0 ? scanFrom : scanPrev + 1;
        if (s.i !== want || s.i >= scanHi) bad.push(tag + 'J5 chỉ số quét ' + s.i);
        scanPrev = s.i;
        const nx = st[k + 1];
        if (nx.type === 'range') bad.push(tag + 'J5 range xen giữa lúc quét');
      }
      if (s.type === 'compare' && s.line === 4) {
        const nx = st[k + 1], v = a[s.i];
        const okNext = v === x ? nx.type === 'found' && nx.line === 5 && nx.i === s.i
          : v < x ? (s.i === n - 1 ? nx.type === 'notFound' && nx.line === 15 : nx.type === 'range' && nx.line === 7 && eq(nx.range, [s.i + 1, n - 1]))
            : (lo === s.i ? nx.type === 'notFound' && nx.line === 14 : nx.type === 'range' && nx.line === 9 && eq(nx.range, [lo, s.i - 1]));
        if (!okNext) bad.push(tag + 'J4 chuyển tiếp sau compare i=' + s.i);
      }
    });
    if (c > Math.floor(n / m) + m - 1) bad.push(tag + 'J7 vượt cận ' + c);
    if (st.length !== 2 * J + S + r + 2) bad.push(tag + 'J7 tổng step ' + st.length + ' ≠ 2J+S+r+2');
  };
  const interpRules = function (a, x, st, tag, c) {
    const n = a.length;
    if (n === 0) return;
    const lines = { compare: [3, 5, 8], found: [3, 5, 9], notFound: [4, 6], range: [1, 11, 13] };
    let lo = 0, hi = n - 1, R = 0;
    st.forEach(function (s, k) {
      if (lines[s.type] && lines[s.type].indexOf(s.line) < 0) bad.push(tag + 'I3 ' + s.type + ' dòng ' + s.line);
      if (s.type === 'range') { if (k > 0) R++; lo = s.range[0]; hi = s.range[1]; }
      if (s.type === 'compare' && s.line === 3 && s.i !== lo) bad.push(tag + 'I5 dòng 3 i≠lo');
      if (s.type === 'compare' && s.line === 5 && (s.i !== hi || hi === lo)) bad.push(tag + 'I5 dòng 5');
      if (s.type === 'compare' && s.line === 8) {
        const pos = lo + Math.floor((x - a[lo]) * (hi - lo) / (a[hi] - a[lo]));
        if (s.i !== pos || !(lo < s.i && s.i < hi)) bad.push(tag + 'I5 pos ' + s.i + ' ≠ ' + pos);
        const nx = st[k + 1], v = a[s.i];
        const ok = v === x ? nx.type === 'found' && nx.line === 9 && nx.i === s.i : v < x ? nx.type === 'range' && nx.line === 11 && eq(nx.range, [s.i + 1, hi]) : nx.type === 'range' && nx.line === 13 && eq(nx.range, [lo, s.i - 1]);
        if (!ok) bad.push(tag + 'I7 chuyển tiếp sau compare dòng 8');
      }
      if (s.type === 'compare' && (s.line === 3 || s.line === 5) && a[s.i] === x) { const nx = st[k + 1]; if (!(nx.type === 'found' && nx.line === s.line && nx.i === s.i)) bad.push(tag + 'I7 found sau compare dòng ' + s.line); }
      if (s.type === 'range' && s.line === 11 && /^pos = /.test(s.msg) && k > 0 && st[k - 1].type === 'compare' && st[k - 1].line === 8) bad.push(tag + 'I6 range H sau compare dòng 8');
    });
    if (c > n || st.length !== c + R + 3 || st.length > 2 * n + 2) bad.push(tag + 'I4/I8 c=' + c + ' R=' + R + ' step=' + st.length);
    // I6: đầu mỗi đoạn (sau range) có compare dòng 3 khi và chỉ khi a[lo] chưa so
    const seenIdx = {};
    st.forEach(function (s, k) {
      if (s.type === 'compare') seenIdx[s.i] = 1;
      if (s.type === 'range') {
        const nx = st[k + 1], l = s.range[0];
        const compared = Object.keys(seenIdx).indexOf(String(l)) >= 0;
        if (nx && nx.type === 'compare' && nx.line === 3 && compared) bad.push(tag + 'I6 so lại a[lo]');
        if (nx && !(nx.type === 'compare' && nx.line === 3) && !compared && nx.type !== 'notFound') bad.push(tag + 'I6 thiếu compare a[lo]');
      }
    });
    // Bản kinh điển: cùng dãy vị trí đoán và cùng kết quả
    const cl = Ref.classicInterp(a, x);
    const g = cl.guesses.slice();
    const lastG = g[g.length - 1];
    if (cl.result >= 0 && lastG && (lastG.pos === lastG.lo || lastG.pos === lastG.hi)) g.pop();
    const mine = [];
    st.forEach(function (s) {
      if (s.type === 'compare' && s.line === 8) mine.push(s.i);
      if (s.type === 'range' && s.line === 11 && /^pos = /.test(s.msg)) mine.push(s.range[0] - 1);
    });
    const res = resOf(st);
    if (!eq(g.map(function (q) { return q.pos; }), mine)) bad.push(tag + 'dãy vị trí đoán khác bản kinh điển: ' + g.map(function (q) { return q.pos; }) + ' vs ' + mine);
    if (res !== cl.result) bad.push(tag + 'kết quả khác bản kinh điển ' + res + ' vs ' + cl.result);
  };
  const ALG = { 'jump-search': [Ref.jump, jumpRules], 'interpolation-search': [Ref.interp, interpRules] };
  const check = function (id, a, x) {
    const st = steps(AS, id, a, x);
    runs++;
    const tag = id + ' ' + JSON.stringify(a.length > 12 ? a.slice(0, 12) : a) + ' x=' + x + ': ';
    const ref = ALG[id][0](a, x);
    if (!eq(st, ref)) { const k = st.findIndex(function (s, q) { return !eq(s, ref[q]); }); bad.push(tag + 'khác mô hình tham chiếu tại #' + k + ': ' + JSON.stringify(st[k]) + ' vs ' + JSON.stringify(ref[k])); return; }
    const c = common(id, a, x, st, tag);
    ALG[id][1](a, x, st, tag, c);
  };
  cat.test.inputs(AS.utils.createRng(5), 100).forEach(function (c) { Object.keys(ALG).forEach(function (id) { check(id, c.input.array, c.input.target); }); });
  const ks = ['uniform', 'skewed', 'duplicates'];
  for (let k = 0; k < 600; k++) {
    let a;
    if (k % 2) { a = cat.createInput({ size: AS.utils.randomInt(rng, 5, 200), kind: ks[k % 3] }, rng); } else {
      const n = AS.utils.randomInt(rng, 0, 60); a = [];
      for (let i = 0; i < n; i++) a.push(AS.utils.randomInt(rng, 0, k % 3 === 0 ? 12 : 999));
      a.sort(function (p, q) { return p - q; });
    }
    const x = k % 4 === 0 && a.length ? a[AS.utils.randomInt(rng, 0, a.length - 1)] : k % 4 === 1 ? cat.pickTarget(a, 'absent', rng) : AS.utils.randomInt(rng, 0, 999);
    Object.keys(ALG).forEach(function (id) { check(id, a, x); });
  }
  T.check('J3-J7-I3-I8-T2-T10', bad.length === 0, bad.slice(0, 5).join(' | ') || runs + ' lượt chạy (test.inputs + 600 ngẫu nhiên, gồm n=200): khớp mô hình tham chiếu độc lập từng step (kể cả msg); quy tắc J3-J7, I3-I8, I11 (không NaN/Infinity), T2-T10; Interp cùng dãy vị trí đoán và kết quả với bản kinh điển');
  // n = 200: cận cứng
  const big = []; for (let i = 0; i < 200; i++) big.push(i * 4);
  let wj = 0, wi = 0;
  for (let x = -1; x <= 800; x++) { wj = Math.max(wj, cmps(steps(AS, 'jump-search', big, x)).length); wi = Math.max(wi, cmps(steps(AS, 'interpolation-search', big, x)).length); }
  const skew = []; for (let i = 0; i < 199; i++) skew.push(i + 1); skew.push(999);
  const wsk = Math.max.apply(null, [198, 199].map(function (x) { return cmps(steps(AS, 'interpolation-search', skew, x)).length; }));
  T.check('J7-I4-200', wj <= 27 && wj === 27 && steps(AS, 'jump-search', big, 53).length <= 44 && wi <= 200 && wsk > 30,
    'n=200: Jump số compare tối đa=' + wj + ' (≤ 27); Interp đều tối đa=' + wi + ', lệch (dày trái, ô cuối 999) tối đa=' + wsk + ' (≤ 200, cho thấy ca xấu O(n))');
  // T7: không sửa input, tất định
  const a0 = [1, 3, 3, 3, 9, 11, 12]; const snap = JSON.stringify(a0);
  const ok7 = Object.keys(ALG).every(function (id) {
    const inp = { array: a0, target: 3 };
    const g = AS.get(id).run(inp); const o = []; for (let r = g.next(); !r.done; r = g.next()) o.push(r.value);
    return JSON.stringify(a0) === snap && inp.target === 3 && eq(steps(AS, id, a0, 3), o);
  });
  T.check('T7-new', ok7, 'run không sửa input.array/target; hai lần chạy cho chuỗi giống nhau');
}

module.exports = { metaTests, exampleTests, ruleTests };
