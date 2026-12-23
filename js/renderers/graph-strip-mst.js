/* Dải đáy cho bài toán cây khung (AlgoSim.graphStripMst): hàng 1 = hàng đợi ưu tiên (Prim) hoặc cạnh đã sắp (Kruskal), hàng 2 = cây khung T. */
(function (AS) {
  'use strict';

  const FONT = '"Be Vietnam Pro", sans-serif';
  const GAP = 4;
  const ARROW = 10; // chỗ cho mũi ▸ trước ô đầu hàng đợi
  const M = AS.graphMsg;

  // ---------- Ô cạnh u–v:w theo trạng thái: plain | head | pq | active | accepted | rejected ----------
  const labelOf = function (it) { return it.kind === 'accepted' ? it.text + ' ✓' : it.text; };

  function cellWidth(ctx, it) { return Math.ceil(ctx.measureText(labelOf(it)).width) + 14 + (it.kind === 'head' ? ARROW : 0); }

  function drawCell(ctx, c, x, y, h, it) {
    const kind = it.kind;
    const w = cellWidth(ctx, it) - (kind === 'head' ? ARROW : 0);
    const left = kind === 'head' ? x + ARROW : x;
    if (kind === 'head') { ctx.fillStyle = c.pq; ctx.textAlign = 'left'; ctx.fillText('▸', x, y + h / 2 + 0.5); }
    AS.graphStrip.roundRect(ctx, left, y, w, h, 6);
    ctx.globalAlpha = kind === 'rejected' ? 0.6 : 1;
    const fill = { head: [c.pq, 0.22], active: [c.active, 0.25], accepted: [c.mst, 1] }[kind];
    if (fill) { ctx.save(); ctx.globalAlpha = fill[1]; ctx.fillStyle = fill[0]; ctx.fill(); ctx.restore(); }
    if (kind !== 'accepted') {
      const line = { plain: [c.edge, 1.5, []], head: [c.pq, 3, []], pq: [c.pq, 1.5, [4, 3]], active: [c.active, 3, []], rejected: [c.rejected, 1.5, [1.5, 3]] }[kind];
      ctx.strokeStyle = line[0];
      ctx.lineWidth = line[1];
      ctx.setLineDash(line[2]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = kind === 'accepted' ? c.textOn : c.text;
    ctx.textAlign = 'center';
    ctx.fillText(labelOf(it), left + w / 2, y + h / 2 + 0.5);
    if (kind === 'rejected') ctx.fillRect(left + 6, y + h / 2, w - 12, 1);
    ctx.globalAlpha = 1;
  }

  // Tiêu đề hàng (đậm; hàng rỗng thì chữ nhạt, không nghiêng); trả x bắt đầu của các ô
  function label(ctx, c, text, y0, h, muted, narrow) {
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = (muted ? '' : 'bold ') + (narrow ? 10 : 11) + 'px ' + FONT;
    ctx.globalAlpha = muted ? 0.6 : 1;
    ctx.fillStyle = c.barText;
    ctx.fillText(text, 8, y0 + h / 2);
    ctx.globalAlpha = 1;
    return 8 + ctx.measureText(text).width + 8;
  }

  const total = function (ws) { return ws.reduce(function (t, w) { return t + w + GAP; }, 0) - GAP; };

  // Số ô vừa chỗ (tính từ đầu hoặc từ cuối); tràn thì chừa chỗ cho "+k"
  function fitCount(ws, avail, fromEnd) {
    if (ws.length === 0 || total(ws) <= avail) return ws.length;
    let used = AS.graphStrip.MORE_W;
    let k = 0;
    while (k < ws.length && used + ws[fromEnd ? ws.length - 1 - k : k] + GAP <= avail) { used += ws[fromEnd ? ws.length - 1 - k : k] + GAP; k++; }
    return k;
  }

  // Hàng ô: cut = 'right' (cắt bên phải, PQ) hoặc 'left' (cắt bên trái, T)
  function drawRow(ctx, c, x0, y, h, rowY, width, items, cut) {
    const ws = items.map(function (it) { return cellWidth(ctx, it); });
    const k = fitCount(ws, width - 8 - x0, cut === 'left');
    const hidden = items.length - k;
    const list = cut === 'left' ? items.slice(items.length - k) : items.slice(0, k);
    let x = x0 + (cut === 'left' && hidden > 0 ? AS.graphStrip.MORE_W : 0);
    list.forEach(function (it, i) { drawCell(ctx, c, x, y, h, it); x += ws[(cut === 'left' ? hidden : 0) + i] + GAP; });
    if (hidden > 0) AS.graphStrip.more(ctx, c, '+' + hidden, cut === 'left' ? x0 : x, rowY);
  }

  // Cửa sổ [a, b) quanh ô p (xen kẽ mở rộng phải/trái), chừa "+a" bên trái và "+b" bên phải khi còn ô ẩn
  function windowAround(ws, p, avail) {
    const need = function (a, b) {
      return total(ws.slice(a, b)) + (a > 0 ? AS.graphStrip.MORE_W : 0) + (b < ws.length ? AS.graphStrip.MORE_W : 0);
    };
    if (need(p, p + 1) > avail) return [p, p];
    let a = p;
    let b = p + 1;
    let right = true;
    let stuck = 0;
    while (stuck < 2) {
      const grow = right ? b < ws.length && need(a, b + 1) <= avail : a > 0 && need(a - 1, b) <= avail;
      if (grow) { if (right) b++; else a--; stuck = 0; } else stuck++;
      right = !right;
    }
    return [a, b];
  }

  function drawWindow(ctx, c, x0, y, h, rowY, width, items, p) {
    const ws = items.map(function (it) { return cellWidth(ctx, it); });
    const win = windowAround(ws, p, width - 8 - x0);
    const more = AS.graphStrip.more;
    if (win[0] === win[1]) { more(ctx, c, '+' + items.length, x0, rowY); return; }
    let x = x0;
    if (win[0] > 0) { more(ctx, c, '+' + win[0], x, rowY); x += AS.graphStrip.MORE_W; }
    for (let i = win[0]; i < win[1]; i++) { drawCell(ctx, c, x, y, h, items[i]); x += ws[i] + GAP; }
    if (win[1] < items.length) more(ctx, c, '+' + (items.length - win[1]), x + 2, rowY);
  }

  // ---------- Dữ liệu từng hàng ----------
  const edgeItem = function (s, k, kind) {
    return { text: M.edgeText(s.edges[k][0], s.edges[k][1], s.weights[k]), kind: kind };
  };

  function sortedItems(s) {
    const pending = s.cursor > s.mst.length + s.rejected.length;
    return s.sorted.map(function (k, i) {
      let kind = 'plain';
      if (s.mst.indexOf(k) >= 0) kind = 'accepted';
      else if (s.rejected.indexOf(k) >= 0) kind = 'rejected';
      else if (pending && i === s.cursor - 1) kind = 'active';
      return edgeItem(s, k, kind);
    });
  }

  function paint(ctx, c, s, width, y0, stripH) {
    const narrow = width < 380;
    const rowH = (stripH - 4) / 2;
    const cellH = Math.max(12, Math.min(narrow ? 20 : 22, rowH - 2));
    ctx.font = '600 ' + (narrow ? 10 : 11) + 'px ' + FONT;
    const row2 = y0 + rowH + 4;
    // Hàng 1
    if (s.task === 'mst-prim') {
      const empty = s.pq.length === 0;
      const x0 = label(ctx, c, empty ? 'PQ: rỗng' : (narrow ? 'PQ:' : 'Hàng đợi ưu tiên (nhỏ → lớn):'), y0, rowH, empty, narrow);
      ctx.font = '600 ' + (narrow ? 10 : 11) + 'px ' + FONT;
      const items = s.pq.map(function (x, i) { return { text: M.edgeText(x[1], x[2], x[0]), kind: i === 0 ? 'head' : 'pq' }; });
      if (!empty) drawRow(ctx, c, x0, y0 + (rowH - cellH) / 2, cellH, y0 + rowH / 2, width, items, 'right');
    } else {
      const none = s.sorted.length === 0;
      const x0 = label(ctx, c, none ? 'Cạnh đã sắp: (không có)' : (narrow ? 'E:' : 'Cạnh đã sắp:'), y0, rowH, none, narrow);
      ctx.font = '600 ' + (narrow ? 10 : 11) + 'px ' + FONT;
      if (!none) drawWindow(ctx, c, x0, y0 + (rowH - cellH) / 2, cellH, y0 + rowH / 2, width, sortedItems(s), Math.max(s.cursor - 1, 0));
    }
    // Hàng 2: cây khung T
    const none = s.mst.length === 0;
    const text = none ? 'T: rỗng (tổng 0)' : (narrow ? 'T Σ' + s.totalWeight + ':' : 'Cây khung T (tổng ' + s.totalWeight + '):');
    const x1 = label(ctx, c, text, row2, rowH, none, narrow);
    ctx.font = '600 ' + (narrow ? 10 : 11) + 'px ' + FONT;
    if (!none) {
      const items = s.mst.map(function (k) { return edgeItem(s, k, 'accepted'); });
      drawRow(ctx, c, x1, row2 + (rowH - cellH) / 2, cellH, row2 + rowH / 2, width, items, 'left');
    }
  }

  AS.graphStripMst = { paint: paint };
})(window.AlgoSim);
