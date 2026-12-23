'use strict';
/* Rà soát tĩnh và phát hành đợt 0.7.0 (spec v0.7.0: T12, I12). Trả về mảng { id, ok, evidence }. */
const H = require('./harness');
const V = require('./version');
const Hist = require('./history');

const FILES = ['js/algorithms/searching/jump.js', 'js/algorithms/searching/interpolation.js'];

function run() {
  const res = [];
  const add = function (id, ok, ev) { res.push({ id: id, ok: !!ok, evidence: ev }); };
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
  add('T12-new-files', bad.length === 0, bad.join(' | ') || '2 file mới: < 300 dòng, IIFE use strict, không import/export, không console.*, không chuỗi version, không biến toàn cục, không DOM/hẹn giờ, comment tiếng Việt');
  const cl = H.read('CHANGELOG.md'), rd = H.read('README.md');
  const m = new RegExp('## \\[0\\.7\\.0\\] - ' + V.RELEASE_DATE + '\\n### Added\\n([\\s\\S]*?)\\n\\n## \\[0\\.6\\.0\\]').exec(cl);
  add('S15-0.7.0', !!m && /Jump Search/.test(m[1]) && /Interpolation Search/.test(m[1]) && !/^### (?!Added)/m.test(m[1]) && /## \[Unreleased\]\s*\n\s*## \[0\.7\.0\]/.test(cl),
    'CHANGELOG [0.7.0] chỉ có Added nhắc Jump + Interpolation, [Unreleased] trống ngay trên: ' + !!m);
  add('S15-readme-0.7.0', /jump\.js/.test(rd) && /interpolation\.js/.test(rd) && /Jump Search/.test(rd) && /Interpolation Search/.test(rd), 'README nhắc Jump/Interpolation và tên file');
  const html = H.read('index.html');
  const cnt = FILES.map(function (f) { return (html.match(new RegExp('src="' + f.replace(/\./g, '\\.') + '"', 'g')) || []).length; });
  add('T12-script-new', cnt.join() === '1,1', 'mỗi file mới đúng một thẻ <script>: ' + cnt.join(','));
  // I12: khung nhóm không đổi so với bản 0.6.0 (git chỉ đọc; bỏ qua nếu không có git)
  const ch = Hist.git(['diff', '--name-only', Hist.COMMITS['0.6.0']]);
  if (ch === null) { res.push({ id: 'I12-frozen', ok: true, warn: true, evidence: 'SKIP: không có git' }); return res; }
  const files = ch.split('\n').filter(Boolean);
  const forb = files.filter(function (f) { return /^(js\/(core|ui|renderers|categories)\/|css\/)/.test(f) && f !== 'js/core/namespace.js'; });
  const sortChanged = files.filter(function (f) { return /^js\/algorithms\/(sorting|searching\/(linear|binary))\.?/.test(f); });
  add('I12-frozen', forb.length === 0 && sortChanged.length === 0, 'so với 0.6.0: core/ui/renderers/categories/css không đổi (trừ namespace.js), Linear/Binary/Sắp xếp không đổi; file đổi: ' + files.join(', '));
  return res;
}

module.exports = { run };
