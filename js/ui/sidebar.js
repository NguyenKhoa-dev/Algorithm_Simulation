/* Thanh bên: tab nhóm, dữ liệu đầu vào (dựng từ inputSchema), chọn thuật toán, drawer mobile. */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});
  const MAX_SELECT = 6;

  function init(handlers) {
    const $ = ui.$;
    let cat = null;
    const sizeEl = $('input-size');
    const manualEl = $('input-manual');

    // ----- Tab nhóm -----
    function renderTabs() {
      const wrap = $('category-tabs');
      const tpl = $('tpl-category-tab').content.firstElementChild;
      wrap.textContent = '';
      AS.listCategories().forEach(function (c) {
        const tab = tpl.cloneNode(true);
        tab.dataset.categoryId = c.id;
        tab.querySelector('[data-role=label]').textContent = c.name;
        tab.querySelector('[data-role=icon]').setAttribute('data-lucide', c.icon);
        const active = cat && c.id === cat.id;
        tab.classList.toggle('is-active', !!active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        if (c.enabled) {
          tab.addEventListener('click', function () { if (!cat || c.id !== cat.id) handlers.onCategory(c.id); });
        } else {
          tab.classList.add('is-soon');
          tab.setAttribute('aria-disabled', 'true');
          tab.title = 'Sắp ra mắt';
          ui.show(tab.querySelector('[data-role=soon]'), true);
        }
        wrap.appendChild(tab);
      });
    }

    // ----- Dữ liệu đầu vào -----
    function radios() { return Array.prototype.slice.call(document.querySelectorAll('input[name="input-kind"]')); }
    // Sinh radio kiểu dữ liệu từ inputSchema.kinds (thứ tự khai báo)
    function renderKinds(defaultKind) {
      const list = $('input-kind-list');
      list.textContent = '';
      cat.inputSchema.kinds.forEach(function (k) {
        const value = k.alias || k.id;
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'input-kind';
        input.id = 'input-kind-' + value;
        input.value = value;
        input.checked = k.id === defaultKind;
        const span = document.createElement('span');
        span.textContent = k.label;
        label.appendChild(input);
        label.appendChild(span);
        list.appendChild(label);
      });
    }
    function currentKind() {
      const r = radios().filter(function (x) { return x.checked; })[0];
      const k = cat.inputSchema.kinds.filter(function (x) { return (x.alias || x.id) === (r && r.value); })[0];
      return k ? k.id : cat.inputSchema.defaultKind;
    }
    function generate() {
      showManualNote('');
      const size = Number(sizeEl.value);
      const kind = currentKind();
      handlers.onInput(cat.createInput({ size: size, kind: kind }), { source: 'generated', size: size, kind: kind });
    }
    const generateLater = AS.utils.debounce(generate, 150);

    function showManualError(msg) {
      const err = $('input-manual-error');
      err.textContent = msg || '';
      ui.show(err, !!msg);
      manualEl.classList.toggle('is-invalid', !!msg);
      if (msg) manualEl.setAttribute('aria-invalid', 'true'); else manualEl.removeAttribute('aria-invalid');
    }
    // Thông báo (không phải lỗi) từ parseInput().note
    function showManualNote(text) {
      $('input-manual-note-text').textContent = text || '';
      ui.show($('input-manual-note'), !!text);
    }
    function applyManual() {
      const r = cat.parseInput(manualEl.value);
      if (!r.ok) { showManualNote(''); showManualError(r.error); return; }
      showManualError('');
      showManualNote(r.note);
      $('input-size-value').textContent = String(r.value.length);
      sizeEl.value = String(AS.utils.clamp(r.value.length, Number(sizeEl.min), Number(sizeEl.max)));
      handlers.onInput(r.value, { source: 'manual' });
    }

    sizeEl.addEventListener('input', function () {
      $('input-size-value').textContent = sizeEl.value;
      generateLater();
    });
    $('input-kind-list').addEventListener('change', generate);
    $('btn-generate').addEventListener('click', generate);
    $('btn-apply-manual').addEventListener('click', applyManual);
    manualEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') applyManual(); });
    manualEl.addEventListener('input', function () { showManualError(''); showManualNote(''); });

    // ----- Giá trị cần tìm (chỉ khi nhóm có inputSchema.target) -----
    const targetEl = $('input-target');
    function showTargetError(msg) {
      const err = $('input-target-error');
      err.textContent = msg || '';
      ui.show(err, !!msg);
      targetEl.classList.toggle('is-invalid', !!msg);
      if (msg) targetEl.setAttribute('aria-invalid', 'true'); else targetEl.removeAttribute('aria-invalid');
    }
    function modeButtons() { return Array.prototype.slice.call($('target-modes').querySelectorAll('button')); }
    // Hiển thị giá trị cần tìm hiện tại và nút chế độ đang chọn ('manual' → không nút nào)
    function showTarget(target, mode) {
      targetEl.value = String(target);
      showTargetError('');
      modeButtons().forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'); });
    }
    function applyTarget() {
      const r = cat.parseTarget(targetEl.value);
      if (!r.ok) { showTargetError(r.error); return; }
      showTargetError('');
      handlers.onTargetValue(r.value);
    }
    function renderTarget(t) {
      ui.show($('target-block'), !!t);
      if (!t) return;
      $('input-target-label').textContent = t.label;
      targetEl.placeholder = t.placeholder || '';
      $('input-target-hint').textContent = t.hint || '';
      const wrap = $('target-modes');
      wrap.textContent = '';
      t.modes.forEach(function (m) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn target-mode';
        b.dataset.mode = m.id;
        b.setAttribute('aria-pressed', 'false');
        b.textContent = m.label;
        wrap.appendChild(b);
      });
    }
    $('btn-apply-target').addEventListener('click', applyTarget);
    targetEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') applyTarget(); });
    targetEl.addEventListener('input', function () { showTargetError(''); });
    $('target-modes').addEventListener('click', function (e) {
      const b = e.target.closest('button[data-mode]');
      if (b) handlers.onTargetMode(b.dataset.mode);
    });

    // ----- Danh sách thuật toán -----
    function checkedIds() {
      return Array.prototype.slice.call($('algo-list').querySelectorAll('input:checked')).map(function (c) {
        return c.closest('[data-algo-id]').dataset.algoId;
      });
    }
    function syncLimit() {
      const boxes = Array.prototype.slice.call($('algo-list').querySelectorAll('input'));
      const count = boxes.filter(function (b) { return b.checked; }).length;
      boxes.forEach(function (b) { b.disabled = !b.checked && count >= MAX_SELECT; });
      $('algo-count').textContent = count + '/' + MAX_SELECT;
      ui.show($('algo-limit-note'), count >= MAX_SELECT);
    }
    function renderAlgos(selectedIds) {
      const list = $('algo-list');
      const tpl = $('tpl-algo-item').content.firstElementChild;
      list.textContent = '';
      AS.listByCategory(cat.id).forEach(function (a) {
        const li = tpl.cloneNode(true);
        li.querySelector('[data-algo-id]').dataset.algoId = a.id;
        li.querySelector('[data-role=name]').textContent = a.name;
        li.querySelector('[data-role=complexity]').textContent = 'TB: ' + a.complexity.avg;
        li.querySelector('[data-role=checkbox]').checked = selectedIds.indexOf(a.id) >= 0;
        list.appendChild(li);
      });
      syncLimit();
    }
    function selectIds(ids) {
      renderAlgos(ids);
      handlers.onSelection(ids);
    }
    $('algo-list').addEventListener('change', function () {
      syncLimit();
      handlers.onSelection(checkedIds());
    });
    $('btn-select-all').addEventListener('click', function () {
      const all = AS.listByCategory(cat.id).map(function (a) { return a.id; });
      selectIds(all.slice(0, MAX_SELECT));
      if (all.length > MAX_SELECT) ui.show($('algo-limit-note'), true);
    });
    $('btn-select-none').addEventListener('click', function () { selectIds([]); });

    // ----- Drawer mobile -----
    const sidebar = $('sidebar');
    function drawer(open) {
      sidebar.classList.toggle('is-open', open);
      ui.show($('sidebar-backdrop'), open);
      $('btn-sidebar-open').setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    $('btn-sidebar-open').addEventListener('click', function () { drawer(true); });
    $('btn-sidebar-close').addEventListener('click', function () { drawer(false); });
    $('sidebar-backdrop').addEventListener('click', function () { drawer(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') drawer(false); });
    ui.show($('sidebar-backdrop'), false);

    // Nạp nhóm mới vào thanh bên
    function setCategory(c, state) {
      cat = c;
      const sc = c.inputSchema.size;
      sizeEl.min = String(sc.min);
      sizeEl.max = String(sc.max);
      sizeEl.step = String(sc.step);
      sizeEl.value = String(state.size);
      $('input-size-value').textContent = String(state.size);
      manualEl.placeholder = c.inputSchema.manual.placeholder;
      manualEl.value = '';
      showManualError('');
      showManualNote('');
      renderKinds(state.kind);
      renderTarget(c.inputSchema.target);
      if (c.inputSchema.target) showTarget(state.target, state.targetMode);
      renderTabs();
      renderAlgos(state.selectedIds);
      ui.refreshIcons();
    }

    return { setCategory: setCategory, showTarget: showTarget };
  }

  ui.sidebar = { init: init };
})(window.AlgoSim);
