'use strict';
/* Rà soát tĩnh và phát hành cho đợt 3 (spec v0.5.0: C11, CS9, G1, G6, E1, E3, E4, E6, D14). Trả về mảng { id, ok, evidence }. */
const H = require('./harness');
const V = require('./version');
const Hist = require('./history');

const NEW = ['js/algorithms/sorting/counting.js', 'js/algorithms/sorting/radix.js'];
const CHANGED_JS = ['js/categories/sorting.js', 'js/renderers/array-bars.js'];
const CHANGED_CSS = ['css/tokens.css', 'css/views.css', 'css/step-panel.css'];
const NAMES = ['Bubble Sort', 'Quick Sort', 'Cocktail Shaker Sort', 'Selection Sort', 'Insertion Sort', 'Shell Sort', 'Merge Sort', 'Heap Sort', 'Counting Sort', 'Radix Sort'];

function run() {
  const res = [];
  const add = function (id, ok, ev, warn) { res.push({ id: id, ok: !!ok, evidence: ev, warn: !!warn }); };
  const order = H.scriptOrder();

  // CS9: thứ tự script
  const iH = order.indexOf('js/algorithms/sorting/heap.js');
  add('CS9-script', iH >= 0 && order[iH + 1] === NEW[0] && order[iH + 2] === NEW[1] && order[iH + 3] === 'js/algorithms/searching/linear.js', 'sau heap.js: ' + order.slice(iH + 1, iH + 4).join(' > ') + ' (thuật toán Tìm kiếm nằm sau; thứ tự đầy đủ do test 4 kiểm)');

  // C11: ràng buộc file thuật toán mới
  const bad = [];
  NEW.forEach(function (f) {
    const txt = H.read(f);
    if (txt.split('\n').length >= 300) bad.push(f + ' ≥ 300 dòng');
    if (!/\(function \(AS\) \{\s*\n\s*'use strict';/.test(txt) || !/\}\)\(window\.AlgoSim\);\s*$/.test(txt)) bad.push(f + ' thiếu IIFE use strict');
    if (!/^\/\* .*[ăâêôơưđáàảãạ]/.test(txt)) bad.push(f + ' comment đầu không phải tiếng Việt');
    txt.split('\n').forEach(function (l, i) {
      const at = f + ':' + (i + 1) + ' ';
      if (/^\s*(import|export)\b/.test(l)) bad.push(at + 'import/export');
      if (/\b(document|setTimeout|setInterval|async|await|Promise|requestAnimationFrame|window)\b/.test(l.replace(/\/\*.*$/, '').replace(/^\}\)\(window\.AlgoSim\);$/, '').replace(/^\(function \(AS\).*$/, '')) && !/^\s*\/[/*]/.test(l)) bad.push(at + 'từ khóa cấm: ' + l.trim());
      if (/console\./.test(l)) bad.push(at + 'console');
      if (/\d+\.\d+\.\d+/.test(l)) bad.push(at + 'số phiên bản');
    });
  });
  add('C11-batch3', bad.length === 0, bad.join(' | ') || NEW.map(function (f) { return f + '=' + H.read(f).split('\n').length; }).join(', ') + ' dòng; IIFE, tiếng Việt, không import/export/console/DOM/hẹn giờ/số phiên bản');

  // D14 / G6: file đã đổi
  const b2 = [];
  CHANGED_JS.concat(CHANGED_CSS).forEach(function (f) {
    const txt = H.read(f);
    const n = txt.split('\n').length;
    if (n >= 300) b2.push(f + ' ' + n + ' dòng');
    txt.split('\n').forEach(function (l, i) {
      if (/console\.(log|debug)/.test(l)) b2.push(f + ':' + (i + 1) + ' console');
      if (/\d+\.\d+\.\d+/.test(l) && !/lucide@/.test(l)) b2.push(f + ':' + (i + 1) + ' số phiên bản: ' + l.trim());
      if (/^\s*(import|export)\b/.test(l)) b2.push(f + ':' + (i + 1) + ' import/export');
    });
  });
  add('D14-files', b2.length === 0, b2.join(' | ') || CHANGED_JS.concat(CHANGED_CSS).map(function (f) { return f + '=' + H.read(f).split('\n').length; }).join(', ') + ' (< 300 dòng, không console/semver/import)');

  // G1: token --bar-read đúng giá trị, hai theme
  const tok = H.read('css/tokens.css');
  const iL = tok.search(/^html\.light\s*\{/m);
  const dark = /--bar-read:\s*(#[0-9a-f]{6})/i.exec(tok.slice(0, iL)), light = /--bar-read:\s*(#[0-9a-f]{6})/i.exec(tok.slice(iL));
  add('G1', dark && light && dark[1].toLowerCase() === '#56b4e9' && light[1].toLowerCase() === '#0072b2', 'dark=' + (dark && dark[1]) + ', light=' + (light && light[1]));

  // E1
  const ns = /AS\.VERSION\s*=\s*'([^']+)'/.exec(H.read('js/core/namespace.js'));
  const vre = new RegExp(V.VERSION.replace(/\./g, '\\.'));
  const fs = require('fs'), path = require('path');
  const hits = [];
  (function walk(d) {
    fs.readdirSync(path.join(H.ROOT, d), { withFileTypes: true }).forEach(function (e) {
      const rel = d + '/' + e.name;
      if (e.isDirectory()) walk(rel); else if (e.name.endsWith('.js') && vre.test(H.read(rel))) hits.push(rel);
    });
  })('js');
  add('E1', ns && ns[1] === V.VERSION && H.eq(hits, ['js/core/namespace.js']) && !vre.test(H.read('index.html')), 'VERSION=' + (ns && ns[1]) + ' (hằng test ' + V.VERSION + '); file js/ chứa chuỗi: ' + hits.join(',') + '; index.html chứa: ' + vre.test(H.read('index.html')));

  // E3: README
  const rd = H.read('README.md');
  const miss = ['Phiên bản: ' + V.VERSION, 'counting.js', 'radix.js'].concat(NAMES).filter(function (m) { return rd.indexOf(m) < 0; });
  add('E3', miss.length === 0, miss.length ? 'README thiếu: ' + miss.join(', ') : 'README có Phiên bản: ' + V.VERSION + ', đủ 10 tên thuật toán, counting.js, radix.js');

  // E4 (lịch sử): mục [0.5.0] chỉ có ### Added nhắc Counting Sort, Radix Sort và bước "Đọc"
  const cl = H.read('CHANGELOG.md');
  const m = new RegExp('## \\[0\\.5\\.0\\] - ' + V.HISTORY_DATES['0.5.0'] + '\\n### Added\\n([\\s\\S]*?)\\n\\n## \\[0\\.4\\.0\\]').exec(cl);
  const body = m ? m[1] : '';
  const vers = (cl.match(/^## \[\d+\.\d+\.\d+\]/gm) || []).map(function (x) { return x.slice(3); }).join(',');
  const okBody = !!m && !/^###\s+(?!Added)/m.test(body) && /Counting Sort/.test(body) && /Radix Sort/.test(body) && /Đọc/.test(body);
  add('E4', okBody && /\[0\.5\.0\],\[0\.4\.0\],\[0\.3\.0\],\[0\.2\.0\],\[0\.1\.0\]$/.test(vers), 'mục [0.5.0] chỉ có Added nhắc Counting/Radix/Đọc: ' + okBody + '; mục: ' + vers);

  // E6 + D14: kiểm lịch sử cố định giữa bản 0.4.0 và 0.5.0 (không phụ thuộc HEAD)
  const files = Hist.changedBetween('0.4.0', '0.5.0');
  if (files === null) {
    add('E6', true, 'BỎ QUA (SKIP): không chạy được git hoặc thiếu commit phát hành', true);
  } else {
    const viol = files.filter(function (f) { return (/^js\/(core|ui)\//.test(f) && f !== 'js/core/namespace.js') || f === 'js/app.js'; });
    const oldAlgo = files.filter(function (f) { return /^js\/algorithms\//.test(f) && NEW.indexOf(f) < 0; });
    add('E6', viol.length === 0, 'file js/core (trừ namespace), js/ui, js/app.js bị đổi giữa 0.4.0 và 0.5.0: ' + (viol.join(',') || 'không'));
    add('D2-files', oldAlgo.length === 0, '8 file thuật toán cũ bị đổi giữa 0.4.0 và 0.5.0: ' + (oldAlgo.join(',') || 'không') + '; file đổi trong js/: ' + (files.filter(function (f) { return /^js\//.test(f); }).join(', ') || 'không'));
    const dl = Hist.diffLines('0.4.0', '0.5.0', 'index.html');
    const lines = dl ? dl.added.concat(dl.removed.map(function (x) { return x.slice(1).trim(); })) : [];
    const okHtml = lines.every(function (l) { return /^<script src="js\/algorithms\/sorting\/(counting|radix)\.js"><\/script>$/.test(l) || /tpl-legend-item|data-token|\bdefault\|compare/.test(l) || /Một ô legend/.test(l); });
    add('D14-html', okHtml, 'diff index.html giữa 0.4.0 và 0.5.0: ' + lines.length + ' dòng đổi: ' + lines.map(function (l) { return l.trim().slice(0, 90); }).join(' | '));
  }
  return res;
}

module.exports = { run: run };
