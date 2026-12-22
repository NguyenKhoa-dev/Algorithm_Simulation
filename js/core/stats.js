/* Bộ đếm thống kê: quy tắc tăng do từng nhóm khai báo qua statKeys, core không biết loại step. */
(function (AS) {
  'use strict';

  // Tạo bộ đếm với mọi key = 0, theo thứ tự statKeys
  function create(statKeys) {
    const counters = {};
    statKeys.forEach(function (e) { counters[e.key] = 0; });
    return counters;
  }

  // Áp một step lên bộ đếm
  function apply(counters, statKeys, step) {
    for (let i = 0; i < statKeys.length; i++) {
      const e = statKeys[i];
      counters[e.key] += e.inc[step.type] || 0;
    }
  }

  function clone(counters) {
    return Object.assign({}, counters);
  }

  AS.stats = { create: create, apply: apply, clone: clone };
})(window.AlgoSim);
