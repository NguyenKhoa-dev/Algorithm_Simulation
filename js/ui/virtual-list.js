/* Danh sách cuộn ảo dùng chung (không biết gì về step): chiều cao dòng cố định,
   chỉ giữ trong DOM các dòng nằm trong cửa sổ nhìn thấy + đệm 8 dòng mỗi phía, tái dùng phần tử dòng. */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});
  const BUFFER = 8;          // số dòng đệm mỗi phía
  const DEFAULT_ROW_H = 36;  // dự phòng khi không đọc được --history-row-h

  // opts: { viewport, spacer, rows, createRow() -> element, fillRow(el, r), onUserScroll() }
  function create(opts) {
    const viewport = opts.viewport;
    const spacer = opts.spacer;
    const rows = opts.rows;
    const pool = [];
    let count = 0;
    let rowH = DEFAULT_ROW_H;
    let first = 0;
    let last = -1;
    let expectedTop = null; // scrollTop do chương trình đặt (để phân biệt với cuộn của người dùng)
    let rafId = 0;

    // Đọc chiều cao dòng từ token CSS, dự phòng đo dòng đầu rồi mới tới 36
    function measure() {
      let h = parseFloat(getComputedStyle(viewport).getPropertyValue('--history-row-h'));
      if (!(h > 0) && pool.length > 0) h = pool[0].offsetHeight;
      rowH = h > 0 ? h : DEFAULT_ROW_H;
      return rowH;
    }

    function maxScroll() { return Math.max(0, count * rowH - viewport.clientHeight); }

    // Vẽ lại cửa sổ dòng; focus được giữ đúng dòng logic (không rơi về body)
    function refresh() {
      const st = viewport.scrollTop;
      const active = document.activeElement;
      const focusedR = (active && active.parentNode === rows && active._r !== undefined) ? active._r : -1;
      first = Math.max(0, Math.floor(st / rowH) - BUFFER);
      last = Math.min(count - 1, Math.ceil((st + viewport.clientHeight) / rowH) + BUFFER - 1);
      const need = Math.max(0, last - first + 1);
      while (pool.length < need) pool.push(opts.createRow());
      for (let i = 0; i < need; i++) {
        const el = pool[i];
        el._r = first + i;
        opts.fillRow(el, first + i);
        if (el.parentNode !== rows) rows.appendChild(el);
      }
      for (let i = need; i < pool.length; i++) {
        if (pool[i].parentNode === rows) rows.removeChild(pool[i]);
      }
      rows.style.transform = 'translateY(' + (first * rowH) + 'px)';
      if (focusedR >= 0) {
        const target = focusedR >= first && focusedR <= last ? pool[focusedR - first] : null;
        if (target) { if (document.activeElement !== target) target.focus({ preventScroll: true }); }
        else viewport.focus({ preventScroll: true });
      }
    }

    function setCount(m) {
      count = Math.max(0, m);
      spacer.style.height = (count * rowH) + 'px';
      if (viewport.scrollTop > maxScroll()) setScrollTop(maxScroll()); // co lại: kẹp có chủ đích
    }

    function setScrollTop(v) {
      v = Math.max(0, Math.min(maxScroll(), v));
      if (Math.abs(viewport.scrollTop - v) < 1) return;
      viewport.scrollTop = v;
      expectedTop = viewport.scrollTop;
    }

    function isRowFullyVisible(r) {
      const top = r * rowH;
      return top >= viewport.scrollTop && top + rowH <= viewport.scrollTop + viewport.clientHeight;
    }

    // mode: 'center' (đưa vào giữa) | 'nearest' (cuộn tối thiểu cho nằm trọn)
    function scrollToRow(r, mode) {
      if (r < 0) { setScrollTop(0); return; }
      const top = r * rowH;
      const ch = viewport.clientHeight;
      if (mode === 'center') { setScrollTop(top - (ch - rowH) / 2); return; }
      if (top < viewport.scrollTop) setScrollTop(top);
      else if (top + rowH > viewport.scrollTop + ch) setScrollTop(top + rowH - ch);
    }

    function schedule() {
      if (rafId) return;
      rafId = requestAnimationFrame(function () { rafId = 0; refresh(); });
    }

    function onScroll() {
      const programmatic = expectedTop !== null && Math.abs(viewport.scrollTop - expectedTop) < 1;
      expectedTop = null;
      schedule();
      if (!programmatic && opts.onUserScroll) opts.onUserScroll();
    }
    viewport.addEventListener('scroll', onScroll, { passive: true });

    measure();
    return {
      measure: measure,
      setCount: setCount,
      refresh: refresh,
      isRowFullyVisible: isRowFullyVisible,
      scrollToRow: scrollToRow,
      rowHeight: function () { return rowH; },
      getRange: function () { return { first: first, last: last }; },
      destroy: function () {
        viewport.removeEventListener('scroll', onScroll);
        if (rafId) cancelAnimationFrame(rafId);
      }
    };
  }

  ui.createVirtualList = create;
})(window.AlgoSim);
