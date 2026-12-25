'use strict';
/* Kiểm thử "Tìm hiểu thêm" (trường explain): nội dung 30 thuật toán, bộ kiểm khi đăng ký E1-E8, tĩnh, step không đổi so với bản trước.
   Chạy: node tests/run-selftest.js --only=explain */
const vm = require('vm');
const H = require('./harness');
const L = require('./explain-load');
const P141 = require('./explain-0141');

const CATS = ['sorting', 'searching', 'graph', 'pathfinding'];
const DOC = { sorting: 'sap-xep', searching: 'tim-kiem', graph: 'do-thi', pathfinding: 'tim-duong' };
const KEYS = ['idea', 'steps', 'pros', 'cons', 'whenToUse'];
const BASE_COMMIT = 'a1aeb34';
const j = JSON.stringify;
const ordered = function (e) { return j(KEYS.map(function (k) { return e && e[k]; })); };

function allAlgos(AS) { return CATS.reduce(function (a, c) { return a.concat(AS.listByCategory(c)); }, []); }

// Đọc nội dung chuẩn từ file spec của từng nhóm: id -> explain
function docContent() {
  const out = {};
  CATS.forEach(function (c) {
    const md = H.read('docs/specs/v0.14.0-noi-dung-' + DOC[c] + '.md');
    const re = /^## (\S+) — [^\n]*\n\n```js\n([\s\S]*?)\n```/gm;
    let m;
    while ((m = re.exec(md))) out[m[1]] = vm.runInNewContext('({' + m[2] + '})').explain;
  });
  return out;
}

// AC-1, AC-2, AC-3 (regex), AC-5 trên một môi trường đã nạp
function contentCases(env) {
  const AS = env.AS, r = [];
  const algos = allAlgos(AS), doc = docContent();
  const none = algos.filter(function (a) { return !a.explain; }).map(function (a) { return a.id; });
  r.push({ id: 'EXPL-AC1', ok: algos.length === 30 && none.length === 0, ev: algos.length + ' thuật toán; thiếu explain: ' + (none.join(',') || 'không') });
  const lim = { idea: 280, steps: 140, pros: 120, cons: 120, whenToUse: 220 }, cnt = { steps: [3, 5], pros: [1, 3], cons: [1, 3] };
  const bad = [];
  algos.forEach(function (a) {
    const e = a.explain || {};
    Object.keys(e).forEach(function (k) { if (KEYS.indexOf(k) < 0) bad.push(a.id + ': khóa lạ ' + k); });
    KEYS.forEach(function (k) {
      const v = e[k];
      const list = cnt[k] ? v : [v];
      if (cnt[k] && (!Array.isArray(v) || v.length < cnt[k][0] || v.length > cnt[k][1])) { bad.push(a.id + '.' + k + ' sai số phần tử'); return; }
      list.forEach(function (s, i) {
        if (typeof s !== 'string' || !s.trim()) bad.push(a.id + '.' + k + '[' + i + '] rỗng');
        else if (s.length > lim[k]) bad.push(a.id + '.' + k + '[' + i + '] dài ' + s.length);
        else if (/[\r\n]/.test(s)) bad.push(a.id + '.' + k + ' có xuống dòng');
        else if (/<\/?[a-zA-Z!][^<>]*>/.test(s) || /&(#\d+|#x[0-9a-fA-F]+|[a-zA-Z]+);/.test(s)) bad.push(a.id + '.' + k + ' có HTML');
      });
    });
  });
  r.push({ id: 'EXPL-AC2-AC3', ok: bad.length === 0, ev: bad.slice(0, 5).join(' | ') || '30/30 đúng giới hạn số phần tử/độ dài, không rỗng, không xuống dòng, không HTML/thực thể' });
  const S141 = P141.load();
  P141.IDS.forEach(function (id) { doc[id] = P141.patchedExplain(doc[id], id, S141); }); // bản vá 0.14.1 thay các mục nêu trong spec
  const diff = algos.filter(function (a) { return ordered(a.explain) !== ordered(doc[a.id]); }).map(function (a) { return a.id; });
  const extra = Object.keys(doc).filter(function (id) { return !AS.get(id); });
  r.push({ id: 'EXPL-AC5', ok: diff.length === 0 && extra.length === 0 && Object.keys(doc).length === 30, ev: Object.keys(doc).length + ' khối trong 4 file nội dung; khác nguyên văn: ' + (diff.join(',') || 'không') + '; id thừa: ' + (extra.join(',') || 'không') });
  return r;
}

// AC-8 (E1-E8, RESERVED, ca biên) trên AS.register thật
function logicCases(env) {
  const AS = env.AS, r = [];
  const base = AS.get('binary-search');
  let n = 0;
  const reg = function (mut) {
    const a = Object.assign({}, base, { id: 'mut-' + (++n) });
    if (mut === 'delete') delete a.explain; else a.explain = mut;
    try { AS.register(a); return null; } catch (e) { return e.message; }
  };
  const ex = function (patch) { return Object.assign(JSON.parse(j(base.explain)), patch); };
  const rep = function (c, k) { return new Array(k + 1).join(c); };
  const pfx = function (id) { return '[AlgoSim] Thuật toán "mut-' + (n + 1) + '": '; };
  const expect = function (id, mut, tail) {
    const want = pfx() + tail, got = reg(mut);
    r.push({ id: id, ok: got === want, ev: 'kỳ vọng "' + want + '", thực tế "' + got + '"' });
  };
  const okCase = function (id, mut) { const got = reg(mut); r.push({ id: id, ok: got === null, ev: got === null ? 'đăng ký thành công' : 'lỗi: ' + got }); };
  okCase('EXPL-E0-hop-le', ex({}));
  okCase('EXPL-E0-khong-explain', 'delete');
  expect('EXPL-E1-chuoi', 'abc', '"explain" phải là object.');
  expect('EXPL-E1-mang', [], '"explain" phải là object.');
  expect('EXPL-E1-null', null, '"explain" phải là object.');
  expect('EXPL-E2', ex({ note: 'x' }), '"explain" có khóa lạ "note".');
  expect('EXPL-E3-idea-trang', ex({ idea: '   ' }), '"explain.idea" phải là chuỗi không rỗng.');
  const w = ex({}); delete w.whenToUse;
  expect('EXPL-E3-thieu-whenToUse', w, '"explain.whenToUse" phải là chuỗi không rỗng.');
  expect('EXPL-E3-idea-so', ex({ idea: 5 }), '"explain.idea" phải là chuỗi không rỗng.');
  expect('EXPL-E4-steps2', ex({ steps: ['a', 'b'] }), '"explain.steps" phải là mảng từ 3 đến 5 phần tử.');
  expect('EXPL-E4-steps6', ex({ steps: ['a', 'b', 'c', 'd', 'e', 'f'] }), '"explain.steps" phải là mảng từ 3 đến 5 phần tử.');
  expect('EXPL-E4-pros0', ex({ pros: [] }), '"explain.pros" phải là mảng từ 1 đến 3 phần tử.');
  expect('EXPL-E4-cons4', ex({ cons: ['a', 'b', 'c', 'd'] }), '"explain.cons" phải là mảng từ 1 đến 3 phần tử.');
  expect('EXPL-E4-steps-chuoi', ex({ steps: 'a' }), '"explain.steps" phải là mảng từ 3 đến 5 phần tử.');
  expect('EXPL-E5', ex({ steps: ['a', 42, 'c'] }), '"explain.steps[1]" phải là chuỗi không rỗng.');
  expect('EXPL-E5-rong', ex({ pros: ['  '] }), '"explain.pros[0]" phải là chuỗi không rỗng.');
  expect('EXPL-E6-idea281', ex({ idea: rep('a', 281) }), '"explain.idea" dài 281 ký tự, tối đa 280.');
  okCase('EXPL-E6-idea280', ex({ idea: rep('a', 280) }));
  expect('EXPL-E6-step141', ex({ steps: ['a', rep('b', 141), 'c'] }), '"explain.steps[1]" dài 141 ký tự, tối đa 140.');
  okCase('EXPL-E6-step140', ex({ steps: ['a', rep('b', 140), 'c'] }));
  expect('EXPL-E6-pros121', ex({ pros: [rep('a', 121)] }), '"explain.pros[0]" dài 121 ký tự, tối đa 120.');
  expect('EXPL-E6-cons121', ex({ cons: ['x', rep('a', 121)] }), '"explain.cons[1]" dài 121 ký tự, tối đa 120.');
  okCase('EXPL-E6-pros120', ex({ pros: [rep('a', 120)], cons: [rep('b', 120)] }));
  expect('EXPL-E6-when221', ex({ whenToUse: rep('a', 221) }), '"explain.whenToUse" dài 221 ký tự, tối đa 220.');
  okCase('EXPL-E6-when220', ex({ whenToUse: rep('a', 220) }));
  expect('EXPL-E7-n', ex({ whenToUse: 'a\nb' }), '"explain.whenToUse" không được chứa xuống dòng.');
  expect('EXPL-E7-r', ex({ idea: 'a\rb' }), '"explain.idea" không được chứa xuống dòng.');
  expect('EXPL-E8-the', ex({ idea: 'a <b>x</b> b' }), '"explain.idea" chỉ được chứa văn bản thuần (không HTML).');
  expect('EXPL-E8-thuc-the', ex({ idea: 'a &amp; b' }), '"explain.idea" chỉ được chứa văn bản thuần (không HTML).');
  expect('EXPL-E8-thuc-the-so', ex({ whenToUse: 'a &#65; b' }), '"explain.whenToUse" chỉ được chứa văn bản thuần (không HTML).');
  expect('EXPL-E8-chu-thich', ex({ steps: ['a', '<!-- x -->', 'c'] }), '"explain.steps[1]" chỉ được chứa văn bản thuần (không HTML).');
  okCase('EXPL-E8-so-sanh', ex({ idea: 'Nếu a[mid] < x thì tìm bên phải, nếu a[mid] > x thì bên trái' }));
  // Thứ tự lỗi: khóa lạ trước, rồi theo thứ tự idea, steps, ...
  expect('EXPL-thu-tu-E2-truoc-E3', ex({ idea: '', zzz: 1 }), '"explain" có khóa lạ "zzz".');
  expect('EXPL-thu-tu-idea-truoc-steps', ex({ idea: '', steps: [] }), '"explain.idea" phải là chuỗi không rỗng.');
  // RESERVED: nhóm không được khai báo infoFields key "explain"
  let cerr = null;
  try { AS.registerCategory(Object.assign({}, AS.getCategory('searching'), { id: 'mut-cat', infoFields: [{ key: 'explain', label: 'X' }] })); } catch (e) { cerr = e.message; }
  r.push({ id: 'EXPL-RESERVED', ok: /infoFields" có "key" không hợp lệ/.test(cerr || ''), ev: String(cerr) });
  r.push({ id: 'EXPL-checkExplain-co', ok: typeof AS.checkExplain === 'function', ev: typeof AS.checkExplain });
  return r;
}

function flatten(T, list, prefix) { list.forEach(function (c) { T.check((prefix || '') + c.id, c.ok, c.ev); }); }

// AC-3 (single-view không dùng innerHTML), AC-4, AC-6, ràng buộc kỹ thuật trên file đã đổi
function staticCases() {
  const r = [], add = function (id, ok, ev) { r.push({ id: id, ok: !!ok, ev: ev }); };
  const sv = H.read('js/ui/single-view.js');
  const hits = sv.split('\n').map(function (l, i) { return /innerHTML|insertAdjacentHTML|outerHTML/.test(l) ? (i + 1) + ': ' + l.trim() : null; }).filter(Boolean);
  add('EXPL-AC3-innerHTML', hits.length === 0, hits.join(' | ') || 'single-view.js không dùng innerHTML/insertAdjacentHTML/outerHTML');
  const files = [];
  CATS.forEach(function (c) { H.scriptOrder().forEach(function (f) { if (f.indexOf('js/algorithms/' + (c === 'sorting' ? 'sorting' : c === 'searching' ? 'searching' : c === 'graph' ? 'graph' : 'pathfinding') + '/') === 0 && files.indexOf(f) < 0) files.push(f); }); });
  const misplaced = files.filter(function (f) { return !/\n\s*description:[^\n]*\n\s*explain: \{/.test(H.read(f)); });
  add('EXPL-AC4', files.length === 30 && misplaced.length === 0, files.length + ' file thuật toán; explain không đứng ngay sau description: ' + (misplaced.join(',') || 'không'));
  const html = H.read('index.html'), order = H.scriptOrder();
  const at = function (f) { return order.indexOf(f); };
  const css = (html.match(/css\/[a-z-]+\.css/g) || []);
  add('EXPL-AC6-thu-tu', at('js/core/stats.js') + 1 === at('js/core/explain-check.js') && at('js/core/explain-check.js') + 1 === at('js/core/registry.js') &&
    css.indexOf('css/views.css') + 1 === css.indexOf('css/explain.css') && css.indexOf('css/explain.css') + 1 === css.indexOf('css/controls.css') &&
    (html.match(/js\/core\/explain-check\.js/g) || []).length === 1, 'script: stats > explain-check > registry; css: views > explain > controls; explain-check đúng 1 thẻ');
  const reg = H.read('js/core/registry.js');
  add('EXPL-AC6-RESERVED', /const RESERVED = \[[^\]]*'explain'[^\]]*\]/.test(reg) && /AS\.checkExplain\(algo\);/.test(reg), 'RESERVED chứa explain; register gọi AS.checkExplain(algo)');
  const changed = ['js/core/explain-check.js', 'js/core/registry.js', 'js/ui/single-view.js', 'css/explain.css', 'js/core/namespace.js'].concat(files);
  const big = [], bad = [];
  changed.forEach(function (f) {
    const src = H.read(f), ln = src.split('\n');
    if (ln.length >= 300) big.push(f + '=' + ln.length);
    ln.forEach(function (l, i) {
      if (/^\s*(import|export)\b/.test(l)) bad.push(f + ':' + (i + 1) + ' import/export');
      if (/console\.(log|debug)/.test(l)) bad.push(f + ':' + (i + 1) + ' console.log/debug');
      if (/(\/\/|\/\*|^\s*\*).*\b\d+\.\d+\.\d+\b/.test(l) && f !== 'js/core/namespace.js') bad.push(f + ':' + (i + 1) + ' version trong comment');
    });
    if (/^js\/algorithms\//.test(f) && /document\.|setTimeout|setInterval|requestAnimationFrame|Promise|async |await /.test(src)) bad.push(f + ' DOM/hẹn giờ/async');
  });
  add('EXPL-AC6-rang-buoc', big.length === 0 && bad.length === 0, changed.length + ' file đã đổi; >=300 dòng: ' + (big.join(',') || 'không') + '; vi phạm: ' + (bad.slice(0, 5).join(' | ') || 'không') + '; registry=' + H.read('js/core/registry.js').split('\n').length + ' dòng');
  const env = H.load();
  add('EXPL-globals', Object.keys(env.window).join() === 'AlgoSim', 'window chỉ có: ' + Object.keys(env.window).join());
  return r;
}

// Chuỗi step của 30 thuật toán không đổi so với bản trước (chỉ thêm dữ liệu): so sánh trên cùng bộ ca selfTest
function frozenSteps(T) {
  const old = L.loadAt(BASE_COMMIT);
  if (!old) { T.check('EXPL-frozen-steps', true, 'SKIP: không có git/commit ' + BASE_COMMIT, true); return; }
  const cur = L.loadPatched();
  let algos = 0, cases = 0, diff = [];
  CATS.forEach(function (c) {
    const cat = cur.AS.getCategory(c);
    const list = cat.test.inputs(cur.AS.utils.createRng(20261222), 30);
    cur.AS.listByCategory(c).forEach(function (a) {
      algos++;
      const o = old.AS.get(a.id);
      list.forEach(function (cs) {
        if (cur.AS.unmetRequirement(a, cs.options || {}) !== null) return;
        cases++;
        const s1 = j(cur.AS.utils.collectSteps(a, cs.input)), s2 = j(old.AS.utils.collectSteps(o, JSON.parse(j(cs.input))));
        if (s1 !== s2 && diff.indexOf(a.id) < 0) diff.push(a.id);
      });
    });
  });
  T.check('EXPL-frozen-steps', diff.length === 0 && algos === 30 && cases > 1000, algos + ' thuật toán, ' + cases + ' ca: chuỗi step (type, line, msg, tham số) giống hệt bản ' + BASE_COMMIT + '; khác: ' + (diff.join(',') || 'không'));
  // registry.js chỉ đổi đúng 2 dòng (RESERVED + gọi checkExplain); single-view.js chỉ thêm, không xóa; file thuật toán chỉ thêm explain (hoặc comment)
  const Hist = require('./history');
  const rd = Hist.git(['diff', '--unified=0', Hist.COMMITS['0.13.1'], '--', 'js/core/registry.js']);
  const rl = rd === null ? null : rd.split('\n').filter(function (l) { return /^[+-][^+-]/.test(l); });
  T.check('EXPL-diff-registry', rl !== null && rl.length === 3 && /^-.*RESERVED/.test(rl[0]) && /^\+.*RESERVED.*'explain'/.test(rl[1]) && /^\+\s*AS\.checkExplain\(algo\);$/.test(rl[2]), rl === null ? 'SKIP' : rl.map(function (l) { return l.slice(0, 60); }).join(' || '), rl === null);
  const sd = Hist.git(['diff', '--numstat', Hist.COMMITS['0.13.1'], '--', 'js/ui/single-view.js']);
  T.check('EXPL-diff-single-view', sd !== null && /^\d+\t0\t/.test(sd), 'numstat (thêm/xóa): ' + String(sd).trim());
  const notOnly = CATS.reduce(function (a, c) { return a.concat(cur.AS.listByCategory(c)); }, []).filter(function (x) {
    const f = Hist.git(['ls-files', '--', 'js/algorithms']).split('\n').filter(function (p) { return new RegExp('/(' + x.id.replace(/^(.*)-(sort|search)$/, '$1') + ')\\.js$').test(p); })[0];
    return f && Hist.explainOnly(f) !== true;
  }).map(function (x) { return x.id; });
  T.check('EXPL-diff-thuat-toan', notOnly.length === 0, '30 file thuật toán: sau khi bỏ khối explain và dòng chú thích thì giống hệt bản ' + BASE_COMMIT + '; khác: ' + (notOnly.join(',') || 'không'));
  // Metadata không đổi trừ explain
  const meta = [];
  cur.AS.listCategories().forEach(function (c) {
    cur.AS.listByCategory(c.id).forEach(function (a) {
      const o = old.AS.get(a.id), strip = function (x) { const y = {}, lax = P141.IDS.indexOf(x.id) >= 0; Object.keys(x).forEach(function (k) { if (k !== 'explain' && typeof x[k] !== 'function' && !(lax && (k === 'complexity' || k === 'description'))) y[k] = x[k]; }); return j(y); };
      if (strip(a) !== strip(o)) meta.push(a.id);
    });
  });
  // Giá trị mới của bản vá 0.14.1: complexity và description nguyên văn spec; mục khác của 3 thuật toán không đổi
  const S = P141.load(), vbad = [];
  P141.IDS.forEach(function (id) {
    const a = cur.AS.get(id), o = old.AS.get(id);
    if (j(a.complexity) !== j(P141.COMPLEXITY[id])) vbad.push(id + ': complexity');
    if (a.description !== S.desc[id]) vbad.push(id + ': description');
    if (id === 'radix-sort' && j(a.complexity) !== j(o.complexity)) vbad.push('radix complexity đổi');
    if (id !== 'prim' && j(a.explain.cons) !== j(S.cons[id] || a.explain.cons) ) vbad.push(id + ': cons');
    if (/O\(n \+ 10\)/.test(a.description) || (id === 'radix-sort' && /bộ nhớ O\(n\)/.test(a.description + j(a.explain)))) vbad.push(id + ': còn chuỗi cũ');
  });
  T.check('EXPL-0141-values', vbad.length === 0 && /O\(E log E\)/.test(cur.AS.get('prim').description) && cur.AS.get('kruskal').complexity.best === 'O(E log E)', 'prim/quick-sort/radix-sort: complexity, description nguyên văn spec 0.14.1; Kruskal giữ O(E log E); sai: ' + (vbad.join(',') || 'không'));
  T.check('EXPL-frozen-meta', meta.length === 0, 'mọi trường dữ liệu (name, complexity, description, pseudocode, cờ…) ngoài explain giống bản cũ; khác: ' + (meta.join(',') || 'không'));
}

// Đột biến: mỗi cái phải làm ít nhất một kiểm tra FAIL
function mutations(T) {
  const CHK = 'js/core/explain-check.js', REG = 'js/core/registry.js', BIN = 'js/algorithms/searching/binary.js';
  const sub = function (a, b) { return function (s) { if (s.indexOf(a) < 0) throw new Error('đột biến không áp dụng được: ' + a); return s.replace(a, b); }; };
  const M = [
    ['bỏ explain khỏi RESERVED', REG, sub("'description', 'explain',", "'description',"), 'logic'],
    ['bỏ gọi AS.checkExplain', REG, sub('AS.checkExplain(algo);', ''), 'logic'],
    ['idea tối đa 280 -> 300', CHK, sub('idea: [280]', 'idea: [300]'), 'logic'],
    ['steps tối thiểu 3 -> 2', CHK, sub('steps: [3, 5, 140]', 'steps: [2, 5, 140]'), 'logic'],
    ['steps tối đa 5 -> 6', CHK, sub('steps: [3, 5, 140]', 'steps: [3, 6, 140]'), 'logic'],
    ['pros tối thiểu 1 -> 0', CHK, sub('pros: [1, 3, 120]', 'pros: [0, 3, 120]'), 'logic'],
    ['whenToUse tối đa 220 -> 250', CHK, sub('whenToUse: [220]', 'whenToUse: [250]'), 'logic'],
    ['bỏ kiểm xuống dòng', CHK, sub('/[\\r\\n]/.test(s)', 'false'), 'logic'],
    ['bỏ kiểm thực thể HTML', CHK, sub('|| HTML_ENTITY.test(s)', ''), 'logic'],
    ['regex thẻ HTML quá rộng (mọi dấu <)', CHK, sub('/<\\/?[a-zA-Z!][^<>]*>/', '/</'), 'logic'],
    ['bỏ kiểm khóa lạ', CHK, sub('KEYS.indexOf(k) < 0', 'false'), 'logic'],
    ['bỏ trim (chuỗi toàn khoảng trắng hợp lệ)', CHK, sub("typeof s !== 'string' || s.trim() === ''", "typeof s !== 'string' || s === ''"), 'logic'],
    ['dùng > thay >= cho giới hạn (281 lọt)', CHK, sub('s.length > max', 's.length > max + 1'), 'logic'],
    ['xóa explain của binary-search', BIN, function (s) { return s.replace(/\n    explain: \{[\s\S]*?\n    \},/, ''); }, 'content'],
    ['đổi 1 ký tự nội dung explain của binary-search', BIN, function (s) { return s.replace("idea: '", "idea: 'X"); }, 'content'],
    ['một bước thừa (steps 6 phần tử) của binary-search', BIN, function (s) { return s.replace(/steps: \[/, "steps: ['a', 'b', 'c', 'd', 'e', "); }, 'logic-load']
  ];
  M.forEach(function (m) {
    const p = {}; p[m[1]] = m[2];
    let caught = false, ev = '';
    try {
      const env = L.loadPatched(p);
      const res = m[3] === 'logic' ? logicCases(env) : contentCases(env);
      const f = res.filter(function (x) { return !x.ok; });
      caught = f.length > 0; ev = caught ? 'bắt bởi ' + f.slice(0, 3).map(function (x) { return x.id; }).join(',') : 'KHÔNG bị bắt';
    } catch (e) { caught = true; ev = 'nạp app ném lỗi (đột biến bị phát hiện ngay khi đăng ký): ' + e.message.slice(0, 120); }
    T.check('EXPL-MUT ' + m[0], caught, ev);
  });
  // Đột biến nguồn single-view: innerHTML phải bị AC-3 bắt (kiểm cùng regex trên nguồn đã sửa)
  const mutSv = H.read('js/ui/single-view.js').replace("li.textContent = t;", 'li.innerHTML = t;');
  T.check('EXPL-MUT single-view textContent -> innerHTML', /innerHTML/.test(mutSv) && mutSv !== H.read('js/ui/single-view.js'), 'đột biến áp dụng được và regex AC-3 (innerHTML|insertAdjacentHTML) khớp');
}

function run(T) {
  const env = L.loadPatched();
  flatten(T, contentCases(env));
  flatten(T, logicCases(L.loadPatched()));
  flatten(T, staticCases());
  frozenSteps(T);
  mutations(T);
}

module.exports = { run, contentCases, logicCases, staticCases };
