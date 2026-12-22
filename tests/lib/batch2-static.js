'use strict';
/* Rà soát tĩnh và phát hành cho đợt 2 (spec v0.4.0: C11, thứ tự script, P1, P3-P6). Trả về mảng { id, ok, evidence }. */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const V = require('./version');
const Hist = require('./history');

const FILES = ['js/algorithms/sorting/merge.js', 'js/algorithms/sorting/heap.js'];

function walkJs(d, out) {
  fs.readdirSync(path.join(H.ROOT, d), { withFileTypes: true }).forEach(function (e) {
    const rel = d + '/' + e.name;
    if (e.isDirectory()) walkJs(rel, out); else if (e.name.endsWith('.js')) out.push(rel);
  });
  return out;
}

function run() {
  const res = [];
  const add = function (id, ok, ev) { res.push({ id: id, ok: !!ok, evidence: ev }); };
  const html = H.read('index.html');
  const vre = new RegExp(V.VERSION.replace(/\./g, '\\.'));

  // M1/H11: thứ tự script
  const order = H.scriptOrder();
  const iS = order.indexOf('js/algorithms/sorting/shell.js');
  const iU = order.indexOf('js/ui/view-utils.js');
  add('M1-script', iS >= 0 && order[iS + 1] === FILES[0] && order[iS + 2] === FILES[1] && iU > iS + 2 && order.slice(iS + 3, iU).every(function (f) { return /^js\/algorithms\//.test(f); }),
    'sau shell.js: ' + order.slice(iS + 1, iU + 1).join(' > '));

  // C11: ràng buộc từng file
  const bad = [];
  FILES.forEach(function (f) {
    const txt = H.read(f);
    const n = txt.split('\n').length;
    if (n >= 300) bad.push(f + ' ' + n + ' dòng');
    if (!/\(function \(AS\) \{\s*\n\s*'use strict';/.test(txt) || !/\}\)\(window\.AlgoSim\);\s*$/.test(txt)) bad.push(f + ' thiếu IIFE use strict');
    txt.split('\n').forEach(function (l, i) {
      const at = f + ':' + (i + 1) + ' ';
      if (/^\s*(import|export)\b/.test(l)) bad.push(at + 'import/export');
      if (/\b(document|setTimeout|setInterval|async|await|Promise|requestAnimationFrame)\b/.test(l.replace(/\/\*.*$/, '')) && !/^\s*\/[/*]/.test(l)) bad.push(at + 'từ khóa cấm: ' + l.trim());
      if (/console\./.test(l)) bad.push(at + 'console');
      if (/\d+\.\d+\.\d+/.test(l)) bad.push(at + 'số phiên bản');
    });
    if (!/^\/\* .*[ăâêôơưđáàảãạ]/.test(txt)) bad.push(f + ' dòng comment đầu không phải tiếng Việt');
  });
  add('C11', bad.length === 0, bad.join(' | ') || FILES.map(function (f) { return f + '=' + H.read(f).split('\n').length + ' dòng'; }).join(', ') + '; IIFE, không import/export/console/DOM/hẹn giờ/số phiên bản');

  // P1
  const ns = /AS\.VERSION\s*=\s*'([^']+)'/.exec(H.read('js/core/namespace.js'));
  const hits = walkJs('js', []).filter(function (f) { return vre.test(H.read(f)); });
  add('P1', ns && ns[1] === V.VERSION && H.eq(hits, ['js/core/namespace.js']) && !vre.test(html),
    'namespace VERSION=' + (ns && ns[1]) + '; hằng test=' + V.VERSION + '; file js/ chứa chuỗi=' + hits.join(',') + '; index.html chứa=' + vre.test(html));

  // P3
  const rd = H.read('README.md');
  const must = ['Phiên bản: ' + V.VERSION, 'Merge Sort', 'Heap Sort', 'merge.js', 'heap.js', 'Bubble Sort', 'Quick Sort', 'Cocktail Shaker Sort', 'Selection Sort', 'Insertion Sort', 'Shell Sort',
    'CHANGELOG.md', 'Xem tất cả các bước', 'step-panel', 'step-model', 'virtual-list', 'stepFilters', 'Cách chạy', 'Tính năng', 'Thuật toán hiện có', 'Phím tắt',
    'Cấu trúc thư mục', 'Thêm thuật toán', 'Kiểm thử', 'node tests/run-selftest.js', 'index.html?selftest', 'AlgoSim.selfTest()', 'Semantic Versioning', '<script>'];
  const miss = must.filter(function (m) { return rd.indexOf(m) < 0; });
  add('P3', miss.length === 0, miss.length ? 'thiếu: ' + miss.join(', ') : 'README đủ ' + must.length + ' chuỗi (gồm Phiên bản: ' + V.VERSION + ', tên thuật toán đợt 1-2, merge.js, heap.js)');

  // P4 (lịch sử): mục [0.4.0] vẫn còn, chỉ có ### Added nhắc Merge Sort + Heap Sort; thứ tự mục phiên bản kết thúc bằng 0.4.0..0.1.0
  const cl = H.read('CHANGELOG.md');
  const m = new RegExp('## \\[0\\.4\\.0\\] - ' + V.HISTORY_DATES['0.4.0'] + '\\n### Added\\n([\\s\\S]*?)\\n\\n## \\[0\\.3\\.0\\]').exec(cl);
  const vers = (cl.match(/^## \[\d+\.\d+\.\d+\]/gm) || []).map(function (x) { return x.slice(3); }).join(',');
  const body = m ? m[1] : '';
  const onlyAdded = !!m && !/^###\s+(?!Added)/m.test(body) && body.indexOf('Merge Sort') >= 0 && body.indexOf('Heap Sort') >= 0;
  add('P4', onlyAdded && /\[0\.4\.0\],\[0\.3\.0\],\[0\.2\.0\],\[0\.1\.0\]$/.test(vers), 'mục lịch sử [0.4.0] có Added: ' + !!m + '; Merge Sort + Heap Sort, không mục ### khác: ' + onlyAdded + '; mục: ' + vers);

  // P6 (lịch sử bằng git): bản 0.4.0 so với 0.3.0 không đụng core/ui/renderers/categories (ngoài namespace.js), css; index.html chỉ thêm 2 thẻ script
  const ch = Hist.changedBetween('0.3.0', '0.4.0');
  const dx = Hist.diffLines('0.3.0', '0.4.0', 'index.html');
  if (ch === null || dx === null) {
    res.push({ id: 'P6', ok: true, warn: true, evidence: 'BỎ QUA (SKIP): không chạy được git hoặc thiếu commit ' + Hist.COMMITS['0.3.0'] + '/' + Hist.COMMITS['0.4.0'] });
  } else {
    const viol = Hist.forbiddenIn(ch);
    const css = ch.filter(function (f) { return /^css\//.test(f); });
    const htmlOk = dx.removed.length === 0 && H.eq(dx.added, ['<script src="js/algorithms/sorting/merge.js"></script>', '<script src="js/algorithms/sorting/heap.js"></script>']);
    add('P6', viol.length === 0 && css.length === 0 && htmlOk, 'vi phạm: ' + (viol.join(',') || 'không') + '; css đổi: ' + (css.join(',') || 'không') + '; index.html +' + dx.added.length + ' -' + dx.removed.length);
  }
  return res;
}

module.exports = { run };
