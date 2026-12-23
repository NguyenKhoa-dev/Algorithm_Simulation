/* Renderer "array-search": vẽ mảng tìm kiếm dạng cột, ô đã loại (cột rỗng), ô tìm thấy và đường x nét đứt. */
(function (AS) {
  'use strict';

  const TOKENS = ['default', 'compare', 'found', 'eliminated', 'target'];

  // Đọc màu từ token (--bar-*); --bar-range-dim là số opacity
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const get = function (name) { return cs.getPropertyValue(name).trim(); };
    const c = { bg: get('--canvas-bg'), text: get('--bar-text'), accent: get('--accent') };
    TOKENS.forEach(function (t) { c[t] = get('--bar-' + t); });
    if (!c.eliminated) c.eliminated = c.default;
    if (!c.found) c.found = c.default;
    if (!c.target) c.target = c.text;
    return c;
  }

  // Trạng thái cột k: found > compare > eliminated > default
  function barStatus(s, k) {
    if (s.result !== null && s.result >= 0 && s.result === k) return 'found';
    if (s.compare.indexOf(k) >= 0) return 'compare';
    const outside = s.range && (k < s.range[0] || k > s.range[1]);
    if (s.checked[k] || outside || s.result === -1) return 'eliminated';
    return 'default';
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

    // Một cột: đặc (default/compare/found) hoặc rỗng viền (đã loại)
    function paintBar(status, x, y, w, h) {
      if (status !== 'eliminated') {
        ctx.fillStyle = colors[status];
        ctx.fillRect(x, y, w, h);
        if (status === 'found' && w >= 6) {
          ctx.strokeStyle = colors.text;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2));
        }
        return;
      }
      ctx.fillStyle = colors.eliminated;
      ctx.globalAlpha = w >= 6 ? 0.18 : 0.45;
      ctx.fillRect(x, y, w, h);
      if (w >= 6) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = colors.eliminated;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, Math.max(1, h - 1.5));
      }
    }

    // Đường x nét đứt kèm nhãn ở mép trái (nhãn đặt dưới đường nếu sát đỉnh)
    function paintTarget(y) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.target;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
      ctx.setLineDash([]);
      const text = 'x = ' + lastState.target;
      ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'left';
      const tw = ctx.measureText(text).width;
      const ty = y - 18 < 0 ? y + 4 : y - 18;
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = colors.bg;
      ctx.fillRect(6, ty, tw + 6, 14);
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.target;
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 9, ty + 7);
      ctx.textBaseline = 'alphabetic';
    }

    function paint(state) {
      const a = state.array;
      const n = a.length;
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);
      if (n === 0) return;
      const padX = 8;
      const barW = (width - padX * 2) / n;
      const showNum = barW >= 20;
      const top = showNum ? 18 : 6;
      const bottom = showNum ? 18 : 4;
      const maxH = height - top - bottom;
      const maxV = Math.max(Math.max.apply(null, a), state.target, 1);
      const gap = barW >= 6 ? 1 : 0;
      const r = state.range;

      if (r) { // dải nền cho vùng tìm kiếm
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = colors.accent;
        ctx.fillRect(padX + r[0] * barW, 0, (r[1] - r[0] + 1) * barW, height);
      }
      ctx.textAlign = 'center';
      for (let k = 0; k < n; k++) {
        const status = barStatus(state, k);
        const h = Math.max(2, Math.round(a[k] / maxV * maxH));
        const x = padX + k * barW;
        ctx.globalAlpha = 1;
        paintBar(status, x + gap / 2, height - bottom - h, Math.max(1, barW - gap), h);
        if (showNum) {
          ctx.font = '11px "Be Vietnam Pro", sans-serif';
          ctx.fillStyle = colors.text;
          ctx.globalAlpha = status === 'eliminated' ? 0.6 : 1;
          ctx.fillText(String(a[k]), x + barW / 2, height - bottom - h - 3);
          ctx.font = '10px "Be Vietnam Pro", sans-serif';
          ctx.globalAlpha = 0.7;
          ctx.fillText(String(k), x + barW / 2, height - 5);
        }
      }
      paintTarget(height - bottom - state.target / maxV * maxH);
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

    // Tự vẽ lại khi khung đổi kích thước (không reset player)
    if (typeof ResizeObserver === 'function') {
      // Gộp nhiều lần đổi kích thước liên tiếp thành một lần vẽ mỗi khung hình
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

  AS.registerRenderer('array-search', { create: create });
})(window.AlgoSim);
