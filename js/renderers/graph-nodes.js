/* Renderer "graph-nodes": vẽ đồ thị (cạnh, mũi tên, vòng đỉnh bắt đầu); đỉnh do graph-style, bố cục do graph-layout, dải đáy do graph-strip. */
(function (AS) {
  'use strict';

  const clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  const FONT = '"Be Vietnam Pro", sans-serif';

  function create(canvas) {
    const ctx = canvas.getContext('2d');
    let lastState = null;
    let colors = null;
    let themeKey = null;
    let width = 0;
    let height = 0;
    let observer = null;

    function sizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(state) {
      lastState = state;
      if (width === 0 || height === 0) sizeCanvas();
      if (width === 0 || height === 0) return; // đang ẩn
      const key = document.documentElement.className;
      if (key !== themeKey || !colors) { colors = AS.graphStyle.readColors(); themeKey = key; }
      paint(state);
    }

    // Tập chỉ số cạnh thuộc chu trình (cặp liên tiếp của nodes và cạnh đóng), dạng { k: true }
    function cycleEdges(s) {
      const set = {};
      if (s.cycle === null) return set;
      const nodes = s.cycle.nodes;
      nodes.forEach(function (a, i) {
        const k = AS.graphData.edgeIndex(s.edges, s.directed, a, nodes[(i + 1) % nodes.length]);
        if (k >= 0) set[k] = true;
      });
      return set;
    }

    // Thứ bậc vẽ cạnh: thường < đã xét < cạnh cây < đang xét < chu trình (cạnh ưu tiên cao vẽ sau, nằm trên).
    // Sắp tô-pô Kahn không có cạnh cây
    function edgeRank(s, k, onCycle) {
      const e = s.edges[k];
      const a = s.activeEdge;
      if (onCycle[k]) return 4;
      if (a && AS.graphData.edgeIndex(s.edges, s.directed, a[0], a[1]) === k) return 3;
      const tree = s.task !== 'topo-kahn' && (s.parent[e[1]] === e[0] || (!s.directed && s.parent[e[0]] === e[1]));
      if (tree) return 2;
      return s.examined[k] ? 1 : 0;
    }

    function setEdgeStyle(rank) {
      const style = [[colors.edge, 1.5, []], [colors.examined, 2, [6, 4]], [colors.tree, 4, []], [colors.active, 3, []], [colors.cycle, 5, []]][rank];
      ctx.strokeStyle = style[0];
      ctx.fillStyle = style[0];
      ctx.lineWidth = style[1];
      ctx.setLineDash(style[2]);
    }

    function arrowHead(tx, ty, dx, dy, len) {
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - dx * len - dy * len * 0.35, ty - dy * len + dx * len * 0.35);
      ctx.lineTo(tx - dx * len + dy * len * 0.35, ty - dy * len - dx * len * 0.35);
      ctx.closePath();
      ctx.fill();
    }

    // Một cạnh u → v; curved: cung cong lệch về bên phải hướng đi (dùng cho cặp hai chiều)
    function paintEdge(s, k, from, to, r, rank, curved) {
      const lw = ctx.lineWidth;
      const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
      let cx = (from[0] + to[0]) / 2;
      let cy = (from[1] + to[1]) / 2;
      if (curved) {
        const off = clamp(0.18 * len, 8, 16);
        cx += -(to[1] - from[1]) / len * off;
        cy += (to[0] - from[0]) / len * off;
      }
      const unit = function (px, py, qx, qy) { const d = Math.hypot(qx - px, qy - py) || 1; return [(qx - px) / d, (qy - py) / d]; };
      const du = unit(from[0], from[1], cx, cy);
      const dv = unit(to[0], to[1], cx, cy);
      const a = [from[0] + du[0] * (r + lw / 2), from[1] + du[1] * (r + lw / 2)];
      const head = s.directed ? clamp(0.9 * r, 6, 10) * (rank === 4 ? 1.2 : 1) : 0;
      const tip = [to[0] + dv[0] * (r + 1), to[1] + dv[1] * (r + 1)];
      const dir = unit(cx, cy, tip[0], tip[1]);
      const b = [tip[0] - dir[0] * head * 0.5, tip[1] - dir[1] * head * 0.5];
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      if (curved) ctx.quadraticCurveTo(cx, cy, b[0], b[1]); else ctx.lineTo(b[0], b[1]);
      if (rank === 4) { ctx.globalAlpha = 0.3; ctx.lineWidth = 11; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = lw; }
      ctx.stroke();
      if (s.directed) arrowHead(tip[0], tip[1], dir[0], dir[1], head);
      else if (rank === 3) paintActiveMarks(a, tip);
    }

    // Cạnh vô hướng đang xét: chấm hai đầu + mũi nhỏ giữa cạnh chỉ chiều u → v
    function paintActiveMarks(a, b) {
      ctx.setLineDash([]);
      [a, b].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2); ctx.fill(); });
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      arrowHead((a[0] + b[0]) / 2 + (b[0] - a[0]) / d * 3.5, (a[1] + b[1]) / 2 + (b[1] - a[1]) / d * 3.5, (b[0] - a[0]) / d, (b[1] - a[1]) / d, 7);
    }

    function paintEdges(s, pts, r) {
      const both = {};
      if (s.directed) s.edges.forEach(function (e) { both[e[0] + '-' + e[1]] = true; });
      const onCycle = cycleEdges(s);
      const ranks = s.edges.map(function (e, k) { return edgeRank(s, k, onCycle); });
      for (let rank = 0; rank <= 4; rank++) {
        s.edges.forEach(function (e, k) {
          if (ranks[k] !== rank) return;
          setEdgeStyle(rank);
          paintEdge(s, k, pts[e[0]], pts[e[1]], r, rank, !!both[e[1] + '-' + e[0]]);
        });
      }
      ctx.setLineDash([]);
    }

    // Vòng ngoài của đỉnh bắt đầu (kèm chữ "s" khi đỉnh đủ lớn)
    function paintStart(p, r) {
      ctx.strokeStyle = colors.start;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p[0], p[1], r + 4, 0, Math.PI * 2);
      ctx.stroke();
      if (r >= 10) {
        ctx.font = 'bold 10px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = colors.start;
        ctx.fillText('s', p[0] - (r + 4) * 0.75 - 4, p[1] - (r + 4) * 0.75 - 4);
      }
    }

    function paint(s) {
      ctx.globalAlpha = 1;
      ctx.setLineDash([]);
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);
      const stripH = AS.graphStrip.height(s, height);
      const lay = AS.graphLayout.layout(s.pos, width, height - stripH, !s.wholeGraph);
      paintEdges(s, lay.pts, lay.r);
      s.pos.forEach(function (_, v) { AS.graphStyle.paintNode(ctx, colors, s, v, lay.pts[v], lay.r); });
      if (!s.wholeGraph) paintStart(lay.pts[s.start], lay.r);
      ctx.textBaseline = 'alphabetic';
      AS.graphStrip.paint(ctx, colors, s, width, height, stripH);
      ctx.globalAlpha = 1;
    }

    function resize() {
      sizeCanvas();
      if (lastState && width > 0 && height > 0) {
        colors = AS.graphStyle.readColors();
        themeKey = document.documentElement.className;
        paint(lastState);
      }
    }

    // Tự vẽ lại khi khung đổi kích thước (không reset player), gộp theo khung hình
    if (typeof ResizeObserver === 'function') {
      let pending = false;
      observer = new ResizeObserver(function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () { pending = false; resize(); });
      });
      observer.observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    return {
      draw: draw,
      resize: resize,
      destroy: function () {
        if (observer) observer.disconnect();
        else window.removeEventListener('resize', resize);
        lastState = null;
      }
    };
  }

  AS.registerRenderer('graph-nodes', { create: create });
})(window.AlgoSim);
