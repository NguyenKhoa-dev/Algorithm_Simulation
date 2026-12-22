'use strict';
/* Rà soát tĩnh và phát hành cho đợt 1 (spec v0.3.0 §10: R4, V, W). Trả về mảng { id, ok, evidence }. */
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const H = require('./harness');
const V = require('./version');
const E = require('./batch1-expected');

const FILES = { 'cocktail-sort': 'cocktail', 'selection-sort': 'selection', 'insertion-sort': 'insertion', 'shell-sort': 'shell' };
const NEW_FILES = E.NEW_IDS.map(function (id) { return 'js/algorithms/sorting/' + FILES[id] + '.js'; });

function git(args) {
  try { return cp.execFileSync('git', args, { cwd: H.ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; }
}

function run() {
  const res = [];
  const add = function (id, ok, ev) { res.push({ id: id, ok: !!ok, evidence: ev }); };
  const html = H.read('index.html');

  // R4: thứ tự thẻ script
  const order = H.scriptOrder();
  const iQ = order.indexOf('js/algorithms/sorting/quick.js');
  const iU = order.indexOf('js/ui/view-utils.js');
  add('R4', iQ >= 0 && H.eq(order.slice(iQ + 1, iQ + 5), NEW_FILES) && iQ + 5 <= iU && order.slice(iQ + 5, iU).every(function (f) { return /^js\/algorithms\//.test(f); }),
    'sau quick.js: ' + order.slice(iQ + 1, iU + 1).join(' > '));

  // V1: ràng buộc từng file
  const bad = [];
  NEW_FILES.forEach(function (f) {
    const txt = H.read(f);
    const n = txt.split('\n').length;
    if (n >= 300) bad.push(f + ' ' + n + ' dòng');
    if (!/\(function \(AS\) \{\s*\n\s*'use strict';/.test(txt) || !/\}\)\(window\.AlgoSim\);\s*$/.test(txt)) bad.push(f + ' thiếu IIFE use strict');
    txt.split('\n').forEach(function (l, i) {
      if (/^\s*(import|export)\b/.test(l)) bad.push(f + ':' + (i + 1) + ' import/export');
      if (/\b(document|setTimeout|setInterval|async|await|Promise)\b/.test(l)) bad.push(f + ':' + (i + 1) + ' từ khóa cấm: ' + l.trim());
      if (/console\.(log|debug)\b/.test(l)) bad.push(f + ':' + (i + 1) + ' console');
      if (/\d+\.\d+\.\d+/.test(l)) bad.push(f + ':' + (i + 1) + ' số phiên bản: ' + l.trim());
    });
  });
  add('V1', bad.length === 0, bad.join(' | ') || '4 file < 300 dòng (' + NEW_FILES.map(function (f) { return H.read(f).split('\n').length; }).join('/') + '), IIFE, không từ khóa cấm, không số phiên bản');

  // V2: không sửa core (ngoài namespace.js), ui, renderers, categories so với HEAD (bản 0.2.0)
  const st = git(['status', '--short']);
  if (st === null) {
    res.push({ id: 'V2', ok: true, warn: true, evidence: 'BỎ QUA: không chạy được git trong môi trường này' });
  } else {
    const changed = st.split('\n').filter(Boolean).map(function (l) { return l.slice(3).trim().replace(/^"|"$/g, ''); });
    const viol = changed.filter(function (f) { return /^js\/(core|ui|renderers|categories)\//.test(f) && f !== 'js/core/namespace.js'; });
    add('V2', viol.length === 0, viol.join(', ') || 'file đổi trong js/: ' + (changed.filter(function (f) { return /^js\//.test(f); }).join(', ') || 'không'));
  }

  // W1
  const ns = /AlgoSim\.VERSION\s*=\s*'([^']+)'|AS\.VERSION\s*=\s*'([^']+)'/.exec(H.read('js/core/namespace.js'));
  const ver = ns && (ns[1] || ns[2]);
  add('W1', ver === V.VERSION, 'namespace.js VERSION=' + ver + ', hằng test=' + V.VERSION);
  // W2
  const hits = [];
  const vre = new RegExp(V.VERSION.replace(/\./g, '\\.'));
  const walk = function (d) {
    fs.readdirSync(path.join(H.ROOT, d), { withFileTypes: true }).forEach(function (e) {
      const rel = d + '/' + e.name;
      if (e.isDirectory()) walk(rel);
      else if (e.name.endsWith('.js') && vre.test(H.read(rel))) hits.push(rel);
    });
  };
  walk('js');
  add('W2', H.eq(hits, ['js/core/namespace.js']) && !vre.test(html), V.VERSION + ' trong js/: ' + hits.join(',') + '; trong index.html: ' + vre.test(html));
  // W4
  const rd = H.read('README.md');
  const must = ['Phiên bản: ' + V.VERSION, 'Bubble Sort', 'Quick Sort', 'Cocktail Shaker Sort', 'Selection Sort', 'Insertion Sort', 'Shell Sort', 'cocktail.js', 'selection.js', 'insertion.js', 'shell.js',
    'CHANGELOG.md', 'Xem tất cả các bước', 'step-panel', 'step-model', 'virtual-list', 'stepFilters', 'Cách chạy', 'Tính năng', 'Thuật toán hiện có', 'Phím tắt',
    'Cấu trúc thư mục', 'Thêm thuật toán', 'Kiểm thử', 'node tests/run-selftest.js', 'index.html?selftest', 'AlgoSim.selfTest()', 'Semantic Versioning', '<script>'];
  const miss = must.filter(function (m) { return rd.indexOf(m) < 0; });
  add('W4', miss.length === 0, miss.length ? 'thiếu: ' + miss.join(', ') : 'README có đủ ' + must.length + ' chuỗi bắt buộc');
  // W5
  const cl = H.read('CHANGELOG.md');
  // Lịch sử: mục [0.3.0] (bản phát hành đợt 1) vẫn còn, chỉ có ### Added với 4 tên; không phụ thuộc bản hiện tại
  const m = new RegExp('## \\[0\\.3\\.0\\] - ' + V.HISTORY_DATES['0.3.0'] + '\\n### Added\\n([\\s\\S]*?)\\n## \\[0\\.2\\.0\\]').exec(cl);
  const vers = (cl.match(/^## \[\d+\.\d+\.\d+\]/gm) || []).join(',');
  const names = ['Cocktail Shaker Sort', 'Selection Sort', 'Insertion Sort', 'Shell Sort'];
  const okNames = !!m && names.every(function (n) { return m[1].indexOf(n) >= 0; }) && !/###\s+(?!Added)/.test(m[1]);
  add('W5', okNames && vers.indexOf('## [0.3.0],## [0.2.0],## [0.1.0]') >= 0, 'mục lịch sử [0.3.0] có Added: ' + !!m + '; đủ 4 tên, chỉ Added: ' + okNames + '; mục: ' + vers);
  return res;
}

module.exports = { run };
