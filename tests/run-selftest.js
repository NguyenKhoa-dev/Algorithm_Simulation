'use strict';
/* QA: chạy toàn bộ kiểm thử tự động. Dùng: node tests/run-selftest.js [--only=nhóm,...]  (thoát mã 1 nếu có lỗi) */
const H = require('./lib/harness');
const Static = require('./lib/static');
const Core = require('./lib/core-tests');
const Sort = require('./lib/sort-tests');
const V020 = require('./lib/stepmodel-tests');
const B1 = require('./lib/batch1-tests');
const B1S = require('./lib/batch1-static');
const B2 = require('./lib/batch2-tests');
const B2S = require('./lib/batch2-static');
const B3 = require('./lib/batch3-group');
const B3A = require('./lib/batch3-algos');
const B3E = require('./lib/batch3-examples');
const B3S = require('./lib/batch3-static');
const SG = require('./lib/search-group');
const SA = require('./lib/search-algos');
const SS = require('./lib/search-static');
const S2A = require('./lib/search2-algos');
const S2S = require('./lib/search2-static');
const S3A = require('./lib/search3-algos');
const S3S = require('./lib/search3-static');
const S3M = require('./lib/search3-mutation');
const GG = require('./lib/graph-group');
const GA = require('./lib/graph-algos');
const GS = require('./lib/graph-static');
const GM = require('./lib/graph-mutation');
const G1 = require('./lib/graph1-tests');
const G1G = require('./lib/graph1-group');
const G1R = require('./lib/graph1-regress');
const G1S = require('./lib/graph1-static');
const G1M = require('./lib/graph1-mutation');
const G2 = require('./lib/graph2-tests');
const G2D = require('./lib/graph2-data');
const G2S = require('./lib/graph2-state');
const G2T = require('./lib/graph2-static');
const G2L = require('./lib/graph2-labels');
const G2M = require('./lib/graph2-mutation');
const P1M = require('./lib/path1-meta');
const P1S = require('./lib/path1-seq');
const P1D = require('./lib/path1-data');
const P1T = require('./lib/path1-state');
const P1V = require('./lib/path1-verify');
const P1C = require('./lib/path1-contrast');
const P1X = require('./lib/path1-static');
const P1U = require('./lib/path1-mutation');
const P2Q = require('./lib/path2-seq');
const P2S = require('./lib/path2-state');
const P2F = require('./lib/path2-frozen');
const P2R = require('./lib/path2-render');
const P2X = require('./lib/path2-static');
const P2U = require('./lib/path2-mutation');
const EX = require('./lib/explain-tests');
const V = require('./lib/version');

// Lọc nhóm: node tests/run-selftest.js --only=batch1,static (mặc định chạy tất cả)
const onlyArg = process.argv.filter(function (a) { return a.indexOf('--only=') === 0; })[0];
const only = onlyArg ? onlyArg.slice(7).split(',') : null;
const want = function (g) { return !only || only.indexOf(g) >= 0; };

const results = [];
const T = {
  check: function (id, ok, evidence, warn) { results.push({ id: id, ok: !!ok, evidence: evidence, warn: !!warn }); }
};

function guard(name, fn, group) {
  if (group !== '*' && !want(group || name)) return;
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
    if (!sc && want('load')) {
      T.check('3', winKeys.length === 1 && winKeys[0] === 'AlgoSim' && leaked.length === 0 && typeof env.sandbox.document === 'undefined',
        'nạp ' + env.files.length + ' file không lỗi; window keys=' + winKeys + '; global rò rỉ=' + (leaked.join(',') || 'không'));
    }
    if (want('load')) {
      const r = env.AS.selfTest({ verbose: false });
      T.check('36/' + (sc ? 'structuredClone' : 'JSON-fallback'), r.ok && r.cases === V.SELFTEST_CASES, 'ok=' + r.ok + ' cases=' + r.cases);
    }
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
      guard('batch1', function () {
        const e = H.load();
        B1.registerTests(T, e); B1.stepTests(T, e); B1.formulaTests(T, e); B1.msgTests(T, e); B1.invariantTests(T, e); B1.stabilityTests(T, e);
      }, 'batch1');
      guard('batch2', function () {
        const e = H.load();
        B2.registerTests(T, e); B2.exampleTests(T, e); B2.edgeTests(T, e); B2.commonTests(T, e); B2.mergeInvariants(T, e); B2.heapInvariants(T, e); B2.playerTests(T, e);
      }, 'batch2');
    }
  }, '*');
});
guard('batch3', function () {
  const e = H.load();
  B3.run(T, e); B3A.metaTests(T, e); B3A.modelTests(T, e); B3A.ruleTests(T, e); B3E.run(T, e);
}, 'batch3');
guard('search', function () {
  const e = H.load();
  SG.dataTests(T, e); SG.stateTests(T, e); SG.registryTests(T, e); SA.metaTests(T, e); SA.exampleTests(T, e); SA.ruleTests(T, e);
  S2A.metaTests(T, e); S2A.exampleTests(T, e); S2A.ruleTests(T, e);
  S3A.metaTests(T, e); S3A.exampleTests(T, e); S3A.ruleTests(T, e);
}, 'search');
guard('static-search', function () { SS.run().concat(S2S.run(), S3S.run()).forEach(function (r) { results.push(r); }); }, 'search');
guard('graph', function () {
  const e = H.load();
  GG.dataTests(T, e); GG.applyTests(T, e); GG.metaTests(T, e); GG.validateTests(T, e); GG.registryTests(T, H.load());
  GA.metaTests(T, e); GA.exampleTests(T, e); GA.edgeTests(T, e); GA.randomTests(T, e);
}, 'graph');
guard('static-graph', function () { GS.run().forEach(function (r) { results.push(r); }); }, 'graph');
guard('graph-mutation', function () { GM.run(T); }, 'graph-mutation');
guard('graph1', function () {
  const e = H.load();
  G1.metaTests(T, e); G1.exampleTests(T, e); G1.edgeTests(T, e); G1.randomTests(T, e); G1.kahnNoSourceTests(T, e);
  G1G.registryTests(T, H.load()); G1G.stateTests(T, H.load());
  G1R.dagTests(T, H.load()); G1R.headTests(T, H.load()); G1R.selfTestTests(T, H.load()); G1R.conclusionTests(T, H.load());
}, 'graph1');
guard('static-graph1', function () { G1S.run().forEach(function (r) { results.push(r); }); }, 'graph1');
guard('graph1-mutation', function () { G1M.run(T); }, 'graph1-mutation');
guard('graph2', function () {
  const e = H.load();
  G2.metaTests(T, e); G2.exampleTests(T, e); G2.edgeTests(T, e); G2.randomTests(T, e);
  G2D.generationTests(T, e); G2D.parseTests(T, e); G2D.makeInputTests(T, e); G2D.regressionTests(T, e);
  G2S.validateTests(T, e); G2S.faultTests(T, e); G2S.stateTests(T, e); G2S.refTests(T, e); G2S.tamperTests(T, e); G2L.run(T, e);
}, 'graph2');
guard('static-graph2', function () { G2T.run().forEach(function (r) { results.push(r); }); }, 'graph2');
guard('graph2-mutation', function () { G2M.run(T); }, 'graph2-mutation');
guard('path1', function () {
  P1M.registryTests(T, H.load()); P1M.metaTests(T, H.load()); P1M.selfTestTests(T, H.load());
  const e = H.load();
  P1S.specTests(T, e); P1S.msgTests(T, e); P1S.boundTests(T, e); P1S.differentialTests(T, e); P1S.certTests(T, e);
  P1D.parseTests(T, e); P1D.generationTests(T, e); P1D.purityTests(T, e);
  P1T.faultTests(T, e); P1T.cloneTests(T, e); P1T.validateTests(T, e); P1T.tamperTests(T, e); P1T.playerTests(T, e);
  P1V.groupVerifyTests(T, e); P1V.algoVerifyTests(T, e);
}, 'path1');
guard('static-path1', function () { P1X.run().forEach(function (r) { results.push(r); }); P1C.run(T); }, 'path1');
guard('path1-mutation', function () { P1U.run(T); }, 'path1-mutation');
guard('path2', function () {
  const e = H.load();
  P2Q.specTests(T, e); P2Q.msgTests(T, e); P2Q.boundTests(T, e); P2Q.differentialTests(T, e); P2Q.certTests(T, e); P2Q.weightTests(T, e);
  P2S.faultTests(T, e); P2S.initTests(T, e); P2S.tamperTests(T, e); P2S.verifyTests(T, e); P2S.playerTests(T, e);
  P2F.run(T, e); P2R.run(T, e);
}, 'path2');
guard('static-path2', function () { P2X.run().forEach(function (r) { results.push(r); }); }, 'path2');
guard('path2-mutation', function () { P2U.run(T); }, 'path2-mutation');
guard('explain', function () { EX.run(T); }, 'explain');
guard('mutation', function () { S3M.run(T); }, 'mutation');
guard('static', function () { Static.run().forEach(function (r) { results.push(r); }); });
guard('static-batch1', function () { B1S.run().forEach(function (r) { results.push(r); }); });
guard('static-batch2', function () { B2S.run().forEach(function (r) { results.push(r); }); }, 'batch2');
guard('static-batch3', function () { B3S.run().forEach(function (r) { results.push(r); }); }, 'batch3');
guard('static-v020', function () { V020.staticV020(function (id, ok, ev) { results.push({ id: id, ok: !!ok, evidence: ev }); }); });

let fail = 0;
results.forEach(function (r) {
  if (!r.ok) fail++;
  console.log((!r.ok ? '[FAIL] ' : r.warn ? '[WARN] ' : '[PASS] ') + r.id + ': ' + r.evidence);
});
console.log('\nTổng: ' + results.length + ' kiểm tra, ' + (results.length - fail) + ' đạt, ' + fail + ' lỗi');
process.exitCode = fail ? 1 : 0;
