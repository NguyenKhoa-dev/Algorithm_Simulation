/* Renderer "array-bars": vẽ mảng dạng cột lên canvas, màu đọc từ design token CSS. */
(function (AS) {
  'use strict';

  const TOKENS = ['default', 'compare', 'read', 'swap', 'pivot', 'sorted'];

  // Đọc màu từ token (--bar-*); --bar-range-dim là số opacity
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const get = function (name) { return cs.getPropertyValue(name).trim(); };
    const c = { bg: get('--canvas-bg'), text: get('--bar-text'), accent: get('--accent') };
    TOKENS.forEach(function (t) { c[t] = get('--bar-' + t); });
    if (!c.read) c.read = c.compare; // token thiếu thì dùng màu so sánh
    const dim = parseFloat(get('--bar-range-dim'));
    c.dim = isNaN(dim) ? 0.35 : dim;
    return c;
  }

  // Màu cột k theo thứ tự ưu tiên: swap > compare > read > pivot > sorted > default
  function barStatus(state, k) {
    if (state.swap.indexOf(k) >= 0) return 'swap';
    if (state.compare.indexOf(k) >= 0) return 'compare';
    if (state.read.indexOf(k) >= 0) return 'read';
    if (state.pivot === k) return 'pivot';
    if (state.sorted[k]) return 'sorted';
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
      const maxH = height - top - 4;
      const maxV = Math.max(Math.max.apply(null, a), 1);
      const gap = barW >= 6 ? 1 : 0;
      const r = state.range;

      if (r) { // dải nền cho đoạn đang xét
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = colors.accent;
        ctx.fillRect(padX + r[0] * barW, 0, (r[1] - r[0] + 1) * barW, height);
      }
      ctx.font = '11px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      for (let k = 0; k < n; k++) {
        const status = barStatus(state, k);
        const outside = r && status === 'default' && (k < r[0] || k > r[1]);
        const h = Math.max(2, Math.round(a[k] / maxV * maxH));
        const x = padX + k * barW;
        ctx.globalAlpha = outside ? colors.dim : 1;
        ctx.fillStyle = colors[status];
        ctx.fillRect(x + gap / 2, height - 4 - h, Math.max(1, barW - gap), h);
        if (showNum) {
          ctx.fillStyle = colors.text;
          ctx.fillText(String(a[k]), x + barW / 2, height - 4 - h - 3);
        }
      }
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
      // Gộp nhiều lần đổi kích thước liên tiếp (vd: panel trượt) thành một lần vẽ mỗi khung hình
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

  AS.registerRenderer('array-bars', { create: create });
})(window.AlgoSim);
