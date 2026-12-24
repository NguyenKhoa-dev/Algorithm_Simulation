/* Kiểm tra trường tùy chọn "explain" của thuật toán khi đăng ký (không trạng thái, không DOM). */
(function (AS) {
  'use strict';

  // Giới hạn: chuỗi đơn [tối đa]; mảng [tối thiểu, tối đa, tối đa mỗi phần tử]
  const LIMITS = { idea: [280], steps: [3, 5, 140], pros: [1, 3, 120], cons: [1, 3, 120], whenToUse: [220] };
  const KEYS = Object.keys(LIMITS);
  const HTML_TAG = /<\/?[a-zA-Z!][^<>]*>/;
  const HTML_ENTITY = /&(#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);/;

  function checkText(id, name, s, max) {
    const pre = 'Thuật toán "' + id + '": "explain.' + name + '"';
    if (typeof s !== 'string' || s.trim() === '') throw new Error('[AlgoSim] ' + pre + ' phải là chuỗi không rỗng.');
    if (s.length > max) throw new Error('[AlgoSim] ' + pre + ' dài ' + s.length + ' ký tự, tối đa ' + max + '.');
    if (/[\r\n]/.test(s)) throw new Error('[AlgoSim] ' + pre + ' không được chứa xuống dòng.');
    if (HTML_TAG.test(s) || HTML_ENTITY.test(s)) {
      throw new Error('[AlgoSim] ' + pre + ' chỉ được chứa văn bản thuần (không HTML).');
    }
  }

  AS.checkExplain = function (algo) {
    const ex = algo.explain;
    if (ex === undefined) return;
    const id = algo.id;
    if (ex === null || typeof ex !== 'object' || Array.isArray(ex)) {
      throw new Error('[AlgoSim] Thuật toán "' + id + '": "explain" phải là object.');
    }
    Object.keys(ex).forEach(function (k) {
      if (KEYS.indexOf(k) < 0) throw new Error('[AlgoSim] Thuật toán "' + id + '": "explain" có khóa lạ "' + k + '".');
    });
    KEYS.forEach(function (k) {
      const lim = LIMITS[k];
      if (lim.length === 1) { checkText(id, k, ex[k], lim[0]); return; }
      const arr = ex[k];
      if (!Array.isArray(arr) || arr.length < lim[0] || arr.length > lim[1]) {
        throw new Error('[AlgoSim] Thuật toán "' + id + '": "explain.' + k + '" phải là mảng từ ' + lim[0] + ' đến ' + lim[1] + ' phần tử.');
      }
      arr.forEach(function (s, i) {
        if (typeof s !== 'string' || s.trim() === '') {
          throw new Error('[AlgoSim] Thuật toán "' + id + '": "explain.' + k + '[' + i + ']" phải là chuỗi không rỗng.');
        }
        checkText(id, k + '[' + i + ']', s, lim[2]);
      });
    });
  };
})(window.AlgoSim);
