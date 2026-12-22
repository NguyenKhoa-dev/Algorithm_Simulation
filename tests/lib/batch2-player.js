'use strict';
/* Kiểm tua/lùi nhất quán cho Merge Sort và Heap Sort (tiêu chí C6 của spec v0.4.0). */
const H = require('./harness');
const E = require('./batch2-expected');

const run = function (AS, id, input) { return AS.utils.collectSteps(AS.get(id), input); };

function playerTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const bad = [];
  E.NEW_IDS.forEach(function (id) {
    const input = [9, 3, 7, 3, 1, 8, 2, 8, 5];
    const steps = run(AS, id, input).steps;
    const mk = function () { return AS.createPlayer({ category: cat, steps: steps, initialState: cat.initState(input) }); };
    const p = mk();
    const ks = [steps.length, 3, steps.length - 1, 0, Math.floor(steps.length / 2), 1];
    ks.forEach(function (k) {
      p.seek(k);
      const q = mk();
      for (let i = 0; i < k; i++) q.stepForward();
      if (!H.eq(p.getState(), q.getState()) || !H.eq(p.getStats(), q.getStats())) bad.push(id + ' seek ' + k + ' khác chạy thẳng');
    });
  });
  T.check('C6b', bad.length === 0, bad.join('; ') || 'Merge, Heap: seek(k) cho 6 mốc giống hệt chạy thẳng tới bước k (state + stats)');
}

// M10: ca hồi quy L1 ([3,3,1] và [2,2,1])
function regressionTests(T, env) {
  const AS = env.AS;
  const cat = AS.getCategory('sorting');
  const sigv = function (s) { return H.sig(s) + (s.type === 'set' ? '=' + s.value : ''); };
  const typeCount = function (steps, t) { return steps.filter(function (s) { return s.type === t; }).length; };
  const finalStats = function (input) {
    return AS.createPlayer({ category: cat, steps: run(AS, 'merge-sort', input).steps, initialState: cat.initState(input) }).getFinalStats();
  };
  const d10 = [];
  [[3, 3, 1], [2, 2, 1]].forEach(function (inp) {
    const rs = run(AS, 'merge-sort', inp).steps;
    const sub = function (str) { return inp[0] === 3 ? str : str.replace(/\b3\b/g, '2'); };
    if (!H.eq(rs.map(sigv), E.REGRESSION_STEPS.map(function (x) { return inp[0] === 3 ? x : x.replace('=3', '=2'); }))) d10.push(JSON.stringify(inp) + ' chữ ký ' + rs.map(sigv).join(' '));
    if (inp[0] === 3) Object.keys(E.REGRESSION_MSGS).forEach(function (k) { if (rs[k - 1].msg !== sub(E.REGRESSION_MSGS[k])) d10.push('msg #' + k + ': "' + rs[k - 1].msg + '"'); });
    const cnt = { range: typeCount(rs, 'range'), compare: typeCount(rs, 'compare'), set: typeCount(rs, 'set'), markSorted: typeCount(rs, 'markSorted'), done: typeCount(rs, 'done') };
    if (!H.eq(cnt, { range: 4, compare: 2, set: 2, markSorted: 1, done: 1 })) d10.push(JSON.stringify(inp) + ' số step ' + JSON.stringify(cnt));
    const s2 = finalStats(inp);
    if (!H.eq([s2.comparisons, s2.swaps, s2.writes, s2.accesses], [2, 0, 2, 6])) d10.push(JSON.stringify(inp) + ' bộ đếm ' + [s2.comparisons, s2.swaps, s2.writes, s2.accesses]);
  });
  T.check('M10', d10.length === 0, d10.join(' | ') || 'Merge [3,3,1]: 10 step khớp §6.1 (chữ ký + 10 msg), 4/2/2/1/1, bộ đếm 2/0/2/6; [2,2,1] cùng chuỗi, bộ đếm 2/0/2/6');

}

module.exports = { playerTests, regressionTests };

