'use strict';
/* Rà soát tĩnh và phát hành đợt 0.8.0 (spec v0.8.0: T12). Trả về mảng { id, ok, evidence }. */
const H = require('./harness');
const V = require('./version');
const Hist = require('./history');

const FILES = ['js/algorithms/searching/exponential.js', 'js/algorithms/searching/ternary.js'];

function run() {
  const res = [];
  const add = function (id, ok, ev, warn) { res.push({ id: id, ok: !!ok, evidence: ev, warn: !!warn }); };
  const bad = [];
  FILES.forEach(function (f) {
    const txt = H.read(f);
    const l = txt.split('\n');
    if (l.length >= 300) bad.push(f + ' ' + l.length + ' dòng');
    if (!/\(function \(AS\) \{\s*\n\s*'use strict';/.test(txt) || !/\}\)\(window\.AlgoSim\);\s*$/.test(txt)) bad.push(f + ' thiếu IIFE use strict');
    l.forEach(function (t, i) {
      const at = f + ':' + (i + 1) + ' ';
      if (/^\s*(import|export)\b/.test(t)) bad.push(at + 'import/export');
      if (/console\.\w+/.test(t)) bad.push(at + 'console.*');
      if (/\d+\.\d+\.\d+/.test(t)) bad.push(at + 'chuỗi version');
      if (/^(var|let|const|function)\s/.test(t)) bad.push(at + 'khai báo cấp cao nhất');
    });
    if (/\b(setTimeout|setInterval|Promise|async |await |document|getElementById|querySelector)\b/.test(txt)) bad.push(f + ' dùng DOM/hẹn giờ/async');
    if (/window\.(?!AlgoSim)/.test(txt)) bad.push(f + ' đụng window khác AlgoSim');
    if (!/^\/\*.*[ăâêôơưđáàạảãéèẹẻẽíìịỉĩóòọỏõúùụủũýỳỵỷỹ]/.test(txt)) bad.push(f + ' comment đầu file không phải tiếng Việt');
  });
  add('T12-v080-files', bad.length === 0, bad.join(' | ') || '2 file mới: < 300 dòng (' + FILES.map(function (f) { return H.read(f).split('\n').length; }).join('/') + '), IIFE use strict, không import/export, không console.*, không chuỗi version, không biến toàn cục, không DOM/hẹn giờ, comment tiếng Việt');
  const cl = H.read('CHANGELOG.md'), rd = H.read('README.md'), html = H.read('index.html');
  const m = new RegExp('## \\[' + V.VERSION.replace(/\./g, '\\.') + '\\] - ' + V.RELEASE_DATE + '\\n### Added\\n([\\s\\S]*?)\\n\\n## \\[' + V.PREVIOUS[0].replace(/\./g, '\\.') + '\\]').exec(cl);
  add('S15-v080-changelog', !!m && /Exponential Search/.test(m[1]) && /Ternary Search/.test(m[1]) && !/^### (?!Added)/m.test(m[1]) && /## \[Unreleased\]\s*\n\s*## \[0\.8\.0\]/.test(cl),
    'CHANGELOG mục mới nhất chỉ có Added nhắc Exponential + Ternary, [Unreleased] trống ngay trên: ' + !!m);
  add('S15-v080-readme', /exponential\.js/.test(rd) && /ternary\.js/.test(rd) && /Exponential Search/.test(rd) && /Ternary Search/.test(rd), 'README nhắc Exponential/Ternary và tên file');
  const cnt = FILES.map(function (f) { return (html.match(new RegExp('src="' + f.replace(/\./g, '\\.') + '"', 'g')) || []).length; });
  const order = H.scriptOrder();
  const pos = V.SEARCH_IDS.map(function (id) { return order.indexOf('js/algorithms/searching/' + id.replace('-search', '') + '.js'); });
  add('T12-v080-script', cnt.join() === '1,1' && pos.every(function (p, i) { return p >= 0 && (i === 0 || p === pos[i - 1] + 1); }) && order.indexOf('js/ui/view-utils.js') === pos[pos.length - 1] + 1,
    'mỗi file mới đúng một thẻ <script>: ' + cnt.join(',') + '; thuật toán Tìm kiếm nằm liền nhau theo V.SEARCH_IDS, ngay trước js/ui/view-utils.js; vị trí ' + pos.join(','));
  // Khung không đổi so với 0.7.0 (git chỉ đọc; bỏ qua nếu không có git)
  const ch = Hist.git(['diff', '--name-only', Hist.COMMITS['0.7.0']]);
  if (ch === null) { res.push({ id: 'v080-frozen', ok: true, warn: true, evidence: 'SKIP: không có git' }); return res; }
  const files = ch.split('\n').filter(Boolean);
  const forb = files.filter(function (f) { return /^(js\/(core|ui|renderers|categories)\/|css\/)/.test(f) && f !== 'js/core/namespace.js'; });
  const algoChanged = files.filter(function (f) { return /^js\/algorithms\//.test(f) && FILES.indexOf(f) < 0; });
  add('v080-frozen', forb.length === 0 && algoChanged.length === 0, 'so với 0.7.0: core/ui/renderers/categories/css không đổi (trừ namespace.js), 14 thuật toán cũ không đổi; file js/ đổi: ' + files.filter(function (f) { return /^js\//.test(f); }).join(', '));
  return res;
}

module.exports = { run };
