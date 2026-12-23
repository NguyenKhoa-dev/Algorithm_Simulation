/* Renderer "graph-nodes": vẽ đồ thị (đỉnh, cạnh, mũi tên, vòng đỉnh bắt đầu) và dải hàng đợi / ngăn xếp. */
(function (AS) {
  'use strict';

  const FONT = '"Be Vietnam Pro", sans-serif';
  const clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  const TOKENS = {
    unvisited: ['--graph-node-unvisited', '--bar-default'], frontier: ['--graph-node-frontier', '--bar-compare'],
    current: ['--graph-node-current', '--bar-compare'], finished: ['--graph-node-finished', '--bar-sorted'],
    unreachable: ['--graph-node-unreachable', '--bar-eliminated'], text: ['--graph-node-text', '--bar-text'],
    textOn: ['--graph-node-text-on', '--canvas-bg'], start: ['--graph-start', '--bar-text'],
    edge: ['--graph-edge', '--bar-default'], examined: ['--graph-edge-examined', '--bar-text'],
    active: ['--graph-edge-active', '--bar-compare'], tree: ['--graph-edge-tree', '--bar-sorted']
  };

  // Đọc màu từ token CSS; token rỗng thì dùng token --bar-* gần nghĩa
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const get = function (name) { return cs.getPropertyValue(name).trim(); };
    const c = { bg: get('--canvas-bg'), barText: get('--bar-text') };
    Object.keys(TOKENS).forEach(function (k) { c[k] = get(TOKENS[k][0]) || get(TOKENS[k][1]) || c.barText; });
    return c;
  }

  // Trạng thái đỉnh: current > frontier > đã thăm > không tới được (khi done) > chưa thăm
  function nodeStatus(s, v) {
    if (s.current === v) return 'current';
    if (s.frontier.indexOf(v) >= 0) return 'frontier';
    if (s.orderOf[v] >= 0) return 'finished';
    return s.done ? 'unreachable' : 'unvisited';
  }

  // Ánh xạ pos [0,1]² vào hộp (w × h) với lề m (lề trên mt riêng); tỉ lệ hộp trong [1/1.6, 1.6], căn giữa vùng còn lại
  function mapPoints(pos, width, areaH, m, mt) {
    const availH = Math.max(1, areaH - mt - m);
    let w = Math.max(1, width - 2 * m);
    let h = availH;
    if (w / h > 1.6) w = 1.6 * h; else if (w / h < 1 / 1.6) h = 1.6 * w;
    h = Math.min(h, availH);
    const x0 = width / 2 - w / 2;
    const y0 = mt + (availH - h) / 2;
    return pos.map(function (p) { return [x0 + p[0] * w, y0 + p[1] * h]; });
  }

  // Lề trên: đủ chứa vòng đỉnh bắt đầu + chữ "s" (cao tới ~0.75·(r+4)+9 so với tâm) cộng khoảng thở
  // gap = clamp(0.06 · areaH, 6, 18); khung nhỏ co gap, không thấp hơn lề thường r + 6
  function topMargin(r, areaH) {
    const gap = clamp(0.06 * areaH, 6, 18);
    return Math.max(r + 6, 0.75 * (r + 4) + 9 + gap);
  }

  function minDistance(pts) {
    let d = Infinity;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) d = Math.min(d, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
    }
    return d;
  }

  // Bán kính đỉnh r = clamp(0.38 · d_min, 5, 16); lặp vài lần vì lề phụ thuộc r
  function layout(pos, width, areaH) {
    let r = 16;
    for (let i = 0; i < 3; i++) {
      const d = minDistance(mapPoints(pos, width, areaH, r + 6, topMargin(r, areaH)));
      r = clamp(0.38 * (d === Infinity ? 100 : d), 5, 16);
    }
    return { r: r, pts: mapPoints(pos, width, areaH, r + 6, topMargin(r, areaH)) };
  }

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
      if (key !== themeKey || !colors) { colors = readColors(); themeKey = key; }
      paint(state);
    }

    // Thứ bậc vẽ cạnh: thường < đã xét < cạnh cây < đang xét (cạnh ưu tiên cao vẽ sau, nằm trên)
    function edgeRank(s, k) {
      const e = s.edges[k];
      const a = s.activeEdge;
      if (a && AS.graphData.edgeIndex(s.edges, s.directed, a[0], a[1]) === k) return 3;
      const tree = s.parent[e[1]] === e[0] || (!s.directed && s.parent[e[0]] === e[1]);
      if (tree) return 2;
      return s.examined[k] ? 1 : 0;
    }

    function setEdgeStyle(rank) {
      const style = [[colors.edge, 1.5, []], [colors.examined, 2, [6, 4]], [colors.tree, 4, []], [colors.active, 3, []]][rank];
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
      const head = s.directed ? clamp(0.9 * r, 6, 10) : 0;
      const tip = [to[0] + dv[0] * (r + 1), to[1] + dv[1] * (r + 1)];
      const dir = unit(cx, cy, tip[0], tip[1]);
      const b = [tip[0] - dir[0] * head * 0.5, tip[1] - dir[1] * head * 0.5];
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      if (curved) ctx.quadraticCurveTo(cx, cy, b[0], b[1]); else ctx.lineTo(b[0], b[1]);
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
      const ranks = s.edges.map(function (e, k) { return edgeRank(s, k); });
      for (let rank = 0; rank <= 3; rank++) {
        s.edges.forEach(function (e, k) {
          if (ranks[k] !== rank) return;
          setEdgeStyle(rank);
          paintEdge(s, k, pts[e[0]], pts[e[1]], r, rank, !!both[e[1] + '-' + e[0]]);
        });
      }
      ctx.setLineDash([]);
    }

    function paintNode(s, v, p, r) {
      const st = nodeStatus(s, v);
      const solid = st === 'finished' || st === 'current';
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
      ctx.fillStyle = solid ? colors[st] : colors.bg;
      ctx.fill();
      if (st === 'frontier') { ctx.globalAlpha = 0.22; ctx.fillStyle = colors.frontier; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.strokeStyle = st === 'current' ? colors.start : colors[st];
      ctx.lineWidth = st === 'current' ? 3 : st === 'frontier' ? 2.5 : st === 'unreachable' ? 2 : 1.5;
      ctx.setLineDash(st === 'frontier' ? [4, 3] : st === 'unreachable' ? [1.5, 3] : []);
      ctx.stroke();
      ctx.setLineDash([]);
      if (st === 'unreachable') {
        ctx.beginPath();
        ctx.moveTo(p[0] - r * 0.7, p[1] + r * 0.7);
        ctx.lineTo(p[0] + r * 0.7, p[1] - r * 0.7);
        ctx.stroke();
      }
      if (r >= 8) {
        ctx.font = 'bold ' + clamp(0.95 * r, 8, 13) + 'px ' + FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = st === 'unreachable' ? 0.6 : 1;
        ctx.fillStyle = solid ? colors.textOn : colors.text;
        ctx.fillText(String(v), p[0], p[1] + 0.5);
        ctx.globalAlpha = 1;
      }
      if (r >= 10 && s.orderOf[v] >= 0) paintOrder(String(s.orderOf[v] + 1), p[0] + 0.75 * r, p[1] - 0.85 * r);
    }

    // Viên thuốc nhỏ ghi số thứ tự thăm (1-based)
    function paintOrder(text, x, y) {
      ctx.font = 'bold 10px ' + FONT;
      const w = ctx.measureText(text).width + 6;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = colors.bg;
      ctx.fillRect(x - w / 2, y - 6, w, 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.text;
      ctx.fillText(text, x, y + 0.5);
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
      const stripH = clamp(0.16 * height, 20, 30);
      const lay = layout(s.pos, width, height - stripH);
      paintEdges(s, lay.pts, lay.r);
      s.pos.forEach(function (_, v) { paintNode(s, v, lay.pts[v], lay.r); });
      paintStart(lay.pts[s.start], lay.r);
      ctx.textBaseline = 'alphabetic';
      AS.graphStrip.paint(ctx, colors, s, width, height, stripH);
      ctx.globalAlpha = 1;
    }

    function resize() {
      sizeCanvas();
      if (lastState && width > 0 && height > 0) {
        colors = readColors();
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
