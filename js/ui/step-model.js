/* Mô hình dữ liệu của danh sách "Tất cả các bước": thuần, KHÔNG dùng DOM (kiểm thử được trong Node).
   Dòng #m = trạng thái sau khi áp steps[m-1]; dòng #0 = trạng thái ban đầu (chỉ ở bộ lọc "Tất cả"). */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});

  // Số phần tử <= x của mảng tăng dần arr (tìm nhị phân O(log N))
  function upperBound(arr, x) {
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (arr[mid] <= x) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  // filter: null = "Tất cả" | { id, types }
  function create(steps, filter) {
    const total = steps.length;
    let matches = null; // Int32Array các số bước khớp (null = "Tất cả": 0..total)
    if (filter) {
      const set = {};
      filter.types.forEach(function (t) { set[t] = true; });
      const tmp = new Int32Array(total);
      let n = 0;
      for (let m = 1; m <= total; m++) {
        if (set[steps[m - 1].type] === true) tmp[n++] = m;
      }
      matches = tmp.slice(0, n);
    }
    const matchCount = matches ? matches.length : total + 1;

    function clampK(k) { return Math.max(0, Math.min(total, Math.round(k))); }
    // Số dòng khớp có số bước <= k
    function countUpTo(k) {
      k = clampK(k);
      return matches ? upperBound(matches, k) : k + 1;
    }

    return {
      matchCount: matchCount,
      visibleCount: function (k, showFuture) {
        return showFuture ? matchCount : countUpTo(k);
      },
      rowAt: function (r) {
        if (!(r >= 0 && r < matchCount)) return -1;
        return matches ? matches[r] : r;
      },
      rowOf: function (m) {
        if (!(m >= 0 && m <= total)) return -1;
        if (!matches) return m;
        const p = upperBound(matches, m) - 1;
        return p >= 0 && matches[p] === m ? p : -1;
      },
      anchorRow: function (k) { return countUpTo(k) - 1; }
    };
  }

  ui.stepModel = { create: create, upperBound: upperBound };
})(window.AlgoSim);
