'use strict';
/* Kiểm thử Merge Sort và Heap Sort (spec v0.4.0: M1-M9, H1-H11, C1-C11). Chữ ký step theo H.sig, set kèm "=value". */
const H = require('./harness');
const E = require('./batch2-expected');
const X = require('./expected');

const sigv = function (s) { return H.sig(s) + (s.type === 'set' ? '=' + s.value : ''); };
const run = function (AS, id, input) { return AS.utils.collectSteps(AS.get(id), input); };
const finalStats = function (AS, id, input) {
  const cat = AS.getCategory('sorting');
  return AS.createPlayer({ category: cat, steps: run(AS, id, input).steps, initialState: cat.initState(input) }).getFinalStats();
};
const typeCount = function (steps, t) { return steps.filter(function (s) { return s.type === t; }).length; };
const isSorted = function (a, lo, hi) { for (let i = lo + 1; i <= hi; i++) if (a[i - 1] > a[i]) return false; return true; };

// Bộ đầu vào chung cho kiểm bất biến
function inputs(AS) {
  const rng = AS.utils.createRng(4242);
  const list = [[], [7], [1, 2], [2, 1], [2, 1, 2, 1], X.rep(3, 9), X.asc(15), X.desc(15), [5, 2, 4, 1, 3], [4, 1, 3, 5, 2]];
  for (let c = 0; c < 300; c++) {
    const a = [];
    const len = AS.utils.randomInt(rng, 2, 30);
    for (let i = 0; i < len; i++) a.push(AS.utils.randomInt(rng, 0, 4));
    list.push(a);
  }
  for (let c = 0; c < 120; c++) {
    const len = AS.utils.randomInt(rng, 0, 70);
    const lim = c % 3 === 0 ? 4 : 999;
    const a = [];
    for (let i = 0; i < len; i++) a.push(AS.utils.randomInt(rng, 0, lim));
    list.push(a);
  }
  return list;
}

// M1 / H1 / H11 (một phần): metadata, mô tả, mã giả nguyên văn
function registerTests(T, env) {
  const AS = env.AS;
  E.NEW_IDS.forEach(function (id) {
    const a = AS.get(id);
    const m = E.META[id];
    const bad = [];
    if (a.name !== m.name || a.category !== 'sorting') bad.push('name/category=' + a.name + '/' + a.category);
    if (!H.eq(a.complexity, m.c)) bad.push('complexity=' + JSON.stringify(a.complexity));
    if (a.stable !== m.stable || a.inPlace !== m.inPlace) bad.push('stable/inPlace=' + a.stable + '/' + a.inPlace);
    if (a.description !== m.desc) bad.push('description lệch spec');
    if (!H.eq(Array.from(a.pseudocode), m.pseudo) || a.pseudocode.length !== m.lines) bad.push('pseudocode lệch (' + a.pseudocode.length + ' dòng)');
    T.check(id === 'merge-sort' ? 'M1' : 'H1', bad.length === 0, bad.join('; ') || id + ': name/complexity/stable/inPlace/description/pseudocode(' + m.lines + ' dòng) nguyên văn');
  });
  const ids = AS.listByCategory('sorting').map(function (a) { return a.id; });
  const iM = ids.indexOf('merge-sort');
  T.check('H11a', iM >= 6 && ids[iM + 1] === 'heap-sort', 'merge-sort rồi heap-sort liền nhau, đứng sau 6 thuật toán đợt 1: ' + ids.join());
}

// M7 / H9 / H10 (ví dụ tay)
function exampleTests(T, env) {
  const AS = env.AS;
  const ms = run(AS, 'merge-sort', E.MERGE_INPUT).steps;
  const got = ms.map(sigv);
  const d = [];
  if (!H.eq(got, E.MERGE_STEPS)) d.push('chữ ký: ' + got.join(' ') + ' != ' + E.MERGE_STEPS.join(' '));
  Object.keys(E.MERGE_MSGS).forEach(function (k) { if (ms[k - 1].msg !== E.MERGE_MSGS[k]) d.push('msg #' + k + ': "' + ms[k - 1].msg + '"'); });
  const c = { range: typeCount(ms, 'range'), compare: typeCount(ms, 'compare'), set: typeCount(ms, 'set'), markSorted: typeCount(ms, 'markSorted'), done: typeCount(ms, 'done') };
  if (!H.eq(c, { range: 8, compare: 7, set: 9, markSorted: 1, done: 1 })) d.push('số step theo type ' + JSON.stringify(c));
  const st = finalStats(AS, 'merge-sort', E.MERGE_INPUT);
  ['comparisons', 'swaps', 'writes', 'accesses'].forEach(function (k) { if (st[k] !== E.MERGE_FINAL[k]) d.push(k + '=' + st[k]); });
  T.check('M7', d.length === 0, d.join(' | ') || 'Merge [5,2,4,1,3]: 26 step khớp #1-#26 (chữ ký, gồm markSorted line 14; 10 msg), 8/7/9/1/1, bộ đếm 7/0/9/23');

  regressionTests(T, env);

  const hs = run(AS, 'heap-sort', E.HEAP_INPUT).steps;
  const d2 = [];
  Object.keys(E.HEAP_SIGS).forEach(function (k) { if (sigv(hs[k - 1]) !== E.HEAP_SIGS[k]) d2.push('#' + k + ' ' + sigv(hs[k - 1]) + ' != ' + E.HEAP_SIGS[k]); });
  Object.keys(E.HEAP_MSGS).forEach(function (k) { if (hs[k - 1].msg !== E.HEAP_MSGS[k]) d2.push('msg #' + k + ': "' + hs[k - 1].msg + '"'); });
  if (hs.length !== 32) d2.push('tổng ' + hs.length);
  const c2 = { compare: typeCount(hs, 'compare'), swap: typeCount(hs, 'swap'), markSorted: typeCount(hs, 'markSorted'), range: typeCount(hs, 'range'), done: typeCount(hs, 'done') };
  if (!H.eq(c2, { compare: 12, swap: 9, markSorted: 5, range: 5, done: 1 })) d2.push('số step theo type ' + JSON.stringify(c2));
  // Mốc: sau step 9 heap là [5,4,3,1,2]
  const arr = E.HEAP_INPUT.slice();
  hs.slice(0, 9).forEach(function (s) { if (s.type === 'swap') { const t = arr[s.i]; arr[s.i] = arr[s.j]; arr[s.j] = t; } });
  if (!H.eq(arr, [5, 4, 3, 1, 2])) d2.push('mảng sau step 9 = ' + arr);
  const st2 = finalStats(AS, 'heap-sort', E.HEAP_INPUT);
  ['comparisons', 'swaps', 'writes', 'accesses'].forEach(function (k) { if (st2[k] !== E.HEAP_FINAL[k]) d2.push(k + '=' + st2[k]); });
  T.check('H9-H10a', d2.length === 0, d2.join(' | ') || 'Heap [4,1,3,5,2]: 32 step; 13 mốc chữ ký + 6 msg khớp; 12/9/5/5/1; heap sau step 9 = [5,4,3,1,2]; bộ đếm 12/9/18/60');
}

// M8 / H10b (ca biên): tổng step, bộ đếm
function edgeTests(T, env) {
  const AS = env.AS;
  const dm = [];
  E.MERGE_EDGES.forEach(function (e) {
    const steps = run(AS, 'merge-sort', e[1]).steps;
    const st = finalStats(AS, 'merge-sort', e[1]);
    const n = e[1].length;
    const formula = n >= 1 ? 2 * (n - 1) + e[3] + e[4] + 2 : 1;
    const got = [steps.length, typeCount(steps, 'compare'), typeCount(steps, 'set'), st.comparisons, st.swaps, st.writes, st.accesses];
    if (!H.eq(got, [e[2], e[3], e[4], e[5], e[6], e[7], e[8]]) || formula !== e[2]) dm.push(e[0] + ': got ' + got + ' exp ' + e.slice(2));
  });
  T.check('M8a', dm.length === 0, dm.join(' | ') || E.MERGE_EDGES.length + ' dòng bảng §6 Merge khớp (tổng step, C, S, bộ đếm) và công thức 2(n-1)+C+S+2');
  // 200 phần tử: 0 set cho đã sắp xếp và toàn trùng; C = tổng |L| (tự tính độc lập)
  const sumL = function (lo, hi) { if (lo >= hi) return 0; const mid = Math.floor((lo + hi) / 2); return (mid - lo + 1) + sumL(lo, mid) + sumL(mid + 1, hi); };
  const d2 = [];
  [['1..200', X.asc(200)], ['[5]x200', X.rep(5, 200)]].forEach(function (p) {
    const s = run(AS, 'merge-sort', p[1]).steps;
    if (typeCount(s, 'set') !== 0 || typeCount(s, 'compare') !== sumL(0, 199)) d2.push(p[0] + ' set=' + typeCount(s, 'set') + ' compare=' + typeCount(s, 'compare') + ' exp ' + sumL(0, 199));
  });
  T.check('M8b', d2.length === 0, d2.join(' | ') || 'n=200 đã sắp xếp / toàn trùng: 0 set, C = tổng |L| = ' + sumL(0, 199));
  const dh = [];
  E.HEAP_EDGES.forEach(function (e) {
    const steps = run(AS, 'heap-sort', e[1]).steps;
    const st = finalStats(AS, 'heap-sort', e[1]);
    const got = [steps.length, st.comparisons, st.swaps, st.writes, st.accesses];
    if (!H.eq(got, [e[2], e[3], e[4], e[5], e[6]])) dh.push(e[0] + ': got ' + got + ' exp ' + e.slice(2));
  });
  T.check('H10b', dh.length === 0, dh.join(' | ') || E.HEAP_EDGES.length + ' dòng bảng §6 Heap khớp (tổng step, so sánh, hoán đổi, ghi, truy cập)');
  const dr = [];
  for (let n = 2; n <= 40; n++) { const s = run(AS, 'heap-sort', X.desc(n)).steps; if (typeCount(s, 'range') !== n) dr.push('n=' + n + ' range=' + typeCount(s, 'range')); }
  for (let n = 0; n <= 1; n++) if (typeCount(run(AS, 'heap-sort', X.asc(n)).steps, 'range') !== 0) dr.push('n=' + n + ' có range');
  T.check('H-range', dr.length === 0, dr.join('; ') || 'số range = n khi n ≥ 2, 0 khi n ≤ 1 (n = 0..40)');
  // C10: 200 phần tử, không lỗi, đủ điều kiện sắp xếp
  const d10 = [];
  E.NEW_IDS.forEach(function (id) {
    [['200..1', X.desc(200)], ['[5]x200', X.rep(5, 200)]].forEach(function (p) {
      const r = run(AS, id, p[1]);
      if (r.error) d10.push(id + ' ' + p[0] + ' error=' + r.error);
      else if (r.steps.length > 200000) d10.push(id + ' ' + p[0] + ' ' + r.steps.length + ' step');
    });
  });
  T.check('C10', d10.length === 0, d10.join('; ') || 'Merge, Heap chạy được 200..1 và [5]x200 không lỗi, dưới 200000 step');
}

// Replay mảng, kiểm bất bình chung C2-C6 cho cả hai thuật toán + bất biến riêng M2-M6, H2-H8
function commonTests(T, env) {
  const AS = env.AS;
  const bad = [];
  const list = inputs(AS);
  E.NEW_IDS.forEach(function (id) {
    const len = E.META[id].lines;
    list.forEach(function (inp) {
      const orig = JSON.stringify(inp);
      const steps = run(AS, id, inp).steps;
      const seen = {};
      const sorted = inp.slice().sort(function (a, b) { return a - b; });
      steps.forEach(function (s, k) {
        if (['compare', 'swap', 'set', 'pivot', 'markSorted', 'range', 'done'].indexOf(s.type) < 0) bad.push(id + ' type ' + s.type);
        if (s.type === 'done' ? s.line !== null : !(Number.isInteger(s.line) && s.line >= 1 && s.line <= len)) bad.push(id + ' line ' + JSON.stringify(s));
        if (typeof s.msg !== 'string' || !s.msg) bad.push(id + ' msg rỗng #' + (k + 1));
        if (s.type === 'swap' && s.i === s.j) bad.push(id + ' swap i=j');
        if (s.type === 'set' && s.j !== undefined) bad.push(id + ' set có j');
        if (s.type === 'markSorted') {
          const lo = s.range ? s.range[0] : s.i;
          const hi = s.range ? s.range[1] : s.i;
          if (lo > hi) bad.push(id + ' markSorted rỗng');
          for (let q = lo; q <= hi; q++) { seen[q] = (seen[q] || 0) + 1; }
        }
      });
      for (let q = 0; q < inp.length; q++) if (seen[q] !== 1) { bad.push(id + ' markSorted ' + q + ' x' + (seen[q] || 0) + ' input=' + inp.length); break; }
      if (steps[steps.length - 1].type !== 'done' || typeCount(steps, 'done') !== 1 || steps[steps.length - 1].msg !== 'Hoàn tất! Mảng đã được sắp xếp tăng dần.') bad.push(id + ' done');
      if (JSON.stringify(inp) !== orig) bad.push(id + ' sửa input');
      if (!H.eq(steps, run(AS, id, inp).steps)) bad.push(id + ' không tất định');
      const cat = AS.getCategory('sorting');
      const fin = H.applyAll(AS, cat, inp, steps);
      if (!H.eq(Array.from(fin.array), sorted) || !Array.from(fin.sorted).every(Boolean)) bad.push(id + ' state cuối sai ' + JSON.stringify(inp).slice(0, 40));
    });
  });
  T.check('C2-C6', bad.length === 0, bad.slice(0, 4).join('; ') || '2 thuật toán × ' + list.length + ' ca: type/line/msg hợp lệ, không swap i=j, set không j, markSorted mỗi chỉ số đúng 1 lần, 1 done nguyên văn, tất định, không sửa input, state cuối tăng dần và mọi sorted');
}

// M2-M6, M9 (Merge)
function mergeInvariants(T, env) {
  const AS = env.AS;
  const bad = [];
  const dup = [];
  inputs(AS).forEach(function (inp) {
    const n = inp.length;
    const steps = run(AS, 'merge-sort', inp).steps;
    const a = inp.slice();
    const opens = {};
    let cur = null;
    steps.forEach(function (s, k) {
      if (s.type === 'swap' || s.type === 'pivot') bad.push('M4 có ' + s.type);
      if (cur && !(s.type === 'compare' || s.type === 'set')) {
        if (!isSorted(a, cur[0], cur[1])) bad.push('đoạn [' + cur + '] chưa sắp xếp sau trộn input=' + JSON.stringify(inp).slice(0, 40));
        cur = null;
      }
      if (s.type === 'range') {
        const key = s.range.join(',');
        if (s.line === 3) opens[key] = (opens[key] || 0) + 1;
        else if (s.line === 5) {
          if (!opens[key]) bad.push('M5 đoạn ' + key + ' dòng 5 trước dòng 3');
          const mid = Math.floor((s.range[0] + s.range[1]) / 2);
          if (!isSorted(a, s.range[0], mid) || !isSorted(a, mid + 1, s.range[1])) bad.push('M5 hai nửa của [' + key + '] chưa có thứ tự khi bắt đầu trộn');
          cur = s.range;
        } else bad.push('M5 range dòng ' + s.line);
      }
      if (s.type === 'compare') {
        const nx = steps[k + 1];
        const mm = /: (\d+) (≤|>) (\d+) →/.exec(s.msg);
        if (s.line !== 7 || !(s.i < s.j) || !mm) bad.push('M2 compare sai ' + JSON.stringify(s));
        else {
          if (Number(mm[3]) !== a[s.j]) bad.push('M2 a[j] != y trong msg');
          const left = mm[2] === '≤';
          if (left !== (Number(mm[1]) <= a[s.j])) bad.push('M2 nhánh lệch với giá trị');
          // M2: set ngay sau compare: nhánh ≤ -> x; nhánh > -> a[j]
          if (nx && nx.type === 'set' && nx.line === 9 && nx.value !== (left ? Number(mm[1]) : a[s.j])) bad.push('M2 set.value lệch');
          if (nx && nx.type === 'set' && nx.line === 9 && nx.i !== s.i) bad.push('M2 set.i != compare.i');
          const keep = a[s.i] === (left ? Number(mm[1]) : a[s.j]);
          if (keep !== /đã là \d+ nên giữ nguyên$/.test(s.msg)) bad.push('M9 đuôi giữ nguyên sai: ' + s.msg);
          if (keep && nx && nx.type === 'set' && nx.line === 9) bad.push('M3 set sau compare "giữ nguyên"');
          if (Number(mm[1]) === a[s.j] && !left) bad.push('hòa phải lấy nửa trái');
        }
      }
      if (s.type === 'set') {
        if (a[s.i] === s.value) dup.push(JSON.stringify(inp.length > 8 ? inp.slice(0, 8).concat('…') : inp) + ' #' + (k + 1) + ' line ' + s.line + ' a[' + s.i + ']=' + s.value);
        a[s.i] = s.value;
      }
    });
    const rn = typeCount(steps, 'range');
    if (rn !== (n >= 1 ? 2 * (n - 1) : 0)) bad.push('M5 range=' + rn + ' n=' + n);
    Object.keys(opens).forEach(function (k) { if (opens[k] !== 1) bad.push('M5 đoạn ' + k + ' mở ' + opens[k] + ' lần'); });
    const ms = steps.filter(function (s) { return s.type === 'markSorted'; });
    if (n >= 1 && !(ms.length === 1 && ms[0].line === 14 && H.eq(ms[0].range, [0, n - 1]) && steps[steps.length - 2] === ms[0])) bad.push('M6 n=' + n);
    steps.forEach(function (s) { if (s.line === 13) bad.push('M6 có step line 13'); if (s.type === 'set' && s.line !== 9 && s.line !== 12) bad.push('M6 set line ' + s.line); });
    if (n === 0 && ms.length) bad.push('M6 n=0 có markSorted');
    if (a.some(function (v, i) { return v !== inp.slice().sort(function (x, y) { return x - y; })[i]; })) bad.push('replay set không ra mảng sắp xếp');
  });
  const small = [[3, 3, 1], [2, 2, 1], [1, 2, 2, 1]].map(function (q) {
    const st = run(AS, 'merge-sort', q).steps;
    const a = q.slice();
    let n = 0;
    st.forEach(function (s) { if (s.type === 'set') { if (a[s.i] === s.value) n++; a[s.i] = s.value; } });
    return JSON.stringify(q) + ': ' + n + ' set trùng';
  });
  T.check('M3', dup.length === 0, dup.length ? dup.length + ' set ghi giá trị đã có sẵn (value === array[i]); ví dụ: ' + dup.slice(0, 3).join(' ; ') + ' | ca nhỏ: ' + small.join(', ') : 'không có set trùng giá trị (line 9 và 12) trên ' + inputs(AS).length + ' ca, gồm 300 ca giá trị 0-4, n 2-30; ' + small.join(', '));
  T.check('M2-M6,M9', bad.length === 0, bad.slice(0, 4).join('; ') || 'Merge: compare line 7 i<j (i=k, j=r, y = a[j]), nhánh ≤/> và set.value đúng, hòa lấy trái, không swap/pivot, range = 2(n-1) và mỗi đoạn mở dòng 3 trước dòng 5, hai nửa đã có thứ tự trước khi trộn và đoạn đã có thứ tự sau khi trộn, 1 markSorted line 14 ngay trước done; đuôi "giữ nguyên" đúng');
}

// H2-H8 (Heap)
function heapInvariants(T, env) {
  const AS = env.AS;
  const bad = [];
  inputs(AS).forEach(function (inp) {
    const n = inp.length;
    const steps = run(AS, 'heap-sort', inp).steps;
    const a = inp.slice();
    const want = inp.slice().sort(function (x, y) { return x - y; });
    let last = n - 1;
    let end = n - 1;
    let built = false;
    let sawLine6 = false;
    const isHeap = function (hi) { for (let p = 0; 2 * p + 1 <= hi; p++) { if (a[p] < a[2 * p + 1] || (2 * p + 2 <= hi && a[p] < a[2 * p + 2])) return false; } return true; };
    steps.forEach(function (s, k) {
      if (s.type === 'set' || s.type === 'pivot') bad.push('H2 có ' + s.type);
      if (s.type === 'range' && ![1, 6].includes(s.line)) bad.push('H3 range dòng ' + s.line);
      if (s.type === 'compare') {
        if (s.line === 11) {
          if (!(s.i === s.j + 1 && s.j % 2 === 1 && s.i <= last)) bad.push('H8 dòng 11 sai ' + JSON.stringify(s) + ' last=' + last);
        } else if (s.line === 12) {
          const par = s.j;
          const sib = s.i % 2 === 1 ? s.i + 1 : s.i - 1;
          if (!(s.i === 2 * par + 1 || s.i === 2 * par + 2) || s.i > last) bad.push('H8 dòng 12 sai ' + JSON.stringify(s));
          else if (sib <= last && sib > par && a[sib] > a[s.i]) bad.push('H8 con được chọn không phải con lớn hơn #' + (k + 1));
          if (sib <= last && sib > par && sib !== s.i && !(k > 0 && steps[k - 1].line === 11)) bad.push('H8 nút có 2 con thiếu compare dòng 11');
        } else bad.push('H3 compare dòng ' + s.line);
      }
      if (s.type === 'swap') {
        if (s.line === 4) {
          if (!(s.i === 0 && s.j === end)) bad.push('H4 swap dòng 4 sai ' + JSON.stringify(s) + ' end=' + end);
          if (!built) { if (!isHeap(n - 1)) bad.push('H7 chưa là max-heap trước swap dòng 4 đầu tiên'); built = true; }
          const m1 = steps[k + 1];
          const m2 = steps[k + 2];
          if (!(m1.type === 'markSorted' && m1.line === 5 && m1.i === end && m2.type === 'range' && m2.line === 6 && H.eq(m2.range, [0, end - 1]))) bad.push('H4 sau swap dòng 4 phải là markSorted rồi range, end=' + end);
          if (a[0] !== want[end] ) bad.push('H6 a[0] không phải phần tử lớn thứ ' + end);
          end--;
        } else if (s.line !== 13) bad.push('H3 swap dòng ' + s.line);
        else if (!(s.j > s.i && (s.j === 2 * s.i + 1 || s.j === 2 * s.i + 2))) bad.push('H3 swap dòng 13 sai ' + JSON.stringify(s));
        const t = a[s.i]; a[s.i] = a[s.j]; a[s.j] = t;
      }
      if (s.type === 'markSorted') {
        if (s.range !== undefined || !(s.line === 5 || s.line === 7)) bad.push('H5 markSorted sai ' + JSON.stringify(s));
        if (a[s.i] !== want[s.i]) bad.push('H6 a[' + s.i + ']=' + a[s.i] + ' != ' + want[s.i]);
      }
      if (s.type === 'range' && s.line === 6) { last = s.range[1]; sawLine6 = true; }
    });
    if (n >= 1) { const prev = steps[steps.length - 2]; if (!(prev.type === 'markSorted' && prev.i === 0 && prev.line === 7)) bad.push('H5 markSorted i:0 không ngay trước done'); }
    if (n >= 2 && !sawLine6) bad.push('thiếu range dòng 6');
    if (n >= 2) { const f = steps[0]; if (!(f.type === 'range' && f.line === 1 && H.eq(f.range, [0, n - 1]))) bad.push('range dòng 1 sai'); }
  });
  T.check('H2-H8', bad.length === 0, bad.slice(0, 4).join('; ') || 'Heap: chỉ compare/swap/markSorted/range/done; line đúng bảng; dòng 11 chỉ khi đủ 2 con trong vùng; con được chọn là con lớn hơn; sau swap dòng 4 là markSorted rồi range; end giảm dần n-1..1; max-heap trước swap dòng 4 đầu tiên (H7); a[k] đúng vị trí cuối khi markSorted (H6); markSorted i:0 ngay trước done');
}

const playerTests = require('./batch2-player').playerTests;
const regressionTests = require('./batch2-player').regressionTests;

module.exports = { registerTests, exampleTests, edgeTests, commonTests, mergeInvariants, heapInvariants, playerTests };
