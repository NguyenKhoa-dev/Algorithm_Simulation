/* Panel "Tất cả các bước" (chỉ ở xem đơn): danh sách cuộn ảo, lọc theo loại bước, bấm để tua.
   Chỉ đọc mảng steps + player.index; mọi thay đổi vị trí đi qua clock (pause + seek). */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});
  const INITIAL_MSG = 'Trạng thái ban đầu, chưa áp dụng bước nào.';
  const OVERLAY_QUERY = '(max-width: 768px)'; // khớp ngưỡng chế độ phủ trong css/step-panel.css

  let clock = null;
  let src = null;           // { category, steps, player } | null
  let open = false;
  let filterId = 'all';
  let showFuture = false;
  let follow = true;        // danh sách bám theo dòng neo (bước hiện tại)
  let cursor = 0;           // dòng con trỏ (roving tabindex)
  let models = {};          // bộ nhớ đệm mô hình theo filterId
  let builtCatId = null;    // nhóm đã dựng nút lọc
  let curModel = null;      // mô hình đang dùng; curM = số dòng hiển thị; curK = bước hiện tại
  let curM = 0;
  let curK = 0;
  let list = null;
  let mql = null;
  let el = {};

  function fmt(n) { return AS.utils.formatNumber(n); }

  function model() {
    if (!models[filterId]) {
      const def = (src.category.stepFilters || []).filter(function (f) { return f.id === filterId; })[0] || null;
      models[filterId] = ui.stepModel.create(src.steps, def);
    }
    return models[filterId];
  }

  function rowEl(r) {
    for (let c = el.rows.firstElementChild; c; c = c.nextElementSibling) if (c._r === r) return c;
    return null;
  }

  function createRow() {
    const row = ui.$('tpl-step-row').content.firstElementChild.cloneNode(true);
    row._dot = row.querySelector('[data-role=dot]');
    row._no = row.querySelector('[data-role=no]');
    row._msg = row.querySelector('[data-role=msg]');
    row.tabIndex = -1;
    return row;
  }

  // Điền một dòng từ số bước m = rowAt(r)
  function fillRow(row, r) {
    if (!src || !curModel) return; // nguồn đã gỡ: không đọc steps
    const m = curModel.rowAt(r);
    const step = m > 0 ? src.steps[m - 1] : null;
    const msg = step ? step.msg : INITIAL_MSG;
    const type = step ? step.type : '';
    row.dataset.stepIndex = String(m);
    row.dataset.type = row._dot.dataset.type = type;
    row._no.textContent = '#' + m;
    row._msg.textContent = row.title = msg;
    const isCur = m === curK;
    row.classList.toggle('is-current', isCur);
    row.classList.toggle('is-future', m > curK);
    row.setAttribute('aria-selected', isCur ? 'true' : 'false');
    if (isCur) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current');
    row.setAttribute('aria-posinset', String(r + 1)); row.setAttribute('aria-setsize', String(curM));
  }

  // Đúng một dòng có tabindex=0: con trỏ, nếu không thì dòng neo, nếu không thì dòng đầu
  function applyRoving() {
    const pick = rowEl(cursor) || rowEl(curModel.anchorRow(curK)) || el.rows.firstElementChild;
    for (let c = el.rows.firstElementChild; c; c = c.nextElementSibling) c.tabIndex = c === pick ? 0 : -1;
  }

  function anchorVisible() {
    const a = curModel.anchorRow(curK);
    return a >= 0 && list.isRowFullyVisible(a);
  }

  // Hiện nút "Về bước hiện tại" khi có dòng neo nhưng nó ra khỏi khung nhìn
  function updateJump() { el.jump.hidden = curModel.anchorRow(curK) < 0 || anchorVisible(); }

  // Cập nhật toàn bộ theo bước hiện tại (không có vòng lặp O(N))
  function update() {
    if (!open || !src) return;
    curK = src.player.index;
    el.count.textContent = '(' + fmt(curK) + ' / ' + fmt(src.steps.length) + ')';
    curModel = model();
    curM = curModel.visibleCount(curK, showFuture);
    list.setCount(curM);
    cursor = Math.max(0, Math.min(cursor, curM - 1));
    const a = curModel.anchorRow(curK);
    if (follow && a >= 0 && !list.isRowFullyVisible(a)) list.scrollToRow(a, 'center');
    list.refresh(); applyRoving();
    el.empty.hidden = curM !== 0;
    updateJump();
  }

  // Đặt lại con trỏ về dòng neo và cuộn vào giữa (mở panel, đổi bộ lọc, dựng lại)
  function recenter() {
    if (!open || !src) return;
    follow = true;
    curK = src.player.index;
    curModel = model();
    const a = curModel.anchorRow(curK);
    cursor = Math.max(0, a);
    list.measure();
    list.setCount(curModel.visibleCount(curK, showFuture));
    list.scrollToRow(a, 'center'); update();
  }

  function focusRow(r) {
    const row = rowEl(r);
    if (row) row.focus({ preventScroll: true });
    return !!row;
  }

  // ---------- Mở / đóng ----------
  function setOpenAttrs(on) {
    el.panel.classList.toggle('is-open', on);
    if (on) el.panel.removeAttribute('aria-hidden'); else el.panel.setAttribute('aria-hidden', 'true');
    el.panel.setAttribute('aria-modal', String(on && mql.matches));
    el.openBtn.setAttribute('aria-expanded', String(on));
  }

  function openPanel() {
    if (open || !src || el.openBtn.disabled) return;
    open = true; setOpenAttrs(true); recenter();
    if (!focusRow(curModel.anchorRow(curK))) el.close.focus();
  }

  function closePanel() {
    if (!open) return;
    const inside = el.panel.contains(document.activeElement);
    open = false; setOpenAttrs(false);
    if (inside || mql.matches) {
      const visible = el.openBtn.offsetParent !== null && !el.openBtn.disabled;
      const main = ui.$('main-area');
      if (!visible && !main.hasAttribute('tabindex')) main.tabIndex = -1;
      (visible ? el.openBtn : main).focus();
    }
  }

  function toggle() { if (open) closePanel(); else openPanel(); }

  // ---------- Nguồn dữ liệu ----------
  function buildFilters(cat) {
    const defs = [{ id: 'all', label: 'Tất cả' }].concat(cat.stepFilters || []);
    const tpl = ui.$('tpl-step-filter').content.firstElementChild;
    el.filters.textContent = '';
    defs.forEach(function (d) {
      const node = tpl.cloneNode(true);
      const input = node.querySelector('[data-role=input]');
      input.value = d.id; input.checked = d.id === filterId;
      node.querySelector('[data-role=label]').textContent = d.label;
      el.filters.appendChild(node);
    });
    ui.show(el.filters, !!(cat.stepFilters && cat.stepFilters.length));
    builtCatId = cat.id;
  }

  // Gọi ở đầu rebuild: ngừng đọc dữ liệu cũ nhưng nhớ trạng thái mở
  function detach() {
    src = null; curModel = null; curM = 0;
    if (list) { list.setCount(0); list.refresh(); }
  }

  // Gọi ở cuối rebuild: nguồn mới (hoặc null: so sánh / rỗng / lỗi)
  function setSource(s) {
    src = s;
    models = {};
    el.openBtn.disabled = !s;
    if (!s) { closePanel(); return; }
    const cat = s.category;
    const known = (cat.stepFilters || []).some(function (f) { return f.id === filterId; });
    if (!known) filterId = 'all';
    if (builtCatId !== cat.id) buildFilters(cat);
    else Array.prototype.forEach.call(el.filters.querySelectorAll('input'), function (i) { i.checked = i.value === filterId; });
    if (open) recenter();
  }

  // ---------- Tương tác ----------
  function seekTo(m, r) {
    clock.pause(); clock.seek(m);
    cursor = r; follow = true;
    update();
  }

  function onRowsClick(e) {
    const row = e.target.closest('.step-row');
    if (row && src) seekTo(Number(row.dataset.stepIndex), row._r);
  }

  function moveCursor(to) {
    cursor = Math.max(0, Math.min(curM - 1, to));
    list.scrollToRow(cursor, 'nearest');
    list.refresh(); applyRoving();
    follow = cursor === curModel.anchorRow(curK);
    if (!focusRow(cursor)) el.viewport.focus({ preventScroll: true });
    updateJump();
  }

  function onListKey(e) {
    if (!src || curM === 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    const page = Math.max(1, Math.floor(el.viewport.clientHeight / list.rowHeight()));
    const onRow = e.target.closest('.step-row');
    const from = onRow ? onRow._r : cursor;
    const moves = { ArrowUp: from - 1, ArrowDown: from + 1, Home: 0, End: curM - 1, PageUp: from - page, PageDown: from + page };
    if (e.key === 'Enter') {
      e.preventDefault();
      const r = Math.max(0, Math.min(curM - 1, from));
      seekTo(curModel.rowAt(r), r);
    } else if (moves[e.key] !== undefined) {
      e.preventDefault();
      moveCursor(moves[e.key]);
    }
  }

  function onUserScroll() {
    if (!open || !src) return;
    follow = anchorVisible();
    updateJump();
  }

  // Chế độ phủ (mobile): giữ Tab trong panel
  function trapTab(e) {
    if (!mql.matches || e.key !== 'Tab') return;
    const items = Array.prototype.filter.call(
      el.panel.querySelectorAll('button:not([disabled]):not([hidden]), input:not([disabled]), [tabindex]'),
      function (n) { return n.tabIndex >= 0 && !(n.type === 'radio' && !n.checked) && n.offsetParent !== null; });
    if (!items.length) return;
    const edge = items[e.shiftKey ? 0 : items.length - 1];
    if (document.activeElement === edge || items.indexOf(document.activeElement) < 0) {
      e.preventDefault();
      items[e.shiftKey ? items.length - 1 : 0].focus();
    }
  }

  function onDocKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (open && (el.panel.contains(e.target) || !ui.isEditable(e.target))) { e.preventDefault(); closePanel(); }
    } else if ((e.key === 'l' || e.key === 'L') && !e.repeat) {
      if (ui.isEditable(e.target) || !src || el.openBtn.disabled || clock.status() === 'empty') return;
      e.preventDefault(); toggle();
    }
  }

  function init(c) {
    const $ = ui.$;
    clock = c;
    el = {
      panel: $('step-panel'), openBtn: $('btn-step-panel-open'), close: $('btn-step-panel-close'),
      filters: $('step-panel-filters'), future: $('step-panel-show-future'), viewport: $('step-panel-viewport'),
      spacer: $('step-panel-spacer'), rows: $('step-panel-rows'), jump: $('btn-step-panel-jump'),
      empty: $('step-panel-empty'), count: $('step-panel-count')
    };
    mql = window.matchMedia(OVERLAY_QUERY);
    el.viewport.tabIndex = -1;
    el.openBtn.disabled = true;
    el.openBtn.setAttribute('aria-keyshortcuts', 'L');
    list = ui.createVirtualList({ viewport: el.viewport, spacer: el.spacer, rows: el.rows,
      createRow: createRow, fillRow: fillRow, onUserScroll: onUserScroll });

    el.openBtn.addEventListener('click', toggle);
    el.close.addEventListener('click', closePanel);
    el.rows.addEventListener('click', onRowsClick);
    el.viewport.addEventListener('keydown', onListKey);
    el.panel.addEventListener('keydown', trapTab);
    el.filters.addEventListener('change', function (e) { filterId = e.target.value; recenter(); });
    el.future.addEventListener('change', function () { showFuture = el.future.checked; recenter(); });
    el.jump.addEventListener('click', function () {
      const a = curModel.anchorRow(curK);
      follow = true; list.scrollToRow(a, 'center'); update(); focusRow(a);
    });
    document.addEventListener('keydown', onDocKey);
    clock.on('tick', update);

    mql.addEventListener('change', function () { if (open) { setOpenAttrs(true); recenter(); } });
    if (typeof ResizeObserver === 'function') {
      let pending = false;
      new ResizeObserver(function () {
        if (!open || pending) return;
        pending = true;
        requestAnimationFrame(function () { pending = false; list.measure(); update(); });
      }).observe(el.viewport);
    }
  }

  // Móc kiểm thử: chỉ đọc, không side effect
  function inspect() {
    const range = list ? list.getRange() : { first: 0, last: -1 };
    return { open: open, filterId: filterId, showFuture: showFuture, follow: follow, rowCount: curM,
      anchorRow: open && src && curModel ? curModel.anchorRow(curK) : -1,
      firstRendered: range.first, lastRendered: range.last, rowHeight: list ? list.rowHeight() : 0 };
  }

  ui.stepPanel = { init: init, detach: detach, setSource: setSource, inspect: inspect };
})(window.AlgoSim);
