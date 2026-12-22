'use strict';
/* Harness QA: nạp các file js/ vào Node vm với window giả (không có document), theo thứ tự thẻ <script> trong index.html. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const read = function (rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n'); };

// Thứ tự script cục bộ đọc từ index.html
function scriptOrder() {
  const html = read('index.html');
  const out = [];
  const re = /<script\s+[^>]*src="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) if (!/^https?:/.test(m[1])) out.push(m[1]);
  return out;
}

// Chỉ nạp các file không cần DOM khi tải
function isHeadless(rel) {
  return /^js\/(core|categories|renderers|algorithms)\//.test(rel);
}

// Tạo môi trường mới. opts.structuredClone: cung cấp structuredClone thật cho vm.
function load(opts) {
  opts = opts || {};
  const logs = [];
  const con = {};
  ['log', 'info', 'warn', 'error', 'table', 'debug'].forEach(function (k) {
    con[k] = function () { logs.push({ method: k, args: Array.prototype.slice.call(arguments) }); };
  });
  // Giả lập thời gian + requestAnimationFrame để kiểm Clock
  const time = { now: 1000 };
  let queue = [];
  let nextId = 1;
  const sandbox = {
    window: {},
    console: con,
    performance: { now: function () { return time.now; } },
    requestAnimationFrame: function (fn) { const id = nextId++; queue.push({ id: id, fn: fn }); return id; },
    cancelAnimationFrame: function (id) { queue = queue.filter(function (q) { return q.id !== id; }); }
  };
  if (opts.structuredClone) sandbox.structuredClone = structuredClone;
  const ctx = vm.createContext(sandbox);
  const files = scriptOrder().filter(isHeadless);
  files.forEach(function (rel) {
    vm.runInContext(read(rel), ctx, { filename: rel });
  });
  // Bơm khung hình giả: mỗi khung cách nhau ms (mặc định 16)
  function pump(totalMs, stepMs) {
    stepMs = stepMs || 16;
    for (let t = 0; t < totalMs; t += stepMs) {
      time.now += stepMs;
      const q = queue;
      queue = [];
      q.forEach(function (e) { e.fn(time.now); });
    }
  }
  return {
    AS: sandbox.window.AlgoSim, window: sandbox.window, sandbox: sandbox, ctx: ctx,
    logs: logs, files: files, pump: pump, pendingFrames: function () { return queue.length; }
  };
}

const eq = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };

// Áp toàn bộ step lên initState bằng applyStep của nhóm
function applyAll(AS, cat, input, steps) {
  const s = cat.initState(input);
  steps.forEach(function (st) { cat.applyStep(s, st); });
  return s;
}

// Chữ ký step: type:line:tham-số, dùng so khớp bảng chạy tay trong spec
function sig(st) {
  let p = '';
  if (st.range) p = 'r' + st.range[0] + ',' + st.range[1];
  else if (st.j !== undefined) p = st.i + ',' + st.j;
  else if (st.i !== undefined && st.i !== null) p = 'i' + st.i;
  return st.type + ':' + st.line + ':' + p;
}

function counts(steps) {
  const c = { total: steps.length, compare: 0, swap: 0 };
  steps.forEach(function (s) { if (s.type === 'compare') c.compare++; if (s.type === 'swap') c.swap++; });
  return c;
}

module.exports = { ROOT, read, load, scriptOrder, eq, applyAll, sig, counts };
