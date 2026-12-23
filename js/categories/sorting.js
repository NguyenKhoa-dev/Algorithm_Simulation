/* Nhóm Sắp xếp: dữ liệu đầu vào, state, applyStep, bộ đếm, legend và móc kiểm thử. */
(function (AS) {
  'use strict';

  const U = AS.utils;
  const MAX_N = 200;
  const FEW_VALUES = [20, 40, 60, 80, 100];

  // ---------- Dữ liệu đầu vào ----------
  const inputSchema = {
    size: { label: 'Kích thước', min: 5, max: MAX_N, step: 1, default: 30 },
    // alias: giá trị radio trong index.html (design) ứng với id kiểu dữ liệu của nhóm
    kinds: [
      { id: 'random', label: 'Ngẫu nhiên', alias: 'random' },
      { id: 'nearlySorted', label: 'Gần như đã sắp xếp', alias: 'nearly-sorted' },
      { id: 'reversed', label: 'Đảo ngược', alias: 'reversed' },
      { id: 'fewUnique', label: 'Nhiều giá trị trùng', alias: 'duplicates' }
    ],
    defaultKind: 'random',
    manual: {
      label: 'Nhập tay', placeholder: 'VD: 5, 3, 8, 1, 9',
      hint: '2–200 số nguyên từ 0 đến 999, cách nhau bằng dấu phẩy hoặc khoảng trắng'
    }
  };

  // Dãy bậc thang không giảm từ 1 đến 100
  function stair(n) {
    const a = [];
    for (let k = 0; k < n; k++) a.push(Math.round(1 + k * 99 / (n - 1)));
    return a;
  }

  function createInput(opts, rng) {
    rng = rng || Math.random;
    const n = U.clamp(Math.round(opts.size), 5, MAX_N);
    let a = [];
    if (opts.kind === 'random') {
      for (let k = 0; k < n; k++) a.push(U.randomInt(rng, 1, 100));
    } else if (opts.kind === 'reversed') {
      a = stair(n).reverse();
    } else if (opts.kind === 'nearlySorted') {
      a = stair(n);
      const swaps = Math.max(1, Math.round(n / 10));
      for (let t = 0; t < swaps; t++) {
        const i = U.randomInt(rng, 0, n - 2);
        const j = Math.min(n - 1, i + U.randomInt(rng, 1, 3));
        const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
    } else if (opts.kind === 'fewUnique') {
      for (let k = 0; k < n; k++) a.push(FEW_VALUES[U.randomInt(rng, 0, FEW_VALUES.length - 1)]);
      if (a.every(function (v) { return v === a[0]; })) {
        a[0] = FEW_VALUES[(FEW_VALUES.indexOf(a[0]) + 1) % FEW_VALUES.length];
      }
    } else {
      throw new Error('Kiểu dữ liệu không hợp lệ: ' + opts.kind);
    }
    return a;
  }

  // Phân tích chuỗi nhập tay; báo lỗi đầu tiên gặp phải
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
    if (tokens.length < 2) return { ok: false, error: 'Cần ít nhất 2 số (bạn đã nhập ' + tokens.length + ').' };
    if (tokens.length > MAX_N) return { ok: false, error: 'Tối đa ' + MAX_N + ' số (bạn đã nhập ' + tokens.length + ').' };
    return { ok: true, value: tokens.map(Number) };
  }

  // ---------- State và applyStep ----------
  function initState(input) {
    return {
      array: input.slice(), compare: [], swap: [], read: [], pivot: null, range: null,
      sorted: input.map(function () { return false; }), done: false
    };
  }

  function cloneState(s) {
    return {
      array: s.array.slice(), compare: s.compare.slice(), swap: s.swap.slice(), read: s.read.slice(), pivot: s.pivot,
      range: s.range ? s.range.slice() : null, sorted: s.sorted.slice(), done: s.done
    };
  }

  // Bật cờ "đã đúng vị trí" cho một chỉ số hoặc một đoạn; pivot nằm trong đó thì xóa
  function markSortedIn(state, step) {
    const lo = step.range ? step.range[0] : step.i;
    const hi = step.range ? step.range[1] : step.i;
    for (let k = lo; k <= hi; k++) state.sorted[k] = true;
    if (state.pivot !== null && state.pivot >= lo && state.pivot <= hi) state.pivot = null;
  }

  function applyStep(state, step) {
    state.compare = [];
    state.swap = [];
    state.read = [];
    switch (step.type) {
      case 'compare':
        state.compare = [step.i, step.j];
        break;
      case 'swap': {
        const t = state.array[step.i];
        state.array[step.i] = state.array[step.j];
        state.array[step.j] = t;
        state.swap = [step.i, step.j];
        // Pivot đi theo phần tử bị hoán đổi
        if (state.pivot === step.i) state.pivot = step.j;
        else if (state.pivot === step.j) state.pivot = step.i;
        break;
      }
      case 'set':
        state.array[step.i] = step.value;
        state.swap = [step.i];
        break;
      case 'read':
        state.read = [step.i];
        break;
      case 'pivot':
        state.pivot = step.i;
        break;
      case 'markSorted':
        markSortedIn(state, step);
        break;
      case 'range':
        state.range = step.range ? step.range.slice() : null;
        state.pivot = null;
        break;
      case 'done':
        state.range = null;
        state.pivot = null;
        state.done = true;
        break;
    }
  }

  // ---------- Bộ đếm, legend ----------
  // dom: tên data-stat trong index.html (design) tương ứng với key
  const statKeys = [
    { key: 'comparisons', label: 'So sánh', dom: 'compares', inc: { compare: 1 } },
    { key: 'swaps', label: 'Hoán đổi', dom: 'swaps', inc: { swap: 1 } },
    { key: 'writes', label: 'Ghi', dom: 'writes', inc: { swap: 2, set: 1 } },
    { key: 'accesses', label: 'Truy cập mảng', dom: 'accesses', inc: { compare: 2, swap: 4, set: 1, read: 1 } }
  ];

  const legend = [
    { key: 'default', label: 'Chưa sắp xếp' },
    { key: 'compare', label: 'Đang so sánh' },
    { key: 'read', label: 'Đang đọc' },
    { key: 'swap', label: 'Hoán đổi / ghi' },
    { key: 'pivot', label: 'Pivot' },
    { key: 'range', label: 'Đoạn đang xét' },
    { key: 'sorted', label: 'Đã đúng vị trí' }
  ];

  // ---------- Móc kiểm thử ----------
  function testInputs(rng, randomCases) {
    const rep = function (v, n) { const a = []; for (let i = 0; i < n; i++) a.push(v); return a; };
    const asc = function (n) { const a = []; for (let i = 1; i <= n; i++) a.push(i); return a; };
    const list = [
      { name: 'rỗng', input: [] },
      { name: '1 phần tử', input: [7] },
      { name: '2 phần tử tăng', input: [1, 2] },
      { name: '2 phần tử giảm', input: [2, 1] },
      { name: 'toàn trùng', input: rep(5, 10) },
      { name: 'đã sắp xếp', input: asc(20) },
      { name: 'đảo ngược', input: asc(20).reverse() },
      { name: 'gần sắp xếp', input: createInput({ size: 30, kind: 'nearlySorted' }, rng) },
      { name: 'ít giá trị khác nhau', input: createInput({ size: 30, kind: 'fewUnique' }, rng) },
      { name: 'lớn đảo ngược', input: createInput({ size: 200, kind: 'reversed' }, rng) },
      { name: 'lớn toàn trùng', input: rep(5, 200) }
    ];
    for (let c = 1; c <= randomCases; c++) {
      const len = U.randomInt(rng, 0, 40);
      const a = [];
      for (let i = 0; i < len; i++) a.push(U.randomInt(rng, 0, 999));
      list.push({ name: 'ngẫu nhiên #' + c, input: a });
    }
    return list;
  }

  function validRange(r, n) {
    return Array.isArray(r) && r.length === 2 && Number.isInteger(r[0]) && Number.isInteger(r[1]) &&
      r[0] >= 0 && r[0] <= r[1] && r[1] <= n - 1;
  }

  // Trả về mô tả lỗi tiếng Việt hoặc null
  function validateStep(step, input) {
    const n = input.length;
    const idx = function (v) { return Number.isInteger(v) && v >= 0 && v < n; };
    switch (step.type) {
      case 'compare': return (idx(step.i) && idx(step.j)) ? null : 'compare: i, j ngoài [0, n-1].';
      case 'swap':
        if (!idx(step.i) || !idx(step.j)) return 'swap: i, j ngoài [0, n-1].';
        return step.i !== step.j ? null : 'swap: i và j phải khác nhau.';
      case 'set': return (idx(step.i) && typeof step.value === 'number') ? null : 'set: i hoặc value không hợp lệ.';
      case 'pivot': return (step.i === null || idx(step.i)) ? null : 'pivot: i không hợp lệ.';
      case 'markSorted': {
        const hasI = step.i !== undefined;
        const hasR = step.range !== undefined;
        if (hasI === hasR) return 'markSorted: phải có đúng một trong i hoặc range.';
        if (hasI) return idx(step.i) ? null : 'markSorted: i không hợp lệ.';
        return validRange(step.range, n) ? null : 'markSorted: range không hợp lệ.';
      }
      case 'range': return (step.range === null || validRange(step.range, n)) ? null : 'range: không hợp lệ.';
      case 'read':
        if (!idx(step.i)) return 'read: i ngoài [0, n-1].';
        if (step.j !== undefined || step.value !== undefined || step.range !== undefined) {
          return 'read: không được có j, value hoặc range.';
        }
        return null;
      case 'done': return null;
      default: return 'type không hợp lệ.';
    }
  }

  function verify(input, finalState) {
    const expected = input.slice().sort(function (a, b) { return a - b; });
    if (!U.deepEqual(finalState.array, expected)) return 'Mảng cuối cùng chưa được sắp xếp đúng.';
    if (!finalState.sorted.every(Boolean)) return 'Còn phần tử chưa được đánh dấu đã đúng vị trí.';
    if (finalState.done !== true) return 'Trạng thái chưa done.';
    return null;
  }

  AS.registerCategory({
    id: 'sorting', name: 'Sắp xếp', icon: 'arrow-up-down', renderer: 'array-bars', enabled: true,
    inputSchema: inputSchema, createInput: createInput, parseInput: parseInput,
    initState: initState, applyStep: applyStep, cloneState: cloneState,
    statKeys: statKeys, legend: legend,
    // Trường thông tin của thuật toán hiển thị ở thẻ thông tin và bảng tổng kết
    infoFields: [
      { key: 'stable', label: 'Ổn định', summary: true },
      { key: 'inPlace', label: 'Tại chỗ' }
    ],
    stepTypes: ['compare', 'swap', 'set', 'pivot', 'markSorted', 'range', 'read', 'done'],
    // Bộ lọc loại bước cho panel "Tất cả các bước" (phân hoạch 8 loại step)
    stepFilters: [
      { id: 'compare', label: 'So sánh', types: ['compare'] },
      { id: 'write', label: 'Hoán đổi / ghi', types: ['swap', 'set'] },
      { id: 'sorted', label: 'Đúng vị trí', types: ['markSorted', 'done'] },
      { id: 'partition', label: 'Pivot / đoạn', types: ['pivot', 'range'] },
      { id: 'read', label: 'Đọc', types: ['read'] }
    ],
    test: { inputs: testInputs, validateStep: validateStep, verify: verify }
  });
})(window.AlgoSim);
