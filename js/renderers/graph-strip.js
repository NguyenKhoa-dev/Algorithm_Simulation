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

  const clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  const TWO_ROWS = { 'topo-kahn': 'queue', 'topo-dfs': 'stack' }; // bài toán có thêm hàng L → loại cấu trúc dữ liệu
  const isMst = function (s) { return AS.graphMst.isMst(s.task); };  // cây khung: hai hàng do graph-strip-mst vẽ

  // Chiều cao dải đáy: một hàng (Q/S) hoặc hai hàng (Q/S + L)
  function height(s, canvasH) {
    if (TWO_ROWS[s.task] || isMst(s)) return 2 * clamp(0.12 * canvasH, 16, 26) + 4;
    return clamp(0.16 * canvasH, 20, 30);
  }

  function line(ctx, c, width, y) {
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Nhãn đầu hàng; trả về x bắt đầu của các ô
  function title(ctx, c, text, y0, h, empty) {
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = (empty ? 'italic ' : 'bold ') + '11px ' + FONT;
    ctx.globalAlpha = empty ? 0.6 : 1;
    ctx.fillStyle = c.barText;
    ctx.fillText(text, 8, y0 + h / 2);
    ctx.globalAlpha = 1;
    return 8 + ctx.measureText(text).width + 8;
  }

  // Hàng hàng đợi / ngăn xếp: items = s.frontier, y0 = đỉnh hàng, h = chiều cao hàng, pad = lề dọc của ô
  function paintFrontier(ctx, c, s, kind, width, y0, h, pad) {
    const items = s.frontier;
    const queue = kind === 'queue';
    const text = titleOf(kind, width < 300, items.length === 0);
    const x0 = title(ctx, c, text, y0, h, items.length === 0);
    if (items.length === 0) return;
    const cellH = h - pad;
    const cellW = Math.max(cellH, 20);
    const fit = Math.floor((width - 8 - x0 + GAP) / (cellW + GAP));
    const hidden = items.length > fit;
    const shown = hidden ? Math.max(0, Math.floor((width - 8 - x0 - MORE_W + GAP) / (cellW + GAP))) : items.length;
    const list = queue ? items.slice(0, shown) : items.slice(items.length - shown);
    let x = x0 + (hidden && !queue ? MORE_W : 0);
    list.forEach(function (v, k) {
      const head = queue ? k === 0 : k === list.length - 1;
      paintCell(ctx, c, x, y0 + pad / 2, cellW, cellH, String(v), head, !queue && head && s.current === v);
      x += cellW + GAP;
    });
    if (hidden) more(ctx, c, '+' + (items.length - shown), queue ? x + 2 : x0, y0 + h / 2);
  }

  function more(ctx, c, text, x, y) {
    ctx.font = '11px ' + FONT;
    ctx.textAlign = 'left';
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = c.barText;
    ctx.fillText(text, x, y);
    ctx.globalAlpha = 1;
  }

  // Ô của hàng L: viền liền, nền "đã xong"; ô mới nhất viền dày
  function paintResultCell(ctx, c, x, y, w, h, label, newest) {
    roundRect(ctx, x, y, w, h, 3);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = c.finished;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = newest ? 2.5 : 1.5;
    ctx.strokeStyle = newest ? c.start : c.finished;
    ctx.stroke();
    ctx.fillStyle = c.text;
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
  }

  // Hàng L (kết quả tô-pô): Kahn thêm bên phải (cắt bên trái), DFS = đảo popped, thêm bên trái (cắt bên phải)
  function paintResult(ctx, c, s, width, y0, h) {
    const kahn = s.task === 'topo-kahn';
    const items = kahn ? s.popped : s.popped.slice().reverse();
    const x0 = title(ctx, c, items.length === 0 ? 'L: rỗng' : (width < 300 ? 'L:' : 'Kết quả L:'), y0, h, items.length === 0);
    if (items.length === 0) return;
    const cellH = h - 6;
    const cellW = Math.max(cellH, 18);
    const fit = Math.floor((width - 8 - x0 + GAP) / (cellW + GAP));
    const hidden = items.length > fit;
    const shown = hidden ? Math.max(0, Math.floor((width - 8 - x0 - MORE_W + GAP) / (cellW + GAP))) : items.length;
    const list = kahn ? items.slice(items.length - shown) : items.slice(0, shown);
    let x = x0 + (hidden && kahn ? MORE_W : 0);
    list.forEach(function (v, k) {
      paintResultCell(ctx, c, x, y0 + 3, cellW, cellH, String(v), kahn ? k === list.length - 1 : k === 0);
      x += cellW + GAP;
    });
    if (hidden) more(ctx, c, '+' + (items.length - shown), kahn ? x0 : x + 2, y0 + h / 2);
  }

  function paint(ctx, c, s, width, canvasH, stripH) {
    if (isMst(s)) {
      line(ctx, c, width, canvasH - stripH);
      AS.graphStripMst.paint(ctx, c, s, width, canvasH - stripH, stripH);
      ctx.textBaseline = 'alphabetic';
      return;
    }
    const fixed = TWO_ROWS[s.task];
    const kind = s.frontierKind || fixed;
    if (!kind) return;
    const y0 = canvasH - stripH;
    line(ctx, c, width, y0);
    if (!fixed) {
      paintFrontier(ctx, c, s, kind, width, y0, stripH, 8);
    } else {
      const rowH = (stripH - 4) / 2;
      paintFrontier(ctx, c, s, kind, width, y0, rowH, 6);
      paintResult(ctx, c, s, width, y0 + rowH + 4, rowH);
    }
    ctx.textBaseline = 'alphabetic';
  }

  AS.graphStrip = { paint: paint, height: height, roundRect: roundRect, title: title, more: more, MORE_W: MORE_W };
})(window.AlgoSim);
