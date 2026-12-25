'use strict';
/* Kiểm thử nhóm Sắp xếp, hai thuật toán và selfTest (spec §10 F-H). */
const H = require('./harness');
const X = require('./expected');
const C = require('./core-tests');
const V = require('./version');

function applyStepTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const s = cat.initState([1, 2, 3, 4, 5, 6]);
  const err = [];
  const chk = function (name, cond) { if (!cond) err.push(name); };
  cat.applyStep(s, { type: 'compare', i: 0, j: 1 });
  chk('compare', H.eq(s.compare, [0, 1]));
  cat.applyStep(s, { type: 'swap', i: 0, j: 1 });
  chk('swap xóa compare, đặt swap', s.compare.length === 0 && H.eq(s.swap, [0, 1]) && H.eq(s.array, [2, 1, 3, 4, 5, 6]));
  cat.applyStep(s, { type: 'pivot', i: 2 });
  chk('pivot=2', s.pivot === 2);
  cat.applyStep(s, { type: 'swap', i: 2, j: 5 });
  chk('pivot đi theo swap', s.pivot === 5);
  cat.applyStep(s, { type: 'swap', i: 3, j: 5 });
  chk('pivot đi theo swap (j là pivot)', s.pivot === 3);
  cat.applyStep(s, { type: 'markSorted', i: 3 });
  chk('markSorted xóa pivot', s.pivot === null && s.sorted[3] === true);
  cat.applyStep(s, { type: 'pivot', i: 0 });
  cat.applyStep(s, { type: 'range', range: [1, 4] });
  chk('range xóa pivot', s.pivot === null && H.eq(s.range, [1, 4]));
  cat.applyStep(s, { type: 'markSorted', range: [0, 1] });
  chk('markSorted range', s.sorted[0] && s.sorted[1] && !s.sorted[2]);
  const before = s.sorted.slice();
  cat.applyStep(s, { type: 'done' });
  chk('done', s.range === null && s.pivot === null && s.done === true && H.eq(s.sorted, before));
  const t = cat.initState([1, 2, 3]);
  cat.applyStep(t, { type: 'set', i: 1, value: 9 });
  chk('set', t.array[1] === 9 && H.eq(t.swap, [1]));
  T.check('24', err.length === 0, err.join('; ') || 'applyStep đúng các quy tắc §4.4');

  const o = cat.initState([3, 1, 2]);
  o.range = [0, 1];
  o.sorted[0] = true;
  const c = cat.cloneState(o);
  c.array[0] = 99;
  c.sorted[1] = true;
  c.range[0] = 2;
  c.compare.push(1);
  T.check('25', o.array[0] === 3 && o.sorted[1] === false && o.range[0] === 0 && o.compare.length === 0, 'sửa bản sao không ảnh hưởng gốc');
}

function createInputTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const mk = function (o, seed) { return cat.createInput(o, AS.utils.createRng(seed)); };
  const err = [];
  if (mk({ size: 3, kind: 'random' }, 1).length !== 5) err.push('size 3 != 5');
  if (mk({ size: 500, kind: 'random' }, 1).length !== 200) err.push('size 500 != 200');
  ['random', 'nearlySorted', 'reversed', 'fewUnique'].forEach(function (kind) {
    const a = mk({ size: 50, kind: kind }, 5);
    if (a.length !== 50 || !a.every(function (v) { return Number.isInteger(v) && v >= 1 && v <= 100; })) err.push(kind + ' ngoài miền');
    if (!H.eq(a, mk({ size: 50, kind: kind }, 5))) err.push(kind + ' không lặp lại theo seed');
  });
  const rv = mk({ size: 40, kind: 'reversed' }, 1);
  if (!rv.every(function (v, i) { return i === 0 || rv[i - 1] >= v; })) err.push('reversed tăng');
  let minRatio = 1;
  for (let seed = 1; seed <= 20; seed++) {
    const a = mk({ size: 100, kind: 'nearlySorted' }, seed);
    let ok = 0;
    for (let i = 1; i < a.length; i++) if (a[i] >= a[i - 1]) ok++;
    minRatio = Math.min(minRatio, ok / 99);
  }
  if (minRatio < 0.75) err.push('nearlySorted chỉ ' + minRatio);
  for (let seed = 1; seed <= 20; seed++) {
    const a = mk({ size: 30, kind: 'fewUnique' }, seed);
    const u = new Set(a);
    if (u.size < 2 || u.size > 5 || !a.every(function (v) { return [20, 40, 60, 80, 100].indexOf(v) >= 0; })) err.push('fewUnique seed ' + seed);
  }
  let threw = false;
  try { cat.createInput({ size: 10, kind: 'la' }); } catch (e) { threw = true; }
  if (!threw) err.push('kind lạ không ném Error');
  T.check('26', err.length === 0, err.join('; ') || ('đủ kiểm tra; tỉ lệ cặp kề không giảm thấp nhất của nearlySorted = ' + minRatio.toFixed(2)));

  const bad = [];
  X.PARSE_CASES.forEach(function (pc) {
    const got = cat.parseInput(pc[0]);
    if (!H.eq(got, pc[1])) bad.push(JSON.stringify(pc[0].slice(0, 20)) + ' => ' + JSON.stringify(got));
  });
  T.check('27', bad.length === 0, bad.join(' | ') || (X.PARSE_CASES.length + ' ca parseInput khớp nguyên văn'));
}

// Ca dùng chung cho tiêu chí 28-30, 34: §6.2 + 100 mảng ngẫu nhiên dài 0-60
function allCases(AS, cat) {
  const rng = AS.utils.createRng(424242);
  const list = cat.test.inputs(rng, 30);
  for (let c = 0; c < 100; c++) {
    const len = AS.utils.randomInt(rng, 0, 60);
    const a = [];
    for (let i = 0; i < len; i++) a.push(AS.utils.randomInt(rng, 0, 999));
    list.push({ name: 'rand' + c, input: a });
  }
  return { list: list, rng: rng };
}

function algorithmTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const { list, rng } = allCases(AS, cat);
  AS.listByCategory('sorting').forEach(function (algo) {
    const id = algo.id;
    const f28 = []; const f29 = []; const f30 = []; const f34 = []; const fseek = [];
    list.forEach(function (c) {
      const orig = JSON.stringify(c.input);
      const r = AS.utils.collectSteps(algo, c.input);
      if (r.error) { f28.push(c.name + ': ' + r.error); return; }
      const steps = r.steps;
      const fin = H.applyAll(AS, cat, c.input, steps);
      const exp = c.input.slice().sort(function (a, b) { return a - b; });
      const dones = steps.filter(function (s) { return s.type === 'done'; }).length;
      if (!H.eq(fin.array, exp) || !fin.sorted.every(Boolean) || steps[steps.length - 1].type !== 'done' || dones !== 1 || !fin.done) f28.push(c.name);
      const n = c.input.length;
      steps.forEach(function (s, i) {
        const e = [];
        if (cat.stepTypes.indexOf(s.type) < 0) e.push('type');
        if (typeof s.msg !== 'string' || !s.msg.trim()) e.push('msg');
        if (s.type === 'done' ? s.line !== null : !(Number.isInteger(s.line) && s.line >= 1 && s.line <= algo.pseudocode.length)) e.push('line=' + s.line);
        if (cat.test.validateStep(s, c.input)) e.push('validate:' + cat.test.validateStep(s, c.input));
        if (s.type === 'swap' && s.i === s.j) e.push('swap i=j');
        if (e.length && f29.length < 5) f29.push(c.name + '#' + (i + 1) + ' ' + e.join(','));
      });
      const marks = new Array(n).fill(0);
      steps.forEach(function (s) {
        if (s.type !== 'markSorted') return;
        if (s.range) for (let k = s.range[0]; k <= s.range[1]; k++) marks[k]++; else marks[s.i]++;
      });
      if (!marks.every(function (m) { return m === 1; })) f30.push(c.name + ': ' + marks.join(''));
      const r2 = AS.utils.collectSteps(algo, c.input);
      if (!H.eq(r.steps, r2.steps) || JSON.stringify(c.input) !== orig) f34.push(c.name);
      // seek/stepBack trên mọi thuật toán, mọi ca
      const p = AS.createPlayer({ category: cat, steps: steps, initialState: cat.initState(c.input) });
      for (let t = 0; t < 2; t++) {
        const k = AS.utils.randomInt(rng, 0, p.total);
        const m = AS.utils.randomInt(rng, 0, k);
        p.seek(k);
        while (p.index > m) p.stepBack();
        const ref = AS.createPlayer({ category: cat, steps: steps, initialState: cat.initState(c.input) });
        for (let i = 0; i < m; i++) ref.stepForward();
        if (!H.eq(p.getState(), ref.getState()) || !H.eq(p.getStats(), ref.getStats())) fseek.push(c.name + ' k=' + k + ' m=' + m);
      }
    });
    const n = list.length;
    T.check('28/' + id, f28.length === 0, n + ' ca (11 biên + 30 §6.2 + 100 ngẫu nhiên): ' + (f28.slice(0, 3).join('; ') || 'đều sắp xếp đúng'));
    T.check('29/' + id, f29.length === 0, f29.join('; ') || 'mọi step hợp lệ');
    T.check('30/' + id, f30.length === 0, f30.slice(0, 3).join('; ') || 'mỗi chỉ số markSorted đúng 1 lần');
    T.check('34/' + id, f34.length === 0, f34.slice(0, 3).join('; ') || 'tất định, không sửa input');
    T.check('X-seek/' + id, fseek.length === 0, fseek.slice(0, 3).join('; ') || 'seek+stepBack khớp chạy thẳng trên ' + n + ' ca x2');
  });
}

function exampleAndEdgeTests(T, env) {
  const AS = env.AS;
  const run = function (id, input) { return AS.utils.collectSteps(AS.get(id), input); };
  const b = run('bubble-sort', X.BUBBLE_INPUT).steps.map(H.sig);
  const q = run('quick-sort', X.QUICK_INPUT).steps.map(H.sig);
  const diff = function (got, exp) {
    const out = [];
    for (let i = 0; i < Math.max(got.length, exp.length); i++) if (got[i] !== exp[i]) out.push('#' + (i + 1) + ' got ' + got[i] + ' exp ' + exp[i]);
    return out;
  };
  const db = diff(b, X.BUBBLE_STEPS);
  const dq = diff(q, X.QUICK_STEPS);
  T.check('31', db.length === 0 && dq.length === 0, 'bubble ' + b.length + ' step, quick ' + q.length + ' step; lệch: ' + (db.concat(dq).slice(0, 5).join('; ') || 'không'));
  const bad = [];
  [['bubble-sort', X.BUBBLE_EDGES], ['quick-sort', X.QUICK_EDGES]].forEach(function (g) {
    g[1].forEach(function (e) {
      const c = H.counts(run(g[0], e[1]).steps);
      if (c.total !== e[2] || c.compare !== e[3] || c.swap !== e[4]) bad.push(g[0] + ' ' + e[0] + ': got ' + JSON.stringify(c) + ' exp ' + e.slice(2));
    });
  });
  // Bubble đã sắp xếp n>=2: n+3, n-1, 0
  for (let n = 2; n <= 30; n++) {
    const c = H.counts(run('bubble-sort', X.asc(n)).steps);
    if (c.total !== n + 3 || c.compare !== n - 1 || c.swap !== 0) bad.push('bubble sorted n=' + n + ' ' + JSON.stringify(c));
  }
  T.check('32', bad.length === 0, bad.join(' | ') || 'mọi ca biên Bubble (7 + n=2..30) và Quick (7) khớp');

  const ba = AS.get('bubble-sort');
  const qa = AS.get('quick-sort');
  const meta = [
    ba.name === 'Bubble Sort', H.eq(ba.complexity, { best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)' }), ba.stable === true, ba.inPlace === true,
    H.eq(Array.from(ba.pseudocode), X.BUBBLE_PSEUDO),
    qa.name === 'Quick Sort', H.eq(qa.complexity, { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) – O(n)' }), qa.stable === false, qa.inPlace === true,
    H.eq(Array.from(qa.pseudocode), X.QUICK_PSEUDO), ba.pseudocode.length <= 15 && qa.pseudocode.length <= 15
  ];
  T.check('33', meta.every(Boolean), 'meta: ' + meta.map(function (x) { return x ? 'T' : 'F'; }).join(''));
  const qr = run('quick-sort', X.rep(5, 200));
  T.check('35', qr.error === null && qr.steps.length === 20897, 'Quick [5]x200: error=' + qr.error + ', steps=' + qr.steps.length);
}

function selfTestTests(T) {
  const env = H.load();
  const AS = env.AS;
  const r = AS.selfTest({ verbose: false });
  T.check('36', r.ok === true && r.algorithms === V.ALL_ALGO_COUNT && r.cases === V.SELFTEST_CASES && r.failures.length === 0 && env.logs.length === 0,
    'ok=' + r.ok + ' algorithms=' + r.algorithms + ' cases=' + r.cases + ' failures=' + r.failures.length + ' console calls=' + env.logs.length);
  // 37: thuật toán hỏng trong môi trường riêng
  const e2 = H.load();
  const A2 = e2.AS;
  A2.register(C.validAlgo(A2, { id: 'broken-only-done', name: 'Hỏng', run: function* () { yield { type: 'done', line: null, msg: 'xong' }; } }));
  let r2 = null;
  let threw = false;
  try { r2 = A2.selfTest({ verbose: false }); } catch (e) { threw = true; }
  T.check('37', !threw && r2 && r2.ok === false && r2.failures.some(function (f) { return f.algorithm === 'broken-only-done'; }),
    'ok=' + (r2 && r2.ok) + ', failures=' + (r2 ? r2.failures.length : 'n/a') + ', ném lỗi=' + threw);
  const e3 = H.load();
  e3.AS.selfTest({ verbose: true });
  const pass = e3.logs.some(function (l) { return l.method === 'info' && new RegExp('selfTest PASS: ' + V.ALL_ALGO_COUNT + ' thuật toán, ' + V.SELFTEST_CASES + ' ca, 0 lỗi').test(l.args[0]); }) &&
    e3.logs.some(function (l) { return l.method === 'table'; });
  T.check('38s', pass, 'verbose:true in dòng PASS + console.table (mô phỏng; kiểm tay #38 trên trình duyệt)');
}

module.exports = { applyStepTests, createInputTests, algorithmTests, exampleAndEdgeTests, selfTestTests };
