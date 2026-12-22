'use strict';
/* QA: chạy toàn bộ kiểm thử tự động. Dùng: node tests/run-selftest.js  (thoát mã 1 nếu có lỗi) */
const H = require('./lib/harness');
const Static = require('./lib/static');
const Core = require('./lib/core-tests');
const Sort = require('./lib/sort-tests');
const V020 = require('./lib/stepmodel-tests');

const results = [];
const T = {
  check: function (id, ok, evidence) { results.push({ id: id, ok: !!ok, evidence: evidence }); }
};

function guard(name, fn) {
  try { fn(); } catch (e) { T.check(name + '/EXCEPTION', false, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e)); }
}

// 3 + môi trường chính. Chạy 2 lượt: structuredClone giả (JSON) và thật, kết quả phải như nhau
[false, true].forEach(function (sc) {
  guard('load', function () {
    const env = H.load({ structuredClone: sc });
    const leaked = Object.keys(env.sandbox).filter(function (k) {
      return ['window', 'console', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'structuredClone'].indexOf(k) < 0;
    });
    const winKeys = Object.keys(env.window);
    if (!sc) {
      T.check('3', winKeys.length === 1 && winKeys[0] === 'AlgoSim' && leaked.length === 0 && typeof env.sandbox.document === 'undefined',
        'nạp ' + env.files.length + ' file không lỗi; window keys=' + winKeys + '; global rò rỉ=' + (leaked.join(',') || 'không'));
    }
    const r = env.AS.selfTest({ verbose: false });
    T.check('36/' + (sc ? 'structuredClone' : 'JSON-fallback'), r.ok && r.cases === 82, 'ok=' + r.ok + ' cases=' + r.cases);
    if (!sc) {
      guard('registry', function () { Core.registryTests(T, H.load()); });
      guard('stepFilters', function () { V020.registryFilterTests(T, H.load()); });
      guard('stepModel', function () { V020.modelTests(T, H.load()); });
      guard('stats', function () { Core.statsTests(T, H.load()); });
      guard('player', function () { Core.playerTests(T, H.load()); });
      guard('clock', function () { Core.clockTests(T, H.load()); });
      guard('applyStep', function () { Sort.applyStepTests(T, H.load()); });
      guard('createInput', function () { Sort.createInputTests(T, H.load()); });
      guard('algorithms', function () { Sort.algorithmTests(T, H.load()); });
      guard('examples', function () { Sort.exampleAndEdgeTests(T, H.load()); });
      guard('selfTest', function () { Sort.selfTestTests(T); });
    }
  });
});
guard('static', function () { Static.run().forEach(function (r) { results.push(r); }); });
guard('static-v020', function () { V020.staticV020(function (id, ok, ev) { results.push({ id: id, ok: !!ok, evidence: ev }); }); });

let fail = 0;
results.forEach(function (r) {
  if (!r.ok) fail++;
  console.log((!r.ok ? '[FAIL] ' : r.warn ? '[WARN] ' : '[PASS] ') + r.id + ': ' + r.evidence);
});
console.log('\nTổng: ' + results.length + ' kiểm tra, ' + (results.length - fail) + ' đạt, ' + fail + ' lỗi');
process.exitCode = fail ? 1 : 0;
