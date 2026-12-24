'use strict';
/* Rà soát tĩnh theo CLAUDE.md và spec §10 (A, J). Trả về mảng { id, ok, evidence }. */
const fs = require('fs');
const path = require('path');
const H = require('./harness');
const V = require('./version');

function walk(dir, ext, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (d) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) walk(p, ext, out);
    else if (d.name.endsWith(ext)) out.push(p);
  });
  return out;
}
const rel = function (p) { return path.relative(H.ROOT, p).split(path.sep).join('/'); };
const jsFiles = function () { return walk(path.join(H.ROOT, 'js'), '.js', []); };
const lines = function (p) { return fs.readFileSync(p, 'utf8').split('\n'); };

// Tìm dòng khớp regex trong danh sách file; trả về mảng "file:dòng: nội dung"
function grep(files, re) {
  const hits = [];
  files.forEach(function (f) {
    lines(f).forEach(function (l, i) { if (re.test(l)) hits.push(rel(f) + ':' + (i + 1) + ': ' + l.trim()); });
  });
  return hits;
}

const EXPECTED_ORDER = [
  'js/core/namespace.js', 'js/core/utils.js', 'js/core/stats.js', 'js/core/explain-check.js', 'js/core/registry.js', 'js/core/player.js',
  'js/core/selftest.js', 'js/categories/sorting.js', 'js/categories/searching.js',
  'js/categories/graph-gen.js', 'js/categories/graph-data.js', 'js/categories/graph-ref.js', 'js/categories/graph-msg.js',
  'js/categories/graph-mst.js', 'js/categories/graph-cases.js', 'js/categories/graph-test.js', 'js/categories/graph.js',
  'js/categories/grid-data.js', 'js/categories/grid-gen.js', 'js/categories/grid-ref.js', 'js/categories/grid-msg.js', 'js/categories/grid-state.js',
  'js/categories/grid-test.js', 'js/categories/pathfinding.js', 'js/categories/upcoming.js', 'js/renderers/array-bars.js', 'js/renderers/array-search.js',
  'js/renderers/graph-strip.js', 'js/renderers/graph-strip-mst.js', 'js/renderers/graph-layout.js', 'js/renderers/graph-style.js',
  'js/renderers/graph-weights.js', 'js/renderers/graph-nodes.js', 'js/renderers/grid-style.js', 'js/renderers/grid-cells.js'
].concat(V.ALGO_IDS.map(function (id) { return 'js/algorithms/sorting/' + id.replace('-sort', '') + '.js'; }),
  V.SEARCH_IDS.map(function (id) { return 'js/algorithms/searching/' + id.replace('-search', '') + '.js'; }),
  V.GRAPH_IDS.map(function (id) { return 'js/algorithms/graph/' + id + '.js'; }),
  V.PATH_IDS.map(function (id) { return 'js/algorithms/pathfinding/' + id + '.js'; }));
const EXPECTED_UI = [
  'js/ui/view-utils.js', 'js/ui/controls.js', 'js/ui/input-extras.js', 'js/ui/sidebar.js', 'js/ui/step-model.js', 'js/ui/virtual-list.js',
  'js/ui/step-panel.js', 'js/ui/single-view.js', 'js/ui/compare-view.js', 'js/app.js'
];
const EXPECTED_CSS = ['css/tokens.css', 'css/base.css', 'css/layout.css', 'css/views.css', 'css/explain.css', 'css/controls.css', 'css/step-panel.css'];

function run() {
  const res = [];
  const add = function (id, ok, evidence) { res.push({ id: id, ok: ok, evidence: evidence }); };
  const all = jsFiles();
  const html = [path.join(H.ROOT, 'index.html')];

  // 2. import/export/type=module
  const h2 = grep(all.concat(html), /^\s*(import|export)\b|type\s*=\s*["']module["']/);
  add('2', h2.length === 0, h2.length ? h2.join(' | ') : 'không có import/export/type="module" trong js/ và index.html');

  // 4. thứ tự script: các file nạp được phải đúng thứ tự spec, ui đứng sau, app.js cuối
  const order = H.scriptOrder();
  const head = order.filter(function (s) { return /^js\/(core|categories|renderers|algorithms)\//.test(s); });
  const tail = order.filter(function (s) { return !head.includes(s); });
  const okTail = tail[tail.length - 1] === 'js/app.js' && tail.every(function (s) { return /^js\/(ui\/|app\.js)/.test(s); }) &&
    order.indexOf(tail[0]) > order.indexOf(head[head.length - 1]);
  const okTail2 = tail.indexOf('js/ui/controls.js') < tail.indexOf('js/ui/single-view.js') &&
    tail.indexOf('js/ui/single-view.js') < tail.indexOf('js/ui/compare-view.js');
  add('4', JSON.stringify(head) === JSON.stringify(EXPECTED_ORDER) && okTail && okTail2 && JSON.stringify(tail) === JSON.stringify(EXPECTED_UI), order.join(' > '));

  // 5. file js/ < 300 dòng
  const big = all.map(function (f) { return [rel(f), lines(f).length]; }).filter(function (x) { return x[1] >= 300; });
  add('5', big.length === 0, big.length ? big.map(function (x) { return x.join('=') + ' dòng'; }).join(', ') :
    'dòng lớn nhất trong js/: ' + Math.max.apply(null, all.map(function (f) { return lines(f).length; })));
  // 5b. mọi css/*.css < 300 dòng (CLAUDE.md); index.html là ngoại lệ, chỉ báo số dòng
  const cssFiles = fs.readdirSync(path.join(H.ROOT, 'css')).filter(function (n) { return n.endsWith('.css'); });
  const bigCss = cssFiles.filter(function (n) { return lines(path.join(H.ROOT, 'css', n)).length >= 300; });
  add('5b', bigCss.length === 0, cssFiles.map(function (n) { return 'css/' + n + '=' + lines(path.join(H.ROOT, 'css', n)).length; }).join(', ') +
    '; index.html=' + lines(path.join(H.ROOT, 'index.html')).length + ' (ngoại lệ, chỉ báo)');

  // 5c. thẻ link CSS cục bộ: đúng 6 file theo thứ tự, tồn tại, không còn style.css
  const htmlText = H.read('index.html');
  const links = [];
  const reL = /<link\s+[^>]*href="([^"]+)"/g;
  let mm;
  while ((mm = reL.exec(htmlText))) if (!/^https?:/.test(mm[1])) links.push(mm[1]);
  const wantCss = EXPECTED_CSS;
  const missing = links.filter(function (l) { return !fs.existsSync(path.join(H.ROOT, l)); });
  const stale = grep(html.concat(all), /style\.css/);
  add('5c', JSON.stringify(links) === JSON.stringify(wantCss) && missing.length === 0 && stale.length === 0,
    'link: ' + links.join(' > ') + '; thiếu: ' + (missing.join(',') || 'không') + '; tham chiếu style.css: ' + (stale.join(' | ') || 'không'));

  // 5d. token màu --bar-* có trong tokens.css, cả dark (:root) lẫn light (html.light)
  const tok = H.read('css/tokens.css');
  const iLight = tok.search(/^html\.light\s*\{/m);
  const darkPart = iLight < 0 ? tok : tok.slice(0, iLight);
  const lightPart = iLight < 0 ? '' : tok.slice(iLight);
  const names = ['--bar-default', '--bar-compare', '--bar-swap', '--bar-pivot', '--bar-sorted', '--bar-read', '--bar-range-dim', '--bar-text'];
  const lack = [];
  names.forEach(function (n) {
    if (darkPart.indexOf(n + ':') < 0) lack.push('dark:' + n);
    if (lightPart.indexOf(n + ':') < 0) lack.push('light:' + n);
  });
  add('5d', lack.length === 0, lack.length ? 'thiếu: ' + lack.join(', ') : 'đủ ' + names.length + ' token × 2 theme trong css/tokens.css');

  // 6. algorithms không DOM/timer/async
  const algos = walk(path.join(H.ROOT, 'js', 'algorithms'), '.js', []);
  const h6 = grep(algos, /\b(document|setTimeout|setInterval|async|await|Promise)\b/);
  add('6', h6.length === 0, h6.length ? h6.join(' | ') : 'không có từ khóa cấm trong ' + algos.map(rel).join(', '));

  // 7. core/ui không chứa logic sắp xếp
  const cu = all.filter(function (f) { return /js\/(core|ui)\//.test(rel(f)); });
  const h7 = grep(cu, /['"](compare|swap|set|pivot|markSorted|sorting)['"]/).concat(grep(cu, /\.(array|sorted)\b/));
  add('7', h7.length === 0, h7.length ? h7.join(' | ') : 'không có literal/thuộc tính cấm trong ' + cu.length + ' file core+ui');

  // 50/43. chuỗi phiên bản chỉ ở namespace.js (js/ và index.html, kể cả comment); cũ không còn
  const vre = new RegExp(V.VERSION.replace(/\./g, '\\.'));
  const h50 = grep(all, vre).concat(grep(html, vre));
  add('50', h50.length === 1 && h50[0].startsWith('js/core/namespace.js'), h50.join(' | ') || 'không thấy ' + V.VERSION);
  const old = grep(all.concat(html), new RegExp(V.PREVIOUS.map(function (p) { return p.replace(/\./g, '\\.'); }).join('|')));
  add('50a', old.length === 0, old.join(' | ') || 'không còn chuỗi phiên bản cũ ' + V.PREVIOUS.join(','));
  // 50b. quy ước CLAUDE.md: không có số semver nào trong js/, css/, index.html ngoài namespace.js, URL CDN ghim, placeholder v0.0.0
  const semver = /\d+\.\d+\.\d+/;
  const cssAll = walk(path.join(H.ROOT, 'css'), '.css', []);
  const h50b = grep(all.concat(cssAll, html), semver).filter(function (l) {
    return !/^js\/core\/namespace\.js/.test(l) && !/lucide@\d+\.\d+\.\d+/.test(l) && !/>v0\.0\.0</.test(l);
  });
  add('50b', h50b.length === 0, h50b.join(' | ') || 'không có số phiên bản trong comment/mã ngoài namespace.js (ngoại lệ: URL lucide ghim, placeholder v0.0.0)');

  // bổ sung: toàn cục / DOM trong core+categories+algorithms khi nạp (kiểm bằng vm ở run-selftest), console.log lạc
  const h_log = grep(all, /console\.(log|debug)\b/);
  add('X-log', h_log.length === 0, h_log.join(' | ') || 'không có console.log/debug trong js/');

  // 52. README
  const readme = H.read('README.md');
  const must = ['Phiên bản: ' + V.VERSION, 'CHANGELOG.md', 'Xem tất cả các bước', 'step-panel', 'step-model', 'virtual-list', 'stepFilters', 'Cách chạy', 'Tính năng', 'Thuật toán hiện có', 'Phím tắt',
    'Cấu trúc thư mục', 'Thêm thuật toán', 'Kiểm thử', 'node tests/run-selftest.js', 'index.html?selftest', 'AlgoSim.selfTest()',
    'Semantic Versioning', '<script>'];
  const miss = must.filter(function (m) { return readme.indexOf(m) < 0; });
  add('52', miss.length === 0, miss.length ? 'thiếu: ' + miss.join(', ') : 'README có đủ ' + must.length + ' mục/chuỗi bắt buộc');

  // 53. CHANGELOG
  const cl = H.read('CHANGELOG.md');
  const m = /^## \[Unreleased\][^\n]*\n(?:(?!^## \[)[\s\S])*?^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})/m.exec(cl);
  const vers = (cl.match(/^## \[\d+\.\d+\.\d+\]/gm) || []).map(function (x) { return x.slice(3); });
  const iNew = cl.indexOf('## [' + V.VERSION + '] - ' + V.RELEASE_DATE);
  const iOld = V.PREVIOUS.length ? cl.indexOf('## [' + V.PREVIOUS[0] + ']') : 0;
  const sect = iNew >= 0 ? cl.slice(iNew, iOld > iNew ? iOld : cl.length) : '';
  add('53', !!m && m[1] === V.VERSION && m[2] === V.RELEASE_DATE && iOld > iNew && /^### (Added|Changed|Fixed)$/m.test(sect) &&
    JSON.stringify(vers) === JSON.stringify(['[' + V.VERSION + ']'].concat(V.PREVIOUS.map(function (p) { return '[' + p + ']'; }))),
    'Unreleased (có thể có nội dung) rồi ' + (m ? m[1] + ' (' + m[2] + ')' : 'KHÔNG KHỚP') + '; mục phiên bản: ' + vers.join(',') + '; có Added/Changed/Fixed: ' + /^### (Added|Changed|Fixed)$/m.test(sect));
  const m51 = /## \[0\.5\.1\] - [\d-]+\n([\s\S]*?)\n\n## \[0\.5\.0\]/.exec(cl);
  add('53-fix', !!m51 && /^### Fixed\n[^#]*sidebar/i.test(m51[1]) && !/### Added/.test(m51[1]), 'mục lịch sử [0.5.1] có ### Fixed nhắc sidebar, không có Added: ' + !!m51);

  // 47. nhất quán phiên bản: namespace.js, README, CHANGELOG, hằng test
  const ns = /VERSION\s*=\s*'([^']+)'/.exec(H.read('js/core/namespace.js'));
  const rd = /Phiên bản: (\d+\.\d+\.\d+)/.exec(readme);
  const cv = /^## \[(\d+\.\d+\.\d+)\] - \d{4}-\d{2}-\d{2}/m.exec(cl);
  add('47v', !!ns && !!rd && !!cv && ns[1] === V.VERSION && rd[1] === V.VERSION && cv[1] === V.VERSION,
    'namespace=' + (ns && ns[1]) + ', README=' + (rd && rd[1]) + ', CHANGELOG mới nhất có ngày=' + (cv && cv[1]) + ', hằng test=' + V.VERSION);
  return res;
}

module.exports = { run };
