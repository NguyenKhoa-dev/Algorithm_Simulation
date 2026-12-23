'use strict';
/* Thử đột biến: sửa nhẹ mã nguồn Exponential/Ternary trong bộ nhớ (không ghi file), mỗi đột biến phải bị mô hình tham chiếu bắt.
   Chạy: node tests/run-selftest.js --only=mutation */
const fs = require('fs');
const H = require('./harness');
const Ref = require('./search3-ref');

const MUT = [
  ['exponential', 'const old = bound;', 'const old = bound - 1;'],
  ['exponential', 'let lo = Math.floor(bound / 2) + 1;', 'let lo = Math.floor(bound / 2);'],
  ['exponential', 'let hi = Math.min(bound, n) - 1;', 'let hi = Math.min(bound, n);'],
  ['exponential', "if (v < x) {\n        yield { type: 'compare', line: 10", "if (v > x) {\n        yield { type: 'compare', line: 10"],
  ['exponential', 'if (v0 > x) {', 'if (v0 > x + 1) {'],
  ['exponential', 'if (old + 1 <= n - 1) {', 'if (true) {'],
  ['exponential', 'if (lo <= hi && stoppedByGreater)', 'if (lo <= hi)'],
  ['exponential', 'bound = 2 * bound;', 'bound = bound + 1;'],
  ['exponential', "line: 10, i: mid, msg: head + v + ' = '", "line: 11, i: mid, msg: head + v + ' = '"],
  ['ternary', 'const d = Math.floor((hi - lo) / 3);', 'const d = Math.ceil((hi - lo) / 3);'],
  ['ternary', 'if (mid1 === mid2) {', 'if (false) {'],
  ['ternary', 'lo = mid1 + 1;\n        hi = mid2 - 1;', 'lo = mid1;\n        hi = mid2 - 1;'],
  ['ternary', 'lo = mid2 + 1;\n        if (lo <= hi) yield rng(12', 'lo = mid2;\n        if (lo <= hi) yield rng(12'],
  ['ternary', "if (w === x) {\n        yield { type: 'compare', line: 9", "if (w === x) {\n        yield { type: 'compare', line: 4"],
  ['ternary', 'if (lo <= hi) yield rng(7, lo, hi', 'if (true) yield rng(7, lo, hi'],
  ['ternary', 'const mid2 = hi - d;', 'const mid2 = hi - d - (d > 0 ? 1 : 0);']
];

function run(T) {
  const real = fs.readFileSync;
  const cases = [];
  for (let n = 0; n <= 30; n++) { const a = []; for (let i = 0; i < n; i++) a.push(i * 3 + 2); for (let x = 0; x <= 3 * n + 3; x++) cases.push([a, x]); }
  [[5, 5, 5, 5, 5], [1, 4, 4, 4, 4, 4, 9, 12], [1, 2, 3, 6, 6, 6, 6, 9]].forEach(function (a) { for (let x = 0; x <= 13; x++) cases.push([a, x]); });
  const survived = [];
  MUT.forEach(function (mu, k) {
    const file = H.ROOT + '/js/algorithms/searching/' + mu[0] + '.js';
    const src = H.read('js/algorithms/searching/' + mu[0] + '.js');
    const mutated = src.replace(mu[1], mu[2]);
    if (mutated === src) { survived.push('#' + k + ' không áp dụng được (mẫu không khớp)'); return; }
    fs.readFileSync = function (p, enc) { return require('path').resolve(String(p)) === require('path').resolve(file) ? mutated : real.apply(fs, arguments); };
    let killed = false;
    try {
      const env = H.load();
      const id = mu[0] + '-search';
      const ref = Ref[mu[0]];
      for (let c = 0; c < cases.length && !killed; c++) {
        const got = env.AS.utils.collectSteps(env.AS.get(id), { array: cases[c][0].slice(), target: cases[c][1] });
        if (JSON.stringify(got.steps) !== JSON.stringify(ref(cases[c][0], cases[c][1]))) killed = true;
      }
    } catch (e) { killed = true; } finally { fs.readFileSync = real; }
    if (!killed) survived.push('#' + k + ' ' + mu[0] + ': ' + mu[2].slice(0, 50));
  });
  T.check('MUT-v080', survived.length === 0, survived.join(' | ') || MUT.length + ' đột biến (Exp ' + MUT.filter(function (m) { return m[0] === 'exponential'; }).length + ', Ter ' + MUT.filter(function (m) { return m[0] === 'ternary'; }).length + ') đều bị mô hình tham chiếu bắt trên ' + cases.length + ' ca');
}

module.exports = { run };
