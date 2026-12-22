/* Tiện ích giao diện dùng chung: hiện/ẩn phần tử, dựng và cập nhật bộ đếm. */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});

  ui.$ = function (id) { return document.getElementById(id); };

  // Phím tắt bị bỏ qua khi người dùng đang gõ/chỉnh ở các phần tử này
  ui.isEditable = function (el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
  };

  // Hiện/ẩn chắc chắn (class hidden của Tailwind có thể bị thành phần có display riêng đè)
  ui.show = function (el, visible) {
    if (!el) return;
    el.classList.toggle('hidden', !visible);
    el.style.display = visible ? '' : 'none';
  };

  // Dựng bộ đếm từ statKeys + ô "Bước". Trả về map tên -> phần tử giá trị
  ui.buildStats = function (container, statKeys, idPrefix) {
    container.textContent = '';
    container.style.gridTemplateColumns = 'repeat(auto-fit, minmax(5.5rem, 1fr))';
    const refs = {};
    const items = statKeys.map(function (e) { return { name: e.dom || e.key, label: e.label }; });
    items.push({ name: 'steps', label: 'Bước' });
    items.forEach(function (it) {
      const box = document.createElement('div');
      box.className = 'stat';
      const label = document.createElement('span');
      label.className = 'stat-label';
      label.textContent = it.label;
      const value = document.createElement('span');
      value.className = 'stat-value';
      value.dataset.stat = it.name;
      if (idPrefix) value.id = idPrefix + it.name;
      value.textContent = '0';
      box.appendChild(label);
      box.appendChild(value);
      container.appendChild(box);
      refs[it.name] = value;
    });
    return refs;
  };

  // Ghi số liệu của player vào bộ đếm
  ui.fillStats = function (refs, statKeys, player) {
    const counters = player.getStats();
    const fmt = AS.utils.formatNumber;
    statKeys.forEach(function (e) {
      refs[e.dom || e.key].textContent = fmt(counters[e.key]);
    });
    refs.steps.textContent = fmt(player.index) + ' / ' + fmt(player.total);
  };

  // Làm sạch và gắn biểu tượng Lucide cho phần nội dung mới
  ui.refreshIcons = function () {
    if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
  };
})(window.AlgoSim);
