'use strict';
/* Kỳ vọng của bản vá 0.14.1 (Prim, Quick Sort, Radix Sort), đọc nguyên văn từ docs/specs/v0.14.1-sua-do-phuc-tap.md. */
const vm = require('vm');
const H = require('./harness');

const IDS = ['prim', 'quick-sort', 'radix-sort'];
const COMPLEXITY = {
  prim: { best: 'O(E²)', avg: 'O(E²)', worst: 'O(E²)', space: 'O(E)' },
  'quick-sort': { best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n) \u2013 O(n)' },
  'radix-sort': { best: 'O(d·(n + k))', avg: 'O(d·(n + k))', worst: 'O(d·(n + k))', space: 'O(n + k)' }
};

// Cắt đoạn spec của một thuật toán theo tiêu đề "## <n>. ..."
function section(md, n) { return md.split(new RegExp('^## ' + n + '\\. ', 'm'))[1].split(/^## \d\. |^## Ảnh hưởng/m)[0]; }
function descOf(sec) { return /description: '([^']+)'/.exec(sec)[1]; }
// Chuỗi trong cột "Giá trị mới" của dòng bảng có nhãn `label` (chuỗi nháy đơn thứ hai trong dòng)
function cell(sec, label) {
  const line = sec.split('\n').filter(function (l) { return l.indexOf('| `' + label + '`') === 0; })[0];
  const m = line.match(/`'([^`]+)'`/g);
  return m[m.length - 1].slice(2, -2);
}

function load() {
  const md = H.read('docs/specs/v0.14.1-sua-do-phuc-tap.md');
  const p = section(md, 1), q = section(md, 2), r = section(md, 3);
  return {
    desc: { prim: descOf(p), 'quick-sort': descOf(q), 'radix-sort': descOf(r) },
    cons: { prim: vm.runInNewContext('({' + /cons: \[[\s\S]*?\n      \]/.exec(p)[0] + '})').cons },
    patch: {
      'quick-sort': { pros: { 1: cell(q, 'explain.pros[1]') } },
      'radix-sort': { steps: { 0: cell(r, 'explain.steps[0]'), 1: cell(r, 'explain.steps[1]') }, pros: { 0: cell(r, 'explain.pros[0]') }, cons: { 0: cell(r, 'explain.cons[0]') } }
    }
  };
}

// Áp bản vá lên khối explain chuẩn của bản 0.14.0 (bản sao)
function patchedExplain(base, id, S) {
  const e = JSON.parse(JSON.stringify(base));
  if (S.cons[id]) e.cons = S.cons[id];
  const pt = S.patch[id] || {};
  Object.keys(pt).forEach(function (k) { Object.keys(pt[k]).forEach(function (i) { e[k][i] = pt[k][i]; }); });
  return e;
}

module.exports = { IDS, COMPLEXITY, load, patchedExplain };
