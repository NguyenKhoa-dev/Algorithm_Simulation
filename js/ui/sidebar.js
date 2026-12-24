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
    const extras = ui.inputExtras.init(handlers); // khối giá trị cần tìm + tùy chọn
    let options = {}; // giá trị tùy chọn hiện tại của nhóm (để làm mờ thuật toán không hợp)
    // Chữ gốc trong HTML, khôi phục khi nhóm không khai báo nhãn riêng
    const sizeLabel0 = $('input-size-label').textContent;
    const manualLabel0 = $('input-manual-label').textContent;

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
    // Nhãn kích thước luôn bằng giá trị slider (= kích thước dữ liệu sinh ra)
    function syncSizeLabel() { $('input-size-value').textContent = sizeEl.value; }
    // Kẹp vào [min, max] và làm tròn theo step của slider
    function snapToSlider(v) {
      const min = Number(sizeEl.min);
      const step = Number(sizeEl.step) || 1;
      const snapped = min + Math.round((v - min) / step) * step;
      return AS.utils.clamp(snapped, min, Number(sizeEl.max));
    }
    function generate() {
      showManualNote('');
      syncSizeLabel();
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
      const size = cat.sizeOf ? cat.sizeOf(r.value) : r.value.length;
      $('input-size-value').textContent = String(size);
      sizeEl.value = String(snapToSlider(size));
      handlers.onInput(r.value, { source: 'manual' });
    }

    sizeEl.addEventListener('input', function () {
      syncSizeLabel();
      generateLater();
    });
    $('input-kind-list').addEventListener('change', generate);
    $('btn-generate').addEventListener('click', generate);
    $('btn-apply-manual').addEventListener('click', applyManual);
    manualEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') applyManual(); });
    manualEl.addEventListener('input', function () { showManualError(''); showManualNote(''); });

    // ----- Danh sách thuật toán -----
    function checkedIds() {
      return Array.prototype.slice.call($('algo-list').querySelectorAll('input:checked')).map(function (c) {
        return c.closest('[data-algo-id]').dataset.algoId;
      });
    }
    // Thông báo tự bỏ chọn (rỗng = ẩn); đặt chữ sau khi hiện để vùng thông báo đọc được
    function showDropNote(text) {
      const el = $('algo-drop-note');
      ui.show(el, !!text);
      el.textContent = text || '';
    }
    function isAvailable(id) { return AS.unmetRequirement(AS.get(id), options) === null; }
    function syncLimit() {
      const boxes = Array.prototype.slice.call($('algo-list').querySelectorAll('input'));
      const count = boxes.filter(function (b) { return b.checked; }).length;
      boxes.forEach(function (b) {
        const id = b.closest('[data-algo-id]').dataset.algoId;
        b.disabled = !isAvailable(id) || (!b.checked && count >= MAX_SELECT);
      });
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
        const reason = AS.unmetRequirement(a, options);
        const label = li.querySelector('[data-algo-id]');
        const hint = li.querySelector('[data-role=hint]');
        label.classList.toggle('is-unavailable', !!reason);
        if (reason) { label.setAttribute('aria-disabled', 'true'); label.title = reason; } else label.removeAttribute('aria-disabled');
        hint.textContent = reason || '';
        ui.show(hint, !!reason);
        li.querySelector('[data-role=checkbox]').checked = !reason && selectedIds.indexOf(a.id) >= 0;
        list.appendChild(li);
      });
      syncLimit();
    }
    function selectIds(ids) {
      renderAlgos(ids);
      handlers.onSelection(ids);
    }
    $('algo-list').addEventListener('change', function () {
      showDropNote('');
      syncLimit();
      handlers.onSelection(checkedIds());
    });
    $('btn-select-all').addEventListener('click', function () {
      showDropNote('');
      const all = AS.listByCategory(cat.id).map(function (a) { return a.id; }).filter(isAvailable);
      selectIds(all.slice(0, MAX_SELECT));
      if (all.length > MAX_SELECT) ui.show($('algo-limit-note'), true);
    });
    $('btn-select-none').addEventListener('click', function () { showDropNote(''); selectIds([]); });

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

    // Dựng lại danh sách sau khi đổi tùy chọn (mờ/bỏ mờ), kèm thông báo tự bỏ chọn nếu có
    function refreshAlgos(selectedIds, opts, note) {
      options = opts || {};
      renderAlgos(selectedIds);
      showDropNote(note);
    }

    // Nạp nhóm mới vào thanh bên
    function setCategory(c, state) {
      cat = c;
      options = state.options || {};
      showDropNote('');
      const sc = c.inputSchema.size;
      sizeEl.min = String(sc.min);
      sizeEl.max = String(sc.max);
      sizeEl.step = String(sc.step);
      sizeEl.value = String(state.size);
      $('input-size-value').textContent = String(state.size);
      const mn = c.inputSchema.manual;
      $('input-size-label').textContent = sc.label || sizeLabel0;
      $('input-manual-label').textContent = mn.inputLabel || manualLabel0;
      manualEl.setAttribute('inputmode', mn.inputMode || 'numeric');
      const hint = $('input-manual-hint');
      hint.textContent = mn.inputHint || '';
      ui.show(hint, !!mn.inputHint);
      manualEl.placeholder = mn.placeholder;
      manualEl.value = '';
      showManualError('');
      showManualNote('');
      renderKinds(state.kind);
      extras.setCategory(c, state);
      renderTabs();
      renderAlgos(state.selectedIds);
      ui.refreshIcons();
    }

    return { setCategory: setCategory, showTarget: extras.showTarget, refreshAlgos: refreshAlgos };
  }

  ui.sidebar = { init: init };
})(window.AlgoSim);
