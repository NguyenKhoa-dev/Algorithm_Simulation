'use strict';
/* Rà soát tĩnh và phát hành đợt 0.6.0 (spec v0.6.0: S14, S15, T12, G-css). Trả về mảng { id, ok, evidence }. */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const V = require('./version');

const NEW_JS = ['js/categories/searching.js', 'js/renderers/array-search.js'].concat(V.SEARCH_IDS.map(function (id) { return 'js/algorithms/searching/' + id.replace('-search', '') + '.js'; }));
const CHANGED_JS = NEW_JS.concat(['js/app.js', 'js/categories/sorting.js', 'js/categories/upcoming.js', 'js/core/namespace.js', 'js/core/registry.js', 'js/ui/compare-view.js', 'js/ui/sidebar.js', 'js/ui/single-view.js']);
const CHANGED_CSS = ['css/layout.css', 'css/step-panel.css', 'css/tokens.css', 'css/views.css'];

const lines = function (f) { return H.read(f).split('\n'); };
function walk(dir, out) {
  fs.readdirSync(path.join(H.ROOT, dir)).forEach(function (n) {
    const p = dir + '/' + n;
    if (fs.statSync(path.join(H.ROOT, p)).isDirectory()) walk(p, out); else if (/\.js$/.test(n)) out.push(p);
  });
  return out;
}

function run() {
  const res = [];
  const add = function (id, ok, ev) { res.push({ id: id, ok: !!ok, evidence: ev }); };
  const html = H.read('index.html');
  const order = H.scriptOrder();
  // T12 / S14: ràng buộc file đổi
  const bad = [];
  CHANGED_JS.concat(CHANGED_CSS).forEach(function (f) {
    const l = lines(f);
    if (l.length >= 300) bad.push(f + ' ' + l.length + ' dòng');
    l.forEach(function (t, i) {
      const at = f + ':' + (i + 1) + ' ';
      if (/^\s*(import|export)\b/.test(t)) bad.push(at + 'import/export');
      if (/console\.(log|debug)\b/.test(t)) bad.push(at + 'console.log/debug');
      if (/\d+\.\d+\.\d+/.test(t) && f !== 'js/core/namespace.js' && !/lucide@/.test(t)) bad.push(at + 'chuỗi version: ' + t.trim().slice(0, 60));
    });
  });
  NEW_JS.forEach(function (f) {
    const txt = H.read(f);
    if (!/\(function \(AS\) \{\s*\n\s*'use strict';/.test(txt) || !/\}\)\(window\.AlgoSim\);\s*$/.test(txt)) bad.push(f + ' thiếu IIFE use strict');
    if (/\b(setTimeout|setInterval|Promise|async |await )\b/.test(txt) && /algorithms/.test(f)) bad.push(f + ' dùng hẹn giờ/async');
    if (/algorithms/.test(f) && /\b(document|window\.(?!AlgoSim)|getElementById|querySelector)/.test(txt)) bad.push(f + ' động DOM');
  });
  add('T12-S14-files', bad.length === 0, bad.join(' | ') || (CHANGED_JS.length + CHANGED_CSS.length) + ' file JS/CSS đã đổi: < 300 dòng, không import/export, không console.log/debug, không chuỗi version (trừ namespace.js); 4 file mới có IIFE use strict, thuật toán không DOM/hẹn giờ');
  // Biến toàn cục: kiểm bằng harness (test 3) cho phần headless; ở đây rà các khai báo cấp cao nhất trong file UI đổi
  const g = [];
  ['js/app.js', 'js/ui/sidebar.js', 'js/ui/single-view.js', 'js/ui/compare-view.js'].concat(NEW_JS).forEach(function (f) {
    lines(f).forEach(function (t, i) { if (/^(var|let|const|function)\s/.test(t)) g.push(f + ':' + (i + 1) + ': ' + t.trim()); });
  });
  add('S14-global', g.length === 0, g.join(' | ') || 'không có khai báo var/let/const/function ở cấp cao nhất trong 8 file JS đã đổi/mới (UI + nhóm)');
  // S14: core/ui không chứa chuỗi tên nhóm
  const cu = walk('js/core', []).concat(walk('js/ui', []), ['js/app.js']);
  const hits = [];
  cu.forEach(function (f) {
    lines(f).forEach(function (t, i) { if (/['"](searching|sorting)['"]/.test(t) && !/^\s*(\/\/|\/\*|\*)/.test(t)) hits.push(f + ':' + (i + 1) + ': ' + t.trim()); });
  });
  add('S14-purity', hits.length === 0, hits.join(' | ') || 'core/ui/app không chứa literal "searching"/"sorting" (ngoài comment): ' + cu.length + ' file');
  // Lucide ghim
  const luc = html.match(/lucide@[^/"'\s]+/g) || [];
  add('S14-lucide', luc.length >= 1 && luc.every(function (x) { return x === 'lucide@0.460.0'; }), 'Lucide: ' + luc.join(','));
  // Script: đúng một thẻ cho mỗi file mới
  const cnt = NEW_JS.map(function (f) { return order.filter(function (o) { return o === f; }).length; });
  const iU = order.indexOf('js/categories/upcoming.js'), iS = order.indexOf('js/categories/searching.js'), iSo = order.indexOf('js/categories/sorting.js');
  const iR = order.indexOf('js/renderers/array-search.js'), iB = order.indexOf('js/renderers/array-bars.js');
  const sIdx = V.SEARCH_IDS.map(function (id) { return order.indexOf('js/algorithms/searching/' + id.replace('-search', '') + '.js'); });
  const iRx = order.indexOf('js/algorithms/sorting/radix.js'), iV = order.indexOf('js/ui/view-utils.js');
  const asc = sIdx.every(function (v, k) { return v > (k ? sIdx[k - 1] : iRx); }) && sIdx[sIdx.length - 1] < iV;
  add('T12-script', cnt.every(function (c) { return c === 1; }) && iSo < iS && iS < iU && iB < iR && asc, 'mỗi file mới đúng 1 thẻ script; thứ tự sorting<searching<upcoming; array-bars<array-search; radix<' + V.SEARCH_IDS.join('<') + '<view-utils');
  // upcoming.js không còn searching
  const up = H.read('js/categories/upcoming.js');
  add('C7', !/searching/.test(up) && !/graph/.test(up) && !/pathfinding/.test(up), 'upcoming.js không còn searching, graph, pathfinding (danh sách rỗng)');
  // Phiên bản và tài liệu
  const rd = H.read('README.md'), cl = H.read('CHANGELOG.md');
  const miss = ['Linear Search', 'Binary Search', 'Jump Search', 'Interpolation Search', 'Tìm kiếm', 'linear.js', 'binary.js', 'jump.js', 'interpolation.js', 'searching.js', 'array-search'].filter(function (m) { return rd.indexOf(m) < 0; });
  add('S15-readme', miss.length === 0, miss.length ? 'README thiếu: ' + miss.join(', ') : 'README nhắc 4 thuật toán Tìm kiếm, tên file của chúng, searching.js, array-search');
  const m60 = /## \[0\.6\.0\] - 2026-12-22\n### Added\n([\s\S]*?)\n### Changed\n([\s\S]*?)\n\n## \[0\.5\.1\]/.exec(cl);
  add('S15-changelog', !!m60 && /Linear Search/.test(m60[1]) && /Binary Search/.test(m60[1]) && /array-search/.test(m60[1]) && /Sắp xếp giữ nguyên/.test(m60[2]),
    'mục lịch sử CHANGELOG [0.6.0] có Added (Linear, Binary, array-search) + Changed (Sắp xếp giữ nguyên)');
  // Token CSS mới: đủ ở cả dark và light
  const tok = H.read('css/tokens.css');
  const miss2 = ['--bar-found', '--bar-eliminated', '--bar-target'].filter(function (t) { return (tok.match(new RegExp(t + ':', 'g')) || []).length < 2; });
  add('D-tokens', miss2.length === 0, miss2.length ? 'token thiếu ở dark hoặc light: ' + miss2.join(',') : '--bar-found/--bar-eliminated/--bar-target có ở cả 2 theme');
  void V;
  return res;
}

module.exports = { run };
