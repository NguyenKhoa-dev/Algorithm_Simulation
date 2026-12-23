/* AlgoSim.selfTest(): kiểm thử tự động mọi thuật toán của mọi nhóm đang bật (không đụng DOM). */
(function (AS) {
  'use strict';

  const U = AS.utils;

  // Kiểm tra từng step; trả về mô tả lỗi hoặc null
  function checkSteps(cat, algo, steps, input) {
    const n = algo.pseudocode.length;
    let doneCount = 0;
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      const tag = 'Step #' + (i + 1) + ': ';
      if (cat.stepTypes.indexOf(s.type) < 0) return tag + 'type "' + s.type + '" không hợp lệ.';
      if (typeof s.msg !== 'string' || s.msg.length === 0) return tag + 'thiếu msg.';
      if (s.type === 'done') {
        doneCount++;
        if (s.line !== null) return tag + 'step done phải có line = null.';
      } else if (!Number.isInteger(s.line) || s.line < 1 || s.line > n) {
        return tag + 'line ngoài phạm vi 1..' + n + '.';
      }
      const err = cat.test.validateStep(s, input);
      if (err) return tag + err;
    }
    if (steps.length === 0 || steps[steps.length - 1].type !== 'done') return 'Step cuối không phải done.';
    if (doneCount !== 1) return 'Có ' + doneCount + ' step done (phải đúng 1).';
    return null;
  }

  // Tua tới k rồi m, so với player mới chạy tuần tự m bước
  function checkSeek(cat, algo, steps, input, rng) {
    const make = function () {
      return AS.createPlayer({ category: cat, steps: steps, initialState: cat.initState(input, algo) });
    };
    const p = make();
    for (let r = 0; r < 2; r++) {
      const k = U.randomInt(rng, 0, p.total);
      const m = U.randomInt(rng, 0, k);
      p.seek(k);
      p.seek(m);
      const ref = make();
      for (let i = 0; i < m; i++) ref.stepForward();
      if (!U.deepEqual(p.getState(), ref.getState()) || !U.deepEqual(p.getStats(), ref.getStats())) {
        return 'Tua tới ' + k + ' rồi ' + m + ' cho kết quả khác chạy tuần tự.';
      }
    }
    return null;
  }

  function checkCase(cat, algo, input, rng) {
    const orig = U.clone(input);
    const r1 = U.collectSteps(algo, input);
    if (r1.error) return r1.error;
    const r2 = U.collectSteps(algo, input);
    if (!U.deepEqual(r1.steps, r2.steps)) return 'Không tất định: hai lần chạy cho step khác nhau.';
    const bad = checkSteps(cat, algo, r1.steps, input);
    if (bad) return bad;
    if (!U.deepEqual(input, orig)) return 'Dữ liệu đầu vào bị thay đổi.';
    const player = AS.createPlayer({ category: cat, steps: r1.steps, initialState: cat.initState(input, algo) });
    player.seek(player.total);
    const v = cat.test.verify(input, player.getState());
    if (v) return v;
    // Kiểm riêng của thuật toán (tùy chọn)
    if (typeof algo.verify === 'function') {
      const own = algo.verify(input, player.getState());
      if (own) return own;
    }
    return checkSeek(cat, algo, r1.steps, input, rng);
  }

  function report(result, rows) {
    if (result.ok) {
      console.info('[AlgoSim] selfTest PASS: ' + result.algorithms + ' thuật toán, ' + result.cases + ' ca, 0 lỗi');
      console.table(rows);
      return;
    }
    result.failures.slice(0, 20).forEach(function (f) {
      console.error('[AlgoSim] selfTest FAIL ' + f.algorithm + ' / "' + f.caseName + '": ' + f.reason);
    });
    console.error('[AlgoSim] selfTest FAIL: ' + result.algorithms + ' thuật toán, ' +
      result.cases + ' ca, ' + result.failures.length + ' lỗi');
  }

  function selfTest(options) {
    const o = Object.assign({ seed: 20261222, randomCases: 30, verbose: true }, options || {});
    const rng = U.createRng(o.seed);
    const failures = [];
    const rows = [];
    let algorithms = 0;
    let cases = 0;

    AS.listCategories().filter(function (c) { return c.enabled; }).forEach(function (cat) {
      let list = [];
      try {
        list = cat.test.inputs(rng, o.randomCases);
      } catch (e) {
        failures.push({ algorithm: '(' + cat.id + ')', caseName: 'inputs', reason: 'Lỗi tạo input: ' + e.message, input: null });
      }
      AS.listByCategory(cat.id).forEach(function (algo) {
        algorithms++;
        const row = { 'Thuật toán': algo.name, 'Số ca': 0, 'Đạt': 0, 'Lỗi': 0 };
        list.forEach(function (c) {
          // Bỏ ca có tùy chọn không thỏa "requires" của thuật toán (không tính vào số ca)
          if (AS.unmetRequirement(algo, c.options || {}) !== null) return;
          cases++;
          row['Số ca']++;
          let reason = null;
          try { reason = checkCase(cat, algo, c.input, rng); } catch (e) { reason = 'Ngoại lệ: ' + e.message; }
          if (reason) {
            row['Lỗi']++;
            failures.push({ algorithm: algo.id, caseName: c.name, reason: reason, input: c.input });
          } else {
            row['Đạt']++;
          }
        });
        if (row['Số ca'] === 0) {
          row['Lỗi']++;
          failures.push({ algorithm: algo.id, caseName: '(không có ca)', reason: 'Không có ca kiểm thử nào thỏa "requires".', input: null });
        }
        rows.push(row);
      });
    });

    const result = { ok: failures.length === 0, algorithms: algorithms, cases: cases, failures: failures };
    if (o.verbose) report(result, rows);
    return result;
  }

  AS.selfTest = selfTest;
})(window.AlgoSim);
