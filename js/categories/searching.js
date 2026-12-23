/* Nhóm Tìm kiếm: dữ liệu đầu vào (mảng không giảm + giá trị cần tìm), state, bộ đếm, legend, móc kiểm thử. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const MAX_N = 200;
  const NOTE_SORTED = 'Dãy đã được tự sắp xếp tăng dần vì tìm kiếm cần mảng có thứ tự.';

  // ---------- Dữ liệu đầu vào ----------
  const inputSchema = {
    size: { label: 'Kích thước', min: 5, max: MAX_N, step: 1, default: 20 },
    kinds: [
      { id: 'uniform', label: 'Phân bố đều' },
      { id: 'skewed', label: 'Phân bố lệch' },
      { id: 'duplicates', label: 'Nhiều giá trị trùng' }
    ],
    defaultKind: 'uniform',
    manual: {
      label: 'Nhập tay', placeholder: 'VD: 3, 8, 15, 21, 30',
      hint: '1–200 số nguyên từ 0 đến 999; dãy sẽ được tự sắp xếp tăng dần'
    },
    target: {
      label: 'Giá trị cần tìm (x)', placeholder: 'VD: 21', hint: 'Số nguyên từ 0 đến 999',
      modes: [{ id: 'present', label: 'Có trong mảng' }, { id: 'absent', label: 'Không có trong mảng' }],
      defaultMode: 'present'
    }
  };

  function ascending(a, b) { return a - b; }

  // Tăng ngặt, khoảng cách ngẫu nhiên đều
  function makeUniform(n, rng) {
    const a = [U.randomInt(rng, 1, 5)];
    for (let k = 1; k < n; k++) a.push(a[k - 1] + U.randomInt(rng, 1, 4));
    return a;
  }

  // Tăng ngặt, dày bên trái và thưa dần bên phải
  function makeSkewed(n, rng) {
    const a = [U.randomInt(rng, 1, 5)];
    for (let k = 1; k < n; k++) {
      const t = k / (n - 1);
      a.push(a[k - 1] + 1 + Math.floor(rng() * 10 * t * t));
    }
    return a;
  }

  // m giá trị khác nhau, m ô đầu mỗi giá trị một lần, phần còn lại chọn ngẫu nhiên trong m giá trị rồi sắp tăng
  function makeDuplicates(n, rng) {
    const m = Math.max(2, Math.round(n / 4));
    const v = [U.randomInt(rng, 1, 5)];
    for (let t = 1; t < m; t++) v.push(v[t - 1] + U.randomInt(rng, 2, 8));
    const a = v.slice();
    for (let k = m; k < n; k++) a.push(v[U.randomInt(rng, 0, m - 1)]);
    return a.sort(ascending);
  }

  function createInput(opts, rng) {
    rng = rng || Math.random;
    const n = U.clamp(Math.round(opts.size), 5, MAX_N);
    if (opts.kind === 'uniform') return makeUniform(n, rng);
    if (opts.kind === 'skewed') return makeSkewed(n, rng);
    if (opts.kind === 'duplicates') return makeDuplicates(n, rng);
    throw new Error('Kiểu dữ liệu không hợp lệ: ' + opts.kind);
  }

  // Phân tích chuỗi nhập tay (1–200 số); dãy chưa sắp thì tự sắp và kèm note
  function parseInput(text) {
    const trimmed = String(text).trim();
    if (trimmed === '') return { ok: false, error: 'Vui lòng nhập dãy số, ví dụ: 5, 3, 8, 1.' };
    const tokens = trimmed.split(/[\s,;]+/).filter(function (t) { return t !== ''; });
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (!/^-?\d+$/.test(t)) return { ok: false, error: 'Giá trị "' + t + '" không hợp lệ: chỉ chấp nhận số nguyên.' };
      const v = Number(t);
      if (v < 0 || v > 999) return { ok: false, error: 'Giá trị "' + t + '" nằm ngoài miền cho phép (0–999).' };
    }
    if (tokens.length > MAX_N) return { ok: false, error: 'Tối đa ' + MAX_N + ' số (bạn đã nhập ' + tokens.length + ').' };
    const nums = tokens.map(Number);
    const sorted = nums.slice().sort(ascending);
    const wasSorted = U.deepEqual(nums, sorted);
    return wasSorted ? { ok: true, value: sorted } : { ok: true, value: sorted, note: NOTE_SORTED };
  }

  // ---------- Giá trị cần tìm ----------
  function parseTarget(text) {
    const t = String(text).trim();
    if (t === '') return { ok: false, error: 'Vui lòng nhập giá trị cần tìm.' };
    if (!/^-?\d+$/.test(t)) return { ok: false, error: 'Giá trị "' + t + '" không hợp lệ: chỉ chấp nhận số nguyên.' };
    const v = Number(t);
    if (v < 0 || v > 999) return { ok: false, error: 'Giá trị "' + t + '" nằm ngoài miền cho phép (0–999).' };
    return { ok: true, value: v };
  }

  // 'present': một phần tử của mảng; 'absent': số nguyên gần miền dữ liệu nhưng không thuộc mảng
  function pickTarget(data, mode, rng) {
    rng = rng || Math.random;
    const n = data.length;
    if (mode === 'present' && n >= 1) return data[U.randomInt(rng, 0, n - 1)];
    if (n === 0) return U.randomInt(rng, 0, 999);
    const have = {};
    data.forEach(function (v) { have[v] = true; });
    const cands = [];
    for (let v = Math.max(0, data[0] - 5); v <= Math.min(999, data[n - 1] + 5); v++) {
      if (!have[v]) cands.push(v);
    }
    return cands.length ? cands[U.randomInt(rng, 0, cands.length - 1)] : U.randomInt(rng, 0, 999);
  }

  function makeInput(data, target) { return { array: data.slice(), target: target }; }

  // ---------- State và applyStep ----------
  function initState(input) {
    return {
      array: input.array.slice(), target: input.target, range: null, compare: [],
      checked: input.array.map(function () { return false; }), result: null, done: false
    };
  }

  function cloneState(s) {
    return {
      array: s.array.slice(), target: s.target, range: s.range ? s.range.slice() : null,
      compare: s.compare.slice(), checked: s.checked.slice(), result: s.result, done: s.done
    };
  }

  function applyStep(s, step) {
    s.compare = [];
    switch (step.type) {
      case 'range': s.range = step.range.slice(); break;
      case 'compare': s.compare = [step.i]; s.checked[step.i] = true; break;
      case 'found': s.result = step.i; break;
      case 'notFound': s.result = -1; break;
      case 'done': s.done = true; break; // giữ nguyên range, checked, result
    }
  }

  // ---------- Bộ đếm, legend, bộ lọc, thông tin ----------
  const statKeys = [
    { key: 'comparisons', label: 'So sánh', dom: 'compares', inc: { compare: 1 } },
    { key: 'accesses', label: 'Truy cập mảng', dom: 'accesses', inc: { compare: 1 } }
  ];

  const legend = [
    { key: 'default', label: 'Chưa xét' },
    { key: 'compare', label: 'Đang so sánh' },
    { key: 'eliminated', label: 'Đã loại' },
    { key: 'found', label: 'Tìm thấy' },
    { key: 'region', label: 'Vùng tìm kiếm' },
    { key: 'target', label: 'Giá trị cần tìm (x)' }
  ];

  const stepFilters = [
    { id: 'compare', label: 'So sánh', types: ['compare'] },
    { id: 'region', label: 'Vùng tìm kiếm', types: ['range'] },
    { id: 'result', label: 'Kết quả', types: ['found', 'notFound', 'done'] }
  ];

  const resultColumn = {
    label: 'Kết quả',
    value: function (s) { return s.result; },
    text: function (s) { return s.result >= 0 ? 'a[' + s.result + ']' : 'Không tìm thấy'; }
  };

  // ---------- Móc kiểm thử ----------
  function testInputs(rng, randomCases) {
    const rep = function (v, n) { const a = []; for (let i = 0; i < n; i++) a.push(v); return a; };
    const asc = function (n) { const a = []; for (let i = 1; i <= n; i++) a.push(i); return a; };
    const evens = function () { const a = []; for (let i = 1; i <= 20; i++) a.push(i * 2); return a; };
    const big = function (kind, mode) {
      const d = createInput({ size: 200, kind: kind }, rng);
      return makeInput(d, pickTarget(d, mode, rng));
    };
    const c = function (name, array, x) { return { name: name, input: makeInput(array, x) }; };
    const list = [
      c('rỗng', [], 5), c('1 phần tử có', [7], 7), c('1 phần tử không', [7], 3),
      c('2 phần tử x đầu', [1, 2], 1), c('2 phần tử x cuối', [1, 2], 2),
      c('2 phần tử x nhỏ hơn', [1, 2], 0), c('2 phần tử x lớn hơn', [1, 2], 3),
      c('x ở đầu', asc(20), 1), c('x ở cuối', asc(20), 20), c('x ở giữa', asc(20), 10),
      c('x nhỏ hơn mọi phần tử', asc(20), 0), c('x lớn hơn mọi phần tử', asc(20), 21),
      c('x nằm trong khe giữa', evens(), 21),
      c('toàn trùng có', rep(5, 10), 5), c('toàn trùng không', rep(5, 10), 6),
      c('trùng một phần', [1, 3, 3, 3, 3, 7, 9], 3),
      c('biên miền 0', [0, 500, 999], 0), c('biên miền 999', [0, 500, 999], 999),
      { name: 'lớn uniform có', input: big('uniform', 'present') },
      { name: 'lớn uniform không', input: big('uniform', 'absent') },
      { name: 'lớn skewed có', input: big('skewed', 'present') },
      { name: 'lớn duplicates có', input: big('duplicates', 'present') }
    ];
    for (let k = 1; k <= randomCases; k++) {
      const a = [];
      const len = U.randomInt(rng, 0, 40);
      for (let i = 0; i < len; i++) a.push(U.randomInt(rng, 0, 999));
      a.sort(ascending);
      const x = k % 2 === 1 ? pickTarget(a, 'present', rng) : U.randomInt(rng, 0, 999);
      list.push(c('ngẫu nhiên #' + k, a, x));
    }
    return list;
  }

  function validRange(r, n) {
    return Array.isArray(r) && r.length === 2 && Number.isInteger(r[0]) && Number.isInteger(r[1]) &&
      r[0] >= 0 && r[0] <= r[1] && r[1] <= n - 1;
  }

  // Trả về mô tả lỗi tiếng Việt hoặc null
  function validateStep(step, input) {
    const n = input.array.length;
    const idx = function (v) { return Number.isInteger(v) && v >= 0 && v < n; };
    const extra = step.j !== undefined || step.value !== undefined || step.range !== undefined;
    switch (step.type) {
      case 'compare':
        if (!idx(step.i)) return 'compare: i ngoài [0, n-1].';
        return extra ? 'compare: không được có j, value hoặc range.' : null;
      case 'range': return validRange(step.range, n) ? null : 'range: phải là [lo, hi] hợp lệ, không rỗng.';
      case 'found':
        if (!idx(step.i)) return 'found: i ngoài [0, n-1].';
        if (step.j !== undefined || step.value !== undefined || step.range !== undefined) return 'found: có trường thừa.';
        return input.array[step.i] === input.target ? null : 'found: a[i] khác x.';
      case 'notFound':
        if (step.i !== undefined || extra) return 'notFound: không được có i, j, value hoặc range.';
        return input.array.indexOf(input.target) < 0 ? null : 'notFound: x có trong mảng.';
      case 'done': return null;
      default: return 'type không hợp lệ.';
    }
  }

  function verify(input, s) {
    if (s.done !== true) return 'Trạng thái chưa done.';
    if (!U.deepEqual(s.array, input.array) || s.target !== input.target) return 'Mảng hoặc x bị thay đổi.';
    if (s.result === null) return 'Chưa có kết quả.';
    if (s.result >= 0) {
      if (s.array[s.result] !== s.target) return 'Kết quả sai: a[result] khác x.';
      if (!s.checked[s.result]) return 'Kết quả chưa từng được so sánh.';
      return null;
    }
    return s.array.indexOf(s.target) < 0 ? null : 'Trả về −1 nhưng x có trong mảng.';
  }

  AS.registerCategory({
    id: 'searching', name: 'Tìm kiếm', icon: 'search', renderer: 'array-search', enabled: true,
    inputSchema: inputSchema, createInput: createInput, parseInput: parseInput,
    parseTarget: parseTarget, pickTarget: pickTarget, makeInput: makeInput,
    initState: initState, applyStep: applyStep, cloneState: cloneState,
    statKeys: statKeys, legend: legend,
    infoFields: [{ key: 'requiresSorted', label: 'Cần mảng sắp xếp', summary: true }],
    resultColumn: resultColumn,
    stepTypes: ['range', 'compare', 'found', 'notFound', 'done'],
    stepFilters: stepFilters,
    test: { inputs: testInputs, validateStep: validateStep, verify: verify }
  });
})(window.AlgoSim);
