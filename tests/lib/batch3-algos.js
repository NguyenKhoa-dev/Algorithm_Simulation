'use strict';
/* Kiểm thử Counting Sort và Radix Sort (spec v0.5.0: CS1-CS8, R1-R10, C2-C6, C9). Gọi từ tests/run-selftest.js nhóm batch3. */
const H = require('./harness');
const Ref = require('./batch3-ref');

const eq = H.eq;
const ID = { counting: 'counting-sort', radix: 'radix-sort' };
const collect = function (AS, id, input) { return AS.utils.collectSteps(AS.get(id), input).steps; };
// Chuẩn hóa thứ tự khóa để so sánh bằng JSON
const strip = function (s) { const o = { type: s.type, line: s.line }; ['i', 'j', 'value', 'range'].forEach(function (k) { if (s[k] !== undefined) o[k] = s[k]; }); o.msg = s.msg; return o; };
const finalStats = function (AS, id, input) {
  const cat = AS.getCategory('sorting');
  return AS.createPlayer({ category: cat, steps: collect(AS, id, input), initialState: cat.initState(input) }).getFinalStats();
};
const cnt = function (steps) { const c = {}; steps.forEach(function (s) { c[s.type] = (c[s.type] || 0) + 1; }); return c; };

// Đọc nguyên văn từ file spec: mã giả (khối ``` sau tiêu đề) và description
function specPseudo(file, marker) {
  const t = H.read(file);
  const i = t.indexOf(marker);
  const blk = t.slice(t.indexOf('```', i) + 3, t.indexOf('```', t.indexOf('```', i) + 3)).split('\n').slice(1);
  return blk.filter(function (l) { return l.trim(); }).map(function (l) { return /^ ?\d+ (.*)$/.exec(l)[1]; });
}
const specDesc = function (file, re) { return re.exec(H.read(file))[1]; };

function inputsFor(AS) {
  const cat = AS.getCategory('sorting');
  const rng = AS.utils.createRng(20261222);
  const list = cat.test.inputs(rng, 30).map(function (c) { return c.input; });
  for (let c = 0; c < 100; c++) {
    const len = AS.utils.randomInt(rng, 0, 60), a = [];
    for (let i = 0; i < len; i++) a.push(AS.utils.randomInt(rng, 0, c % 3 === 0 ? 9 : 999));
    list.push(a);
  }
  return list.concat([[0, 0], [0, 0, 0], [999, 0], [10, 1], [100, 99, 101], [9, 10], [999, 999, 999]]);
}

function metaTests(T, env) {
  const AS = env.AS;
  const cs = AS.get('counting-sort'), rx = AS.get('radix-sort');
  const csD = specDesc('docs/specs/v0.5.0-counting-sort.md', /- `description` \(nguyên văn\): `([^`]+)`/);
  const rxD = specDesc('docs/specs/v0.14.1-sua-do-phuc-tap.md', /## 3\. Radix Sort[\s\S]*?description: '([^']+)'/);
  const csP = specPseudo('docs/specs/v0.5.0-counting-sort.md', '**`pseudocode`**');
  const rxP = specPseudo('docs/specs/v0.5.0-radix-sort.md', '**pseudocode**');
  const bad = [];
  if (cs.name !== 'Counting Sort' || cs.category !== 'sorting' || !eq(cs.complexity, { best: 'O(n + k)', avg: 'O(n + k)', worst: 'O(n + k)', space: 'O(n + k)' }) || cs.stable !== true || cs.inPlace !== false) bad.push('Counting metadata');
  if (cs.description !== csD) bad.push('Counting description lệch spec');
  if (!eq(Array.from(cs.pseudocode), csP) || cs.pseudocode.length !== 13) bad.push('Counting pseudocode lệch spec (' + cs.pseudocode.length + ' dòng, spec ' + csP.length + ')');
  T.check('CS1', bad.length === 0, bad.join('; ') || 'Counting: name/complexity/stable/inPlace, description và 13 dòng mã giả nguyên văn theo spec');
  const b2 = [];
  if (rx.name !== 'Radix Sort' || rx.category !== 'sorting' || !eq(rx.complexity, { best: 'O(d·(n + k))', avg: 'O(d·(n + k))', worst: 'O(d·(n + k))', space: 'O(n + k)' }) || rx.stable !== true || rx.inPlace !== false) b2.push('Radix metadata');
  if (rx.description !== rxD) b2.push('Radix description lệch spec');
  if (!eq(Array.from(rx.pseudocode), rxP) || rx.pseudocode.length !== 15) b2.push('Radix pseudocode lệch spec (' + rx.pseudocode.length + ' dòng, spec ' + rxP.length + ')');
  T.check('C7-radix', b2.length === 0, b2.join('; ') || 'Radix: metadata, description và 15 dòng mã giả nguyên văn theo spec');
  const ids = AS.listByCategory('sorting').map(function (a) { return a.id; });
  T.check('CS9-order', ids.slice(-2).join() === 'counting-sort,radix-sort', 'hai thuật toán cuối: ' + ids.slice(-2));
}

// Khớp mô hình tham chiếu từng step (type, line, i, value, range, msg) + quy tắc chung
function modelTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const list = inputsFor(AS);
  ['counting', 'radix'].forEach(function (k) {
    const id = ID[k];
    const bad = [];
    list.forEach(function (inp) {
      const before = inp.slice();
      const st = collect(AS, id, inp).map(strip);
      const ref = Ref[k](inp).map(strip);
      if (!eq(st, ref)) {
        const j = st.findIndex(function (s, x) { return !eq(s, ref[x]); });
        bad.push('input=' + JSON.stringify(inp).slice(0, 40) + ' step#' + (j + 1) + ' code=' + JSON.stringify(st[j]) + ' ref=' + JSON.stringify(ref[j]) + ' (độ dài ' + st.length + '/' + ref.length + ')');
      }
      if (!eq(inp, before)) bad.push('sửa input gốc');
      if (!eq(st, collect(AS, id, inp).map(strip))) bad.push('không tất định');
      const fin = H.applyAll(AS, cat, inp, st);
      if (!eq(fin.array, before.slice().sort(function (x, y) { return x - y; })) || !fin.sorted.every(Boolean) || !fin.done) bad.push('state cuối sai');
    });
    T.check(k === 'counting' ? 'CS-model' : 'R-model', bad.length === 0, bad.slice(0, 3).join(' | ') || id + ': ' + list.length + ' đầu vào khớp mô hình tham chiếu viết từ spec §4 (type/line/i/value/range/msg), tất định, không sửa input, state cuối đúng');
  });
}

// Quy tắc chung C2-C6, C9 và quy tắc riêng CS2-CS7, R1-R4, R6, R10
function ruleTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const list = inputsFor(AS);
  ['counting', 'radix'].forEach(function (k) {
    const id = ID[k];
    const pre = k === 'counting' ? 'CS' : 'R';
    const bad = [];
    const cases = [];
    list.forEach(function (inp) {
      const n = inp.length;
      const st = collect(AS, id, inp);
      const sorted = inp.slice().sort(function (x, y) { return x - y; });
      const mk = {};
      const types = cnt(st);
      const tag = JSON.stringify(inp).slice(0, 30);
      st.forEach(function (s, j) {
        if (cat.test.validateStep(s, inp)) bad.push('C2 ' + cat.test.validateStep(s, inp));
        if (!s.msg || typeof s.msg !== 'string') bad.push('C2 msg rỗng');
        if (s.type === 'done' ? s.line !== null : !(s.line >= 1 && s.line <= AS.get(id).pseudocode.length)) bad.push('C2 line ' + s.line);
        if (s.type === 'compare' || s.type === 'swap' || s.type === 'pivot') bad.push(pre + ' có ' + s.type);
        if (s.type === 'set' && s.j !== undefined) bad.push('C3 set có j');
        if (s.type === 'markSorted') (s.range ? Array.from({ length: s.range[1] - s.range[0] + 1 }, function (_, q) { return s.range[0] + q; }) : [s.i]).forEach(function (q) { mk[q] = (mk[q] || 0) + 1; });
        if (s.type === 'read') {
          if (Object.keys(s).sort().join() !== 'i,line,msg,type') bad.push('read trường lạ ' + Object.keys(s));
          if (k === 'counting' ? [3, 5, 10].indexOf(s.line) < 0 : [2, 7].indexOf(s.line) < 0) bad.push('read line ' + s.line);
        }
        if (s.type === 'set' && k === 'counting' && s.line !== 12) bad.push('set line ' + s.line);
        if (j < st.length - 1 && s.type === 'done') bad.push('C5 done không ở cuối');
      });
      for (let q = 0; q < n; q++) if (mk[q] !== 1) bad.push('C4 chỉ số ' + q + ' markSorted ' + (mk[q] || 0) + ' lần ' + tag);
      if (st[st.length - 1].type !== 'done' || types.done !== 1) bad.push('C5');
      const s = types.set || 0;
      const diff = inp.filter(function (x, q) { return x !== sorted[q]; }).length;
      const stats = finalStats(AS, id, inp);
      const reads = types.read || 0;
      if (stats.comparisons !== 0 || stats.swaps !== 0) bad.push('So sánh/Hoán đổi ≠ 0 ' + tag);
      if (stats.writes !== s || stats.accesses !== reads + s) bad.push('C9 bộ đếm ' + JSON.stringify(stats) + ' ' + tag);
      if (k === 'counting' && n >= 2) {
        if (s !== diff) bad.push('CS5 số set=' + s + ' ≠ ' + diff + ' ' + tag);
        if (st.length !== 4 * n + s + 2 || stats.accesses !== 3 * n + s) bad.push('CS6 tổng ' + st.length + ' ' + tag);
        // CS4 trình tự pha
        const lines = st.map(function (x) { return x.type === 'read' ? x.line : x.type; });
        const exp = [].concat(Array(n).fill(3), Array(n).fill(5), ['range'], Array(n).fill(10));
        if (!eq(lines.slice(0, 3 * n + 1), exp)) bad.push('CS4 trình tự ' + tag);
        if (!eq(st.slice(2 * n + 1, 3 * n + 1).map(function (x) { return x.i; }), inp.map(function (_, q) { return n - 1 - q; }))) bad.push('CS4 i dòng 10 phải giảm');
        const tail = st.slice(3 * n + 1, -1);
        let q = 0;
        for (let idx = 0; idx < tail.length; idx++) {
          const x = tail[idx];
          if (x.type === 'set') { if (x.i !== q || x.value !== sorted[q] || inp[q] === sorted[q] || tail[idx + 1].type !== 'markSorted' || tail[idx + 1].i !== q) bad.push('CS5 ' + tag); continue; }
          if (x.type !== 'markSorted' || x.i !== q || (idx > 0 && tail[idx - 1].type !== 'set' && inp[q] !== sorted[q])) bad.push('CS5 markSorted ' + q);
          q++;
        }
      }
      if (k === 'radix' && n >= 2) {
        const d = String(Math.max.apply(null, inp)).length;
        if ((types.range || 0) !== d || types.markSorted !== 1) bad.push('R3/R6 range=' + types.range + ' d=' + d + ' ' + tag);
        if (st.length !== n + d * (n + 1) + s + 2 || stats.accesses !== n * (d + 1) + s) bad.push('R8/R10 tổng ' + st.length + ' ' + tag);
        if (!eq(st.slice(0, n).map(function (x) { return x.type + x.line + x.i; }), inp.map(function (_, q) { return 'read2' + q; }))) bad.push('R2 pha tìm max ' + tag);
        st.filter(function (x) { return x.type === 'range'; }).forEach(function (x) { if (x.line !== 4 || !eq(x.range, [0, n - 1])) bad.push('R3 range'); });
        const ms = st[st.length - 2];
        if (ms.type !== 'markSorted' || ms.line !== 15 || !eq(ms.range, [0, n - 1])) bad.push('R6 markSorted');
      }
      if (n <= 1) {
        const want = n === 0 ? 1 : 2;
        if (st.length !== want || (types.read || 0) !== 0) bad.push('CS7/R2 n=' + n + ' có ' + st.length + ' step');
      }
      cases.push(n);
    });
    T.check(pre + '-rules', bad.length === 0, bad.slice(0, 4).join(' | ') || id + ': ' + cases.length + ' đầu vào: không compare/swap/pivot, read đúng 4 trường và đúng dòng, set đúng dòng, mọi chỉ số markSorted đúng 1 lần, 1 done, So sánh=0 Hoán đổi=0 Ghi=số set Truy cập=read+set, công thức tổng step và trình tự pha theo spec');
  });
}

module.exports = { metaTests: metaTests, modelTests: modelTests, ruleTests: ruleTests, collect: collect, finalStats: finalStats, cnt: cnt, strip: strip };
