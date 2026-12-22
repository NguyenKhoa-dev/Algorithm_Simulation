'use strict';
/* Kiểm thử 4 thuật toán đợt 1 (spec v0.3.0 §10: R, S, T). Chữ ký step theo H.sig, set kèm "=value". */
const H = require('./harness');
const E = require('./batch1-expected');
const X = require('./expected');

const sigv = function (s) { return H.sig(s) + (s.type === 'set' ? '=' + s.value : ''); };
const run = function (AS, id, input) { return AS.utils.collectSteps(AS.get(id), input); };

// R1-R3
function registerTests(T, env) {
  const AS = env.AS;
  const ids = AS.listByCategory('sorting').map(function (a) { return a.id; });
  T.check('R1', H.eq(ids.slice(0, E.IDS.length), E.IDS), 'listByCategory(sorting) bắt đầu bằng 6 thuật toán đợt 1 đúng thứ tự: ' + ids.join(','));
  const bad = [];
  E.NEW_IDS.forEach(function (id) {
    const a = AS.get(id);
    const m = E.META[id];
    if (a.name !== m.name) bad.push(id + ' name=' + a.name);
    if (!H.eq(a.complexity, m.c)) bad.push(id + ' complexity=' + JSON.stringify(a.complexity));
    if (a.stable !== m.stable || a.inPlace !== true) bad.push(id + ' stable/inPlace=' + a.stable + '/' + a.inPlace);
    if (typeof a.description !== 'string' || !a.description.trim()) bad.push(id + ' description rỗng');
    if (a.category !== 'sorting') bad.push(id + ' category=' + a.category);
  });
  T.check('R2', bad.length === 0, bad.join('; ') || 'name/complexity/stable/inPlace/description đúng cho 4 thuật toán');
  const badP = E.NEW_IDS.filter(function (id) {
    const p = Array.from(AS.get(id).pseudocode);
    return !H.eq(p, E.PSEUDO[id]) || p.length !== E.META[id].lines;
  });
  T.check('R3', badP.length === 0, badP.length ? 'lệch mã giả: ' + badP.join(',') : 'mã giả nguyên văn: ' + E.NEW_IDS.map(function (id) { return id + '=' + AS.get(id).pseudocode.length; }).join(', '));
}

// S1, S2, S3
function stepTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const d1 = [];
  E.EXAMPLES.forEach(function (ex) {
    const got = run(AS, ex[0], ex[2]).steps.map(sigv);
    if (got.length !== ex[3].length) d1.push(ex[0] + ' ' + ex[1] + ': ' + got.length + ' step, kỳ vọng ' + ex[3].length);
    for (let i = 0; i < Math.max(got.length, ex[3].length); i++) if (got[i] !== ex[3][i]) { d1.push(ex[0] + ' ' + ex[1] + ' #' + (i + 1) + ' got ' + got[i] + ' exp ' + ex[3][i]); break; }
  });
  T.check('S1', d1.length === 0, d1.join(' | ') || E.EXAMPLES.length + ' ví dụ tay khớp từng step (21, 11, 11, 22, 32, 35)');
  const d2 = [];
  Object.keys(E.FINALS).forEach(function (id) {
    const f = E.FINALS[id];
    const st = AS.createPlayer({ category: cat, steps: run(AS, id, f.input).steps, initialState: cat.initState(f.input) }).getFinalStats();
    const want = { comparisons: f.comparisons, swaps: f.swaps, writes: f.writes, accesses: f.accesses };
    ['comparisons', 'swaps', 'writes', 'accesses'].forEach(function (k) { if (st[k] !== want[k]) d2.push(id + '.' + k + '=' + st[k] + ' exp ' + want[k]); });
  });
  T.check('S2', d2.length === 0, d2.join('; ') || 'bộ đếm cuối khớp: Cocktail 9/4/8/34, Selection 10/2/4/28, Insertion 12/0/13/37, Shell 12/0/14/38');
  const d3 = [];
  let nEdge = 0;
  E.NEW_IDS.forEach(function (id) {
    E.EDGES[id].forEach(function (e) {
      nEdge++;
      const steps = run(AS, id, e[1]).steps;
      const c = H.counts(steps);
      const sets = steps.filter(function (s) { return s.type === 'set'; }).length;
      if (c.total !== e[2] || c.compare !== e[3] || c.swap !== e[4] || sets !== e[5]) d3.push(id + ' ' + e[0] + ': got ' + JSON.stringify(c) + ' sets=' + sets + ' exp ' + e.slice(2));
    });
  });
  T.check('S3', d3.length === 0, d3.join(' | ') || nEdge + ' ca biên (tổng step, so sánh, hoán đổi, ghi) khớp §4.6, §5.6, §6.6, §7.6');
}

// S4, S5, S6
function formulaTests(T, env) {
  const AS = env.AS;
  const d4 = [];
  const d5 = [];
  for (let n = 2; n <= 30; n++) {
    const asc = X.asc(n);
    const hs = E.gaps(n);
    const sh = hs.reduce(function (p, h) { return p + (n - h); }, 0);
    const exp = { 'cocktail-sort': n + 3, 'selection-sort': n * (n - 1) / 2 + 2 * n, 'insertion-sort': 2 * n, 'shell-sort': 2 * sh + 2 };
    Object.keys(exp).forEach(function (id) {
      const t = run(AS, id, asc).steps.length;
      if (t !== exp[id]) d4.push(id + ' n=' + n + ' got ' + t + ' exp ' + exp[id]);
    });
    const desc = X.desc(n);
    ['cocktail-sort', 'insertion-sort'].forEach(function (id) {
      const t = run(AS, id, desc).steps.length;
      if (t !== n * n + n) d5.push(id + ' n=' + n + ' got ' + t + ' exp ' + (n * n + n));
    });
    const sw = H.counts(run(AS, 'selection-sort', desc).steps).swap;
    if (sw !== Math.floor(n / 2)) d5.push('selection n=' + n + ' swaps ' + sw);
  }
  T.check('S4', d4.length === 0, d4.slice(0, 4).join('; ') || 'công thức mảng đã sắp xếp đúng cho n=2..30 (4 thuật toán)');
  T.check('S5', d5.length === 0, d5.slice(0, 4).join('; ') || 'đảo ngược n=2..30: Cocktail/Insertion = n²+n step, Selection swaps = ⌊n/2⌋');
  const d6 = [];
  for (let n = 2; n <= 200; n++) {
    const seq = [];
    run(AS, 'shell-sort', X.desc(n)).steps.forEach(function (s) {
      if (s.type !== 'compare') return;
      const h = s.j - s.i;
      if (seq[seq.length - 1] !== h) seq.push(h);
    });
    if (!H.eq(seq, E.gaps(n))) d6.push('n=' + n + ' got ' + seq + ' exp ' + E.gaps(n));
  }
  T.check('S6', d6.length === 0, d6.slice(0, 3).join('; ') || 'dãy h suy từ compare khớp bảng §7.2 với mọi n=2..200 (đảo ngược n..1)');
}

// S7
function msgTests(T, env) {
  const AS = env.AS;
  const m = function (id, input, k) { return run(AS, id, input).steps[k - 1].msg; };
  const want = [
    ['done', run(AS, 'shell-sort', [3, 1, 2]).steps.slice(-1)[0].msg, 'Hoàn tất! Mảng đã được sắp xếp tăng dần.'],
    ['selection#1', m('selection-sort', [4, 2, 5, 1, 3], 1), 'Lượt 1: tìm phần tử nhỏ nhất trong a[0..4]'],
    ['insertion#3', m('insertion-sort', [5, 2, 4, 6, 1, 3], 3), 'Dịch 5 từ a[0] sang a[1]'],
    ['insertion#4', m('insertion-sort', [5, 2, 4, 6, 1, 3], 4), 'Đã tới đầu mảng: đặt khóa 2 vào a[0]'],
    ['cocktail#20', m('cocktail-sort', [2, 3, 4, 5, 1], 20), 'Lượt đi vòng 2 không có hoán đổi nào → a[1..2] đã có thứ tự, dừng sớm']
  ];
  const bad = want.filter(function (w) { return w[1] !== w[2]; }).map(function (w) { return w[0] + ': "' + w[1] + '" != "' + w[2] + '"'; });
  E.NEW_IDS.forEach(function (id) {
    const last = run(AS, id, [4, 2, 5, 1, 3, 3]).steps.slice(-1)[0].msg;
    if (last !== 'Hoàn tất! Mảng đã được sắp xếp tăng dần.') bad.push(id + ' done msg=' + last);
  });
  T.check('S7', bad.length === 0, bad.join(' | ') || 'msg nguyên văn khớp (5 mẫu + done của cả 4)');
}

// T1 bổ sung, T2, T3, T4, T6
function invariantTests(T, env) {
  const AS = env.AS;
  const rng = AS.utils.createRng(777);
  const inputs = [[], [7], [1, 2], [2, 1], [2, 1, 2, 1], X.rep(3, 9), X.asc(15), X.desc(15)];
  for (let c = 0; c < 100; c++) {
    const len = AS.utils.randomInt(rng, 0, 60);
    const a = [];
    for (let i = 0; i < len; i++) a.push(AS.utils.randomInt(rng, 0, 999));
    inputs.push(a);
  }
  const bad = [];
  E.NEW_IDS.forEach(function (id) {
    inputs.forEach(function (inp) {
      const orig = JSON.stringify(inp);
      const steps = run(AS, id, inp).steps;
      const types = {};
      steps.forEach(function (s) {
        types[s.type] = (types[s.type] || 0) + 1;
        if (s.type === 'markSorted' && s.range && s.range[0] > s.range[1]) bad.push(id + ' markSorted range rỗng');
        if (s.type === 'set' && !(Number.isInteger(s.i) && s.i >= 0 && s.i < inp.length && typeof s.value === 'number' && s.j === undefined)) bad.push(id + ' set sai: ' + JSON.stringify(s));
        if (s.type === 'swap' && s.i === s.j) bad.push(id + ' swap i=j');
      });
      if (types.pivot) bad.push(id + ' có pivot');
      if ((id === 'cocktail-sort' || id === 'selection-sort') && types.set) bad.push(id + ' có set');
      if ((id === 'insertion-sort' || id === 'shell-sort') && types.swap) bad.push(id + ' có swap');
      if (types.done !== 1 || steps[steps.length - 1].type !== 'done') bad.push(id + ' done');
      if (JSON.stringify(inp) !== orig) bad.push(id + ' sửa input');
      if (!H.eq(steps, run(AS, id, inp).steps)) bad.push(id + ' không tất định');
    });
  });
  T.check('T1-T4', bad.length === 0, bad.slice(0, 4).join('; ') || '4 thuật toán × ' + inputs.length + ' ca: không pivot, set/swap đúng loại, set hợp lệ, markSorted không rỗng, 1 done, tất định, không sửa input');
  let maxSteps = 0;
  E.NEW_IDS.forEach(function (id) { maxSteps = Math.max(maxSteps, run(AS, id, X.desc(200)).steps.length, run(AS, id, X.rep(5, 200)).steps.length); });
  T.check('T6', maxSteps <= 200000, 'số step lớn nhất trên 200..1 và [5]x200 = ' + maxSteps);
}

// T3: phát lại nhãn
function replayTags(id, input, steps) {
  const t = input.map(function (_, i) { return i; });
  let keyTag = null;
  const bad = [];
  steps.forEach(function (s) {
    if (s.type === 'swap') { const x = t[s.i]; t[s.i] = t[s.j]; t[s.j] = x; }
    if (id === 'insertion-sort' || id === 'shell-sort') {
      if (s.type === 'range' && s.line === (id === 'shell-sort' ? 4 : 1)) keyTag = t[s.range[1]];
      if (s.type === 'set') {
        const dline = id === 'shell-sort' ? 7 : 4;
        if (s.line === dline) {
          const h = id === 'shell-sort' ? shellH(steps, s) : 1;
          t[s.i] = t[s.i - h];
        } else t[s.i] = keyTag;
        if (s.value !== input[t[s.i]]) bad.push('set#value ' + JSON.stringify(s));
      }
    }
  });
  return { tags: t, bad: bad };
}
// h của lượt hiện tại: suy từ compare gần nhất trước step set dòng 7
function shellH(steps, s) {
  for (let k = steps.indexOf(s) - 1; k >= 0; k--) if (steps[k].type === 'compare') return steps[k].j - steps[k].i;
  return 1;
}
function stabilityTests(T, env) {
  const AS = env.AS;
  const rng = AS.utils.createRng(99);
  const sets = [[2, 1, 2, 1], X.rep(4, 10), [3, 3, 1, 1, 2, 2, 3, 1]];
  for (let c = 0; c < 50; c++) { const a = []; const n = AS.utils.randomInt(rng, 2, 40); for (let i = 0; i < n; i++) a.push(AS.utils.randomInt(rng, 0, 5)); sets.push(a); }
  const bad = [];
  ['cocktail-sort', 'insertion-sort'].forEach(function (id) {
    sets.forEach(function (inp, k) {
      const r = replayTags(id, inp, run(AS, id, inp).steps);
      bad.push.apply(bad, r.bad);
      const fin = inp.map(function (_, i) { return inp[r.tags[i]]; });
      for (let i = 1; i < inp.length; i++) {
        if (fin[i] < fin[i - 1]) bad.push(id + ' set#' + k + ' không sắp xếp');
        if (fin[i] === fin[i - 1] && r.tags[i] < r.tags[i - 1]) { bad.push(id + ' set#' + k + ' đảo nhãn ' + JSON.stringify(inp)); break; }
      }
    });
  });
  const c24 = replayTags('cocktail-sort', [2, 1, 2, 1], run(AS, 'cocktail-sort', [2, 1, 2, 1]).steps).tags;
  const i24 = replayTags('insertion-sort', [2, 1, 2, 1], run(AS, 'insertion-sort', [2, 1, 2, 1]).steps).tags;
  if (!H.eq(c24, [1, 3, 0, 2]) || !H.eq(i24, [1, 3, 0, 2])) bad.push('nhãn [2,1,2,1]: cocktail=' + c24 + ' insertion=' + i24);
  const sel = replayTags('selection-sort', [2, 2, 1], run(AS, 'selection-sort', [2, 2, 1]).steps).tags;
  const shl = replayTags('shell-sort', [2, 2, 3, 4, 1, 5], run(AS, 'shell-sort', [2, 2, 3, 4, 1, 5]).steps).tags;
  if (!H.eq(sel, [2, 1, 0])) bad.push('Selection [2,2,1] nhãn=' + sel + ' kỳ vọng 2,1,0');
  if (!(shl[1] === 1 && shl[2] === 0)) bad.push('Shell nhãn=' + shl + ' không đảo 2 số 2');
  T.check('T3', bad.length === 0, bad.slice(0, 4).join('; ') || 'Cocktail/Insertion ổn định trên ' + sets.length + ' ca; Selection nhãn ' + sel + ', Shell nhãn ' + shl + ' bị đảo (stable:false)');
}

module.exports = { registerTests, stepTests, formulaTests, msgTests, invariantTests, stabilityTests };
