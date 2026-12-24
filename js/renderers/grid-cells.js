/* Renderer "grid-cells": vẽ lưới ô vuông của nhóm Tìm đường (tường, chi phí, tập mở, đã duyệt, đường đi, chữ g/f). */
(function (AS) {
  'use strict';

  const ST = AS.gridStyle;
  const T = ST.T;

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
      if (key !== themeKey || !colors) { colors = ST.readColors(); themeKey = key; }
      paint(state);
    }

    // Viền trong ô (vẽ trong ô nên không tràn vào khe); inset = khoảng cách từ mép
    function frame(x, y, w, color, lineWidth, inset, dash) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.setLineDash(dash || []);
      ctx.strokeRect(x + inset, y + inset, w - 2 * inset, w - 2 * inset);
      ctx.setLineDash([]);
    }

    // Nền và viền của một ô theo thứ tự ưu tiên của spec
    function paintCell(st, k, x, y, w, base) {
      const c = colors;
      ctx.globalAlpha = 1;
      ctx.fillStyle = ST.fillOf(c, st, k, base);
      ctx.fillRect(x, y, w, w);
      const big = w >= T.GAP_MIN;
      if (base === 'open') {
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = c.open;
        ctx.fillRect(x, y, w, w);
        ctx.globalAlpha = 1;
        if (w >= T.DASH_MIN) frame(x, y, w, c.open, 2, 1, [3, 2]);
      } else if (base === 'closed' && big) {
        frame(x, y, w, c['closed-edge'], 1.5, 0.75);
      }
      if (st.active === k && base !== 'wall' && base !== 'start' && base !== 'goal' && base !== 'current') {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = c.check;
        ctx.fillRect(x, y, w, w);
        ctx.globalAlpha = 1;
        if (w >= T.DASH_MIN) frame(x, y, w, c.check, 2, 1, [3, 2]);
        ctx.fillStyle = c.ring;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + w / 2, Math.max(1, 0.12 * w), 0, Math.PI * 2);
        ctx.fill();
      }
      if (!big) return;
      if (base === 'start') frame(x, y, w, c.ring, 2, 1);
      if (base === 'goal') { frame(x, y, w, c.ring, 1.5, 0.75); if (w >= 10) frame(x, y, w, c.ring, 1.5, 3); }
      if (k === st.current) frame(x, y, w, c.ring, 3, 1.5);
    }

    // Tam giác góc trên-phải đánh dấu ô chi phí cao
    function paintMark(st, k, x, y, w, base) {
      if (w < T.MARK_MIN || st.cost[k] < 2 || base === 'start' || base === 'goal') return;
      const t = Math.max(3, Math.round((base === 'path' || base === 'current' ? 0.26 : 0.34) * w));
      ctx.fillStyle = colors['cost-mark'];
      ctx.beginPath();
      ctx.moveTo(x + w - t, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + t);
      ctx.closePath();
      ctx.fill();
    }

    // Đường gấp khúc nối tâm các ô trên path (lớn dần theo step)
    function paintPath(st, geo) {
      if (st.path.length < 2) return;
      const s = geo.s;
      ctx.strokeStyle = colors['path-line'];
      ctx.lineWidth = s < T.GAP_MIN ? 2 : Math.min(5, Math.max(2, Math.round(0.22 * s)));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      st.path.forEach(function (k, i) {
        const px = geo.ox + (k % st.cols) * s + s / 2;
        const py = geo.oy + Math.floor(k / st.cols) * s + s / 2;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // Chữ chỉ vẽ khi vừa ô (đo bằng measureText, cỡ >= 9px)
    function text(str, cx, cy, size, color, align, baseline, maxW) {
      if (size < 9) return;
      ctx.font = ST.font(size, align === 'left');
      if (ctx.measureText(str).width + 4 > maxW) return;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      ctx.fillText(str, cx, cy);
    }

    // S, E: chữ khi ô đủ lớn, ngược lại chấm tròn (S) và hình thoi (E)
    function paintSymbol(label, x, y, w) {
      const cx = x + w / 2;
      const cy = y + w / 2;
      if (w >= T.LETTER_MIN) { text(label, cx, cy, Math.min(20, Math.max(9, Math.floor(0.6 * w))), colors['text-on'], 'center', 'middle', w); return; }
      if (w < T.GAP_MIN) return;
      ctx.fillStyle = colors['text-on'];
      ctx.beginPath();
      if (label === 'S') ctx.arc(cx, cy, 0.22 * w, 0, Math.PI * 2);
      else { const r = 0.26 * w; ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath(); }
      ctx.fill();
    }

    // Chữ số chi phí (góc trên-trái) và g hoặc f (giữa ô)
    function paintNumbers(st, k, x, y, w, base) {
      const solid = ST.isSolid(base);
      const ink = solid ? colors['text-on'] : colors.text;
      const costShown = w >= T.COST_NUM_MIN && st.cost[k] >= 2 && base !== 'start' && base !== 'goal';
      if (costShown) text(String(st.cost[k]), x + 2, y + 2, 9, solid ? colors['text-on'] : colors['cost-mark'], 'left', 'top', w);
      const val = st.priority === 'g+h' || st.priority === 'h' ? st.f[k] : st.g[k];
      if (w < T.GF_MIN || val < 0 || base === 'start' || base === 'goal') return;
      const size = Math.min(13, Math.max(9, Math.floor(0.42 * w)));
      text(String(val), x + w / 2, y + w / 2 + (costShown ? 0.12 * w : 0), size, ink, 'center', 'middle', w);
    }

    // Dấu X trên E khi không tới được (sau notFound)
    function paintUnreachable(st, geo) {
      const s = geo.s;
      const w = s - geo.gap;
      const x = geo.ox + (st.goal % st.cols) * s;
      const y = geo.oy + Math.floor(st.goal / st.cols) * s;
      ctx.strokeStyle = colors.unreach;
      ctx.lineWidth = Math.max(2, 0.14 * w);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 0.2 * w, y + 0.2 * w);
      ctx.lineTo(x + 0.8 * w, y + 0.8 * w);
      ctx.moveTo(x + 0.8 * w, y + 0.2 * w);
      ctx.lineTo(x + 0.2 * w, y + 0.8 * w);
      ctx.stroke();
      if (w >= T.GAP_MIN) frame(x, y, w, colors.unreach, 2, 1, [3, 2]);
    }

    function paint(st) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);
      const geo = ST.geometry(width, height, st.rows, st.cols);
      const s = geo.s;
      const w = s - geo.gap;
      ctx.fillStyle = colors.gap;
      ctx.fillRect(geo.ox, geo.oy, st.cols * s, st.rows * s);
      const onPath = {};
      st.path.forEach(function (k) { onPath[k] = true; });
      const bases = [];
      for (let k = 0; k < st.rows * st.cols; k++) {
        const x = geo.ox + (k % st.cols) * s;
        const y = geo.oy + Math.floor(k / st.cols) * s;
        bases[k] = ST.baseOf(st, k, onPath[k] === true);
        paintCell(st, k, x, y, w, bases[k]);
        paintMark(st, k, x, y, w, bases[k]);
      }
      paintPath(st, geo);
      for (let k = 0; k < st.rows * st.cols; k++) {
        if (bases[k] === 'wall') continue;
        const x = geo.ox + (k % st.cols) * s;
        const y = geo.oy + Math.floor(k / st.cols) * s;
        paintNumbers(st, k, x, y, w, bases[k]);
        if (k === st.start) paintSymbol('S', x, y, w);
        if (k === st.goal) paintSymbol('E', x, y, w);
      }
      if (st.outcome === 'notFound') paintUnreachable(st, geo);
      ctx.globalAlpha = 1;
    }

    function resize() {
      sizeCanvas();
      if (lastState && width > 0 && height > 0) {
        colors = ST.readColors();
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

  AS.registerRenderer('grid-cells', { create: create });
})(window.AlgoSim);
