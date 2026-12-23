/* Chế độ so sánh: lưới khung, huy hiệu thứ hạng, bảng tổng kết khi tất cả đã chạy xong. */
(function (AS) {
  'use strict';
  const ui = (AS.ui = AS.ui || {});

  // Xếp hạng kiểu thi đấu (1, 1, 3) theo tổng số step tăng dần; bỏ qua khung lỗi
  function computeRanks(entries) {
    entries.forEach(function (e) {
      if (!e.player) return;
      const better = entries.filter(function (o) { return o.player && o.player.total < e.player.total; }).length;
      const same = entries.filter(function (o) { return o.player && o.player.total === e.player.total; }).length;
      e.rank = better + 1;
      e.tied = same > 1;
    });
  }

  function gridCols(n) { return n === 1 ? 'cols-1' : (n === 2 || n === 4) ? 'cols-2' : 'cols-3'; }

  // Cột bảng tổng kết: Hạng | Thuật toán | Tổng bước | từng statKeys | Độ phức tạp TB | infoFields có summary | resultColumn
  function summaryColumns(cat) {
    const fmt = AS.utils.formatNumber;
    const cols = [
      { key: 'rank', label: 'Hạng', val: function (e) { return e.rank; }, text: function (e) { return String(e.rank); } },
      { key: 'name', label: 'Thuật toán', val: function (e) { return e.algo.name; }, text: function (e) { return e.algo.name; } },
      { key: 'total', label: 'Tổng bước', val: function (e) { return e.player.total; }, text: function (e) { return fmt(e.player.total); } }
    ];
    cat.statKeys.forEach(function (s) {
      cols.push({
        key: s.key, label: s.label,
        val: function (e) { return e.player.getFinalStats()[s.key]; },
        text: function (e) { return fmt(e.player.getFinalStats()[s.key]); }
      });
    });
    cols.push({ key: 'avg', label: 'Độ phức tạp TB', val: function (e) { return e.algo.complexity.avg; }, text: function (e) { return e.algo.complexity.avg; } });
    (cat.infoFields || []).filter(function (f) { return f.summary; }).forEach(function (f) {
      cols.push({
        key: f.key, label: f.label,
        val: function (e) { return e.algo[f.key] ? 1 : 0; },
        text: function (e) { return e.algo[f.key] ? 'Có' : 'Không'; }
      });
    });
    // resultColumn là một cột hoặc mảng cột; đọc state cuối của player (bảng chỉ dựng khi mọi player đã ở bước cuối).
    // Cột không có "value" là cột chữ (có thể dài) → đánh dấu để căn trái và cho xuống dòng
    [].concat(cat.resultColumn || []).forEach(function (rc, k) {
      cols.push({
        key: k === 0 ? 'result' : 'result-' + k, label: rc.label, wide: !rc.value,
        val: function (e) { return rc.value ? rc.value(e.player.getState()) : rc.text(e.player.getState()); },
        text: function (e) { return rc.text(e.player.getState()); }
      });
    });
    return cols;
  }

  function mount(cat, entries, clock) {
    const $ = ui.$;
    const grid = $('compare-grid');
    const tpl = $('tpl-compare-card').content.firstElementChild;
    const cards = [];
    const ok = entries.filter(function (e) { return e.player; });
    const cols = summaryColumns(cat);
    const sort = { key: 'rank', dir: 1 };
    const tableCard = $('summary-table').closest('.card');
    computeRanks(entries);
    grid.className = gridCols(entries.length);
    grid.textContent = '';

    entries.forEach(function (e) {
      const el = tpl.cloneNode(true);
      el.dataset.algoId = e.algo.id;
      el.querySelector('[data-role=name]').textContent = e.algo.name;
      const msg = document.createElement('p');
      msg.className = 'text-xs muted';
      el.appendChild(msg);
      const card = { entry: e, el: el, msg: msg, badge: el.querySelector('[data-role=rank]') };
      if (e.player) {
        card.refs = ui.buildStats(el.querySelector('.stats'), cat.statKeys, null);
      } else {
        el.querySelector('.stats').remove();
        const wrap = el.querySelector('.compare-canvas-wrap');
        wrap.textContent = '';
        const err = document.createElement('p');
        err.className = 'field-error p-3';
        err.textContent = e.error;
        wrap.appendChild(err);
      }
      grid.appendChild(el);
      if (e.player) {
        const canvas = el.querySelector('[data-role=canvas]');
        if (cat.canvasLabel) canvas.setAttribute('aria-label', cat.canvasLabel);
        card.renderer = AS.getRenderer(cat.renderer).create(canvas);
      }
      cards.push(card);
    });

    function renderSummary() {
      const rows = ok.slice().sort(function (a, b) {
        const c = cols.filter(function (x) { return x.key === sort.key; })[0];
        const va = c.val(a);
        const vb = c.val(b);
        const r = typeof va === 'string' ? va.localeCompare(vb, 'vi') : va - vb;
        if (r) return r * sort.dir;
        return (a.rank - b.rank) || (entries.indexOf(a) - entries.indexOf(b)); // hòa: theo hạng rồi thứ tự đăng ký
      });
      const head = document.createElement('tr');
      cols.forEach(function (c) {
        const th = document.createElement('th');
        th.scope = 'col';
        if (c.wide) th.dataset.col = 'text';
        if (c.key === sort.key) th.setAttribute('aria-sort', sort.dir > 0 ? 'ascending' : 'descending');
        const b = document.createElement('button');
        b.textContent = c.label;
        b.dataset.sortKey = c.key;
        b.addEventListener('click', function () {
          sort.dir = sort.key === c.key ? -sort.dir : 1;
          sort.key = c.key;
          renderSummary();
        });
        th.appendChild(b);
        head.appendChild(th);
      });
      const thead = $('summary-table').tHead;
      thead.textContent = '';
      thead.appendChild(head);
      const body = $('summary-body');
      body.textContent = '';
      rows.forEach(function (e) {
        const tr = document.createElement('tr');
        tr.dataset.algoId = e.algo.id;
        cols.forEach(function (c) {
          const td = document.createElement('td');
          td.textContent = c.text(e);
          if (c.wide) td.dataset.col = 'text';
          tr.appendChild(td);
        });
        body.appendChild(tr);
      });
    }

    function updateSummary() {
      const ended = clock.status() === 'ended' && ok.length > 0;
      ui.show(tableCard, ended);
      if (ended) renderSummary();
    }

    function update() {
      cards.forEach(function (c) {
        const p = c.entry.player;
        if (!p) return;
        c.renderer.draw(p.getState());
        ui.fillStats(c.refs, cat.statKeys, p);
        const step = p.currentStep();
        c.msg.textContent = step ? step.msg : 'Sẵn sàng.';
        const done = p.isEnd() && p.total > 0;
        c.el.classList.toggle('is-finished', done);
        ui.show(c.badge, done);
        if (done) {
          c.badge.dataset.rank = String(c.entry.rank);
          c.badge.textContent = 'Hạng ' + c.entry.rank + (c.entry.tied ? ' (hòa)' : '');
        }
      });
      updateSummary();
    }

    const offTick = clock.on('tick', update);
    const offStatus = clock.on('status', updateSummary);
    update();

    return {
      destroy: function () {
        offTick();
        offStatus();
        cards.forEach(function (c) { if (c.renderer) c.renderer.destroy(); });
        grid.textContent = '';
        ui.show(tableCard, false);
      },
      resize: function () { cards.forEach(function (c) { if (c.renderer) c.renderer.resize(); }); }
    };
  }

  ui.compareView = { mount: mount };
})(window.AlgoSim);
