/* Dải hàng đợi / ngăn xếp ở đáy canvas đồ thị (AlgoSim.graphStrip): ô số theo thứ tự, cắt bớt kèm "+k" khi tràn. */
(function (AS) {
  'use strict';

  const FONT = '"Be Vietnam Pro", sans-serif';
  const GAP = 3;
  const MORE_W = 28; // chỗ chừa cho nhãn "+k"

  // Hình chữ nhật bo góc
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function titleOf(kind, narrow, empty) {
    const q = kind === 'queue';
    if (empty) return q ? (narrow ? 'Q: rỗng' : 'Hàng đợi: rỗng') : (narrow ? 'S: rỗng' : 'Ngăn xếp: rỗng');
    return q ? (narrow ? 'Q:' : 'Hàng đợi (đầu → cuối):') : (narrow ? 'S:' : 'Ngăn xếp (đáy → đỉnh):');
  }

  // Một ô: nền + viền theo vai trò (ô đầu/đỉnh viền liền dày; ô đỉnh ngăn xếp trùng current tô đặc)
  function paintCell(ctx, c, x, y, w, h, label, head, solid) {
    roundRect(ctx, x, y, w, h, 3);
    ctx.globalAlpha = solid ? 1 : 0.22;
    ctx.fillStyle = solid ? c.current : c.frontier;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.setLineDash(head ? [] : [4, 3]);
    ctx.lineWidth = head ? 2.5 : 1.5;
    ctx.strokeStyle = head ? c.start : c.frontier;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = solid ? c.textOn : c.text;
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  }

  function paint(ctx, c, s, width, height, stripH) {
    if (s.frontierKind === null) return;
    const y0 = height - stripH;
    const items = s.frontier;
    const queue = s.frontierKind === 'queue';
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y0 + 0.5);
    ctx.lineTo(width, y0 + 0.5);
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const title = titleOf(s.frontierKind, width < 300, items.length === 0);
    ctx.font = (items.length === 0 ? 'italic ' : 'bold ') + '11px ' + FONT;
    ctx.globalAlpha = items.length === 0 ? 0.6 : 1;
    ctx.fillStyle = c.barText;
    ctx.fillText(title, 8, y0 + stripH / 2);
    ctx.globalAlpha = 1;
    if (items.length === 0) { ctx.textBaseline = 'alphabetic'; return; }

    const cellH = stripH - 8;
    const cellW = Math.max(cellH, 20);
    const x0 = 8 + ctx.measureText(title).width + 8;
    const fit = Math.floor((width - 8 - x0 + GAP) / (cellW + GAP));
    const hidden = items.length > fit;
    const shown = hidden ? Math.max(0, Math.floor((width - 8 - x0 - MORE_W + GAP) / (cellW + GAP))) : items.length;
    const list = queue ? items.slice(0, shown) : items.slice(items.length - shown);
    let x = x0 + (hidden && !queue ? MORE_W : 0);
    list.forEach(function (v, k) {
      const head = queue ? k === 0 : k === list.length - 1;
      paintCell(ctx, c, x, y0 + 4, cellW, cellH, String(v), head, !queue && head && s.current === v);
      x += cellW + GAP;
    });
    if (hidden) {
      ctx.font = '11px ' + FONT;
      ctx.textAlign = 'left';
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = c.barText;
      ctx.fillText('+' + (items.length - shown), queue ? x + 2 : x0, y0 + stripH / 2);
      ctx.globalAlpha = 1;
    }
    ctx.textBaseline = 'alphabetic';
  }

  AS.graphStrip = { paint: paint };
})(window.AlgoSim);
