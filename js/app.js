/* Điểm khởi động: giữ trạng thái ứng dụng, nối sidebar, clock, các view. */
(function (AS) {
  'use strict';

  const ui = AS.ui;
  const $ = ui.$;
  const S = { categoryId: null, data: [], target: null, targetMode: '', options: {}, input: [], inputSource: 'generated', size: 0, kind: '', selectedIds: [], entries: [], view: null };
  let clock = null;
  let sidebar = null;

  function currentCategory() { return AS.getCategory(S.categoryId); }

  // Chế độ xem đơn / so sánh tự chọn theo số thuật toán đã chọn
  function syncViewMode(count) {
    $('view-mode-single').checked = count <= 1;
    $('view-mode-compare').checked = count > 1;
  }

  // Legend: mục không có tag luôn hiện; mục có tag hiện khi ít nhất một thuật toán đang chạy khai báo tag đó (legendTags)
  function renderLegend(cat, algos) {
    const wrap = $('legend');
    const tpl = $('tpl-legend-item').content.firstElementChild;
    wrap.textContent = '';
    const shown = cat.legend.filter(function (item) {
      return !item.tag || algos.some(function (a) { return (a.legendTags || []).indexOf(item.tag) >= 0; });
    });
    shown.forEach(function (item) {
      const el = tpl.cloneNode(true);
      el.querySelector('[data-role=swatch]').dataset.token = item.key;
      el.querySelector('[data-role=label]').textContent = item.label;
      wrap.appendChild(el);
    });
  }

  // Giá trị mặc định của các tùy chọn (inputSchema.options); nhóm không khai báo thì {}
  function defaultOptions(schema) {
    const o = {};
    (schema.options || []).forEach(function (d) { o[d.id] = d.default === true; });
    return o;
  }

  // Input đưa cho thuật toán: nhóm có giá trị cần tìm hoặc tùy chọn thì ghép với dữ liệu, không thì chính là dữ liệu
  function composeInput(cat) {
    const sc = cat.inputSchema;
    return (sc.target || sc.options) ? cat.makeInput(S.data, S.target, S.options) : S.data;
  }

  // Chọn lại giá trị cần tìm theo chế độ hiện tại rồi báo thanh bên. 'manual' giữ số đã nhập,
  // trừ khi số đó không còn hợp lệ với dữ liệu mới thì về chế độ mặc định
  function refreshTarget(cat) {
    const t = cat.inputSchema.target;
    if (!t) return;
    if (S.targetMode === 'manual' && !cat.parseTarget(String(S.target), S.data).ok) S.targetMode = t.defaultMode;
    if (S.targetMode !== 'manual') S.target = cat.pickTarget(S.data, S.targetMode, Math.random, S.options);
    sidebar.showTarget(S.target, S.targetMode);
  }

  // Thu step cho từng thuật toán đã chọn (theo thứ tự đăng ký) rồi dựng lại view
  function rebuild() {
    const cat = currentCategory();
    S.input = composeInput(cat);
    ui.stepPanel.detach(); // panel ngừng đọc dữ liệu cũ (vẫn nhớ đang mở)
    if (S.view) { S.view.destroy(); S.view = null; }
    // Phòng thủ: không bao giờ chạy thuật toán không hợp với tùy chọn hiện tại
    S.selectedIds = S.selectedIds.filter(function (id) { return AS.unmetRequirement(AS.get(id), S.options) === null; });
    S.entries = S.selectedIds.map(AS.get).filter(Boolean).map(function (algo) {
      const r = AS.utils.collectSteps(algo, S.input);
      if (r.error) return { algo: algo, error: r.error };
      const player = AS.createPlayer({ category: cat, steps: r.steps, initialState: cat.initState(S.input, algo) });
      return { algo: algo, steps: r.steps, player: player };
    });
    renderLegend(cat, S.entries.map(function (e) { return e.algo; }));
    clock.setPlayers(S.entries.filter(function (e) { return e.player; }).map(function (e) { return e.player; }));

    const n = S.entries.length;
    ui.show($('empty-state'), n === 0);
    ui.show($('single-view'), n === 1);
    ui.show($('compare-view'), n > 1);
    syncViewMode(n);
    if (n === 1) S.view = ui.singleView.mount(cat, S.entries[0], clock);
    else if (n > 1) S.view = ui.compareView.mount(cat, S.entries, clock);
    // Panel "Tất cả các bước" chỉ có nguồn khi xem đơn và thuật toán không lỗi
    const only = n === 1 ? S.entries[0] : null;
    ui.stepPanel.setSource(only && only.player ? { category: cat, steps: only.steps, player: only.player } : null);
    ui.refreshIcons();
  }

  function setCategory(id) {
    const cat = AS.getCategory(id);
    const schema = cat.inputSchema;
    S.categoryId = id;
    S.size = schema.size.default;
    S.kind = schema.defaultKind;
    S.options = defaultOptions(schema);
    S.data = cat.createInput({ size: S.size, kind: S.kind });
    if (schema.target) {
      S.targetMode = schema.target.defaultMode;
      S.target = cat.pickTarget(S.data, S.targetMode, Math.random, S.options);
    }
    S.inputSource = 'generated';
    S.selectedIds = AS.listByCategory(id).filter(function (a) { return AS.unmetRequirement(a, S.options) === null; })
      .slice(0, 1).map(function (a) { return a.id; });
    sidebar.setCategory(cat, S);
    rebuild();
  }

  function onInput(data, meta) {
    S.data = data;
    S.inputSource = meta.source;
    if (meta.size) { S.size = meta.size; S.kind = meta.kind; }
    refreshTarget(currentCategory());
    rebuild();
  }

  // Bấm nút chế độ (kể cả bấm lại nút đang chọn) → chọn lại giá trị ngẫu nhiên
  function onTargetMode(mode) {
    S.targetMode = mode;
    refreshTarget(currentCategory());
    rebuild();
  }

  // Nhập tay giá trị cần tìm (đã hợp lệ)
  function onTargetValue(value) {
    S.targetMode = 'manual';
    S.target = value;
    sidebar.showTarget(S.target, S.targetMode);
    rebuild();
  }

  // Bật/tắt một tùy chọn của nhóm (vd "Có hướng"): giữ dữ liệu và đỉnh bắt đầu, chỉ dựng lại
  // Thuật toán không còn hợp bị bỏ chọn kèm thông báo; nếu không còn gì thì chọn thuật toán hợp đầu tiên
  function onOption(id, value) {
    const cat = currentCategory();
    S.options[id] = value;
    const ok = function (a) { return AS.unmetRequirement(a, S.options) === null; };
    const dropped = S.selectedIds.map(AS.get).filter(function (a) { return !ok(a); });
    S.selectedIds = S.selectedIds.filter(function (i) { return ok(AS.get(i)); });
    let added = null;
    if (dropped.length > 0 && S.selectedIds.length === 0) {
      added = AS.listByCategory(cat.id).filter(ok)[0] || null;
      if (added) S.selectedIds = [added.id];
    }
    let note = '';
    if (dropped.length > 0) {
      const label = cat.inputSchema.options.filter(function (o) { return o.id === id; })[0].label;
      note = 'Đã bỏ chọn ' + dropped.map(function (a) { return a.name; }).join(', ') + ' vì không dùng được khi ' +
        (value ? 'bật' : 'tắt') + ' "' + label + '".' + (added ? ' Đã chọn ' + added.name + ' thay thế.' : '');
    }
    sidebar.refreshAlgos(S.selectedIds, S.options, note);
    rebuild();
  }

  function onSelection(ids) {
    S.selectedIds = ids;
    rebuild();
  }

  function applyTheme(light) {
    const root = document.documentElement;
    root.classList.toggle('light', light);
    root.classList.toggle('dark', !light);
    if (S.view) S.view.resize(); // đọc lại token và vẽ lại canvas
  }

  function initTheme() {
    let light = false;
    try { light = localStorage.getItem('algosim-theme') === 'light'; } catch (e) { /* bỏ qua */ }
    applyTheme(light);
    $('btn-theme').addEventListener('click', function () {
      const next = !document.documentElement.classList.contains('light');
      applyTheme(next);
      try { localStorage.setItem('algosim-theme', next ? 'light' : 'dark'); } catch (e) { /* bỏ qua */ }
    });
  }

  function init() {
    console.info(AS.APP_NAME + ' v' + AS.VERSION);
    const badge = $('app-version');
    badge.textContent = 'v' + AS.VERSION;
    badge.title = 'Phiên bản ' + AS.VERSION;

    initTheme();
    clock = AS.createClock({ speed: 20 });
    ui.controls.init(clock);
    ui.stepPanel.init(clock);
    sidebar = ui.sidebar.init({
      onCategory: setCategory, onInput: onInput, onSelection: onSelection,
      onTargetMode: onTargetMode, onTargetValue: onTargetValue, onOption: onOption,
      getData: function () { return S.data; }
    });
    // Trả lại chế độ xem cho người dùng nếu họ bấm tay: chế độ luôn theo số thuật toán đã chọn
    ['view-mode-single', 'view-mode-compare'].forEach(function (id) {
      $(id).addEventListener('change', function () { syncViewMode(S.entries.length); });
    });

    const first = AS.listCategories().filter(function (c) { return c.enabled; })[0];
    if (first) setCategory(first.id);
    ui.refreshIcons();
    if (/[?&]selftest\b/.test(window.location.search)) AS.selfTest();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.AlgoSim);
