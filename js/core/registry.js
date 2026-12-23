/* Registry: đăng ký và tra cứu nhóm, thuật toán, renderer (giữ thứ tự đăng ký). */
(function (AS) {
  'use strict';

  const ID_RE = /^[a-z][a-z0-9-]*$/;
  const categories = [];
  const algorithms = [];
  const renderers = {};

  // Khóa dành riêng của thuật toán, không được dùng làm key infoFields
  const RESERVED = ['id', 'category', 'name', 'complexity', 'description', 'pseudocode', 'run'];

  function fail(msg) { throw new Error('[AlgoSim] ' + msg); }
  function isStr(v) { return typeof v === 'string' && v.length > 0; }
  function isFn(v) { return typeof v === 'function'; }

  // Kiểm tra các trường bắt buộc khi nhóm được bật
  function checkEnabledCategory(c) {
    const fnFields = ['createInput', 'parseInput', 'initState', 'applyStep', 'cloneState'];
    if (!isStr(c.renderer)) fail('Nhóm "' + c.id + '" thiếu trường "renderer".');
    if (!c.inputSchema || typeof c.inputSchema !== 'object') fail('Nhóm "' + c.id + '" thiếu trường "inputSchema".');
    fnFields.forEach(function (f) {
      if (!isFn(c[f])) fail('Nhóm "' + c.id + '" thiếu hàm "' + f + '".');
    });
    if (!Array.isArray(c.statKeys) || c.statKeys.length < 1) fail('Nhóm "' + c.id + '" thiếu "statKeys".');
    if (!Array.isArray(c.legend)) fail('Nhóm "' + c.id + '" thiếu "legend".');
    if (!Array.isArray(c.stepTypes) || c.stepTypes.indexOf('done') < 0) {
      fail('Nhóm "' + c.id + '" thiếu "stepTypes" (phải chứa "done").');
    }
    const t = c.test;
    if (!t || !isFn(t.inputs) || !isFn(t.validateStep) || !isFn(t.verify)) {
      fail('Nhóm "' + c.id + '" thiếu "test" (inputs, validateStep, verify).');
    }
  }

  // Kiểm tra trường tùy chọn "stepFilters" (báo lỗi đầu tiên theo thứ tự spec §3.2)
  function checkStepFilters(c) {
    const list = c.stepFilters;
    if (list === undefined) return;
    const cid = c.id;
    if (!Array.isArray(list)) fail('Nhóm "' + cid + '": "stepFilters" phải là mảng.');
    const seen = {};
    list.forEach(function (f, k) {
      if (!f || typeof f !== 'object' || typeof f.id !== 'string' || !ID_RE.test(f.id)) {
        fail('Nhóm "' + cid + '": bộ lọc thứ ' + (k + 1) + ' có "id" không hợp lệ.');
      }
      if (f.id === 'all') fail('Nhóm "' + cid + '": id "all" được dành cho bộ lọc "Tất cả".');
      if (seen[f.id]) fail('Nhóm "' + cid + '": bộ lọc "' + f.id + '" bị trùng id.');
      seen[f.id] = true;
      if (!isStr(f.label)) fail('Nhóm "' + cid + '": bộ lọc "' + f.id + '" thiếu "label".');
      const t = f.types;
      const ok = Array.isArray(t) && t.length >= 1 && t.every(function (x, i) {
        return isStr(x) && t.indexOf(x) === i;
      });
      if (!ok) {
        fail('Nhóm "' + cid + '": bộ lọc "' + f.id + '" phải có "types" là mảng chuỗi không rỗng, không trùng.');
      }
      t.forEach(function (x) {
        if (c.stepTypes.indexOf(x) < 0) {
          fail('Nhóm "' + cid + '": bộ lọc "' + f.id + '" có loại bước "' + x + '" không thuộc "stepTypes".');
        }
      });
    });
  }

  // Kiểm tra trường tùy chọn "inputSchema.target" (giá trị cần tìm) và 3 hàm đi kèm
  function checkTarget(c) {
    const t = c.inputSchema.target;
    if (t === undefined) return;
    const cid = c.id;
    if (!t || typeof t !== 'object' || !isStr(t.label)) fail('Nhóm "' + cid + '": "inputSchema.target" thiếu "label".');
    if (!Array.isArray(t.modes) || t.modes.length < 1) fail('Nhóm "' + cid + '": "target.modes" phải là mảng không rỗng.');
    const seen = {};
    t.modes.forEach(function (m) {
      if (!m || typeof m.id !== 'string' || !ID_RE.test(m.id)) fail('Nhóm "' + cid + '": "target.modes" có "id" không hợp lệ.');
      if (m.id === 'manual') fail('Nhóm "' + cid + '": id chế độ "manual" được dành riêng.');
      if (seen[m.id]) fail('Nhóm "' + cid + '": chế độ "' + m.id + '" bị trùng id.');
      seen[m.id] = true;
      if (!isStr(m.label)) fail('Nhóm "' + cid + '": chế độ "' + m.id + '" thiếu "label".');
    });
    if (!seen[t.defaultMode]) fail('Nhóm "' + cid + '": "target.defaultMode" không thuộc "modes".');
    ['pickTarget', 'parseTarget', 'makeInput'].forEach(function (f) {
      if (!isFn(c[f])) fail('Nhóm "' + cid + '" thiếu hàm "' + f + '".');
    });
  }

  // Kiểm tra trường tùy chọn "infoFields" (thẻ thông tin thuật toán) và "resultColumn"
  function checkInfoFields(c) {
    const cid = c.id;
    if (c.infoFields !== undefined) {
      if (!Array.isArray(c.infoFields)) fail('Nhóm "' + cid + '": "infoFields" phải là mảng.');
      const seen = {};
      c.infoFields.forEach(function (f) {
        if (!f || typeof f.key !== 'string' || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(f.key) || RESERVED.indexOf(f.key) >= 0) {
          fail('Nhóm "' + cid + '": "infoFields" có "key" không hợp lệ.');
        }
        if (seen[f.key]) fail('Nhóm "' + cid + '": "infoFields" có key "' + f.key + '" bị trùng.');
        seen[f.key] = true;
        if (!isStr(f.label)) fail('Nhóm "' + cid + '": "infoFields" "' + f.key + '" thiếu "label".');
        if (f.summary !== undefined && typeof f.summary !== 'boolean') {
          fail('Nhóm "' + cid + '": "infoFields" "' + f.key + '" có "summary" không phải boolean.');
        }
      });
    }
    const r = c.resultColumn;
    if (r !== undefined) {
      if (!r || !isStr(r.label) || !isFn(r.text) || (r.value !== undefined && !isFn(r.value))) {
        fail('Nhóm "' + cid + '": "resultColumn" cần "label", hàm "text" (và "value" nếu có phải là hàm).');
      }
    }
  }

  function registerCategory(def) {
    if (!def || !ID_RE.test(def.id || '')) fail('Nhóm có "id" không hợp lệ.');
    if (!isStr(def.name)) fail('Nhóm "' + def.id + '" thiếu trường "name".');
    if (typeof def.icon !== 'string') fail('Nhóm "' + def.id + '" thiếu trường "icon".');
    if (typeof def.enabled !== 'boolean') fail('Nhóm "' + def.id + '" thiếu trường "enabled".');
    if (AS.getCategory(def.id)) fail('Nhóm "' + def.id + '" đã được đăng ký.');
    if (def.enabled) { checkEnabledCategory(def); checkStepFilters(def); checkTarget(def); checkInfoFields(def); }
    categories.push(Object.freeze(def));
    return def;
  }

  function register(algo) {
    if (!algo || !ID_RE.test(algo.id || '')) fail('Thuật toán có "id" không hợp lệ.');
    const id = algo.id;
    if (AS.get(id)) fail('Thuật toán "' + id + '" đã được đăng ký.');
    if (!AS.getCategory(algo.category)) {
      fail('Nhóm "' + algo.category + '" chưa được đăng ký (thuật toán "' + id + '").');
    }
    if (!isStr(algo.name)) fail('Thuật toán "' + id + '" thiếu trường "name".');
    if (!isStr(algo.description)) fail('Thuật toán "' + id + '" thiếu trường "description".');
    const cx = algo.complexity;
    ['best', 'avg', 'worst', 'space'].forEach(function (k) {
      if (!cx || !isStr(cx[k])) fail('Thuật toán "' + id + '" thiếu độ phức tạp "' + k + '".');
    });
    // Trường thông tin do nhóm khai báo (vd Sắp xếp: stable, inPlace)
    (AS.getCategory(algo.category).infoFields || []).forEach(function (f) {
      if (typeof algo[f.key] !== 'boolean') fail('Thuật toán "' + id + '" thiếu trường "' + f.key + '".');
    });
    const pc = algo.pseudocode;
    if (!Array.isArray(pc) || pc.length < 1 || pc.length > 15) {
      fail('Thuật toán "' + id + '" phải có mã giả từ 1 đến 15 dòng.');
    }
    if (!isFn(algo.run)) fail('Thuật toán "' + id + '" thiếu trường "run".');
    if (Object.prototype.toString.call(algo.run) !== '[object GeneratorFunction]') {
      fail('Thuật toán "' + id + '": "run" phải là generator function.');
    }
    algorithms.push(Object.freeze(algo));
    return algo;
  }

  function registerRenderer(id, renderer) {
    if (!isStr(id) || !renderer || !isFn(renderer.create)) fail('Renderer "' + id + '" không hợp lệ (thiếu "create").');
    if (renderers[id]) fail('Renderer "' + id + '" đã được đăng ký.');
    renderers[id] = renderer;
  }

  function findById(list, id) {
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  AS.registerCategory = registerCategory;
  AS.register = register;
  AS.registerRenderer = registerRenderer;
  AS.getCategory = function (id) { return findById(categories, id); };
  AS.listCategories = function () { return categories.slice(); };
  AS.get = function (id) { return findById(algorithms, id); };
  AS.listByCategory = function (cid) {
    return algorithms.filter(function (a) { return a.category === cid; });
  };
  AS.getRenderer = function (id) { return renderers[id] || null; };
})(window.AlgoSim);
