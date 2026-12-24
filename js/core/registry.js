/* Registry: đăng ký và tra cứu nhóm, thuật toán, renderer (giữ thứ tự đăng ký). */
(function (AS) {
  'use strict';

  const ID_RE = /^[a-z][a-z0-9-]*$/;
  const categories = [];
  const algorithms = [];
  const renderers = {};

  // Khóa dành riêng của thuật toán, không được dùng làm key infoFields
  const RESERVED = ['id', 'category', 'name', 'complexity', 'description', 'explain', 'pseudocode', 'run', 'verify', 'requires', 'legendTags'];
const TAG_RE = /^[a-z][a-z0-9-]*$/;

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

  // "resultColumn": một cột (object) hoặc mảng cột; mỗi cột cần label, text (và value nếu có là hàm)
  function checkResultColumn(c) {
    if (c.resultColumn === undefined) return;
    const list = [].concat(c.resultColumn);
    const msg = 'Nhóm "' + c.id + '": "resultColumn" cần "label", hàm "text" (và "value" nếu có phải là hàm).';
    if (list.length === 0) fail(msg);
    list.forEach(function (r) {
      if (!r || !isStr(r.label) || !isFn(r.text) || (r.value !== undefined && !isFn(r.value))) fail(msg);
    });
  }

  // Một tùy chọn dạng công tắc của inputSchema.options
  function checkOption(cid, o, seen) {
    if (!o || typeof o.id !== 'string' || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(o.id)) {
      fail('Nhóm "' + cid + '": "options" có "id" không hợp lệ.');
    }
    if (seen[o.id]) fail('Nhóm "' + cid + '": tùy chọn "' + o.id + '" bị trùng id.');
    seen[o.id] = true;
    if (!isStr(o.label)) fail('Nhóm "' + cid + '": tùy chọn "' + o.id + '" thiếu "label".');
    if (o.type !== 'toggle') fail('Nhóm "' + cid + '": tùy chọn "' + o.id + '" có "type" không hỗ trợ.');
    if (o.default !== undefined && typeof o.default !== 'boolean') {
      fail('Nhóm "' + cid + '": tùy chọn "' + o.id + '" có "default" không phải boolean.');
    }
    if (o.hint !== undefined && typeof o.hint !== 'string') {
      fail('Nhóm "' + cid + '": tùy chọn "' + o.id + '" có "hint" không phải chuỗi.');
    }
    ['requiredOnHint', 'requiredOffHint'].forEach(function (f) {
      if (o[f] !== undefined && !isStr(o[f])) fail('Nhóm "' + cid + '": tùy chọn "' + o.id + '" có "' + f + '" không phải chuỗi.');
    });
  }

  // "legend[].tag" (tùy chọn): chuỗi dạng id, dùng để lọc legend theo thuật toán đang chọn
  function checkLegendTags(c) {
    c.legend.forEach(function (item) {
      if (item && item.tag !== undefined && !(typeof item.tag === 'string' && TAG_RE.test(item.tag))) {
        fail('Nhóm "' + c.id + '": legend "' + item.key + '" có "tag" không hợp lệ.');
      }
    });
  }

  // Các trường tùy chọn mở rộng: inputSchema.options, sizeOf, canvasLabel, manual.input*
  function checkExtras(c) {
    const cid = c.id;
    const opts = c.inputSchema.options;
    if (opts !== undefined) {
      if (!Array.isArray(opts)) fail('Nhóm "' + cid + '": "options" phải là mảng.');
      const seen = {};
      opts.forEach(function (o) { checkOption(cid, o, seen); });
      if (!isFn(c.makeInput)) fail('Nhóm "' + cid + '" thiếu hàm "makeInput".');
    }
    if (c.sizeOf !== undefined && !isFn(c.sizeOf)) fail('Nhóm "' + cid + '": "sizeOf" phải là hàm.');
    if (c.canvasLabel !== undefined && !isStr(c.canvasLabel)) fail('Nhóm "' + cid + '": "canvasLabel" phải là chuỗi không rỗng.');
    const m = c.inputSchema.manual || {};
    ['inputLabel', 'inputHint', 'inputMode'].forEach(function (k) {
      if (m[k] !== undefined && typeof m[k] !== 'string') fail('Nhóm "' + cid + '": "manual.' + k + '" phải là chuỗi.');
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
    checkResultColumn(c);
  }

  function registerCategory(def) {
    if (!def || !ID_RE.test(def.id || '')) fail('Nhóm có "id" không hợp lệ.');
    if (!isStr(def.name)) fail('Nhóm "' + def.id + '" thiếu trường "name".');
    if (typeof def.icon !== 'string') fail('Nhóm "' + def.id + '" thiếu trường "icon".');
    if (typeof def.enabled !== 'boolean') fail('Nhóm "' + def.id + '" thiếu trường "enabled".');
    if (AS.getCategory(def.id)) fail('Nhóm "' + def.id + '" đã được đăng ký.');
    if (def.enabled) { checkEnabledCategory(def); checkStepFilters(def); checkTarget(def); checkInfoFields(def); checkExtras(def); checkLegendTags(def); }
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
    if (algo.verify !== undefined && !isFn(algo.verify)) fail('Thuật toán "' + id + '": "verify" phải là hàm.');
    if (!isFn(algo.run)) fail('Thuật toán "' + id + '" thiếu trường "run".');
    if (Object.prototype.toString.call(algo.run) !== '[object GeneratorFunction]') {
      fail('Thuật toán "' + id + '": "run" phải là generator function.');
    }
    checkRequires(algo);
    checkAlgoTags(algo);
    AS.checkExplain(algo);
    algorithms.push(Object.freeze(algo));
    return algo;
  }

  // "requires" (tùy chọn): { <optionId>: boolean }, khóa phải là tùy chọn của nhóm
  function checkRequires(algo) {
    const r = algo.requires;
    if (r === undefined) return;
    const id = algo.id;
    if (!r || typeof r !== 'object' || Array.isArray(r) || Object.keys(r).length === 0) {
      fail('Thuật toán "' + id + '": "requires" phải là object không rỗng.');
    }
    const opts = AS.getCategory(algo.category).inputSchema.options || [];
    Object.keys(r).forEach(function (k) {
      if (!opts.some(function (o) { return o.id === k; })) {
        fail('Thuật toán "' + id + '": "requires" dùng tùy chọn "' + k + '" không có trong nhóm.');
      }
      if (typeof r[k] !== 'boolean') fail('Thuật toán "' + id + '": "requires.' + k + '" phải là boolean.');
    });
  }

  // "legendTags" (tùy chọn): mảng chuỗi, mỗi tag phải có trong legend của nhóm
  function checkAlgoTags(algo) {
    const t = algo.legendTags;
    if (t === undefined) return;
    const known = (AS.getCategory(algo.category).legend || []).map(function (l) { return l.tag; });
    const list = Array.isArray(t) ? t : [t];
    list.forEach(function (x) {
      if (typeof x !== 'string' || known.indexOf(x) < 0) {
        fail('Thuật toán "' + algo.id + '": "legendTags" có tag "' + x + '" không có trong legend của nhóm.');
      }
    });
  }

  // Lý do thuật toán không dùng được với các tùy chọn hiện tại (null = dùng được)
  function unmetRequirement(algo, options) {
    const r = algo && algo.requires;
    if (!r) return null;
    const opts = AS.getCategory(algo.category).inputSchema.options || [];
    const keys = Object.keys(r);
    for (let i = 0; i < keys.length; i++) {
      const o = opts.filter(function (x) { return x.id === keys[i]; })[0];
      if (!o) continue;
      const cur = options && options[keys[i]] !== undefined ? options[keys[i]] : o.default === true;
      if (cur !== r[keys[i]]) {
        return r[keys[i]] ? (o.requiredOnHint || 'Cần bật "' + o.label + '"') : (o.requiredOffHint || 'Cần tắt "' + o.label + '"');
      }
    }
    return null;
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
  AS.unmetRequirement = unmetRequirement;
  AS.registerRenderer = registerRenderer;
  AS.getCategory = function (id) { return findById(categories, id); };
  AS.listCategories = function () { return categories.slice(); };
  AS.get = function (id) { return findById(algorithms, id); };
  AS.listByCategory = function (cid) {
    return algorithms.filter(function (a) { return a.category === cid; });
  };
  AS.getRenderer = function (id) { return renderers[id] || null; };
})(window.AlgoSim);
