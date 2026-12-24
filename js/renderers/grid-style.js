/* Màu, ngưỡng kích thước và phân loại ô cho renderer lưới (AlgoSim.gridStyle). Đọc token --grid-* từ CSS. */
(function (AS) {
  'use strict';

  // Ngưỡng theo cạnh ô s (px)
  const T = { GAP_MIN: 6, GAP2_MIN: 40, LETTER_MIN: 14, COST_NUM_MIN: 16, GF_MIN: 18, DASH_MIN: 8, MARK_MIN: 6 };
  const TOKENS = ['empty', 'wall', 'cost', 'cost-mark', 'open', 'closed', 'closed-edge', 'current', 'check', 'path', 'path-line',
    'start', 'goal', 'text', 'text-on', 'gap', 'ring', 'unreach'];

  // Chuyển '#rrggbb' hoặc 'rgb(r, g, b)' thành [r, g, b]
  function parseColor(str) {
    const hex = /^#([0-9a-f]{6})$/i.exec(str);
    if (hex) return [parseInt(hex[1].slice(0, 2), 16), parseInt(hex[1].slice(2, 4), 16), parseInt(hex[1].slice(4, 6), 16)];
    const m = /(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(str);
    return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [128, 128, 128];
  }

  // Trộn a với b theo t (0 = a, 1 = b)
  function mix(a, b, t) {
    const pa = parseColor(a);
    const pb = parseColor(b);
    const ch = function (i) { return Math.round(pa[i] + (pb[i] - pa[i]) * t); };
    return 'rgb(' + ch(0) + ',' + ch(1) + ',' + ch(2) + ')';
  }

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const get = function (name) { return cs.getPropertyValue(name).trim(); };
    const c = { bg: get('--canvas-bg') };
    TOKENS.forEach(function (t) { c[t] = get('--grid-' + t) || get('--bar-default') || '#888888'; });
    c.costFill = [];
    for (let k = 2; k <= 9; k++) c.costFill[k] = mix(c.empty, c.cost, 0.30 + 0.70 * (k - 2) / 7);
    return c;
  }

  // Cạnh ô, khe, vị trí căn giữa của lưới trong khung W×H
  function geometry(W, H, rows, cols) {
    const s = Math.max(2, Math.floor(Math.min(W / cols, H / rows)));
    return {
      s: s, gap: s >= T.GAP2_MIN ? 2 : s >= T.GAP_MIN ? 1 : 0,
      ox: Math.floor((W - cols * s) / 2), oy: Math.floor((H - rows * s) / 2)
    };
  }

  // Trạng thái nền của ô (không tính ô kề đang xét): wall > start > goal > current > path > closed > open > free
  function baseOf(st, k, onPath) {
    if (st.cost[k] === 0) return 'wall';
    if (k === st.start) return 'start';
    if (k === st.goal) return 'goal';
    if (k === st.current) return 'current';
    if (onPath) return 'path';
    if (st.status[k] === 2) return 'closed';
    if (st.status[k] === 1) return 'open';
    return 'free';
  }

  // Màu nền đặc cho các trạng thái nền đặc / tường / ô trống
  function fillOf(c, st, k, base) {
    switch (base) {
      case 'wall': return c.wall;
      case 'start': return c.start;
      case 'goal': return c.goal;
      case 'current': return c.current;
      case 'path': return c.path;
      case 'closed': return c.closed;
      default: return st.cost[k] >= 2 ? c.costFill[st.cost[k]] : c.empty; // free, open (open phủ thêm lớp mờ khi vẽ)
    }
  }

  // Nền đặc sáng dùng chữ --grid-text-on
  function isSolid(base) { return base === 'current' || base === 'path' || base === 'start' || base === 'goal'; }

  function font(px, bold) { return (bold ? '700 ' : '600 ') + px + 'px "Be Vietnam Pro", sans-serif'; }

  AS.gridStyle = {
    T: T, readColors: readColors, mix: mix, geometry: geometry, baseOf: baseOf, fillOf: fillOf, isSolid: isSolid, font: font
  };
})(window.AlgoSim);
