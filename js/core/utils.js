/* Tiện ích dùng chung: sao chép, so sánh sâu, số ngẫu nhiên có seed, thu thập step. */
(function (AS) {
  'use strict';

  // Sao chép sâu
  function clone(x) {
    if (typeof structuredClone === 'function') return structuredClone(x);
    return JSON.parse(JSON.stringify(x));
  }

  // So sánh sâu cho số, chuỗi, boolean, null, mảng, object thường
  function deepEqual(a, b) {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
      return a !== a && b !== b; // cả hai đều NaN
    }
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const ka = Object.keys(a);
    const kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (let i = 0; i < ka.length; i++) {
      const k = ka[i];
      if (!Object.prototype.hasOwnProperty.call(b, k) || !deepEqual(a[k], b[k])) return false;
    }
    return true;
  }

  // mulberry32: số giả ngẫu nhiên trong [0, 1), cùng seed cho cùng kết quả
  function createRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Số nguyên đều trong [min, max]
  function randomInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function clamp(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  // Trì hoãn gọi hàm cho tới khi ngừng kích hoạt trong ms mili giây
  function debounce(fn, ms) {
    let timer = null;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, ms);
    };
  }

  // Định dạng kiểu Việt Nam: 19900 -> "19.900"
  function formatNumber(n) {
    return n.toLocaleString('vi-VN');
  }

  // Chạy generator của thuật toán và thu toàn bộ step vào mảng
  function collectSteps(algo, input, opts) {
    const maxSteps = (opts && opts.maxSteps) || 200000;
    const steps = [];
    try {
      const it = algo.run(clone(input));
      for (let r = it.next(); !r.done; r = it.next()) {
        steps.push(r.value);
        if (steps.length > maxSteps) {
          return { steps: [], error: 'Thuật toán vượt quá ' + formatNumber(maxSteps) + ' bước, đã dừng.' };
        }
      }
    } catch (err) {
      return { steps: [], error: 'Lỗi khi chạy thuật toán: ' + err.message };
    }
    return { steps: steps, error: null };
  }

  AS.utils = {
    clone: clone, deepEqual: deepEqual, createRng: createRng, randomInt: randomInt,
    clamp: clamp, debounce: debounce, formatNumber: formatNumber, collectSteps: collectSteps
  };
})(window.AlgoSim);
