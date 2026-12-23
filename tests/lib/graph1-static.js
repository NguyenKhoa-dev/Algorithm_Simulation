'use strict';
/* Rà soát tĩnh đợt Đồ thị đợt 1 (T18, design): core/ui không chứa chuỗi riêng nhóm, token dark/light, markup danh sách thuật toán,
   file đổi < 300 dòng. Trả về mảng { id, ok, evidence }. */
const fs = require('fs');
const path = require('path');
const H = require('./harness');

const lines = function (f) { return H.read(f).split('\n'); };

function run() {
  const res = [];
  const add = function (id, ok, ev) { res.push({ id: id, ok: !!ok, evidence: ev }); };
  // core/ui/app không có chuỗi riêng nhóm đợt 1
  const hits = [];
  ['js/core', 'js/ui'].forEach(function (d) {
    fs.readdirSync(path.join(H.ROOT, d)).forEach(function (n) {
      lines(d + '/' + n).forEach(function (t, i) { if (/topo|bipartite|wholeGraph|\bcycle\b|connected-components|category\.id\s*===|cat\.id\s*===/i.test(t)) hits.push(d + '/' + n + ':' + (i + 1) + ': ' + t.trim()); });
    });
  });
  lines('js/app.js').forEach(function (t, i) { if (/topo|bipartite|wholeGraph|\bcycle\b|connected-components|category\.id\s*===|cat\.id\s*===/i.test(t)) hits.push('js/app.js:' + (i + 1) + ': ' + t.trim()); });
  add('T18-generic', hits.length === 0, hits.slice(0, 3).join(' | ') || 'js/core, js/ui, js/app.js không chứa topo/bipartite/wholeGraph/cycle/connected-components và không có nhánh theo id nhóm');
  // token dark + light đủ 12 token mới
  const css = H.read('css/tokens.css');
  const names = ['graph-comp-1', 'graph-comp-2', 'graph-comp-3', 'graph-comp-4', 'graph-comp-5', 'graph-comp-6', 'graph-comp-7', 'graph-comp-8', 'graph-side-a', 'graph-side-b', 'graph-edge-cycle', 'graph-node-stuck'];
  const li = css.indexOf('\nhtml.light');
  const dark = css.slice(0, li), light = css.slice(li);
  const miss = [];
  names.forEach(function (n) {
    const re = new RegExp('--' + n + ':\\s*#[0-9a-fA-F]{6}');
    if (!re.test(dark)) miss.push('dark ' + n);
    if (!re.test(light)) miss.push('light ' + n);
  });
  add('T13-tokens', miss.length === 0, miss.join(', ') || '12 token mới có cả dark lẫn light');
  // markup
  const html = H.read('index.html');
  const tpl = html.slice(html.indexOf('id="tpl-algo-item"'), html.indexOf('</template>', html.indexOf('id="tpl-algo-item"')));
  add('T3-markup', /data-role="hint"/.test(tpl) && /id="algo-drop-note"[^>]*role="status"[^>]*aria-live="polite"/.test(html) && /id="algo-drop-note"[^>]*class="[^"]*hidden/.test(html),
    'tpl-algo-item có [data-role=hint]; #algo-drop-note role=status aria-live=polite, ẩn mặc định');
  // < 300 dòng cho mọi JS/CSS mới/đổi trong đợt
  const files = ['js/core/registry.js', 'js/core/selftest.js', 'js/app.js', 'js/ui/sidebar.js', 'css/tokens.css', 'css/layout.css', 'css/views.css', 'css/step-panel.css'];
  const big = files.filter(function (f) { return lines(f).length >= 300; }).map(function (f) { return f + ' ' + lines(f).length; });
  add('T18-lines', big.length === 0, big.join(', ') || files.length + ' file core/ui/css đã đổi đều < 300 dòng');
  // mỗi file test mới < 300 dòng
  const tl = fs.readdirSync(path.join(H.ROOT, 'tests/lib')).filter(function (n) { return /^graph1-/.test(n); }).filter(function (n) { return lines('tests/lib/' + n).length >= 300; });
  add('T18-testLines', tl.length === 0, tl.join(', ') || 'file test graph1-* đều < 300 dòng');
  return res;
}

module.exports = { run: run };
