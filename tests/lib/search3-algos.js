'use strict';
/* Kiểm thử Exponential và Ternary Search (spec v0.8.0: E1-E10, R1-R10, T1-T12 phần logic).
   Gọi từ tests/run-selftest.js nhóm search. Mô hình tham chiếu: search3-ref.js; dữ liệu spec: search3-data.js. */
const H = require('./harness');
const Ref = require('./search3-ref');
const D = require('./search3-data');

const eq = H.eq;
const EP = ['bound ← 1', 'nếu a[0] = x: trả về 0', 'nếu a[0] > x: trả về −1', 'trong khi bound < n và a[bound] < x:', '  bound ← 2 · bound', 'nếu bound < n và a[bound] = x: trả về bound',
  'lo ← ⌊bound / 2⌋ + 1; hi ← min(bound, n) − 1', 'trong khi lo ≤ hi:', '  mid ← ⌊(lo + hi) / 2⌋', '  nếu a[mid] = x: trả về mid', '  ngược lại nếu a[mid] < x:', '    lo ← mid + 1', '  ngược lại:', '    hi ← mid − 1', 'trả về −1'];
const TP = ['lo ← 0; hi ← n − 1', 'trong khi lo ≤ hi:', '  d ← ⌊(hi − lo) / 3⌋; mid1 ← lo + d; mid2 ← hi − d', '  nếu a[mid1] = x:', '    trả về mid1', '  ngược lại nếu a[mid1] > x:', '    hi ← mid1 − 1',
  '  ngược lại nếu mid1 = mid2: lo ← mid1 + 1', '  ngược lại nếu a[mid2] = x:', '    trả về mid2', '  ngược lại nếu a[mid2] < x:', '    lo ← mid2 + 1', '  ngược lại:', '    lo ← mid1 + 1; hi ← mid2 − 1', 'trả về −1'];
const ED = 'Chỉ dùng được trên mảng đã sắp xếp. Xét lần lượt a[1], a[2], a[4], a[8], … (nhân đôi vị trí) cho tới khi gặp phần tử không nhỏ hơn x hoặc vượt cuối mảng, rồi tìm nhị phân trong đoạn giữa hai lần nhảy cuối. Số lần so sánh cỡ O(log i) với i là vị trí của x, nên rất nhanh khi x nằm gần đầu mảng.';
const TD = 'Chỉ dùng được trên mảng đã sắp xếp. Hai điểm mid1, mid2 chia vùng đang xét thành ba đoạn: so x với a[mid1] trước, rồi nếu cần với a[mid2], để giữ lại đúng một đoạn. Mỗi vòng loại khoảng 2/3 vùng nhưng tốn tới 2 lần so sánh, nên số lần so sánh xấu nhất (khoảng 2·log₃ n ≈ 1,26·log₂ n, tức 10 lần với 200 phần tử) nhiều hơn Binary Search (8 lần).';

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
  const e = AS.get('exponential-search'), t = AS.get('ternary-search');
  const cx = { best: 'O(1)', avg: 'O(log n)', worst: 'O(log n)', space: 'O(1)' };
  T.check('E1-E10-meta', !!e && e.category === 'searching' && e.name === 'Exponential Search' && eq(e.pseudocode, EP) && e.pseudocode.length === 15 && eq(e.complexity, cx) &&
    e.requiresSorted === true && e.description === ED && e.stable === undefined && e.inPlace === undefined, 'Exponential: metadata, 15 dòng mã giả, description nguyên văn spec; không có stable/inPlace');
  T.check('R1', !!t && t.category === 'searching' && t.name === 'Ternary Search' && eq(t.pseudocode, TP) && t.pseudocode.length === 15 && eq(t.complexity, cx) &&
    t.requiresSorted === true && t.description === TD && t.stable === undefined && t.inPlace === undefined, 'Ternary: metadata, 15 dòng mã giả (dòng 8 một dòng), description nguyên văn spec; không có stable/inPlace');
}

// Ví dụ chạy tay (nguyên văn từng step) và bảng ca biên
function exampleTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('searching');
  const run = function (id, a, x) {
    const st = steps(AS, id, a, x);
    const p = AS.createPlayer({ category: cat, steps: st, initialState: cat.initState({ array: a, target: x }) });
    p.seek(p.total);
    return { st: st, stats: p.getStats(), state: p.getState() };
  };
  const checkedOf = function (s) { return s.checked.map(function (c, i) { return c ? i : -1; }).filter(function (v) { return v >= 0; }); };
  const bad = [];
  [['exponential-search', D.E_EX], ['ternary-search', D.R_EX]].forEach(function (g) {
    g[1].forEach(function (ex) {
      const r = run(g[0], ex[1], ex[2]);
      const want = ex[4].map(function (e) { return e[0] + ':' + e[1] + ':' + e[2]; });
      const got = r.st.map(function (s) { return s.type + ':' + s.line + ':' + (s.i === undefined ? '' : 'i' + s.i) + (s.range ? 'r' + s.range : ''); });
      if (!eq(want, got)) bad.push(ex[0] + ' chuỗi step: ' + got.join(','));
      ex[4].forEach(function (e, k) { if (r.st[k] && r.st[k].msg !== e[3]) bad.push(ex[0] + ' msg #' + (k + 1) + ': "' + r.st[k].msg + '"'); });
      if (r.st.length !== ex[4].length || r.stats.comparisons !== ex[3] || r.stats.accesses !== ex[3]) bad.push(ex[0] + ' tổng=' + r.st.length + ' cmp=' + r.stats.comparisons + ' acc=' + r.stats.accesses);
    });
  });
  const eA = run('exponential-search', D.A14, 41), eB = run('exponential-search', D.A14, 85);
  if (eA.state.result !== 7 || eB.state.result !== -1 || !eq(checkedOf(eA.state), [0, 1, 2, 4, 6, 7, 8]) || !eq(checkedOf(eB.state), [0, 1, 2, 4, 8, 11, 12, 13])) bad.push('Exp A/B result/checked: ' + checkedOf(eA.state) + ' | ' + checkedOf(eB.state));
  T.check('E9-R10-examples', bad.length === 0, bad.slice(0, 4).join(' | ') || '4 ví dụ tay (Exp A 15 step/7 so sánh, B 17/8; Ter A 8/4, B 9/4): từng step (type, line, i/range, msg), tổng step, So sánh = Truy cập, result, checked (Exp) khớp spec');
  const eb = [];
  [['exponential-search', D.E_EDGE], ['ternary-search', D.R_EDGE]].forEach(function (g) {
    g[1].forEach(function (c) {
      const r = run(g[0], c[1], c[2]);
      const got = r.st.map(sg), want = expand(c[1].length, c[3]);
      if (!eq(got, want) || want.length !== c[4] || r.st.length !== c[4] || r.stats.comparisons !== c[5] || r.stats.accesses !== c[5] || r.state.result !== c[6])
        eb.push(g[0] + ' ' + c[0] + ': ' + got.join(',') + ' step=' + r.st.length + ' cmp=' + r.stats.comparisons + ' res=' + r.state.result);
    });
  });
  T.check('E9-R10-edge', eb.length === 0, eb.slice(0, 3).join(' | ') || (D.E_EDGE.length + D.R_EDGE.length) + ' ca biên (Exp ' + D.E_EDGE.length + ', Ter ' + D.R_EDGE.length + '): chuỗi step, tổng step, So sánh, kết quả khớp bảng spec');
  const re = function (a, x) { return resOf(steps(AS, 'exponential-search', a, x)); };
  const rt = function (a, x) { return resOf(steps(AS, 'ternary-search', a, x)); };
  T.check('E4-R8-dup', re([7, 7, 7, 7, 7], 7) === 0 && re([1, 4, 4, 4, 4, 4, 9, 12], 4) === 1 && re([1, 2, 3, 6, 6, 6, 6, 9], 6) === 4 &&
    rt([5, 5, 5, 5, 5], 5) === 1 && rt([1, 2, 3, 4, 7, 7, 7, 7, 9, 9], 7) === 6, 'giá trị trùng: Exp 0/1/4, Ter 1/6 đúng spec (ô đầu tiên trúng theo thứ tự so)');
}

// Quy tắc E2-E8, R2-R9, T2-T10 và so khớp mô hình tham chiếu
function ruleTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('searching');
  const rng = AS.utils.createRng(80023);
  const bad = [];
  let runs = 0;
  const common = function (id, a, x, st, tag) {
    const n = a.length, last = st[st.length - 1], pre = st[st.length - 2];
    const concl = st.filter(function (s) { return s.type === 'found' || s.type === 'notFound'; });
    if (last.type !== 'done' || last.line !== null || st.filter(function (s) { return s.type === 'done'; }).length !== 1) bad.push(tag + 'done');
    if (concl.length !== 1 || concl[0] !== pre) bad.push(tag + 'found/notFound không đúng một và kề done');
    if (n === 0 ? !(st.length === 2 && st[0].type === 'notFound' && st[0].line === 15) : !(st[0].type === 'range' && eq(st[0].range, [0, n - 1]) && st[0].line === 1)) bad.push(tag + 'step đầu');
    if (pre.type === 'found') { const c = st[st.length - 3]; if (!(c.type === 'compare' && c.i === pre.i && a[pre.i] === x)) bad.push(tag + 'found không ngay sau compare cùng i'); }
    let prev = null;
    const seen = {};
    st.forEach(function (s) {
      if (['range', 'compare', 'found', 'notFound', 'done'].indexOf(s.type) < 0 || !s.msg || /NaN|Infinity|undefined/.test(s.msg)) bad.push(tag + 'type/msg ' + s.type);
      if (s.type === 'compare' && (s.j !== undefined || s.value !== undefined || s.range !== undefined)) bad.push(tag + 'compare thừa trường');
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
    const q = AS.createPlayer({ category: cat, steps: st, initialState: cat.initState({ array: a, target: x }) });
    q.seek(q.total); q.seek(Math.floor(q.total / 3)); q.seek(q.total);
    if (!eq(q.getState(), p.getState()) || !eq(q.getStats(), stats)) bad.push(tag + 'tua không nhất quán');
    return c;
  };
  const expRules = function (a, x, st, tag, c) {
    const n = a.length;
    if (n === 0) return;
    const c0 = st[1];
    if (!(c0.type === 'compare' && c0.i === 0 && c0.line === 2)) bad.push(tag + 'E2 compare đầu');
    if (a[0] === x && !(st[2].type === 'found' && st[2].line === 2 && st[2].i === 0)) bad.push(tag + 'E2 found a[0]');
    if (a[0] > x && !(st[2].type === 'notFound' && st[2].line === 3)) bad.push(tag + 'E2 notFound dòng 3');
    // E3: compare dòng 4 có i = 1, 2, 4, ... đều < n; mọi cái trừ cái cuối có a[i] < x
    const d4 = cmps(st).filter(function (s) { return s.line === 4; });
    d4.forEach(function (s, k) { if (s.i !== Math.pow(2, k) || s.i >= n) bad.push(tag + 'E3 i=' + s.i); if (k < d4.length - 1 && !(a[s.i] < x)) bad.push(tag + 'E3 a[i] ≥ x ở giữa'); });
    let lo = -1, hi = -1;
    st.forEach(function (s, k) {
      if (s.type === 'range') { lo = s.range[0]; hi = s.range[1]; }
      const nx = st[k + 1];
      if (s.type === 'compare' && s.line === 10) {
        if (!(lo <= s.i && s.i <= hi && s.i === Math.floor((lo + hi) / 2))) bad.push(tag + 'E4 compare dòng 10 ngoài/không phải mid của vùng [' + lo + ',' + hi + '] i=' + s.i);
        if (a[s.i] === x && !(nx.type === 'found' && nx.line === 10 && nx.i === s.i)) bad.push(tag + 'E6 found dòng 10');
      }
      if (s.type === 'compare' && s.line === 4) {
        const b = s.i, v = a[b];
        if (v === x && !(nx.type === 'found' && nx.line === 6 && nx.i === b)) bad.push(tag + 'E6 found dòng 6');
        if (v < x) {
          const should = b + 1 <= n - 1;
          const tailOk = nx.type === 'range' && /; bound ≥ n nên dừng nhân đôi, tìm nhị phân trong vùng này$/.test(nx.msg) === (2 * b >= n);
          if (should ? !(nx.type === 'range' && nx.line === 5 && eq(nx.range, [b + 1, n - 1]) && tailOk) : nx.type === 'range') bad.push(tag + 'E5 range dòng 5 sau b=' + b);
        }
        if (v > x) {
          const l = (b >> 1) + 1, h = b - 1;
          if (l <= h ? !(nx.type === 'range' && nx.line === 7 && eq(nx.range, [l, h])) : nx.type !== 'notFound') bad.push(tag + 'E5 range dòng 7 sau b=' + b);
        }
      }
      if (s.type === 'range' && ![1, 5, 7, 12, 14].includes(s.line)) bad.push(tag + 'range dòng lạ ' + s.line);
    });
    // E7: tổng step
    const want = c === 1 ? 4 : 2 * c + 1;
    if (st.length !== want) bad.push(tag + 'E7 step ' + st.length + ' ≠ ' + want);
    if (c > Ref.expCmax(n)) bad.push(tag + 'E8 c=' + c + ' > ' + Ref.expCmax(n));
  };
  const terRules = function (a, x, st, tag, c) {
    const n = a.length;
    if (n === 0) return;
    let lo = 0, hi = n - 1, R = 0, blocks = [], last1 = -1;
    st.forEach(function (s, k) {
      const nx = st[k + 1];
      if (s.type === 'range') { lo = s.range[0]; hi = s.range[1]; R++; blocks.push(0); if (![1, 7, 12, 14].includes(s.line)) bad.push(tag + 'R5 range dòng ' + s.line); }
      if (s.type !== 'compare') return;
      blocks[blocks.length - 1]++;
      const d = Math.floor((hi - lo) / 3), m1 = lo + d, m2 = hi - d;
      if (s.line === 4) {
        last1 = s.i;
        if (s.i !== m1) bad.push(tag + 'R2 mid1 ' + s.i + ' ≠ ' + m1);
        const v = a[s.i];
        if (v < x && m1 !== m2 && !(nx.type === 'compare' && nx.line === 9)) bad.push(tag + 'R3 thiếu compare dòng 9');
        if (v >= x && nx.type === 'compare' && nx.line === 9) bad.push(tag + 'R3 compare dòng 9 sau a[mid1] ≥ x');
        if (v < x && m1 === m2 && nx.type === 'compare') bad.push(tag + 'R3 so mid2 khi vùng 1 phần tử');
        if (v === x && !(nx.type === 'found' && nx.line === 5 && nx.i === s.i)) bad.push(tag + 'R6 found dòng 5');
        if (v > x) { const ok = lo <= m1 - 1 ? nx.type === 'range' && nx.line === 7 && eq(nx.range, [lo, m1 - 1]) : nx.type === 'notFound'; if (!ok) bad.push(tag + 'R5 dòng 7'); }
      } else if (s.line === 9) {
        if (s.i !== m2 || !(last1 < s.i && a[last1] < x)) bad.push(tag + 'R2 mid2 ' + s.i);
        const w = a[s.i];
        if (w === x && !(nx.type === 'found' && nx.line === 10 && nx.i === s.i)) bad.push(tag + 'R6 found dòng 10');
        if (w < x) { const ok = m2 + 1 <= hi ? nx.type === 'range' && nx.line === 12 && eq(nx.range, [m2 + 1, hi]) : nx.type === 'notFound'; if (!ok) bad.push(tag + 'R5 dòng 12'); }
        if (w > x) { const ok = m1 + 1 <= m2 - 1 ? nx.type === 'range' && nx.line === 14 && eq(nx.range, [m1 + 1, m2 - 1]) : nx.type === 'notFound'; if (!ok) bad.push(tag + 'R5 dòng 14'); }
      } else bad.push(tag + 'compare dòng ' + s.line);
      if (s.i < lo || s.i > hi) bad.push(tag + 'R4 compare ngoài vùng');
    });
    if (st.length !== R + c + 2) bad.push(tag + 'R7 step ' + st.length + ' ≠ R+C+2 = ' + (R + c + 2));
    if (!blocks.every(function (b) { return b === 1 || b === 2; })) bad.push(tag + 'R7 khối có ' + blocks + ' compare');
    if (c > Ref.ternaryCmax(n)) bad.push(tag + 'R7 c=' + c + ' > Cmax ' + Ref.ternaryCmax(n));
  };
  const ALG = { 'exponential-search': [Ref.exponential, expRules], 'ternary-search': [Ref.ternary, terRules] };
  const check = function (id, a, x) {
    const st = steps(AS, id, a, x);
    runs++;
    const tag = id + ' ' + JSON.stringify(a.length > 12 ? a.slice(0, 12) : a) + ' x=' + x + ': ';
    const ref = ALG[id][0](a, x);
    if (!eq(st, ref)) { const k = st.findIndex(function (s, q) { return !eq(s, ref[q]); }); bad.push(tag + 'khác mô hình tham chiếu tại #' + k + ': ' + JSON.stringify(st[k]) + ' vs ' + JSON.stringify(ref[k])); return; }
    ALG[id][1](a, x, st, tag, common(id, a, x, st, tag));
  };
  cat.test.inputs(AS.utils.createRng(5), 100).forEach(function (c) { Object.keys(ALG).forEach(function (id) { check(id, c.input.array, c.input.target); }); });
  const ks = ['uniform', 'skewed', 'duplicates'];
  for (let k = 0; k < 800; k++) {
    let a;
    if (k % 2) { a = cat.createInput({ size: AS.utils.randomInt(rng, 5, 200), kind: ks[k % 3] }, rng); } else {
      const n = AS.utils.randomInt(rng, 0, 60); a = [];
      for (let i = 0; i < n; i++) a.push(AS.utils.randomInt(rng, 0, k % 3 === 0 ? 12 : 999));
      a.sort(function (p, q) { return p - q; });
    }
    const x = k % 4 === 0 && a.length ? a[AS.utils.randomInt(rng, 0, a.length - 1)] : k % 4 === 1 ? cat.pickTarget(a, 'absent', rng) : AS.utils.randomInt(rng, 0, 999);
    Object.keys(ALG).forEach(function (id) { check(id, a, x); });
  }
  // Vét cạn mọi x trên các mảng tăng ngặt nhỏ: Exponential và Ternary khớp tham chiếu + quy tắc
  for (let n = 1; n <= 40; n++) {
    const a = []; for (let i = 0; i < n; i++) a.push(i * 3 + 2);
    for (let x = 0; x <= 3 * n + 3; x++) Object.keys(ALG).forEach(function (id) { check(id, a, x); });
  }
  T.check('E2-E8-R2-R9-T2-T10', bad.length === 0, bad.slice(0, 5).join(' | ') || runs + ' lượt chạy (test.inputs + 800 ngẫu nhiên + vét cạn n≤40): khớp mô hình tham chiếu độc lập từng step (kể cả msg); quy tắc E2-E8, R2-R9; mỗi ô compare một lần; bộ đếm, verify, validateStep, tua nhất quán');
  // Cận cứng và bảng đối chiếu Ternary/Binary
  const tb = [], inc = function (n) { const o = []; for (let i = 0; i < n; i++) o.push(i * 2 + 1); return o; };
  const maxC = function (id, n) { const a = inc(n); let m = 0; for (let x = 0; x <= 2 * n + 1; x++) m = Math.max(m, cmps(steps(AS, id, a, x)).length); return m; };
  const TABLE = [[1, 1], [2, 2], [3, 3], [5, 3], [6, 4], [8, 4], [9, 5], [17, 5], [18, 6], [26, 6], [27, 7], [53, 7], [54, 8], [80, 8], [81, 9], [161, 9], [162, 10], [200, 10]];
  let achieved = 0;
  TABLE.forEach(function (p) {
    const mt = maxC('ternary-search', p[0]), mb = maxC('binary-search', p[0]), bf = Math.floor(Math.log2(p[0])) + 1;
    if (Ref.ternaryClosed(p[0]) !== p[1] || Ref.ternaryCmax(p[0]) !== p[1]) tb.push('bảng Cmax n=' + p[0]);
    if (mt > p[1]) tb.push('Ter n=' + p[0] + ' max=' + mt + ' > ' + p[1]); else if (mt === p[1]) achieved++;
    if (mb !== bf) tb.push('Bin n=' + p[0] + ' max=' + mb + ' ≠ ' + bf);
  });
  let wexp = 0;
  for (let n = 1; n <= 200; n++) { const m = n <= 60 || n % 7 === 0 || n === 200 ? maxC('exponential-search', n) : 0; if (m > Ref.expCmax(n)) tb.push('Exp n=' + n + ' max=' + m); wexp = Math.max(wexp, m); }
  const big = inc(200), stBig = steps(AS, 'ternary-search', big, big[110]);
  const ranges = stBig.filter(function (s) { return s.type === 'range'; }).map(function (s) { return s.range.join('-') + '@' + s.line; }).join(',');
  if (ranges !== '0-199@1,67-132@14,89-110@14,104-110@12,109-110@12' || resOf(stBig) !== 110) tb.push('ví dụ cận 200: ' + ranges);
  T.check('R7-bound-table', tb.length === 0 && achieved === TABLE.length, tb.slice(0, 4).join(' | ') || 'Cmax Ternary theo bảng spec §5 (dạng đóng = đệ quy = bảng; chạm cận ở ' + achieved + '/' + TABLE.length + ' mốc n), Binary ⌊log₂ n⌋+1 (n=200: 8 so với Ternary 10); Exp ≤ 2·⌊log₂(n−1)⌋+2 với n=1..200 (n=200 tối đa ' + wexp + '); ví dụ x=a[110] đi đúng các vùng 0-199 → 67-132 → 89-110 → 104-110 → 109-110');
  // T7: không sửa input, tất định
  const a0 = [1, 3, 3, 3, 9, 11, 12]; const snap = JSON.stringify(a0);
  const ok7 = Object.keys(ALG).every(function (id) {
    const inp = { array: a0, target: 3 };
    const g = AS.get(id).run(inp); const o = []; for (let r = g.next(); !r.done; r = g.next()) o.push(r.value);
    return JSON.stringify(a0) === snap && inp.target === 3 && eq(steps(AS, id, a0, 3), o);
  });
  T.check('T7-v080', ok7, 'run không sửa input.array/target; hai lần chạy cho chuỗi giống nhau');
}

module.exports = { metaTests, exampleTests, ruleTests };
