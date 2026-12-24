/* Chế độ xem đơn: canvas, bộ đếm, mã giả tô sáng, giải thích + lịch sử, thẻ thông tin. */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});
  const READY_MSG = 'Sẵn sàng. Nhấn Phát (Space) để bắt đầu.';
  const HISTORY_SIZE = 10;
  let explainOpen = false;      // trạng thái mở/đóng "Tìm hiểu thêm", dùng chung cho mọi thuật toán
  let explainBound = false;     // đã gắn click cho nút chưa (chỉ gắn một lần)
  let baseCanvasLabel = null; // nhãn aria gốc của canvas, lưu lần đầu để nhóm không khai báo canvasLabel dùng lại

  function yesNo(v) { return v ? 'Có' : 'Không'; }

  // Dựng danh sách mã giả bằng template
  function buildPseudocode(list, lines) {
    const tpl = ui.$('tpl-pseudo-line').content.firstElementChild;
    const items = [];
    list.textContent = '';
    lines.forEach(function (text, k) {
      const li = tpl.cloneNode(true);
      li.dataset.line = String(k + 1);
      li.textContent = text;
      list.appendChild(li);
      items.push(li);
    });
    return items;
  }

  // Sinh ô thông tin theo infoFields của nhóm, sau 4 ô độ phức tạp tĩnh (xóa ô sinh lần trước)
  function renderInfoFields(cat, algo) {
    const grid = ui.$('info-best').closest('dl');
    Array.prototype.slice.call(grid.querySelectorAll('[data-generated]')).forEach(function (el) { el.remove(); });
    (cat.infoFields || []).forEach(function (f) {
      const box = document.createElement('div');
      box.dataset.generated = 'true';
      const dt = document.createElement('dt');
      dt.textContent = f.label;
      const dd = document.createElement('dd');
      dd.id = 'info-' + f.key.toLowerCase();
      dd.textContent = yesNo(algo[f.key]);
      box.appendChild(dt);
      box.appendChild(dd);
      grid.appendChild(box);
    });
  }

  // Điền danh sách <li> bằng textContent
  function fillList(id, items) {
    const ul = ui.$(id);
    ul.textContent = '';
    items.forEach(function (t) {
      const li = document.createElement('li');
      li.textContent = t;
      ul.appendChild(li);
    });
  }

  // Áp trạng thái mở/đóng lên nút và vùng mở rộng
  function applyExplainOpen(hasExplain) {
    const open = explainOpen && hasExplain;
    ui.$('info-more').hidden = !open;
    ui.$('info-more-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    ui.$('info-more-label').textContent = open ? 'Thu gọn' : 'Tìm hiểu thêm';
  }

  // Dựng khối "Tìm hiểu thêm"; thuật toán không có explain thì ẩn nút và vùng
  function renderExplain(algo) {
    const $ = ui.$;
    const ex = algo.explain;
    const toggle = $('info-more-toggle');
    if (!explainBound) {
      explainBound = true;
      toggle.addEventListener('click', function () {
        explainOpen = !explainOpen;
        applyExplainOpen(true);
      });
    }
    toggle.hidden = !ex;
    if (!ex) {
      ['info-explain-idea', 'info-explain-when', 'info-explain-steps', 'info-explain-pros', 'info-explain-cons']
        .forEach(function (id) { $(id).textContent = ''; });
      applyExplainOpen(false);
      return;
    }
    $('info-explain-idea').textContent = ex.idea;
    $('info-explain-when').textContent = ex.whenToUse;
    fillList('info-explain-steps', ex.steps);
    fillList('info-explain-pros', ex.pros);
    fillList('info-explain-cons', ex.cons);
    applyExplainOpen(true);
  }

  function fillInfo(cat, algo) {
    const $ = ui.$;
    $('info-best').textContent = algo.complexity.best;
    $('info-avg').textContent = algo.complexity.avg;
    $('info-worst').textContent = algo.complexity.worst;
    $('info-space').textContent = algo.complexity.space;
    renderInfoFields(cat, algo);
    $('info-description').textContent = algo.description;
    renderExplain(algo);
  }

  function mount(cat, entry, clock) {
    const $ = ui.$;
    const algo = entry.algo;
    const player = entry.player || null;
    const statRefs = ui.buildStats($('single-stats'), cat.statKeys, 'stat-');
    const lines = buildPseudocode($('pseudocode-list'), algo.pseudocode);
    const history = $('explain-history');
    const renderer = player ? AS.getRenderer(cat.renderer).create($('single-canvas')) : null;
    let activeLine = null;

    const canvas = $('single-canvas');
    if (baseCanvasLabel === null) baseCanvasLabel = canvas.getAttribute('aria-label') || '';
    canvas.setAttribute('aria-label', cat.canvasLabel || baseCanvasLabel);
    $('single-title').textContent = algo.name;
    fillInfo(cat, algo);
    history.textContent = '';
    if (!player) {
      $('explain-current').textContent = entry.error;
      $('single-status').textContent = 'Lỗi';
      return { destroy: function () {}, resize: function () {} };
    }

    // Lịch sử: tối đa 10 step gần nhất, mới nhất ở trên, tính lại từ index
    function renderHistory(steps) {
      history.textContent = '';
      const from = Math.max(0, player.index - HISTORY_SIZE);
      for (let k = player.index - 1; k >= from; k--) {
        const li = document.createElement('li');
        const no = document.createElement('span');
        no.className = 'step-no';
        no.textContent = '#' + (k + 1);
        li.appendChild(no);
        li.appendChild(document.createTextNode(' ' + steps[k].msg));
        history.appendChild(li);
      }
    }

    function updateStatus() {
      const s = clock.status();
      const text = player.isEnd() && player.total > 0 ? 'Hoàn tất'
        : s === 'playing' ? 'Đang chạy' : s === 'ready' ? 'Sẵn sàng' : 'Tạm dừng';
      $('single-status').textContent = text;
    }

    function update() {
      renderer.draw(player.getState());
      ui.fillStats(statRefs, cat.statKeys, player);
      const step = player.currentStep();
      $('explain-current').textContent = step ? step.msg : READY_MSG;
      if (activeLine) activeLine.classList.remove('is-active');
      activeLine = (step && step.line) ? lines[step.line - 1] : null;
      if (activeLine) activeLine.classList.add('is-active');
      renderHistory(entry.steps);
      updateStatus();
    }

    const offTick = clock.on('tick', update);
    const offStatus = clock.on('status', updateStatus);
    update();

    return {
      destroy: function () { offTick(); offStatus(); renderer.destroy(); },
      resize: function () { renderer.resize(); }
    };
  }

  ui.singleView = { mount: mount };
})(window.AlgoSim);
