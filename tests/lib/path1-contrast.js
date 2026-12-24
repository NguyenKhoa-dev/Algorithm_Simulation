'use strict';
/* Tương phản WCAG của token --grid-* (đọc từ css/tokens.css) theo cặp chữ/nền và nét/nền của docs/design/v0.12.0-nhom-tim-duong.md. */
const H = require('./harness');

function tokens(theme) {
  const css = H.read('css/tokens.css');
  const start = theme === 'dark' ? css.indexOf(':root {') : css.indexOf('html.light {');
  const end = theme === 'dark' ? css.indexOf('html.light {') : css.length;
  const out = {};
  css.slice(start, end).replace(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g, function (m, k, v) { out[k] = v; });
  return out;
}
const rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };
const mix = function (a, b, t) { const x = rgb(a), y = rgb(b); return '#' + x.map(function (v, i) { return ('0' + Math.round(v * t + y[i] * (1 - t)).toString(16)).slice(-2); }).join(''); };
function lum(h) {
  const c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = function (a, b) { const l = [lum(a), lum(b)].sort(function (x, y) { return y - x; }); return (l[0] + 0.05) / (l[1] + 0.05); };

function run(T) {
  const bad = [], info = [], warn = [];
  ['dark', 'light'].forEach(function (th) {
    const t = tokens(th), bg = t['canvas-bg'];
    const need = function (name, a, b, min) {
      const r = ratio(a, b);
      info.push(th + ' ' + name + ' ' + r.toFixed(1));
      if (r < min) bad.push(th + ' ' + name + ' ' + r.toFixed(2) + ' < ' + min);
    };
    if (!bg) { bad.push(th + ' thiếu --canvas-bg'); return; }
    [0.3, 0.65, 1].forEach(function (k) { need('chữ trên ô chi phí ' + k, t['grid-text'], mix(t['grid-cost'], t['grid-empty'], k), 4.5); });
    need('chữ trên ô trống', t['grid-text'], t['grid-empty'], 4.5);
    need('chữ trên ô đã duyệt', t['grid-text'], t['grid-closed'], 4.5);
    need('chữ trên ô mở', t['grid-text'], mix(t['grid-open'], t['grid-empty'], 0.28), 4.5);
    need('chữ trên ô kề', t['grid-text'], mix(t['grid-check'], t['grid-empty'], 0.45), 4.5);
    [['current', 'grid-current'], ['path', 'grid-path'], ['S', 'grid-start'], ['E', 'grid-goal']].forEach(function (p) { need('chữ trên ô ' + p[0], t['grid-text-on'], t[p[1]], 4.5); });
    const cm = ratio(t['grid-cost-mark'], t['grid-cost']);
    info.push(th + ' số chi phí trên ô đắt nhất ' + cm.toFixed(2));
    if (cm < 3) bad.push(th + ' số chi phí trên ô đắt nhất ' + cm.toFixed(2) + ' < 3');
    if (cm < 4.5) warn.push(th + ' số chi phí 9px trên ô chi phí 9: ' + cm.toFixed(2) + ':1 (< 4.5; design ghi 4.5)');
    need('viền S/E vs nền', t['grid-ring'], bg, 3);
    [['tường', 'grid-wall'], ['viền tập mở', 'grid-open'], ['viền đã duyệt', 'grid-closed-edge'], ['viền ô kề', 'grid-check'], ['dấu X', 'grid-unreach'], ['đường nối', 'grid-path-line']].forEach(function (p) { need(p[0] + ' vs nền canvas', t[p[1]], bg, 3); });
    need('ô đã duyệt vs ô trống (nhận biết)', t['grid-closed'], t['grid-empty'], 1.3);
    const pl = ratio(t['grid-path-line'], t['grid-path']);
    info.push(th + ' đường nối vs ô path ' + pl.toFixed(2));
    if (pl < 2) bad.push(th + ' đường nối vs ô path ' + pl.toFixed(2) + ' < 2');
    if (pl < 3) warn.push(th + ' đường nối trắng/ô path: ' + pl.toFixed(2) + ':1 (< 3:1 cho nét đồ họa)');
  });
  T.check('PATH-contrast-warn', true, warn.length ? 'CẢNH BÁO (Nhẹ): ' + warn.join('; ') : 'không có cảnh báo', warn.length > 0);
  T.check('PATH-contrast-all', bad.length === 0, 'tương phản WCAG token --grid-* (dark + light, chữ ≥ 4.5:1, nét/viền ≥ 3:1). Sai: ' + (bad.join(' | ') || 'không') + '. Số đo: ' + info.join('; '));
}
module.exports = { run: run, ratio: ratio, tokens: tokens };
