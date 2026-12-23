/* Phần dữ liệu đầu vào mở rộng của thanh bên: khối "giá trị cần tìm / đỉnh bắt đầu" và khối công tắc tùy chọn. */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});

  function init(handlers) {
    const $ = ui.$;
    const targetEl = $('input-target');
    let cat = null;

    // ----- Giá trị cần tìm (chỉ khi nhóm có inputSchema.target) -----
    function showTargetError(msg) {
      const err = $('input-target-error');
      err.textContent = msg || '';
      ui.show(err, !!msg);
      targetEl.classList.toggle('is-invalid', !!msg);
      if (msg) targetEl.setAttribute('aria-invalid', 'true'); else targetEl.removeAttribute('aria-invalid');
    }
    function modeButtons() { return Array.prototype.slice.call($('target-modes').querySelectorAll('button')); }
    // Hiển thị giá trị hiện tại và nút chế độ đang chọn ('manual' → không nút nào)
    function showTarget(target, mode) {
      targetEl.value = String(target);
      showTargetError('');
      modeButtons().forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'); });
    }
    function applyTarget() {
      const r = cat.parseTarget(targetEl.value, handlers.getData());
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
      // Nhãn nhóm nút theo nhãn của target, bỏ phần trong ngoặc: "Giá trị cần tìm (x)" → "Chọn nhanh giá trị cần tìm"
      wrap.setAttribute('aria-label', 'Chọn nhanh ' + t.label.replace(/\s*\(.*\)\s*$/, '').toLowerCase());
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

    // ----- Tùy chọn dạng công tắc (chỉ khi nhóm có inputSchema.options) -----
    function mkEl(tag, cls, text) {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      return el;
    }
    function renderOption(o, checked) {
      const row = mkEl('div', 'opt-row');
      row.dataset.optionId = o.id;
      const label = mkEl('label', 'switch');
      label.htmlFor = 'input-opt-' + o.id;
      const input = mkEl('input', 'switch-input');
      input.type = 'checkbox';
      input.setAttribute('role', 'switch');
      input.id = 'input-opt-' + o.id;
      input.dataset.optionId = o.id;
      input.checked = !!checked;
      if (o.hint) input.setAttribute('aria-describedby', 'input-opt-' + o.id + '-hint');
      input.addEventListener('change', function () { handlers.onOption(o.id, input.checked); });
      const thumbTrack = mkEl('span', 'switch-track');
      thumbTrack.setAttribute('aria-hidden', 'true');
      thumbTrack.appendChild(mkEl('span', 'switch-thumb'));
      const state = mkEl('span', 'switch-state');
      state.setAttribute('aria-hidden', 'true');
      [input, thumbTrack, mkEl('span', 'switch-label', o.label), state].forEach(function (el) { label.appendChild(el); });
      row.appendChild(label);
      if (o.hint) {
        const hint = mkEl('p', 'text-xs muted', o.hint);
        hint.id = 'input-opt-' + o.id + '-hint';
        row.appendChild(hint);
      }
      return row;
    }
    function renderOptions(list, values) {
      const wrap = $('input-options');
      wrap.textContent = '';
      (list || []).forEach(function (o) { wrap.appendChild(renderOption(o, values && values[o.id])); });
      ui.show($('options-block'), !!(list && list.length));
    }

    // Nạp nhóm mới: dựng lại cả hai khối theo khai báo
    function setCategory(c, state) {
      cat = c;
      renderTarget(c.inputSchema.target);
      if (c.inputSchema.target) showTarget(state.target, state.targetMode);
      renderOptions(c.inputSchema.options, state.options);
    }

    return { setCategory: setCategory, showTarget: showTarget };
  }

  ui.inputExtras = { init: init };
})(window.AlgoSim);
